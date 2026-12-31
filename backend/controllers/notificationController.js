import mongoose from "mongoose";
import Notification from "../models/Notification.js";

const userIdOf = (req) => req.user?.id || req.user?.userId;

export const listNotifications = async (req, res) => {
  try {
    const recipient = userIdOf(req);
    if (!recipient) return res.status(401).json({ message: "Not authorized" });
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient }).sort({ createdAt: -1 }).limit(limit).lean(),
      Notification.countDocuments({ recipient, readAt: null }),
    ]);
    return res.json({ notifications, unreadCount });
  } catch (error) {
    return res.status(500).json({ message: "Unable to load notifications" });
  }
};

export const markNotificationRead = async (req, res) => {
  try {
    const recipient = userIdOf(req);
    if (!recipient) return res.status(401).json({ message: "Not authorized" });
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(400).json({ message: "Invalid notification id" });
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient },
      { $set: { readAt: new Date() } },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    return res.json({ notification });
  } catch {
    return res.status(500).json({ message: "Unable to update notification" });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    const recipient = userIdOf(req);
    if (!recipient) return res.status(401).json({ message: "Not authorized" });
    await Notification.updateMany({ recipient, readAt: null }, { $set: { readAt: new Date() } });
    return res.json({ message: "Notifications marked as read" });
  } catch {
    return res.status(500).json({ message: "Unable to update notifications" });
  }
};
