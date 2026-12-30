
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { getMe } from "../api/auth";
import { listServices } from "../api/services";
import { listBookings } from "../api/bookings";
import { getPaymentOverview } from "../api/payments";
import {
  listAvailability,
  getServiceAvailability,
} from "../api/availability";

import {
  formatLocalDateKey,
  getBookingDate,
} from "../utils/dashboardFormatters";
import {
  normalizeAvailability,
  normalizeBooking,
  normalizeService,
  toId,
} from "../utils/bookingDomain";

const sumPayouts = (items = []) =>
  items.reduce(
    (sum, item) => sum + (item.providerPayoutAmount ?? item.amountMinor ?? 0),
    0
  );

const buildMonthWeeks = (referenceDate) => {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const weeks = [];
  let cursor = new Date(year, month, 1);
  let weekNum = 1;

  while (cursor.getMonth() === month) {
    const start = new Date(cursor);
    const end = new Date(cursor);
    end.setDate(end.getDate() + 7);
    weeks.push({ start, end, weekNum });
    weekNum++;
    cursor = end;
  }

  return weeks;
};

async function fetchAvailabilityMap(rawServices) {
  const map = {};

  // 1) Try bulk provider availability endpoint if present
  if (typeof listAvailability === "function") {
    try {
      const res = await listAvailability();
      const docs = res?.data?.availability || res?.data?.items || [];
      for (const doc of docs) {
        const normalized = normalizeAvailability(doc);
        if (normalized?.serviceId) {
          map[normalized.serviceId] = normalized;
        }
      }
      if (Object.keys(map).length > 0) return map;
    } catch {
      // Fall through to per-service lookup
    }
  }

  // 2) Fetch per-service availability in parallel (matches GET /api/services/:id/availability)
  const results = await Promise.allSettled(
    rawServices.map((svc) => getServiceAvailability(toId(svc)))
  );

  results.forEach((result, idx) => {
    if (result.status !== "fulfilled") return;
    const doc = result.value?.data?.availability;
    const normalized = normalizeAvailability(doc);
    const svcId = normalized?.serviceId || toId(rawServices[idx]);
    if (normalized && svcId) {
      map[svcId] = normalized;
    }
  });

  return map;
}

export function useDashboardData(graphFilter = "daily") {
  const [user, setUser] = useState(null);
  const [rawServices, setRawServices] = useState([]);
  const [availabilityByServiceId, setAvailabilityByServiceId] = useState({});
  const [rawBookings, setRawBookings] = useState([]);
  const [wallet, setWallet] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unauthorized, setUnauthorized] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");

  const copyTimerRef = useRef(null);
  const requestIdRef = useRef(0);

  const loadDashboard = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!localStorage.getItem("token")) {
      setUser(null);
      setRawServices([]);
      setAvailabilityByServiceId({});
      setRawBookings([]);
      setWallet(null);
      setError("");
      setUnauthorized(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setUnauthorized(false);

    try {
      const [meRes, servicesRes, bookingsRes, paymentsRes] =
        await Promise.all([
          getMe(),
          listServices(),
          listBookings(),
          getPaymentOverview(),
        ]);

      if (requestId !== requestIdRef.current) return;

      const nextUser = meRes?.data?.user ?? null;
      const nextServices = servicesRes?.data?.services ?? [];
      const nextBookings = bookingsRes?.data?.bookings ?? [];
      const nextWallet = paymentsRes?.data?.wallet ?? null;

      const availMap = await fetchAvailabilityMap(nextServices);
      if (requestId !== requestIdRef.current) return;

      setUser(nextUser);
      setRawServices(nextServices);
      setAvailabilityByServiceId(availMap);
      setRawBookings(nextBookings);
      setWallet(nextWallet);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      if (err?.response?.status === 401) {
        localStorage.removeItem("token");
        setUser(null);
        setUnauthorized(true);
      }

      setError(
        err?.response?.data?.message || "Failed to load dashboard data."
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initialize = async () => {
      if (!active) return;
      await loadDashboard();
    };
    initialize();

    return () => {
      active = false;
      requestIdRef.current++;
      window.clearTimeout(copyTimerRef.current);
    };
  }, [loadDashboard]);

  // Unified domain entities
  const services = useMemo(
    () =>
      rawServices.map((svc) =>
        normalizeService(svc, availabilityByServiceId)
      ),
    [rawServices, availabilityByServiceId]
  );

  const servicesById = useMemo(() => {
    const map = {};
    for (const svc of services) map[svc.id] = svc;
    return map;
  }, [services]);

  const bookings = useMemo(
    () => rawBookings.map((b) => normalizeBooking(b, servicesById)),
    [rawBookings, servicesById]
  );

  const currency =
    services[0]?.currency ||
    wallet?.currency ||
    "RWF";

  const publicLink = user?.slug
    ? `${window.location.origin}/book/${encodeURIComponent(user.slug)}`
    : "";

  const statusCounts = useMemo(() => {
    let confirmed = 0;
    let pending = 0;
    let completed = 0;
    let noShow = 0;
    let rescheduled = 0;
    let cancelled = 0;
    let paymentFailed = 0;
    const paid = [];

    for (const booking of bookings) {
      if (booking.status === "confirmed") confirmed++;
      else if (
        booking.status === "pending" ||
        booking.status === "pending_payment"
      )
        pending++;
      else if (booking.status === "completed") completed++;
      else if (booking.status === "no_show") noShow++;
      else if (booking.status === "cancelled") cancelled++;
      else if (booking.status === "payment_failed") paymentFailed++;

      if (booking.isRescheduled) rescheduled++;
      if (booking.paymentStatus === "paid") paid.push(booking);
    }

    return {
      confirmed,
      pending,
      completed,
      noShow,
      rescheduled,
      cancelled,
      paymentFailed,
      paid,
    };
  }, [bookings]);

  const monthlyEarningsTrend = useMemo(() => {
    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    const prevMonth = curMonth === 0 ? 11 : curMonth - 1;
    const prevYear = curMonth === 0 ? curYear - 1 : curYear;

    let currentEarnings = 0;
    let prevEarnings = 0;

    for (const booking of statusCounts.paid) {
      const date = booking.scheduledDate || getBookingDate(booking, now);
      const amount = booking.providerPayoutAmount ?? booking.amountMinor ?? 0;

      if (date.getMonth() === curMonth && date.getFullYear() === curYear) {
        currentEarnings += amount;
      } else if (
        date.getMonth() === prevMonth &&
        date.getFullYear() === prevYear
      ) {
        prevEarnings += amount;
      }
    }

    if (prevEarnings === 0) return currentEarnings > 0 ? 100 : 0;
    return ((currentEarnings - prevEarnings) / prevEarnings) * 100;
  }, [statusCounts.paid]);

  const buildTrendSeries = useCallback(
    (sourceItems, aggregator) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const year = today.getFullYear();
      const month = today.getMonth();

      const dated = sourceItems.map((item) => ({
        item,
        date: item.scheduledDate || getBookingDate(item, today),
      }));

      if (graphFilter === "daily") {
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        return Array.from({ length: daysInMonth }, (_, i) => {
          const date = new Date(year, month, i + 1);
          const matches = dated
            .filter(
              ({ date: d }) =>
                d.getFullYear() === year &&
                d.getMonth() === month &&
                d.getDate() === i + 1
            )
            .map(({ item }) => item);

          return {
            label: formatLocalDateKey(date),
            short: `${i + 1}`,
            value: aggregator(matches),
          };
        });
      }

      if (graphFilter === "weekly") {
        return buildMonthWeeks(today).map(({ start, end, weekNum }) => {
          const matches = dated
            .filter(({ date: d }) => d >= start && d < end)
            .map(({ item }) => item);

          return {
            label: `Week ${weekNum}`,
            short: `W${weekNum}`,
            value: aggregator(matches),
          };
        });
      }

      if (graphFilter === "monthly") {
        return Array.from({ length: 12 }, (_, i) => {
          const date = new Date(year, i, 1);
          const matches = dated
            .filter(
              ({ date: d }) => d.getFullYear() === year && d.getMonth() === i
            )
            .map(({ item }) => item);

          return {
            label: date.toLocaleDateString("en-US", { month: "long" }),
            short: date.toLocaleDateString("en-US", { month: "short" }),
            value: aggregator(matches),
          };
        });
      }

      if (graphFilter === "yearly") {
        return Array.from({ length: 5 }, (_, i) => {
          const currentYear = year - (4 - i);
          const matches = dated
            .filter(({ date: d }) => d.getFullYear() === currentYear)
            .map(({ item }) => item);

          return {
            label: `${currentYear}`,
            short: `${currentYear}`,
            value: aggregator(matches),
          };
        });
      }

      return [];
    },
    [graphFilter]
  );

  const bookingTrend = useMemo(
    () => buildTrendSeries(bookings, (items) => items.length),
    [bookings, buildTrendSeries]
  );

  const earningTrend = useMemo(
    () => buildTrendSeries(statusCounts.paid, sumPayouts),
    [statusCounts.paid, buildTrendSeries]
  );

  const topServices = useMemo(() => {
    const counts = new Map();
    for (const booking of bookings) {
      if (booking.serviceId) {
        counts.set(booking.serviceId, (counts.get(booking.serviceId) ?? 0) + 1);
      }
    }

    return services
      .map((service) => ({
        ...service,
        bookingCount: counts.get(service.id) ?? 0,
      }))
      .sort((a, b) => b.bookingCount - a.bookingCount)
      .slice(0, 4);
  }, [bookings, services]);

  const upcomingBookings = useMemo(() => {
    const now = new Date();
    const blocked = new Set(["cancelled", "payment_failed"]);

    return bookings
      .filter(
        (booking) =>
          booking.scheduledDate >= now && !blocked.has(booking.status)
      )
      .sort((a, b) => a.scheduledDate - b.scheduledDate)
      .slice(0, 3);
  }, [bookings]);

  const copyPublicLink = useCallback(async () => {
    if (!publicLink || !navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(publicLink);
      setCopyMessage("Copied");
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopyMessage(""), 1800);
    } catch {
      setCopyMessage("Copy failed");
    }
  }, [publicLink]);

  return {
    user,
    services,
    servicesById,
    availabilityByServiceId,
    bookings,
    wallet,
    currency,
    loading,
    error,
    unauthorized,
    publicLink,
    copyMessage,
    copyPublicLink,
    reload: loadDashboard,
    ...statusCounts,
    monthlyEarningsTrend,
    bookingTrend,
    earningTrend,
    topServices,
    upcomingBookings,
  };
}
