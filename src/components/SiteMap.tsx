import React, { useMemo, useRef, useState } from 'react';
import { KN } from '../data/permitConfig';
import {
  findNearestZone,
  MAP_HEIGHT,
  MAP_WIDTH,
  resolvePermitPosition,
  type SiteMapZone,
  UBL_ASSEMBLY_POINT,
  UBL_COMPOUND_OUTLINE,
  UBL_CROSSINGS,
  UBL_EVACUATION_ROUTES,
  UBL_GATES,
  UBL_GRASS_VERGE,
  UBL_PARKING_SPOTS,
  UBL_RAMPS,
  UBL_ROADS,
  UBL_ZONES,
} from '../data/siteMapData';
import type { MapPin, Permit, User } from '../types';
import { bk, fmt, today } from '../utils/permitHelpers';

interface PositionedPermit {
  permit: Permit;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  zone: SiteMapZone;
  pinned: boolean;
}

function permitPinColor(p: Permit): string {
  if (bk(p) === 'overdue') return '#ff3b30';
  const k = p.kind || 'HW';
  if (k === 'HW' || k === 'HO') return '#ff4d4f';
  if (k === 'WH' || k === 'WO') return '#ff9f0a';
  if (k === 'CS') return '#8b5cf6';
  if (k === 'EX') return '#c0843d';
  return '#10b981';
}

function permitTimeLeft(p: Permit): string {
  if (bk(p) === 'overdue') return 'Overdue return';
  const f = new Date(`${today()}T${p.finish || '19:00'}:00`).getTime() - Date.now();
  if (f <= 0) return 'Window ended';
  const m = Math.floor(f / 60000);
  return `Ends in ${m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`}`;
}

export function SiteMap({
  mode = 'live',
  permits = [],
  permit,
  users = [],
  draftSite = 'UBL',
  draftDept = '',
  draftLoc = '',
  draftPin = null,
  pickActive = false,
  compact = false,
  onPickPin,
  onClearPin,
  onOpenPermit,
}: {
  mode?: 'live' | 'single' | 'picker';
  permits?: Permit[];
  permit?: Permit;
  users?: User[];
  draftSite?: string;
  draftDept?: string;
  draftLoc?: string;
  draftPin?: MapPin | null;
  pickActive?: boolean;
  compact?: boolean;
  onPickPin?: (pin: MapPin) => void;
  onClearPin?: () => void;
  onOpenPermit?: (id: number) => void;
}) {
  const [kindFilter, setKindFilter] = useState<'all' | 'hot' | 'wah' | 'cs' | 'exc' | 'overdue'>(
    'all'
  );
  const [showEvac, setShowEvac] = useState(mode !== 'live');
  const [showOriginalPhoto, setShowOriginalPhoto] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [selectedPermitId, setSelectedPermitId] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  const sourcePermits = useMemo(() => {
    if (mode === 'single' && permit) return [permit];
    if (mode === 'picker') return [];
    return permits.filter((p) => {
      if (kindFilter === 'overdue') return bk(p) === 'overdue';
      if (kindFilter === 'hot') return ['HW', 'HO'].includes(p.kind || 'HW');
      if (kindFilter === 'wah') return ['WH', 'WO'].includes(p.kind || 'HW');
      if (kindFilter === 'cs') return p.kind === 'CS';
      if (kindFilter === 'exc') return p.kind === 'EX';
      return true;
    });
  }, [mode, permit, permits, kindFilter]);

  // Compute positioned pins, fanning out overlapping unpinned markers inside the same zone
  const positioned = useMemo<PositionedPermit[]>(() => {
    if (mode === 'picker') return [];
    const raw: Omit<PositionedPermit, 'x' | 'y'>[] = [];
    sourcePermits.forEach((p) => {
      const pos = resolvePermitPosition(p);
      if (!pos) return;
      raw.push({
        permit: p,
        baseX: pos.x,
        baseY: pos.y,
        zone: pos.zone,
        pinned: pos.pinned,
      });
    });

    const groups: Record<string, number[]> = {};
    raw.forEach((item, idx) => {
      const key = item.pinned ? `pin_${item.permit.id}` : `zone_${item.zone.id}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(idx);
    });

    return raw.map((item, idx) => {
      const key = item.pinned ? `pin_${item.permit.id}` : `zone_${item.zone.id}`;
      const list = groups[key];
      if (list.length === 1) {
        return { ...item, x: item.baseX, y: item.baseY };
      }
      const posInGroup = list.indexOf(idx);
      const cols = Math.min(list.length, 3);
      const col = posInGroup % cols;
      const row = Math.floor(posInGroup / cols);
      const dx = (col - (cols - 1) / 2) * 26;
      const dy = (row - (Math.ceil(list.length / cols) - 1) / 2) * 24;
      return {
        ...item,
        x: Math.max(24, Math.min(MAP_WIDTH - 24, item.baseX + dx)),
        y: Math.max(24, Math.min(MAP_HEIGHT - 24, item.baseY + dy)),
      };
    });
  }, [mode, sourcePermits]);

  const pickerPreview = useMemo(() => {
    if (mode !== 'picker') return null;
    if (draftPin) {
      return {
        x: draftPin.x,
        y: draftPin.y,
        zone: findNearestZone(draftPin.x, draftPin.y),
        pinned: true,
      };
    }
    const pos = resolvePermitPosition({
      site: draftSite,
      dept: draftDept,
      loc: draftLoc,
      mapPin: undefined,
    });
    return pos;
  }, [mode, draftPin, draftSite, draftDept, draftLoc]);

  const permitsByZone = useMemo(() => {
    const m: Record<string, PositionedPermit[]> = {};
    positioned.forEach((item) => {
      if (!m[item.zone.id]) m[item.zone.id] = [];
      m[item.zone.id].push(item);
    });
    return m;
  }, [positioned]);

  const activeZone = useMemo(() => {
    if (selectedZoneId) {
      return UBL_ZONES.find((z) => z.id === selectedZoneId) || null;
    }
    if (mode === 'single' && positioned.length) {
      return positioned[0].zone;
    }
    if (mode === 'picker' && pickerPreview) {
      return pickerPreview.zone;
    }
    return null;
  }, [selectedZoneId, mode, positioned, pickerPreview]);

  const selectedZonePermits = useMemo(() => {
    if (selectedPermitId !== null) {
      const exact = positioned.find((x) => x.permit.id === selectedPermitId);
      if (exact) return [exact];
    }
    if (!activeZone) return [];
    return permitsByZone[activeZone.id] || [];
  }, [selectedPermitId, activeZone, positioned, permitsByZone]);

  const isNonUblSite =
    (mode === 'single' && permit && permit.site && permit.site !== 'UBL') ||
    (mode === 'picker' && draftSite && draftSite !== 'UBL');

  const phoneOf = (p: Permit) => users.find((x) => x.e === p.by)?.phone || '';
  const shortKind = (p: Permit) => (KN[p.kind] || 'Permit').split(' Permit')[0];

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    if (!pickActive || !onPickPin || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const vbW = MAP_WIDTH / zoom;
    const vbH = MAP_HEIGHT / zoom;
    const vbX = Math.max(0, Math.min(MAP_WIDTH - vbW, (MAP_WIDTH - vbW) / 2 - pan.x));
    const vbY = Math.max(0, Math.min(MAP_HEIGHT - vbH, (MAP_HEIGHT - vbH) / 2 - pan.y));
    const x = Math.round((vbX + ((e.clientX - rect.left) / rect.width) * vbW) * 10) / 10;
    const y = Math.round((vbY + ((e.clientY - rect.top) / rect.height) * vbH) * 10) / 10;
    const clampedX = Math.max(20, Math.min(MAP_WIDTH - 20, x));
    const clampedY = Math.max(20, Math.min(MAP_HEIGHT - 20, y));
    const nearest = findNearestZone(clampedX, clampedY);
    setSelectedZoneId(nearest.id);
    onPickPin({
      x: clampedX,
      y: clampedY,
      zoneId: nearest.id,
      zoneLabel: nearest.label,
      updatedAt: new Date().toISOString(),
    });
  };

  const adjustZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(2.6, Math.round((prev + delta) * 10) / 10));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const vbW = MAP_WIDTH / zoom;
  const vbH = MAP_HEIGHT / zoom;
  const vbX = Math.max(0, Math.min(MAP_WIDTH - vbW, (MAP_WIDTH - vbW) / 2 - pan.x));
  const vbY = Math.max(0, Math.min(MAP_HEIGHT - vbH, (MAP_HEIGHT - vbH) / 2 - pan.y));

  return (
    <div className={`smap-card ${compact ? 'smap-compact' : ''}`}>
      <div className="smap-head">
        <div>
          <h3 className="smap-title">
            {mode === 'picker'
              ? 'UBL Site Plan · Work Location Pin'
              : mode === 'single'
                ? 'Live Work Location · UBL Site Plan'
                : 'UBL Live Work Location Map'}
          </h3>
          <div className="mu">
            {mode === 'picker'
              ? pickActive
                ? 'Click anywhere inside the plant layout to mark the exact work spot.'
                : 'Selected work area highlighted on the reconstructed UBL floorplan.'
              : mode === 'single'
                ? pickActive
                  ? 'Click directly on the UBL floorplan to update the live work spot while work is ongoing.'
                  : 'Reconstructed from the UBL Main Gate facility & evacuation map (Scale 1:400).'
                : `${positioned.length} active permit${positioned.length === 1 ? '' : 's'} mapped across UBL zones · Click any marker or building to inspect`}
          </div>
        </div>

        <div className="smap-tools noprint">
          <button
            type="button"
            className={`b s smbtn ${showEvac ? 'smap-btn-on' : ''}`}
            onClick={() => setShowEvac((v) => !v)}
          >
            {showEvac ? 'Hide evac routes' : 'Evac routes'}
          </button>
          <button
            type="button"
            className={`b s smbtn ${showOriginalPhoto ? 'smap-btn-on' : ''}`}
            onClick={() => setShowOriginalPhoto((v) => !v)}
          >
            {showOriginalPhoto ? 'Interactive map' : 'Original photo'}
          </button>
          {!showOriginalPhoto && (
            <>
              <button
                type="button"
                className="b s smbtn"
                onClick={() => adjustZoom(0.4)}
                title="Zoom in"
              >
                +
              </button>
              <button
                type="button"
                className="b s smbtn"
                onClick={() => adjustZoom(-0.4)}
                disabled={zoom <= 1}
                title="Zoom out"
              >
                −
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  className="b s smbtn"
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                >
                  Reset
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {isNonUblSite && (
        <div className="mu" style={{ marginBottom: 8 }}>
          Note: The reconstructed facility map covers the UBL Port Bell layout; permits raised for{' '}
          {mode === 'single' ? permit?.site : draftSite} can still store a custom pin coordinate.
        </div>
      )}

      {mode === 'live' && !showOriginalPhoto && (
        <div className="chips noprint" style={{ marginBottom: 10 }}>
          {(
            [
              ['all', `All active (${permits.length})`],
              ['hot', 'Hot work'],
              ['wah', 'Work at height'],
              ['cs', 'Confined space'],
              ['exc', 'Excavation'],
              ['overdue', 'Overdue'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`chip ${kindFilter === k ? 'on' : ''}`}
              onClick={() => {
                setKindFilter(k);
                setSelectedPermitId(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {showOriginalPhoto ? (
        <div className="smap-photo-wrap">
          <img
            src="/assets/aistudio/mapubl_314acf85.jpg"
            alt="UBL Emergency Evacuation Map - Main Gate reference photograph"
            referrerPolicy="no-referrer"
          />
          <div className="mu" style={{ marginTop: 6 }}>
            Original physical board reference: UBL Emergency Evacuation Map — Main Gate (Scale
            1:400).
          </div>
        </div>
      ) : (
        <div
          className={`smap-viewport ${pickActive ? 'is-picking' : ''} ${zoom > 1 ? 'is-zoomed' : ''}`}
        >
          <svg
            ref={svgRef}
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            className="smap-svg"
            role="img"
            aria-label="Reconstructed UBL Facility Map and Live Permit Locations"
            onClick={handleSvgClick}
            onPointerDown={(e) => {
              if (zoom <= 1) return;
              dragRef.current = {
                active: true,
                moved: false,
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active || !svgRef.current) return;
              const dx = e.clientX - dragRef.current.startX;
              const dy = e.clientY - dragRef.current.startY;
              if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
              const rect = svgRef.current.getBoundingClientRect();
              const scaleX = vbW / (rect.width || 1);
              const scaleY = vbH / (rect.height || 1);
              setPan({
                x: Math.max(
                  -(MAP_WIDTH - vbW) / 2,
                  Math.min((MAP_WIDTH - vbW) / 2, dragRef.current.origX + dx * scaleX)
                ),
                y: Math.max(
                  -(MAP_HEIGHT - vbH) / 2,
                  Math.min((MAP_HEIGHT - vbH) / 2, dragRef.current.origY + dy * scaleY)
                ),
              });
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerLeave={() => {
              dragRef.current.active = false;
            }}
          >
            <defs>
              <filter id="smap-pin-glow" x="-140%" y="-140%" width="380%" height="380%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blur1" />
                <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="blur2" />
                <feMerge>
                  <feMergeNode in="blur2" />
                  <feMergeNode in="blur1" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <marker
                id="evac-arrow"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#d64545" />
              </marker>
            </defs>

            {/* Blueprint title & scale */}
            <text x="26" y="34" className="smap-map-title">
              UGANDA BREWERIES LIMITED · SITE PLAN & LIVE WORK MAP
            </text>
            <text x="26" y="738" className="smap-scale">
              SCALE 1:400 · MAIN ROAD & CHORLEY CRESCENT
            </text>

            {/* Surrounding roads */}
            {UBL_ROADS.map((r) => (
              <g key={r.id}>
                <path d={r.d} className="smap-road" />
                <text
                  x={r.lx}
                  y={r.ly}
                  transform={`rotate(${r.rotate} ${r.lx} ${r.ly})`}
                  className="smap-road-label"
                >
                  {r.label}
                </text>
              </g>
            ))}

            {/* Grass verge near Main Gate */}
            <polygon points={UBL_GRASS_VERGE} className="smap-grass" />

            {/* Outer UBL Compound Ground */}
            <path d={UBL_COMPOUND_OUTLINE} className="smap-compound" />

            {/* Internal Driveways */}
            <path
              d="M 196 244 L 348 244 L 348 296 M 548 172 L 882 184 L 882 252 L 548 246 M 196 456 L 444 456 M 392 572 L 732 572"
              className="smap-driveway"
            />

            {/* Green loading ramps */}
            {UBL_RAMPS.map((r, i) => (
              <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={2} className="smap-ramp" />
            ))}

            {/* Zebra pedestrian crossings */}
            {UBL_CROSSINGS.map((c, idx) => {
              const stripes = 5;
              return (
                <g key={idx}>
                  {Array.from({ length: stripes }).map((_, i) =>
                    c.vertical ? (
                      <rect
                        key={i}
                        x={c.x}
                        y={c.y + (c.h / stripes) * i + 1}
                        width={c.w}
                        height={Math.max(2, c.h / stripes - 2.5)}
                        className="smap-zebra"
                      />
                    ) : (
                      <rect
                        key={i}
                        x={c.x + (c.w / stripes) * i + 1}
                        y={c.y}
                        width={Math.max(2, c.w / stripes - 2.5)}
                        height={c.h}
                        className="smap-zebra"
                      />
                    )
                  )}
                </g>
              );
            })}

            {/* Interactive Plant Buildings & Zones */}
            {UBL_ZONES.map((z) => {
              const zonePermits = permitsByZone[z.id] || [];
              const hasActive = zonePermits.length > 0;
              const isClash = zonePermits.length > 1;
              const isSel = activeZone?.id === z.id;
              const isHighlighted =
                isSel ||
                (mode === 'picker' && pickerPreview?.zone.id === z.id) ||
                (mode === 'single' && positioned.some((p) => p.zone.id === z.id));

              return (
                <g
                  key={z.id}
                  className={`smap-zone cat-${z.category} ${hasActive ? 'has-work' : ''} ${
                    isClash ? 'is-clash' : ''
                  } ${isHighlighted ? 'is-selected' : ''}`}
                  onClick={(e) => {
                    if (pickActive) return;
                    e.stopPropagation();
                    setSelectedPermitId(null);
                    setSelectedZoneId((prev) => (prev === z.id ? null : z.id));
                  }}
                >
                  <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={4} />
                  <text
                    x={z.x + z.w / 2}
                    y={z.y + z.h / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="smap-zone-lbl"
                  >
                    {(z.shortLabel || z.label)
                      .split(/(?<=&)|(?=\()/)
                      .slice(0, 2)
                      .map((part, idx, arr) => (
                        <tspan
                          key={idx}
                          x={z.x + z.w / 2}
                          dy={arr.length > 1 ? (idx === 0 ? -5 : 11) : 0}
                        >
                          {part.trim()}
                        </tspan>
                      ))}
                  </text>
                </g>
              );
            })}

            {/* Parking markers */}
            {UBL_PARKING_SPOTS.map((pt, i) => (
              <g key={i} transform={`translate(${pt.x}, ${pt.y})`} className="smap-p-badge">
                <circle r="7.5" />
                <text textAnchor="middle" dominantBaseline="central">
                  P
                </text>
              </g>
            ))}

            {/* Compound Gates */}
            {UBL_GATES.map((g) => (
              <g key={g.id} transform={`translate(${g.x}, ${g.y})`}>
                <rect x="-24" y="-8" width="48" height="16" rx="4" className="smap-gate" />
                <text textAnchor="middle" dominantBaseline="central" className="smap-gate-txt">
                  {g.label}
                </text>
              </g>
            ))}

            {/* Evacuation Routes Layer */}
            {showEvac && (
              <g className="smap-evac-layer" pointerEvents="none">
                {UBL_EVACUATION_ROUTES.map((d, i) => (
                  <path
                    key={i}
                    d={d}
                    fill="none"
                    stroke="#d64545"
                    strokeWidth="2.1"
                    strokeDasharray="6 4"
                    markerEnd="url(#evac-arrow)"
                    opacity="0.88"
                  />
                ))}
              </g>
            )}

            {/* Assembly Point Marker */}
            <g
              transform={`translate(${UBL_ASSEMBLY_POINT.x}, ${UBL_ASSEMBLY_POINT.y})`}
              className="smap-assembly"
            >
              <rect x="-13" y="-13" width="26" height="26" rx="4" fill="#d64545" stroke="#fff" strokeWidth="1.5" />
              <path
                d="M -9 -9 L -4 -4 M 9 -9 L 4 -4 M -9 9 L -4 4 M 9 9 L 4 4"
                stroke="#fff"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle r="3.2" fill="#fff" />
              <text x="0" y="22" textAnchor="middle" className="smap-asm-lbl">
                ASSEMBLY
              </text>
            </g>

            {/* Compass Rose (Bottom Left) */}
            <g transform="translate(88, 692)" className="smap-compass" pointerEvents="none">
              <circle r="24" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.35" />
              <path d="M 0 -22 L 5 -4 L 22 0 L 5 4 L 0 22 L -5 4 L -22 0 L -5 -4 Z" fill="none" stroke="#c04b3d" strokeWidth="1.2" />
              <path d="M 0 -22 L 5 -4 L 0 0 Z" fill="#c04b3d" />
              <text x="0" y="-26" textAnchor="middle">N</text>
              <text x="29" y="4" textAnchor="middle">E</text>
              <text x="0" y="34" textAnchor="middle">S</text>
              <text x="-29" y="4" textAnchor="middle">W</text>
            </g>

            {/* Picker Target Marker */}
            {mode === 'picker' && pickerPreview && (
              <g
                transform={`translate(${pickerPreview.x}, ${pickerPreview.y})`}
                pointerEvents="none"
              >
                <circle
                  r={pickerPreview.pinned ? 18 : 15}
                  fill="color-mix(in srgb, var(--ac) 16%, transparent)"
                  stroke="var(--ac)"
                  strokeWidth="2"
                  strokeDasharray={pickerPreview.pinned ? undefined : '4 3'}
                />
                <circle r="7" fill="var(--ac)" stroke="#fff" strokeWidth="2.5" />
                <text
                  x="0"
                  y="-22"
                  textAnchor="middle"
                  className="smap-pin-tag"
                >
                  {pickerPreview.pinned ? 'Pinned work spot' : pickerPreview.zone.shortLabel || pickerPreview.zone.label}
                </text>
              </g>
            )}

            {/* Active / Live Permit Markers */}
            {mode !== 'picker' &&
              positioned.map((item) => {
                const { permit: p, x, y, pinned } = item;
                const col = permitPinColor(p);
                const isSelected = selectedPermitId === p.id;
                const isOverdue = bk(p) === 'overdue';
                const tag = p.kind || 'HW';
                return (
                  <g
                    key={p.id}
                    transform={`translate(${x}, ${y})`}
                    className={`smap-marker ${isSelected ? 'is-selected' : ''} ${isOverdue ? 'is-overdue' : ''}`}
                    style={{ cursor: pickActive ? 'crosshair' : 'pointer' }}
                    onClick={(e) => {
                      if (pickActive) return;
                      e.stopPropagation();
                      setSelectedZoneId(item.zone.id);
                      setSelectedPermitId(p.id);
                    }}
                  >
                    <circle
                      r="23"
                      fill={col}
                      opacity="0.28"
                      filter="url(#smap-pin-glow)"
                      className="smap-pin-halo"
                    />
                    <circle
                      r="16"
                      fill="none"
                      stroke={col}
                      strokeWidth="2.4"
                      className="smap-pin-ring"
                    />
                    <circle
                      r="16"
                      fill="none"
                      stroke={col}
                      strokeWidth="2"
                      className="smap-pin-ring smap-pin-ring-2"
                    />
                    {isOverdue && (
                      <circle r="21" fill="none" stroke="#ff3b30" strokeWidth="2.2" strokeDasharray="3 2" />
                    )}
                    {isSelected && <circle r="23" fill="none" stroke="var(--tx)" strokeWidth="2" />}
                    <circle
                      r="14"
                      fill={col}
                      stroke="#ffffff"
                      strokeWidth="2.4"
                      filter="url(#smap-pin-glow)"
                    />
                    {pinned && <circle cx="10" cy="-10" r="4" fill="#ffffff" stroke={col} strokeWidth="2" />}
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#ffffff"
                      fontSize="9.5"
                      fontWeight="800"
                    >
                      {tag}
                    </text>
                    <g transform="translate(0, 22)">
                      <rect
                        x="-32"
                        y="-7"
                        width="64"
                        height="14"
                        rx="4"
                        className="smap-marker-pill"
                      />
                      <text textAnchor="middle" dominantBaseline="central" className="smap-marker-txt">
                        {(p.no || '').split('-').slice(-2).join('-')}
                      </text>
                    </g>
                  </g>
                );
              })}
          </svg>
        </div>
      )}

      {/* Legend Bar */}
      <div className="smap-legend">
        <span>
          <i style={{ background: '#ff4d4f', boxShadow: '0 0 8px #ff4d4faa' }} /> Hot work
        </span>
        <span>
          <i style={{ background: '#ff9f0a', boxShadow: '0 0 8px #ff9f0aaa' }} /> Work at height
        </span>
        <span>
          <i style={{ background: '#8b5cf6', boxShadow: '0 0 8px #8b5cf6aa' }} /> Confined space
        </span>
        <span>
          <i style={{ background: '#c0843d', boxShadow: '0 0 8px #c0843daa' }} /> Excavation
        </span>
        <span>
          <i style={{ background: '#10b981', boxShadow: '0 0 8px #10b981aa' }} /> General work
        </span>
        <span>
          <i style={{ background: '#ff3b30', borderRadius: 2, boxShadow: '0 0 8px #ff3b30aa' }} /> Assembly / Overdue
        </span>
        {showEvac && (
          <span>
            <i style={{ background: '#d64545', height: 3, width: 14, borderRadius: 2 }} /> Evac route
          </span>
        )}
      </div>

      {/* Interactive Pinning Summary (for picker or PermitCard updating) */}
      {(mode === 'picker' || pickActive) && (
        <div className="smap-detail" style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <b>
                {draftPin || permit?.mapPin
                  ? `Exact work spot pinned · ${
                      (draftPin || permit?.mapPin)?.zoneLabel || activeZone?.label || 'UBL Compound'
                    }`
                  : activeZone
                    ? `Selected area · ${activeZone.label}`
                    : 'No area selected yet'}
              </b>
              <div className="mu">
                {draftPin || permit?.mapPin
                  ? `Coordinates (${Math.round((draftPin || permit?.mapPin)!.x)}, ${Math.round(
                      (draftPin || permit?.mapPin)!.y
                    )}) on UBL Plan`
                  : 'Click anywhere on the UBL facility plan to drop a precise live work marker.'}
              </div>
            </div>
            {(draftPin || permit?.mapPin) && onClearPin && (
              <button type="button" className="b s" onClick={onClearPin}>
                Clear custom pin
              </button>
            )}
          </div>
        </div>
      )}

      {/* Selected Zone / Permit Live Inspector */}
      {mode === 'live' && activeZone && (
        <div className="smap-detail" style={{ marginTop: 12 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: selectedZonePermits.length ? 8 : 0,
            }}
          >
            <div>
              <b>{activeZone.label}</b>{' '}
              <span className="mu">
                · {activeZone.dept} · {selectedZonePermits.length} active permit
                {selectedZonePermits.length === 1 ? '' : 's'}
                {selectedZonePermits.length > 1 ? ' · Check for clashes' : ''}
              </span>
            </div>
            <button
              type="button"
              className="b s"
              onClick={() => {
                setSelectedZoneId(null);
                setSelectedPermitId(null);
              }}
            >
              Close
            </button>
          </div>

          {selectedZonePermits.length ? (
            selectedZonePermits.map(({ permit: p, pinned }) => {
              const ph = phoneOf(p);
              return (
                <div key={p.id} className="lvr" style={{ paddingTop: 8, paddingBottom: 8 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <b>{p.no}</b> ·{' '}
                      <span style={{ color: permitPinColor(p), fontWeight: 700 }}>
                        {shortKind(p)}
                      </span>{' '}
                      <span className="mu">
                        · {p.company || p.name} · {p.name}
                        {ph ? (
                          <>
                            {' · '}
                            <a href={`tel:${ph}`}>{ph}</a>
                          </>
                        ) : null}
                      </span>
                      <div className="mu">
                        {p.start}–{p.finish} · {permitTimeLeft(p)}
                        {pinned && p.mapPin?.updatedAt
                          ? ` · Live spot pinned ${fmt(p.mapPin.updatedAt)}`
                          : ` · Mapped to ${p.loc || activeZone.label}`}
                      </div>
                    </div>
                    {onOpenPermit && (
                      <button
                        type="button"
                        className="b s"
                        onClick={() => onOpenPermit(p.id)}
                      >
                        Open
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="mu">No active work permits in {activeZone.label} right now.</div>
          )}
        </div>
      )}
    </div>
  );
}
