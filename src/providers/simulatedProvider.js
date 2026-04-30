const { randomUUID } = require("uuid");
const RemoteDesktopProvider = require("./remoteDesktopProvider");

class SimulatedProvider extends RemoteDesktopProvider {
  async createSession({ desktopId }) {
    return {
      sessionId: randomUUID(),
      desktopId,
      streamUrl: "/stream/simulated.html",
      streamToken: randomUUID().replace(/-/g, ""),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      status: "ready"
    };
  }

  async getSession({ sessionId, desktopId }) {
    return {
      sessionId,
      desktopId,
      streamUrl: "/stream/simulated.html",
      streamToken: "reconnect-token",
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      status: "active"
    };
  }

  async terminateSession() {
    return { ok: true };
  }
}

module.exports = SimulatedProvider;
