const {
  createShortUrl,
  getOriginalUrl,
  getMyUrls,
  updateUrl,
  deleteUrl
} = require("../services/urlServices");
const validateAlias = require("../utils/validateAlias");
const validateUrl = require("../utils/validateUrls");
const calculateExpiry = require("../utils/calculateExpiry");

const shortenUrl = async (req, res, next) => {
  try {
    const { originalUrl, customAlias, expiresIn } = req.body || {};

    if (!validateUrl(originalUrl)) {
      return res.status(400).json({
        message: "Invalid URL",
      });
    }

    if (customAlias !== undefined) {
      if (!validateAlias(customAlias)) {
        return res.status(400).json({
          message: "Invalid custom alias",
        });
      }

      const reservedAliases = [
        "api",
        "health",
        "admin",
        "login",
        "register",
        "dashboard",
        "favicon",
      ];

      if (reservedAliases.includes(customAlias.toLowerCase())) {
        return res.status(400).json({
          message: "This alias is reserved",
        });
      }
    }

    let expiresAt;

    try {
      expiresAt = calculateExpiry(expiresIn);
    } catch (err) {
      return res.status(400).json({
        message: err.message,
      });
    }

    const userId = req.user?.id || null;

    const url = await createShortUrl(
      originalUrl.trim(),
      customAlias,
      expiresAt,
      userId,
    );

    if (!url) {
      return res.status(409).json({
        message: "Custom alias already exists",
      });
    }

    return res.status(201).json({
      message: "Short URL created successfully",
      originalUrl: url.original_url,
      shortCode: url.short_code,
      shortUrl: `${process.env.BASE_URL}/${url.short_code}`,
      createdAt: url.created_at,
      expiresAt: url.expires_at,
    });
  } catch (err) {
    next(err);
  }
};

const redirectUrl = async (req, res, next) => {
  try {
    const { shortCode } = req.params;

    if (!validateAlias(shortCode)) {
      return res.status(400).json({
        message: "Invalid short code",
      });
    }

    const url = await getOriginalUrl(shortCode);
    if (!url) {
      return res.status(404).json({
        message: "Url not found or expired",
      });
    }

    res.set("Cache-Control", "no-store");

    return res.redirect(302, url.original_url);
  } catch (err) {
    next(err);
  }
};

const getUserUrls = async (req, res, next) => {
  try {
    const { page = "1", limit = "10", search = "", status = "all" } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isSafeInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > 100000 ||
      !Number.isSafeInteger(limitNumber) ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters",
      });
    }

    if (typeof search !== "string" || search.length > 200) {
      return res.status(400).json({
        message: "Invalid search",
      });
    }

    if (!["all", "active", "expired"].includes(status)) {
      return res.status(400).json({
        message: "Invalid status filter",
      });
    }

    const { urls, total } = await getMyUrls(
      req.user.id,
      pageNumber,
      limitNumber,
      search.trim(),
      status,
    );

    return res.status(200).json({
      urls,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        totalPages: Math.ceil(total / limitNumber),
        hasNextPage: pageNumber * limitNumber < total,
        hasPreviousPage: pageNumber > 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

const updateShortUrl = async (req, res, next) => {
    try {
        const { shortCode } = req.params;
        const { originalUrl, expiresIn } = req.body || {};

        if (!validateAlias(shortCode)) {
            return res.status(400).json({
                message: "Invalid short code"
            });
        }

        const updates = {};

        if (originalUrl !== undefined) {
            if (!validateUrl(originalUrl)) {
                return res.status(400).json({
                    message: "Invalid URL"
                });
            }

            updates.originalUrl = originalUrl.trim();
        }

        if (expiresIn !== undefined) {
            try {
                updates.expiresAt = calculateExpiry(expiresIn);
            } catch (err) {
                return res.status(400).json({
                    message: err.message
                });
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No fields to update"
            });
        }

        const url = await updateUrl(
            shortCode,
            req.user.id,
            updates
        );

        if (!url) {
            return res.status(404).json({
                message: "URL not found"
            });
        }

        return res.status(200).json({
            message: "URL updated successfully",
            url
        });

    } catch (err) {
        next(err);
    }
};

const deleteShortUrl = async (req, res, next) => {
    try {
        const { shortCode } = req.params;

        if (!validateAlias(shortCode)) {
            return res.status(400).json({
                message: "Invalid short code"
            });
        }

        const deleted = await deleteUrl(
            shortCode,
            req.user.id
        );

        if (!deleted) {
            return res.status(404).json({
                message: "URL not found"
            });
        }

        return res.status(200).json({
            message: "URL deleted successfully"
        });

    } catch (err) {
        next(err);
    }
};

module.exports = { shortenUrl, redirectUrl,getUserUrls ,updateShortUrl,deleteShortUrl};
