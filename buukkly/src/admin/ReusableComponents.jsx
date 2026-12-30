// import {
//   Bell,
//   ChevronDown,
//   ChevronRight,
  
//   CreditCard,
//   Loader2,
//   LogOut,
//   Menu,
//   Moon,
//   Search,
//   Sun,
//   X,
// } from "lucide-react";
// import { arrogantAdminDashboardPageStyles as s } from "../assets/dummyStyles";
// import {
//   formatMoney,
//   formatStatusLabel,
//   isTerminalWithdrawalStatus,
//   resolveProviderName,
//   resolvePayoutAccountLine,
// } from "./adminHelpers";
// import {
//   NAV_PRIMARY,
//   SPARKLINE_PATHS,
//   CHART_GEOMETRY,
// } from "./adminConstants";

// /* ============================================================
//  * Chart primitives
//  * ============================================================ */

// /** @param {{ index?: number, dark: boolean }} props */
// export function Sparkline({ index = 0, dark }) {
//   const points = SPARKLINE_PATHS[index % SPARKLINE_PATHS.length];
//   const fill = dark ? "rgba(242,110,61,0.15)" : "rgba(242,110,61,0.1)";

//   return (
//     <svg viewBox="0 0 120 40" className="w-full h-11">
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

// /** @param {{ data: Array<{m?: string, month?: string, bookings?: number, payouts?: number, a?: number, b?: number}>, dark: boolean }} props */
// export function GroupedBarChart({ data, dark }) {
//   const {
//     height,
//     barWidth,
//     barGap,
//     groupWidth,
//     padLeft,
//     padBottom,
//     padRight,
//     ySteps,
//   } = CHART_GEOMETRY;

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
//     <svg viewBox={`0 0 ${width} ${height + padBottom}`} className="w-full h-70">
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
//  * Layout components
//  * ============================================================ */

// export function ThemeToggleRail({ lightClass, darkClass, onLight, onDark }) {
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

// export function Sidebar({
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
//                       className={idx === 0 ? s.navSubActive : subInactiveClass}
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

// export function TopHeader({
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

// /* ============================================================
//  * Data display components
//  * ============================================================ */

// export function TargetCard({
//   cardClass,
//   actionClass,
//   targetProgress,
//   totalRevenue,
//   targetAmount,
//   currency = "RWF",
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
//       <p className={s.targetValue}>{formatMoney(totalRevenue, currency)}</p>
//       <p className={s.targetSub}>
//         Target: {formatMoney(targetAmount, currency)} · {targetProgress}% reached
//       </p>
//       <button className={actionClass}>View Revenue Details</button>
//     </div>
//   );
// }

// export function MetricCard({ tile, dark, cardBgClass }) {
//   const Icon = tile.icon;
//   return (
//     <div className={`${s.metricCard} ${cardBgClass}`}>
//       <div className={s.metricTopRow}>
//         <div className={s.metricIconPlate}>
//           <Icon className={s.metricIcon} />
//         </div>
//         <span
//           className={`${s.metricDelta} ${
//             tile.up
//               ? s.metricDeltaUp
//               : dark
//               ? s.metricDeltaDownDark
//               : s.metricDeltaDown
//           }`}
//         >
//           {tile.delta}
//         </span>
//       </div>
//       <p className={s.metricValue}>{tile.value}</p>
//       <p className={s.metricLabel}>{tile.label}</p>
//       <div className={s.sparklineWrap}>
//         <Sparkline index={tile.index} dark={dark} />
//       </div>
//     </div>
//   );
// }

// export function SummaryTile({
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

// export function WithdrawalRow({
//   withdrawal,
//   dark,
//   busy,
//   onAction,
//   currency = "RWF",
// }) {
//   const terminal = isTerminalWithdrawalStatus(withdrawal.status);
//   return (
//     <div
//       className={`${s.trendingItem} ${
//         dark ? s.trendingItemDark : s.trendingItemLight
//       }`}
//     >
//       <div className={s.trendingInfo}>
//         <p className={s.trendingName}>{resolveProviderName(withdrawal)}</p>
//         <p className={s.trendingMeta}>
//           {resolvePayoutAccountLine(withdrawal)}
//         </p>
//       </div>
//       <span className={s.trendingPrice}>
//         {formatMoney(withdrawal.amount || 0, currency)}
//       </span>
//       <div className="flex gap-2">
//         <button
//           disabled={terminal || busy}
//           onClick={() => onAction(withdrawal, "paid")}
//           className={s.navItemActive + " !py-1.5 !px-3 text-[11px]"}
//         >
//           Paid
//         </button>
//         <button
//           disabled={terminal || busy}
//           onClick={() => onAction(withdrawal, "rejected")}
//           className={`${s.navItemInactiveLight} !py-1.5 !px-3 text-[11px]`}
//         >
//           Reject
//         </button>
//       </div>
//     </div>
//   );
// }

// export function WithdrawalConfirmModal({
//   action,
//   confirming,
//   onClose,
//   onConfirm,
// }) {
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

// export function EmptyState({ message }) {
//   return <p className="text-[12px] font-semibold opacity-60">{message}</p>;
// }
import {
  Bell,
  ChevronDown,
  ChevronRight,

  CreditCard,
  Loader2,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,

  X,
} from "lucide-react";
import { arrogantAdminDashboardPageStyles as s } from "../assets/dummyStyles";
import {
  formatMoney,
  formatStatusLabel,
  isTerminalWithdrawalStatus,
  resolveProviderName,
  resolvePayoutAccountLine,
} from "./adminHelpers";
import {
  NAV_PRIMARY,
  SPARKLINE_PATHS,
  CHART_GEOMETRY,
} from "./adminConstants";

/* ============================================================
 * Chart primitives
 * ============================================================ */

/** @param {{ index?: number, dark: boolean }} props */
export function Sparkline({ index = 0, dark }) {
  const points = SPARKLINE_PATHS[index % SPARKLINE_PATHS.length];
  const fill = dark ? "rgba(242,110,61,0.15)" : "rgba(242,110,61,0.1)";

  return (
    <svg viewBox="0 0 120 40" className="w-full h-11">
      <defs>
        <linearGradient id={`sp-${index}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} />
          <stop offset="100%" stopColor="rgba(242,110,61,0)" />
        </linearGradient>
      </defs>
      <polygon points={`${points} 120,40 0,40`} fill={`url(#sp-${index})`} />
      <polyline
        points={points}
        fill="none"
        stroke="#f26e3d"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** @param {{ data: Array<{m?: string, month?: string, bookings?: number, payouts?: number, a?: number, b?: number}>, dark: boolean }} props */
export function GroupedBarChart({ data, dark }) {
  const {
    height,
    barWidth,
    barGap,
    groupWidth,
    padLeft,
    padBottom,
    padRight,
    ySteps,
  } = CHART_GEOMETRY;

  const maxValue =
    Math.max(
      0,
      ...data.flatMap((d) => [
        Number(d.bookings ?? d.a ?? 0),
        Number(d.payouts ?? d.b ?? 0),
      ])
    ) + 10;

  const width = padLeft + data.length * groupWidth + 20;
  const gridColor = dark ? "rgba(255,255,255,0.1)" : "rgba(14,33,41,0.1)";
  const axisFill = dark ? "rgba(255,255,255,0.4)" : "rgba(14,33,41,0.4)";
  const labelFill = dark ? "rgba(255,255,255,0.5)" : "rgba(14,33,41,0.5)";
  const secondBarFill = dark ? "#ffffff" : "#0e2129";
  const baseline = dark ? "rgba(255,255,255,0.2)" : "rgba(14,33,41,0.2)";

  return (
    <svg viewBox={`0 0 ${width} ${height + padBottom}`} className="w-full h-70">
      {ySteps.map((p) => {
        const y = height * (1 - p / 100);
        return (
          <g key={p}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={y}
              y2={y}
              stroke={gridColor}
              strokeDasharray="3 4"
            />
            <text
              x={padLeft - 6}
              y={y + 3}
              textAnchor="end"
              fontSize="9"
              fontWeight="700"
              fill={axisFill}
            >
              {Math.round((p / 100) * maxValue)}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const groupX = padLeft + i * groupWidth + 6;
        const vA = Number(d.bookings ?? d.a ?? 0);
        const vB = Number(d.payouts ?? d.b ?? 0);
        const hA = (vA / maxValue) * height;
        const hB = (vB / maxValue) * height;
        const label = d.m || d.month || "";
        return (
          <g key={label || i}>
            <rect
              x={groupX}
              y={height - hA}
              width={barWidth}
              height={hA}
              rx={3}
              fill="#f26e3d"
            />
            <rect
              x={groupX + barWidth + barGap}
              y={height - hB}
              width={barWidth}
              height={hB}
              rx={3}
              fill={secondBarFill}
              opacity={0.85}
            />
            <text
              x={groupX + barWidth}
              y={height + 16}
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill={labelFill}
            >
              {label}
            </text>
          </g>
        );
      })}
      <line
        x1={padLeft}
        x2={width - padRight}
        y1={height}
        y2={height}
        stroke={baseline}
      />
    </svg>
  );
}

/* ============================================================
 * Layout components
 * ============================================================ */

export function ThemeToggleRail({ lightClass, darkClass, onLight, onDark }) {
  return (
    <div className={s.themeToggleRail}>
      <button
        onClick={onLight}
        className={`${s.themeToggleBtn} ${lightClass}`}
        aria-label="Light Mode"
      >
        <Sun className="h-4 w-4" />
        L
      </button>
      <button
        onClick={onDark}
        className={`${s.themeToggleBtn} ${darkClass}`}
        aria-label="Dark Mode"
      >
        <Moon className="h-4 w-4" />
        D
      </button>
    </div>
  );
}

export function Sidebar({
  open,
  bgClass,
  headerBorderClass,
  navInactiveClass,
  subListClass,
  subInactiveClass,
}) {
  return (
    <aside
      className={`${s.sidebar} ${bgClass} ${open ? "" : s.sidebarCollapsed}`}
    >
      <div className={`${s.sidebarHeader} ${headerBorderClass}`}>
        <div className={s.sidebarBrandMark}>B</div>
        {open && <span className={s.sidebarBrandName}>Buukkly</span>}
      </div>
      <p className={s.sidebarSectionLabel}>Admin</p>
      <nav className={s.sidebarNav}>
        {NAV_PRIMARY.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label}>
              <button
                className={item.active ? s.navItemActive : navInactiveClass}
              >
                <span className="flex items-center gap-3">
                  <Icon className={s.navIcon} />
                  {open && <span>{item.label}</span>}
                </span>
                {item.chevron && <ChevronRight className={s.navChevron} />}
                {item.active && <ChevronDown className={s.navChevron} />}
              </button>
              {item.active && open && (
                <div className={`${s.navSubList} ${subListClass}`}>
                  {item.subLinks.map((sub, idx) => (
                    <a
                      key={sub}
                      href="#"
                      className={idx === 0 ? s.navSubActive : subInactiveClass}
                    >
                      {sub}
                    </a>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

export function TopHeader({
  headerBg,
  hamburgerClass,
  searchInputClass,
  iconBtnClass,
  userBoxBorderClass,
  logoutBtnClass,
  onToggleSidebar,
  onLogout,
}) {
  return (
    <header className={`${s.header} ${headerBg}`}>
      <button
        onClick={onToggleSidebar}
        className={`${s.hamburgerBtn} ${hamburgerClass}`}
        aria-label="Toggle sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>
      <h1 className={s.pageTitle}>Admin Overview</h1>
      <div className={s.searchWrap}>
        <Search className={s.searchIcon} />
        <input
          type="text"
          placeholder="Search bookings, providers..."
          className={`${s.searchInput} ${searchInputClass}`}
        />
      </div>
      <button
        className={`${s.headerIconBtn} ${iconBtnClass}`}
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
      </button>
      <div className={`${s.userBox} ${userBoxBorderClass}`}>
        <div className={s.userAvatar}>A</div>
        <div>
          <p className={s.userName}>Admin</p>
          <p className={s.userRole}>Platform Administrator</p>
        </div>
      </div>
      <button onClick={onLogout} className={logoutBtnClass}>
        <LogOut className="h-4 w-4" />
        <span className="hidden sm:inline">Sign out</span>
      </button>
    </header>
  );
}

/* ============================================================
 * Data display components
 * ============================================================ */

export function TargetCard({
  cardClass,
  actionClass,
  targetProgress,
  totalRevenue,
  targetAmount,
  currency = "RWF",
}) {
  return (
    <div className={`${s.targetCard} ${cardClass}`}>
      <div className={s.targetRingWrap}>
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            strokeWidth="10"
            className={s.targetRingTrack}
          />
          <circle
            cx="60"
            cy="60"
            r="48"
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${(targetProgress / 100) * 301.6} 301.6`}
            className={s.targetRingFill}
          />
        </svg>
        <div className={s.targetRingInner}>
          <span className={s.targetRingValue}>{targetProgress}%</span>
          <span className={s.targetRingLabel}>Target</span>
        </div>
      </div>
      <h3 className={s.targetHeading}>Platform Revenue · This Month</h3>
      <p className={s.targetValue}>{formatMoney(totalRevenue, currency)}</p>
      <p className={s.targetSub}>
        Target: {formatMoney(targetAmount, currency)} · {targetProgress}% reached
      </p>
      <button className={actionClass}>View Revenue Details</button>
    </div>
  );
}

export function MetricCard({ tile, dark, cardBgClass }) {
  const Icon = tile.icon;
  return (
    <div className={`${s.metricCard} ${cardBgClass}`}>
      <div className={s.metricTopRow}>
        <div className={s.metricIconPlate}>
          <Icon className={s.metricIcon} />
        </div>
        <span
          className={`${s.metricDelta} ${
            tile.up
              ? s.metricDeltaUp
              : dark
              ? s.metricDeltaDownDark
              : s.metricDeltaDown
          }`}
        >
          {tile.delta}
        </span>
      </div>
      <p className={s.metricValue}>{tile.value}</p>
      <p className={s.metricLabel}>{tile.label}</p>
      <div className={s.sparklineWrap}>
        <Sparkline index={tile.index} dark={dark} />
      </div>
    </div>
  );
}

export function SummaryTile({
  bgClass,
  iconPlateClass,
  icon,
  labelClass,
  headingClass,
  label,
  value,
}) {
  return (
    <div className={bgClass}>
      <span className={iconPlateClass}>{icon}</span>
      <span className={labelClass}>{label}</span>
      <span className={headingClass}>{value}</span>
    </div>
  );
}

export function WithdrawalRow({
  withdrawal,
  dark,
  busy,
  onAction,
  currency = "RWF",
}) {
  const terminal = isTerminalWithdrawalStatus(withdrawal.status);
  return (
    <div
      className={`${s.trendingItem} ${
        dark ? s.trendingItemDark : s.trendingItemLight
      }`}
    >
      <div className={s.trendingInfo}>
        <p className={s.trendingName}>{resolveProviderName(withdrawal)}</p>
        <p className={s.trendingMeta}>
          {resolvePayoutAccountLine(withdrawal)}
        </p>
      </div>
      <span className={s.trendingPrice}>
        {formatMoney(withdrawal.amount || 0, currency)}
      </span>
      <div className="flex gap-2">
        <button
          disabled={terminal || busy}
          onClick={() => onAction(withdrawal, "paid")}
          className={s.navItemActive + " !py-1.5 !px-3 text-[11px]"}
        >
          Paid
        </button>
        <button
          disabled={terminal || busy}
          onClick={() => onAction(withdrawal, "rejected")}
          className={`${s.navItemInactiveLight} !py-1.5 !px-3 text-[11px]`}
        >
          Reject
        </button>
      </div>
    </div>
  );
}

export function WithdrawalConfirmModal({
  action,
  confirming,
  onClose,
  onConfirm,
}) {
  return (
    <div className={s.confirmModalOverlay} onClick={onClose}>
      <div className={s.confirmModal} onClick={(e) => e.stopPropagation()}>
        <div className={s.confirmModalIconRow}>
          <span className={s.confirmModalIconPlate}>
            <CreditCard className={s.confirmModalIcon} />
          </span>
          <button
            onClick={onClose}
            disabled={confirming}
            className="rounded-full p-1 text-[#0e2129] disabled:opacity-50"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <h3 className={s.confirmModalTitle}>
          Mark as {formatStatusLabel(action.status)}?
        </h3>
        <p className={s.confirmModalText}>
          This will move the withdrawal to <strong>{action.status}</strong> on
          Buukkly.
        </p>
        <div className={s.confirmModalMeta}>
          <span>{resolveProviderName(action.withdrawal)}</span>
          <span>
            {formatStatusLabel(action.withdrawal?.status)} →{" "}
            {formatStatusLabel(action.status)}
          </span>
        </div>
        <div className={s.confirmModalActions}>
          <button
            onClick={onClose}
            disabled={confirming}
            className={s.confirmModalCancelBtn}
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={confirming}
            className={s.confirmModalConfirmBtn}
          >
            {confirming ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Confirming
              </span>
            ) : (
              `Confirm ${formatStatusLabel(action.status)}`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ message }) {
  return <p className="text-[12px] font-semibold opacity-60">{message}</p>;
}
