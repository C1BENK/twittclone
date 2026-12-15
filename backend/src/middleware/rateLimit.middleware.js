import { getAuth } from "@clerk/express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

const authenticatedKey = (req) => {
  try {
    const { userId } = getAuth(req);

    if (userId) return `user:${userId}`;
  } catch {
    // Fall through to IP based limiting when Clerk has not attached auth.
  }

  return `ip:${ipKeyGenerator(req.ip)}`;
};

const handler = (message) => (_req, res) => {
  res.status(429).json({
    error: message,
    retryAfter: Math.ceil(FIFTEEN_MINUTES / 1000),
  });
};

const createLimiter = ({ limit, message, windowMs = FIFTEEN_MINUTES }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: authenticatedKey,
    handler: handler(message),
  });

export const apiLimiter = createLimiter({
  limit: 600,
  message: "Too many requests. Please slow down and try again later.",
});

export const readLimiter = createLimiter({
  limit: 300,
  message: "Too many feed requests. Please try again in a moment.",
});

export const writeLimiter = createLimiter({
  limit: Number(process.env.RATE_LIMIT_WRITES) || 40,
  message: "You are posting too fast. Please wait before trying again.",
});

export const interactionLimiter = createLimiter({
  limit: Number(process.env.RATE_LIMIT_INTERACTIONS) || 120,
  message: "Too many interactions. Please wait a moment.",
});

export const searchLimiter = createLimiter({
  limit: 90,
  message: "Too many searches. Please wait a moment.",
});

// Very strict limiter for the hidden admin login endpoint.
export const adminLimiter = createLimiter({
  limit: 5,
  message: "Too many attempts. Please wait a moment.",
});
