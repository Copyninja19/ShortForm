const validateUrl = (originalUrl) => {
  if (typeof originalUrl !== "string" || !originalUrl.trim()) {
    return false;
  }

  try {
    const url = new URL(originalUrl.trim());

    if (!["http:", "https:"].includes(url.protocol)) {
      return false;
    }

    // Reject localhost URLs
    if (
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname === "::1"
    ) {
      return false;
    }

    // Reject private/local network IP addresses
    if (
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname)
    ) {
      return false;
    }

    // Reject URLs containing embedded credentials
    if (url.username || url.password) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
};

module.exports = validateUrl;