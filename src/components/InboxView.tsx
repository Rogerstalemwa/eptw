import React, { useMemo, useState } from 'react';
import type { Note, User } from '../types';
import { fmt, noteMeta } from '../utils/permitHelpers';

export function InboxView({
  me,
  notes,
  onBack,
  onMarkAllRead,
  onOpenNote,
}: {
  me: User;
  notes: Note[];
  onBack: () => void;
  onMarkAllRead: () => void;
  onOpenNote: (noteId: number, pid: number) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'unread' | 'critical' | 'approval' | 'lifecycle'>(
    'all'
  );
  const [query, setQuery] = useState('');

  const all = useMemo(
    () =>
      notes
        .filter((x) => x.to === me.e)
        .map((x) => ({ ...noteMeta(x.sub), ...x }))
        .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime()),
    [notes, me.e]
  );

  const unread = useMemo(() => all.filter((x) => !x.rd).length, [all]);
  const critical = useMemo(
    () => all.filter((x) => x.priority === 'critical' && !x.rd).length,
    [all]
  );

  const filtered = useMemo(() => {
    let a = all.filter((x) =>
      filter === 'unread'
        ? !x.rd
        : filter === 'critical'
          ? x.priority === 'critical'
          : filter === 'approval'
            ? x.category === 'approval'
            : filter === 'lifecycle'
              ? x.category === 'lifecycle'
              : true
    );
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      a = a.filter((x) => `${x.sub} ${x.category} ${x.priority}`.toLowerCase().includes(q));
    }
    return a;
  }, [all, filter, query]);

  const filtersList: [typeof filter, string][] = [
    ['all', 'All'],
    ['unread', 'Unread'],
    ['critical', 'Urgent'],
    ['approval', 'Approvals'],
    ['lifecycle', 'Lifecycle'],
  ];

  return (
    <>
      <div
        style={{
          display: 'flex',
          gap: 8,
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
        }}
      >
        <button type="button" className="b s" onClick={onBack}>
          ← Back to permits
        </button>
        <button
          type="button"
          className="b"
          disabled={!unread}
          onClick={onMarkAllRead}
        >
          Mark all as read ({unread})
        </button>
      </div>

      <h2>Notification centre</h2>
      <div className="kt">
        <div className="c">
          <div className="mu">Unread</div>
          <div className="kp">{unread}</div>
        </div>
        <div className="c" style={{ borderLeft: '5px solid var(--wr)' }}>
          <div className="mu">Urgent unread</div>
          <div className="kp">{critical}</div>
        </div>
        <div className="c">
          <div className="mu">All notifications</div>
          <div className="kp">{all.length}</div>
        </div>
      </div>

      <input
        value={query}
        placeholder="Search notifications or permit number…"
        onChange={(e) => setQuery(e.target.value)}
        style={{ marginBottom: 10 }}
      />

      <div className="chips" style={{ marginBottom: 12 }}>
        {filtersList.map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={`chip ${filter === k ? 'on' : ''}`}
            onClick={() => setFilter(k)}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length ? (
        filtered.map((x) => (
          <div
            key={x.id}
            className="c pm"
            style={{
              borderLeftColor:
                x.priority === 'critical'
                  ? 'var(--wr)'
                  : x.priority === 'high'
                    ? '#c98400'
                    : 'var(--ac)',
              opacity: x.rd ? 0.78 : 1,
            }}
            onClick={() => onOpenNote(x.id, x.pid)}
          >
            <div
              style={{
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
              }}
            >
              <b>{x.sub}</b>
              <span>
                <span
                  className={`t ${
                    x.priority === 'critical'
                      ? 'wr'
                      : x.priority === 'high'
                        ? 'am'
                        : 'ok'
                  }`}
                >
                  {x.priority === 'critical'
                    ? 'Urgent'
                    : x.priority === 'high'
                      ? 'High'
                      : 'Normal'}
                </span>
                {!x.rd && (
                  <>
                    {' '}
                    <span className="t am">Unread</span>
                  </>
                )}
              </span>
            </div>
            <div className="mu">
              {fmt(x.ts)} · {x.category} ·{' '}
              {x.pid ? 'Open related permit' : 'System notification'}
            </div>
          </div>
        ))
      ) : (
        <div className="c">No notifications match this filter.</div>
      )}
    </>
  );
}
