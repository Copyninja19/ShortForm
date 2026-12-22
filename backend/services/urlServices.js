const { pool } = require("../config/db");
const { redisClient } = require("../config/redis");
const generateShortCode = require("../utils/generateShortCode");
const { clickQueue } = require("../queues/clickQueue");

const createShortUrl = async (
  originalUrl,
  customAlias = null,
  expiresAt = null,
  userId = null,
) => {
  const maxAttempts = customAlias ? 1 : 5;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const shortCode = customAlias || generateShortCode();

    try {
      const result = await pool.query(
        `INSERT INTO urls 
                 (original_url, short_code, expires_at, user_id)
                 VALUES ($1, $2, $3, $4)
                 RETURNING *`,
        [originalUrl, shortCode, expiresAt, userId],
      );

      return result.rows[0];
    } catch (err) {
      if (err.code === "23505" && err.constraint === "urls_short_code_key") {
        if (customAlias) return null;

        continue;
      }

      throw err;
    }
  }

  throw new Error("Failed to generate a unique short code");
};

const addClickJob = async (shortCode) => {
  try {
    await clickQueue.add("record-click", {
      shortCode,
    });
  } catch (err) {
    console.error("Failed to add click job:", err.message);
  }
};

const getOriginalUrl = async (shortCode) => {
  const cacheKey = `url:${shortCode}`;

  let cachedData = null;

  // 1. Try reading from Redis
  try {
    cachedData = await redisClient.get(cacheKey);
  } catch (err) {
    console.error("Redis cache read failed:", err.message);
  }
  // 2. If URL exists in Redis, use it
  if (cachedData) {
    try {
      const parsedCache = JSON.parse(cachedData);

      if (!parsedCache.original_url) {
        throw new Error("Invalid cached URL");
      }

      // Send click event to BullMQ
      await addClickJob(shortCode);

      console.log("Cache HIT:", shortCode);
      return { original_url: parsedCache.original_url };
    } catch (err) {
      console.error("Redis cache validation failed:", err.message);
    }
  }
  // 2. Check PostgreSQL for the latest URL and version
  const result = await pool.query(
    `SELECT original_url, expires_at, cache_version
   FROM urls
   WHERE short_code = $1
   AND (expires_at IS NULL OR expires_at > NOW())`,
    [shortCode],
  );

  const urlData = result.rows[0];

  if (!urlData) {
    return null;
  }
  await addClickJob(shortCode);
  // 4. Cache MISS or outdated cache
  const cacheTTL = urlData.expires_at
    ? Math.min(
        3600,
        Math.floor(
          (new Date(urlData.expires_at).getTime() - Date.now()) / 1000,
        ),
      )
    : 3600;

  if (cacheTTL > 0) {
    try {
      await redisClient.set(
        cacheKey,
        JSON.stringify({
          original_url: urlData.original_url,
          version: urlData.cache_version,
        }),
        { EX: cacheTTL },
      );
    } catch (err) {
      console.error("Redis cache write failed:", err.message);
    }
  }

  console.log("Cache MISS:", shortCode);

  return { original_url: urlData.original_url };
};

const getMyUrls = async (userId, page, limit, search, status) => {
  const offset = (page - 1) * limit;

  const conditions = ["user_id = $1"];
  const values = [userId];

  if (search) {
    values.push(`%${search}%`);

    conditions.push(
      `(original_url ILIKE $${values.length}
              OR short_code ILIKE $${values.length})`,
    );
  }

  if (status === "active") {
    conditions.push("(expires_at IS NULL OR expires_at > NOW())");
  }

  if (status === "expired") {
    conditions.push("expires_at <= NOW()");
  }

  const whereClause = conditions.join(" AND ");

  const countResult = await pool.query(
    `SELECT COUNT(*) FROM urls
         WHERE ${whereClause}`,
    values,
  );

  const total = Number(countResult.rows[0].count);

  const result = await pool.query(
    `SELECT id, original_url, short_code,
                click_count, created_at, expires_at
         FROM urls
         WHERE ${whereClause}
         ORDER BY created_at DESC, id DESC
         LIMIT $${values.length + 1}
         OFFSET $${values.length + 2}`,
    [...values, limit, offset],
  );

  return {
    urls: result.rows,
    total,
  };
};

const updateUrl = async (shortCode, userId, updates) => {
  const fields = [];
  const values = [];

  if (updates.originalUrl !== undefined) {
    values.push(updates.originalUrl);
    fields.push(`original_url = $${values.length}`);
  }

  if (updates.expiresAt !== undefined) {
    values.push(updates.expiresAt);
    fields.push(`expires_at = $${values.length}`);
  }

  if (fields.length === 0) {
    throw new Error("No fields to update");
  }

  values.push(shortCode, userId);

  const result = await pool.query(
    `UPDATE urls
 SET ${fields.join(", ")},
     cache_version = cache_version + 1
 WHERE short_code = $${values.length - 1}
 AND user_id = $${values.length}
 RETURNING *`,
    values,
  );

  const updatedUrl = result.rows[0];

  if (!updatedUrl) return null;

  // Invalidate the old cached URL
  try {
    await redisClient.del(`url:${shortCode}`);
  } catch (err) {
    console.error("Redis cache invalidation failed:", err.message);
  }

  return updatedUrl;
};

const deleteUrl = async (shortCode, userId) => {
  const result = await pool.query(
    `DELETE FROM urls
     WHERE short_code = $1 AND user_id = $2
     RETURNING id`,
    [shortCode, userId],
  );

  const deleted = result.rowCount > 0;

  if (deleted) {
    try {
      await redisClient.del(`url:${shortCode}`);
    } catch (err) {
      console.error("Redis cache invalidation failed:", err.message);
    }
  }

  return deleted;
};

module.exports = {
  createShortUrl,
  getOriginalUrl,
  getMyUrls,
  updateUrl,
  deleteUrl,
};
