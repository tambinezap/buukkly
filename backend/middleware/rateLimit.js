const buckets = new Map();

/**
 * Simple in-memory sliding-window rate limiter.
 * For multi-instance production, replace with Redis — the interface stays the same.
 *
 * @param {Object} opts
 * @param {number} opts.windowMs  window length
 * @param {number} opts.max       max requests per window per key
 * @param {Function} opts.keyFn   (req) => string
 */
export const rateLimit = ({ windowMs = 15 * 60 * 1000, max = 20, keyFn }) => {
  return (req, res, next) => {
    const key = String(keyFn ? keyFn(req) : req.ip || "unknown");
    const now = Date.now();
    const entry = buckets.get(key) || { count: 0, resetAt: now + windowMs };

    if (now > entry.resetAt) {
      entry.count = 0;
      entry.resetAt = now + windowMs;
    }

    entry.count += 1;
    buckets.set(key, entry);

    // Periodic cleanup so the map doesn't grow unbounded
    if (buckets.size > 10000) {
      for (const [k, v] of buckets) {
        if (now > v.resetAt) buckets.delete(k);
      }
    }

    if (entry.count > max) {
      res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res
        .status(429)
        .json({ message: "Too many attempts. Try again later." });
    }
    next();
  };
};