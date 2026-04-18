const express = require("express");
const { generateSensorData, calculateTHI, startSimulation, stopSimulation } = require("./simulator");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

let latestReading = generateSensorData();

const controlState = {
  mode: "autonomous",
  fans: false,
  sprinklers: false,
  overrideTimestamp: null,
};

function classifyStressLevel(thi) {
  if (thi < 72) return "Normal";
  if (thi <= 79) return "Moderate";
  return "Severe";
}

function getAutonomousControls(stressLevel) {
  switch (stressLevel) {
    case "Severe":
      return { fans: true, sprinklers: true };
    case "Moderate":
      return { fans: true, sprinklers: false };
    default:
      return { fans: false, sprinklers: false };
  }
}

app.get("/api/v1/livestock/status", (_req, res) => {
  // If running in Vercel Serverless (not main module), the background interval won't tick reliably.
  // Generate a fresh reading dynamically on request.
  if (require.main !== module) {
    latestReading = generateSensorData();
  }

  const stressClassification = classifyStressLevel(latestReading.thi);

  let activeControls;
  if (controlState.mode === "manual") {
    activeControls = {
      fans: controlState.fans,
      sprinklers: controlState.sprinklers,
    };
  } else {
    activeControls = getAutonomousControls(stressClassification);
  }

  res.json({
    success: true,
    data: {
      ...latestReading,
      stressClassification,
      controls: {
        mode: controlState.mode,
        ...activeControls,
      },
    },
  });
});

app.post("/api/v1/controls/override", (req, res) => {
  const { fans, sprinklers, mode } = req.body;

  if (mode === "autonomous") {
    controlState.mode = "autonomous";
    controlState.fans = false;
    controlState.sprinklers = false;
    controlState.overrideTimestamp = null;

    console.log("[controls] ↩ Reverted to autonomous mode.");

    return res.json({
      success: true,
      message: "Reverted to autonomous mode.",
      controls: { ...controlState },
    });
  }

  if (typeof fans === "undefined" && typeof sprinklers === "undefined") {
    return res.status(400).json({
      success: false,
      error: "Provide at least one of: fans (boolean), sprinklers (boolean).",
    });
  }

  if (
    (typeof fans !== "undefined" && typeof fans !== "boolean") ||
    (typeof sprinklers !== "undefined" && typeof sprinklers !== "boolean")
  ) {
    return res.status(400).json({
      success: false,
      error: "fans and sprinklers must be boolean values.",
    });
  }

  controlState.mode = "manual";
  if (typeof fans === "boolean") controlState.fans = fans;
  if (typeof sprinklers === "boolean") controlState.sprinklers = sprinklers;
  controlState.overrideTimestamp = new Date().toISOString();

  console.log(
    `[controls] 🔧 Manual override → fans: ${controlState.fans}, sprinklers: ${controlState.sprinklers}`
  );

  res.json({
    success: true,
    message: "Manual override applied.",
    controls: { ...controlState },
  });
});

app.get("/api/v1/controls/status", (_req, res) => {
  const stressClassification = classifyStressLevel(latestReading.thi);
  const autonomousRecommendation = getAutonomousControls(stressClassification);

  res.json({
    success: true,
    controls: {
      ...controlState,
      autonomousRecommendation,
      currentTHI: latestReading.thi,
      stressClassification,
    },
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🐄 ThermaHerd AI server running → http://localhost:${PORT}`);
    console.log(`   GET  /api/v1/livestock/status`);
    console.log(`   POST /api/v1/controls/override`);
    console.log(`   GET  /api/v1/controls/status`);
    console.log(`   GET  /health\n`);

    startSimulation((data) => {
      latestReading = data;
    });
  });

  process.on("SIGINT", () => {
    console.log("\n[server] Shutting down…");
    stopSimulation();
    process.exit(0);
  });
}

module.exports = app;
