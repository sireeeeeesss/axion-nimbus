require("dotenv").config();
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const cookieParser = require("cookie-parser");
const { randomUUID } = require("uuid");
const pool = require("./db/pool");
const { getProvider } = require("./providers");

const app = express();
const provider = getProvider();
const port = process.env.PORT || 3000;
const signingSecret = process.env.COOKIE_SIGNING_SECRET || "dev-secret";

app.use(express.json());
app.use(cookieParser(signingSecret));
app.use(express.static(path.join(__dirname, "..", "public")));

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    signed: true,
    maxAge: 1000 * 60 * 60 * 24 * 30
  };
}

async function logEvent(operatorId, desktopId, action, details = {}) {
  await pool.query(
    `INSERT INTO activity_log (operator_id, desktop_id, action, details)
     VALUES ($1, $2, $3, $4::jsonb)`,
    [operatorId, desktopId || null, action, JSON.stringify(details)]
  );
}

async function ensureOperator(req, res, next) {
  let operatorKey = req.signedCookies.axion_operator;

  if (!operatorKey) {
    operatorKey = crypto
      .createHash("sha256")
      .update(`${randomUUID()}-${Date.now()}`)
      .digest("hex");
    res.cookie("axion_operator", operatorKey, cookieOptions());
  }

  let result = await pool.query(
    "SELECT id, operator_key FROM operators WHERE operator_key = $1",
    [operatorKey]
  );

  if (!result.rows[0]) {
    result = await pool.query(
      "INSERT INTO operators (operator_key) VALUES ($1) RETURNING id, operator_key",
      [operatorKey]
    );
  }

  req.operator = result.rows[0];
  next();
}

app.use("/api", ensureOperator);

app.get("/api/health", async (_req, res) => {
  const db = await pool.query("SELECT NOW() AS now");
  res.json({
    ok: true,
    provider: process.env.SESSION_PROVIDER || "simulated",
    dbTime: db.rows[0].now
  });
});

app.get("/api/desktops", async (req, res) => {
  const result = await pool.query(
    `SELECT id, name, region, profile, status, created_at, last_connected_at
     FROM desktops
     WHERE operator_id = $1
     ORDER BY created_at DESC`,
    [req.operator.id]
  );
  res.json(result.rows);
});

app.post("/api/desktops", async (req, res) => {
  const { name, region, profile } = req.body;
  if (!name || !region || !profile) {
    return res.status(400).json({ error: "name, region, and profile are required" });
  }

  const desktop = await pool.query(
    `INSERT INTO desktops (operator_id, name, region, profile, status)
     VALUES ($1, $2, $3, $4, 'ready')
     RETURNING id, name, region, profile, status, created_at`,
    [req.operator.id, name, region, profile]
  );

  await logEvent(req.operator.id, desktop.rows[0].id, "desktop.created", {
    name,
    region,
    profile
  });

  res.status(201).json(desktop.rows[0]);
});

app.post("/api/sessions", async (req, res) => {
  const { desktopId } = req.body;
  if (!desktopId) {
    return res.status(400).json({ error: "desktopId is required" });
  }

  const ownedDesktop = await pool.query(
    "SELECT id FROM desktops WHERE id = $1 AND operator_id = $2",
    [desktopId, req.operator.id]
  );

  if (!ownedDesktop.rows[0]) {
    return res.status(404).json({ error: "desktop not found" });
  }

  const session = await provider.createSession({
    operatorId: req.operator.id,
    desktopId
  });

  await pool.query(
    `INSERT INTO desktop_sessions (id, desktop_id, operator_id, stream_url, stream_token, status, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      session.sessionId,
      desktopId,
      req.operator.id,
      session.streamUrl,
      session.streamToken,
      session.status,
      session.expiresAt
    ]
  );

  await pool.query(
    "UPDATE desktops SET last_connected_at = NOW() WHERE id = $1",
    [desktopId]
  );

  await logEvent(req.operator.id, desktopId, "session.created", {
    sessionId: session.sessionId,
    status: session.status
  });

  res.status(201).json(session);
});

app.get("/api/sessions/:sessionId", async (req, res) => {
  const { sessionId } = req.params;
  const result = await pool.query(
    `SELECT id, desktop_id, status
     FROM desktop_sessions
     WHERE id = $1 AND operator_id = $2`,
    [sessionId, req.operator.id]
  );

  if (!result.rows[0]) {
    return res.status(404).json({ error: "session not found" });
  }

  const session = await provider.getSession({
    sessionId,
    desktopId: result.rows[0].desktop_id,
    operatorId: req.operator.id
  });

  await pool.query(
    "UPDATE desktop_sessions SET status = $1 WHERE id = $2",
    [session.status, sessionId]
  );

  res.json(session);
});

app.delete("/api/sessions/:sessionId", async (req, res) => {
  const { sessionId } = req.params;
  const result = await pool.query(
    `SELECT id, desktop_id
     FROM desktop_sessions
     WHERE id = $1 AND operator_id = $2`,
    [sessionId, req.operator.id]
  );

  if (!result.rows[0]) {
    return res.status(404).json({ error: "session not found" });
  }

  await provider.terminateSession({
    operatorId: req.operator.id,
    sessionId,
    reason: "user_exit"
  });

  await pool.query(
    `UPDATE desktop_sessions
     SET status = 'terminated', ended_at = NOW()
     WHERE id = $1`,
    [sessionId]
  );

  await logEvent(req.operator.id, result.rows[0].desktop_id, "session.terminated", {
    sessionId
  });

  res.json({ ok: true });
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.listen(port, () => {
  console.log(`Axion Nimbus listening on http://localhost:${port}`);
});
