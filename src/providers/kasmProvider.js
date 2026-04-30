const RemoteDesktopProvider = require("./remoteDesktopProvider");

class KasmProvider extends RemoteDesktopProvider {
  async createSession({ desktopId }) {
    return {
      sessionId: `kasm-${Date.now()}`,
      desktopId,
      streamUrl: process.env.KASM_API_URL || null,
      streamToken: "stub-token",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      status: "provisioning"
    };
  }

  async getSession({ sessionId, desktopId }) {
    return {
      sessionId,
      desktopId,
      streamUrl: process.env.KASM_API_URL || null,
      streamToken: "stub-token",
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      status: "ready"
    };
  }

  async terminateSession() {
    return { ok: true };
  }
}

module.exports = KasmProvider;
