
const { RateLimiterRedis } = require("rate-limiter-flexible");
const { redisClient } = require("../config/redis");

const urlRateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  useRedisPackage: true,
  keyPrefix: "url_rate_limit",
  points: 10,
  duration: 60,
  blockDuration: 60,
});

const loginRateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  useRedisPackage: true,
  keyPrefix: "auth_login_rate_limit",
  points: 5,
  duration: 15 * 60,
  blockDuration: 15 * 60,
});

const registerRateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  useRedisPackage: true,
  keyPrefix: "auth_register_rate_limit",
  points: 5,
  duration: 60 * 60,
  blockDuration: 60 * 60,
});

const createRateLimitMiddleware = (limiter, message) => async (req, res, next) => {
  try {
    await limiter.consume(req.ip);
    next();
  } catch (err) {
    if (err.remainingPoints !== undefined) {
      return res.status(429).json({
        message,
        retryAfter: Math.ceil(err.msBeforeNext / 1000),
      });
    }

    console.error("Authentication rate limiter error:", err.message);
    return res.status(503).json({
      message: "Authentication service temporarily unavailable.",
    });
  }
};

const loginRateLimit = createRateLimitMiddleware(loginRateLimiter, "Too many sign-in attempts. Please try again later.");
const registerRateLimit = createRateLimitMiddleware(registerRateLimiter, "Too many account creation attempts. Please try again later.");

const rateLimiter = async (req, res, next) => {
  try {
    const key = req.user?.id
      ? `user:${req.user.id}`
      : `ip:${req.ip}`;

    await urlRateLimiter.consume(key);

    next();
  } catch (err) {
    if (err.remainingPoints !== undefined) {
      return res.status(429).json({
        message: "Too many requests. Please try again later.",
        retryAfter: Math.ceil(err.msBeforeNext / 1000),
      });
    }

    console.error("Rate limiter error:", err.message);

    return res.status(503).json({
      message: "Rate limiting service temporarily unavailable.",
    });
  }
};

module.exports = { rateLimiter, loginRateLimit, registerRateLimit };
