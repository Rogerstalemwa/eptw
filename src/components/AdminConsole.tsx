import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BUILD, BKL, KN, qrBigSvg, TYPE_META } from '../data/permitConfig';
import type {
  ActivityItem,
  AppView,
  AuditEntry,
  Permit,
  Site,
  User,
} from '../types';
import {
  api,
  apiR,
  bk,
  deptsOfSite,
  dkind,
  downloadExportExcel,
  downloadQrPng,
  escHtml,
  fmt,
  printHtmlDocument,
  printQrPosterOrStickers,
  siteName,
} from '../utils/permitHelpers';
import { Dashboard } from './Dashboard';
import { LiveBoard } from './LiveBoard';
import { PermitCard } from './PermitCard';
import type { SignRequest } from './SignModal';

export function AdminConsole({
  view,
  me,
  permits,
  users,
  sites,
  activity,
  notice,
  base,
  enabledTypes,
  ramsEnabled,
  toolboxEnabled,
  batchKinds,
  onNavigate,
  onOpenPermit,
  onUpdateNotice,
  onUpdateTypes,
  onUpdateRams,
  onUpdateToolbox,
  onUpdateBatchKinds,
  onUpdateSites,
  onCancelPermit,
  onResetAllPermits,
  onPullRefresh,
  onAlert,
  onConfirm,
  onPrompt,
  onShowNewRecoveryKey,
  onRequestSign,
  onToast,
}: {
  view: AppView;
  me: User;
  permits: Permit[];
  users: User[];
  sites: Site[];
  activity: ActivityItem[];
  notice: string;
  base: string;
  enabledTypes: string[];
  ramsEnabled: boolean;
  toolboxEnabled: boolean;
  batchKinds: string[];
  onNavigate: (v: AppView) => void;
  onOpenPermit: (id: number) => void;
  onUpdateNotice: (text: string) => void;
  onUpdateTypes: (types: string[]) => void;
  onUpdateRams: (enabled: boolean) => void;
  onUpdateToolbox: (enabled: boolean) => void;
  onUpdateBatchKinds: (kinds: string[]) => void;
  onUpdateSites: (sites: Site[]) => void;
  onCancelPermit: (permit: Permit, sig: any) => void;
  onResetAllPermits: () => void;
  onPullRefresh: () => Promise<void>;
  onAlert: (message: string) => Promise<void>;
  onConfirm: (message: string) => Promise<boolean>;
  onPrompt: (message: string, defaultValue?: string) => Promise<string | null>;
  onShowNewRecoveryKey: (key: string) => void;
  onRequestSign: (req: SignRequest) => void;
  onToast: (message: string) => void;
}) {
  // Overview site filter
  const [ads, setAds] = useState('');

  // Accounts state
  const [accList, setAccList] = useState<User[]>([]);
  const [af, setAf] = useState({ q: '', r: '', s: '' });
  const [aEdit, setAEdit] = useState('');
  const [accName, setAccName] = useState('');
  const [accEmail, setAccEmail] = useState('');
  const [accPhone, setAccPhone] = useState('');
  const [accPin, setAccPin] = useState('');
  const [accRole, setAccRole] = useState<'Receiver' | 'Issuer' | 'Area Owner'>('Receiver');
  const [accSite, setAccSite] = useState('');
  const [accCompany, setAccCompany] = useState('');
  const [accDepts, setAccDepts] = useState<string[]>([]);
  const [accMsg, setAccMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Permit types state
  const [typePick, setTypePick] = useState<string[]>(enabledTypes);
  const [typeMsg, setTypeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Permit register state
  const [pf, setPf] = useState({
    q: '',
    s: '',
    k: '',
    st: '',
    co: '',
    dp: '',
    from: '',
    to: '',
  });
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Audit log
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);

  // Settings state
  const [pinOld, setPinOld] = useState('');
  const [pinNew, setPinNew] = useState('');
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [noticeDraft, setNoticeDraft] = useState(notice);
  const [noticeMsg, setNoticeMsg] = useState('');
  const [ramsMsg, setRamsMsg] = useState('');
  const [tbxMsg, setTbxMsg] = useState('');
  const [batchPick, setBatchPick] = useState<string[]>(batchKinds);
  const [bkMsg, setBkMsg] = useState('');
  const [qrLay, setQrLay] = useState<'p' | 's'>('p');
  const [escSettings, setEscSettings] = useState({
    approval_reminder_minutes: 30,
    approval_escalation_minutes: 120,
    approval_urgent_minutes: 240,
    closure_escalation_hours: 4,
    closure_urgent_hours: 24,
  });
  const [escMsg, setEscMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [testMailMsg, setTestMailMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setTypePick(enabledTypes);
  }, [enabledTypes]);

  useEffect(() => {
    setNoticeDraft(notice);
  }, [notice]);

  useEffect(() => {
    setBatchPick(batchKinds);
  }, [batchKinds]);

  const loadAcc = async () => {
    const r = await apiR('/api/admin/accounts', {});
    if (r.ok && Array.isArray(r.d?.people)) setAccList(r.d.people);
  };

  useEffect(() => {
    if (view === 'a_acc') void loadAcc();
    if (view === 'a_log') {
      void apiR('/api/admin/log', {}).then((r) => {
        if (r.ok && Array.isArray(r.d?.log)) setAuditLog(r.d.log);
      });
    }
    if (view === 'a_types') {
      void api('/api/admin/permit-types').then((d) => {
        if (d && Array.isArray(d.types)) {
          setTypePick(d.types);
          onUpdateTypes(d.types);
        }
      });
    }
    if (view === 'a_set') {
      void apiR('/api/admin/escalation', { read: true }).then((r) => {
        if (r.ok && r.d?.settings) {
          setEscSettings((prev) => ({ ...prev, ...r.d.settings }));
        }
      });
    }
  }, [view]);

  // --- Accounts handlers ---
  const filteredAccounts = useMemo(() => {
    const q = af.q.toLowerCase();
    return accList.filter(
      (u) =>
        (!q || `${u.n}${u.e}${u.co || ''}`.toLowerCase().includes(q)) &&
        (!af.r || u.r === af.r) &&
        (!af.s || u.site === af.s)
    );
  }, [accList, af]);

  const startEditAccount = (u: User) => {
    setAEdit(u.e);
    setAccName(u.n);
    setAccEmail(u.e);
    setAccPhone(u.phone || '');
    setAccCompany(u.co || '');
    setAccRole(u.r === 'Administrator' ? 'Receiver' : (u.r as 'Receiver' | 'Issuer' | 'Area Owner'));
    setAccSite(u.site || '');
    setAccDepts(u.d || []);
    setAccPin('');
    setAccMsg(null);
    window.scrollTo(0, 0);
  };

  const resetAccForm = () => {
    setAEdit('');
    setAccName('');
    setAccEmail('');
    setAccPhone('');
    setAccCompany('');
    setAccPin('');
    setAccDepts([]);
  };

  const saveAccount = async () => {
    const res = await apiR('/api/admin/save', {
      e: accEmail,
      n: accName,
      r: accRole,
      site: accSite,
      d: accDepts,
      co: accCompany,
      phone: accPhone,
      pin: accPin,
    });
    if (!res.ok) {
      setAccMsg({ ok: false, text: res.d?.error || 'Could not save the account.' });
      return;
    }
    const savedName = accName;
    const savedEmail = accEmail.toLowerCase();
    resetAccForm();
    await loadAcc();
    await onPullRefresh();
    setAccMsg({ ok: true, text: `Saved. ${savedName} signs in with ${savedEmail}.` });
  };

  const resetUserPin = async (u: User) => {
    const p = await onPrompt(`New PIN / password for ${u.n} (at least 4 characters)`);
    if (!p) return;
    const res = await apiR('/api/admin/save', {
      e: u.e,
      n: u.n,
      r: u.r,
      site: u.site,
      d: u.d,
      co: u.co || '',
      phone: u.phone,
      pin: p,
    });
    if (!res.ok) {
      await onAlert(res.d?.error || 'Could not reset.');
      return;
    }
    await onAlert(`PIN reset for ${u.n}.`);
  };

  const toggleUserActive = async (u: User) => {
    const res = await apiR('/api/admin/active', { e: u.e, active: !u.active });
    if (!res.ok) {
      await onAlert(res.d?.error || 'Could not change.');
      return;
    }
    await loadAcc();
    await onPullRefresh();
  };

  const deleteUser = async (u: User) => {
    const ok = await onConfirm(`Delete the account of ${u.n}? This cannot be undone.`);
    if (!ok) return;
    const res = await apiR('/api/admin/delete', { e: u.e });
    if (!res.ok) {
      await onAlert(res.d?.error || 'Could not delete.');
      return;
    }
    await loadAcc();
    await onPullRefresh();
  };

  // --- Sites handlers ---
  const handleSiteOp = async (
    op: 'renameSite' | 'addDept' | 'renameDept' | 'addArea' | 'renameArea' | 'delDept' | 'delArea',
    si: number,
    di?: number,
    ai?: number
  ) => {
    const s = sites[si];
    const d = di !== undefined ? s?.depts[di] : undefined;
    const a = ai !== undefined ? d?.areas[ai] : undefined;
    let newName: string | null = '';

    if (op === 'renameSite' && s) newName = await onPrompt('New name for the site', s.name);
    else if (op === 'addDept' && s) newName = await onPrompt(`Name of the new department at ${s.name}`);
    else if (op === 'renameDept' && d) newName = await onPrompt('New name for the department', d.name);
    else if (op === 'addArea' && d) newName = await onPrompt(`Name of the new area in ${d.name}`);
    else if (op === 'renameArea' && a) newName = await onPrompt('New name for the area', a);
    else if (op === 'delDept' && d) {
      const ok = await onConfirm(
        `Delete the department ${d.name} and its areas? Existing permits keep their wording.`
      );
      if (!ok) return;
    } else if (op === 'delArea' && a) {
      const ok = await onConfirm(`Remove the area ${a}?`);
      if (!ok) return;
    }

    if (
      ['renameSite', 'addDept', 'renameDept', 'addArea', 'renameArea'].includes(op) &&
      !newName
    ) {
      return;
    }

    const res = await apiR('/api/admin/struct', {
      op,
      site: s?.code,
      dept: d?.name,
      area: a,
      name: newName || '',
    });
    if (!res.ok) {
      await onAlert(res.d?.error || 'Could not change.');
      return;
    }
    if (res.d?.sites) onUpdateSites(res.d.sites);
  };

  const addNewSite = async () => {
    const code = await onPrompt('Short code for the new site, for example IDU');
    if (!code) return;
    const fullName = await onPrompt('Full name of the site');
    if (!fullName) return;
    const res = await apiR('/api/admin/struct', { op: 'addSite', code, name: fullName });
    if (!res.ok) {
      await onAlert(res.d?.error || 'Could not add.');
      return;
    }
    if (res.d?.sites) onUpdateSites(res.d.sites);
  };

  // --- Permit register ---
  const permRows = useMemo(() => {
    const q = pf.q.toLowerCase();
    return permits
      .filter(
        (p) =>
          (!q ||
            `${p.no}${p.name}${p.company || ''}${p.loc}${p.dept}`
              .toLowerCase()
              .includes(q)) &&
          (!pf.s || p.site === pf.s) &&
          (!pf.k || (p.kind || 'HW') === pf.k) &&
          (!pf.st || bk(p) === pf.st) &&
          (!pf.co || (p.company || '').trim().toLowerCase() === pf.co.toLowerCase()) &&
          (!pf.dp || p.dept === pf.dp) &&
          (!pf.from || (p.end || p.date) >= pf.from) &&
          (!pf.to || p.date <= pf.to)
      )
      .slice()
      .reverse();
  }, [permits, pf]);

  const validSel = useMemo(
    () => selectedIds.filter((id) => permRows.some((p) => p.id === id)),
    [selectedIds, permRows]
  );

  const selOrAll = useMemo(
    () => (validSel.length ? permRows.filter((p) => validSel.includes(p.id)) : permRows),
    [validSel, permRows]
  );

  const filterDesc = useMemo(
    () =>
      [
        pf.co && `Company: ${pf.co}`,
        pf.s && `Site: ${siteName(sites, pf.s)}`,
        pf.dp && `Department: ${pf.dp}`,
        pf.k && `Type: ${KN[pf.k]}`,
        pf.st && `Status: ${BKL[pf.st as keyof typeof BKL]}`,
        pf.from && `From: ${pf.from}`,
        pf.to && `To: ${pf.to}`,
        pf.q && `Search: ${pf.q}`,
      ]
        .filter((x): x is string => Boolean(x))
        .concat(validSel.length ? ['Selected permits only'] : []),
    [pf, sites, validSel.length]
  );

  const handleBatchPrint = async (list: Permit[]) => {
    if (!list.length) {
      await onAlert('No permits to print.');
      return;
    }
    if (list.length > 300) {
      await onAlert('Please print at most 300 permits at a time.');
      return;
    }

    const styles = Array.from(document.querySelectorAll('style'))
      .map((s) => s.textContent || '')
      .join('\n');
    const linkTags = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
      .map((l) => `<link rel="stylesheet" href="${escHtml(l.href)}">`)
      .join('\n');

    const container = document.createElement('div');
    const root = createRoot(container);
    root.render(
      <>
        {list.map((p) => (
          <section key={p.id} className="pgx">
            <PermitCard
              permit={p}
              me={me}
              pub={true}
              base={base}
              sites={sites}
              users={users}
              activity={activity}
              ramsEnabled={ramsEnabled}
              toolboxEnabled={toolboxEnabled}
              forBatchPrint={true}
              onBack={() => {}}
              onEdit={() => {}}
              onMutatePermit={() => {}}
              onPullRefresh={async () => {}}
              onRequestSign={() => {}}
              onAlert={async () => {}}
              onConfirm={async () => false}
              onPrompt={async () => null}
              onToast={() => {}}
            />
            <div className="mu" style={{ textAlign: 'center', marginTop: 6 }}>
              Printed {new Date().toLocaleString('en-GB')}
            </div>
          </section>
        ))}
      </>
    );

    await new Promise((r) => setTimeout(r, 120));
    const pagesHtml = container.innerHTML;
    root.unmount();

    const now = new Date().toLocaleString('en-GB');
    const cover = `<div class="cvr"><h1>Permit to Work: permit extract</h1><div class="mu">${list.length} permit${list.length === 1 ? '' : 's'} · printed ${escHtml(now)}</div>${
      filterDesc.length ? `<p><b>Filters:</b> ${filterDesc.map(escHtml).join(' · ')}</p>` : ''
    }<table><tr><th>Permit</th><th>Type</th><th>Department · area</th><th>Receiver · company</th><th>Date</th><th>Status</th></tr>${list
      .map(
        (p) =>
          `<tr><td><b>${escHtml(p.no)}</b></td><td>${escHtml(dkind(p.kind))}</td><td>${escHtml(p.dept)} · ${escHtml(p.loc)}</td><td>${escHtml(p.name)}${
            p.company ? ' · ' + escHtml(p.company) : ''
          }</td><td>${escHtml(p.date)}</td><td>${escHtml(BKL[bk(p)])}</td></tr>`
      )
      .join('')}</table></div>`;

    const overrideCss = `@page{size:A4;margin:10mm}html,body{background:#fff!important;color:#000}body{padding:0}.w{max-width:none!important;padding:0!important}.pgx{page-break-after:always}.cvr{page-break-after:always;padding:6mm}.cvr h1{margin:0 0 4px}.cvr table{font-size:12px}.no,.top,#hello,#notice,.demobar,#deskBar,.print-only{display:none!important}@media screen{body{background:#dfe6e2!important}.pgx,.cvr{background:#fff;max-width:900px;margin:14px auto;padding:12px;box-shadow:0 2px 12px #0003}}`;

    printHtmlDocument(
      'Permits',
      `<!doctype html><html><head><meta charset="utf-8"><title>Permits</title><meta name="viewport" content="width=device-width,initial-scale=1">${linkTags}<style>${styles}</style><style>${overrideCss}</style></head><body><div class="w">${cover}${pagesHtml}</div></body></html>`
    );
  };

  if (view === 'a_over') {
    const filteredPermits = permits.filter((p) => !ads || p.site === ads);
    return (
      <>
        {!me.recovery && (
          <div className="c" style={{ borderLeft: '6px solid var(--wr)' }}>
            <b>Create your recovery key.</b> Without it, a forgotten administrator PIN can only be
            fixed through the emailed code.{' '}
            <button type="button" className="b s" onClick={() => onNavigate('a_set')}>
              Open Settings
            </button>
          </div>
        )}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
          }}
        >
          <div>
            <h2 style={{ margin: 0 }}>Overview</h2>
            <div className="mu">Every permit across the sites, live</div>
          </div>
        </div>
        <div className="chips" style={{ marginBottom: 10 }}>
          {[['', 'All sites'], ...sites.map((s) => [s.code, s.name])].map(([code, label]) => (
            <button
              key={code}
              type="button"
              className={`chip ${ads === code ? 'on' : ''}`}
              onClick={() => setAds(code)}
            >
              {label}
            </button>
          ))}
        </div>
        <Dashboard
          permits={filteredPermits}
          sites={sites}
          activity={activity}
          onOpenPermit={onOpenPermit}
          onAlert={onAlert}
        />
      </>
    );
  }

  if (view === 'a_live') {
    return (
      <>
        <div className="ch">
          <h2>Live board</h2>
        </div>
        <LiveBoard
          permits={permits}
          sites={sites}
          users={users}
          showMap
          onOpenPermit={onOpenPermit}
        />
      </>
    );
  }

  if (view === 'a_acc') {
    const siteDepts = accSite ? deptsOfSite(sites, accSite) : [];
    return (
      <>
        <div className="c">
          <h2 style={{ marginTop: 0 }}>{aEdit ? 'Edit account' : 'Create an account'}</h2>
          <div className="g">
            <div>
              <label>Full name</label>
              <input value={accName} onChange={(e) => setAccName(e.target.value)} />
            </div>
            <div>
              <label>Email (used to sign in)</label>
              <input
                type="email"
                value={accEmail}
                readOnly={Boolean(aEdit)}
                onChange={(e) => setAccEmail(e.target.value)}
              />
            </div>
            <div>
              <label>Phone (shown on permits)</label>
              <input value={accPhone} onChange={(e) => setAccPhone(e.target.value)} />
            </div>
            <div>
              <label>{aEdit ? 'New PIN (leave empty to keep)' : 'PIN / password'}</label>
              <input
                type="password"
                value={accPin}
                onChange={(e) => setAccPin(e.target.value)}
              />
            </div>
            <div>
              <label>Role</label>
              <select
                value={accRole}
                onChange={(e) =>
                  setAccRole(e.target.value as 'Receiver' | 'Issuer' | 'Area Owner')
                }
              >
                <option>Receiver</option>
                <option>Issuer</option>
                <option>Area Owner</option>
              </select>
            </div>
            <div>
              <label>Site</label>
              <select
                value={accSite}
                onChange={(e) => {
                  setAccSite(e.target.value);
                  setAccDepts([]);
                }}
              >
                <option value="">All sites (receivers only)</option>
                {sites.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            {accRole === 'Receiver' && (
              <div>
                <label>Company (receivers)</label>
                <input value={accCompany} onChange={(e) => setAccCompany(e.target.value)} />
              </div>
            )}
          </div>

          {accRole !== 'Receiver' && (
            <div style={{ marginTop: 10 }}>
              <label>Departments of that site</label>
              <div className="chips">
                {accSite ? (
                  siteDepts.length ? (
                    siteDepts.map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`chip ${accDepts.includes(d) ? 'on' : ''}`}
                        onClick={() =>
                          setAccDepts((prev) =>
                            prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
                          )
                        }
                      >
                        {d}
                      </button>
                    ))
                  ) : (
                    <span className="mu">
                      This site has no departments yet. Add them under Sites and departments.
                    </span>
                  )
                ) : (
                  <span className="mu">Choose a site first.</span>
                )}
              </div>
            </div>
          )}

          <div style={{ margin: '8px 0' }}>
            {accMsg && (
              <div
                className={accMsg.ok ? 'c' : 'er'}
                style={accMsg.ok ? { borderLeft: '6px solid var(--ok)' } : undefined}
              >
                {accMsg.text}
              </div>
            )}
          </div>
          <button type="button" className="b" onClick={() => void saveAccount()}>
            {aEdit ? 'Save changes' : 'Create account'}
          </button>{' '}
          {aEdit && (
            <button type="button" className="b s" onClick={resetAccForm}>
              Cancel edit
            </button>
          )}
        </div>

        <div className="c">
          <div className="g">
            <div>
              <label>Search name, email or company</label>
              <input value={af.q} onChange={(e) => setAf({ ...af, q: e.target.value })} />
            </div>
            <div>
              <label>Role</label>
              <select value={af.r} onChange={(e) => setAf({ ...af, r: e.target.value })}>
                <option value="">All roles</option>
                <option value="Receiver">Receiver</option>
                <option value="Issuer">Issuer</option>
                <option value="Area Owner">Area Owner</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>
            <div>
              <label>Site</label>
              <select value={af.s} onChange={(e) => setAf({ ...af, s: e.target.value })}>
                <option value="">All sites</option>
                {sites.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <h2>
          {filteredAccounts.length} account{filteredAccounts.length === 1 ? '' : 's'}
        </h2>
        {filteredAccounts.length ? (
          filteredAccounts.map((u) => (
            <div key={u.e} className="c" style={u.active ? undefined : { opacity: 0.65 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                }}
              >
                <b>{u.n}</b>
                <span>
                  <span className="t">{u.r}</span>{' '}
                  {u.active ? (
                    u.available ? (
                      <span className="t ok">Signed in</span>
                    ) : null
                  ) : (
                    <span className="t wr">Deactivated</span>
                  )}
                </span>
              </div>
              <div className="mu">
                {u.e} · {u.phone || '-'}
                {u.co ? ` · ${u.co}` : ''}
              </div>
              <div className="mu">
                {u.r === 'Receiver'
                  ? u.site
                    ? siteName(sites, u.site)
                    : 'All sites'
                  : u.r === 'Administrator'
                    ? 'Whole system'
                    : `${siteName(sites, u.site)} · ${(u.d || []).join(', ')}`}
              </div>
              <div className="mu">Last sign-in: {u.last_login ? fmt(u.last_login) : 'never'}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                <button type="button" className="b s" onClick={() => startEditAccount(u)}>
                  Edit
                </button>
                <button type="button" className="b s" onClick={() => void resetUserPin(u)}>
                  Reset PIN
                </button>
                {u.e !== me.e && (
                  <>
                    <button
                      type="button"
                      className="b s"
                      onClick={() => void toggleUserActive(u)}
                    >
                      {u.active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      className="b s"
                      style={{ color: 'var(--wr)' }}
                      onClick={() => void deleteUser(u)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="c">No accounts match.</div>
        )}
      </>
    );
  }

  if (view === 'a_str') {
    return (
      <>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div>
            <h2 style={{ margin: 0 }}>Sites, departments and areas</h2>
            <div className="mu">
              Each site has its own departments and areas. Permits, issuers and area owners follow
              them.
            </div>
          </div>
          <button type="button" className="b" onClick={() => void addNewSite()}>
            Add a site
          </button>
        </div>

        {sites.map((s, si) => (
          <div key={s.code} className="c">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <h2 style={{ margin: 0 }}>
                {s.name} <span className="mu">{s.code}</span>
              </h2>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="b s"
                  onClick={() => void handleSiteOp('renameSite', si)}
                >
                  Rename site
                </button>
                <button
                  type="button"
                  className="b s"
                  onClick={() => void handleSiteOp('addDept', si)}
                >
                  Add department
                </button>
              </div>
            </div>

            {s.depts.length ? (
              s.depts.map((d, di) => (
                <div
                  key={d.name}
                  style={{
                    borderTop: '1px solid var(--ln)',
                    marginTop: 12,
                    paddingTop: 10,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                    }}
                  >
                    <b>{d.name}</b>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="b s"
                        onClick={() => void handleSiteOp('addArea', si, di)}
                      >
                        Add area
                      </button>
                      <button
                        type="button"
                        className="b s"
                        onClick={() => void handleSiteOp('renameDept', si, di)}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        className="b s"
                        style={{ color: 'var(--wr)' }}
                        onClick={() => void handleSiteOp('delDept', si, di)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="chips" style={{ marginTop: 8 }}>
                    {d.areas.length ? (
                      d.areas.map((a, ai) => (
                        <span key={a} className="chip" style={{ cursor: 'default' }}>
                          {a}{' '}
                          <a
                            href="#"
                            title="Rename"
                            onClick={(e) => {
                              e.preventDefault();
                              void handleSiteOp('renameArea', si, di, ai);
                            }}
                          >
                            ✎
                          </a>{' '}
                          <a
                            href="#"
                            title="Remove"
                            style={{ color: 'var(--wr)' }}
                            onClick={(e) => {
                              e.preventDefault();
                              void handleSiteOp('delArea', si, di, ai);
                            }}
                          >
                            ×
                          </a>
                        </span>
                      ))
                    ) : (
                      <span className="mu">No areas yet</span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="mu" style={{ marginTop: 10 }}>
                No departments yet. Add the first one.
              </div>
            )}
          </div>
        ))}
      </>
    );
  }

  if (view === 'a_types') {
    const saveTypes = async () => {
      if (!typePick.length) {
        setTypeMsg({ ok: false, text: 'Keep at least one permit type enabled.' });
        return;
      }
      const r = await apiR('/api/admin/permit-types', { types: typePick });
      if (!r.ok) {
        setTypeMsg({ ok: false, text: r.d?.error || 'Could not save the permit types.' });
        return;
      }
      onUpdateTypes(r.d.types);
      setTypeMsg({
        ok: true,
        text: 'Permit types saved. New permit menus will use this selection.',
      });
      await onPullRefresh();
    };

    return (
      <>
        <h2 style={{ marginTop: 0 }}>Permit type catalogue</h2>
        <div className="mu" style={{ marginBottom: 12 }}>
          Choose which built-in permit forms receivers can start. Disabled types are hidden from
          the new-permit menu; existing permits and their history remain available. New custom form
          builders will be added in a later phase.
        </div>
        <div className="c">
          <div className="g">
            {TYPE_META.map(([code, label, group]) => (
              <label
                key={code}
                className="k"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: 10,
                  border: '1px solid var(--ln)',
                  borderRadius: 10,
                  color: 'var(--tx)',
                }}
              >
                <input
                  type="checkbox"
                  checked={typePick.includes(code)}
                  onChange={(e) =>
                    setTypePick((prev) =>
                      e.target.checked ? [...prev, code] : prev.filter((x) => x !== code)
                    )
                  }
                  style={{ width: 'auto', marginTop: 4 }}
                />
                <span>
                  <b>{label}</b>
                  <div className="mu">
                    {group} · {code}
                  </div>
                </span>
              </label>
            ))}
          </div>
          <div className="mu" style={{ margin: '12px 0' }}>
            At least one permit type must remain enabled. Changes affect new permit creation only.
          </div>
          {typeMsg && (
            <div
              className={typeMsg.ok ? 'c' : 'er'}
              style={typeMsg.ok ? { borderLeft: '6px solid var(--ok)' } : undefined}
            >
              {typeMsg.text}
            </div>
          )}
          <button type="button" className="b" onClick={() => void saveTypes()}>
            Save permit types
          </button>
        </div>

        <div className="c">
          <b>Current selection</b>
          <div className="chips" style={{ marginTop: 8 }}>
            {typePick.length ? (
              typePick.map((k) => {
                const t = TYPE_META.find((x) => x[0] === k);
                return t ? (
                  <span key={k} className="chip" style={{ cursor: 'default' }}>
                    {t[1]}
                  </span>
                ) : null;
              })
            ) : (
              <span className="mu">None</span>
            )}
          </div>
        </div>
      </>
    );
  }

  if (view === 'a_per') {
    const companies = Array.from(
      new Set(permits.map((p) => (p.company || '').trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
    const allDepts = Array.from(
      new Set(sites.flatMap((s) => s.depts.map((d) => d.name)))
    );

    return (
      <>
        <div className="ch">
          <h2>Permit register</h2>
        </div>
        <div className="c">
          <div className="g fg">
            <div>
              <label>Search</label>
              <input
                placeholder="Number, name, company"
                value={pf.q}
                onChange={(e) => setPf({ ...pf, q: e.target.value })}
              />
            </div>
            <div>
              <label>Company</label>
              <select value={pf.co} onChange={(e) => setPf({ ...pf, co: e.target.value })}>
                <option value="">All companies</option>
                {companies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Site</label>
              <select value={pf.s} onChange={(e) => setPf({ ...pf, s: e.target.value })}>
                <option value="">All sites</option>
                {sites.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Department</label>
              <select value={pf.dp} onChange={(e) => setPf({ ...pf, dp: e.target.value })}>
                <option value="">All departments</option>
                {allDepts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Type</label>
              <select value={pf.k} onChange={(e) => setPf({ ...pf, k: e.target.value })}>
                <option value="">All types</option>
                {Object.keys(KN).map((k) => (
                  <option key={k} value={k}>
                    {KN[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Status</label>
              <select value={pf.st} onChange={(e) => setPf({ ...pf, st: e.target.value })}>
                <option value="">All statuses</option>
                {Object.keys(BKL).map((k) => (
                  <option key={k} value={k}>
                    {BKL[k as keyof typeof BKL]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>From date</label>
              <input
                type="date"
                value={pf.from}
                onChange={(e) => setPf({ ...pf, from: e.target.value })}
              />
            </div>
            <div>
              <label>To date</label>
              <input
                type="date"
                value={pf.to}
                onChange={(e) => setPf({ ...pf, to: e.target.value })}
              />
            </div>
          </div>
          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              className="b s"
              onClick={() => {
                setPf({ q: '', s: '', k: '', st: '', co: '', dp: '', from: '', to: '' });
                setSelectedIds([]);
              }}
            >
              Clear filters
            </button>
          </div>
        </div>

        <div className="actbar">
          <span>
            <b>{validSel.length}</b> selected of {permRows.length} shown
          </span>
          <span className="acts">
            <button
              type="button"
              className="b"
              disabled={!selOrAll.length}
              onClick={async () => {
                const res = await downloadExportExcel(selOrAll, filterDesc, pf.co);
                if (!res.ok) await onAlert(res.error || 'Could not create the Excel file.');
              }}
            >
              Download Excel ({selOrAll.length})
            </button>
            <button
              type="button"
              className="b s"
              disabled={!selOrAll.length}
              onClick={() => void handleBatchPrint(selOrAll)}
            >
              Print permits ({selOrAll.length})
            </button>
            <button
              type="button"
              className="b s"
              onClick={() => setSelectedIds(permRows.map((p) => p.id))}
            >
              Select all shown
            </button>
            <button type="button" className="b s" onClick={() => setSelectedIds([])}>
              Clear selection
            </button>
          </span>
        </div>

        <div className="mu" style={{ marginBottom: 6 }}>
          {permRows.length} permit{permRows.length === 1 ? '' : 's'}
        </div>

        <div className="c" style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th style={{ width: 34 }}>
                  <input
                    type="checkbox"
                    style={{ width: 'auto' }}
                    checked={permRows.length > 0 && permRows.every((p) => validSel.includes(p.id))}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? permRows.map((p) => p.id) : [])
                    }
                    aria-label="Select all"
                  />
                </th>
                <th>Permit</th>
                <th>Type</th>
                <th>Site · department · area</th>
                <th>Receiver · company</th>
                <th>Date</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {permRows.length ? (
                permRows.map((p) => {
                  const statusKey = bk(p);
                  return (
                    <tr key={p.id}>
                      <td>
                        <input
                          type="checkbox"
                          style={{ width: 'auto' }}
                          checked={validSel.includes(p.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? Array.from(new Set([...prev, p.id]))
                                : prev.filter((x) => x !== p.id)
                            )
                          }
                          aria-label="Select permit"
                        />
                      </td>
                      <td>
                        <b>{p.no}</b>
                      </td>
                      <td>{dkind(p.kind)}</td>
                      <td>
                        {siteName(sites, p.site)} · {p.dept} · {p.loc}
                      </td>
                      <td>
                        {p.name}
                        {p.company ? ` · ${p.company}` : ''}
                      </td>
                      <td>
                        {p.date}
                        {p.end && p.end !== p.date ? ` to ${p.end}` : ''}
                      </td>
                      <td>
                        <span
                          className={`t ${
                            statusKey === 'overdue' || statusKey === 'cancelled'
                              ? 'wr'
                              : statusKey === 'active'
                                ? 'ok'
                                : 'am'
                          }`}
                        >
                          {BKL[statusKey]}
                        </span>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="b s"
                          onClick={() => onOpenPermit(p.id)}
                        >
                          Open
                        </button>
                        {!p.cx && (p.ret || []).length === 0 && (
                          <>
                            {' '}
                            <button
                              type="button"
                              className="b s"
                              style={{ color: 'var(--wr)' }}
                              onClick={() =>
                                onRequestSign({
                                  title: 'Cancel permit',
                                  defaultName: me.n,
                                  mode: 'cancel',
                                  onConfirm: (s) => onCancelPermit(p, s),
                                })
                              }
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="mu">
                    No permits match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  if (view === 'a_log') {
    const who = (email: string) => users.find((u) => u.e === email)?.n || email;
    return (
      <>
        <h2 style={{ marginTop: 0 }}>Audit log</h2>
        <div className="mu" style={{ marginBottom: 8 }}>
          Server-recorded activity for permit creation, edits, approvals, returns, risk changes,
          suspensions, resumptions, completion, closure, cancellations and administrator
          configuration. The latest 300 entries.
        </div>
        <div className="c" style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>What</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLog.length ? (
                auditLog.map((x, i) => (
                  <tr key={i}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmt(x.ts)}</td>
                    <td>{who(x.actor)}</td>
                    <td>
                      <b>{x.action}</b>
                    </td>
                    <td>{x.detail}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="mu">
                    Nothing recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  // a_set (Settings)
  const changeMyPin = async () => {
    const r = await apiR('/api/pin', { old: pinOld, pin: pinNew });
    if (!r.ok) {
      setPinMsg({ ok: false, text: r.d?.error || 'Could not change the PIN.' });
      return;
    }
    setPinOld('');
    setPinNew('');
    setPinMsg({ ok: true, text: 'PIN changed.' });
  };

  const saveNoticeText = async (textVal: string) => {
    const r = await apiR('/api/admin/notice', { text: textVal });
    if (r.ok) {
      setNoticeDraft(textVal);
      onUpdateNotice(textVal);
      setNoticeMsg(textVal.trim() ? 'Notice shown.' : 'Cleared.');
    }
  };

  const toggleRams = async (enabled: boolean) => {
    const r = await apiR('/api/admin/rams', { enabled });
    if (!r.ok) {
      setRamsMsg(r.d?.error || 'Could not save the setting.');
      return;
    }
    const en = Boolean(r.d.enabled);
    onUpdateRams(en);
    setRamsMsg(
      en ? 'RAMS section enabled.' : 'RAMS section hidden. Existing records are preserved.'
    );
  };

  const toggleToolbox = async (enabled: boolean) => {
    const r = await apiR('/api/admin/toolbox', { enabled });
    if (!r.ok) {
      setTbxMsg(r.d?.error || 'Could not save the setting.');
      return;
    }
    const en = Boolean(r.d.enabled);
    onUpdateToolbox(en);
    setTbxMsg(
      en
        ? 'Toolbox Talk capture enabled.'
        : 'Toolbox Talk capture hidden. Existing attachments are preserved.'
    );
  };

  const saveBatchKinds = async () => {
    const r = await apiR('/api/admin/batch', { kinds: batchPick });
    if (r.ok) {
      onUpdateBatchKinds(r.d.kinds);
      setBkMsg('Saved.');
    } else {
      setBkMsg('Could not save.');
    }
  };

  const saveEscalation = async () => {
    const r = await apiR('/api/admin/escalation', escSettings);
    setEscMsg(
      r.ok
        ? { ok: true, text: 'Escalation policy saved.' }
        : { ok: false, text: r.d?.error || 'Could not save policy.' }
    );
  };

  const createNewKey = async () => {
    const ok = await onConfirm(
      'Create a new recovery key? Any old recovery key stops working.'
    );
    if (!ok) return;
    const r = await apiR('/api/admin/recovery', {});
    if (!r.ok) {
      await onAlert(r.d?.error || 'Could not create the key.');
      return;
    }
    onShowNewRecoveryKey(r.d.key);
  };

  const sendTestMail = async () => {
    setTestMailMsg({ ok: true, text: 'Sending…' });
    const r = await apiR('/api/admin/testmail', {});
    setTestMailMsg(
      r.ok
        ? { ok: true, text: r.d.note }
        : { ok: false, text: r.d?.error || 'Could not send test email.' }
    );
  };

  const handleClearAll = async () => {
    const typed = await onPrompt('This deletes every permit. Type DELETE to confirm.');
    if (typed !== 'DELETE') return;
    const r = await apiR('/api/admin/reset', {});
    if (r.ok) {
      onResetAllPermits();
      onNavigate('a_over');
    }
  };

  return (
    <>
      <h2 style={{ marginTop: 0 }}>Settings</h2>
      <div className="g">
        <div className="c">
          <h2 style={{ marginTop: 0 }}>Change my PIN</h2>
          <label>Current PIN</label>
          <input
            type="password"
            value={pinOld}
            onChange={(e) => setPinOld(e.target.value)}
          />
          <label style={{ marginTop: 8 }}>New PIN (at least 4 characters)</label>
          <input
            type="password"
            value={pinNew}
            onChange={(e) => setPinNew(e.target.value)}
          />
          <div style={{ margin: '8px 0' }}>
            {pinMsg && (
              <div
                className={pinMsg.ok ? 'c' : 'er'}
                style={pinMsg.ok ? { borderLeft: '6px solid var(--ok)' } : undefined}
              >
                {pinMsg.text}
              </div>
            )}
          </div>
          <button type="button" className="b" onClick={() => void changeMyPin()}>
            Change PIN
          </button>
        </div>

        <div className="c">
          <h2 style={{ marginTop: 0 }}>Notice for everyone</h2>
          <div className="mu">Shown at the top of every screen, for example a maintenance warning.</div>
          <textarea
            rows={3}
            style={{ marginTop: 8 }}
            value={noticeDraft}
            onChange={(e) => setNoticeDraft(e.target.value)}
          />
          <div style={{ margin: '8px 0' }}>
            {noticeMsg && <div className="mu">{noticeMsg}</div>}
          </div>
          <button type="button" className="b" onClick={() => void saveNoticeText(noticeDraft)}>
            Save notice
          </button>{' '}
          <button
            type="button"
            className="b s"
            onClick={() => void saveNoticeText('')}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="c">
        <h2 style={{ marginTop: 0 }}>Optional RAMS module</h2>
        <div className="mu">
          Show or hide the full Risk Assessment and Method Statement (client and contractor details,
          people on site, sequence of operations, tools, emergency, isolations, risk register and
          approvals) on permit forms and permit records. Turning it off hides the section but does
          not delete saved RAMS information or attachments.
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
          <input
            type="checkbox"
            style={{ width: 'auto' }}
            checked={ramsEnabled}
            onChange={(e) => void toggleRams(e.target.checked)}
          />
          <b>Enable RAMS module</b>
        </label>
        <div className="mu" style={{ marginTop: 6 }}>
          {ramsMsg}
        </div>
      </div>

      <div className="c">
        <h2 style={{ marginTop: 0 }}>Toolbox Talk capture</h2>
        <div className="mu">
          Let safety personnel scan or upload a signed Toolbox Talk on each permit. Turning it off
          hides the capture section on permit pages but keeps anything already attached.
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
          <input
            type="checkbox"
            style={{ width: 'auto' }}
            checked={toolboxEnabled}
            onChange={(e) => void toggleToolbox(e.target.checked)}
          />
          <b>Enable Toolbox Talk capture</b>
        </label>
        <div className="mu" style={{ marginTop: 6 }}>
          {tbxMsg}
        </div>
      </div>

      <div className="c">
        <h2 style={{ marginTop: 0 }}>Batch approval</h2>
        <div className="mu">
          Issuers and area owners can approve several permits together from the "To approve" queue.
          Choose which permit types may be approved this way. High-risk types are best left for
          individual review.
        </div>
        <div className="k" style={{ marginTop: 10 }}>
          {Object.keys(KN).map((k) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={batchPick.includes(k)}
                onChange={(e) =>
                  setBatchPick((prev) =>
                    e.target.checked ? [...prev, k] : prev.filter((x) => x !== k)
                  )
                }
              />{' '}
              {KN[k]}
            </label>
          ))}
        </div>
        <button
          type="button"
          className="b"
          style={{ marginTop: 10 }}
          onClick={() => void saveBatchKinds()}
        >
          Save
        </button>{' '}
        <span className="mu">{bkMsg}</span>
      </div>

      <div className="c">
        <h2 style={{ marginTop: 0 }}>Sign-in QR code</h2>
        <div className="mu">
          One general QR code. Scanning it with a phone camera opens the sign-in page at{' '}
          <b>{base}</b>. It holds only the web address, never a login.
        </div>
        <div style={{ textAlign: 'center', margin: '14px 0' }}>
          <div
            style={{
              width: 190,
              margin: '0 auto',
              background: '#fff',
              padding: 8,
              borderRadius: 12,
              border: '1px solid var(--ln)',
            }}
            dangerouslySetInnerHTML={{ __html: qrBigSvg(base) }}
          />
        </div>
        <div className="g">
          <div>
            <label>Print layout</label>
            <select
              value={qrLay}
              onChange={(e) => setQrLay(e.target.value as 'p' | 's')}
            >
              <option value="p">Poster, one A4 page</option>
              <option value="s">Stickers, six per A4 page</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          <button
            type="button"
            className="b"
            onClick={() => printQrPosterOrStickers(base, qrLay === 's')}
          >
            Preview and print
          </button>
          <button type="button" className="b s" onClick={() => downloadQrPng(base)}>
            Download QR image (PNG)
          </button>
        </div>
        <div className="mu" style={{ marginTop: 6 }}>
          In the print window choose Save as PDF if you want a file to send to a print shop.
        </div>
      </div>

      <div className="c">
        <h2 style={{ marginTop: 0 }}>System</h2>
        <div className="r2">
          Version <b>{BUILD}</b>
        </div>
        <div className="r2">
          Phones open it at <b>{base}</b>
        </div>
        <div className="r2">
          Sites <b>{sites.length}</b> · Departments{' '}
          <b>{sites.reduce((a, s) => a + s.depts.length, 0)}</b> · Accounts{' '}
          <b>{users.length}</b> · Permits <b>{permits.length}</b>
        </div>
        <div className="r2">
          Email: written to the <b>outbox</b> folder, or sent by your mail server when it is
          configured (see the README).
        </div>
      </div>

      <div className="c">
        <h2 style={{ marginTop: 0 }}>Approval &amp; closure escalation policy</h2>
        <div className="mu">
          Configure when the system sends reminders. Values are whole minutes/hours and apply to
          future escalation checks.
        </div>
        <div className="g" style={{ marginTop: 10 }}>
          <div>
            <label>First approval reminder (minutes)</label>
            <input
              type="number"
              min={5}
              max={10080}
              value={escSettings.approval_reminder_minutes}
              onChange={(e) =>
                setEscSettings({
                  ...escSettings,
                  approval_reminder_minutes: Number(e.target.value),
                })
              }
            />
          </div>
          <div>
            <label>Approval escalation (minutes)</label>
            <input
              type="number"
              min={5}
              max={10080}
              value={escSettings.approval_escalation_minutes}
              onChange={(e) =>
                setEscSettings({
                  ...escSettings,
                  approval_escalation_minutes: Number(e.target.value),
                })
              }
            />
          </div>
          <div>
            <label>Urgent approval escalation (minutes)</label>
            <input
              type="number"
              min={5}
              max={10080}
              value={escSettings.approval_urgent_minutes}
              onChange={(e) =>
                setEscSettings({
                  ...escSettings,
                  approval_urgent_minutes: Number(e.target.value),
                })
              }
            />
          </div>
          <div>
            <label>First closure escalation (hours)</label>
            <input
              type="number"
              min={1}
              max={168}
              value={escSettings.closure_escalation_hours}
              onChange={(e) =>
                setEscSettings({
                  ...escSettings,
                  closure_escalation_hours: Number(e.target.value),
                })
              }
            />
          </div>
          <div>
            <label>Urgent closure escalation (hours)</label>
            <input
              type="number"
              min={1}
              max={168}
              value={escSettings.closure_urgent_hours}
              onChange={(e) =>
                setEscSettings({
                  ...escSettings,
                  closure_urgent_hours: Number(e.target.value),
                })
              }
            />
          </div>
        </div>
        <div style={{ margin: '8px 0' }}>
          {escMsg && (
            <div
              className={escMsg.ok ? 'c' : 'er'}
              style={escMsg.ok ? { borderLeft: '6px solid var(--ok)' } : undefined}
            >
              {escMsg.text}
            </div>
          )}
        </div>
        <button type="button" className="b" onClick={() => void saveEscalation()}>
          Save escalation policy
        </button>
      </div>

      <div className="g">
        <div className="c">
          <h2 style={{ marginTop: 0 }}>Recovery key</h2>
          <div className="mu">
            {me.recovery ? 'A recovery key is set.' : 'No recovery key yet.'} It lets you reset
            the administrator PIN from the sign-in page if you forget it. Creating a new key cancels
            the old one.
          </div>
          <button
            type="button"
            className="b s"
            style={{ marginTop: 8 }}
            onClick={() => void createNewKey()}
          >
            {me.recovery ? 'Create a new recovery key' : 'Create a recovery key'}
          </button>
        </div>

        <div className="c">
          <h2 style={{ marginTop: 0 }}>Email</h2>
          <div className="mu">
            Forgotten-PIN codes and notifications are sent by email. Send yourself a test to check
            it works.
          </div>
          <div style={{ margin: '8px 0' }}>
            {testMailMsg && (
              <div
                className={testMailMsg.ok ? 'c' : 'er'}
                style={testMailMsg.ok ? { borderLeft: '6px solid var(--ok)' } : undefined}
              >
                {testMailMsg.text}
              </div>
            )}
          </div>
          <button type="button" className="b s" onClick={() => void sendTestMail()}>
            Send me a test email
          </button>
        </div>
      </div>

      <div className="c" style={{ borderLeft: '6px solid var(--wr)' }}>
        <h2 style={{ marginTop: 0 }}>Start fresh</h2>
        <div className="mu">
          Deletes every permit, notification and reminder, and restarts the serial numbers.
          Accounts, sites and departments stay. Use it after a trial or a demonstration.
        </div>
        <button
          type="button"
          className="b s"
          style={{ color: 'var(--wr)', marginTop: 8 }}
          onClick={() => void handleClearAll()}
        >
          Delete all permits
        </button>
      </div>
    </>
  );
}
