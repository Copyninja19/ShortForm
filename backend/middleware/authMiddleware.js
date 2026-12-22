const jwt = require("jsonwebtoken");

const requireAuth = (req, res, next) => {
  const token = req.cookies?.token; // FIXED

  if (!token) {
    return res.status(401).json({
      message: "Authentication rejected",
    });
  }
  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      message: "Authentication configuration error",
    });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    req.user = { id: decoded.sub };

    next();
  } catch (err) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

const optionalAuth = (req, res, next) => {
  if (!req.cookies?.token) {
    req.user = null;
    return next();
  }

  return requireAuth(req, res, next);
};

module.exports = { requireAuth, optionalAuth };
