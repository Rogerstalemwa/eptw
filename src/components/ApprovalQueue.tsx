import React, { useMemo, useState } from 'react';
import { KN } from '../data/permitConfig';
import type { Permit, SignEntry, Site, User } from '../types';
import {
  awaitsMe,
  batchState,
  lotoGate,
  siteName,
  tos,
} from '../utils/permitHelpers';

export function ApprovalQueue({
  me,
  permits,
  sites,
  users,
  batchKinds,
  onOpenPermit,
  onBatchApprove,
}: {
  me: User;
  permits: Permit[];
  sites: Site[];
  users: User[];
  batchKinds: string[];
  onOpenPermit: (id: number) => void;
  onBatchApprove: (ids: number[]) => void;
}) {
  const [companyFilter, setCompanyFilter] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchChecked, setBatchChecked] = useState(false);

  const awaitingPermits = useMemo(
    () =>
      permits.filter(
        (p) =>
          (p.sig || []).length < 3 &&
          !p.cx &&
          awaitsMe(p, me) &&
          tos(p, me.r, users).includes(me.e)
      ),
    [permits, me, users]
  );

  const companies = useMemo(
    () =>
      Array.from(
        new Set(awaitingPermits.map((p) => (p.company || '').trim()).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
    [awaitingPermits]
  );

  const kinds = useMemo(
    () => Array.from(new Set(awaitingPermits.map((p) => p.kind || 'HW'))),
    [awaitingPermits]
  );

  const filtered = useMemo(
    () =>
      awaitingPermits.filter(
        (p) =>
          (!companyFilter || (p.company || '').trim() === companyFilter) &&
          (!kindFilter || (p.kind || 'HW') === kindFilter)
      ),
    [awaitingPermits, companyFilter, kindFilter]
  );

  const ready = useMemo(
    () => filtered.filter((p) => batchState(p, batchKinds).ok),
    [filtered, batchKinds]
  );

  const validSelected = useMemo(
    () => selectedIds.filter((id) => ready.some((p) => p.id === id)),
    [selectedIds, ready]
  );

  const grouped = useMemo(() => {
    const by: Record<string, Record<string, Permit[]>> = {};
    filtered.forEach((p) => {
      const areaKey = `${siteName(sites, p.site)} · ${p.dept} · ${p.loc || 'Area not set'}`;
      const k = p.kind || 'HW';
      if (!by[areaKey]) by[areaKey] = {};
      if (!by[areaKey][k]) by[areaKey][k] = [];
      by[areaKey][k].push(p);
    });
    return by;
  }, [filtered, sites]);

  const toggleId = (id: number, on: boolean) => {
    setSelectedIds((prev) =>
      on ? Array.from(new Set([...prev, id])) : prev.filter((x) => x !== id)
    );
  };

  const selectGroup = (groupList: Permit[]) => {
    const addIds = groupList.filter((p) => batchState(p, batchKinds).ok).map((p) => p.id);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...addIds])));
  };

  const modalPermits = ready.filter((p) => validSelected.includes(p.id));

  const confirmBatch = () => {
    const ids = modalPermits.map((p) => p.id);
    setShowBatchModal(false);
    setBatchChecked(false);
    setSelectedIds([]);
    onBatchApprove(ids);
  };

  return (
    <>
      <div className="ch">
        <h2>To approve</h2>
      </div>
      <div className="mu" style={{ margin: '-4px 0 12px' }}>
        Permits waiting for your confirmation, grouped by area and permit type. Open any permit to
        read it in full, or tick the ones you have checked and approve them together. Each permit
        still gets its own time-stamped confirmation in your name.
      </div>

      {awaitingPermits.length > 0 && (
        <>
          <div className="c">
            <div className="g fg">
              <div>
                <label>Company</label>
                <select
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                >
                  <option value="">All companies</option>
                  {companies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Permit type</label>
                <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
                  <option value="">All types</option>
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {KN[k] || k}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="actbar" style={{ top: 86 }}>
            <span>
              <b>{validSelected.length}</b> selected · {ready.length} of {filtered.length} ready for
              batch approval
            </span>
            <span className="acts">
              <button
                type="button"
                className="b"
                disabled={!validSelected.length}
                onClick={() => {
                  setBatchChecked(false);
                  setShowBatchModal(true);
                }}
              >
                Approve selected ({validSelected.length})
              </button>
              <button
                type="button"
                className="b s"
                disabled={!ready.length}
                onClick={() => setSelectedIds(ready.map((p) => p.id))}
              >
                Select all ready ({ready.length})
              </button>
              <button type="button" className="b s" onClick={() => setSelectedIds([])}>
                Clear
              </button>
            </span>
          </div>
        </>
      )}

      {Object.keys(grouped).length ? (
        Object.keys(grouped)
          .sort()
          .map((areaKey) => (
            <div key={areaKey} className="qg">
              <h3>{areaKey}</h3>
              {Object.keys(grouped[areaKey]).map((k) => {
                const list = grouped[areaKey][k];
                const hasReady = list.some((p) => batchState(p, batchKinds).ok);
                return (
                  <div key={k} className="c qk">
                    <div className="ch" style={{ marginBottom: 4 }}>
                      <h2 style={{ fontSize: 15 }}>
                        {KN[k] || k} <span className="mu">· {list.length}</span>
                      </h2>
                      {hasReady && (
                        <button
                          type="button"
                          className="b s"
                          onClick={() => selectGroup(list)}
                        >
                          Select this group
                        </button>
                      )}
                    </div>
                    {list.map((p) => {
                      const b = batchState(p, batchKinds);
                      const nl = (p.loto || []).length;
                      const np = (p.photos || []).length;
                      const verifiedCount = (p.loto || []).filter(
                        (l) => l.applied && l.verified
                      ).length;
                      const allVerified = (p.loto || []).every((l) => l.applied && l.verified);

                      return (
                        <div key={p.id} className={`qrow ${b.ok ? '' : 'qno'}`}>
                          <label className="qck">
                            <input
                              type="checkbox"
                              style={{ width: 'auto' }}
                              disabled={!b.ok}
                              checked={validSelected.includes(p.id)}
                              onChange={(e) => toggleId(p.id, e.target.checked)}
                              aria-label={`Select ${p.no}`}
                            />
                          </label>
                          <div className="qmain">
                            <div>
                              <b>{p.no}</b> · {p.company || 'Company not stated'}{' '}
                              <span className="mu">· {p.name}</span>
                            </div>
                            <div className="mu">
                              {p.date}
                              {p.end && p.end !== p.date ? ` to ${p.end}` : ''} · {p.start}-
                              {p.finish}
                              {p.desc ? ` · ${String(p.desc).slice(0, 90)}` : ''}
                            </div>
                            <div className="qtags">
                              {nl > 0 && (
                                <span className={`t ${allVerified ? 'ok' : 'am'}`}>
                                  Isolation {verifiedCount}/{nl} verified
                                </span>
                              )}
                              {np > 0 && (
                                <span className="t ok">
                                  {np} photo{np === 1 ? '' : 's'}
                                </span>
                              )}
                              {!b.ok && <span className="t wr">{b.why}</span>}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="b s"
                            onClick={() => onOpenPermit(p.id)}
                          >
                            Open
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))
      ) : (
        <div className="c">
          <b>Nothing is waiting for you.</b>
          <div className="mu">
            New permits for your department will appear here as soon as they are submitted.
          </div>
        </div>
      )}

      {showBatchModal && (
        <div id="bq" className="ovl">
          <div
            className="c"
            style={{ maxWidth: 720, width: '100%', margin: 0, maxHeight: '90vh', overflow: 'auto' }}
          >
            <h2 style={{ marginTop: 0 }}>
              Approve {modalPermits.length} permit{modalPermits.length === 1 ? '' : 's'}
            </h2>
            <div className="mu">
              You are about to confirm all of these as {me.r}. Each one is recorded separately, with
              your name and the time.
            </div>
            <div style={{ overflowX: 'auto', margin: '10px 0' }}>
              <table>
                <thead>
                  <tr>
                    <th>Permit</th>
                    <th>Company</th>
                    <th>Type</th>
                    <th>Area</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {modalPermits.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <b>{p.no}</b>
                      </td>
                      <td>{p.company || ''}</td>
                      <td>{(KN[p.kind] || '').split(' Permit')[0]}</td>
                      <td>{p.loc || ''}</td>
                      <td>{p.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <label className="rmrow">
              <input
                id="bqc"
                type="checkbox"
                checked={batchChecked}
                onChange={(e) => setBatchChecked(e.target.checked)}
              />{' '}
              I have reviewed these permits and confirm that the details and precautions are as
              stated.
            </label>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
              <button
                type="button"
                className="b s"
                onClick={() => {
                  setShowBatchModal(false);
                  setBatchChecked(false);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="b"
                disabled={!batchChecked}
                onClick={confirmBatch}
              >
                Confirm and sign {modalPermits.length}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
