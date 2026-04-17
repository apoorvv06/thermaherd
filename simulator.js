const { EventEmitter } = require("events");

function randomInRange(min, max, decimals = 1) {
  const value = Math.random() * (max - min) + min;
  return parseFloat(value.toFixed(decimals));
}

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function calculateTHI(T, RH) {
  const thi = 0.8 * T + (RH / 100) * (T - 14.4) + 46.4;
  return parseFloat(thi.toFixed(2));
}

function classifyStress(thi) {
  if (thi < 72) return "normal";
  if (thi <= 78) return "mild";
  if (thi <= 88) return "moderate";
  if (thi <= 98) return "severe";
  return "emergency";
}

function generateSensorData() {
  const ambientTemp = randomInRange(20, 45, 1);
  const humidity = randomInRange(40, 90, 1);
  const activityLevel = randomChoice(["low", "moderate", "high"]);

  const tempBias = ambientTemp > 35 ? randomInRange(0, 0.4, 2) : 0;
  const bodyTemp = Math.min(40.5, randomInRange(38.0, 40.5, 1) + tempBias);

  const activityHRBands = {
    low: [60, 80],
    moderate: [75, 100],
    high: [95, 120],
  };
  const [hrMin, hrMax] = activityHRBands[activityLevel];
  const heatHRBoost = ambientTemp > 38 ? randomInRange(0, 8, 0) : 0;
  const heartRate = Math.min(120, randomInRange(hrMin, hrMax, 0) + heatHRBoost);

  const thi = calculateTHI(ambientTemp, humidity);
  const stressLevel = classifyStress(thi);

  return {
    timestamp: new Date().toISOString(),
    sensorId: `THRM-${String(Math.floor(Math.random() * 1000)).padStart(3, "0")}`,
    ambientTemp,
    humidity,
    bodyTemp: parseFloat(bodyTemp.toFixed(1)),
    heartRate,
    activityLevel,
    thi,
    stressLevel,
  };
}

const sensorEmitter = new EventEmitter();
let intervalHandle = null;

function startSimulation(callback) {
  if (intervalHandle) {
    console.warn("[simulator] Simulation is already running.");
    return { stop: stopSimulation };
  }

  console.log("[simulator] 🐄 Starting livestock sensor simulation (every 3 s)…");

  intervalHandle = setInterval(() => {
    const data = generateSensorData();
    sensorEmitter.emit("data", data);
    if (typeof callback === "function") {
      callback(data);
    }
  }, 3000);

  return { stop: stopSimulation };
}

function stopSimulation() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
    console.log("[simulator] Simulation stopped.");
  }
}

if (require.main === module) {
  startSimulation((data) => {
    console.log(JSON.stringify(data, null, 2));
  });

  process.on("SIGINT", () => {
    stopSimulation();
    process.exit(0);
  });
}

module.exports = {
  generateSensorData,
  calculateTHI,
  classifyStress,
  startSimulation,
  stopSimulation,
  sensorEmitter,
};
