'use client';
import { fictionalRoute, type Delivery } from '@swiftroute/contracts';
import { LocateFixed, MapPin, Minus, Navigation, Plus } from 'lucide-react';
import { useState } from 'react';
export function CityMap({
  deliveries = [],
  selected,
  onSelect,
  large = false,
}: {
  deliveries?: Delivery[];
  selected?: Delivery | null;
  onSelect?: (d: Delivery) => void;
  large?: boolean;
}) {
  const [zoom, setZoom] = useState(1);
  const active = deliveries.filter((d) =>
    ['assigned', 'accepted', 'picked_up', 'in_transit'].includes(d.status),
  );
  const points = selected ? [selected] : active;
  return (
    <div className={`city-map ${large ? 'large' : ''}`}>
      <div className="map-canvas" style={{ transform: `scale(${zoom})` }}>
        <svg
          viewBox="0 0 1000 560"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label="Schematic map of the fictional city of Westhaven. Simulated delivery routes."
        >
          <defs>
            <pattern
              id="blocks"
              width="86"
              height="68"
              patternTransform="rotate(-18)"
              patternUnits="userSpaceOnUse"
            >
              <rect width="86" height="68" fill="var(--map-land)" />
              <rect x="9" y="9" width="66" height="48" rx="3" fill="var(--map-block)" />
              <path d="M0 0H86V68" fill="none" stroke="var(--map-road)" strokeWidth="8" />
            </pattern>
            <filter id="shadow">
              <feDropShadow dx="0" dy="3" stdDeviation="4" floodOpacity=".18" />
            </filter>
          </defs>
          <rect width="1000" height="560" fill="url(#blocks)" />
          <path
            d="M-30 420C180 240 250 490 470 330S690 160 1050 245"
            fill="none"
            stroke="#d0e9e8"
            strokeWidth="90"
          />
          <path
            d="M-30 420C180 240 250 490 470 330S690 160 1050 245"
            fill="none"
            stroke="#b9dede"
            strokeWidth="62"
          />
          <path
            d="M0 160L1000 435M320 -40L680 600M740 -20L180 600"
            fill="none"
            stroke="var(--map-road)"
            strokeWidth="18"
          />
          <path
            d="M0 160L1000 435M320 -40L680 600M740 -20L180 600"
            fill="none"
            stroke="#d9d4bd"
            strokeWidth="2"
          />
          <path
            d="M110 25L230 53L200 160L76 121Z M750 370L892 395L857 501L717 464Z M470 20L565 0L600 75L503 100Z"
            fill="#cbe2ce"
            stroke="#bad6bf"
          />
          <g
            fill="var(--map-label)"
            fontSize="13"
            fontFamily="Arial,sans-serif"
            fontWeight="600"
            letterSpacing="2"
          >
            <text x="105" y="219">
              WESTHAVEN
            </text>
            <text x="425" y="141">
              NORTHBANK
            </text>
            <text x="719" y="146">
              EASTWOOD
            </text>
            <text x="478" y="447">
              OLD TOWN
            </text>
            <text x="790" y="331">
              RIVERSIDE
            </text>
            <text x="252" y="503">
              MIDTOWN
            </text>
          </g>
          <g fill="#718e91" fontSize="10" fontFamily="Arial,sans-serif">
            <text x="400" y="300" transform="rotate(-28 400 300)">
              WESTHAVEN RIVER
            </text>
            <text x="120" y="89">
              Foundry Park
            </text>
            <text x="746" y="439">
              Riverside Gardens
            </text>
          </g>
          {selected && (
            <>
              <polyline
                points={fictionalRoute.map((p) => `${p.x * 10},${p.y * 5.6}`).join(' ')}
                fill="none"
                stroke="white"
                strokeWidth="9"
                strokeLinejoin="round"
              />
              <polyline
                points={fictionalRoute.map((p) => `${p.x * 10},${p.y * 5.6}`).join(' ')}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="4"
                strokeDasharray="7 4"
                strokeLinejoin="round"
              />
              <circle
                cx="230"
                cy="386"
                r="11"
                fill="white"
                stroke="var(--primary)"
                strokeWidth="4"
              />
              <circle cx="800" cy="162" r="11" fill="white" stroke="#16a36c" strokeWidth="4" />
            </>
          )}
          {points.map((d, i) => {
            const x = (d.location?.x ?? 25 + i * 6) * 10,
              y = (d.location?.y ?? 50) * 5.6;
            return (
              <g
                key={d._id}
                role={onSelect ? 'button' : undefined}
                tabIndex={onSelect ? 0 : undefined}
                aria-label={`Track ${d.trackingNumber}`}
                onClick={() => onSelect?.(d)}
                onKeyDown={(e) => {
                  if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onSelect(d);
                  }
                }}
                style={{ cursor: onSelect ? 'pointer' : 'default' }}
              >
                <circle cx={x} cy={y} r="26" fill="var(--primary)" opacity=".09" />
                <rect
                  x={x - 15}
                  y={y - 15}
                  width="30"
                  height="30"
                  rx="9"
                  fill={i % 3 === 1 ? '#16a36c' : 'var(--primary)'}
                  stroke="white"
                  strokeWidth="3"
                  filter="url(#shadow)"
                />
                <path
                  d={`M${x - 6} ${y + 5}L${x} ${y - 7}L${x + 6} ${y + 5}L${x} ${y + 2}Z`}
                  fill="white"
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="map-label">
        <span className="live-dot" />
        Simulated GPS Tracking
      </div>
      <div className="map-controls">
        <button aria-label="Zoom in" onClick={() => setZoom((v) => Math.min(1.6, v + 0.15))}>
          <Plus size={16} />
        </button>
        <button aria-label="Zoom out" onClick={() => setZoom((v) => Math.max(1, v - 0.15))}>
          <Minus size={16} />
        </button>
        <button aria-label="Reset map view" onClick={() => setZoom(1)}>
          <LocateFixed size={16} />
        </button>
      </div>
      <div className="map-legend">
        <span>
          <Navigation size={12} /> Driver
        </span>
        <span>
          <MapPin size={12} /> Fictional Westhaven
        </span>
      </div>
      <span className="map-scale">0 ━━━ 1 km · Schematic</span>
    </div>
  );
}
