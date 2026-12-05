import React from 'react';
import { BKL } from '../data/permitConfig';
import type { ActivityItem, Permit, Site } from '../types';
import {
  bk,
  dkind,
  downloadExportExcel,
  gone,
  hit,
  ovl,
} from '../utils/permitHelpers';
import { Uic } from './Icons';

function BarChart({ v, lab }: { v: number[]; lab: number[] }) {
  const W = 700;
  const H = 250;
  const pl = 34;
  const pb = 30;
  const pt = 26;
  const n = v.length;
  const mx = Math.max(4, ...v);
  const bw = (W - pl) / n;
  const maxVal = Math.max(...v);
  const m = v.indexOf(maxVal);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const y = pt + ((H - pt - pb) * i) / 4;
        return (
          <React.Fragment key={i}>
            <line x1={pl} x2={W} y1={y} y2={y} stroke="var(--ln)" />
            <text x={pl - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--mu)">
              {Math.round(mx * (1 - i / 4))}
            </text>
          </React.Fragment>
        );
      })}
      {v.map((x, i) => {
        const bh = ((H - pt - pb) * x) / mx;
        const xx = pl + i * bw + bw * 0.2;
        const y = H - pb - bh;
        const hot = i === m && x > 0;
        return (
          <React.Fragment key={i}>
            <rect
              x={xx}
              y={y}
              width={bw * 0.6}
              height={Math.max(bh, 2)}
              rx={Math.min(8, bw * 0.3)}
              fill={hot ? 'var(--ac)' : 'color-mix(in srgb,var(--ac) 32%,var(--cd))'}
            />
            {hot && (
              <g>
                <rect
                  x={xx + bw * 0.3 - 17}
                  y={y - 24}
                  width={34}
                  height={19}
                  rx={7}
                  fill="var(--tx)"
                />
                <text
                  x={xx + bw * 0.3}
                  y={y - 11}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="var(--cd)"
                >
                  {x}
                </text>
              </g>
            )}
            <text
              x={xx + bw * 0.3}
              y={H - 9}
              textAnchor="middle"
              fontSize="10.5"
              fill="var(--mu)"
            >
              {lab[i]}
            </text>
          </React.Fragment>
        );
      })}
    </svg>
  );
}

function Donut({ parts }: { parts: [string, number, string][] }) {
  const t = parts.reduce((a, x) => a + x[1], 0) || 1;
  const R = 62;
  const C = 2 * Math.PI * R;
  let off = 0;

  const arcs = parts
    .filter((x) => x[1] > 0)
    .map((x, idx) => {
      const l = (C * x[1]) / t;
      const curOff = off;
      off += l;
      return (
        <circle
          key={idx}
          r={R}
          cx={80}
          cy={80}
          fill="none"
          stroke={x[2]}
          strokeWidth={22}
          strokeDasharray={`${l} ${C - l}`}
          strokeDashoffset={-curOff}
          transform="rotate(-90 80 80)"
        />
      );
    });

  return (
    <svg viewBox="0 0 160 160" style={{ width: 170, height: 170, flex: 'none' }}>
      <circle r={R} cx={80} cy={80} fill="none" stroke="var(--ln)" strokeWidth={22} />
      {arcs}
      <text x={80} y={78} textAnchor="middle" fontSize="30" fontWeight="800" fill="var(--tx)">
        {parts.reduce((a, x) => a + x[1], 0)}
      </text>
      <text x={80} y={98} textAnchor="middle" fontSize="11" fill="var(--mu)">
        permits
      </text>
    </svg>
  );
}

export function Dashboard({
  permits,
  sites,
  activity,
  onOpenPermit,
  onAlert,
}: {
  permits: Permit[];
  sites: Site[];
  activity: ActivityItem[];
  onOpenPermit: (id: number) => void;
  onAlert: (message: string) => Promise<void>;
}) {
  const P = permits;
  const n = (b: keyof typeof BKL) => P.filter((p) => bk(p) === b).length;
  const live = P.filter((p) => ['active', 'daily'].includes(bk(p)));

  const apTimes = P.filter((p) => (p.sig || []).length >= 3).map(
    (p) => (new Date(p.sig[2].ts).getTime() - new Date(p.sig[0].ts).getTime()) / 60000
  );
  const avg = apTimes.length
    ? Math.round(apTimes.reduce((a, b) => a + b, 0) / apTimes.length)
    : null;
  const minsSince = (t: string) => (Date.now() - new Date(t).getTime()) / 60000;

  const att = P.filter(
    (p) =>
      ['overdue', 'daily'].includes(bk(p)) ||
      (bk(p) === 'pending' &&
        (p.sig || []).length > 0 &&
        minsSince(p.sig[p.sig.length - 1].ts) >= 30)
  );

  const cs: { a: ActivityItem; b: ActivityItem; level: 'danger' | 'warn'; why: string }[] = [];
  activity.forEach((a, i) =>
    activity.slice(i + 1).forEach((b) => {
      if (
        !gone(a) &&
        !gone(b) &&
        ovl(a, b) &&
        P.some((p) => p.id === a.id || p.id === b.id)
      ) {
        hit(a.cl, b.cl).forEach((p) => cs.push({ a, b, level: p[2], why: p[3] }));
      }
    })
  );

  const kinds = Array.from(new Set(P.map((p) => p.kind || 'HW')));
  const dk = (t: string | Date) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };
  const dys = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 13 + i);
    return d;
  });
  const raised = dys.map(
    (d) => P.filter((p) => p.sig?.[0] && dk(p.sig[0].ts) === dk(d)).length
  );
  const wk = raised.slice(7).reduce((a, b) => a + b, 0);
  const pw = raised.slice(0, 7).reduce((a, b) => a + b, 0);
  const dl = pw ? Math.round(((wk - pw) / pw) * 100) : null;
  const tot = P.length || 1;
  const pc = (x: number) => `${Math.round((x / tot) * 100)}% of all`;
  const ds = dys.map((d) => d.getDate());
  const mixc: [string, number, string][] = [
    ['Active', live.length, '#1fa36f'],
    ['Pending', n('pending'), '#e0a21b'],
    ['Overdue', n('overdue'), '#d64545'],
    ['Closed', n('closed'), '#0b4a37'],
    ['Cancelled', n('cancelled'), '#9aa9a2'],
  ];
  const attN = att.length + cs.length;

  const sparkMax = Math.max(1, ...raised.slice(7));
  const kc = (
    icoName: string,
    label: string,
    val: React.ReactNode,
    ch: string,
    cc?: string,
    hero?: boolean,
    sp?: React.ReactNode
  ) => (
    <div className={`kc ${hero ? 'hero' : ''}`}>
      <div className="kh">
        <span className="kic">
          <Uic name={icoName} size={19} />
        </span>
        {ch ? <span className={`cd ${cc || 'nu'}`}>{ch}</span> : null}
      </div>
      <div className="kl">{label}</div>
      <div className="kn">{val}</div>
      {sp}
    </div>
  );

  const cntBy = (fn: (p: Permit) => string) => {
    const m: Record<string, number> = {};
    P.forEach((p) => {
      const k = fn(p);
      if (k) m[k] = (m[k] || 0) + 1;
    });
    return Object.entries(m)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  };

  const renderRank = (arr: [string, number][]) => {
    const m = Math.max(1, ...arr.map((x) => x[1]));
    return arr.length ? (
      arr.map((x) => (
        <div key={x[0]} className="hb">
          <span>{x[0]}</span>
          <div className="pbar">
            <i style={{ width: `${Math.round((x[1] / m) * 100)}%` }} />
          </div>
          <b>{x[1]}</b>
        </div>
      ))
    ) : (
      <div className="mu">Nothing to show yet.</div>
    );
  };

  const progressRows = live.concat(
    P.filter((p) => ['pending', 'overdue', 'scheduled'].includes(bk(p)))
  );

  const handleExport = async () => {
    const res = await downloadExportExcel(P, [], '');
    if (!res.ok) await onAlert(res.error || 'Could not create the Excel file.');
  };

  return (
    <>
      <div className="kg">
        {kc(
          'bolt',
          'Active now',
          live.length,
          wk ? `+${wk} this week` : 'None this week',
          'up',
          true,
          <div className="spk">
            {raised.slice(7).map((x, idx) => (
              <i key={idx} style={{ height: `${Math.max(8, Math.round((x / sparkMax) * 100))}%` }} />
            ))}
          </div>
        )}
        {kc(
          'clock',
          'Pending confirmation',
          n('pending'),
          n('pending') ? 'Waiting' : 'All clear',
          n('pending') ? 'am' : 'up'
        )}
        {kc(
          'alert',
          'Overdue returns',
          n('overdue'),
          n('overdue') ? 'Act now' : 'None',
          n('overdue') ? 'dn' : 'up'
        )}
        {kc('bell', 'Needs attention', attN, attN ? 'Review' : 'Clear', attN ? 'dn' : 'up')}
        {kc(
          'layers',
          'Permits in total',
          P.length,
          dl === null
            ? wk
              ? 'New this week'
              : ''
            : `${dl >= 0 ? '▲ ' : '▼ '}${Math.abs(dl)}% vs last week`,
          dl === null ? 'nu' : dl >= 0 ? 'up' : 'nu'
        )}
        {kc('check', 'Closed', n('closed'), pc(n('closed')))}
        {kc('x', 'Cancelled', n('cancelled'), pc(n('cancelled')))}
        {kc(
          'clock',
          'Average time to approve',
          avg === null ? '-' : `${avg} min`,
          avg === null ? '' : avg <= 30 ? 'Fast' : 'Slow',
          avg === null ? 'nu' : avg <= 30 ? 'up' : 'am'
        )}
      </div>

      <div className="g2">
        <div className="c">
          <div className="ch">
            <h2>Permits raised</h2>
            <span className="mu">Last 14 days</span>
          </div>
          <BarChart v={raised} lab={ds} />
        </div>
        <div className="c">
          <div className="ch">
            <h2>Status mix</h2>
          </div>
          <div className="dn-w">
            <Donut parts={mixc} />
            <div className="lg2">
              {mixc.map((x) => (
                <div key={x[0]}>
                  <i style={{ background: x[2] }} />
                  {x[0]}
                  <b>{x[1]}</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="g2 two">
        <div className="c">
          <div className="ch">
            <h2>By permit type</h2>
          </div>
          {kinds.length ? (
            kinds
              .map((k) => ({ k, c: P.filter((p) => (p.kind || 'HW') === k).length }))
              .sort((a, b) => b.c - a.c)
              .map((x) => (
                <div key={x.k} className="hb">
                  <span>{dkind(x.k)}</span>
                  <div className="pbar">
                    <i style={{ width: `${Math.round((x.c / tot) * 100)}%` }} />
                  </div>
                  <b>{x.c}</b>
                </div>
              ))
          ) : (
            <div className="mu">No permits yet.</div>
          )}
        </div>
        <div>
          {cs.length || att.length ? (
            <div className="c" style={{ borderLeft: '6px solid var(--wr)' }}>
              <h2 style={{ marginTop: 0 }}>Needs attention</h2>
              {cs.map((c, idx) => (
                <div key={idx} className={`er ${c.level === 'warn' ? 'wn' : ''}`}>
                  <b>{c.level === 'danger' ? 'Clash' : 'Caution'}</b> · {c.a.no} and {c.b.no} in{' '}
                  {c.a.dept} · {c.a.loc}. {c.why}
                </div>
              ))}
              {att.map((p) => (
                <div
                  key={p.id}
                  style={{ padding: '6px 0', borderBottom: '1px solid var(--ln)' }}
                >
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenPermit(p.id);
                    }}
                  >
                    <b>{p.no}</b>
                  </a>{' '}
                  · {dkind(p.kind)} · {p.dept} · {p.loc} ·{' '}
                  <b style={{ color: 'var(--wr)' }}>
                    {bk(p) === 'pending'
                      ? 'Waiting 30+ minutes for confirmation'
                      : BKL[bk(p)]}
                  </b>
                </div>
              ))}
            </div>
          ) : (
            <div className="c" style={{ borderLeft: '6px solid var(--ok)' }}>
              <b>Nothing needs attention right now.</b>
            </div>
          )}
        </div>
      </div>

      <div className="g2 two">
        <div className="c">
          <div className="ch">
            <h2>Top companies</h2>
            <span className="mu">by permits raised</span>
          </div>
          {renderRank(cntBy((p) => (p.company || '').trim()))}
        </div>
        <div className="c">
          <div className="ch">
            <h2>Busiest areas</h2>
            <span className="mu">by permits raised</span>
          </div>
          {renderRank(cntBy((p) => (p.loc ? `${p.dept} · ${p.loc}` : '')))}
        </div>
      </div>

      <div className="c">
        <div className="ch">
          <h2>By department</h2>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Department</th>
                <th>Active</th>
                <th>Pending</th>
                <th>Overdue</th>
                <th>Closed</th>
                <th style={{ width: '22%' }}>Share of permits</th>
              </tr>
            </thead>
            <tbody>
              {sites
                .flatMap((s) => s.depts.map((d) => ({ s: s.code, d: d.name })))
                .map((x) => {
                  const q = P.filter((p) => p.site === x.s && p.dept === x.d);
                  const c = (b: keyof typeof BKL) =>
                    q.filter((p) => bk(p) === b || (b === 'active' && bk(p) === 'daily')).length;
                  return (
                    <tr key={`${x.s}-${x.d}`}>
                      <td>
                        <b>{x.d}</b> <span className="mu">{x.s}</span>
                      </td>
                      <td>{c('active')}</td>
                      <td>{c('pending')}</td>
                      <td>{c('overdue')}</td>
                      <td>{c('closed')}</td>
                      <td>
                        <div className="pbar">
                          <i style={{ width: `${Math.round((q.length / tot) * 100)}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="c">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <h2 style={{ margin: 0 }}>Permits in progress</h2>
          <button type="button" className="b s" onClick={() => void handleExport()}>
            Download as Excel
          </button>
        </div>
        <div style={{ overflowX: 'auto', marginTop: 8 }}>
          <table>
            <thead>
              <tr>
                <th>Permit</th>
                <th>Type</th>
                <th>Department · area</th>
                <th>Receiver · company</th>
                <th>Window</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {progressRows.length ? (
                progressRows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <a
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenPermit(p.id);
                        }}
                      >
                        <b>{p.no}</b>
                      </a>
                    </td>
                    <td>{dkind(p.kind)}</td>
                    <td>
                      {p.dept} · {p.loc}
                    </td>
                    <td>
                      {p.name}
                      {p.company ? ` · ${p.company}` : ''}
                    </td>
                    <td>
                      {p.date}
                      {p.end && p.end !== p.date ? ` to ${p.end}` : ''} · {p.start}-{p.finish}
                    </td>
                    <td>
                      <span
                        className={`t ${
                          bk(p) === 'overdue' ? 'wr' : bk(p) === 'active' ? 'ok' : 'am'
                        }`}
                      >
                        {BKL[bk(p)]}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="mu">
                    No permits in progress.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
