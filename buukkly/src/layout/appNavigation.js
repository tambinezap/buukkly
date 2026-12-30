import {
  Bookmark,
  Briefcase,
  CalendarCheck,
  Clock,
  CreditCard,
  LayoutDashboard,
  LayoutGrid,
  Search,
  User,
} from "lucide-react";

/* ============================================================
 * Persona-aware navigation
 *
 * A user becomes a "provider" when they have a businessName set
 * (after signup, the backend fills businessName or defaults to "").
 * A user with no businessName is a customer.
 *
 * The two personas see different nav items — the same shell,
 * different content. This is how marketplaces like Booksy,
 * Fiverr, and Airbnb work.
 * ============================================================ */

/** Provider (business owner) navigation */
export const PROVIDER_NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/services", label: "Services", icon: Briefcase },
  { to: "/availability", label: "Availability", icon: Clock },
  { to: "/bookings", label: "Bookings", icon: CalendarCheck },
  { to: "/payouts", label: "Payouts", icon: CreditCard },
  { to: "/profile", label: "Business Profile", icon: User },
];

/** Customer navigation */
export const CUSTOMER_NAV = [
  { to: "/", label: "Discover", icon: LayoutGrid },
  { to: "/services", label: "Browse Services", icon: Search },
  { to: "/bookings", label: "My Bookings", icon: Bookmark },
  { to: "/profile", label: "Profile", icon: User },
];

/**
 * Determine the user's persona from the User object.
 * Returns "provider" or "customer".
 */
export const getUserPersona = (user) => {
  if (!user) return "customer";
  // A user with a businessName is a provider.
  // This matches the backend default: signup fills businessName (or leaves
  // it empty if the user signed up without a business name — see auth controller).
  // If you add a `role` field later, check that first.
  return user.businessName && user.businessName.trim() ? "provider" : "customer";
};

/** Pick the nav array matching the persona. */
export const getNavForPersona = (persona) =>
  persona === "provider" ? PROVIDER_NAV : CUSTOMER_NAV;