import { useState } from 'react';

export function AdminBarChart({ title, subtitle, items, valuePrefix = '', valueSuffix = '' }) {
  const [hovered, setHovered] = useState(null);
  const max = Math.max(1, ...items.map((i) => Number(i.value || 0)));

  return (
    <div className="card" style={{ padding: 22 }}>
      <h3 style={{ fontSize: '1.12rem', marginBottom: 3 }}>{title}</h3>
      {subtitle && <p style={{ fontSize: '0.82rem', color: 'var(--ad-text-muted)', marginBottom: 16 }}>{subtitle}</p>}
      {items.length === 0 ? (
        <p style={{ color: 'var(--ad-text-muted)', fontSize: '0.88rem' }}>No records yet to display.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {items.map((item, idx) => {
            const val = Number(item.value || 0);
            const pct = val > 0 ? Math.max(6, Math.round((val / max) * 100)) : 0;
            const isHover = hovered === idx;
            return (
              <div
                key={item.label}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                style={{ transition: 'var(--transition)', opacity: hovered !== null && !isHover ? 0.72 : 1 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4, gap: 8 }}>
                  <span style={{ color: 'var(--ad-text-secondary)', fontWeight: isHover ? 700 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.label}
                  </span>
                  <strong style={{ color: 'var(--ad-forest-900)', flexShrink: 0 }}>
                    {valuePrefix}{val.toLocaleString('en-IN')}{valueSuffix}
                  </strong>
                </div>
                <div style={{ height: 11, borderRadius: 999, background: 'var(--ad-beige-100)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: item.color || 'var(--ad-forest-700)',
                      transition: 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1)'
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AdminDonutChart({ title, subtitle, items }) {
  const total = items.reduce((sum, i) => sum + Number(i.value || 0), 0);
  const size = 148;
  const stroke = 20;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = items.reduce((acc, item) => {
    const val = Number(item.value || 0);
    const len = total > 0 ? (val / total) * circumference : 0;
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
    acc.push({ ...item, val, len, offset: prevOffset, nextOffset: prevOffset + len });
    return acc;
  }, []);

  return (
    <div className="card" style={{ padding: 22 }}>
      <h3 style={{ fontSize: '1.12rem', marginBottom: 3 }}>{title}</h3>
      {subtitle && <p style={{ fontSize: '0.82rem', color: 'var(--ad-text-muted)', marginBottom: 16 }}>{subtitle}</p>}

      <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--ad-beige-100)" strokeWidth={stroke} />
            {segments.map((seg) =>
              seg.val > 0 ? (
                <circle
                  key={seg.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${seg.len} ${circumference - seg.len}`}
                  strokeDashoffset={-seg.offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  style={{ transition: 'stroke-dasharray 0.4s ease' }}
                />
              ) : null
            )}
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: 'var(--ad-forest-900)', lineHeight: 1 }}>
              {total}
            </strong>
            <span style={{ fontSize: '0.7rem', color: 'var(--ad-text-muted)', fontWeight: 600 }}>Total</span>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 160, display: 'grid', gap: 8 }}>
          {items.map((item) => {
            const pct = total > 0 ? Math.round((Number(item.value || 0) / total) * 100) : 0;
            return (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: '0.84rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, color: 'var(--ad-text-secondary)' }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                  {item.label}
                </span>
                <strong style={{ color: 'var(--ad-forest-900)' }}>
                  {item.value} <span style={{ color: 'var(--ad-text-muted)', fontWeight: 500, fontSize: '0.76rem' }}>({pct}%)</span>
                </strong>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AdminMonthlyColumnChart({ title, subtitle, months, valuePrefix = '' }) {
  const max = Math.max(1, ...months.map((m) => Number(m.value || 0)));
  return (
    <div className="card" style={{ padding: 22 }}>
      <h3 style={{ fontSize: '1.12rem', marginBottom: 3 }}>{title}</h3>
      {subtitle && <p style={{ fontSize: '0.82rem', color: 'var(--ad-text-muted)', marginBottom: 16 }}>{subtitle}</p>}
      {months.length === 0 ? (
        <p style={{ color: 'var(--ad-text-muted)', fontSize: '0.88rem' }}>No monthly data yet.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${months.length}, minmax(36px, 1fr))`, gap: 10, alignItems: 'end', height: 170, paddingTop: 20 }}>
          {months.map((m) => {
            const val = Number(m.value || 0);
            const hPct = val > 0 ? Math.max(8, Math.round((val / max) * 100)) : 2;
            return (
              <div key={m.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 6 }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--ad-forest-900)' }}>
                  {val > 0 ? `${valuePrefix}${val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}` : '0'}
                </span>
                <div
                  title={`${m.label}: ${valuePrefix}${val.toLocaleString('en-IN')}`}
                  style={{
                    width: '100%',
                    maxWidth: 42,
                    height: `${hPct}%`,
                    borderRadius: '8px 8px 4px 4px',
                    background: val > 0 ? 'linear-gradient(180deg, var(--ad-forest-600) 0%, var(--ad-forest-900) 100%)' : 'var(--ad-beige-200)',
                    transition: 'height 0.45s ease'
                  }}
                />
                <span style={{ fontSize: '0.72rem', color: 'var(--ad-text-muted)', fontWeight: 600 }}>{m.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
