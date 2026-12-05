import React from 'react';
import { KN, NEW_MENU, R } from '../data/permitConfig';
import type { DraftMeta, Permit, User } from '../types';
import { apx, dTime, fmt, grp, isOverdueP, nxt, st, tos } from '../utils/permitHelpers';

export function PermitList({
  me,
  permits,
  users,
  drafts,
  enabledTypes,
  tab,
  statusMsg,
  onSelectTab,
  onStartNew,
  onDeleteDraft,
  onOpenPermit,
}: {
  me: User;
  permits: Permit[];
  users: User[];
  drafts: DraftMeta[];
  enabledTypes: string[];
  tab: 'pending' | 'active' | 'closed';
  statusMsg: string;
  onSelectTab: (tab: 'pending' | 'active' | 'closed') => void;
  onStartNew: (kind: string) => void;
  onDeleteDraft: (kind: string) => void;
  onOpenPermit: (id: number) => void;
}) {
  const r = me.r;
  const all = permits.filter((p) => tos(p, r, users).includes(me.e));
  const cnt = (g: 'pending' | 'active' | 'closed') => all.filter((p) => grp(p, r) === g).length;
  const filtered = all.filter((p) => grp(p, r) === tab).slice().reverse();

  const overdueOwned =
    r === 'Receiver' ? permits.filter((p) => p.by === me.e && isOverdueP(p)) : [];
  const blocked = overdueOwned.length > 0;
  const visibleDrafts =
    r === 'Receiver'
      ? drafts.filter((x) => KN[x.kind] && !(typeof x.pct === 'number' && x.pct < 60))
      : [];

  const tabs: ['pending' | 'active' | 'closed', string][] =
    r === 'Receiver'
      ? [
          ['pending', 'Pending confirmation'],
          ['active', 'Active'],
          ['closed', 'Closed / cancelled'],
        ]
      : [
          ['pending', 'Pending'],
          ['active', 'Confirmed'],
          ['closed', 'Closed / cancelled'],
        ];

  return (
    <>
      {r === 'Receiver' && (
        <div className="c">
          <b>New permit</b>
          {NEW_MENU.map(([groupTitle, groupItems]) => {
            const items = groupItems.filter(([code]) => enabledTypes.includes(code));
            if (!items.length) return null;
            return (
              <React.Fragment key={groupTitle}>
                <div className="mu" style={{ marginTop: 8 }}>
                  {groupTitle}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                  {items.map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      className="b s"
                      disabled={blocked}
                      onClick={() => onStartNew(code)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </React.Fragment>
            );
          })}
          {NEW_MENU.flatMap((g) => g[1]).every(([code]) => !enabledTypes.includes(code)) && (
            <div className="mu">
              No permit types are currently enabled. Contact the administrator.
            </div>
          )}

          {visibleDrafts.map((d) => (
            <div key={d.kind} className="blknote draftrow">
              <span>
                <b>{KN[d.kind]}</b> draft, saved {dTime(d.updated)}
              </span>
              <span>
                <button type="button" className="b" onClick={() => onStartNew(d.kind)}>
                  Continue
                </button>{' '}
                <button type="button" className="b s" onClick={() => onDeleteDraft(d.kind)}>
                  Delete
                </button>
              </span>
            </div>
          ))}

          {overdueOwned.length > 0 && (
            <div className="blknote">
              <span>
                <b>New permits are disabled.</b> These permits are overdue. Return them first.
              </span>
              <span>
                {overdueOwned.map((p) => (
                  <React.Fragment key={p.id}>
                    <button
                      type="button"
                      className="b s"
                      onClick={() => onOpenPermit(p.id)}
                    >
                      Open {p.no || 'permit'}
                    </button>{' '}
                  </React.Fragment>
                ))}
              </span>
            </div>
          )}
        </div>
      )}

      {statusMsg && (
        <div className="c" style={{ borderLeft: '6px solid var(--ok)' }}>
          {statusMsg}
        </div>
      )}

      <h2>{r === 'Receiver' ? 'My permits' : 'Permits'}</h2>
      <div className="seg" style={{ marginBottom: 12 }}>
        {tabs.map(([g, label]) => (
          <button
            key={g}
            type="button"
            className={tab === g ? 'on' : ''}
            onClick={() => onSelectTab(g)}
          >
            {label} ({cnt(g)})
          </button>
        ))}
      </div>

      {!filtered.length ? (
        <div className="c">
          {tab === 'pending'
            ? r === 'Receiver'
              ? 'Nothing is waiting for confirmation. A permit you send stays here until the issuer and area owner have both confirmed it.'
              : 'No permits are waiting for confirmation.'
            : tab === 'active'
              ? r === 'Receiver'
                ? 'No active permits.'
                : 'Nothing confirmed yet.'
              : 'Nothing closed or cancelled yet.'}
        </div>
      ) : (
        filtered.map((p) => {
          const [s, c] = st(p);
          const sigLen = (p.sig || []).length;
          const mine =
            (nxt(p) === r && !(sigLen < 3 && apx(p))) ||
            (p.days || []).some((d) => d.sg.length < 3 && R[d.sg.length] === r);
          const mySign = p.sig?.[r === 'Issuer' ? 1 : 2];

          return (
            <div
              key={p.id}
              className="c pm"
              onClick={() => onOpenPermit(p.id)}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <b>
                  {p.no} · {p.loc}
                </b>
                <span className={`t ${c}`}>{s}</span>
              </div>
              <div className="mu">
                {p.dept || ''} ·{' '}
                {p.end && p.end !== p.date ? `${p.date} to ${p.end}` : p.date} · {p.start}–
                {p.finish} · {p.company || ''} · {p.name}
              </div>
              {mine ? (
                <div className="t am" style={{ marginTop: 6 }}>
                  Needs your confirmation
                </div>
              ) : r !== 'Receiver' && tab === 'pending' ? (
                <div className="mu" style={{ marginTop: 6 }}>
                  Waiting for the issuer to confirm first
                </div>
              ) : null}
              {r !== 'Receiver' && tab === 'active' && mySign && (
                <div className="mu" style={{ marginTop: 6 }}>
                  You confirmed · {fmt(mySign.ts)}
                </div>
              )}
            </div>
          );
        })
      )}
    </>
  );
}
