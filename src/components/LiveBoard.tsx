import React, { useEffect, useState } from 'react';
import { KN } from '../data/permitConfig';
import type { Permit, Site, User } from '../types';
import { bk, siteName, today } from '../utils/permitHelpers';
import { SiteMap } from './SiteMap';

export function LiveBoard({
  permits,
  sites,
  users,
  showMap = false,
  onOpenPermit,
}: {
  permits: Permit[];
  sites: Site[];
  users: User[];
  showMap?: boolean;
  onOpenPermit: (id: number) => void;
}) {
  const [boardView, setBoardView] = useState<'both' | 'map' | 'list'>(showMap ? 'both' : 'list');
  const [, setTick] = useState(0);

  useEffect(() => {
    const iv = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(iv);
  }, []);

  const L = permits.filter((p) => ['active', 'daily', 'overdue'].includes(bk(p)));
  const by: Record<string, Record<string, Permit[]>> = {};

  L.forEach((p) => {
    const s = `${siteName(sites, p.site)} · ${p.dept}`;
    const a = p.loc || 'Area not set';
    if (!by[s]) by[s] = {};
    if (!by[s][a]) by[s][a] = [];
    by[s][a].push(p);
  });

  const short = (p: Permit) => (KN[p.kind] || 'Permit').split(' Permit')[0];
  const has = (kinds: string[]) => L.filter((p) => kinds.includes(p.kind || 'HW')).length;
  const phoneOf = (p: Permit) => users.find((x) => x.e === p.by)?.phone || '';

  const renderLeft = (p: Permit) => {
    if (bk(p) === 'overdue') return <b className="wr">Overdue return</b>;
    const f = new Date(`${today()}T${p.finish || '19:00'}:00`).getTime() - Date.now();
    if (f <= 0) return 'Window ended';
    const m = Math.floor(f / 60000);
    return `Ends in ${m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} min`}`;
  };

  const tiles: [number, string, string][] = [
    [L.length, 'Working now', 'var(--ac)'],
    [has(['HW', 'HO']), 'Hot work', '#d64545'],
    [has(['WH', 'WO']), 'Work at height', '#d98a00'],
    [has(['CS']), 'Confined space', '#7a4fd6'],
    [has(['EX']), 'Excavation', '#8a6a3b'],
    [L.filter((p) => bk(p) === 'overdue').length, 'Overdue', '#b42318'],
  ];

  const groups = Object.keys(by).sort();

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          margin: '-4px 0 12px',
        }}
      >
        <div className="mu" style={{ flex: '1 1 320px' }}>
          {showMap
            ? 'Everything being worked on right now, plotted on the reconstructed UBL site plan and grouped by department and area.'
            : 'Everything being worked on right now, grouped by site, department and area. Multiple permits in one area are highlighted.'}
        </div>
        {showMap && (
          <div className="seg" style={{ width: 'max-content' }}>
            <button
              type="button"
              className={boardView === 'both' ? 'on' : ''}
              onClick={() => setBoardView('both')}
            >
              Map & board
            </button>
            <button
              type="button"
              className={boardView === 'map' ? 'on' : ''}
              onClick={() => setBoardView('map')}
            >
              Site map
            </button>
            <button
              type="button"
              className={boardView === 'list' ? 'on' : ''}
              onClick={() => setBoardView('list')}
            >
              Area list
            </button>
          </div>
        )}
      </div>

      <div className="lvts">
        {tiles.map(([num, label, color]) => (
          <div key={label} className="lvt" style={{ borderTop: `4px solid ${color}` }}>
            <b>{num}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {showMap && boardView !== 'list' && (
        <div style={{ marginBottom: 16 }}>
          <SiteMap mode="live" permits={L} users={users} onOpenPermit={onOpenPermit} />
        </div>
      )}

      {(!showMap || boardView !== 'map') &&
        (groups.length ? (
          groups.map((s) => (
            <div key={s} className="lvs">
              <h3>{s}</h3>
              <div className="lvg">
                {Object.keys(by[s])
                  .sort()
                  .map((a) => {
                    const q = by[s][a];
                    return (
                      <div key={a} className={`lv ${q.length > 1 ? 'clash' : ''}`}>
                        <div className="lvh">
                          <b>{a}</b>
                          {q.length > 1 ? (
                            <span className="cd am">{q.length} permits here · check for clashes</span>
                          ) : (
                            <span className="cd up">1 permit</span>
                          )}
                        </div>
                        {q.map((p) => {
                          const phone = phoneOf(p);
                          return (
                            <div key={p.id} className="lvr">
                              <div>
                                <b>{p.no}</b>{' '}
                                <span className={`t ${bk(p) === 'overdue' ? 'wr' : 'ok'}`}>
                                  {short(p)}
                                </span>
                              </div>
                              <div className="mu">
                                {p.company || p.name} · {p.name}
                                {phone ? (
                                  <>
                                    {' · '}
                                    <a href={`tel:${phone}`}>{phone}</a>
                                  </>
                                ) : null}
                              </div>
                              <div className="lvt2">
                                <span>
                                  {p.start}-{p.finish} · {renderLeft(p)}
                                </span>
                                <button
                                  type="button"
                                  className="b s"
                                  onClick={() => onOpenPermit(p.id)}
                                >
                                  Open
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
              </div>
            </div>
          ))
        ) : (
          <div className="c">
            <b>No work is in progress right now.</b>
            <div className="mu">
              Active permits will appear here and on the UBL map as soon as they are confirmed.
            </div>
          </div>
        ))}
    </>
  );
}
