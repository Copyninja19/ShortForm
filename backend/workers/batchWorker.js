const { pool } = require("../config/db");
const { redisClient } = require("../config/redis");
const { takeBatchSnapshot } = require("../batch/clickBatch");
const { parseClickBatch } = require("../batch/parseClickBatch");

let isFlushing = false;

const flushClickBatch = async () => {
  if (isFlushing) return;

  isFlushing = true;
  let client;

  try {
    const batch = await takeBatchSnapshot();

    if (!batch) return;

    const { batchId, clicks } = batch;

    const { shortCodes, days, counts, visitorCodes, visitorIds, firstSeen, lastSeen } =
      parseClickBatch(clicks);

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
      if (shortCodes.length) await client.query(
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
      if (shortCodes.length) await client.query(
        `INSERT INTO url_daily_clicks (url_id, day, clicks)
   SELECT u.id, v.day, SUM(v.clicks)::int
   FROM unnest($1::text[], $2::date[], $3::int[]) AS v(short_code, day, clicks)
   JOIN urls u ON u.short_code = v.short_code
   GROUP BY u.id, v.day
   ON CONFLICT (url_id, day)
   DO UPDATE SET clicks = url_daily_clicks.clicks + EXCLUDED.clicks`,
        [shortCodes, days, counts],
      );
      if (visitorCodes.length) await client.query(
        `INSERT INTO link_visitors (url_id, visitor_id, first_seen, last_seen)
         SELECT u.id, v.visitor_id, MIN(v.first_seen), MAX(v.last_seen)
         FROM unnest($1::text[], $2::uuid[], $3::timestamptz[], $4::timestamptz[])
           AS v(short_code, visitor_id, first_seen, last_seen)
         JOIN urls u ON u.short_code = v.short_code
         GROUP BY u.id, v.visitor_id
         ON CONFLICT (url_id, visitor_id) DO UPDATE SET
           first_seen = LEAST(link_visitors.first_seen, EXCLUDED.first_seen),
           last_seen = GREATEST(link_visitors.last_seen, EXCLUDED.last_seen)`,
        [visitorCodes, visitorIds, firstSeen, lastSeen],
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
