
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  BellRing,
  CalendarCheck,
  CalendarDays,
  Clock,
  Copy,
  Globe,
  RefreshCcw,
  Save,
  Shield,
  Users,
  Wand2,
  Zap,
} from "lucide-react";

import AppLayout from "../components/AppLayout";
import { getMe, updateProfile } from "../api/auth";
import { getServices } from "../api/services";
import { getServiceAvailability } from "../api/availability";
import { getGoogleConnectUrl } from "../api/integrations";
import { formatMoney } from "../utils/dashboardFormatters";
import { profileStyles as s } from "../assets/dummyStyles";

import p2Image from "../assets/P2.png";
import googleCalendarLogo from "../assets/Google_Calendar-Logo.wine.png";
import gmailLogo from "../assets/logo_gmail_lockup_default_2x_r7.png";
import stripeLogo from "../assets/stripeicon.jpeg";

import coralBanner from "../assets/P6.png";
import purpleBanner from "../assets/purple.png";
import redBanner from "../assets/red.png";
import yellowBanner from "../assets/yellow.png";
import whiteBanner from "../assets/white.png";

const DEFAULT_TIMEZONE = "Africa/Kigali";
const DEFAULT_BRAND_THEME = "coral";
const DEFAULT_BRAND_ACCENT = "#f26e3d";

const brandThemeOptions = [
  {
    id: "coral",
    label: "Coral",
    accent: "#f26e3d",
    panel: "rgba(242, 110, 61, 0.1)",
    swatch: "bg-[#f26e3d]",
    banner: coralBanner,
    bg: "bg-[#fff8f5]",
    gradient: "from-[#f26e3d]/20 via-transparent to-[#0e2129]/10",
  },
  {
    id: "indigo",
    label: "Indigo",
    accent: "#3b4cca",
    panel: "rgba(59, 76, 202, 0.08)",
    swatch: "bg-[#3b4cca]",
    banner: purpleBanner,
    bg: "bg-[#f5f6ff]",
    gradient: "from-[#3b4cca]/20 via-transparent to-[#0e2129]/10",
  },
  {
    id: "rose",
    label: "Terracotta",
    accent: "#c95a4f",
    panel: "rgba(201, 90, 79, 0.09)",
    swatch: "bg-[#c95a4f]",
    banner: redBanner,
    bg: "bg-[#fff6f5]",
    gradient: "from-[#c95a4f]/20 via-transparent to-[#0e2129]/10",
  },
  {
    id: "amber",
    label: "Amber",
    accent: "#d97706",
    panel: "rgba(217, 119, 6, 0.09)",
    swatch: "bg-[#d97706]",
    banner: yellowBanner,
    bg: "bg-[#fffaf0]",
    gradient: "from-[#d97706]/20 via-transparent to-[#0e2129]/10",
  },
  {
    id: "slate",
    label: "Slate",
    accent: "#0e2129",
    panel: "rgba(14, 33, 41, 0.06)",
    swatch: "bg-[#0e2129]",
    banner: whiteBanner,
    bg: "bg-[#f4f6f7]",
    gradient: "from-[#0e2129]/15 via-transparent to-transparent",
  },
];

const THEME_BY_ID = Object.fromEntries(
  brandThemeOptions.map((t) => [t.id, t])
);

const normalizeTimezone = (tz) => {
  const cleaned = String(tz || "").trim();
  if (!cleaned || cleaned.toLowerCase() === "aasia/kolkata") {
    return DEFAULT_TIMEZONE;
  }
  return cleaned;
};

const getCalendarMessage = (value) => {
  switch (String(value || "").toLowerCase()) {
    case "connected":
      return "Google Calendar connected successfully.";
    case "cancelled":
      return "Google Calendar connection was cancelled.";
    case "error":
      return "Could not connect Google Calendar. Please try again.";
    default:
      return "";
  }
};

const formatMinutesToLabel = (mins) => {
  if (!Number.isFinite(mins)) return "10:00 AM";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
};

export default function ProfilePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const calendarNotice = searchParams.get("calendar");

  const [user, setUser] = useState(null);
  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [availability, setAvailability] = useState(null);

  const [form, setForm] = useState({
    businessName: "Buukkly Studio",
    businessDescription: "",
    timezone: DEFAULT_TIMEZONE,
    brandTheme: DEFAULT_BRAND_THEME,
    brandAccent: DEFAULT_BRAND_ACCENT,
  });

  const [loading, setLoading] = useState(false);
  const [connectingCalendar, setConnectingCalendar] = useState(false);
  const [message, setMessage] = useState("");
  const [dismissedCalendarNotice, setDismissedCalendarNotice] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const copyTimerRef = useRef(null);

  const activeCalendarNotice =
    calendarNotice && calendarNotice !== dismissedCalendarNotice
      ? calendarNotice
      : "";
  const displayMessage = message || getCalendarMessage(activeCalendarNotice);

  const activeTheme =
    THEME_BY_ID[form.brandTheme] || THEME_BY_ID[DEFAULT_BRAND_THEME];
  const previewBannerImage = activeTheme.banner || coralBanner;
  const dynamicThemeUI = {
    bg: activeTheme.bg,
    gradient: activeTheme.gradient,
  };

  const brandStyleVars = useMemo(
    () => ({
      "--text": "#0e2129",
      "--text-h": "#0e2129",
      "--bg": "#ffffff",
      "--border": "rgba(14, 33, 41, 0.15)",
      "--code-bg": "rgba(14, 33, 41, 0.06)",
      "--accent": form.brandAccent || DEFAULT_BRAND_ACCENT,
      "--accent-bg": activeTheme.panel,
      "--accent-border": "rgba(242, 110, 61, 0.5)",
      "--social-bg": "rgba(14, 33, 41, 0.05)",
      "--shadow":
        "rgba(14, 33, 41, 0.12) 0 10px 15px -3px, rgba(14, 33, 41, 0.06) 0 4px 6px -2px",
      "--brand-accent": form.brandAccent || DEFAULT_BRAND_ACCENT,
      "--brand-panel": activeTheme.panel,
    }),
    [form.brandAccent, activeTheme.panel]
  );

  const publicLink = useMemo(() => {
    const slug = (user?.slug || "").trim();
    if (!slug) return "";
    return `${window.location.origin}/book/${encodeURIComponent(slug)}`;
  }, [user?.slug]);

  const selectedService = useMemo(
    () =>
      services.find(
        (s) => String(s._id || s.id) === String(selectedServiceId)
      ) ||
      services[0] ||
      null,
    [services, selectedServiceId]
  );

  const previewSlots = useMemo(() => {
    const weekly = availability?.weekly || [];
    const openDay = weekly.find((d) => d.isOpen && d.ranges?.length);
    const firstRange = openDay?.ranges?.[0];
    const step = availability?.slotMinutes || 30;
    if (!firstRange) return ["10:00 AM", "11:30 AM"];
    const slots = [formatMinutesToLabel(firstRange.start)];
    const nextStart = firstRange.start + step;
    if (nextStart < firstRange.end) {
      slots.push(formatMinutesToLabel(nextStart));
    }
    return slots;
  }, [availability]);

  const loadAvailabilityForService = useCallback(async (serviceId) => {
    if (!serviceId) {
      setAvailability(null);
      return;
    }
    try {
      const { data } = await getServiceAvailability(serviceId);
      setAvailability(data?.availability || null);
    } catch {
      setAvailability(null);
    }
  }, [setAvailability]);

  const loadUser = useCallback(async () => {
    if (!localStorage.getItem("token")) {
      setMessage("Please log in before editing your Buukkly profile.");
      return;
    }

    try {
      const [meRes, servicesRes] = await Promise.all([
        getMe(),
        getServices().catch(() => ({ data: { services: [] } })),
      ]);

      const nextUser = meRes?.data?.user;
      if (!nextUser) {
        setMessage("Could not load profile details.");
        return;
      }

      const nextServices = servicesRes?.data?.services || [];
      setUser(nextUser);
      setServices(nextServices);

      const themeKey = THEME_BY_ID[nextUser.brandTheme]
        ? nextUser.brandTheme
        : DEFAULT_BRAND_THEME;

      setForm({
        businessName: nextUser.businessName || "Buukkly Studio",
        businessDescription: nextUser.businessDescription || "",
        timezone: normalizeTimezone(nextUser.timezone),
        brandTheme: themeKey,
        brandAccent:
          nextUser.brandAccent ||
          THEME_BY_ID[themeKey].accent ||
          DEFAULT_BRAND_ACCENT,
      });

      const firstServiceId = String(
        nextServices[0]?._id || nextServices[0]?.id || ""
      );
      setSelectedServiceId(firstServiceId);
      if (firstServiceId) {
        await loadAvailabilityForService(firstServiceId);
      }
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Could not load profile details."
      );
    }
  }, [
    loadAvailabilityForService,
    setMessage,
    setUser,
    setServices,
    setForm,
    setSelectedServiceId,
  ]);

  // Initial load + timer cleanup
  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      if (!cancelled) {
        await loadUser();
      }
    };
    void run();

    return () => {
      cancelled = true;
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, [loadUser]);

  // Clean ?calendar=... query param outside synchronous effect setState
  useEffect(() => {
    if (!calendarNotice) return;

    const timer = window.setTimeout(() => {
      setDismissedCalendarNotice(calendarNotice);
      const next = new URLSearchParams(searchParams);
      next.delete("calendar");
      setSearchParams(next, { replace: true });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [calendarNotice, searchParams, setSearchParams]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleServiceChange = async (event) => {
    const id = event.target.value;
    setSelectedServiceId(id);
    await loadAvailabilityForService(id);
  };

  const chooseTheme = (theme) => {
    setForm((prev) => ({
      ...prev,
      brandTheme: theme.id,
      brandAccent: theme.accent,
    }));
  };

  const copyPublicLink = async () => {
    if (!publicLink || !navigator?.clipboard?.writeText) return;
    await navigator.clipboard.writeText(publicLink);
    setCopyMessage("Copied!");
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyMessage(""), 1800);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!localStorage.getItem("token")) {
      setDismissedCalendarNotice(calendarNotice || "");
      setMessage("Please log in before editing your Buukkly profile.");
      return;
    }

    setLoading(true);
    setDismissedCalendarNotice(calendarNotice || "");
    setMessage("");

    try {
      const payload = {
        ...form,
        timezone: normalizeTimezone(form.timezone),
      };
      const { data } = await updateProfile(payload);
      setUser(data.user);
      setMessage("Profile updated successfully.");
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  const connectGoogleCalendar = async () => {
    setConnectingCalendar(true);
    setDismissedCalendarNotice(calendarNotice || "");
    setMessage("");

    try {
      const { data } = await getGoogleConnectUrl();
      window.location.href = data.url;
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Could not start Google Calendar connection."
      );
      setConnectingCalendar(false);
    }
  };

  const getMessageBannerClass = (msg) => {
    if (!msg) return "";
    const lower = msg.toLowerCase();
    return lower.includes("success") ||
      lower.includes("updated") ||
      lower.includes("connected")
      ? s.messageBannerSuccess
      : s.messageBannerError;
  };

  const isCalendarConnected = Boolean(user?.googleCalendarConnected);
  const servicePriceText = selectedService
    ? formatMoney(
        selectedService.pricing?.amount ?? 0,
        selectedService.pricing?.currency || "RWF"
      )
    : formatMoney(0, "RWF");
  const serviceDuration = selectedService?.timing?.durationMinutes ?? 45;

  return (
    <AppLayout>
      <div className={s.pageLayout} style={brandStyleVars}>
        {/* LEFT COLUMN */}
        <div className={s.leftColumn}>
          <div className={s.headerRow}>
            <div className={s.headerTextBlock}>
              <h3 className={s.profileLabel}>Buukkly Profile</h3>
              <h1 className={s.mainHeading}>
                Shape your{" "}
                <span className={s.headingGradientPublic}>public</span>
                <br />
                <span className={s.headingGradientBooking}>
                  booking{" "}
                  <span className={s.headingGradientBookingInner}>
                    experience
                  </span>
                </span>
              </h1>
              <p className={s.subHeading}>
                Configure your business owner details, services, availability,
                and public link before opening your dashboard.
              </p>
            </div>
            <div className={s.illustrationContainer}>
              <img
                src={p2Image}
                alt="Buukkly profile illustration"
                className={s.illustrationImg}
              />
            </div>
          </div>

          {/* Public Booking Link Card */}
          <div className={s.linkCard}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className={s.linkCardTitle}>Public booking link</h4>
              <Link
                to="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#f26e3d] hover:underline"
              >
                Continue to Dashboard <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className={s.linkRow}>
              <div className={s.linkBar}>
                <span className={s.linkText}>
                  {publicLink || "Save your profile slug to generate your link"}
                </span>
                {publicLink && (
                  <button
                    type="button"
                    onClick={copyPublicLink}
                    className={s.linkCopyButtonSmall}
                    aria-label="Copy public booking link"
                  >
                    <Copy className={s.iconSmall} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={copyPublicLink}
                disabled={!publicLink}
                className={s.linkCopyButtonMain}
              >
                <Wand2 className={s.iconSmall} />
                {copyMessage || "Copy link"}
              </button>
            </div>
            <div className={s.linkLiveIndicator}>
              <BadgeCheck className={s.iconSmall} />
              <span>
                {user?.name ? `Owner: ${user.name}` : "Buukkly provider link"}
                {availability?.timezone
                  ? ` · Schedule TZ: ${availability.timezone}`
                  : ""}
              </span>
            </div>
          </div>

          {/* Integrations Grid */}
          <div className={s.integrationsGrid}>
            <div className={s.integrationCard}>
              <div className={s.integrationHeader}>
                <div className={s.integrationLogoBox}>
                  <img
                    src={stripeLogo}
                    alt="Stripe"
                    className={s.integrationLogoImg}
                  />
                </div>
                <span className={s.integrationLabel}>Stripe</span>
              </div>
              <h4 className={s.integrationStatusConfigured}>
                {user?.stripeConfigured ? "Configured" : "Pending"}{" "}
                <BadgeCheck className={s.integrationCheckIcon} />
              </h4>
              <p className={s.integrationDesc}>
                Collect payments securely via Stripe.
              </p>
              <div className={s.integrationInfoPill}>
                Platform payment gateway
              </div>
            </div>

            <div className={s.integrationCard}>
              <div className={s.integrationHeader}>
                <div className={s.integrationLogoBox}>
                  <img
                    src={googleCalendarLogo}
                    alt="Calendar"
                    className={s.integrationLogoImg}
                  />
                </div>
                <span className={s.integrationLabel}>Calendar</span>
              </div>
              <h4 className={s.integrationStatusConnected}>
                {isCalendarConnected ? "Connected" : "Not connected"}{" "}
                {isCalendarConnected ? (
                  <BadgeCheck className={s.integrationCheckIcon} />
                ) : (
                  <CalendarCheck className={s.integrationCheckIcon} />
                )}
              </h4>
              <p className={s.integrationDesc}>
                Bookings sync with your connected calendar.
              </p>
              <button
                type="button"
                onClick={connectGoogleCalendar}
                disabled={connectingCalendar}
                className={s.integrationManageButton}
              >
                {connectingCalendar
                  ? "Wait..."
                  : isCalendarConnected
                  ? "Manage"
                  : "Connect"}
              </button>
            </div>

            <div className={s.integrationCard}>
              <div className={s.integrationHeader}>
                <div className={s.integrationLogoBox}>
                  <img
                    src={gmailLogo}
                    alt="Emails"
                    className={s.integrationLogoImg}
                  />
                </div>
                <span className={s.integrationLabel}>Emails</span>
              </div>
              <h4 className={s.integrationStatusConfigured}>
                Configured <BadgeCheck className={s.integrationCheckIcon} />
              </h4>
              <p className={s.integrationDesc}>
                Customers receive email updates.
              </p>
              <div className={s.integrationInfoPill}>
                Automatic booking emails
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className={s.rightColumn}>
          <div className={s.formHeader}>
            <div className={s.formHeaderIcon}>
              <Users className={s.formHeaderUserIcon} />
            </div>
            <div>
              <h2 className={s.formTitle}>Buukkly business details</h2>
              <p className={s.formSubtitle}>
                {user?.email ? `Account: ${user.email}` : "Update your profile info"}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className={s.form}>
            <div>
              <label className={s.inputLabel}>Business Name</label>
              <div className={s.inputWrapper}>
                <input
                  name="businessName"
                  value={form.businessName}
                  onChange={handleChange}
                  className={s.textInput}
                />
                <Globe className={s.inputIconRight} />
              </div>
            </div>

            <div>
              <label className={s.inputLabel}>Business Description</label>
              <textarea
                name="businessDescription"
                value={form.businessDescription}
                onChange={handleChange}
                rows={3}
                className={s.textareaInput}
              />
            </div>

            <div className={s.twoColGrid}>
              <div>
                <label className={s.inputLabel}>Timezone</label>
                <div className={s.inputWrapper}>
                  <Globe className={s.inputIconLeft} />
                  <select
                    name="timezone"
                    value={form.timezone}
                    onChange={handleChange}
                    className={s.selectInput}
                  >
                    <option value="Africa/Kigali">Africa/Kigali</option>
                    <option value="Asia/Kolkata">Asia/Kolkata</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={s.inputLabel}>Accent color</label>
                <div className={s.colorInputRow}>
                  <input
                    name="brandAccent"
                    type="color"
                    value={form.brandAccent}
                    onChange={handleChange}
                    className={s.colorPicker}
                  />
                  <input
                    type="text"
                    name="brandAccent"
                    value={form.brandAccent.toUpperCase()}
                    onChange={handleChange}
                    className={s.colorTextInput}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className={s.inputLabel}>Theme</label>
              <div className={s.themeSwatches}>
                {brandThemeOptions.map((theme) => {
                  const isSelected = form.brandTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => chooseTheme(theme)}
                      className={
                        isSelected ? s.themeBtnActive : s.themeBtnInactive
                      }
                    >
                      <span className={`${s.themeSwatch} ${theme.swatch}`} />
                      {theme.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={loading} className={s.saveButton}>
                <Save className={s.saveButtonIcon} />
                {loading ? "Saving..." : "Save profile settings"}
              </button>
              <button
                type="button"
                onClick={loadUser}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(14,33,41,0.15)] px-3.5 py-2.5 text-sm font-medium text-[#0e2129]"
              >
                <RefreshCcw className="h-4 w-4" />
                Reload
              </button>
            </div>

            {displayMessage && (
              <div
                role="status"
                className={`${s.messageBanner} ${getMessageBannerClass(
                  displayMessage
                )}`}
              >
                <AlertCircle className={s.messageBannerIcon} />
                {displayMessage}
              </div>
            )}
          </form>
        </div>

        {/* BOTTOM FULL WIDTH AREA (Preview + Customer View) */}
        <div className={s.bottomFullWidth} style={brandStyleVars}>
          <div className={s.previewContainer}>
            <div className={s.previewBanner}>
              <div className={s.previewBannerBg}>
                <img
                  src={previewBannerImage}
                  alt="Buukkly brand banner"
                  className={s.previewBannerImg}
                  style={{
                    WebkitMaskImage:
                      "linear-gradient(to right, transparent, black 80%)",
                    maskImage:
                      "linear-gradient(to right, transparent, black 80%)",
                  }}
                />
                <div className={s.previewBannerOverlay} />
              </div>

              <div className={s.previewBannerContent}>
                <div className={s.previewAvatarRow}>
                  <div className={s.previewAvatar}>
                    {(form.businessName || "B").slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <div className={s.previewLabel}>Buukkly public preview</div>
                    <h2 className={s.previewTitle}>
                      {form.businessName || "Buukkly Studio"}
                    </h2>
                  </div>
                </div>
                {form.businessDescription && (
                  <p className={s.previewDesc}>{form.businessDescription}</p>
                )}
              </div>
            </div>

            <div className={s.previewFeatureCard}>
              <div className={s.featureItem}>
                <div className={s.featureIconBox}>
                  <CalendarDays className={s.featureIcon} />
                </div>
                <div>
                  <h5 className={s.featureTitle}>Easy Booking</h5>
                  <p className={s.featureText}>
                    Book your service slot in a few clicks.
                  </p>
                </div>
              </div>
              <div className={s.featureItem}>
                <div className={s.featureIconBox}>
                  <Shield className={s.featureIcon} />
                </div>
                <div>
                  <h5 className={s.featureTitle}>Secure Payments</h5>
                  <p className={s.featureText}>
                    Powered by Stripe for safe transactions.
                  </p>
                </div>
              </div>
              <div className={s.featureItem}>
                <div className={s.featureIconBox}>
                  <BellRing className={s.featureIcon} />
                </div>
                <div>
                  <h5 className={s.featureTitle}>Instant Updates</h5>
                  <p className={s.featureText}>
                    Get email &amp; calendar reminders.
                  </p>
                </div>
              </div>
              <div className={s.featureItem}>
                <div className={s.featureIconBox}>
                  <Zap className={s.featureIcon} />
                </div>
                <div>
                  <h5 className={s.featureTitle}>Hassle-free</h5>
                  <p className={s.featureText}>
                    Manage bookings anytime, anywhere.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Customer View Section (Driven by Service + Availability) */}
          <div className={s.customerViewContainer}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className={s.customerViewLabel}>Customer view</div>
              {services.length > 0 && (
                <select
                  value={selectedService?._id || selectedService?.id || ""}
                  onChange={handleServiceChange}
                  className="rounded-lg border border-[rgba(14,33,41,0.15)] bg-white px-2.5 py-1 text-xs font-medium text-[#0e2129]"
                >
                  {services.map((svc) => (
                    <option key={svc._id || svc.id} value={svc._id || svc.id}>
                      {svc.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className={`${s.customerViewCard} ${dynamicThemeUI.bg}`}>
              <div
                className={`${s.customerViewOverlay} ${dynamicThemeUI.gradient}`}
              />
              <div className={s.customerViewContent}>
                <div
                  className={s.customerAvatar}
                  style={{ backgroundColor: form.brandAccent }}
                >
                  {(selectedService?.name || form.businessName || "B")
                    .slice(0, 1)
                    .toUpperCase()}
                </div>
                <h3 className={s.customerName}>
                  {selectedService?.name || form.businessName || "Buukkly Studio"}
                </h3>
                <div className={s.customerMeta}>
                  <span className={s.customerMetaItem}>
                    <Clock className={s.customerMetaIcon} /> {serviceDuration}{" "}
                    min
                  </span>
                  <span className={s.customerMetaItem}>
                    {servicePriceText}
                  </span>
                </div>
                <div className={s.customerTimeslotSection}>
                  <div className={s.timeslotLabel}>
                    {availability
                      ? `Select Time (${availability.slotMinutes}m slots)`
                      : "No availability set for this service"}
                  </div>
                  {previewSlots.map((slot, idx) => (
                    <button
                      key={slot}
                      type="button"
                      className={
                        idx === 0 ? s.timeslotActiveBtn : s.timeslotInactiveBtn
                      }
                      style={
                        idx === 0
                          ? { backgroundColor: form.brandAccent }
                          : undefined
                      }
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={s.customerViewHint}>
              <Wand2 className={s.hintIcon} />
              <span>
                Preview your Buukkly booking page.
                <br />
                Reflects live service pricing, duration &amp; schedule.
              </span>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}