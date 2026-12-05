import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import ExcelJS from 'exceljs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BUILD = '2026-11-14 digital-signoff-handover v49 - isolation on demand, no percentage, no top bars';
const ROLES = ['Receiver', 'Issuer', 'Area Owner'] as const;
const PERMIT_TYPES: Record<string, string> = {
  GW: 'General work',
  EX: 'Excavation',
  HW: 'Hot works',
  WH: 'Work at height',
  HO: 'Hot work',
  WO: 'Work at height',
  CS: 'Confined space entry',
};
const KIND_NAMES: Record<string, string> = {
  GW: 'General Work',
  EX: 'Excavation',
  HW: 'Hot Works',
  WH: 'Work at Height',
  HO: 'Hot Work (Operations)',
  WO: 'Work at Height (Operations)',
  CS: 'Confined Space Entry',
};
const KEY_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SECRET_KEY = process.env.SESSION_SECRET || 'ptw-local-dev-secret-key-change-in-production';
const DATA_FILE = path.join(__dirname, '.ptw-data.json');
const OUTBOX_DIR = path.join(__dirname, 'outbox');

interface AreaRow {
  name: string;
}
interface DeptRow {
  name: string;
  areas: AreaRow[];
}
interface SiteRow {
  code: string;
  name: string;
  depts: DeptRow[];
}
interface PersonRow {
  email: string;
  name: string;
  role: string;
  site: string;
  dept: string;
  company: string;
  pin: string;
  phone: string;
  login: boolean;
  active: boolean;
  online: boolean;
  last_seen: string | null;
  last_login: string | null;
  recovery: string;
}
interface PermitRow {
  id: number;
  by: string;
  site: string;
  dept: string;
  data: Record<string, any>;
  updated: string;
}
interface NoteRow {
  nid: string;
  to: string;
  data: Record<string, any>;
}
interface AuditRow {
  id: number;
  ts: string;
  actor: string;
  action: string;
  detail: string;
}
interface ResetCodeRow {
  email: string;
  code: string;
  expires: string;
  sent: string;
  tries: number;
}
interface DraftRow {
  email: string;
  kind: string;
  data: Record<string, any>;
  updated: string;
}
interface PhotoRow {
  id: number;
  pid: number;
  stage: string;
  by: string;
  data: string;
  created: string;
}

interface Store {
  sites: SiteRow[];
  people: PersonRow[];
  permits: PermitRow[];
  notes: NoteRow[];
  alerts: string[];
  counters: Record<string, number>;
  auditLogs: AuditRow[];
  resetCodes: ResetCodeRow[];
  settings: Record<string, string>;
  drafts: DraftRow[];
  photos: PhotoRow[];
  nextAuditId: number;
  nextPhotoId: number;
}

function defaultSites(): SiteRow[] {
  return [
    {
      code: 'UBL',
      name: 'Uganda Breweries Limited',
      depts: [
        {
          name: 'Utilities',
          areas: [
            { name: 'Water recovery plant' },
            { name: 'Boiler house' },
            { name: 'Effluent treatment plant' },
            { name: 'Compressor house' },
          ],
        },
        {
          name: 'Instrumentation',
          areas: [{ name: 'Instrumentation workshop' }, { name: 'Control room' }],
        },
        {
          name: 'Brewing',
          areas: [{ name: 'Brewhouse' }, { name: 'Fermentation cellar' }, { name: 'Filtration' }],
        },
        {
          name: 'Packaging',
          areas: [
            { name: 'Bottle filler' },
            { name: 'Pasteuriser' },
            { name: 'Keg line' },
            { name: 'Palletiser' },
          ],
        },
      ],
    },
    {
      code: 'IDU',
      name: 'International Distillers Uganda',
      depts: [],
    },
  ];
}

function loadStore(): Store {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      return {
        sites: Array.isArray(parsed.sites) && parsed.sites.length ? parsed.sites : defaultSites(),
        people: Array.isArray(parsed.people) ? parsed.people : [],
        permits: Array.isArray(parsed.permits) ? parsed.permits : [],
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
        counters: parsed.counters && typeof parsed.counters === 'object' ? parsed.counters : {},
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        resetCodes: Array.isArray(parsed.resetCodes) ? parsed.resetCodes : [],
        settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {},
        drafts: Array.isArray(parsed.drafts) ? parsed.drafts : [],
        photos: Array.isArray(parsed.photos) ? parsed.photos : [],
        nextAuditId: typeof parsed.nextAuditId === 'number' ? parsed.nextAuditId : 1,
        nextPhotoId: typeof parsed.nextPhotoId === 'number' ? parsed.nextPhotoId : 1,
      };
    } catch {
      // fall through to fresh store
    }
  }
  return {
    sites: defaultSites(),
    people: [],
    permits: [],
    notes: [],
    alerts: [],
    counters: {},
    auditLogs: [],
    resetCodes: [],
    settings: {},
    drafts: [],
    photos: [],
    nextAuditId: 1,
    nextPhotoId: 1,
  };
}

const store: Store = loadStore();

function persistStore() {
  try {
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store), 'utf-8');
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    console.warn('Could not persist PTW store:', err);
  }
}

const sessions = new Map<string, { email: string; expiresAt: number | null }>();
const failMap = new Map<string, number[]>();
let lastAlertCheck = 0;

function nowIso(): string {
  return new Date().toISOString();
}

function kampalaNow(date = new Date()): { dateStr: string; hm: string; ms: number } {
  // Africa/Kampala is UTC+3 year-round (no DST)
  const k = new Date(date.getTime() + 3 * 3600 * 1000);
  const dateStr = k.toISOString().slice(0, 10);
  const hm = k.toISOString().slice(11, 16);
  return { dateStr, hm, ms: date.getTime() };
}

function kampalaLocalNaive(ts: string): Date | null {
  try {
    const d = new Date(ts);
    if (isNaN(d.getTime())) return null;
    return new Date(d.getTime() + 3 * 3600 * 1000);
  } catch {
    return null;
  }
}

function newRecoveryKey(): string {
  const groups: string[] = [];
  for (let g = 0; g < 4; g++) {
    let s = '';
    for (let i = 0; i < 4; i++) {
      s += KEY_CHARS[crypto.randomInt(KEY_CHARS.length)];
    }
    groups.push(s);
  }
  return groups.join('-');
}

function codeHash(email: string, code: string): string {
  return crypto.createHmac('sha256', SECRET_KEY).update(`${email}:${code}`).digest('hex');
}

function tok(pid: number): string {
  return crypto.createHmac('sha256', SECRET_KEY).update(String(pid)).digest('hex').slice(0, 16);
}

function hashSecret(plain: string): string {
  return bcrypt.hashSync(plain, 10);
}

function checkSecret(plain: string, hashed: string): boolean {
  if (!hashed) return false;
  return bcrypt.compareSync(plain, hashed);
}

function tooMany(key: string): boolean {
  const now = Date.now() / 1000;
  const arr = (failMap.get(key) || []).filter((t) => now - t < 900);
  failMap.set(key, arr);
  return arr.length >= 5;
}

function recordFail(key: string) {
  const arr = failMap.get(key) || [];
  arr.push(Date.now() / 1000);
  failMap.set(key, arr);
}

function emailMode(): 'file' | 'smtp' {
  return process.env.BREVO_API_KEY ? 'smtp' : 'file';
}

function deptsOf(p: PersonRow): string[] {
  return (p.dept || '').split(',').map((x) => x.trim()).filter(Boolean);
}

function available(p: PersonRow): boolean {
  if (!p.online || !p.last_seen) return false;
  return Date.now() - Date.parse(p.last_seen) < 180_000;
}

function touch(p: PersonRow, on = true) {
  const now = Date.now();
  if (on && p.online && p.last_seen && now - Date.parse(p.last_seen) < 10_000) {
    return;
  }
  p.online = on;
  p.last_seen = new Date(now).toISOString();
  persistStore();
}

function pub(p: PersonRow) {
  return {
    e: p.email,
    n: p.name,
    r: p.role,
    d: deptsOf(p),
    site: p.site,
    co: p.company || null,
    phone: p.phone,
    login: p.login,
    active: p.active,
    available: available(p),
    last_login: p.last_login,
    recovery: Boolean(p.recovery),
  };
}

function audit(actor: PersonRow | string | null, action: string, detail = '') {
  const actorEmail = typeof actor === 'string' ? actor : actor?.email || '';
  store.auditLogs.push({
    id: store.nextAuditId++,
    ts: nowIso(),
    actor: actorEmail,
    action,
    detail,
  });
  if (store.auditLogs.length > 1000) {
    store.auditLogs = store.auditLogs.slice(-1000);
  }
  persistStore();
}

function structure() {
  return store.sites.map((s) => ({
    code: s.code,
    name: s.name,
    depts: s.depts.map((d) => ({
      name: d.name,
      areas: d.areas.map((a) => a.name),
    })),
  }));
}

function notice(): string {
  return store.settings.notice || '';
}

function ramsEnabled(): boolean {
  const val = store.settings.rams_enabled || '';
  return ['1', 'true', 'on', 'yes'].includes(val.toLowerCase());
}

function toolboxEnabled(): boolean {
  const val = store.settings.toolbox_enabled || '';
  return ['1', 'true', 'on', 'yes'].includes(val.toLowerCase());
}

function batchKinds(): string[] {
  try {
    const raw = store.settings.batch_kinds;
    const ks = raw ? JSON.parse(raw) : ['GW'];
    return Array.isArray(ks) ? ks.filter((k) => k in KIND_NAMES) : ['GW'];
  } catch {
    return ['GW'];
  }
}

function enabledPermitTypes(): string[] {
  const raw = store.settings.enabled_permit_types;
  if (!raw) return Object.keys(PERMIT_TYPES);
  try {
    const chosen = JSON.parse(raw);
    if (!Array.isArray(chosen)) return Object.keys(PERMIT_TYPES);
    return Object.keys(PERMIT_TYPES).filter((code) => chosen.includes(code));
  } catch {
    return Object.keys(PERMIT_TYPES);
  }
}

function escalationSettings() {
  const defaults: Record<string, number> = {
    approval_reminder_minutes: 30,
    approval_escalation_minutes: 120,
    approval_urgent_minutes: 240,
    closure_escalation_hours: 4,
    closure_urgent_hours: 24,
  };
  const rawStr = store.settings.escalation_settings;
  if (rawStr) {
    try {
      const raw = JSON.parse(rawStr);
      for (const key of Object.keys(defaults)) {
        const val = parseInt(String(raw[key] ?? defaults[key]), 10);
        if (!Number.isNaN(val)) {
          defaults[key] = key.includes('minutes')
            ? Math.max(5, Math.min(168 * 60, val))
            : Math.max(1, Math.min(168, val));
        }
      }
    } catch {
      // ignore
    }
  }
  return defaults;
}

function photoMeta(ids: number[]) {
  const set = new Set(ids);
  const out: Record<number, { id: number; stage: string; e: string; ts: string }[]> = {};
  for (const r of store.photos) {
    if (set.has(r.pid)) {
      if (!out[r.pid]) out[r.pid] = [];
      out[r.pid].push({ id: r.id, stage: r.stage, e: r.by, ts: r.created });
    }
  }
  return out;
}

function withTok(row: PermitRow, photos?: Record<number, any[]>) {
  const d = JSON.parse(JSON.stringify(row.data));
  d.tok = tok(row.id);
  delete d.photos;
  if (photos) {
    d.photos = photos[row.id] || [];
  }
  return d;
}

function getBase(req: Request): string {
  if (process.env.PUBLIC_URL) {
    return process.env.PUBLIC_URL.replace(/\/+$/, '') + '/';
  }
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/+$/, '') + '/';
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000';
  return `${proto}://${host}/`;
}

function classesOf(d: Record<string, any>): string[] {
  const k = d.kind || 'HW';
  if (k === 'GW') {
    const jr: number[] = d.jr || [];
    const op: any[] = d.op || [];
    return [
      ...(jr.includes(0) ? ['hot'] : []),
      ...(jr.includes(3) ? ['wah'] : []),
      ...(op.some((o) => o.i === 2) ? ['exc'] : []),
    ];
  }
  const map: Record<string, string[]> = {
    HW: ['hot'],
    HO: ['hot'],
    CS: ['cs'],
    EX: ['exc'],
    WH: ['wah'],
    WO: ['wah'],
  };
  return map[k] || [];
}

function activity() {
  const rows: any[] = [];
  for (const x of store.permits) {
    const d = x.data;
    if (d.cx || (d.ret || []).length >= 3) continue;
    rows.push({
      id: x.id,
      no: d.no,
      kind: d.kind || 'HW',
      site: d.site,
      dept: d.dept,
      loc: d.loc,
      date: d.date,
      end: d.end || d.date,
      start: d.start,
      finish: d.finish,
      sl: (d.sig || []).length,
      cl: classesOf(d),
    });
  }
  return rows;
}

function dayPassed(day: string): boolean {
  if (!day) return false;
  const k = kampalaNow();
  if (k.dateStr > day) return true;
  if (k.dateStr < day) return false;
  return k.hm > '19:00';
}

function permitOpen(dd: Record<string, any>): boolean {
  if (dd.cx || dd.closureVerification || (dd.ret || []).length >= 3) return false;
  if ((dd.sig || []).length < 3 && dayPassed(dd.date)) return false;
  return true;
}

function permitOverdue(dd: Record<string, any>): boolean {
  return permitOpen(dd) && (dd.sig || []).length >= 3 && dayPassed(dd.end || dd.date);
}

function receiverBlock(email: string): string {
  const overdue: string[] = [];
  for (const row of store.permits) {
    if (row.by === email && permitOverdue(row.data)) {
      overdue.push(row.data.no || String(row.id));
    }
  }
  if (overdue.length) {
    return `You have overdue permits that were not returned (${overdue.join(', ')}). Return them before you start or sign a new permit.`;
  }
  return '';
}

function draftsOf(p: PersonRow) {
  if (p.role !== 'Receiver') return [];
  return store.drafts
    .filter((d) => d.email === p.email)
    .sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated))
    .map((d) => ({
      kind: d.kind,
      updated: d.updated,
      pct: typeof d.data?.pct === 'number' ? d.data.pct : null,
    }));
}

async function deliverEmail(sub: string, bodyText: string, to: string): Promise<string> {
  const brevoKey = process.env.BREVO_API_KEY || '';
  const fromEmail = process.env.EMAIL_FROM || 'permits@ubl-demo.local';
  if (brevoKey) {
    try {
      const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { email: fromEmail },
          to: [{ email: to }],
          subject: sub,
          textContent: bodyText,
        }),
      });
      if (!resp.ok) {
        const detail = (await resp.text()).slice(0, 300);
        throw new Error(`Brevo refused the email (HTTP ${resp.status}): ${detail}`);
      }
      return '';
    } catch (ex: any) {
      const msg = `${ex?.name || 'Error'}: ${ex?.message || ex}`.slice(0, 500);
      store.settings.last_mail_error = msg;
      persistStore();
      return msg;
    }
  } else {
    try {
      fs.mkdirSync(OUTBOX_DIR, { recursive: true });
      const fname = `${Date.now()}-${to.replace(/[^a-z0-9]/gi, '_')}.eml`;
      fs.writeFileSync(
        path.join(OUTBOX_DIR, fname),
        `From: ${fromEmail}\nTo: ${to}\nSubject: ${sub}\nDate: ${new Date().toUTCString()}\n\n${bodyText}\n`,
        'utf-8'
      );
      return '';
    } catch (ex: any) {
      return `${ex?.name || 'Error'}: ${ex?.message || ex}`.slice(0, 500);
    }
  }
}

function permitEmail(sub: string, to: string, pid: number, link = '') {
  const row = store.permits.find((r) => r.id === Number(pid));
  const d = row ? row.data : {};
  const who = store.people.find((u) => u.email === to);
  const kind = KIND_NAMES[d.kind] || '';
  const area = [d.dept, d.loc].filter(Boolean).join(' · ');
  const timeRange = d.start ? `${d.start}${d.finish ? '-' + d.finish : ''}` : '';
  const when = [d.date || '', timeRange].filter(Boolean).join(' ');
  const lines = [`Hello ${who ? who.name : 'there'},`, '', `${sub}.`, ''];
  const details: [string, string][] = [
    ['Permit', d.no],
    ['Type', kind],
    ['Department / area', area],
    ['Requested by', [d.name, d.company].filter(Boolean).join(' · ')],
    ['Date and time', when],
    ['Work', (d.desc || '').slice(0, 200)],
  ];
  for (const [label, val] of details) {
    if (val) lines.push(`${label}: ${val}`);
  }
  lines.push(
    '',
    `Open the permit system, sign in and review it:${link ? ' ' + link : ''}`,
    '',
    'This is an automated message from the Permit to Work system.'
  );
  void deliverEmail(`[Permit to Work] ${sub}`, lines.join('\n'), to);
}

function classifyNote(sub: string): { priority: string; category: string } {
  const low = sub.toLowerCase();
  const priority = /work suspended|very high|safety incident|unsafe|overdue|not returned|urgent escalation/.test(low)
    ? 'critical'
    : /returned for correction|awaiting closure|closure verification|needs your confirmation|waiting|escalation/.test(low)
      ? 'high'
      : 'normal';
  const category = /suspend|resum|complete|closure|closed/.test(low)
    ? 'lifecycle'
    : /confirm|approve|correction|clarification/.test(low)
      ? 'approval'
      : /expire|valid window|not returned|overdue/.test(low)
        ? 'expiry'
        : 'general';
  return { priority, category };
}

function mkNote(to: string, sub: string, pid: number) {
  const nid = Date.now() + Math.random();
  const { priority, category } = classifyNote(sub);
  const n = {
    id: nid,
    to,
    sub,
    pid,
    ts: nowIso(),
    rd: false,
    priority,
    category,
  };
  store.notes.push({ nid: String(nid), to, data: n });
  const pubUrl = (process.env.PUBLIC_URL || '').replace(/\/+$/, '');
  permitEmail(sub, to, pid, pubUrl);
}

function alertOnce(key: string, people: string[], sub: string, pid: number) {
  if (store.alerts.includes(key)) return;
  store.alerts.push(key);
  const uniq = Array.from(new Set(people.filter(Boolean))).sort();
  for (const e of uniq) {
    mkNote(e, sub, pid);
  }
}

function runAlerts() {
  const { dateStr: today, hm, ms: nowMs } = kampalaNow();
  const esc = escalationSettings();
  const admins = store.people.filter((p) => p.role === 'Administrator' && p.active).map((p) => p.email);

  for (const x of store.permits) {
    const d = x.data;
    if (d.cx || (d.ret || []).length >= 3) continue;
    const sig: any[] = d.sig || [];
    const no: string = d.no || '';
    const by: string = d.by || '';
    const iss: string[] = d.issuers || [];
    const own: string[] = d.owners || [];
    const startD: string = d.date || '';
    const end: string = d.end || startD;
    const suspension = d.suspension || {};

    if (suspension.active) {
      if (suspension.since && (nowMs - Date.parse(suspension.since)) / 1000 >= 86400) {
        alertOnce(
          `${x.id}:suspended24h:${suspension.since}`,
          [by, ...iss, ...own],
          `${no} has remained suspended for 24 hours. Review and formally resume or close it.`,
          x.id
        );
      }
      continue;
    }

    const completion = d.workCompletion || null;
    if (completion && !d.closureVerification) {
      const completedAt = completion.ts || 'unknown';
      alertOnce(
        `${x.id}:closurepending:${completedAt}`,
        [...iss, ...own],
        `${no} has been declared complete and is awaiting closure verification.`,
        x.id
      );
      if (completedAt !== 'unknown') {
        const elapsed = (nowMs - Date.parse(completedAt)) / 3600000;
        if (elapsed >= esc.closure_escalation_hours) {
          alertOnce(
            `${x.id}:closure-escalate4h:${completedAt}`,
            [...iss, ...own, ...admins],
            `ESCALATION: ${no} has awaited closure verification for at least 4 hours.`,
            x.id
          );
        }
        if (elapsed >= esc.closure_urgent_hours) {
          alertOnce(
            `${x.id}:closure-escalate24h:${completedAt}`,
            [by, ...iss, ...own, ...admins],
            `URGENT: ${no} has awaited closure verification for 24 hours. Resolve the handback and closure status.`,
            x.id
          );
        }
      }
    }

    if (sig.length < 3) {
      if (!sig.length) continue;
      const waited = (nowMs - Date.parse(sig[sig.length - 1].ts)) / 60000;
      const responsible = sig.length === 1 ? iss : own;
      if (waited >= esc.approval_reminder_minutes) {
        alertOnce(
          `${x.id}:wait${sig.length}:${today}`,
          responsible,
          `${no} has been waiting ${Math.floor(waited)} minutes for your confirmation`,
          x.id
        );
      }
      if (waited >= esc.approval_escalation_minutes) {
        alertOnce(
          `${x.id}:escalate2h:${sig.length}:${sig[sig.length - 1].ts || today}`,
          [...responsible, ...admins],
          `ESCALATION: ${no} has awaited approval for at least 2 hours. Please review and assign action.`,
          x.id
        );
      }
      if (waited >= esc.approval_urgent_minutes) {
        alertOnce(
          `${x.id}:escalate4h:${sig.length}:${sig[sig.length - 1].ts || today}`,
          [by, ...iss, ...own, ...admins],
          `URGENT ESCALATION: ${no} has awaited approval for at least 4 hours. The responsible team and administrator must resolve the delay.`,
          x.id
        );
      }
      continue;
    }

    const retN = (d.ret || []).length;
    if (end < today || (end === today && hm >= '19:00')) {
      alertOnce(
        `${x.id}:overdue:${today}`,
        [by, ...iss, ...own],
        `${no} was not returned. Its valid window has ended.`,
        x.id
      );
    } else if (startD <= today && today <= end && retN === 0) {
      if (hm >= '18:30' && hm < '19:00') {
        alertOnce(
          `${x.id}:soon:${today}`,
          [by],
          today < end
            ? `${no}: today's work window ends at 19:00. Leave the area safe.`
            : `${no} expires at 19:00. Finish the work and start the return.`,
          x.id
        );
      }
      if (
        d.kind === 'GW' &&
        startD < today &&
        hm >= '09:00' &&
        !(d.days || []).some((dd: any) => dd.date === today)
      ) {
        alertOnce(
          `${x.id}:daily:${today}`,
          [by],
          `${no} needs today's daily update before work continues.`,
          x.id
        );
      }
    }
  }
  persistStore();
}

function maybeAlerts() {
  const t = Date.now() / 1000;
  if (t - lastAlertCheck < 30) return;
  lastAlertCheck = t;
  try {
    runAlerts();
  } catch {
    // ignore background alert errors
  }
}

function getSessionToken(req: Request): string {
  const fromCookie = req.cookies?.ptw_session;
  const fromHeader = req.headers['x-ptw-session'];
  return String(fromCookie || fromHeader || '').trim();
}

function me(req: Request): PersonRow | null {
  const token = getSessionToken(req);
  if (!token) return null;
  const sess = sessions.get(token);
  if (!sess) return null;
  if (sess.expiresAt && Date.now() > sess.expiresAt) {
    sessions.delete(token);
    return null;
  }
  const p = store.people.find((u) => u.email === sess.email);
  return p && p.active ? p : null;
}

function isAdmin(req: Request): PersonRow | null {
  const p = me(req);
  return p && p.role === 'Administrator' ? p : null;
}

function setSessionCookie(req: Request, res: Response, email: string, remember: boolean) {
  const sid = crypto.randomBytes(24).toString('hex');
  const maxAgeMs = remember ? 30 * 24 * 3600 * 1000 : null;
  sessions.set(sid, { email, expiresAt: maxAgeMs ? Date.now() + maxAgeMs : null });
  const isHttps = req.secure || (req.headers['x-forwarded-proto'] as string)?.includes('https');
  res.cookie('ptw_session', sid, {
    httpOnly: true,
    sameSite: isHttps ? 'none' : 'lax',
    secure: Boolean(isHttps),
    path: '/',
    ...(maxAgeMs ? { maxAge: maxAgeMs } : {}),
  });
  return sid;
}

function clearSessionCookie(req: Request, res: Response) {
  const sid = getSessionToken(req);
  if (sid) sessions.delete(sid);
  const isHttps = req.secure || (req.headers['x-forwarded-proto'] as string)?.includes('https');
  res.clearCookie('ptw_session', {
    httpOnly: true,
    sameSite: isHttps ? 'none' : 'lax',
    secure: Boolean(isHttps),
    path: '/',
  });
}

function canTouch(p: PersonRow, row: PermitRow): boolean {
  return (
    p.role === 'Administrator' ||
    row.by === p.email ||
    (['Issuer', 'Area Owner'].includes(p.role) && row.site === p.site && deptsOf(p).includes(row.dept))
  );
}

function lotoError(oldRows: any[], newRows: any[], p: PersonRow): string {
  const rows = Array.isArray(newRows) ? newRows : [];
  if (rows.length > 30) return 'Too many isolation lines.';
  const oldBy = new Map<string, any>();
  for (const x of oldRows || []) {
    if (x && typeof x === 'object' && x.id) oldBy.set(x.id, x);
  }
  const roles: Record<string, string[]> = {
    applied: ['Receiver', 'Administrator'],
    verified: ['Issuer', 'Area Owner', 'Administrator'],
    removed: ['Receiver', 'Administrator'],
  };
  for (const x of rows) {
    if (!x || typeof x !== 'object' || !x.id) return 'Invalid isolation line.';
    const o = oldBy.get(x.id) || {};
    for (const [step, okRoles] of Object.entries(roles)) {
      if (JSON.stringify(x[step]) !== JSON.stringify(o[step])) {
        if (o[step]) return 'An isolation step cannot be changed once it is recorded.';
        const s = x[step] || {};
        if (String(s.e || '').toLowerCase() !== p.email.toLowerCase()) {
          return 'Each isolation step must be recorded by the signed-in user.';
        }
        if (!okRoles.includes(p.role)) return 'Your role cannot record this isolation step.';
        if (step === 'removed' && !x.applied) return 'Remove a lock only after it was applied.';
      }
    }
  }
  const kept = new Set(rows.map((x) => x?.id));
  for (const [oid, o] of oldBy.entries()) {
    if (!kept.has(oid) && (o.applied || o.verified || o.removed)) {
      return 'An isolation line that was applied cannot be deleted.';
    }
  }
  return '';
}

function err(res: Response, msg: string, status = 400) {
  return res.status(status).json({ error: msg });
}

const app = express();
app.set('trust proxy', 1);
app.use(cookieParser());
app.use(express.json({ limit: '15mb' }));

// Static assets (/static/logo.png, /static/qrcode.js)
app.use('/static', express.static(path.join(__dirname, 'public', 'static')));

// ---------------------------------------------------------------- API routes

app.get('/api/state', (req, res) => {
  const p = me(req);
  const setupNeeded = !store.people.some((u) => u.role === 'Administrator');
  if (!p) {
    return res.json({
      build: BUILD,
      me: null,
      setup: setupNeeded,
      notice: notice(),
      email_mode: emailMode(),
      permit_types: enabledPermitTypes(),
      rams_enabled: ramsEnabled(),
      toolbox_enabled: toolboxEnabled(),
      batch_kinds: batchKinds(),
      demo: process.env.DEMO_MODE === '1',
    });
  }
  touch(p);
  maybeAlerts();

  let qs: PermitRow[];
  if (p.role === 'Administrator') {
    qs = store.permits;
  } else if (p.role === 'Receiver') {
    qs = store.permits.filter((r) => r.by === p.email);
  } else {
    const myDepts = deptsOf(p);
    qs = store.permits.filter((r) => r.site === p.site && myDepts.includes(r.dept));
  }
  const sortedPermits = [...qs].sort((a, b) => a.id - b.id);
  const meta = photoMeta(sortedPermits.map((r) => r.id));

  return res.json({
    build: BUILD,
    me: pub(p),
    users: store.people.filter((u) => u.active).map(pub),
    drafts: draftsOf(p),
    activity: activity(),
    sites: structure(),
    notice: notice(),
    permit_types: enabledPermitTypes(),
    rams_enabled: ramsEnabled(),
    toolbox_enabled: toolboxEnabled(),
    batch_kinds: batchKinds(),
    demo: process.env.DEMO_MODE === '1',
    permits: sortedPermits.map((r) => withTok(r, meta)),
    notes: store.notes.filter((n) => n.to === p.email).map((n) => n.data),
    base: getBase(req),
  });
});

app.post('/api/setup', (req, res) => {
  if (store.people.some((u) => u.role === 'Administrator')) {
    return err(res, 'The administrator account already exists.', 403);
  }
  const d = req.body || {};
  const e = String(d.e || '').trim().toLowerCase();
  const n = String(d.n || '').trim();
  const ph = String(d.phone || '').trim();
  const pin = String(d.pin || '');
  if (!e.includes('@') || !n || !ph || pin.length < 4) {
    return err(res, 'Enter a name, a valid email, a phone number and a PIN of at least 4 characters.');
  }
  const key = newRecoveryKey();
  const p: PersonRow = {
    email: e,
    name: n,
    role: 'Administrator',
    site: '',
    dept: '',
    company: '',
    pin: hashSecret(pin),
    phone: ph,
    login: true,
    active: true,
    online: true,
    last_seen: nowIso(),
    last_login: nowIso(),
    recovery: hashSecret(key),
  };
  store.people.push(p);
  audit(p, 'Administrator created', e);
  const sid = setSessionCookie(req, res, p.email, false);
  return res.json({ ok: true, key, session: sid });
});

app.post('/api/login', (req, res) => {
  const d = req.body || {};
  const e = String(d.e || '').trim().toLowerCase();
  const pw = String(d.p || '');
  const p = store.people.find((u) => u.email === e);
  if (p && p.login && !p.active && checkSecret(pw, p.pin)) {
    const contacts = store.people
      .filter((a) => a.role === 'Administrator' && a.active)
      .map((a) => ({ n: a.name, e: a.email, phone: a.phone }));
    return res.status(403).json({ ok: false, deactivated: true, contacts });
  }
  if (p && p.login && p.active && checkSecret(pw, p.pin)) {
    const sid = setSessionCookie(req, res, p.email, Boolean(d.remember));
    p.last_login = nowIso();
    touch(p, true);
    return res.json({ ok: true, session: sid });
  }
  return res.status(401).json({ ok: false });
});

app.post('/api/logout', (req, res) => {
  const p = me(req);
  if (p) touch(p, false);
  clearSessionCookie(req, res);
  return res.json({ ok: true });
});

app.post('/api/forgot', (req, res) => {
  const e = String(req.body?.e || '').trim().toLowerCase();
  const p = store.people.find((u) => u.email === e);
  if (p && p.login && p.active) {
    const now = Date.now();
    const rc = store.resetCodes.find((r) => r.email === e);
    if (!rc || (now - Date.parse(rc.sent)) / 1000 >= 60) {
      const code = String(crypto.randomInt(1_000_000)).padStart(6, '0');
      const next: ResetCodeRow = {
        email: e,
        code: codeHash(e, code),
        expires: new Date(now + 15 * 60 * 1000).toISOString(),
        sent: new Date(now).toISOString(),
        tries: 0,
      };
      if (rc) {
        Object.assign(rc, next);
      } else {
        store.resetCodes.push(next);
      }
      persistStore();
      void deliverEmail(
        'Your permit system sign-in code',
        `Your code is ${code}\n\nIt works for 15 minutes. Enter it on the sign-in page to choose a new PIN. If you did not ask for it, ignore this email.`,
        e
      );
    }
  }
  return res.json({ ok: true, mode: emailMode() });
});

app.post('/api/reset', (req, res) => {
  const d = req.body || {};
  const e = String(d.e || '').trim().toLowerCase();
  const code = String(d.code || '').trim();
  const pin = String(d.pin || '');
  if (pin.length < 4) {
    return err(res, 'The new PIN must be at least 4 characters.');
  }
  const rcIdx = store.resetCodes.findIndex((r) => r.email === e);
  const rc = rcIdx >= 0 ? store.resetCodes[rcIdx] : null;
  const p = store.people.find((u) => u.email === e);
  if (!rc || !p || !p.active || Date.parse(rc.expires) < Date.now() || rc.tries >= 5) {
    return err(res, 'That code is not valid or has expired. Ask for a new one.');
  }
  const candidate = codeHash(e, code);
  if (rc.code.length !== candidate.length || !crypto.timingSafeEqual(Buffer.from(rc.code), Buffer.from(candidate))) {
    rc.tries += 1;
    persistStore();
    return err(res, 'That code is not correct.');
  }
  p.pin = hashSecret(pin);
  store.resetCodes.splice(rcIdx, 1);
  audit(p, 'PIN reset with email code', e);
  return res.json({ ok: true });
});

app.post('/api/recover', (req, res) => {
  const d = req.body || {};
  const e = String(d.e || '').trim().toLowerCase();
  const key = String(d.key || '').trim().toUpperCase();
  const pin = String(d.pin || '');
  if (pin.length < 4) return err(res, 'The new PIN must be at least 4 characters.');
  if (tooMany(e)) return err(res, 'Too many attempts. Wait 15 minutes and try again.', 429);
  const p = store.people.find((u) => u.email === e && u.role === 'Administrator');
  if (!p || !p.active || !p.recovery || !checkSecret(key, p.recovery)) {
    recordFail(e);
    return err(res, 'The email or the recovery key is not correct.');
  }
  const newkey = newRecoveryKey();
  p.pin = hashSecret(pin);
  p.recovery = hashSecret(newkey);
  audit(p, 'PIN reset with recovery key', e);
  return res.json({ ok: true, key: newkey });
});

app.post('/api/me/pin', (req, res) => {
  const p = me(req);
  if (!p) return err(res, 'auth', 401);
  const d = req.body || {};
  if (!checkSecret(String(d.old || ''), p.pin)) {
    return err(res, 'The current PIN is not correct.');
  }
  if (String(d.new || '').length < 4) {
    return err(res, 'The new PIN must be at least 4 characters.');
  }
  p.pin = hashSecret(String(d.new));
  audit(p, 'PIN changed', p.email);
  return res.json({ ok: true });
});

app.post('/api/serial', (req, res) => {
  const p = me(req);
  if (!p) return err(res, 'auth', 401);
  const site = String(req.body?.site || '');
  const kind = String(req.body?.kind || '');
  const key = `${site}:${kind}`;
  store.counters[key] = (store.counters[key] || 0) + 1;
  persistStore();
  return res.json({ no: `${site}-${kind}-${String(store.counters[key]).padStart(4, '0')}` });
});

app.all('/api/draft', (req, res) => {
  const p = me(req);
  if (!p || p.role !== 'Receiver') {
    return err(res, 'Only receivers have permit drafts.', 403);
  }
  if (req.method === 'GET') {
    const kind = String(req.query.kind || '');
    const row = store.drafts.find((d) => d.email === p.email && d.kind === kind);
    if (!row) return res.json({ draft: null });
    return res.json({ draft: { data: row.data, updated: row.updated } });
  }
  const d = req.body || {};
  const kind = String(d.kind || '');
  if (!(kind in KIND_NAMES)) return err(res, 'Unknown permit kind.');
  if (d.delete) {
    store.drafts = store.drafts.filter((x) => !(x.email === p.email && x.kind === kind));
    persistStore();
    return res.json({ ok: true });
  }
  const pct = d.data?.pct;
  if (typeof pct === 'number' && pct < 60) {
    return err(res, 'A draft is kept once the permit is at least 60% filled in.');
  }
  const raw = JSON.stringify(d.data || {});
  if (raw.length > 400000) return err(res, 'This draft is too large to save.');
  const ts = nowIso();
  const existing = store.drafts.find((x) => x.email === p.email && x.kind === kind);
  if (existing) {
    existing.data = d.data || {};
    existing.updated = ts;
  } else {
    store.drafts.push({ email: p.email, kind, data: d.data || {}, updated: ts });
  }
  persistStore();
  return res.json({ ok: true, updated: ts });
});

app.all('/api/photo', (req, res) => {
  if (req.method === 'GET') {
    const id = parseInt(String(req.query.id || '0'), 10);
    const ph = store.photos.find((x) => x.id === id);
    const row = ph ? store.permits.find((x) => x.id === ph.pid) : null;
    if (!ph || !row) return res.status(404).end();

    let authorized = false;
    const pFromReq = me(req);
    if (pFromReq && canTouch(pFromReq, row)) {
      authorized = true;
    } else if (req.query.sid) {
      const sess = sessions.get(String(req.query.sid).trim());
      if (sess && (!sess.expiresAt || Date.now() <= sess.expiresAt)) {
        const sp = store.people.find((u) => u.email === sess.email);
        if (sp && sp.active && canTouch(sp, row)) authorized = true;
      }
    } else if (req.query.tok) {
      const expected = tok(row.id);
      const got = String(req.query.tok || '');
      if (expected.length === got.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got))) {
        authorized = true;
      }
    }
    if (!authorized) return res.status(404).end();
    const b64 = ph.data.split(',')[1] || '';
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    return res.send(Buffer.from(b64, 'base64'));
  }
  const p = me(req);
  if (!p) return err(res, 'auth', 401);
  const d = req.body || {};
  if (d.delete) {
    const idx = store.photos.findIndex((x) => x.id === Number(d.id || 0));
    const ph = idx >= 0 ? store.photos[idx] : null;
    const row = ph ? store.permits.find((x) => x.id === ph.pid) : null;
    if (!ph || !row || !(p.role === 'Administrator' || ph.by === p.email)) {
      return err(res, 'Not allowed to remove this photo.', 403);
    }
    if (row.data.cx || (row.data.ret || []).length >= 3) {
      return err(res, 'This permit is closed, so its photos are locked.', 409);
    }
    store.photos.splice(idx, 1);
    audit(p, 'Photo removed', row.data.no || '');
    return res.json({ ok: true });
  }
  const row = store.permits.find((x) => x.id === Number(d.pid || 0));
  if (!row || p.role !== 'Receiver' || row.by !== p.email) {
    return err(res, 'Only the receiver of this permit can add photos. Issuers and area owners view them to verify.', 403);
  }
  if (row.data.cx || (row.data.ret || []).length >= 3) {
    return err(res, 'This permit is closed, so photos can no longer be added.', 409);
  }
  const stage = ['before', 'after', 'other'].includes(d.stage) ? d.stage : 'other';
  const data = String(d.data || '');
  if (!data.startsWith('data:image/jpeg;base64,') || data.length > 1800000) {
    return err(res, 'Send a JPEG photo under 1.3 MB.');
  }
  const raw = Buffer.from(data.split(',')[1], 'base64');
  if (raw.length < 3 || raw[0] !== 0xff || raw[1] !== 0xd8 || raw[2] !== 0xff) {
    return err(res, 'The photo must be a JPEG image.');
  }
  if (store.photos.filter((x) => x.pid === row.id).length >= 24) {
    return err(res, 'A permit can hold at most 24 photos.', 409);
  }
  const ph: PhotoRow = {
    id: store.nextPhotoId++,
    pid: row.id,
    stage,
    by: p.email,
    data,
    created: nowIso(),
  };
  store.photos.push(ph);
  audit(p, `Photo added (${stage})`, row.data.no || '');
  return res.json({ ok: true, id: ph.id });
});

app.post('/api/permit', (req, res) => {
  const p = me(req);
  if (!p) return err(res, 'auth', 401);
  const d = req.body;
  if (!d || typeof d !== 'object' || !('id' in d)) {
    return err(res, 'A valid permit ID is required.');
  }
  const cleanData = { ...d };
  delete cleanData.photos;

  const oldIdx = store.permits.findIndex((r) => r.id === Number(cleanData.id));
  const old = oldIdx >= 0 ? store.permits[oldIdx] : null;
  const oldData = old ? old.data : {};

  let ok = false;
  if (old) {
    ok =
      p.role === 'Administrator' ||
      old.by === p.email ||
      (['Issuer', 'Area Owner'].includes(p.role) && old.site === p.site && deptsOf(p).includes(old.dept));
  } else {
    ok = p.role === 'Administrator' || (p.role === 'Receiver' && cleanData.by === p.email);
  }
  if (!ok) return err(res, 'Not allowed to create or edit this permit.', 403);

  if (!old && p.role === 'Receiver') {
    const blocked = receiverBlock(p.email);
    if (blocked) return err(res, blocked, 409);
  }
  if (old && cleanData.by !== old.by) {
    return err(res, 'The original Receiver/creator cannot be changed.', 403);
  }

  const materialFields = [
    'kind', 'site', 'dept', 'loc', 'date', 'end', 'start', 'finish', 'desc',
    'eq', 'ty', 'jr', 'op', 'pp', 'pr', 'gs', 'fw', 'em', 'team', 'name', 'company',
  ];
  if (old && (oldData.sig || []).length >= 3 && !oldData.cx) {
    const changed = materialFields.filter((key) => JSON.stringify(oldData[key]) !== JSON.stringify(cleanData[key]));
    if (changed.length) {
      return err(
        res,
        'This permit is already approved. Safety-critical changes cannot retain the existing approvals; use the formal return-for-correction workflow or create a new permit.',
        409
      );
    }
  }

  const oldSusp = oldData.suspension || {};
  const newSusp = cleanData.suspension || {};
  const isAuthority =
    p.role === 'Administrator' ||
    (['Issuer', 'Area Owner'].includes(p.role) &&
      [...(oldData.issuers || []), ...(oldData.owners || [])].includes(p.email));

  for (const [field, allowedRoles] of [
    ['sig', ['Issuer', 'Area Owner', 'Administrator']],
    ['ret', ['Receiver', 'Issuer', 'Area Owner', 'Administrator']],
  ] as [string, string[]][]) {
    const oldRows: any[] = oldData[field] || [];
    const newRows: any[] = cleanData[field] || [];
    if (old && JSON.stringify(oldRows) !== JSON.stringify(newRows)) {
      if (newRows.length < oldRows.length || JSON.stringify(newRows.slice(0, oldRows.length)) !== JSON.stringify(oldRows)) {
        return err(res, 'Workflow history cannot be removed or rewritten.', 403);
      }
      const added = newRows.slice(oldRows.length);
      if (added.length !== 1 || String(added[0]?.e || '').toLowerCase() !== p.email.toLowerCase()) {
        return err(res, 'Each workflow action must be recorded by the signed-in user.', 403);
      }
      if (!allowedRoles.includes(p.role)) {
        return err(res, 'Your role cannot perform this workflow action.', 403);
      }
      if (
        field === 'sig' &&
        p.role !== 'Administrator' &&
        ![...(oldData.issuers || []), ...(oldData.owners || [])].includes(p.email)
      ) {
        return err(res, 'Only an assigned reviewer can approve this permit.', 403);
      }
      if (field === 'ret' && p.role === 'Receiver' && old.by !== p.email) {
        return err(res, 'Only the original Receiver can update this return history.', 403);
      }
    }
  }

  const badLoto = lotoError(oldData.loto, cleanData.loto, p);
  if (badLoto) return err(res, badLoto, 403);

  if (cleanData.cx && !oldData.cx && !isAuthority) {
    return err(res, 'Only an assigned Issuer, Area Owner or Administrator can cancel this permit.', 403);
  }
  if (oldData.cx && JSON.stringify(cleanData.cx) !== JSON.stringify(oldData.cx)) {
    return err(res, 'A cancelled permit cannot be altered or uncancelled.', 409);
  }

  if (newSusp.active && !oldSusp.active) {
    if (!isAuthority) return err(res, 'Only an assigned Issuer, Area Owner or Administrator can suspend work.', 403);
    if (!String(newSusp.reason || '').trim()) return err(res, 'A reason is required to suspend work.');
  }
  if (oldSusp.active && !newSusp.active && !isAuthority) {
    return err(res, 'Only an assigned Issuer, Area Owner or Administrator can authorize resumption.', 403);
  }

  const oldHandover: any[] = oldData.handoverSignoffs || [];
  const newHandover: any[] = cleanData.handoverSignoffs || [];
  if (old && JSON.stringify(oldHandover) !== JSON.stringify(newHandover)) {
    if (
      newHandover.length < oldHandover.length ||
      JSON.stringify(newHandover.slice(0, oldHandover.length)) !== JSON.stringify(oldHandover)
    ) {
      return err(res, 'Handover sign-offs cannot be removed or rewritten.', 403);
    }
    const added = newHandover.slice(oldHandover.length);
    if (added.length !== 1) return err(res, 'Record one handover sign-off at a time.', 400);
    const signoff = added[0] || {};
    const stage = signoff.stage;
    if (
      String(signoff.by || '').toLowerCase() !== p.email.toLowerCase() ||
      String(signoff.name || '').trim() !== p.name
    ) {
      return err(res, 'A handover sign-off must identify the signed-in account.', 403);
    }
    if (!String(signoff.note || '').trim()) return err(res, 'A handover acknowledgement note is required.');
    if ((oldData.sig || []).length < 3 || oldData.cx) {
      return err(res, 'Handover sign-off requires an approved, active permit.', 409);
    }
    if (stage === 'pre_work') {
      if (p.role !== 'Receiver' || old.by !== p.email) {
        return err(res, 'Only the assigned Receiver can acknowledge the pre-work handover.', 403);
      }
      if (oldData.workCompletion || oldSusp.active) {
        return err(res, 'Pre-work handover is unavailable after completion or while work is suspended.', 409);
      }
    } else if (stage === 'site_handback') {
      if (!isAuthority) {
        return err(res, 'Only an assigned Issuer, Area Owner or Administrator can acknowledge site handback.', 403);
      }
      if (!oldData.workCompletion) {
        return err(res, 'The Receiver must declare work complete before site handback.', 409);
      }
    } else {
      return err(res, 'Unknown handover stage.', 400);
    }
    if (oldHandover.some((x) => x?.stage === stage)) {
      return err(res, 'This handover stage has already been signed off.', 409);
    }
  }

  const oldCompletion = oldData.workCompletion;
  const newCompletion = cleanData.workCompletion;
  if (newCompletion && !oldCompletion && p.role !== 'Receiver' && p.role !== 'Administrator') {
    return err(res, 'Only the assigned Receiver can declare work complete.', 403);
  }
  if (cleanData.closureVerification && !oldData.closureVerification) {
    if (!isAuthority) {
      return err(res, 'Only an assigned Issuer, Area Owner or Administrator can verify closure.', 403);
    }
    if (!newCompletion) {
      return err(res, 'The Receiver must declare work complete before closure can be verified.', 409);
    }
  }

  if (!old && !enabledPermitTypes().includes(cleanData.kind)) {
    return err(
      res,
      'This permit type is currently disabled by the administrator. Refresh the page or contact the administrator.',
      403
    );
  }

  const wasCx = Boolean(oldData.cx);
  const newRow: PermitRow = {
    id: Number(cleanData.id),
    by: cleanData.by,
    site: cleanData.site || '',
    dept: cleanData.dept || '',
    data: cleanData,
    updated: nowIso(),
  };

  if (oldIdx >= 0) {
    store.permits[oldIdx] = newRow;
  } else {
    store.permits.push(newRow);
  }

  if (!old && cleanData.kind in KIND_NAMES) {
    store.drafts = store.drafts.filter((x) => !(x.email === cleanData.by && x.kind === cleanData.kind));
  }

  if (!old) {
    audit(p, 'Permit created', `${cleanData.no}: ${cleanData.kind} · risk assessment recorded`);
  } else {
    const allKeys = Array.from(new Set([...Object.keys(oldData), ...Object.keys(cleanData)])).sort();
    const changed = allKeys.filter(
      (k) => k !== 'editedAt' && k !== 'editedBy' && JSON.stringify(oldData[k]) !== JSON.stringify(cleanData[k])
    );
    if (changed.length) {
      audit(p, 'Permit updated', `${cleanData.no}: changed fields: ${changed.slice(0, 30).join(', ')}`);
    }
    if (JSON.stringify(oldData.sig) !== JSON.stringify(cleanData.sig)) {
      audit(p, 'Approval recorded', `${cleanData.no}: approval history appended by ${p.email}`);
    }
    if (JSON.stringify(oldData.ret) !== JSON.stringify(cleanData.ret)) {
      audit(p, 'Return/resubmission recorded', `${cleanData.no}: return history appended/updated by ${p.email}`);
    }
    if (JSON.stringify(oldData.suspension) !== JSON.stringify(cleanData.suspension)) {
      audit(
        p,
        'Suspension/resumption recorded',
        `${cleanData.no}: ${JSON.stringify(cleanData.suspension || {}).slice(0, 500)}`
      );
    }
    if (JSON.stringify(oldData.workCompletion) !== JSON.stringify(cleanData.workCompletion)) {
      audit(p, 'Work completion declared', `${cleanData.no}: declared by ${p.email}`);
    }
    if (JSON.stringify(oldData.closureVerification) !== JSON.stringify(cleanData.closureVerification)) {
      audit(p, 'Closure verification changed', `${cleanData.no}: verified/updated by ${p.email}`);
    }
    if (JSON.stringify(oldData.handoverSignoffs) !== JSON.stringify(cleanData.handoverSignoffs)) {
      const latest = (cleanData.handoverSignoffs || [])[cleanData.handoverSignoffs.length - 1] || {};
      audit(
        p,
        'Digital handover sign-off',
        `${cleanData.no}: ${latest.stage || 'unknown'} by ${p.email}; ${String(latest.note || '').slice(0, 300)}`
      );
    }
  }
  if (cleanData.cx && !wasCx) {
    audit(p, 'Permit cancelled', `${cleanData.no}: ${cleanData.cx.reason || ''}`);
  }
  persistStore();
  return res.json({ ok: true });
});

app.post('/api/notes', (req, res) => {
  const p = me(req);
  if (!p) return err(res, 'auth', 401);
  const payload = req.body;
  if (!Array.isArray(payload)) return err(res, 'Notifications must be submitted as a list.');

  for (const n of payload) {
    if (!n || typeof n !== 'object' || !('id' in n)) continue;
    const obj = store.notes.find((x) => x.nid === String(n.id));
    if (obj) {
      if (obj.to === p.email) {
        obj.data.rd = Boolean(n.rd ?? obj.data.rd ?? false);
      }
      continue;
    }
    const to = String(n.to || '').trim().toLowerCase();
    const sub = String(n.sub || '').trim().slice(0, 300);
    const pid = parseInt(String(n.pid), 10);
    if (Number.isNaN(pid)) continue;
    const permitObj = store.permits.find((x) => x.id === pid);
    const recipient = store.people.find((u) => u.email === to && u.active);
    if (!permitObj || !recipient || !sub) continue;

    const pd = permitObj.data;
    const participants = new Set<string>([String(pd.by || '').toLowerCase()]);
    for (const e of [...(pd.issuers || []), ...(pd.owners || [])]) participants.add(String(e).toLowerCase());
    for (const sg of [...(pd.sig || []), ...(pd.ret || [])]) {
      if (sg?.e) participants.add(String(sg.e).toLowerCase());
    }
    if (p.role !== 'Administrator' && !participants.has(p.email.toLowerCase())) continue;
    if (!participants.has(to)) continue;

    const nid = String(n.id);
    if (store.notes.some((x) => x.nid === nid)) continue;
    const { priority, category } = classifyNote(sub);
    const clean = {
      id: n.id,
      to,
      sub,
      pid,
      ts: nowIso(),
      rd: false,
      priority,
      category,
    };
    store.notes.push({ nid, to, data: clean });
    permitEmail(sub, to, pid, getBase(req).replace(/\/+$/, ''));
  }
  persistStore();
  return res.json({ ok: true });
});

app.get('/api/verify/:t', (req, res) => {
  const t = String(req.params.t || '');
  for (const x of store.permits) {
    const expected = tok(x.id);
    if (expected.length === t.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(t))) {
      const meta = photoMeta([x.id]);
      return res.json({
        permit: withTok(x, meta),
        base: getBase(req),
        sites: structure(),
        rams_enabled: ramsEnabled(),
        users: store.people
          .filter((u) => u.active)
          .map((u) => ({
            e: u.email,
            n: u.name,
            r: u.role,
            d: deptsOf(u),
            site: u.site,
            co: u.company || null,
            phone: u.phone,
          })),
      });
    }
  }
  return err(res, 'not found', 404);
});

// ---------------------------------------------------------------- Admin endpoints

app.all('/api/admin/accounts', (req, res) => {
  if (!isAdmin(req)) return err(res, 'Administrator only.', 403);
  const people = [...store.people]
    .sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name))
    .map(pub);
  return res.json({ people });
});

app.post('/api/admin/save', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const d = req.body || {};
  const e = String(d.e || '').trim().toLowerCase();
  const n = String(d.n || '').trim();
  const r = String(d.r || '');
  const pin = String(d.pin || '');
  const site = String(d.site || '').trim();
  const o = store.people.find((u) => u.email === e);

  if (!e.includes('@') || !e.includes('.')) return err(res, 'Enter a valid email address.');
  if (!n || (!(ROLES as readonly string[]).includes(r) && !(o && o.role === 'Administrator' && r === 'Administrator'))) {
    return err(res, 'Enter a name and choose a role.');
  }
  if (!String(d.phone || '').trim()) return err(res, 'Enter a phone number, it is shown on permits.');

  let dl: string[] = [];
  if (r !== 'Receiver' && r !== 'Administrator') {
    const siteObj = store.sites.find((s) => s.code === site);
    if (!siteObj) return err(res, 'Choose the site this issuer or area owner works at.');
    const valid = new Set(siteObj.depts.map((dept) => dept.name));
    dl = (Array.isArray(d.d) ? d.d : []).filter((x: string) => valid.has(x));
    if (!dl.length) return err(res, 'Assign at least one department of that site to this issuer or area owner.');
  } else if (r === 'Receiver' && site && !store.sites.some((s) => s.code === site)) {
    return err(res, 'Unknown site.');
  }

  if (!o && pin.length < 4) return err(res, 'The PIN / password must be at least 4 characters.');

  const creating = !o;
  if (creating) {
    store.people.push({
      email: e,
      name: n,
      role: r,
      site: r !== 'Administrator' ? site : '',
      dept: dl.join(','),
      company: String(d.co || '').trim(),
      phone: String(d.phone || '').trim(),
      pin: hashSecret(pin),
      login: true,
      active: true,
      online: false,
      last_seen: null,
      last_login: null,
      recovery: '',
    });
  } else {
    if (pin) o.pin = hashSecret(pin);
    o.name = n;
    o.role = r;
    o.site = r !== 'Administrator' ? site : '';
    o.dept = dl.join(',');
    o.company = String(d.co || '').trim();
    o.phone = String(d.phone || '').trim();
  }
  audit(
    a,
    creating ? 'Account created' : pin ? 'PIN reset' : 'Account edited',
    `${e} (${r}, ${site || 'all sites'}, ${dl.join(', ')})`
  );
  return res.json({ ok: true });
});

app.post('/api/admin/active', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const d = req.body || {};
  const o = store.people.find((u) => u.email === String(d.e || '').toLowerCase());
  if (!o || o.email === a.email) return err(res, 'You cannot deactivate your own account.');
  o.active = Boolean(d.active);
  if (!o.active) o.online = false;
  audit(a, o.active ? 'Account activated' : 'Account deactivated', o.email);
  return res.json({ ok: true });
});

app.post('/api/admin/delete', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const target = String(req.body?.e || '').toLowerCase();
  const idx = store.people.findIndex((u) => u.email === target);
  if (idx < 0 || store.people[idx].email === a.email) {
    return err(res, 'You cannot delete your own account.');
  }
  const [removed] = store.people.splice(idx, 1);
  audit(a, 'Account deleted', removed.email);
  return res.json({ ok: true });
});

app.post('/api/admin/struct', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const d = req.body || {};
  const op = String(d.op || '');
  const name = String(d.name || '').trim();
  const site = store.sites.find((s) => s.code === d.site);
  const dept = site ? site.depts.find((x) => x.name === d.dept) : undefined;

  if (op === 'addSite') {
    const code = String(d.code || '').trim().toUpperCase().slice(0, 10);
    if (!code || !name || store.sites.some((s) => s.code === code)) {
      return err(res, 'Enter a new short code and a name for the site.');
    }
    store.sites.push({ code, name, depts: [] });
  } else if (op === 'renameSite' && site && name) {
    site.name = name;
  } else if (op === 'addDept' && site && name) {
    if (site.depts.some((x) => x.name === name)) {
      return err(res, 'That department already exists at this site.');
    }
    site.depts.push({ name, areas: [] });
  } else if (op === 'renameDept' && site && dept && name) {
    const old = dept.name;
    dept.name = name;
    for (const p of store.people) {
      if (p.site === site.code) {
        p.dept = deptsOf(p).map((x) => (x === old ? name : x)).join(',');
      }
    }
  } else if (op === 'delDept' && site && dept) {
    site.depts = site.depts.filter((x) => x.name !== dept.name);
  } else if (op === 'addArea' && dept && name) {
    dept.areas.push({ name });
  } else if (op === 'renameArea' && dept && name) {
    const ar = dept.areas.find((x) => x.name === d.area);
    if (ar) ar.name = name;
  } else if (op === 'delArea' && dept) {
    dept.areas = dept.areas.filter((x) => x.name !== d.area);
  } else {
    return err(res, 'Nothing to change.');
  }

  audit(a, 'Structure changed', `${op} ${d.site || ''} ${d.dept || ''} ${d.area || ''} ${name}`.trim());
  return res.json({ ok: true, sites: structure() });
});

app.all('/api/admin/permit-types', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  if (req.method !== 'POST') {
    return res.json({
      types: enabledPermitTypes(),
      available: Object.entries(PERMIT_TYPES).map(([code, name]) => ({ code, name })),
    });
  }
  const selected = req.body?.types;
  if (!Array.isArray(selected) || selected.some((code) => !(code in PERMIT_TYPES))) {
    return err(res, 'Choose valid permit types.');
  }
  if (!selected.length) return err(res, 'At least one permit type must remain enabled.');
  const ordered = Object.keys(PERMIT_TYPES).filter((code) => selected.includes(code));
  store.settings.enabled_permit_types = JSON.stringify(ordered);
  audit(a, 'Permit types configured', ordered.join(', '));
  return res.json({ ok: true, types: ordered });
});

app.all('/api/admin/log', (req, res) => {
  if (!isAdmin(req)) return err(res, 'Administrator only.', 403);
  const logs = [...store.auditLogs].reverse().slice(0, 300).map((x) => ({
    ts: x.ts,
    actor: x.actor,
    action: x.action,
    detail: x.detail,
  }));
  return res.json({ log: logs });
});

app.all('/api/admin/escalation', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  if (req.method !== 'POST' || req.body?.read) {
    return res.json({ settings: escalationSettings() });
  }
  const d = req.body || {};
  const limits: Record<string, [number, number]> = {
    approval_reminder_minutes: [5, 10080],
    approval_escalation_minutes: [5, 10080],
    approval_urgent_minutes: [5, 10080],
    closure_escalation_hours: [1, 168],
    closure_urgent_hours: [1, 168],
  };
  const out: Record<string, number> = {};
  for (const [key, [lo, hi]] of Object.entries(limits)) {
    const val = Number(d[key]);
    if (!Number.isInteger(val)) {
      return err(res, 'Enter valid whole-number escalation thresholds.');
    }
    if (val < lo || val > hi) {
      return err(res, `${key} must be between ${lo} and ${hi}.`);
    }
    out[key] = val;
  }
  if (!(out.approval_reminder_minutes < out.approval_escalation_minutes && out.approval_escalation_minutes < out.approval_urgent_minutes)) {
    return err(res, 'Approval thresholds must increase: reminder, escalation, then urgent escalation.');
  }
  if (out.closure_escalation_hours >= out.closure_urgent_hours) {
    return err(res, 'Urgent closure escalation must be later than the first closure escalation.');
  }
  store.settings.escalation_settings = JSON.stringify(out);
  audit(a, 'Escalation policy changed', JSON.stringify(out));
  return res.json({ ok: true, settings: out });
});

app.post('/api/admin/rams', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const enabled = Boolean(req.body?.enabled ?? true);
  store.settings.rams_enabled = enabled ? 'true' : 'false';
  audit(a, 'RAMS module setting changed', enabled ? 'enabled' : 'disabled');
  return res.json({ ok: true, enabled });
});

app.post('/api/admin/toolbox', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const enabled = Boolean(req.body?.enabled ?? true);
  store.settings.toolbox_enabled = enabled ? 'true' : 'false';
  audit(a, 'Toolbox Talk capture setting changed', enabled ? 'enabled' : 'disabled');
  return res.json({ ok: true, enabled });
});

app.post('/api/admin/batch', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const ks = (Array.isArray(req.body?.kinds) ? req.body.kinds : []).filter((k: string) => k in KIND_NAMES);
  store.settings.batch_kinds = JSON.stringify(ks);
  audit(a, 'Batch approval types changed', ks.map((k: string) => KIND_NAMES[k]).join(', ') || 'none');
  return res.json({ ok: true, kinds: ks });
});

app.post('/api/admin/notice', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const text = String(req.body?.text || '').trim().slice(0, 400);
  store.settings.notice = text;
  audit(a, 'Notice changed', text || '(cleared)');
  return res.json({ ok: true });
});

app.post('/api/admin/reset', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  store.permits = [];
  store.notes = [];
  store.alerts = [];
  store.counters = {};
  audit(a, 'All permits cleared', 'permits, notifications, reminders and serial numbers');
  return res.json({ ok: true });
});

app.post('/api/admin/recovery', (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  if (!checkSecret(String(req.body?.pin || ''), a.pin)) {
    return err(res, 'The PIN is not correct.');
  }
  const key = newRecoveryKey();
  a.recovery = hashSecret(key);
  audit(a, 'Recovery key created', a.email);
  return res.json({ ok: true, key });
});

app.post('/api/admin/testmail', async (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const failure = await deliverEmail(
    'Test email from the permit system',
    'If you can read this, the permit system can send email.',
    a.email
  );
  return res.json({ ok: true, mode: emailMode(), to: a.email, error: failure });
});

app.post('/api/admin/export', async (req, res) => {
  const a = isAdmin(req);
  if (!a) return err(res, 'Administrator only.', 403);
  const d = req.body || {};
  const statusMap = new Map<number, string>();
  for (const x of (d.items || []).slice(0, 5000)) {
    const id = Math.trunc(Number(x?.id));
    if (!Number.isNaN(id)) statusMap.set(id, String(x.status || ''));
  }
  const byId = new Map(store.permits.map((r) => [r.id, r.data]));
  const ids = Array.from(statusMap.keys()).filter((id) => byId.has(id));
  const siteNames = new Map(store.sites.map((s) => [s.code, s.name]));

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Summary');
  ws.addRow(['Permit to Work: audit extract']);
  ws.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF0B6247' } };
  const genDate = kampalaLocalNaive(nowIso()) || new Date();
  const genStr = genDate.toISOString().slice(0, 16).replace('T', ' ');
  ws.addRow(['Generated', genStr, 'by', a.name]);
  ws.addRow(['Permits in this file', ids.length]);
  ws.addRow([]);
  ws.addRow(['Filters applied']).font = { bold: true };
  for (const f of (d.filters || ['None (all permits)']).slice(0, 20)) {
    ws.addRow([String(f)]);
  }
  ws.addRow([]);
  ws.addRow(['By status']).font = { bold: true };
  for (const k of Array.from(new Set(ids.map((i) => statusMap.get(i) || ''))).sort()) {
    ws.addRow([k, ids.filter((i) => statusMap.get(i) === k).length]);
  }
  ws.addRow([]);
  ws.addRow(['By type']).font = { bold: true };
  const kindLabel = (i: number) => {
    const k = byId.get(i)?.kind;
    return KIND_NAMES[k] || k || '';
  };
  for (const k of Array.from(new Set(ids.map(kindLabel))).sort()) {
    ws.addRow([k, ids.filter((i) => kindLabel(i) === k).length]);
  }
  ws.getColumn(1).width = 34;
  ws.getColumn(2).width = 26;

  const pw = wb.addWorksheet('Permits');
  const sg = wb.addWorksheet('Sign-offs');

  const photoCount = new Map<number, number>();
  for (const ph of store.photos) {
    photoCount.set(ph.pid, (photoCount.get(ph.pid) || 0) + 1);
  }

  const prow: any[][] = [];
  const srow: any[][] = [];
  const roleNames = ['Receiver', 'Issuer', 'Area owner'];

  for (const i of ids) {
    const p = byId.get(i)!;
    const sig: any[] = p.sig || [];
    const ret: any[] = p.ret || [];
    const loto: any[] = p.loto || [];
    const lotoSummary = loto.length
      ? `${loto.filter((l) => l.applied).length} / ${loto.filter((l) => l.verified).length} / ${loto.filter((l) => l.removed).length} of ${loto.length}`
      : '';
    prow.push([
      p.no,
      KIND_NAMES[p.kind] || p.kind,
      siteNames.get(p.site) || p.site,
      p.dept,
      p.loc,
      p.company,
      p.name,
      p.date,
      p.end || p.date,
      p.start,
      p.finish,
      statusMap.get(i) || '',
      sig[0] ? kampalaLocalNaive(sig[0].ts) : null,
      sig[1]?.name || '',
      sig[1] ? kampalaLocalNaive(sig[1].ts) : null,
      sig[2]?.name || '',
      sig[2] ? kampalaLocalNaive(sig[2].ts) : null,
      ret[2] ? kampalaLocalNaive(ret[2].ts) : null,
      p.cx?.name || '',
      p.cx?.reason || '',
      p.eq || '',
      p.it || '',
      p.desc || '',
      (p.team || []).join(', '),
      p.em || '',
      lotoSummary,
      photoCount.get(i) || 0,
    ]);
    for (const l of loto) {
      for (const [stp, lab, whoRole] of [
        ['applied', 'Lock applied', 'Receiver'],
        ['verified', 'Isolation verified', 'Issuer / area owner'],
        ['removed', 'Lock removed', 'Receiver'],
      ] as const) {
        if (l[stp]) {
          srow.push([
            p.no,
            `${lab}: ${l.src || ''} (${l.tag || ''})`,
            whoRole,
            l[stp].name,
            l[stp].e,
            kampalaLocalNaive(l[stp].ts),
          ]);
        }
      }
    }
    for (let k = 0; k < Math.min(3, sig.length); k++) {
      const x = sig[k];
      srow.push([p.no, 'Permit issue', roleNames[k], x.name, x.e || x.by, kampalaLocalNaive(x.ts)]);
    }
    for (let k = 0; k < Math.min(3, ret.length); k++) {
      const x = ret[k];
      srow.push([p.no, 'Permit return', roleNames[k], x.name, x.e || x.by, kampalaLocalNaive(x.ts)]);
    }
  }

  const styleSheet = (sheet: ExcelJS.Worksheet, headers: string[], data: any[][], widths: number[]) => {
    const hdr = sheet.addRow(headers);
    hdr.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B6247' } };
      cell.alignment = { vertical: 'middle', wrapText: true };
    });
    for (const r of data) {
      const row = sheet.addRow(r);
      row.eachCell((cell) => {
        cell.alignment = { vertical: 'top', wrapText: true };
        if (cell.value instanceof Date) {
          cell.numFmt = 'dd mmm yyyy hh:mm';
        }
      });
    }
    widths.forEach((w, idx) => {
      sheet.getColumn(idx + 1).width = w;
    });
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
  };

  styleSheet(
    pw,
    [
      'Permit', 'Type', 'Site', 'Department', 'Area', 'Company', 'Receiver',
      'Start date', 'End date', 'From', 'To', 'Status', 'Receiver confirmed',
      'Issuer', 'Issuer confirmed', 'Area owner', 'Area owner confirmed',
      'Return completed', 'Cancelled by', 'Cancel reason', 'Equipment',
      'Item no.', 'Work description', 'Team members', 'Emergency notes',
      'Isolations (applied / verified / removed of total)', 'Photos',
    ],
    prow,
    [14, 30, 22, 16, 22, 24, 20, 12, 12, 8, 8, 18, 20, 18, 20, 18, 20, 20, 16, 24, 18, 10, 48, 30, 36, 26, 8]
  );

  styleSheet(
    sg,
    ['Permit', 'Step', 'Role', 'Name', 'Email', 'Date and time'],
    srow,
    [14, 16, 14, 24, 30, 22]
  );

  audit(a, 'Permits exported to Excel', `${ids.length} permits`);
  const buffer = await wb.xlsx.writeBuffer();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="permits.xlsx"');
  return res.send(Buffer.from(buffer));
});

// ---------------------------------------------------------------- Frontend serving (Vite dev or dist prod)

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.join(__dirname, 'dist', 'index.html'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(3000, '0.0.0.0', () => {
    console.log('Digital Permit to Work listening on http://0.0.0.0:3000');
  });
}

startServer();
