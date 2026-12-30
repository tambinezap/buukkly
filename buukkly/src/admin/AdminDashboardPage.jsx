
// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//   Bell,
//   CalendarDays,
//   CalendarX,
//   ChevronDown,
//   ChevronRight,
//   CircleDollarSign,
//   Clock,
//   CreditCard,
//   LayoutDashboard,
//   Loader2,
//   LogOut,
//   Menu,
//   MoreHorizontal,
//   Moon,
//   Package,
//   Search,
//   Store,
//   Sun,
//   Users,
//   Wallet,
//   X,
// } from "lucide-react";
// import { getAdminDashboard, updateWithdrawalStatus } from "../api/admin";
// import { arrogantAdminDashboardPageStyles as s } from "../assets/dummyStyles";

// /* ============================================================
//  * Constants
//  * ============================================================ */

// const TERMINAL_WITHDRAWAL_STATUSES = ["paid", "rejected"];

// const NAV_PRIMARY = [
//   {
//     label: "Dashboard",
//     icon: LayoutDashboard,
//     active: true,
//     subLinks: [
//       "Overview",
//       "Booking Activity",
//       "Provider Overview",
//       "Revenue & Fees",
//       "Recent Reviews",
//     ],
//   },
//   { label: "Providers", icon: Store, chevron: true },
//   { label: "Services", icon: Package, chevron: true },
//   { label: "Bookings", icon: CalendarDays, chevron: true },
//   { label: "Customers", icon: Users, chevron: true },
//   { label: "Payouts", icon: Wallet, chevron: true },
//   { label: "Withdrawals", icon: CreditCard, chevron: true },
//   { label: "Calendar & Integrations", icon: CircleDollarSign, chevron: true },
// ];

// const FALLBACK_CHART_DATA = [
//   { m: "Jan", bookings: 42, payouts: 28 },
//   { m: "Feb", bookings: 48, payouts: 32 },
//   { m: "Mar", bookings: 52, payouts: 34 },
//   { m: "Apr", bookings: 44, payouts: 30 },
//   { m: "May", bookings: 58, payouts: 40 },
//   { m: "Jun", bookings: 62, payouts: 42 },
//   { m: "Jul", bookings: 70, payouts: 46 },
//   { m: "Aug", bookings: 64, payouts: 44 },
//   { m: "Sep", bookings: 72, payouts: 50 },
//   { m: "Oct", bookings: 78, payouts: 54 },
//   { m: "Nov", bookings: 66, payouts: 48 },
//   { m: "Dec", bookings: 82, payouts: 58 },
// ];

// /* ============================================================
//  * Pure helpers
//  * ============================================================ */

// const formatMoney = (amount = 0, currency = "INR") =>
//   new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
//     amount / 100
//   );

// const formatNumber = (n = 0) =>
//   new Intl.NumberFormat("en-IN").format(Number.isFinite(n) ? n : 0);

// const isTerminalWithdrawalStatus = (status) =>
//   TERMINAL_WITHDRAWAL_STATUSES.includes(status);

// const formatStatusLabel = (status = "") =>
//   status ? `${status.slice(0, 1).toUpperCase()}${status.slice(1)}` : "";

// const resolveProviderName = (item) =>
//   item?.userId?.businessName ||
//   item?.userId?.name ||
//   item?.provider?.businessName ||
//   item?.provider?.name ||
//   item?.businessName ||
//   item?.name ||
//   "Provider";

// const resolvePayoutAccountLine = (withdrawal) => {
//   const snap = withdrawal?.payoutSnapshot || {};
//   if (snap.bankname && snap.accountLast4)
//     return `${snap.bankname} • **** ${snap.accountLast4}`;
//   if (snap.bankname) return snap.bankname;
//   if (snap.upiId) return snap.upiId;
//   if (snap.accountLast4) return `**** ${snap.accountLast4}`;
//   return withdrawal?.accountDetails || "UPI Connection";
// };

// const bookingStatusClass = (status, dark) => {
//   const st = String(status || "").toLowerCase();
//   if (st === "confirmed" || st === "completed" || st === "paid")
//     return s.bookingStatusConfirmed;
//   if (st === "cancelled" || st === "rejected")
//     return dark ? s.bookingStatusCancelledDark : s.bookingStatusCancelled;
//   return s.bookingStatusPending;
// };

// // Aggregates recent bookings into top-services when API does not supply them.
// const computeTopServices = (apiList, bookings) => {
//   if (apiList.length > 0) return apiList;
//   const byName = {};
//   for (const b of bookings) {
//     const name = b.serviceId?.name || "Service";
//     byName[name] = byName[name] || { name, count: 0, amount: 0 };
//     byName[name].count += 1;
//     byName[name].amount += Number(b.amount || 0);
//   }
//   return Object.values(byName)
//     .sort((a, b) => b.count - a.count)
//     .slice(0, 5);
// };

// const SPARKLINE_PATHS = [
//   "0,30 20,22 40,26 60,14 80,18 100,8 120,16",
//   "0,28 20,20 40,22 60,18 80,24 100,12 120,14",
//   "0,32 20,24 40,18 60,22 80,12 100,16 120,6",
// ];

// function Sparkline({ index = 0, dark }) {
//   const points = SPARKLINE_PATHS[index % SPARKLINE_PATHS.length];
//   const fill = dark ? "rgba(242,110,61,0.15)" : "rgba(242,110,61,0.1)";

//   return (
//     <svg viewBox="0 0 120 40" className="w-full h-[44px]">
//       <defs>
//         <linearGradient id={`sp-${index}`} x1="0" y1="0" x2="0" y2="1">
//           <stop offset="0%" stopColor={fill} />
//           <stop offset="100%" stopColor="rgba(242,110,61,0)" />
//         </linearGradient>
//       </defs>
//       <polygon points={`${points} 120,40 0,40`} fill={`url(#sp-${index})`} />
//       <polyline
//         points={points}
//         fill="none"
//         stroke="#f26e3d"
//         strokeWidth="2"
//         strokeLinecap="round"
//         strokeLinejoin="round"
//       />
//     </svg>
//   );
// }

// /* ============================================================
//  * Grouped bar chart sub-component
//  * ============================================================ */

// const CHART_GEOMETRY = {
//   height: 220,
//   barWidth: 8,
//   barGap: 2,
//   groupWidth: 40,
//   padLeft: 36,
//   padBottom: 26,
//   padRight: 10,
//   ySteps: [0, 25, 50, 75, 100],
// };

// function GroupedBarChart({ data, dark }) {
//   const { height, barWidth, barGap, groupWidth, padLeft, padBottom, padRight, ySteps } =
//     CHART_GEOMETRY;

//   const maxValue =
//     Math.max(
//       0,
//       ...data.flatMap((d) => [
//         Number(d.bookings ?? d.a ?? 0),
//         Number(d.payouts ?? d.b ?? 0),
//       ])
//     ) + 10;

//   const width = padLeft + data.length * groupWidth + 20;
//   const gridColor = dark ? "rgba(255,255,255,0.1)" : "rgba(14,33,41,0.1)";
//   const axisFill = dark ? "rgba(255,255,255,0.4)" : "rgba(14,33,41,0.4)";
//   const labelFill = dark ? "rgba(255,255,255,0.5)" : "rgba(14,33,41,0.5)";
//   const secondBarFill = dark ? "#ffffff" : "#0e2129";
//   const baseline = dark ? "rgba(255,255,255,0.2)" : "rgba(14,33,41,0.2)";

//   return (
//     <svg
//       viewBox={`0 0 ${width} ${height + padBottom}`}
//       className="w-full h-[280px]"
//     >
//       {ySteps.map((p) => {
//         const y = height * (1 - p / 100);
//         return (
//           <g key={p}>
//             <line
//               x1={padLeft}
//               x2={width - padRight}
//               y1={y}
//               y2={y}
//               stroke={gridColor}
//               strokeDasharray="3 4"
//             />
//             <text
//               x={padLeft - 6}
//               y={y + 3}
//               textAnchor="end"
//               fontSize="9"
//               fontWeight="700"
//               fill={axisFill}
//             >
//               {Math.round((p / 100) * maxValue)}
//             </text>
//           </g>
//         );
//       })}

//       {/* Bars + X labels */}
//       {data.map((d, i) => {
//         const groupX = padLeft + i * groupWidth + 6;
//         const vA = Number(d.bookings ?? d.a ?? 0);
//         const vB = Number(d.payouts ?? d.b ?? 0);
//         const hA = (vA / maxValue) * height;
//         const hB = (vB / maxValue) * height;
//         const label = d.m || d.month || "";

//         return (
//           <g key={label || i}>
//             <rect
//               x={groupX}
//               y={height - hA}
//               width={barWidth}
//               height={hA}
//               rx={3}
//               fill="#f26e3d"
//             />
//             <rect
//               x={groupX + barWidth + barGap}
//               y={height - hB}
//               width={barWidth}
//               height={hB}
//               rx={3}
//               fill={secondBarFill}
//               opacity={0.85}
//             />
//             <text
//               x={groupX + barWidth}
//               y={height + 16}
//               textAnchor="middle"
//               fontSize="9"
//               fontWeight="700"
//               fill={labelFill}
//             >
//               {label}
//             </text>
//           </g>
//         );
//       })}

//       {/* Baseline */}
//       <line
//         x1={padLeft}
//         x2={width - padRight}
//         y1={height}
//         y2={height}
//         stroke={baseline}
//       />
//     </svg>
//   );
// }

// /* ============================================================
//  * Main component
//  * ============================================================ */

// export default function AdminDashboardPage() {
//   const navigate = useNavigate();

//   // --- state ---
//   const [theme, setTheme] = useState("light");
//   const [sidebarOpen, setSidebarOpen] = useState(true);
//   const [dashboard, setDashboard] = useState(null);
//   const [message, setMessage] = useState("");
//   const [updatingWithdrawalId, setUpdatingWithdrawalId] = useState("");
//   const [pendingWithdrawalAction, setPendingWithdrawalAction] = useState(null);
//   const [chartRange, setChartRange] = useState("Monthly");
//   const [chartMode, setChartMode] = useState("Bookings");

//   const dark = theme === "dark";

//   // --- load dashboard ---
//   useEffect(() => {
//     if (!localStorage.getItem("adminToken")) {
//       navigate("/admin/login");
//       return undefined;
//     }

//     let isActive = true;
//     getAdminDashboard()
//       .then(({ data }) => {
//         if (isActive) setDashboard(data);
//       })
//       .catch((error) => {
//         if (isActive) {
//           setMessage(
//             error.response?.data?.message ||
//               error.message ||
//               "Failed to load dashboard"
//           );
//         }
//       });

//     return () => {
//       isActive = false;
//     };
//   }, [navigate]);

//   // --- derived data from dashboard ---
//   const summary = dashboard?.summary || {};
//   const withdrawals = dashboard?.withdrawals || [];
//   const recentBookings = dashboard?.recentBookings || [];
//   const providers = dashboard?.providers || [];
//   const topServices = dashboard?.topServices || [];
//   const isConfirmingWithdrawal = Boolean(updatingWithdrawalId);

//   const totalBookings =
//     summary.totalBookings ??
//     summary.bookingsCount ??
//     summary.bookings ??
//     recentBookings.length;
//   const confirmedBookings =
//     summary.confirmedBookings ?? summary.confirmed ?? 0;
//   const pendingBookings = summary.pendingBookings ?? summary.pending ?? 0;
//   const cancelledBookings =
//     summary.cancelledBookings ?? summary.cancelled ?? 0;
//   const activeProviders =
//     summary.activeProviders ?? summary.providers ?? providers.length;
//   const totalRevenue =
//     summary.totalRevenue ?? summary.grossRevenue ?? summary.grossVolume ?? 0;
//   const platformFees = summary.platformFees ?? 0;
//   const providerPayouts = summary.providerPayouts ?? 0;
//   const withdrawalHolds = summary.withdrawalHolds ?? 0;
//   const targetAmount = summary.targetIncome ?? summary.monthlyTarget ?? 0;

//   const targetProgress =
//     targetAmount > 0
//       ? Math.min(100, Math.round((totalRevenue / targetAmount) * 100))
//       : 0;

//   const chartData = dashboard?.chartData || FALLBACK_CHART_DATA;
//   const derivedTopServices = computeTopServices(topServices, recentBookings);

//   const metricCards = [
//     {
//       key: "bookings",
//       label: "Total Bookings",
//       value: formatNumber(totalBookings),
//       delta: `${confirmedBookings} confirmed`,
//       up: true,
//       icon: CalendarDays,
//     },
//     {
//       key: "pending",
//       label: "Pending Requests",
//       value: formatNumber(pendingBookings),
//       delta: "Awaiting provider",
//       up: false,
//       icon: Clock,
//     },
//     {
//       key: "providers",
//       label: "Active Providers",
//       value: formatNumber(activeProviders),
//       delta: "On Buukkly",
//       up: true,
//       icon: Store,
//     },
//   ];

//   // --- theme-aware class shortcuts ---
//   const themed = {
//     pageBg: dark ? s.pageDark : s.pageLight,
//     sidebarBg: dark ? s.sidebarDark : s.sidebarLight,
//     headerBg: dark ? s.headerDark : s.headerLight,
//     navInactive: dark ? s.navItemInactiveDark : s.navItemInactiveLight,
//     cardBg: dark ? s.metricCardDark : s.metricCardLight,
//     borderRow: dark ? s.adminTheadRowDark : s.adminTheadRowLight,
//     tbodyDiv: dark ? s.adminTbodyDark : s.adminTbodyLight,
//     trHover: dark ? s.adminTrDark : s.adminTrLight,
//     themeToggleLight: dark
//       ? s.themeToggleBtnInactive
//       : s.themeToggleBtnActive,
//     themeToggleDark: dark
//       ? s.themeToggleBtnActive
//       : s.themeToggleBtnInactive,
//     hamburger: dark ? s.hamburgerBtnDark : s.hamburgerBtnLight,
//     searchInput: dark ? s.searchInputDark : s.searchInputLight,
//     headerIconBtn: dark ? s.headerIconBtnDark : s.headerIconBtnLight,
//     userBoxBorder: dark ? s.userBoxBorderDark : s.userBoxBorderLight,
//     logoutBtn: dark ? s.logoutBtnDark : s.logoutBtn,
//     targetCard: dark ? s.targetCardDark : s.targetCardLight,
//     targetActionBtn: dark ? s.targetActionBtnDark : s.targetActionBtn,
//     metricDelta: (up) =>
//       up ? s.metricDeltaUp : dark ? s.metricDeltaDownDark : s.metricDeltaDown,
//     chartCard: dark ? s.chartCardDark : s.chartCardLight,
//     chartTogglePill: dark ? s.chartTogglePillDark : s.chartTogglePillLight,
//     chartRangeBtnActive: dark
//       ? s.chartRangeBtnActiveDark
//       : s.chartRangeBtnActive,
//     trendingCard: dark ? s.trendingCardDark : s.trendingCardLight,
//     trendingItem: dark ? s.trendingItemDark : s.trendingItemLight,
//     recentCard: dark ? s.recentCardDark : s.recentCardLight,
//     recentFilter: dark ? s.recentFilterDark : s.recentFilterLight,
//     actionDotsBtn: dark ? s.actionDotsBtnDark : s.actionDotsBtnLight,
//     navSubList: dark ? s.navSubListDark : s.navSubListLight,
//     navSubInactive: dark ? s.navSubInactiveDark : s.navSubInactiveLight,
//     sidebarHeaderBorder: dark ? "border-white/10" : "border-[#0e2129]/10",
//     statTileNeutralBg: dark ? s.metricCardDark : s.statTileTeal,
//     statTileOrangeBg: dark ? s.metricCardDark : s.statTileOrange,
//   };

//   // --- handlers ---
//   const handleLogout = () => {
//     localStorage.removeItem("adminToken");
//     navigate("/admin/login", { replace: true });
//   };

//   const requestWithdrawalStatusChange = (withdrawal, status) => {
//     if (
//       withdrawal.status === status ||
//       isTerminalWithdrawalStatus(withdrawal.status)
//     )
//       return;
//     setPendingWithdrawalAction({ withdrawal, status });
//   };

//   const closeWithdrawalConfirm = () => {
//     if (updatingWithdrawalId) return;
//     setPendingWithdrawalAction(null);
//   };

//   const changeWithdrawalStatus = async () => {
//     if (!pendingWithdrawalAction) return;
//     const { withdrawal, status } = pendingWithdrawalAction;
//     setUpdatingWithdrawalId(withdrawal._id);
//     setMessage("");

//     try {
//       const { data } = await updateWithdrawalStatus(withdrawal._id, { status });
//       setDashboard((prev) => {
//         if (!prev) return prev;
//         return {
//           ...prev,
//           summary: data.summary || prev.summary,
//           withdrawals: (prev.withdrawals || []).map((w) =>
//             w._id === data.withdrawal._id ? data.withdrawal : w
//           ),
//         };
//       });
//       setMessage(data.message || `Withdrawal marked as ${status}`);
//       setPendingWithdrawalAction(null);
//     } catch (error) {
//       setMessage(
//         error.response?.data?.message ||
//           error.message ||
//           "Failed to update withdrawal"
//       );
//     } finally {
//       setUpdatingWithdrawalId("");
//     }
//   };

//   // --- render ---
//   return (
//     <div className={`${s.pageContainer} ${themed.pageBg}`}>
//       <ThemeToggleRail
//         dark={dark}
//         lightClass={themed.themeToggleLight}
//         darkClass={themed.themeToggleDark}
//         onLight={() => setTheme("light")}
//         onDark={() => setTheme("dark")}
//       />

//       <div className={s.shell}>
//         <Sidebar
//           open={sidebarOpen}
//           dark={dark}
//           bgClass={themed.sidebarBg}
//           headerBorderClass={themed.sidebarHeaderBorder}
//           navInactiveClass={themed.navInactive}
//           subListClass={themed.navSubList}
//           subInactiveClass={themed.navSubInactive}
//         />

//         <div className={s.contentArea}>
//           <TopHeader
//             dark={dark}
//             headerBg={themed.headerBg}
//             hamburgerClass={themed.hamburger}
//             searchInputClass={themed.searchInput}
//             iconBtnClass={themed.headerIconBtn}
//             userBoxBorderClass={themed.userBoxBorder}
//             logoutBtnClass={themed.logoutBtn}
//             onToggleSidebar={() => setSidebarOpen((p) => !p)}
//             onLogout={handleLogout}
//           />

//           <main className={s.main}>
//             {message && <div className={s.messageBanner}>{message}</div>}

//             {/* KPI row */}
//             <section className={s.kpiGrid}>
//               <TargetCard
//                 dark={dark}
//                 cardClass={themed.targetCard}
//                 actionClass={themed.targetActionBtn}
//                 targetProgress={targetProgress}
//                 totalRevenue={totalRevenue}
//                 targetAmount={targetAmount}
//               />

//               {metricCards.map((m, i) => {
//                 const Icon = m.icon;
//                 return (
//                   <div key={m.key} className={`${s.metricCard} ${themed.cardBg}`}>
//                     <div className={s.metricTopRow}>
//                       <div className={s.metricIconPlate}>
//                         <Icon className={s.metricIcon} />
//                       </div>
//                       <span
//                         className={`${s.metricDelta} ${themed.metricDelta(m.up)}`}
//                       >
//                         {m.delta}
//                       </span>
//                     </div>
//                     <p className={s.metricValue}>{m.value}</p>
//                     <p className={s.metricLabel}>{m.label}</p>
//                     <div className={s.sparklineWrap}>
//                       <Sparkline index={i} dark={dark} />
//                     </div>
//                   </div>
//                 );
//               })}
//             </section>

//             {/* Booking Activity chart */}
//             <section className={`${s.chartCard} ${themed.chartCard}`}>
//               <div className={s.chartHeader}>
//                 <div>
//                   <h2 className={s.chartTitle}>Booking Activity</h2>
//                   <p className={s.chartSubtitle}>
//                     Bookings vs. provider payouts over time
//                   </p>
//                 </div>
//                 <div className={s.chartControls}>
//                   <div
//                     className={`${s.chartTogglePill} ${themed.chartTogglePill}`}
//                   >
//                     {["Bookings", "Analytics"].map((m) => (
//                       <button
//                         key={m}
//                         onClick={() => setChartMode(m)}
//                         className={`${s.chartToggleBtn} ${
//                           chartMode === m
//                             ? s.chartToggleBtnActive
//                             : s.chartToggleBtnInactive
//                         }`}
//                       >
//                         {m}
//                       </button>
//                     ))}
//                   </div>

//                   <div
//                     className={`${s.chartRangePill} ${themed.chartTogglePill}`}
//                   >
//                     {["Monthly", "Weekly", "Daily"].map((r) => (
//                       <button
//                         key={r}
//                         onClick={() => setChartRange(r)}
//                         className={`${s.chartRangeBtn} ${
//                           chartRange === r
//                             ? themed.chartRangeBtnActive
//                             : s.chartRangeBtnInactive
//                         }`}
//                       >
//                         {r}
//                       </button>
//                     ))}
//                   </div>
//                 </div>
//               </div>

//               <div className={s.chartSvgWrap}>
//                 <GroupedBarChart data={chartData} dark={dark} />
//               </div>

//               <div className={s.chartLegend}>
//                 <span>
//                   <span
//                     className={s.chartLegendDot}
//                     style={{ background: "#f26e3d" }}
//                   />
//                   Bookings
//                 </span>
//                 <span>
//                   <span
//                     className={s.chartLegendDot}
//                     style={{ background: dark ? "#ffffff" : "#0e2129" }}
//                   />
//                   Provider Payouts
//                 </span>
//               </div>
//             </section>

//             {/* Bottom split: trending + recent */}
//             <section className={s.bottomGrid}>
//               <div className={`${s.trendingCard} ${themed.trendingCard}`}>
//                 <div className={s.trendingHeader}>
//                   <div>
//                     <h2 className={s.trendingTitle}>
//                       Top Services & Packages
//                     </h2>
//                     <p className={s.trendingSubtitle}>
//                       Most booked on Buukkly
//                     </p>
//                   </div>
//                 </div>

//                 <div className={s.trendingList}>
//                   {derivedTopServices.length === 0 ? (
//                     <p className={s.adminTdMuted}>
//                       {dashboard ? "No services yet" : "Loading…"}
//                     </p>
//                   ) : (
//                     derivedTopServices.map((item, idx) => (
//                       <div
//                         key={item.name}
//                         className={`${s.trendingItem} ${themed.trendingItem}`}
//                       >
//                         <span
//                           className={
//                             idx === 0 ? s.trendingRankTop : s.trendingRank
//                           }
//                         >
//                           #{idx + 1}
//                         </span>
//                         <div className={s.trendingInfo}>
//                           <p className={s.trendingName}>{item.name}</p>
//                           <p className={s.trendingMeta}>
//                             {item.count}x booked
//                           </p>
//                         </div>
//                         <span className={s.trendingPrice}>
//                           {formatMoney(item.amount || 0)}
//                         </span>
//                       </div>
//                     ))
//                   )}
//                 </div>
//               </div>

//               <div className={`${s.recentCard} ${themed.recentCard}`}>
//                 <div className={s.recentHeader}>
//                   <h2 className={s.recentTitle}>Recent Bookings</h2>
//                   <span className={`${s.recentFilter} ${themed.recentFilter}`}>
//                     Newest
//                   </span>
//                 </div>

//                 <div className={s.adminTableWrap}>
//                   <table className={s.adminTable}>
//                     <thead>
//                       <tr
//                         className={`${s.adminTheadRow} ${themed.borderRow}`}
//                       >
//                         <th className={s.adminTh}>Booking</th>
//                         <th className={s.adminTh}>Customer</th>
//                         <th className={s.adminTh}>Service</th>
//                         <th className={s.adminTh}>Amount</th>
//                         <th className={s.adminTh}>Status</th>
//                         <th className={s.adminTh}></th>
//                       </tr>
//                     </thead>
//                     <tbody className={`${s.adminTbody} ${themed.tbodyDiv}`}>
//                       {recentBookings.length === 0 ? (
//                         <tr>
//                           <td colSpan={6} className={s.adminTdMuted}>
//                             {dashboard ? "No recent bookings" : "Loading…"}
//                           </td>
//                         </tr>
//                       ) : (
//                         recentBookings.map((b) => (
//                           <tr
//                             key={b._id}
//                             className={`${s.recentTr} ${themed.trHover}`}
//                           >
//                             <td className={s.adminTdBold}>
//                               #{String(b._id).slice(-6).toUpperCase()}
//                             </td>
//                             <td className={s.adminTd}>
//                               {b.userId?.businessName ||
//                                 b.userId?.name ||
//                                 b.customerName ||
//                                 "Customer"}
//                             </td>
//                             <td className={s.adminTd}>
//                               {b.serviceId?.name || b.serviceName || "Service"}
//                             </td>
//                             <td className={s.adminTd}>
//                               {formatMoney(b.amount || 0)}
//                             </td>
//                             <td className={s.adminTd}>
//                               <span
//                                 className={bookingStatusClass(
//                                   b.status || "pending",
//                                   dark
//                                 )}
//                               >
//                                 {formatStatusLabel(b.status || "pending")}
//                               </span>
//                             </td>
//                             <td className={s.adminTd}>
//                               <button
//                                 className={`${s.actionDotsBtn} ${themed.actionDotsBtn}`}
//                                 aria-label="More"
//                               >
//                                 <MoreHorizontal className="h-4 w-4" />
//                               </button>
//                             </td>
//                           </tr>
//                         ))
//                       )}
//                     </tbody>
//                   </table>
//                 </div>
//               </div>
//             </section>

//             {/* Withdrawals */}
//             <section className={`${s.chartCard} ${themed.chartCard}`}>
//               <div className={s.chartHeader}>
//                 <div>
//                   <h2 className={s.chartTitle}>Provider Withdrawals</h2>
//                   <p className={s.chartSubtitle}>
//                     Review and settle payouts
//                   </p>
//                 </div>
//                 <span className={s.sectionActionLink}>
//                   {withdrawals.length} pending
//                 </span>
//               </div>

//               {withdrawals.length === 0 ? (
//                 <p className={s.adminTdMuted}>
//                   {dashboard
//                     ? "No withdrawals waiting on Buukkly"
//                     : "Loading…"}
//                 </p>
//               ) : (
//                 <div className="space-y-3">
//                   {withdrawals.map((w) => {
//                     const terminal = isTerminalWithdrawalStatus(w.status);
//                     return (
//                       <div
//                         key={w._id}
//                         className={`${s.trendingItem} ${themed.trendingItem}`}
//                       >
//                         <div className={s.trendingInfo}>
//                           <p className={s.trendingName}>
//                             {resolveProviderName(w)}
//                           </p>
//                           <p className={s.trendingMeta}>
//                             {resolvePayoutAccountLine(w)}
//                           </p>
//                         </div>
//                         <span className={s.trendingPrice}>
//                           {formatMoney(w.amount || 0)}
//                         </span>
//                         <div className="flex gap-2">
//                           <button
//                             disabled={terminal || isConfirmingWithdrawal}
//                             onClick={() =>
//                               requestWithdrawalStatusChange(w, "paid")
//                             }
//                             className={
//                               s.navItemActive + " !py-1.5 !px-3 text-[11px]"
//                             }
//                           >
//                             Paid
//                           </button>
//                           <button
//                             disabled={terminal || isConfirmingWithdrawal}
//                             onClick={() =>
//                               requestWithdrawalStatusChange(w, "rejected")
//                             }
//                             className={`${s.navItemInactiveLight} !py-1.5 !px-3 text-[11px]`}
//                           >
//                             Reject
//                           </button>
//                         </div>
//                       </div>
//                     );
//                   })}
//                 </div>
//               )}
//             </section>

//             {/* Platform financial summary */}
//             <section className={s.statsGrid}>
//               <SummaryTile
//                 bgClass={`${s.statTileBase} ${themed.statTileNeutralBg} rounded-[28px]`}
//                 iconPlateClass={s.statIconPlateTeal}
//                 icon={<CircleDollarSign className={s.statIcon} />}
//                 labelClass={s.statLabelTeal}
//                 headingClass={s.statHeadingTeal}
//                 label="Platform Fees"
//                 value={formatMoney(platformFees)}
//               />
//               <SummaryTile
//                 bgClass={`${s.statTileBase} ${themed.statTileNeutralBg} rounded-[28px]`}
//                 iconPlateClass={s.statIconPlateTeal}
//                 icon={<Wallet className={s.statIcon} />}
//                 labelClass={s.statLabelTeal}
//                 headingClass={s.statHeadingTeal}
//                 label="Provider Payouts"
//                 value={formatMoney(providerPayouts)}
//               />
//               <SummaryTile
//                 bgClass={`${s.statTileBase} ${themed.statTileOrangeBg} ${s.statTileOrange}`}
//                 iconPlateClass={s.statIconPlateOrange}
//                 icon={<CreditCard className={s.statIcon} />}
//                 labelClass={s.statLabelOrange}
//                 headingClass={s.statHeadingOrange}
//                 label="Withdrawal Hold"
//                 value={formatMoney(withdrawalHolds)}
//               />
//               <SummaryTile
//                 bgClass={`${s.statTileBase} ${themed.statTileOrangeBg} ${s.statTileOrange}`}
//                 iconPlateClass={s.statIconPlateOrange}
//                 icon={<CalendarX className={s.statIcon} />}
//                 labelClass={s.statLabelOrange}
//                 headingClass={s.statHeadingOrange}
//                 label="Cancelled Bookings"
//                 value={formatNumber(cancelledBookings)}
//               />
//             </section>
//           </main>
//         </div>
//       </div>

//       {pendingWithdrawalAction && (
//         <WithdrawalConfirmModal
//           action={pendingWithdrawalAction}
//           confirming={isConfirmingWithdrawal}
//           onClose={closeWithdrawalConfirm}
//           onConfirm={changeWithdrawalStatus}
//         />
//       )}
//     </div>
//   );
// }

// /* ============================================================
//  * Extracted layout sub-components
//  * ============================================================ */

// function ThemeToggleRail({
//   dark,
//   lightClass,
//   darkClass,
//   onLight,
//   onDark,
// }) {
//   return (
//     <div className={s.themeToggleRail}>
//       <button
//         onClick={onLight}
//         className={`${s.themeToggleBtn} ${lightClass}`}
//         aria-label="Light Mode"
//       >
//         <Sun className="h-4 w-4" />
//         L
//       </button>
//       <button
//         onClick={onDark}
//         className={`${s.themeToggleBtn} ${darkClass}`}
//         aria-label="Dark Mode"
//       >
//         <Moon className="h-4 w-4" />
//         D
//       </button>
//     </div>
//   );
// }

// function Sidebar({
//   open,
//   bgClass,
//   headerBorderClass,
//   navInactiveClass,
//   subListClass,
//   subInactiveClass,
// }) {
//   return (
//     <aside
//       className={`${s.sidebar} ${bgClass} ${open ? "" : s.sidebarCollapsed}`}
//     >
//       <div className={`${s.sidebarHeader} ${headerBorderClass}`}>
//         <div className={s.sidebarBrandMark}>B</div>
//         {open && <span className={s.sidebarBrandName}>Buukkly</span>}
//       </div>

//       <p className={s.sidebarSectionLabel}>Admin</p>
//       <nav className={s.sidebarNav}>
//         {NAV_PRIMARY.map((item) => {
//           const Icon = item.icon;
//           return (
//             <div key={item.label}>
//               <button
//                 className={item.active ? s.navItemActive : navInactiveClass}
//               >
//                 <span className="flex items-center gap-3">
//                   <Icon className={s.navIcon} />
//                   {open && <span>{item.label}</span>}
//                 </span>
//                 {item.chevron && <ChevronRight className={s.navChevron} />}
//                 {item.active && <ChevronDown className={s.navChevron} />}
//               </button>

//               {item.active && open && (
//                 <div className={`${s.navSubList} ${subListClass}`}>
//                   {item.subLinks.map((sub, idx) => (
//                     <a
//                       key={sub}
//                       href="#"
//                       className={
//                         idx === 0 ? s.navSubActive : subInactiveClass
//                       }
//                     >
//                       {sub}
//                     </a>
//                   ))}
//                 </div>
//               )}
//             </div>
//           );
//         })}
//       </nav>
//     </aside>
//   );
// }

// function TopHeader({
//   headerBg,
//   hamburgerClass,
//   searchInputClass,
//   iconBtnClass,
//   userBoxBorderClass,
//   logoutBtnClass,
//   onToggleSidebar,
//   onLogout,
// }) {
//   return (
//     <header className={`${s.header} ${headerBg}`}>
//       <button
//         onClick={onToggleSidebar}
//         className={`${s.hamburgerBtn} ${hamburgerClass}`}
//         aria-label="Toggle sidebar"
//       >
//         <Menu className="h-5 w-5" />
//       </button>

//       <h1 className={s.pageTitle}>Admin Overview</h1>

//       <div className={s.searchWrap}>
//         <Search className={s.searchIcon} />
//         <input
//           type="text"
//           placeholder="Search bookings, providers..."
//           className={`${s.searchInput} ${searchInputClass}`}
//         />
//       </div>

//       <button
//         className={`${s.headerIconBtn} ${iconBtnClass}`}
//         aria-label="Notifications"
//       >
//         <Bell className="h-4 w-4" />
//       </button>

//       <div className={`${s.userBox} ${userBoxBorderClass}`}>
//         <div className={s.userAvatar}>A</div>
//         <div>
//           <p className={s.userName}>Admin</p>
//           <p className={s.userRole}>Platform Administrator</p>
//         </div>
//       </div>

//       <button onClick={onLogout} className={logoutBtnClass}>
//         <LogOut className="h-4 w-4" />
//         <span className="hidden sm:inline">Sign out</span>
//       </button>
//     </header>
//   );
// }

// function TargetCard({
//   cardClass,
//   actionClass,
//   targetProgress,
//   totalRevenue,
//   targetAmount,
// }) {
//   return (
//     <div className={`${s.targetCard} ${cardClass}`}>
//       <div className={s.targetRingWrap}>
//         <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
//           <circle
//             cx="60"
//             cy="60"
//             r="48"
//             fill="none"
//             strokeWidth="10"
//             className={s.targetRingTrack}
//           />
//           <circle
//             cx="60"
//             cy="60"
//             r="48"
//             fill="none"
//             strokeWidth="10"
//             strokeLinecap="round"
//             strokeDasharray={`${(targetProgress / 100) * 301.6} 301.6`}
//             className={s.targetRingFill}
//           />
//         </svg>
//         <div className={s.targetRingInner}>
//           <span className={s.targetRingValue}>{targetProgress}%</span>
//           <span className={s.targetRingLabel}>Target</span>
//         </div>
//       </div>

//       <h3 className={s.targetHeading}>Platform Revenue · This Month</h3>
//       <p className={s.targetValue}>{formatMoney(totalRevenue)}</p>
//       <p className={s.targetSub}>
//         Target: {formatMoney(targetAmount)} · {targetProgress}% reached
//       </p>

//       <button className={actionClass}>View Revenue Details</button>
//     </div>
//   );
// }

// function SummaryTile({
//   bgClass,
//   iconPlateClass,
//   icon,
//   labelClass,
//   headingClass,
//   label,
//   value,
// }) {
//   return (
//     <div className={bgClass}>
//       <span className={iconPlateClass}>{icon}</span>
//       <span className={labelClass}>{label}</span>
//       <span className={headingClass}>{value}</span>
//     </div>
//   );
// }

// function WithdrawalConfirmModal({ action, confirming, onClose, onConfirm }) {
//   return (
//     <div className={s.confirmModalOverlay} onClick={onClose}>
//       <div className={s.confirmModal} onClick={(e) => e.stopPropagation()}>
//         <div className={s.confirmModalIconRow}>
//           <span className={s.confirmModalIconPlate}>
//             <CreditCard className={s.confirmModalIcon} />
//           </span>
//           <button
//             onClick={onClose}
//             disabled={confirming}
//             className="rounded-full p-1 text-[#0e2129] disabled:opacity-50"
//             aria-label="Close"
//           >
//             <X className="h-5 w-5" />
//           </button>
//         </div>

//         <h3 className={s.confirmModalTitle}>
//           Mark as {formatStatusLabel(action.status)}?
//         </h3>
//         <p className={s.confirmModalText}>
//           This will move the withdrawal to <strong>{action.status}</strong> on
//           Buukkly.
//         </p>

//         <div className={s.confirmModalMeta}>
//           <span>{resolveProviderName(action.withdrawal)}</span>
//           <span>
//             {formatStatusLabel(action.withdrawal?.status)} →{" "}
//             {formatStatusLabel(action.status)}
//           </span>
//         </div>

//         <div className={s.confirmModalActions}>
//           <button
//             onClick={onClose}
//             disabled={confirming}
//             className={s.confirmModalCancelBtn}
//           >
//             Cancel
//           </button>
//           <button
//             onClick={onConfirm}
//             disabled={confirming}
//             className={s.confirmModalConfirmBtn}
//           >
//             {confirming ? (
//               <span className="inline-flex items-center gap-2">
//                 <Loader2 className="h-4 w-4 animate-spin" />
//                 Confirming
//               </span>
//             ) : (
//               `Confirm ${formatStatusLabel(action.status)}`
//             )}
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  CalendarX,
  CircleDollarSign,
  Clock,
  CreditCard,
  MoreHorizontal,
  Store,
  Wallet,
} from "lucide-react";
import { getAdminDashboard, updateWithdrawalStatus } from "../api/admin";
import { arrogantAdminDashboardPageStyles as s } from "../assets/dummyStyles";
import {
  formatMoney,
  formatNumber,
  computeTopServicesFromRaw,
  normalizeDashboardData,
  isTerminalWithdrawalStatus,
  formatStatusLabel,
} from "./adminHelpers";
import {
  ThemeToggleRail,
  Sidebar,
  TopHeader,
  TargetCard,
  MetricCard,
  SummaryTile,
  WithdrawalRow,
  WithdrawalConfirmModal,
  GroupedBarChart,
  EmptyState,
} from "./ReusableComponents";

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [theme, setTheme] = useState("light");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [rawDashboard, setRawDashboard] = useState(null);
  const [message, setMessage] = useState("");
  const [updatingWithdrawalId, setUpdatingWithdrawalId] = useState("");
  const [pendingWithdrawalAction, setPendingWithdrawalAction] = useState(null);
  const [chartRange, setChartRange] = useState("Monthly");
  const [chartMode, setChartMode] = useState("Bookings");

  const dark = theme === "dark";

  useEffect(() => {
    if (!localStorage.getItem("adminToken")) {
      navigate("/admin/login");
      return undefined;
    }
    let isActive = true;
    getAdminDashboard()
      .then(({ data }) => {
        if (isActive) setRawDashboard(data);
      })
      .catch((error) => {
        if (isActive) {
          setMessage(
            error.response?.data?.message ||
              error.message ||
              "Failed to load dashboard"
          );
        }
      });
    return () => {
      isActive = false;
    };
  }, [navigate]);

  const data = useMemo(
    () => normalizeDashboardData(rawDashboard || {}),
    [rawDashboard]
  );
  const { summary, recentBookings, withdrawals, chartData, currency } = data;

  const topServices = useMemo(
    () => computeTopServicesFromRaw(data.topServices, recentBookings),
    [data.topServices, recentBookings]
  );

  const isConfirmingWithdrawal = Boolean(updatingWithdrawalId);

  const themed = {
    pageBg: dark ? s.pageDark : s.pageLight,
    sidebarBg: dark ? s.sidebarDark : s.sidebarLight,
    headerBg: dark ? s.headerDark : s.headerLight,
    navInactive: dark ? s.navItemInactiveDark : s.navItemInactiveLight,
    cardBg: dark ? s.metricCardDark : s.metricCardLight,
    borderRow: dark ? s.adminTheadRowDark : s.adminTheadRowLight,
    tbodyDiv: dark ? s.adminTbodyDark : s.adminTbodyLight,
    trHover: dark ? s.adminTrDark : s.adminTrLight,
    themeToggleLight: dark
      ? s.themeToggleBtnInactive
      : s.themeToggleBtnActive,
    themeToggleDark: dark
      ? s.themeToggleBtnActive
      : s.themeToggleBtnInactive,
    hamburger: dark ? s.hamburgerBtnDark : s.hamburgerBtnLight,
    searchInput: dark ? s.searchInputDark : s.searchInputLight,
    headerIconBtn: dark ? s.headerIconBtnDark : s.headerIconBtnLight,
    userBoxBorder: dark ? s.userBoxBorderDark : s.userBoxBorderLight,
    logoutBtn: dark ? s.logoutBtnDark : s.logoutBtn,
    targetCard: dark ? s.targetCardDark : s.targetCardLight,
    targetActionBtn: dark ? s.targetActionBtnDark : s.targetActionBtn,
    chartCard: dark ? s.chartCardDark : s.chartCardLight,
    chartTogglePill: dark ? s.chartTogglePillDark : s.chartTogglePillLight,
    chartRangeBtnActive: dark
      ? s.chartRangeBtnActiveDark
      : s.chartRangeBtnActive,
    trendingCard: dark ? s.trendingCardDark : s.trendingCardLight,
    recentCard: dark ? s.recentCardDark : s.recentCardLight,
    recentFilter: dark ? s.recentFilterDark : s.recentFilterLight,
    actionDotsBtn: dark ? s.actionDotsBtnDark : s.actionDotsBtnLight,
    navSubList: dark ? s.navSubListDark : s.navSubListLight,
    navSubInactive: dark ? s.navSubInactiveDark : s.navSubInactiveLight,
    sidebarHeaderBorder: dark ? "border-white/10" : "border-[#0e2129]/10",
    statTileNeutralBg: dark ? s.metricCardDark : s.statTileTeal,
    statTileOrangeBg: dark ? s.metricCardDark : s.statTileOrange,
  };

  const metricCards = useMemo(
    () => [
      {
        key: "bookings",
        label: "Total Bookings",
        value: formatNumber(summary.totalBookings),
        delta: `${summary.confirmedBookings} confirmed`,
        up: true,
        icon: CalendarDays,
        index: 0,
      },
      {
        key: "pending",
        label: "Pending Requests",
        value: formatNumber(summary.pendingBookings),
        delta: "Awaiting provider",
        up: false,
        icon: Clock,
        index: 1,
      },
      {
        key: "providers",
        label: "Active Providers",
        value: formatNumber(summary.activeProviders),
        delta: "On Buukkly",
        up: true,
        icon: Store,
        index: 2,
      },
    ],
    [summary]
  );

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    navigate("/admin/login", { replace: true });
  };

  const requestWithdrawalStatusChange = (withdrawal, status) => {
    if (
      withdrawal.status === status ||
      isTerminalWithdrawalStatus(withdrawal.status)
    )
      return;
    setPendingWithdrawalAction({ withdrawal, status });
  };

  const closeWithdrawalConfirm = () => {
    if (updatingWithdrawalId) return;
    setPendingWithdrawalAction(null);
  };

  const changeWithdrawalStatus = async () => {
    if (!pendingWithdrawalAction) return;
    const { withdrawal, status } = pendingWithdrawalAction;
    setUpdatingWithdrawalId(withdrawal._id);
    setMessage("");
    try {
      const { data: apiData } = await updateWithdrawalStatus(withdrawal._id, {
        status,
      });
      setRawDashboard((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          summary: apiData.summary || prev.summary,
          withdrawals: (prev.withdrawals || []).map((w) =>
            w._id === apiData.withdrawal._id ? apiData.withdrawal : w
          ),
        };
      });
      setMessage(apiData.message || `Withdrawal marked as ${status}`);
      setPendingWithdrawalAction(null);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Failed to update withdrawal"
      );
    } finally {
      setUpdatingWithdrawalId("");
    }
  };

  const statusChipClass = (status) => {
    const st = String(status || "").toLowerCase();
    if (st === "confirmed" || st === "completed" || st === "paid")
      return s.bookingStatusConfirmed;
    if (st === "cancelled" || st === "rejected")
      return dark ? s.bookingStatusCancelledDark : s.bookingStatusCancelled;
    return s.bookingStatusPending;
  };

  return (
    <div className={`${s.pageContainer} ${themed.pageBg}`}>
      <ThemeToggleRail
        lightClass={themed.themeToggleLight}
        darkClass={themed.themeToggleDark}
        onLight={() => setTheme("light")}
        onDark={() => setTheme("dark")}
      />
      <div className={s.shell}>
        <Sidebar
          open={sidebarOpen}
          bgClass={themed.sidebarBg}
          headerBorderClass={themed.sidebarHeaderBorder}
          navInactiveClass={themed.navInactive}
          subListClass={themed.navSubList}
          subInactiveClass={themed.navSubInactive}
        />
        <div className={s.contentArea}>
          <TopHeader
            headerBg={themed.headerBg}
            hamburgerClass={themed.hamburger}
            searchInputClass={themed.searchInput}
            iconBtnClass={themed.headerIconBtn}
            userBoxBorderClass={themed.userBoxBorder}
            logoutBtnClass={themed.logoutBtn}
            onToggleSidebar={() => setSidebarOpen((p) => !p)}
            onLogout={handleLogout}
          />
          <main className={s.main}>
            {message && <div className={s.messageBanner}>{message}</div>}

            {/* KPI Row */}
            <section className={s.kpiGrid}>
              <TargetCard
                cardClass={themed.targetCard}
                actionClass={themed.targetActionBtn}
                targetProgress={summary.targetProgress}
                totalRevenue={summary.totalRevenue}
                targetAmount={summary.targetAmount}
                currency={currency}
              />
              {metricCards.map((tile) => (
                <MetricCard
                  key={tile.key}
                  tile={tile}
                  dark={dark}
                  cardBgClass={themed.cardBg}
                />
              ))}
            </section>

            {/* Booking Activity Chart */}
            <section className={`${s.chartCard} ${themed.chartCard}`}>
              <div className={s.chartHeader}>
                <div>
                  <h2 className={s.chartTitle}>Booking Activity</h2>
                  <p className={s.chartSubtitle}>
                    Bookings vs. provider payouts over time
                  </p>
                </div>
                <div className={s.chartControls}>
                  <div
                    className={`${s.chartTogglePill} ${themed.chartTogglePill}`}
                  >
                    {["Bookings", "Analytics"].map((m) => (
                      <button
                        key={m}
                        onClick={() => setChartMode(m)}
                        className={`${s.chartToggleBtn} ${
                          chartMode === m
                            ? s.chartToggleBtnActive
                            : s.chartToggleBtnInactive
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <div
                    className={`${s.chartRangePill} ${themed.chartTogglePill}`}
                  >
                    {["Monthly", "Weekly", "Daily"].map((r) => (
                      <button
                        key={r}
                        onClick={() => setChartRange(r)}
                        className={`${s.chartRangeBtn} ${
                          chartRange === r
                            ? themed.chartRangeBtnActive
                            : s.chartRangeBtnInactive
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className={s.chartSvgWrap}>
                <GroupedBarChart data={chartData} dark={dark} />
              </div>
              <div className={s.chartLegend}>
                <span>
                  <span
                    className={s.chartLegendDot}
                    style={{ background: "#f26e3d" }}
                  />
                  Bookings
                </span>
                <span>
                  <span
                    className={s.chartLegendDot}
                    style={{ background: dark ? "#ffffff" : "#0e2129" }}
                  />
                  Provider Payouts
                </span>
              </div>
            </section>

            {/* Bottom Split */}
            <section className={s.bottomGrid}>
              <div className={`${s.trendingCard} ${themed.trendingCard}`}>
                <div className={s.trendingHeader}>
                  <div>
                    <h2 className={s.trendingTitle}>
                      Top Services & Packages
                    </h2>
                    <p className={s.trendingSubtitle}>
                      Most booked on Buukkly
                    </p>
                  </div>
                </div>
                <div className={s.trendingList}>
                  {topServices.length === 0 ? (
                    <EmptyState
                      message={rawDashboard ? "No services yet" : "Loading…"}
                    />
                  ) : (
                    topServices.map((item, idx) => (
                      <div
                        key={item.name}
                        className={`${s.trendingItem} ${
                          dark ? s.trendingItemDark : s.trendingItemLight
                        }`}
                      >
                        <span
                          className={
                            idx === 0 ? s.trendingRankTop : s.trendingRank
                          }
                        >
                          #{idx + 1}
                        </span>
                        <div className={s.trendingInfo}>
                          <p className={s.trendingName}>{item.name}</p>
                          <p className={s.trendingMeta}>
                            {item.count}x booked
                          </p>
                        </div>
                        <span className={s.trendingPrice}>
                          {formatMoney(item.amount || 0, currency)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className={`${s.recentCard} ${themed.recentCard}`}>
                <div className={s.recentHeader}>
                  <h2 className={s.recentTitle}>Recent Bookings</h2>
                  <span
                    className={`${s.recentFilter} ${themed.recentFilter}`}
                  >
                    Newest
                  </span>
                </div>
                <div className={s.adminTableWrap}>
                  <table className={s.adminTable}>
                    <thead>
                      <tr
                        className={`${s.adminTheadRow} ${themed.borderRow}`}
                      >
                        <th className={s.adminTh}>Booking</th>
                        <th className={s.adminTh}>Customer</th>
                        <th className={s.adminTh}>Service</th>
                        <th className={s.adminTh}>Amount</th>
                        <th className={s.adminTh}>Status</th>
                        <th className={s.adminTh}></th>
                      </tr>
                    </thead>
                    <tbody className={`${s.adminTbody} ${themed.tbodyDiv}`}>
                      {recentBookings.length === 0 ? (
                        <tr>
                          <td colSpan={6} className={s.adminTdMuted}>
                            {rawDashboard ? "No recent bookings" : "Loading…"}
                          </td>
                        </tr>
                      ) : (
                        recentBookings.map((b) => (
                          <tr
                            key={b._id}
                            className={`${s.recentTr} ${themed.trHover}`}
                          >
                            <td className={s.adminTdBold}>
                              #{String(b._id).slice(-6).toUpperCase()}
                            </td>
                            <td className={s.adminTd}>
                              {b.userId?.businessName ||
                                b.userId?.name ||
                                b.customerName ||
                                "Customer"}
                            </td>
                            <td className={s.adminTd}>
                              {b.serviceId?.name || b.serviceName || "Service"}
                            </td>
                            <td className={s.adminTd}>
                              {formatMoney(b.amount || 0, currency)}
                            </td>
                            <td className={s.adminTd}>
                              <span className={statusChipClass(b.status)}>
                                {formatStatusLabel(b.status || "pending")}
                              </span>
                            </td>
                            <td className={s.adminTd}>
                              <button
                                className={`${s.actionDotsBtn} ${themed.actionDotsBtn}`}
                                aria-label="More"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Withdrawals */}
            <section className={`${s.chartCard} ${themed.chartCard}`}>
              <div className={s.chartHeader}>
                <div>
                  <h2 className={s.chartTitle}>Provider Withdrawals</h2>
                  <p className={s.chartSubtitle}>
                    Review and settle payouts
                  </p>
                </div>
                <span className={s.sectionActionLink}>
                  {withdrawals.length} pending
                </span>
              </div>
              {withdrawals.length === 0 ? (
                <EmptyState
                  message={
                    rawDashboard
                      ? "No withdrawals waiting on Buukkly"
                      : "Loading…"
                  }
                />
              ) : (
                <div className="space-y-3">
                  {withdrawals.map((w) => (
                    <WithdrawalRow
                      key={w._id}
                      withdrawal={w}
                      dark={dark}
                      busy={isConfirmingWithdrawal}
                      onAction={requestWithdrawalStatusChange}
                      currency={currency}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Platform Financial Summary */}
            <section className={s.statsGrid}>
              <SummaryTile
                bgClass={`${s.statTileBase} ${themed.statTileNeutralBg} rounded-[28px]`}
                iconPlateClass={s.statIconPlateTeal}
                icon={<CircleDollarSign className={s.statIcon} />}
                labelClass={s.statLabelTeal}
                headingClass={s.statHeadingTeal}
                label="Platform Fees"
                value={formatMoney(summary.platformFees, currency)}
              />
              <SummaryTile
                bgClass={`${s.statTileBase} ${themed.statTileNeutralBg} rounded-[28px]`}
                iconPlateClass={s.statIconPlateTeal}
                icon={<Wallet className={s.statIcon} />}
                labelClass={s.statLabelTeal}
                headingClass={s.statHeadingTeal}
                label="Provider Payouts"
                value={formatMoney(summary.providerPayouts, currency)}
              />
              <SummaryTile
                bgClass={`${s.statTileBase} ${themed.statTileOrangeBg} ${s.statTileOrange}`}
                iconPlateClass={s.statIconPlateOrange}
                icon={<CreditCard className={s.statIcon} />}
                labelClass={s.statLabelOrange}
                headingClass={s.statHeadingOrange}
                label="Withdrawal Hold"
                value={formatMoney(summary.withdrawalHolds, currency)}
              />
              <SummaryTile
                bgClass={`${s.statTileBase} ${themed.statTileOrangeBg} ${s.statTileOrange}`}
                iconPlateClass={s.statIconPlateOrange}
                icon={<CalendarX className={s.statIcon} />}
                labelClass={s.statLabelOrange}
                headingClass={s.statHeadingOrange}
                label="Cancelled Bookings"
                value={formatNumber(summary.cancelledBookings)}
              />
            </section>
          </main>
        </div>
      </div>

      {pendingWithdrawalAction && (
        <WithdrawalConfirmModal
          action={pendingWithdrawalAction}
          confirming={isConfirmingWithdrawal}
          onClose={closeWithdrawalConfirm}
          onConfirm={changeWithdrawalStatus}
        />
      )}
    </div>
  );
}