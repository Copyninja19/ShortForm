const { z } = require("zod");

const isHttpUrl = (value) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

const createUrlSchema = z.object({
  originalUrl: z
    .string()
    .trim()
    .url("Please provide a valid URL")
    .max(2048, "URL is too long")
    .refine(isHttpUrl, "Only HTTP and HTTPS URLs are allowed"),

  customAlias: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),

  expiresIn: z
    .enum(["1h", "24h", "7d", "30d", "never"])
    .optional(),
});

module.exports = { createUrlSchema };
