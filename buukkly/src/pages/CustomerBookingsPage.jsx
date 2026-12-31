import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import { cancelMyBooking, getMyBookings } from "../api/customer";

const dateLabel = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-RW", { dateStyle: "medium" }) : "Date not set";
const money = (amount, currency = "RWF") => new Intl.NumberFormat("en-RW", { style: "currency", currency: currency.toUpperCase(), maximumFractionDigits: 0 }).format(Number(amount) || 0);

export default function CustomerBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await getMyBookings();
      setBookings(data.bookings || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your bookings.");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    let active = true;
    getMyBookings()
      .then(({ data }) => { if (active) setBookings(data.bookings || []); })
      .catch((err) => { if (active) setError(err.response?.data?.message || "Could not load your bookings."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const cancel = async (booking) => {
    if (!window.confirm("Cancel this booking?")) return;
    setBusy(booking._id);
    try {
      await cancelMyBooking(booking._id);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Booking could not be cancelled.");
    } finally { setBusy(""); }
  };

  return (
    <AppLayout>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-semibold uppercase tracking-wider text-emerald-700">Customer account</p><h1 className="mt-2 text-3xl font-bold text-slate-950">My bookings</h1><p className="mt-2 text-slate-600">See your upcoming appointments and booking history.</p></div>
          <Link to="/explore" className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white">Find a service</Link>
        </div>
        {error && <p role="alert" className="mt-6 rounded-xl bg-rose-50 p-4 text-rose-700">{error}</p>}
        {loading ? <p className="py-12 text-center text-slate-500">Loading your bookings…</p> :
          bookings.length === 0 ? <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-10 text-center"><h2 className="text-lg font-semibold text-slate-900">No bookings yet</h2><p className="mt-2 text-slate-600">When you book a service using this account's email, it will appear here.</p><Link to="/explore" className="mt-5 inline-block font-semibold text-emerald-700">Explore services →</Link></div> :
          <div className="mt-8 space-y-4">{bookings.map((booking) => {
            const provider = booking.provider?.businessName || booking.provider?.name || "Provider";
            const status = String(booking.status || "pending").replaceAll("_", " ");
            const canCancel = !["cancelled","completed","no_show","pending_payment"].includes(booking.status);
            return <article key={booking._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex sm:items-center sm:justify-between">
              <div><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-slate-900">{booking.serviceName || booking.service?.name || "Service booking"}</h2><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">{status}</span></div><p className="mt-2 text-sm text-slate-600">With {provider} · {dateLabel(booking.dateKey || booking.date)} · {booking.startTime || "Time pending"}</p><p className="mt-1 text-sm font-semibold text-slate-800">{money(booking.amountMinor ?? booking.amount, booking.currency || "RWF")}</p><p className="mt-1 text-xs text-slate-400">Reference: {String(booking._id).slice(-8).toUpperCase()}</p></div>
              {canCancel && <button disabled={busy === booking._id} onClick={() => cancel(booking)} className="mt-4 rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 disabled:opacity-50 sm:mt-0">{busy === booking._id ? "Cancelling…" : "Cancel booking"}</button>}
            </article>;
          })}</div>}
      </main>
    </AppLayout>
  );
}
