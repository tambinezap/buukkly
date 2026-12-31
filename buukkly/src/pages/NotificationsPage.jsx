import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, BellRing, CalendarClock, Check, CheckCheck, CircleDollarSign, Clock3, RefreshCw, XCircle } from "lucide-react";
import AppLayout from "../components/AppLayout";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../api/notifications";

const eventDetails = {
  "booking-created": { label: "New booking", icon: CalendarClock, tone: "blue" },
  "booking-confirmed": { label: "Booking confirmed", icon: Check, tone: "green" },
  "booking-rescheduled": { label: "Booking rescheduled", icon: Clock3, tone: "amber" },
  "booking-cancelled": { label: "Booking cancelled", icon: XCircle, tone: "red" },
  "payment-status": { label: "Payment update", icon: CircleDollarSign, tone: "violet" },
};

const toneClasses = {
  blue: "bg-blue-50 text-blue-700 ring-blue-100",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  red: "bg-rose-50 text-rose-700 ring-rose-100",
  violet: "bg-violet-50 text-violet-700 ring-violet-100",
};

const formatDate = (value) => {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-RW", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    try {
      const { data } = await getNotifications(100);
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(Number(data.unreadCount || 0));
      setError("");
    } catch {
      setError("We couldn't load your notifications. Check your connection and try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getNotifications(100)
      .then(({ data }) => {
        if (!active) return;
        setItems(Array.isArray(data.notifications) ? data.notifications : []);
        setUnreadCount(Number(data.unreadCount || 0));
        setError("");
      })
      .catch(() => {
        if (active) setError("We couldn't load your notifications. Check your connection and try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const visibleItems = useMemo(
    () => filter === "unread" ? items.filter((item) => !item.readAt) : items,
    [filter, items]
  );

  const markRead = async (id) => {
    const selected = items.find((item) => item._id === id);
    if (!selected || selected.readAt || busyId) return;
    setBusyId(id);
    try {
      const { data } = await markNotificationRead(id);
      const updated = data.notification;
      setItems((current) => current.map((item) => item._id === id ? { ...item, ...updated } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch {
      setError("That notification could not be marked as read. Please try again.");
    } finally {
      setBusyId("");
    }
  };

  const markAllRead = async () => {
    if (!unreadCount || markingAll) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      const readAt = new Date().toISOString();
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || readAt })));
      setUnreadCount(0);
    } catch {
      setError("We couldn't update your notifications. Please try again.");
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <AppLayout>
      <main className="min-h-[65vh] bg-slate-50/70">
        <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
          <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-orange-700">
                <BellRing size={14} /> Your Buukkly updates
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Notifications</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                Keep track of your bookings, schedule changes and payment updates in one place.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => load(true)} disabled={refreshing || loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60">
                <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
                Refresh
              </button>
              <button type="button" onClick={markAllRead} disabled={!unreadCount || markingAll}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40">
                <CheckCheck size={16} /> {markingAll ? "Updating…" : "Mark all read"}
              </button>
            </div>
          </div>

          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-700"><Bell size={20} /></span>
              <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">All notifications</p><p className="text-2xl font-extrabold tabular-nums text-slate-950">{items.length}</p></div>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><BellRing size={20} /></span>
              <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Waiting for you</p><p className="text-2xl font-extrabold tabular-nums text-slate-950">{unreadCount}</p></div>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" aria-label="Filter notifications">
              <button type="button" onClick={() => setFilter("all")} aria-pressed={filter === "all"}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${filter === "all" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
                All <span className="ml-1 opacity-75">{items.length}</span>
              </button>
              <button type="button" onClick={() => setFilter("unread")} aria-pressed={filter === "unread"}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${filter === "unread" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
                Unread <span className="ml-1 opacity-75">{unreadCount}</span>
              </button>
            </div>
            <p className="text-xs font-medium text-slate-500">Newest notifications appear first</p>
          </div>

          {error && (
            <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <span>{error}</span>
              <button type="button" onClick={() => load()} className="font-bold underline underline-offset-2">Try again</button>
            </div>
          )}

          {loading ? (
            <div className="space-y-3" aria-label="Loading notifications">
              {[1, 2, 3].map((item) => <div key={item} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-500"><Bell size={25} /></span>
              <h2 className="text-lg font-bold text-slate-900">{filter === "unread" ? "You're all caught up" : "No notifications yet"}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {filter === "unread" ? "There are no unread updates. New booking and payment updates will appear here." : "When there are updates about your bookings or payments, you'll find them here."}
              </p>
              {filter === "unread" && <button type="button" onClick={() => setFilter("all")} className="mt-5 text-sm font-bold text-orange-700 hover:text-orange-800">View all notifications</button>}
            </div>
          ) : (
            <div className="space-y-3">
              {visibleItems.map((item) => {
                const detail = eventDetails[item.type] || { label: "Buukkly update", icon: Bell, tone: "blue" };
                const Icon = detail.icon;
                const unread = !item.readAt;
                return (
                  <article key={item._id} className={`relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition sm:p-5 ${unread ? "border-orange-200 shadow-orange-100/50" : "border-slate-200"}`}>
                    {unread && <span className="absolute inset-y-0 left-0 w-1 bg-orange-500" />}
                    <div className="flex items-start gap-3 sm:gap-4">
                      <span className={`mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-xl ring-1 ring-inset ${toneClasses[detail.tone]}`}><Icon size={19} /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{detail.label}</span>
                          {unread && <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-orange-800">New</span>}
                        </div>
                        <h2 className="mt-1 text-base font-bold text-slate-950">{item.title || "Buukkly notification"}</h2>
                        <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-600">{item.message}</p>
                        <p className="mt-3 text-xs font-medium text-slate-400">{formatDate(item.createdAt)}</p>
                      </div>
                      {unread && (
                        <button type="button" onClick={() => markRead(item._id)} disabled={busyId === item._id}
                          className="shrink-0 rounded-lg border border-orange-200 px-3 py-2 text-xs font-bold text-orange-700 transition hover:bg-orange-50 disabled:opacity-50"
                          aria-label={`Mark notification as read: ${item.title || "notification"}`}>
                          {busyId === item._id ? "Saving…" : <><Check size={14} className="mr-1 inline" /> <span className="hidden sm:inline">Mark read</span><span className="sm:hidden">Read</span></>}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </AppLayout>
  );
}
