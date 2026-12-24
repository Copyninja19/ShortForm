const duration = process.env.JWT_EXPIRES_IN || "7d";
const match = /^(\d+)(s|m|h|d|w)?$/.exec(duration);
const units = { s: 1, m: 60, h: 3600, d: 86400, w: 604800 };
const sessionSeconds = match ? Number(match[1]) * (units[match[2]] || 1) : 0;
if (!Number.isSafeInteger(sessionSeconds) || sessionSeconds <= 0) {
  throw new Error("JWT_EXPIRES_IN must be a positive duration such as 7d or 3600");
}

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

module.exports = { sessionSeconds, cookieOptions };
