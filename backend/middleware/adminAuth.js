import jwt from "jsonwebtoken";


export const adminAuth = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded?.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    req.admin = { email: decoded.email, role: "admin" };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid admin token" });
  }
};