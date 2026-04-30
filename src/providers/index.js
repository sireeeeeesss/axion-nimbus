const SimulatedProvider = require("./simulatedProvider");
const KasmProvider = require("./kasmProvider");

function getProvider() {
  if (process.env.SESSION_PROVIDER === "kasm") {
    return new KasmProvider();
  }
  return new SimulatedProvider();
}

module.exports = { getProvider };
