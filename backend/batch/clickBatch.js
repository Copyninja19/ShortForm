const { redisClient } = require("../config/redis");
const { randomUUID } = require("crypto");
const recordClick = async (shortCode, jobId, clickedAt = new Date()) => {
  const day = new Date(clickedAt).toISOString().slice(0, 10); // UTC day of the click
  const dedupeKey = `click:processed:${jobId}`;
  const counterKey = "clicks:pending";

  const script = `
    if redis.call("SET", KEYS[1], "1", "NX", "EX", 86400) then
      return redis.call("HINCRBY", KEYS[2], ARGV[1], 1)
    end
    return 0
  `;

  await redisClient.eval(script, {
    keys: [dedupeKey, counterKey],
    arguments: [`${day}|${shortCode}`],
  });
};

const takeBatchSnapshot = async () => {
  const batchId = randomUUID();

  const script = `
    -- Check if a batch is already being processed
    if redis.call("EXISTS", KEYS[2]) == 1 then
      local existingId = redis.call("GET", KEYS[3])

      if not existingId then
        return redis.error_reply("Processing batch ID missing")
      end

      return cjson.encode({
        batchId = existingId,
        clicks = redis.call("HGETALL", KEYS[2]),
        reused = true
      })
    end

    -- No pending clicks available
    if redis.call("EXISTS", KEYS[1]) == 0 then
      return nil
    end

    -- Move pending clicks to processing atomically
    redis.call("RENAME", KEYS[1], KEYS[2])
    redis.call("SET", KEYS[3], ARGV[1])

    return cjson.encode({
      batchId = ARGV[1],
      clicks = redis.call("HGETALL", KEYS[2]),
      reused = false
    })
  `;

  const result = await redisClient.eval(script, {
    keys: [
      "clicks:pending",
      "clicks:processing",
      "clicks:processing:id",
    ],
    arguments: [batchId],
  });

  return result ? JSON.parse(result) : null;
};
module.exports = { recordClick ,takeBatchSnapshot};