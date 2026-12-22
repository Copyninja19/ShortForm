const expiryOptions = {
  "1h": 60 * 60 * 1000,
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

const calculateExpiry = (expiresIn = "never") => {
  if (expiresIn === "never") {
    return null;
  }

  if (
    typeof expiresIn !== "string" ||
    !Object.hasOwn(expiryOptions, expiresIn)
  ) {
    throw new Error("Invalid Expiry Options");
  }
  return new Date(Date.now() + expiryOptions[expiresIn]);
};
module.exports = calculateExpiry;
