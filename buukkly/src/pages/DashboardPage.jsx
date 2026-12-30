import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CheckCircle,
  Clock,
  Copy,
  RefreshCcw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import AppLayout from "../components/AppLayout";
import {
  BarChart,
  LineChart,
  StatusPanel,
} from "../components/dashboard/DashboardCharts";
import { useDashboardData } from "../hooks/useDashboardData";
import {
  buildGmailShareUrl,
  formatMoney,
  getBookingDate,
} from "../utils/dashboardFormatters";
import { dashboardPageStyles as s } from "../assets/dummyStyles";
import p1Image from "../assets/P1.png";
import p5Image from "../assets/P5.png";
import whatsappLogo from "../assets/WhatsApp-Logo.wine.png";
import instaLogo from "../assets/Instagram-Glyph-Color-Logo.wine.png";
import facebookLogo from "../assets/Facebook-f_Logo-Blue-Logo.wine.png";
import gmailLogo from "../assets/logo_gmail_lockup_default_2x_r7.png";
import googleCalendarLogo from "../assets/Google_Calendar-Logo.wine.png";
import A1 from "../assets/avatars/A1.png";

const AVATAR_MAP = { "A1.png": A1 };

export default function DashboardPage() {
  const [graphFilter, setGraphFilter] = useState("daily");

  const {
    user,
    services,
    wallet,
    currency,
    loading,
    error,
    unauthorized,
    publicLink,
    copyMessage,
    copyPublicLink,
    reload,
    confirmed,
    pending,
    completed,
    noShow,
    rescheduled,
    cancelled,
    paymentFailed,
    monthlyEarningsTrend,
    bookingTrend,
    earningTrend,
    topServices,
    upcomingBookings,
  } = useDashboardData(graphFilter);

  const isTrendPositive = monthlyEarningsTrend >= 0;
  const activeCurrency = currency || wallet?.currency || "RWF";
  const gmailShareUrl = buildGmailShareUrl(publicLink);

  return (
    <AppLayout>
      <div className={s.mainContainer}>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className={s.headerTitle}>
              {user ? (
                <>
                  Welcome back,{" "}
                  <span className={s.gradientText}>
                    {user.businessName || user.name}
                  </span>
                </>
              ) : (
                "Buukkly Dashboard"
              )}
            </h1>
            <p className={s.headerSubtitle}>
              Track bookings, venue &amp; service demand, and payouts in one
              place.
            </p>
          </div>

          <div className={s.headerButtonsContainer}>
            <button
              type="button"
              onClick={reload}
              className={s.headerButton}
              disabled={loading}
            >
              <RefreshCcw className="mr-1.5 inline h-4 w-4" />
              Refresh
            </button>
            <Link to="/services" className={s.headerButton}>
              Add services
            </Link>
            <Link to="/availability" className={s.headerButton}>
              Set availability
            </Link>
            <Link to="/payments" className={s.headerButton}>
              Payment details
            </Link>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <span>{error}</span>
            {unauthorized && (
              <Link
                to="/login"
                className="font-semibold underline hover:text-rose-900"
              >
                Sign in again
              </Link>
            )}
          </div>
        )}

        <section className={s.heroGrid}>
          <div className={s.heroCard}>
            <div className={s.heroContent}>
              <h2 className={s.heroTitle}>
                Grow your service desk.
                <br />
                Fill every slot.
              </h2>
              {publicLink ? (
                <a
                  href={publicLink}
                  target="_blank"
                  rel="noreferrer"
                  className={s.heroButton}
                >
                  View booking page <ArrowRight className={s.arrowIcon} />
                </a>
              ) : (
                <Link to="/profile" className={s.heroButton}>
                  Setup booking page <ArrowRight className={s.arrowIcon} />
                </Link>
              )}
            </div>
            <div className={s.heroImageWrapper}>
              <img
                src={p1Image}
                alt="Buukkly showcase"
                className={s.heroImage}
              />
            </div>
          </div>

          <div className={s.publicLinkCard}>
            <h3 className={s.publicLinkTitle}>Public booking link</h3>
            <div className={s.publicLinkInputContainer}>
              <span className={s.publicLinkText}>
                {publicLink || "Save profile to generate..."}
              </span>
              {publicLink && (
                <button
                  type="button"
                  onClick={copyPublicLink}
                  className={s.copyButton}
                  aria-label={copyMessage || "Copy booking link"}
                >
                  <Copy className={s.copyIcon} />
                </button>
              )}
            </div>
            {copyMessage && (
              <p className="mt-1 text-xs font-medium text-emerald-600">
                {copyMessage}
              </p>
            )}
            <p className={s.publicLinkHelper}>
              Share with clients for barbers, wedding tents, halls, and event
              slots.
            </p>

            <h4 className={s.shareTitle}>Share your link</h4>
            <div className={s.socialIconsContainer}>
              {publicLink && (
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Book with us on Buukkly: ${publicLink}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className={s.socialIconLink}
                >
                  <img
                    src={whatsappLogo}
                    alt="WhatsApp"
                    className={s.socialIconImgWhatsapp}
                  />
                </a>
              )}
              <button
                type="button"
                onClick={copyPublicLink}
                disabled={!publicLink}
                title="Copy link for Instagram bio"
                className={s.socialIconLinkInstagram}
              >
                <img
                  src={instaLogo}
                  alt="Instagram"
                  className={s.socialIconImgWhatsapp}
                />
              </button>
              {gmailShareUrl && (
                <a
                  href={gmailShareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={s.socialIconLink}
                >
                  <img
                    src={facebookLogo}
                    alt="Share via email"
                    className={s.socialIconImgWhatsapp}
                  />
                </a>
              )}
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className={s.earningsCard}>
              <div className={s.earningsHeader}>
                <h3 className={s.chartTitle}>Booking Demand</h3>
                <select
                  value={graphFilter}
                  onChange={(e) => setGraphFilter(e.target.value)}
                  className={s.earningsSelect}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              {services.length === 0 ? (
                <p className="py-10 text-center text-[13px] font-medium text-slate-500">
                  Add services to start tracking demand.
                </p>
              ) : (
                <LineChart data={bookingTrend} accent={user?.brandAccent} />
              )}
            </div>

            <div className={s.earningsCard}>
              <div className={s.earningsHeader}>
                <h3 className={s.chartTitle}>Earnings Overview</h3>
                <select
                  value={graphFilter}
                  onChange={(e) => setGraphFilter(e.target.value)}
                  className={s.earningsSelect}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>

              <div className={s.earningsAmountRow}>
                <h2 className={s.earningsAmount}>
                  {formatMoney(wallet?.available || 0, activeCurrency)}
                </h2>
                <div className={s.earningsTrendContainer}>
                  <span
                    className={
                      isTrendPositive ? "text-emerald-600" : "text-rose-600"
                    }
                  >
                    {isTrendPositive ? (
                      <TrendingUp className="mr-1 inline h-4 w-4" />
                    ) : (
                      <TrendingDown className="mr-1 inline h-4 w-4" />
                    )}
                    {Math.abs(monthlyEarningsTrend).toFixed(1)}% vs last month
                  </span>
                </div>
              </div>

              <BarChart
                data={earningTrend}
                accent={user?.brandAccent}
                currency={activeCurrency}
                isMinorUnits={true}
              />
            </div>

            <div className={s.earningsCard}>
              <h3 className={s.chartTitle}>Booking Status Breakdown</h3>
              <StatusPanel
                confirmed={confirmed}
                pending={pending}
                completed={completed}
                rescheduled={rescheduled}
                cancelled={cancelled}
                paymentFailed={paymentFailed}
                noShow={noShow}
              />
            </div>
          </div>

          <aside className="space-y-6">
            <div className={s.earningsCard}>
              <h3 className={s.chartTitle}>Top Services</h3>
              {topServices.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No services listed yet.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {topServices.map((svc) => (
                    <li
                      key={svc.id || svc._id || svc.name}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{svc.name}</p>
                        {!svc.hasAvailability && (
                          <p className="text-[11px] text-amber-600">
                            No availability set
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-xs text-slate-500">
                        {svc.bookingCount}{" "}
                        {svc.bookingCount === 1 ? "booking" : "bookings"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className={s.earningsCard}>
              <h3 className={s.chartTitle}>Upcoming Bookings</h3>
              {upcomingBookings.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No upcoming reservations.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {upcomingBookings.map((booking) => {
                    const date =
                      booking.scheduledDate ||
                      getBookingDate(booking, new Date(), {
                        includeTime: true,
                      });
                    return (
                      <div
                        key={booking.id || booking._id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-2.5 dark:border-slate-800"
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={AVATAR_MAP[booking.customerAvatar] || A1}
                            alt={booking.customerName || "Guest"}
                            className={s.avatarImg}
                          />
                          <div>
                            <p className={s.bookingCustomerName}>
                              {booking.customerName || "Guest"}
                            </p>
                            <p className={s.bookingServiceName}>
                              {booking.serviceName ||
                                booking.service?.name ||
                                "Service"}
                            </p>
                          </div>
                        </div>

                        <div className={s.bookingRight}>
                          <div className={s.bookingDateTimeWrapper}>
                            <div className={s.bookingDate}>
                              <Calendar className={s.calendarIconSmall} />{" "}
                              {date.toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </div>
                            <div className={s.bookingTime}>
                              <Clock className={s.clockIconSmall} />{" "}
                              {booking.startTime && booking.endTime
                                ? `${booking.startTime} - ${booking.endTime}`
                                : date.toLocaleTimeString("en-US", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={s.earningsCard}>
              <h3 className={s.chartTitle}>Connected Tools</h3>
              <div className="mt-3 space-y-3">
                <div className={s.integrationItem}>
                  <div className={s.integrationIconBox}>
                    <img
                      src={googleCalendarLogo}
                      alt="Google Calendar"
                      className={s.integrationIconImgDefault}
                    />
                  </div>
                  <div>
                    <p className={s.integrationName}>Google Calendar</p>
                    <div className={s.integrationStatus}>
                      <CheckCircle
                        className={`${s.checkIcon} ${
                          user?.googleCalendarConnected ? "" : "opacity-30"
                        }`}
                      />{" "}
                      <span className={s.statusText}>
                        {user?.googleCalendarConnected
                          ? "Connected"
                          : "Not connected"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className={s.integrationItem}>
                  <div className={s.integrationIconBox}>
                    <img
                      src={gmailLogo}
                      alt="Gmail"
                      className={s.integrationIconImgGmail}
                    />
                  </div>
                  <div>
                    <p className={s.integrationName}>Gmail</p>
                    <div className={s.integrationStatus}>
                      <CheckCircle className={s.checkIconSmall} />{" "}
                      <span className={s.statusTextSmall}>Connected</span>
                    </div>
                  </div>
                </div>

                <div className={s.integrationsImageWrapper}>
                  <img
                    src={p5Image}
                    alt="Integration visual"
                    className={s.integrationsImage}
                  />
                </div>
              </div>
            </div>
          </aside>
        </section>
      </div>
    </AppLayout>
  );
}