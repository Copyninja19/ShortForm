const { Worker } = require("bullmq");
const IORedis = require("ioredis");
const { pool } = require("../config/db");
const { recordClick } = require("../batch/clickBatch");

const connection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

const clickWorker = new Worker(
  "click-tracking",
  async (job) => {
    const { shortCode } = job.data;
    await recordClick(shortCode, job.id);

    console.log("Click added to pending batch:", shortCode);
  },
  { connection },
);
clickWorker.on("failed", (job, err) => {
  console.log(
    `Job failed: ${job.id} | Attempt: ${job.attemptsMade} | Error: ${err.message}`,
  );
});

module.exports = { clickWorker };
