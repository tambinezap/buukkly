import { ServiceCategory } from "../models/Service.js";

export const listPublicCategories = async (_req, res) => {
  try {
    const categories = await ServiceCategory.find({ isActive: true })
      .select("slug name description icon sortOrder")
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    return res.json({ categories });
  } catch (error) {
    return res.status(500).json({
      message: process.env.NODE_ENV === "production" ? "Server error" : error.message,
    });
  }
};
