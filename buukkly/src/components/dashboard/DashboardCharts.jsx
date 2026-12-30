// import { useMemo, useState } from "react";
// import { dashboardPageStyles as s } from "../../assets/dummyStyles";
// import { formatCompactCurrency } from "../../utils/dashboardFormatters";

// const buildSmoothOrLinearPath = (points) =>
//   points
//     .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`)
//     .join(" ");

// export function BarChart({ data = [], accent = "#f26e3d", currencySymbol = "" }) {
//   const width = 760;
//   const height = 280;
//   const padding = { top: 24, right: 20, bottom: 40, left: 64 };
//   const plotWidth = width - padding.left - padding.right;
//   const plotHeight = height - padding.top - padding.bottom;

//   const maxValue = useMemo(
//     () => Math.max(1, ...data.map((item) => Number(item.value) || 0)),
//     [data]
//   );

//   const ticks = useMemo(
//     () =>
//       [0, 0.33, 0.66, 1].map((ratio) => ({
//         y: padding.top + ratio * plotHeight,
//         value: Math.round(maxValue - ratio * maxValue),
//       })),
//     [maxValue, plotHeight, padding.top]
//   );

//   if (!data.length) {
//     return (
//       <p className="py-10 text-center text-[13px] font-medium text-slate-500">
//         No chart data available yet.
//       </p>
//     );
//   }

//   const slotWidth = plotWidth / data.length;
//   const barWidth = Math.max(6, slotWidth * 0.55);

//   return (
//     <div className={s.barChartWrapper}>
//       <svg
//         viewBox={`0 0 ${width} ${height}`}
//         className={s.barChartSvg}
//         role="img"
//         aria-label="Earnings bar chart"
//       >
//         {ticks.map((tick) => (
//           <g key={tick.y}>
//             <line
//               x1={padding.left}
//               x2={width - padding.right}
//               y1={tick.y}
//               y2={tick.y}
//               stroke="currentColor"
//               strokeOpacity="0.08"
//             />
//             <text
//               x={padding.left - 10}
//               y={tick.y + 4}
//               textAnchor="end"
//               className={s.barChartTickText}
//             >
//               {formatCompactCurrency(tick.value, currencySymbol)}
//             </text>
//           </g>
//         ))}

//         {data.map((item, index) => {
//           const val = Number(item.value) || 0;
//           const barHeight = (val / maxValue) * plotHeight;
//           const x = padding.left + index * slotWidth + (slotWidth - barWidth) / 2;
//           const y = padding.top + (plotHeight - barHeight);

//           return (
//             <g key={item.label || index}>
//               <rect
//                 x={x}
//                 y={y}
//                 width={barWidth}
//                 height={Math.max(0, barHeight)}
//                 rx={6}
//                 fill={accent}
//               />
//               <text
//                 x={x + barWidth / 2}
//                 y={height - 12}
//                 textAnchor="middle"
//                 className={s.barChartTickText}
//               >
//                 {item.short ?? item.label}
//               </text>
//             </g>
//           );
//         })}
//       </svg>
//     </div>
//   );
// }

// export function LineChart({ data = [], accent = "#f26e3d" }) {
//   const [tooltip, setTooltip] = useState(null);
//   const width = 760;
//   const height = 280;
//   const padding = { top: 28, right: 26, bottom: 42, left: 46 };
//   const plotWidth = width - padding.left - padding.right;
//   const plotHeight = height - padding.top - padding.bottom;

//   const { points, maxValue } = useMemo(() => {
//     const values = data.map((item) => Number(item.value) || 0);
//     const maxVal = Math.max(1, ...values);
//     const minVal = Math.min(0, ...values);
//     const range = Math.max(1, maxVal - minVal);
//     const denom = Math.max(1, data.length - 1);

//     const pts = data.map((item, index) => {
//       const val = Number(item.value) || 0;
//       const x = padding.left + (index / denom) * plotWidth;
//       const y = padding.top + ((maxVal - val) / range) * plotHeight;
//       return { ...item, value: val, x, y };
//     });

//     return { points: pts, maxValue: maxVal };
//   }, [data, plotHeight, plotWidth, padding.left, padding.top]);

//   if (!points.length) {
//     return (
//       <p className="py-10 text-center text-[13px] font-medium text-slate-500">
//         Add services to start tracking demand.
//       </p>
//     );
//   }

//   const linePath = buildSmoothOrLinearPath(points);

//   return (
//     <div className="relative">
//       <svg
//         viewBox={`0 0 ${width} ${height}`}
//         className={s.barChartSvg}
//         role="img"
//         aria-label="Booking demand line chart"
//       >
//         <path
//           d={linePath}
//           fill="none"
//           stroke={accent}
//           strokeWidth="3"
//           strokeLinecap="round"
//           strokeLinejoin="round"
//         />

//         {points.map((pt, idx) => (
//           <g key={pt.label || idx}>
//             <circle
//               cx={pt.x}
//               cy={pt.y}
//               r={tooltip?.index === idx ? 6 : 4}
//               fill={accent}
//               className="cursor-pointer"
//               onMouseEnter={() => setTooltip({ index: idx, ...pt })}
//               onMouseLeave={() => setTooltip(null)}
//             />
//             {idx % Math.ceil(points.length / 8) === 0 && (
//               <text
//                 x={pt.x}
//                 y={height - 12}
//                 textAnchor="middle"
//                 className={s.barChartTickText}
//               >
//                 {pt.short ?? pt.label}
//               </text>
//             )}
//           </g>
//         ))}
//       </svg>

//       {tooltip && (
//         <div
//           className="pointer-events-none absolute rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900"
//           style={{
//             left: `${Math.min(82, Math.max(8, (tooltip.x / width) * 100))}%`,
//             top: `${Math.max(4, (tooltip.y / height) * 100 - 14)}%`,
//             transform: "translateX(-50%)",
//           }}
//         >
//           <div className="font-semibold">{tooltip.label}</div>
//           <div className="text-slate-500">
//             {tooltip.value} {tooltip.value === 1 ? "booking" : "bookings"}
//             {maxValue > 0 ? ` · peak ${maxValue}` : ""}
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// export function StatusPanel({ confirmed = 0, rescheduled = 0, cancelled = 0 }) {
//   const total = Math.max(1, confirmed + rescheduled + cancelled);
//   const rows = [
//     { label: "Confirmed", count: confirmed, color: "bg-emerald-500" },
//     { label: "Rescheduled", count: rescheduled, color: "bg-amber-500" },
//     { label: "Cancelled / Failed", count: cancelled, color: "bg-rose-500" },
//   ];

//   return (
//     <div className="space-y-3">
//       {rows.map((row) => {
//         const pct = Math.round((row.count / total) * 100);
//         return (
//           <div key={row.label} className="space-y-1">
//             <div className="flex justify-between text-xs font-medium">
//               <span>{row.label}</span>
//               <span>
//                 {row.count} ({pct}%)
//               </span>
//             </div>
//             <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
//               <div
//                 className={`h-full ${row.color} transition-all`}
//                 style={{ width: `${pct}%` }}
//               />
//             </div>
//           </div>
//         );
//       })}
//     </div>
//   );
// }
import { useMemo, useState } from "react";
import { dashboardPageStyles as s } from "../../assets/dummyStyles";
import { formatCompactCurrency } from "../../utils/dashboardFormatters";

const buildLinearPath = (points) =>
  points
    .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`)
    .join(" ");

export function BarChart({
  data = [],
  accent = "#f26e3d",
  currency = "RWF",
  isMinorUnits = true,
}) {
  const [tooltip, setTooltip] = useState(null);
  const width = 760;
  const height = 280;
  const padding = { top: 24, right: 20, bottom: 40, left: 68 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const maxValue = useMemo(
    () => Math.max(1, ...data.map((item) => Math.max(0, Number(item.value) || 0))),
    [data]
  );

  const ticks = useMemo(
    () =>
      [0, 0.33, 0.66, 1].map((ratio) => ({
        y: padding.top + ratio * plotHeight,
        value: Math.round(maxValue - ratio * maxValue),
      })),
    [maxValue, plotHeight, padding.top]
  );

  if (!data.length) {
    return (
      <p className="py-10 text-center text-[13px] font-medium text-slate-500">
        No chart data available yet.
      </p>
    );
  }

  const slotWidth = plotWidth / data.length;
  const barWidth = Math.max(6, slotWidth * 0.55);
  const labelStep = Math.max(1, Math.ceil(data.length / 10));

  return (
    <div className={`${s.barChartWrapper} relative`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={s.barChartSvg}
        role="img"
        aria-label="Earnings bar chart"
      >
        {ticks.map((tick) => (
          <g key={tick.y}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={tick.y}
              y2={tick.y}
              stroke="currentColor"
              strokeOpacity="0.08"
            />
            <text
              x={padding.left - 10}
              y={tick.y + 4}
              textAnchor="end"
              className={s.barChartTickText}
            >
              {formatCompactCurrency(tick.value, currency, { isMinorUnits })}
            </text>
          </g>
        ))}

        {data.map((item, index) => {
          const val = Math.max(0, Number(item.value) || 0);
          const barHeight = (val / maxValue) * plotHeight;
          const x =
            padding.left + index * slotWidth + (slotWidth - barWidth) / 2;
          const y = padding.top + (plotHeight - barHeight);
          const showLabel =
            index % labelStep === 0 || index === data.length - 1;

          return (
            <g key={item.label || index}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(0, barHeight)}
                rx={6}
                fill={accent}
                opacity={tooltip?.index === index ? 1 : 0.88}
                className="cursor-pointer outline-none focus:opacity-100"
                tabIndex={0}
                onMouseEnter={() =>
                  setTooltip({ index, x: x + barWidth / 2, y, label: item.label, value: val })
                }
                onMouseLeave={() => setTooltip(null)}
                onFocus={() =>
                  setTooltip({ index, x: x + barWidth / 2, y, label: item.label, value: val })
                }
                onBlur={() => setTooltip(null)}
              />
              {showLabel && (
                <text
                  x={x + barWidth / 2}
                  y={height - 12}
                  textAnchor="middle"
                  className={s.barChartTickText}
                >
                  {item.short ?? item.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {tooltip && (
        <div
          className="pointer-events-none absolute rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900"
          style={{
            left: `${Math.min(82, Math.max(12, (tooltip.x / width) * 100))}%`,
            top: `${Math.max(4, (tooltip.y / height) * 100 - 16)}%`,
            transform: "translateX(-50%)",
          }}
        >
          <div className="font-semibold">{tooltip.label}</div>
          <div className="text-slate-500">
            {formatCompactCurrency(tooltip.value, currency, { isMinorUnits })}
          </div>
        </div>
      )}
    </div>
  );
}

export function LineChart({ data = [], accent = "#f26e3d" }) {
  const [tooltip, setTooltip] = useState(null);
  const width = 760;
  const height = 280;
  const padding = { top: 28, right: 26, bottom: 42, left: 48 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const { points, maxValue, ticks } = useMemo(() => {
    const values = data.map((item) => Math.max(0, Number(item.value) || 0));
    const maxVal = Math.max(1, ...values);
    const denom = Math.max(1, data.length - 1);

    const pts = data.map((item, index) => {
      const val = Math.max(0, Number(item.value) || 0);
      const x = padding.left + (index / denom) * plotWidth;
      const y = padding.top + ((maxVal - val) / maxVal) * plotHeight;
      return { ...item, value: val, x, y };
    });

    const yTicks = [0, 0.5, 1].map((ratio) => ({
      y: padding.top + ratio * plotHeight,
      value: Math.round(maxVal - ratio * maxVal),
    }));

    return { points: pts, maxValue: maxVal, ticks: yTicks };
  }, [data, plotHeight, plotWidth, padding.left, padding.top]);

  if (!points.length) {
    return (
      <p className="py-10 text-center text-[13px] font-medium text-slate-500">
        Add services to start tracking demand.
      </p>
    );
  }

  const linePath = buildLinearPath(points);
  const labelStep = Math.max(1, Math.ceil(points.length / 8));

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={s.barChartSvg}
        role="img"
        aria-label="Booking demand line chart"
      >
        {ticks.map((tick) => (
          <g key={tick.y}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={tick.y}
              y2={tick.y}
              stroke="currentColor"
              strokeOpacity="0.08"
            />
            <text
              x={padding.left - 10}
              y={tick.y + 4}
              textAnchor="end"
              className={s.barChartTickText}
            >
              {tick.value}
            </text>
          </g>
        ))}

        <path
          d={linePath}
          fill="none"
          stroke={accent}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((pt, idx) => (
          <g key={pt.label || idx}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={tooltip?.index === idx ? 6 : 4}
              fill={accent}
              className="cursor-pointer outline-none"
              tabIndex={0}
              onMouseEnter={() => setTooltip({ index: idx, ...pt })}
              onMouseLeave={() => setTooltip(null)}
              onFocus={() => setTooltip({ index: idx, ...pt })}
              onBlur={() => setTooltip(null)}
            />
            {(idx % labelStep === 0 || idx === points.length - 1) && (
              <text
                x={pt.x}
                y={height - 12}
                textAnchor="middle"
                className={s.barChartTickText}
              >
                {pt.short ?? pt.label}
              </text>
            )}
          </g>
        ))}
      </svg>

      {tooltip && (
        <div
          className="pointer-events-none absolute rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900"
          style={{
            left: `${Math.min(82, Math.max(8, (tooltip.x / width) * 100))}%`,
            top: `${Math.max(4, (tooltip.y / height) * 100 - 14)}%`,
            transform: "translateX(-50%)",
          }}
        >
          <div className="font-semibold">{tooltip.label}</div>
          <div className="text-slate-500">
            {tooltip.value} {tooltip.value === 1 ? "booking" : "bookings"}
            {maxValue > 0 ? ` · peak ${maxValue}` : ""}
          </div>
        </div>
      )}
    </div>
  );
}

export function StatusPanel({
  confirmed = 0,
  pending = 0,
  completed = 0,
  rescheduled = 0,
  cancelled = 0,
  paymentFailed = 0,
  noShow = 0,
}) {
  const rows = [
    { label: "Confirmed", count: confirmed, color: "bg-emerald-500" },
    { label: "Pending", count: pending, color: "bg-sky-500" },
    { label: "Completed", count: completed, color: "bg-indigo-500" },
    { label: "Rescheduled", count: rescheduled, color: "bg-amber-500" },
    { label: "Cancelled", count: cancelled, color: "bg-rose-500" },
    { label: "Payment Failed", count: paymentFailed, color: "bg-red-600" },
    { label: "No-show", count: noShow, color: "bg-slate-500" },
  ].filter((row) => row.count > 0 || ["Confirmed", "Pending", "Cancelled"].includes(row.label));

  const total = Math.max(
    1,
    rows.reduce((sum, r) => sum + r.count, 0)
  );

  return (
    <div className="space-y-3">
      {rows.map((row) => {
        const pct = Math.round((row.count / total) * 100);
        return (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-xs font-medium">
              <span>{row.label}</span>
              <span>
                {row.count} ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full ${row.color} transition-all`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}