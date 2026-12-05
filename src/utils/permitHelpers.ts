import { BKL, KN, PAIRS, R, qrBigSvg } from '../data/permitConfig';
import type { ActivityItem, Note, Permit, Site, User } from '../types';

const SESSION_KEY = 'ptw_session';

export function getSessionId(): string {
  try {
    return sessionStorage.getItem(SESSION_KEY) || '';
  } catch {
    return '';
  }
}

export function setSessionId(sid: string) {
  try {
    if (sid) sessionStorage.setItem(SESSION_KEY, sid);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage errors
  }
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const sid = getSessionId();
  return {
    ...(extra || {}),
    ...(sid ? { 'X-PTW-Session': sid } : {}),
  };
}

export async function apiR<T = any>(
  url: string,
  body?: unknown
): Promise<{ ok: boolean; status: number; d: T }> {
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body ?? {}),
      credentials: 'same-origin',
    });
    const d = (await r.json().catch(() => ({}))) as T;
    if (r.status === 401) setSessionId('');
    return { ok: r.ok, status: r.status, d };
  } catch {
    return { ok: false, status: 0, d: {} as T };
  }
}

export async function api<T = any>(url: string, body?: unknown, keepalive = false): Promise<T | null> {
  try {
    const r = await fetch(url, {
      method: body !== undefined ? 'POST' : 'GET',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
      keepalive,
    });
    if (r.status === 401) setSessionId('');
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

export function photoUrl(id: number, verifyTok?: string): string {
  const params = new URLSearchParams({ id: String(id) });
  const sid = getSessionId();
  if (sid) params.set('sid', sid);
  if (verifyTok) params.set('tok', verifyTok);
  return `/api/photo?${params.toString()}`;
}

export const today = (): string => new Date().toLocaleDateString('en-CA');

export const exp = (p: Permit): boolean =>
  Date.now() > new Date(`${p.end || p.date}T19:00:00`).getTime();

export const apx = (p: Permit): boolean =>
  Date.now() > new Date(`${p.date}T19:00:00`).getTime();

export const win = (): boolean => {
  const t = new Date().toTimeString().slice(0, 5);
  return t >= '07:00' && t <= '19:00';
};

export const fmt = (t: string): string => {
  try {
    return new Date(t).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return t || '';
  }
};

export const dTime = (t: string | number): string => {
  try {
    return new Date(t).toLocaleString([], {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(t);
  }
};

export const dkind = (k?: string): string => KN[k || 'HW'] || k || 'HW';

export function siteName(sites: Site[], code: string): string {
  const s = sites.find((x) => x.code === code);
  return s ? s.name : code || '';
}

export function deptsOfSite(sites: Site[], code: string): string[] {
  const s = sites.find((x) => x.code === code);
  return s ? s.depts.map((d) => d.name) : [];
}

export function areasOfDept(sites: Site[], siteCode: string, deptName: string): string[] {
  const s = sites.find((x) => x.code === siteCode);
  const d = s?.depts.find((x) => x.name === deptName);
  return d ? d.areas : [];
}

export function userName(users: User[], email: string): string {
  return users.find((u) => u.e === email)?.n || email;
}

export function nxt(p: Permit): string | null {
  if (p.cx || (p.ret || []).length >= 3) return null;
  return R[(p.sig || []).length < 3 ? (p.sig || []).length : (p.ret || []).length];
}

export function tos(p: Permit, r: string, users: User[] = []): string[] {
  if (r === 'Receiver') return [p.by];
  if (r === 'Issuer' && p.issuers) return p.issuers;
  if (r === 'Area Owner' && p.owners) return p.owners;
  return users
    .filter((u) => u.r === r && u.site === p.site && (u.d || []).includes(p.dept))
    .map((u) => u.e);
}

export function names(p: Permit, r: string, users: User[] = []): string {
  return tos(p, r, users)
    .map((e) => userName(users, e))
    .join(' / ');
}

export function st(p: Permit): [string, 'ok' | 'wr' | 'am'] {
  if (p.cx) return ['Cancelled', 'wr'];
  if (p.suspension && p.suspension.active) return ['Suspended · work must stop', 'wr'];
  if (p.workCompletion && !p.closureVerification)
    return ['Completion declared · closure review pending', 'am'];
  if (p.closureVerification) return ['Closed · closure verified', 'ok'];
  if (p.workflowState === 'correction') return ['Returned for correction', 'wr'];
  if (p.workflowState === 'clarification') return ['Clarification requested', 'am'];
  if ((p.ret || []).length >= 3) return ['Closed', 'ok'];
  if ((p.sig || []).length < 3) {
    return apx(p)
      ? ['Expired', 'wr']
      : [(p.sig || []).length === 1 ? 'Awaiting issuer' : 'Awaiting area owner', 'am'];
  }
  if ((p.ret || []).length) return ['Return in progress', 'am'];
  if (exp(p)) return ['Expired · return due', 'wr'];
  const t = today();
  if (t < p.date) return ['Valid from ' + p.date, 'am'];
  if (p.kind === 'GW' && t > p.date) {
    const d = (p.days || []).find((x) => x.date === t);
    if (!d) return ['Daily update needed', 'am'];
    if (d.sg.length < 3)
      return ['Daily update awaiting ' + (d.sg.length === 1 ? 'issuer' : 'area owner'), 'am'];
  }
  return ['Active · work allowed', 'ok'];
}

export function bk(p: Permit): keyof typeof BKL {
  if (p.cx) return 'cancelled';
  if ((p.ret || []).length >= 3) return 'closed';
  if ((p.sig || []).length < 3) return apx(p) ? 'lapsed' : 'pending';
  if (exp(p)) return 'overdue';
  if (/Daily update/.test(st(p)[0])) return 'daily';
  if (today() < p.date) return 'scheduled';
  return 'active';
}

export function pendA(p: Permit, r: string): boolean {
  const ix = r === 'Issuer' ? 1 : 2;
  return (p.sig || []).length < 3
    ? (p.sig || []).length <= ix
    : ((p.ret || []).length > 0 && (p.ret || []).length <= ix) ||
        (p.days || []).some((d) => d.sg.length < 3 && d.sg.length <= ix);
}

export function grp(p: Permit, role: string): 'pending' | 'active' | 'closed' {
  if (p.cx || (p.ret || []).length >= 3) return 'closed';
  if ((p.sig || []).length < 3 && apx(p)) return 'closed';
  if (
    p.workflowState === 'correction' ||
    p.workflowState === 'clarification' ||
    p.workflowState === 'resubmitted'
  )
    return 'pending';
  if (role === 'Receiver') return (p.sig || []).length < 3 ? 'pending' : 'active';
  return pendA(p, role) ? 'pending' : 'active';
}

export function awaitsMe(p: Permit, me: User | null): boolean {
  if (!me) return false;
  return (
    (p.sig || []).length < 3 &&
    !p.cx &&
    nxt(p) === me.r &&
    tos(p, me.r).includes(me.e) &&
    !apx(p) &&
    !['correction', 'clarification'].includes(p.workflowState || '')
  );
}

export function isOpenP(p: Permit): boolean {
  return (
    !p.cx &&
    !p.closureVerification &&
    (p.ret || []).length < 3 &&
    !((p.sig || []).length < 3 && apx(p))
  );
}

export function isOverdueP(p: Permit): boolean {
  return isOpenP(p) && (p.sig || []).length >= 3 && exp(p);
}

export function lotoOpen(p: Permit): boolean {
  return !p.cx && (p.ret || []).length < 3 && !p.closureVerification;
}

export function isoNeeded(p: Permit): boolean {
  if ((p.loto || []).length || p.iso === true) return true;
  const v = p.v || {};
  const hasVal = (x: unknown) =>
    Array.isArray(x)
      ? x.length > 0
      : x && typeof x === 'object'
        ? Object.keys(x).length > 0
        : Boolean(x);
  return hasVal(v.he) || hasVal(v.iso);
}

export function lotoGate(p: Permit, ph: 'a' | 'r'): string {
  const L = p.loto || [];
  if (!L.length) return '';
  if (ph === 'a') {
    const m = L.filter((l) => !l.applied || !l.verified).length;
    if (m)
      return (
        m +
        ' isolation line(s) must be applied and verified before this permit can be approved. Use the Isolation section on the permit.'
      );
  } else {
    const m = L.filter((l) => !l.removed).length;
    if (m)
      return (
        m +
        ' lock(s) must be removed before this permit can be returned. Use the Isolation section on the permit.'
      );
  }
  return '';
}

export function batchState(p: Permit, batchKinds: string[]): { ok: boolean; why?: string } {
  if (!batchKinds.includes(p.kind || 'HW')) {
    return {
      ok: false,
      why: 'Review individually: this permit type is not allowed in batch approval.',
    };
  }
  const g = lotoGate(p, 'a');
  if (g) return { ok: false, why: g.split('.')[0] + '.' };
  return { ok: true };
}

export function noteMeta(sub: string): {
  priority: 'critical' | 'high' | 'normal';
  category: 'lifecycle' | 'approval' | 'expiry' | 'general';
} {
  const s = sub.toLowerCase();
  const priority =
    /work suspended|very high|safety incident|unsafe|overdue|not returned|urgent escalation/.test(s)
      ? 'critical'
      : /returned for correction|awaiting closure|closure verification|needs your confirmation|waiting|escalation/.test(
            s
          )
        ? 'high'
        : 'normal';
  const category = /suspend|resum|complete|closure|closed/.test(s)
    ? 'lifecycle'
    : /confirm|approve|correction|clarification/.test(s)
      ? 'approval'
      : /expire|valid window|not returned|overdue/.test(s)
        ? 'expiry'
        : 'general';
  return { priority, category };
}

export function makeNote(to: string, sub: string, pid: number): Note {
  return {
    id: Date.now() + Math.random(),
    to,
    sub,
    pid,
    ts: new Date().toISOString(),
    rd: false,
    ...noteMeta(sub),
  };
}

// Clash helpers
export function clsOf(p: Omit<Partial<Permit>, 'op'> & { op?: { i: number; no?: string }[] }): string[] {
  const k = p.kind || 'HW';
  if (k === 'GW') {
    const j = p.jr || [];
    return [
      ...(j.includes(0) ? ['hot'] : []),
      ...(j.includes(3) ? ['wah'] : []),
      ...((p.op || []).some((o) => o.i === 2) ? ['exc'] : []),
    ];
  }
  return (
    ({ HW: ['hot'], HO: ['hot'], CS: ['cs'], EX: ['exc'], WH: ['wah'], WO: ['wah'] } as Record<
      string,
      string[]
    >)[k] || []
  );
}

export function gone(a: Pick<ActivityItem, 'date' | 'end'>): boolean {
  const endD = a.end || a.date;
  const td = today();
  return endD < td || (endD === td && new Date().toTimeString().slice(0, 5) >= '19:00');
}

export function ovl(
  a: Pick<ActivityItem, 'site' | 'dept' | 'loc' | 'date' | 'end' | 'start' | 'finish'>,
  b: Pick<ActivityItem, 'site' | 'dept' | 'loc' | 'date' | 'end' | 'start' | 'finish'>
): boolean {
  return (
    a.site === b.site &&
    a.dept === b.dept &&
    a.loc === b.loc &&
    a.date <= (b.end || b.date) &&
    b.date <= (a.end || a.date) &&
    a.start < b.finish &&
    b.start < a.finish
  );
}

export function hit(x: string[], y: string[]) {
  return PAIRS.filter(
    (p) => (x.includes(p[0]) && y.includes(p[1])) || (x.includes(p[1]) && y.includes(p[0]))
  );
}

export function clashes(
  q: {
    id: number;
    kind?: string;
    site: string;
    dept: string;
    loc: string;
    date: string;
    end?: string;
    start: string;
    finish: string;
    cl?: string[];
    jr?: number[];
    op?: { i: number }[];
  },
  act: ActivityItem[]
): { a: ActivityItem; level: 'danger' | 'warn'; why: string }[] {
  const qc = q.cl || clsOf(q);
  return act
    .filter((a) => a.id !== q.id && !gone(a) && ovl(a, { ...q, end: q.end || q.date }))
    .flatMap((a) => hit(qc, a.cl).map((p) => ({ a, level: p[2], why: p[3] })));
}

export function rmGet(k: string): string {
  try {
    return localStorage.getItem(k) || '';
  } catch {
    return '';
  }
}

export function rmSet(k: string, v: string) {
  try {
    if (v) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  } catch {
    // ignore
  }
}

export function dKey(email: string, kind: string): string {
  return `ptwdraft:${email || ''}:${kind}`;
}

export const teamList = (p: Permit): string[] =>
  Array.isArray(p.team) ? p.team : String(p.team || '').split('\n').filter(Boolean);

export const escHtml = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

export function printHtmlDocument(title: string, html: string) {
  const oldFrame = document.getElementById('ptw-print-frame');
  if (oldFrame) oldFrame.remove();
  const iframe = document.createElement('iframe');
  iframe.id = 'ptw-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) return;
  const prevTitle = document.title;
  document.title = title;
  doc.open();
  doc.write(html);
  doc.close();
  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      document.title = prevTitle;
      setTimeout(() => iframe.remove(), 3000);
    }
  }, 500);
}

export function printSinglePermit(permitNo?: string) {
  const prevTitle = document.title;
  const opened: [HTMLDetailsElement, boolean][] = [];
  document.querySelectorAll<HTMLDetailsElement>('.permit-print details').forEach((d) => {
    opened.push([d, d.open]);
    d.open = true;
  });
  const stamp = document.getElementById('pstamp');
  if (stamp) {
    stamp.textContent =
      'Printed ' + new Date().toLocaleString() + ' · scan the QR code to confirm this permit is current';
  }
  if (permitNo) document.title = 'Permit ' + permitNo;
  const cleanup = () => {
    opened.forEach(([d, wasOpen]) => {
      d.open = wasOpen;
    });
    document.title = prevTitle;
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
}

export function downloadQrPng(base: string) {
  const svg = qrBigSvg(base, 10, 40).replace(
    'style="width:100%;height:auto;display:block"',
    'width="900" height="900"'
  );
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = c.height = 900;
    const x = c.getContext('2d');
    if (!x) return;
    x.fillStyle = '#fff';
    x.fillRect(0, 0, 900, 900);
    x.drawImage(img, 0, 0, 900, 900);
    c.toBlob((bl) => {
      if (!bl) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(bl);
      a.download = 'permit-to-work-signin-qr.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function printQrPosterOrStickers(base: string, sticker: boolean) {
  const svg = qrBigSvg(base);
  const logo = location.origin + '/static/logo.png';
  const url = escHtml(base.replace(/^https?:\/\//, '').replace(/\/$/, ''));
  const poster = `<div class="pg"><div class="band"><img src="${logo}" class="lg"><span>PERMIT TO WORK</span></div><div class="t1">Scan to sign in</div><div class="q">${svg}</div><div class="t2">Receivers, issuers and area owners: point your phone camera at the code, open the link and sign in to raise or approve permits.</div><div class="u">${url}</div></div>`;
  const stHtml = `<div class="st"><img src="${logo}" class="lg"><div class="q">${svg}</div><div class="t">Scan to sign in</div><div class="u">${url}</div></div>`;
  const body = sticker ? `<div class="sp">${stHtml.repeat(6)}</div>` : poster;
  const css = `@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Segoe UI,Arial,sans-serif;color:#10231b;-webkit-print-color-adjust:exact;print-color-adjust:exact}.q svg{width:100%;height:auto;display:block}.lg{height:44px;background:#fff;border-radius:8px;padding:3px 6px}.pg{width:210mm;height:297mm;page-break-after:always;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 16mm 14mm}.band{align-self:stretch;margin:0 -16mm 12mm;background:linear-gradient(90deg,#06382a,#0b6247);color:#fff;display:flex;align-items:center;gap:16px;padding:12mm 16mm;font-weight:800;font-size:26px;letter-spacing:.06em}.band .lg{height:64px}.t1{font-size:48px;font-weight:800;margin-top:10mm}.pg .q{width:128mm;margin:12mm 0 8mm;padding:6mm;border:3px solid #0b6247;border-radius:8mm}.t2{font-size:20px;margin-top:8mm;max-width:150mm;color:#34493f}.pg .u{margin-top:auto;font-size:18px;color:#34493f}.sp{width:210mm;height:297mm;page-break-after:always;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr)}.st{border:1px dashed #9ab;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:6mm}.st .lg{height:36px;margin-bottom:3mm}.st .q{width:54mm}.st .t{font-weight:800;font-size:19px;margin-top:3mm}.st .u{font-size:10px;color:#34493f;margin-top:2mm}`;
  printHtmlDocument(
    'Permit to Work sign-in QR',
    `<!doctype html><html><head><meta charset="utf-8"><title>Permit to Work sign-in QR</title><style>${css}</style></head><body>${body}</body></html>`
  );
}

export async function downloadExportExcel(
  permits: Permit[],
  filters: string[],
  companyFilter: string
): Promise<{ ok: boolean; error?: string }> {
  if (!permits.length) return { ok: false, error: 'No permits to export.' };
  try {
    const r = await fetch('/api/admin/export', {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'same-origin',
      body: JSON.stringify({
        items: permits.map((p) => ({ id: p.id, status: BKL[bk(p)] })),
        filters,
      }),
    });
    if (!r.ok) return { ok: false, error: 'Could not create the Excel file.' };
    const bl = await r.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(bl);
    a.download =
      'permits-' +
      (companyFilter || 'all-companies').toLowerCase().replace(/[^a-z0-9]+/g, '-') +
      '-' +
      today() +
      '.xlsx';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not create the Excel file.' };
  }
}

export async function uploadPhotoFile(
  file: File,
  pid: number,
  stage: 'before' | 'after' | 'other'
): Promise<{ ok: boolean; error?: string }> {
  try {
    const bm = await createImageBitmap(file);
    const k = Math.min(1, 1280 / Math.max(bm.width, bm.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bm.width * k);
    c.height = Math.round(bm.height * k);
    const ctx = c.getContext('2d');
    if (!ctx) return { ok: false, error: 'Could not read that photo. Try another one.' };
    ctx.drawImage(bm, 0, 0, c.width, c.height);
    let q = 0.72;
    let data = c.toDataURL('image/jpeg', q);
    while (data.length > 1300000 && q > 0.35) {
      q -= 0.1;
      data = c.toDataURL('image/jpeg', q);
    }
    const r = await apiR('/api/photo', { pid, stage, data });
    if (!r.ok) return { ok: false, error: r.d?.error || 'Could not save the photo.' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not read that photo. Try another one.' };
  }
}
