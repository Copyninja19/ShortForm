const { pool } = require("../config/db");
const { redisClient } = require("../config/redis");
const { takeBatchSnapshot } = require("../batch/clickBatch");

let isFlushing = false;

const flushClickBatch = async () => {
  if (isFlushing) return;

  isFlushing = true;
  let client;

  try {
    const batch = await takeBatchSnapshot();

    if (!batch) return;

    const { batchId, clicks } = batch;

    // Convert Redis data into arrays
    const fallbackDay = new Date().toISOString().slice(0, 10);
    const shortCodes = [];
    const days = [];
    const counts = [];

    for (let i = 0; i < clicks.length; i += 2) {
      const field = clicks[i];
      const m = /^(\d{4}-\d{2}-\d{2})\|(.+)$/.exec(field);
      days.push(m ? m[1] : fallbackDay); // old-format fields from before deploy
      shortCodes.push(m ? m[2] : field);
      counts.push(Number(clicks[i + 1]));
    }

    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO click_batches (batch_id)
       VALUES ($1)
       ON CONFLICT DO NOTHING
       RETURNING batch_id`,
      [batchId],
    );

    if (result.rowCount > 0) {
      // Lifetime total. Aggregate first, because a code can now appear on several days.
      await client.query(
        `UPDATE urls AS u
   SET click_count = u.click_count + v.clicks
   FROM (
     SELECT short_code, SUM(clicks)::int AS clicks
     FROM unnest($1::text[], $2::int[]) AS t(short_code, clicks)
     GROUP BY short_code
   ) v
   WHERE u.short_code = v.short_code`,
        [shortCodes, counts],
      );

      // Daily history, in the same transaction so the two totals can't drift apart
      await client.query(
        `INSERT INTO url_daily_clicks (url_id, day, clicks)
   SELECT u.id, v.day, SUM(v.clicks)::int
   FROM unnest($1::text[], $2::date[], $3::int[]) AS v(short_code, day, clicks)
   JOIN urls u ON u.short_code = v.short_code
   GROUP BY u.id, v.day
   ON CONFLICT (url_id, day)
   DO UPDATE SET clicks = url_daily_clicks.clicks + EXCLUDED.clicks`,
        [shortCodes, days, counts],
      );
    }

    await client.query("COMMIT");

    // Delete Redis batch only after successful DB commit
    await redisClient.eval(
      `if redis.call("GET", KEYS[2]) == ARGV[1] then
         return redis.call("DEL", KEYS[1], KEYS[2])
       end
       return 0`,
      {
        keys: ["clicks:processing", "clicks:processing:id"],
        arguments: [batchId],
      },
    );

    console.log("Click batch saved:", batchId);
  } catch (err) {
    if (client) await client.query("ROLLBACK").catch(() => {});
    console.error("Batch flush failed:", err.message);
  } finally {
    client?.release();
    isFlushing = false;
  }
};

setInterval(flushClickBatch, 10000);

module.exports = { flushClickBatch };
