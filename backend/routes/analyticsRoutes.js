const express = require("express");
const router = express.Router();

const {
  getOverview,
  getLinkAnalytics,
  getTopLinks,
} = require("../controllers/analyticsController");

const { requireAuth } = require("../middleware/authMiddleware");

router.get("/overview", requireAuth, getOverview);
router.get("/top-links", requireAuth, getTopLinks);
router.get("/link/:shortCode", requireAuth, getLinkAnalytics);

module.exports = router;