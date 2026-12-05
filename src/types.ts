export type Role = 'Receiver' | 'Issuer' | 'Area Owner' | 'Administrator' | 'Viewer';

export interface User {
  e: string;
  n: string;
  r: Role;
  d: string[];
  site: string;
  co: string | null;
  phone: string;
  login?: boolean;
  active?: boolean;
  available?: boolean;
  last_login?: string | null;
  recovery?: boolean;
}

export interface SiteDept {
  name: string;
  areas: string[];
}

export interface Site {
  code: string;
  name: string;
  depts: SiteDept[];
}

export interface SignEntry {
  e: string;
  ph?: string;
  outcome?: string;
  hf?: string;
  note?: string;
  reason?: string;
  reviewComment?: string;
  readConfirmed?: boolean;
  role: string;
  name: string;
  ts: string;
  img?: string;
}

export interface DailyUpdate {
  date: string;
  hf: string;
  note: string;
  sg: SignEntry[];
}

export interface LotoStamp {
  name: string;
  e: string;
  ts: string;
}

export interface LotoLine {
  id: string;
  src: string;
  pt: string;
  tag: string;
  by: string;
  ts: string;
  applied?: LotoStamp;
  verified?: LotoStamp;
  removed?: LotoStamp;
}

export interface PhotoMeta {
  id: number;
  stage: 'before' | 'after' | 'other';
  e: string;
  ts: string;
}

export interface PermitDoc {
  name: string;
  type: string;
  data: string;
  ts: string;
  by: string;
}

export interface ReviewNote {
  e: string;
  role: string;
  name: string;
  comment: string;
  decision: string;
  ts: string;
  readConfirmed?: boolean;
}

export interface HandoverSignoff {
  stage: 'pre_work' | 'site_handback';
  by: string;
  name: string;
  role: string;
  note: string;
  typedName: string;
  ts: string;
}

export interface MapPin {
  x: number;
  y: number;
  zoneId?: string;
  zoneLabel?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface Permit {
  id: number;
  no: string;
  kind: string;
  site: string;
  dept: string;
  loc: string;
  mapPin?: MapPin;
  date: string;
  end?: string;
  start: string;
  finish: string;
  name: string;
  company?: string;
  pc?: string;
  eq?: string;
  it?: string;
  desc?: string;
  team?: string[] | string;
  fw?: string;
  em: string;
  by: string;
  issuers?: string[];
  owners?: string[];
  sig: SignEntry[];
  ret: SignEntry[];
  cx?: SignEntry;
  days?: DailyUpdate[];
  op?: { i: number; no: string }[];
  ty?: number[];
  pp?: number[];
  pr?: number[];
  gs?: number[];
  hz?: number[];
  jr?: number[];
  ts?: string;
  gp?: number[];
  po?: string;
  gr?: number[];
  ms?: boolean;
  msr?: string;
  iso?: boolean;
  ise?: number[];
  ism?: number[];
  isp?: number[];
  il?: string;
  ok?: boolean;
  rp?: boolean;
  rj?: string;
  v?: Record<string, any>;
  rams?: Record<string, any>;
  loto?: LotoLine[];
  photos?: PhotoMeta[];
  ramsDocs?: PermitDoc[];
  toolboxDocs?: PermitDoc[];
  reviewNotes?: ReviewNote[];
  workflowState?: '' | 'correction' | 'clarification' | 'resubmitted';
  workflowRequest?: {
    decision: string;
    comment: string;
    by: string;
    name: string;
    role: string;
    ts: string;
  } | null;
  workflowResponse?: {
    e: string;
    name: string;
    comment: string;
    ts: string;
  } | null;
  suspension?: {
    active: boolean;
    reason: string;
    by: string;
    name: string;
    role: string;
    since: string;
    resumedAt?: string;
    resumedBy?: string;
    resumeName?: string;
    resumeNote?: string;
  };
  suspensionHistory?: any[];
  workCompletion?: {
    by: string;
    name: string;
    role: string;
    note: string;
    ts: string;
  };
  closureVerification?: {
    by: string;
    name: string;
    role: string;
    note: string;
    ts: string;
  };
  handoverSignoffs?: HandoverSignoff[];
  localAudit?: any[];
  clash?: { no: string; level: string; why: string }[];
  cl?: string[];
  tok?: string;
  editedAt?: string;
  editedBy?: string;
}

export interface Note {
  id: number;
  to: string;
  sub: string;
  pid: number;
  ts: string;
  rd: boolean;
  priority?: 'critical' | 'high' | 'normal';
  category?: 'lifecycle' | 'approval' | 'expiry' | 'general';
}

export interface DraftMeta {
  kind: string;
  updated: string;
  pct: number | null;
}

export interface ActivityItem {
  id: number;
  no: string;
  kind: string;
  site: string;
  dept: string;
  loc: string;
  date: string;
  end: string;
  start: string;
  finish: string;
  sl: number;
  cl: string[];
}

export interface AuditEntry {
  ts: string;
  actor: string;
  action: string;
  detail: string;
}

export interface EscalationSettings {
  approval_reminder_minutes: number;
  approval_escalation_minutes: number;
  approval_urgent_minutes: number;
  closure_escalation_hours: number;
  closure_urgent_hours: number;
}

export type AppView =
  | 'list'
  | 'queue'
  | 'live'
  | 'dash'
  | 'contacts'
  | 'new'
  | 'edit'
  | 'card'
  | 'inbox'
  | 'a_over'
  | 'a_live'
  | 'a_acc'
  | 'a_str'
  | 'a_types'
  | 'a_per'
  | 'a_log'
  | 'a_set';

export interface AppStateResponse {
  build: string;
  me: User | null;
  setup?: boolean;
  users?: User[];
  drafts?: DraftMeta[];
  activity?: ActivityItem[];
  sites?: Site[];
  notice?: string;
  email_mode?: 'file' | 'smtp';
  permit_types?: string[];
  rams_enabled?: boolean;
  toolbox_enabled?: boolean;
  batch_kinds?: string[];
  demo?: boolean;
  permits?: Permit[];
  notes?: Note[];
  base?: string;
}
