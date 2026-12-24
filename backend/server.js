require("dotenv").config();
const { connectDB } = require("./config/db");
const { connectRedis } = require("./config/redis");
const app = require("./app");

const PORT = process.env.PORT || 5000;

async function startWorkers() {
  try {
    await connectDB();
    await connectRedis();
    require("./workers/clickWorker");
    require("./workers/batchWorker");
  } catch (err) {
    console.error("Service initialization failed:", err.message);
    setTimeout(startWorkers, 10000);
  }
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
  void startWorkers();
});
