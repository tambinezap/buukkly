import client from "./client";

export const getNotifications = (limit = 30) =>
  client.get("/notifications", { params: { limit } });
export const markNotificationRead = (id) =>
  client.patch(`/notifications/${encodeURIComponent(id)}/read`);
export const markAllNotificationsRead = () =>
  client.patch("/notifications/read-all");
