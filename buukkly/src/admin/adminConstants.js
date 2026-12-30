import {
  CalendarDays,
  CircleDollarSign,
  CreditCard,
  LayoutDashboard,
  Package,
  Store,
  Users,
  Wallet,
} from "lucide-react";

export const NAV_PRIMARY = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    active: true,
    subLinks: [
      "Overview",
      "Booking Activity",
      "Provider Overview",
      "Revenue & Fees",
      "Recent Reviews",
    ],
  },
  { label: "Providers", icon: Store, chevron: true },
  { label: "Services", icon: Package, chevron: true },
  { label: "Bookings", icon: CalendarDays, chevron: true },
  { label: "Customers", icon: Users, chevron: true },
  { label: "Payouts", icon: Wallet, chevron: true },
  { label: "Withdrawals", icon: CreditCard, chevron: true },
  { label: "Calendar & Integrations", icon: CircleDollarSign, chevron: true },
];

export const SPARKLINE_PATHS = [
  "0,30 20,22 40,26 60,14 80,18 100,8 120,16",
  "0,28 20,20 40,22 60,18 80,24 100,12 120,14",
  "0,32 20,24 40,18 60,22 80,12 100,16 120,6",
];

export const CHART_GEOMETRY = {
  height: 220,
  barWidth: 8,
  barGap: 2,
  groupWidth: 40,
  padLeft: 36,
  padBottom: 26,
  padRight: 10,
  ySteps: [0, 25, 50, 75, 100],
};