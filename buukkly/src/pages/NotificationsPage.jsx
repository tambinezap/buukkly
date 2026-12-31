import { useCallback, useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../api/notifications";

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
};

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await getNotifications();
      setItems(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
      setError("");
    } catch {
      setError("Notifications could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id) => {
    try {
      await markNotificationRead(id);
      setItems((current) => current.map((item) => item._id === id ? { ...item, readAt: new Date().toISOString() } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch {
      setError("Could not mark this notification as read.");
    }
  };

  const markAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnreadCount(0);
    } catch {
      setError("Could not mark notifications as read.");
    }
  };

  return <AppLayout>
    <section className="mx-auto w-full max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm font-semibold uppercase tracking-wide text-orange-600">Buukkly updates</p><h1 className="text-3xl font-bold text-slate-900">Notifications</h1><p className="mt-1 text-sm text-slate-500">{unreadCount} unread</p></div>
        <button type="button" onClick={markAllRead} disabled={!unreadCount} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">Mark all as read</button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading ? <p className="py-10 text-center text-slate-500">Loading notifications…</p> :
        items.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">You have no notifications yet.</div> :
        <div className="space-y-3">{items.map((item) => <article key={item._id} className={`rounded-xl border p-4 ${item.readAt ? "border-slate-200 bg-white" : "border-orange-200 bg-orange-50/50"}`}>
          <div className="flex items-start justify-between gap-4"><div className="min-w-0"><h2 className="font-semibold text-slate-900">{item.title}</h2><p className="mt-1 text-sm text-slate-700">{item.message}</p><p className="mt-2 text-xs text-slate-500">{formatDate(item.createdAt)}</p></div>
          {!item.readAt && <button type="button" onClick={() => markRead(item._id)} className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-100">Mark read</button>}</div>
        </article>)}</div>}
    </section>
  </AppLayout>;
}
