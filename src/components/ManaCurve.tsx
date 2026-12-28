import { CURVE_BUCKETS } from "../utils/hearthstone";

export function ManaCurve({ buckets }: { buckets: number[] }) {
  const width = 320;
  const height = 150;
  const padding = { top: 18, bottom: 24, left: 8, right: 8 };
  const max = Math.max(1, ...buckets);
  const slot = (width - padding.left - padding.right) / buckets.length;
  const chartHeight = height - padding.top - padding.bottom;
  const total = buckets.reduce((a, b) => a + b, 0);
  return (
    <svg className="mana-curve" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Curva de mana: ${buckets.map((b, i) => `${CURVE_BUCKETS[i]}: ${b}`).join(", ")}`}>
      <title>Curva de mana do baralho ({total} cartas)</title>
      {buckets.map((value, index) => {
        const barHeight = (value / max) * chartHeight;
        const x = padding.left + index * slot + slot * 0.15;
        const y = padding.top + chartHeight - barHeight;
        return (
          <g key={CURVE_BUCKETS[index]}>
            <rect x={x} y={y} width={slot * 0.7} height={barHeight} rx={3} className="curve-bar" />
            {value > 0 && (
              <text x={x + slot * 0.35} y={y - 4} textAnchor="middle" className="curve-value">
                {value}
              </text>
            )}
            <text x={x + slot * 0.35} y={height - 7} textAnchor="middle" className="curve-label">
              {CURVE_BUCKETS[index]}
            </text>
          </g>
        );
      })}
      <line x1={padding.left} x2={width - padding.right} y1={padding.top + chartHeight} y2={padding.top + chartHeight} className="curve-axis" />
    </svg>
  );
}
