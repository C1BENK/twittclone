import User from "../models/user.model.js";

export const sanitizeUsername = (value = "") => {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 15);

  return cleaned.length >= 3 ? cleaned : `user${cleaned}`.slice(0, 15);
};

export const buildUniqueUsername = async (seed) => {
  const base = sanitizeUsername(seed);
  let candidate = base.slice(0, 15);
  let attempt = 0;

  while (await User.exists({ username: candidate })) {
    attempt += 1;
    const suffix = `${Math.floor(Math.random() * 9000) + 1000}`;
    candidate = `${base.slice(0, 15 - suffix.length)}${suffix}`;

    if (attempt > 5) {
      candidate = `user${Date.now().toString().slice(-10)}`.slice(0, 15);
    }
  }

  return candidate;
};
