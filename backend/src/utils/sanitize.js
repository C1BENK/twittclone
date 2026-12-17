const clean = (value) => String(value ?? "").trim();

export const sanitizeList = (
  input,
  { maxItems = 8, maxLength = 24, lowercase = true } = {}
) => {
  const raw = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(",")
      : [];

  const cleaned = raw
    .map((value) => clean(value).replace(/^#/, ""))
    .filter(Boolean)
    .map((value) => value.slice(0, maxLength))
    .map((value) => (lowercase ? value.toLowerCase() : value));

  const seen = new Set();
  const unique = [];

  for (const value of cleaned) {
    const key = value.toLowerCase();

    if (seen.has(key)) continue;

    seen.add(key);
    unique.push(value);
  }

  return unique.slice(0, maxItems);
};

export const slugify = (value) =>
  clean(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
