const { pool } = require("../config/db");

// 1. Total links and total clicks
const getOverview = async (req, res) => {
  try {
    const range = req.query.range ?? "7";
    if (!["7", "30", "all"].includes(range)) {
      return res.status(400).json({ message: "Range must be 7, 30, or all" });
    }

    const userId = req.user.id;
    let days = range === "30" ? 30 : 7;

    if (range === "all") {
      const earliest = await pool.query(
        `SELECT GREATEST(
           7,
           COALESCE(
             ((now() AT TIME ZONE 'UTC')::date - MIN(dc.day) + 1)::int,
             7
           )
         ) AS days
         FROM url_daily_clicks dc
         JOIN urls u ON u.id = dc.url_id
         WHERE u.user_id = $1`,
        [userId],
      );
      days = Number(earliest.rows[0].days);
    }

    const [totals, daily] = await Promise.all([
      pool.query(
      `SELECT
         COUNT(*)::int AS total_links,
         COALESCE(SUM(click_count), 0)::int AS total_clicks,
         (SELECT COUNT(DISTINCT v.visitor_id)::int
          FROM link_visitors v JOIN urls owned ON owned.id = v.url_id
          WHERE owned.user_id = $1) AS unique_visitors,
         (SELECT COUNT(DISTINCT v.visitor_id)::int
          FROM link_visitors v JOIN urls owned ON owned.id = v.url_id
          WHERE owned.user_id = $1
            AND ($2::int IS NULL OR v.last_seen >=
              (((now() AT TIME ZONE 'UTC')::date - ($2::int - 1))::timestamp AT TIME ZONE 'UTC'))
         ) AS unique_visitors_in_range
       FROM urls
       WHERE user_id = $1`,
        [userId, range === "all" ? null : days],
      ),
      pool.query(
        `SELECT to_char(d, 'YYYY-MM-DD') AS day, COALESCE(SUM(c.clicks), 0)::int AS clicks
         FROM generate_series(
           ((now() AT TIME ZONE 'UTC')::date - ($2::int - 1))::timestamp,
           (now() AT TIME ZONE 'UTC')::date::timestamp,
           interval '1 day'
         ) AS d
         LEFT JOIN (
           SELECT dc.day, dc.clicks
           FROM url_daily_clicks dc
           JOIN urls u ON u.id = dc.url_id
           WHERE u.user_id = $1
         ) c ON c.day = d::date
         GROUP BY d
         ORDER BY d`,
        [userId, days],
      ),
    ]);

    res.status(200).json({ ...totals.rows[0], daily: daily.rows });
  } catch (err) {
    console.error("Analytics overview error:", err.message);
    res.status(500).json({ message: "Failed to fetch analytics" });
  }
};

// 2. Individual link analytics
const getLinkAnalytics = async (req, res) => {
  try {
    const { shortCode } = req.params;

    const result = await pool.query(
      `SELECT
         id,
         short_code,
         original_url,
         click_count::int AS click_count,
         (SELECT COUNT(*)::int FROM link_visitors v WHERE v.url_id = urls.id) AS unique_visitors,
         created_at,
         expires_at
       FROM urls
       WHERE short_code = $1 AND user_id = $2`,
      [shortCode, req.user.id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "URL not found" });
    }

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("Link analytics error:", err.message);
    res.status(500).json({ message: "Failed to fetch link analytics" });
  }
};

// 3. Top-performing links
const getTopLinks = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         short_code,
         original_url,
         click_count::int AS click_count,
         created_at
       FROM urls
       WHERE user_id = $1
       ORDER BY click_count DESC
       LIMIT 5`,
      [req.user.id],
    );

    res.status(200).json(result.rows);
  } catch (err) {
    console.error("Top links error:", err.message);
    res.status(500).json({ message: "Failed to fetch top links" });
  }
};

module.exports = {
  getOverview,
  getLinkAnalytics,
  getTopLinks,
};
