
const express = require("express");

const {
    shortenUrl,
    getUserUrls,
    updateShortUrl,
    deleteShortUrl
} = require("../controllers/urlController");

const {
    requireAuth,
    optionalAuth
} = require("../middleware/authMiddleware");

const validateRequest = require("../middleware/validateRequest");
const { createUrlSchema } = require("../validators/urlSchemas");

const { rateLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

router.post(
  "/",
  optionalAuth,
  rateLimiter,
  validateRequest(createUrlSchema),
  shortenUrl,
);
router.get("/my-urls", requireAuth, getUserUrls);
router.patch("/:shortCode", requireAuth, updateShortUrl);
router.delete("/:shortCode", requireAuth, deleteShortUrl);

module.exports = router;
