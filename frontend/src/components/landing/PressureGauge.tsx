import React from 'react';

interface PressureGaugeProps {
  value: number; // 0 to 100
}

export function PressureGauge({ value }: PressureGaugeProps) {
  const R = 54;
  const circ = 2 * Math.PI * R;
  const capped = Math.min(Math.max(value, 0), 100);
  const dash = (capped / 100) * circ * 0.75;
  const gap = circ;
  const pulse = capped >= 99;

  const colour =
    capped < 30 ? '#38bdf8' :
    capped < 60 ? '#f59e0b' :
    capped < 85 ? '#f97316' :
    '#ef4444';

  const statusLabel =
    capped < 30 ? 'STABIL' :
    capped < 60 ? 'WASWADA' :
    capped < 85 ? 'SIAGA' :
    'KRITIS';

  return (
    <div
      className="fixed bottom-6 right-6 z-[9999] select-none transition-all duration-700"
      style={{
        filter: pulse ? 'drop-shadow(0 0 24px rgba(239,68,68,0.85))' : 'drop-shadow(0 4px 16px rgba(0,0,0,0.6))',
      }}
    >
      <div className="relative bg-slate-950/85 backdrop-blur-md rounded-full p-2 border border-slate-800/80 hover:border-slate-700 transition-colors">
        <svg width={132} height={132} viewBox="0 0 128 128">
          {/* Background Track Arc */}
          <circle
            cx={64} cy={64} r={R}
            fill="none"
            stroke="#1e293b"
            strokeWidth={8}
            strokeDasharray={`${circ * 0.75} ${circ}`}
            strokeDashoffset={circ * 0.125}
            strokeLinecap="round"
            style={{ transform: 'rotate(135deg)', transformOrigin: '64px 64px' }}
          />

          {/* Active Gauge Arc */}
          <circle
            cx={64} cy={64} r={R}
            fill="none"
            stroke={colour}
            strokeWidth={8}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={circ * 0.125}
            strokeLinecap="round"
            style={{
              transform: 'rotate(135deg)',
              transformOrigin: '64px 64px',
              transition: 'stroke-dasharray 0.7s cubic-bezier(0.23, 1, 0.32, 1), stroke 0.5s ease',
            }}
          />

          {/* Critical Pulse Ring */}
          {pulse && (
            <circle
              cx={64} cy={64} r={61}
              fill="none"
              stroke="#ef4444"
              strokeWidth={2}
              strokeOpacity={0.6}
              style={{ animation: 'ping 1.4s cubic-bezier(0, 0, 0.2, 1) infinite' }}
            />
          )}

          {/* Central Values */}
          <text
            x={64} y={56}
            textAnchor="middle"
            fill={colour}
            fontSize={22}
            fontWeight={900}
            fontFamily="monospace"
            className="transition-colors duration-500"
          >
            {Math.round(capped)}%
          </text>
          <text
            x={64} y={72}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize={8}
            fontWeight={700}
            fontFamily="monospace"
            letterSpacing="0.1em"
          >
            BEBAN KOTA
          </text>
          <text
            x={64} y={83}
            textAnchor="middle"
            fill={colour}
            fontSize={7.5}
            fontWeight={800}
            fontFamily="monospace"
            letterSpacing="0.08em"
          >
            [{statusLabel}]
          </text>

          {/* Tick Markers */}
          {[0, 25, 50, 75, 100].map(t => {
            const angle = (135 + t * 2.7) * (Math.PI / 180);
            const x1 = 64 + (R - 12) * Math.cos(angle);
            const y1 = 64 + (R - 12) * Math.sin(angle);
            const x2 = 64 + (R - 6) * Math.cos(angle);
            const y2 = 64 + (R - 6) * Math.sin(angle);
            return (
              <line
                key={t}
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke="#334155"
                strokeWidth={1.5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
