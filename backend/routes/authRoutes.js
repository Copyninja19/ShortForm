const express = require("express");

const {
    register,
    login,
    getProfile,
    logout
} = require("../controllers/authController");

const { requireAuth } = require("../middleware/authMiddleware");
const { loginRateLimit, registerRateLimit } = require("../middleware/rateLimiter");

const router = express.Router();

router.post("/register", registerRateLimit, register);
router.post("/login", loginRateLimit, login);
router.get("/me", requireAuth, getProfile);
router.post("/logout", logout);

module.exports = router;
