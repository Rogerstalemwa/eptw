import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  CFG,
  GAS,
  GASI,
  GP,
  GR,
  HZ,
  IE,
  IG,
  IGP,
  IGR,
  IH,
  IJ,
  IM,
  IP,
  IPR,
  IR,
  ISE,
  ISM,
  ISP,
  IT,
  JR,
  KN,
  OPS,
  PPE,
  PREC,
  TYPES,
} from '../data/permitConfig';
import type { ActivityItem, DraftMeta, MapPin, Permit, SignEntry, Site, User } from '../types';
import {
  apiR,
  areasOfDept,
  clashes,
  clsOf,
  deptsOfSite,
  dKey,
  dkind,
  dTime,
  getSessionId,
  rmGet,
  rmSet,
  today,
} from '../utils/permitHelpers';
import { SafetyIcon } from './Icons';
import { buildInitialRamsData, cleanRamsForSave, RamsForm } from './RamsForm';
import type { SignRequest } from './SignModal';
import { SiteMap } from './SiteMap';

export interface NewPermitFormHandle {
  leave: (discard?: boolean) => Promise<void>;
}

interface ValidationErrorItem {
  m: string;
  el: HTMLElement[];
  cleared?: boolean;
}

const DMIN = 60;

export const NewPermitForm = React.forwardRef<
  NewPermitFormHandle,
  {
    kind: string;
    me: User;
    sites: Site[];
    users: User[];
    activity: ActivityItem[];
    enabledTypes: string[];
    ramsEnabled: boolean;
    onAlert: (message: string) => Promise<void>;
    onConfirm: (message: string) => Promise<boolean>;
    onRequestSign: (req: SignRequest) => void;
    onDraftMetaChange: (kind: string, updatedIso: string | null, pct?: number | null) => void;
    onPermitSubmitted: (permit: Permit, extraNotes: { to: string; sub: string }[]) => Promise<void> | void;
    onLeaveComplete: () => void;
  }
>(function NewPermitForm(
  {
    kind,
    me,
    sites,
    users,
    activity,
    enabledTypes,
    ramsEnabled,
    onAlert,
    onConfirm,
    onRequestSign,
    onDraftMetaChange,
    onPermitSubmitted,
    onLeaveComplete,
  },
  ref
) {
  const isGW = kind === 'GW';
  const isHW = kind === 'HW';
  const cfg = CFG[kind];

  const [site, setSite] = useState('');
  const [dept, setDept] = useState('');
  const [loc, setLoc] = useState('');
  const [mapPin, setMapPin] = useState<MapPin | null>(null);
  const [showPinMap, setShowPinMap] = useState(false);
  const [eq, setEq] = useState('');
  const [it, setIt] = useState('');
  const [dt, setDt] = useState(today());
  const [ed, setEd] = useState(today());
  const [start, setStart] = useState('08:00');
  const [finish, setFinish] = useState('17:00');
  const [name, setName] = useState(me.n || '');
  const [company, setCompany] = useState(me.co || '');
  const [desc, setDesc] = useState('');
  const [team, setTeam] = useState<string[]>([]);
  const [em, setEm] = useState('');

  // Recipients (issuers / owners)
  const [selIssuers, setSelIssuers] = useState<string[]>([]);
  const [selOwners, setSelOwners] = useState<string[]>([]);

  // Other permits
  const [ops, setOps] = useState<Record<number, { checked: boolean; no: string }>>({});

  // GW fields
  const [ms, setMs] = useState(false);
  const [gwHz, setGwHz] = useState<number[]>([]);
  const [jr, setJr] = useState<number[]>([]);
  const [ts, setTs] = useState('');
  const [pc, setPc] = useState('');
  const [gp, setGp] = useState<number[]>([]);
  const [po, setPo] = useState('');
  const [gr, setGr] = useState<number[]>([]);
  const [iso, setIso] = useState(false);
  const [ise, setIse] = useState<number[]>([]);
  const [ism, setIsm] = useState<number[]>([]);
  const [isp, setIsp] = useState<number[]>([]);
  const [il, setIl] = useState('');
  const [ie, setIe] = useState(false);
  const [rp, setRp] = useState(false);
  const [rj, setRj] = useState('');

  // HW fields
  const [ty, setTy] = useState<number[]>([]);
  const [pp, setPp] = useState<number[]>([]);
  const [pr, setPr] = useState<number[]>([]);
  const [gs, setGs] = useState<number[]>([]);
  const [fw, setFw] = useState('');

  // CFG fields
  const [cfgChks, setCfgChks] = useState<Record<string, number[]>>({});
  const [cfgYn, setCfgYn] = useState<Record<string, { a: string; n: string }[]>>({});
  const [cfgRadio, setCfgRadio] = useState<Record<string, number>>({});
  const [cfgGrid, setCfgGrid] = useState<Record<string, string[][]>>({});
  const [cfgIso, setCfgIso] = useState<Record<string, { on: boolean; by: string; m: string }[]>>({});
  const [cfgText, setCfgText] = useState<Record<string, string>>({});

  // RAMS v2
  const [ramsData, setRamsData] = useState<Record<string, any>>(() =>
    buildInitialRamsData(undefined, sites, me)
  );

  // Draft & errors
  const [draftMsg, setDraftMsg] = useState('');
  const [draftReady, setDraftReady] = useState(false);
  const [errors, setErrors] = useState<ValidationErrorItem[]>([]);
  const [badIndex, setBadIndex] = useState(0);

  const formRootRef = useRef<HTMLDivElement>(null);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyFlagRef = useRef(0);
  const draftReadyRef = useRef(false);

  // Dept users matching current site & dept
  const deptIssuers = useMemo(
    () =>
      site && dept
        ? users.filter((u) => u.r === 'Issuer' && u.site === site && (u.d || []).includes(dept))
        : [],
    [users, site, dept]
  );
  const deptOwners = useMemo(
    () =>
      site && dept
        ? users.filter((u) => u.r === 'Area Owner' && u.site === site && (u.d || []).includes(dept))
        : [],
    [users, site, dept]
  );

  // Auto-select available issuers/owners when site/dept/date changes (unless restoring draft)
  const skipNextAutoSelectRef = useRef(false);
  useEffect(() => {
    if (skipNextAutoSelectRef.current) {
      skipNextAutoSelectRef.current = false;
      return;
    }
    if (!site || !dept) {
      setSelIssuers([]);
      setSelOwners([]);
      return;
    }
    const isToday = dt === today();
    const avI = isToday && deptIssuers.some((u) => u.available);
    const avO = isToday && deptOwners.some((u) => u.available);
    setSelIssuers(deptIssuers.filter((u) => !avI || u.available).map((u) => u.e));
    setSelOwners(deptOwners.filter((u) => !avO || u.available).map((u) => u.e));
  }, [site, dept, dt, deptIssuers.length, deptOwners.length]);

  // Live clash query
  const liveClashes = useMemo(() => {
    if (!dept || !loc || !start || !finish || finish <= start) return [];
    const selectedOps = Object.entries(ops)
      .filter(([, val]) => val.checked)
      .map(([i]) => ({ i: Number(i) }));
    const q = {
      id: 0,
      kind,
      site,
      dept,
      loc,
      date: dt,
      end: isGW ? ed || dt : dt,
      start,
      finish,
      jr: isGW ? jr : undefined,
      op: isGW ? selectedOps : undefined,
    };
    return clashes(q, activity);
  }, [kind, site, dept, loc, dt, ed, start, finish, isGW, jr, ops, activity]);

  const deptsList = useMemo(() => (site ? deptsOfSite(sites, site) : []), [sites, site]);
  const areasList = useMemo(
    () => (site && dept ? areasOfDept(sites, site, dept) : []),
    [sites, site, dept]
  );

  const toggleArr = (arr: number[], idx: number, setter: React.Dispatch<React.SetStateAction<number[]>>) => {
    setter(arr.includes(idx) ? arr.filter((x) => x !== idx) : [...arr, idx]);
  };

  const toggleCfgChk = (k: string, idx: number) => {
    setCfgChks((prev) => {
      const cur = prev[k] || [];
      return {
        ...prev,
        [k]: cur.includes(idx) ? cur.filter((x) => x !== idx) : [...cur, idx],
      };
    });
  };

  // Draft serialization
  const captureDraft = () => {
    const v: Record<string, any> = {
      st: site,
      dp: dept,
      loc,
      eq,
      it,
      dt,
      ed,
      s: start,
      f: finish,
      nm: name,
      co: company,
      ds: desc,
      em,
      mq: ms,
      ts,
      pc,
      po,
      iso,
      il,
      ie,
      rp,
      rj,
      fw,
    };
    Object.entries(ops).forEach(([idx, val]) => {
      v[`on${idx}`] = val.no;
    });
    if (cfg) {
      cfg.s.forEach((sec) => {
        if (sec.ty === 'yn') {
          const rows = cfgYn[sec.k] || [];
          sec.a?.forEach((_, i) => {
            if (rows[i]?.n) v[`c_${sec.k}_a${i}`] = rows[i].n;
          });
        } else if (sec.ty === 'grid') {
          const rows = cfgGrid[sec.k] || [];
          sec.rows?.forEach((_, i) => {
            sec.cols?.forEach((_, j) => {
              if (rows[i]?.[j]) v[`c_${sec.k}_${i}_${j}`] = rows[i][j];
            });
          });
        } else if (sec.ty === 'iso') {
          const rows = cfgIso[sec.k] || [];
          sec.a?.forEach((_, i) => {
            v[`c_${sec.k}_${i}`] = Boolean(rows[i]?.on);
            if (rows[i]?.by) v[`c_${sec.k}_by${i}`] = rows[i].by;
            if (rows[i]?.m) v[`c_${sec.k}_m${i}`] = rows[i].m;
          });
        } else if (sec.ty === 'area' || sec.ty === 'text') {
          if (cfgText[sec.k]) v[`c_${sec.k}`] = cfgText[sec.k];
        }
      });
    }

    const n: Record<string, string[]> = {
      op: Object.entries(ops)
        .filter(([, val]) => val.checked)
        .map(([idx]) => idx),
    };
    if (isGW) {
      n.hz = gwHz.map(String);
      n.jr = jr.map(String);
      n.gp = gp.map(String);
      n.gr = gr.map(String);
      n.ise = ise.map(String);
      n.ism = ism.map(String);
      n.isp = isp.map(String);
    } else if (isHW) {
      n.ty = ty.map(String);
      n.pp = pp.map(String);
      n.pr = pr.map(String);
      n.gs = gs.map(String);
    } else if (cfg) {
      cfg.s.forEach((sec) => {
        if (sec.ty === 'chk') {
          n[sec.k] = (cfgChks[sec.k] || []).map(String);
        } else if (sec.ty === 'yn') {
          const rows = cfgYn[sec.k] || [];
          sec.a?.forEach((_, i) => {
            n[`c_${sec.k}_${i}`] = rows[i]?.a ? [rows[i].a] : [];
          });
        } else if (sec.ty === 'radio') {
          const rVal = cfgRadio[sec.k];
          n[`c_${sec.k}`] = rVal !== undefined && rVal >= 0 ? [String(rVal)] : [];
        }
      });
    }

    return {
      kind,
      v,
      n,
      team,
      mapPin,
      rams: ramsEnabled ? ramsData : null,
    };
  };

  const applyDraft = (d: any) => {
    if (!d || d.kind !== kind) return;
    const v = d.v || {};
    const n = d.n || {};
    if (v.st) setSite(v.st);
    if (v.dp) {
      skipNextAutoSelectRef.current = true;
      setDept(v.dp);
    }
    if (v.loc) setLoc(v.loc);
    if (d.mapPin && typeof d.mapPin.x === 'number' && typeof d.mapPin.y === 'number') {
      setMapPin(d.mapPin);
    }
    if (v.eq !== undefined) setEq(v.eq);
    if (v.it !== undefined) setIt(v.it);
    if (v.dt && v.dt >= today()) setDt(v.dt);
    if (v.ed && v.ed >= today()) setEd(v.ed);
    if (v.s) setStart(v.s);
    if (v.f) setFinish(v.f);
    if (v.nm !== undefined) setName(v.nm);
    if (v.co !== undefined) setCompany(v.co);
    if (v.ds !== undefined) setDesc(v.ds);
    if (v.em !== undefined) setEm(v.em);
    if (v.mq !== undefined) setMs(Boolean(v.mq));
    if (v.ts !== undefined) setTs(v.ts);
    if (v.pc !== undefined) setPc(v.pc);
    if (v.po !== undefined) setPo(v.po);
    if (v.iso !== undefined) setIso(Boolean(v.iso));
    if (v.il !== undefined) setIl(v.il);
    if (v.ie !== undefined) setIe(Boolean(v.ie));
    if (v.rp !== undefined) setRp(Boolean(v.rp));
    if (v.rj !== undefined) setRj(v.rj);
    if (v.fw !== undefined) setFw(v.fw);

    const opSel = (n.op || []).map(Number);
    const nextOps: Record<number, { checked: boolean; no: string }> = {};
    OPS.forEach((_, idx) => {
      const checked = opSel.includes(idx);
      const no = v[`on${idx}`] || '';
      if (checked || no) nextOps[idx] = { checked, no };
    });
    setOps(nextOps);

    if (Array.isArray(d.team)) setTeam(d.team);
    if (d.rams && d.rams.v) setRamsData(buildInitialRamsData(d.rams, sites, me));

    if (isGW) {
      if (n.hz) setGwHz(n.hz.map(Number));
      if (n.jr) setJr(n.jr.map(Number));
      if (n.gp) setGp(n.gp.map(Number));
      if (n.gr) setGr(n.gr.map(Number));
      if (n.ise) setIse(n.ise.map(Number));
      if (n.ism) setIsm(n.ism.map(Number));
      if (n.isp) setIsp(n.isp.map(Number));
    } else if (isHW) {
      if (n.ty) setTy(n.ty.map(Number));
      if (n.pp) setPp(n.pp.map(Number));
      if (n.pr) setPr(n.pr.map(Number));
      if (n.gs) setGs(n.gs.map(Number));
    } else if (cfg) {
      const nc: Record<string, number[]> = {};
      const ny: Record<string, { a: string; n: string }[]> = {};
      const nr: Record<string, number> = {};
      const ng: Record<string, string[][]> = {};
      const ni: Record<string, { on: boolean; by: string; m: string }[]> = {};
      const nt: Record<string, string> = {};
      cfg.s.forEach((sec) => {
        if (sec.ty === 'chk' && n[sec.k]) nc[sec.k] = n[sec.k].map(Number);
        else if (sec.ty === 'yn' && sec.a) {
          ny[sec.k] = sec.a.map((_, i) => ({
            a: (n[`c_${sec.k}_${i}`] || [])[0] || '',
            n: v[`c_${sec.k}_a${i}`] || '',
          }));
        } else if (sec.ty === 'radio' && n[`c_${sec.k}`]?.length) {
          nr[sec.k] = Number(n[`c_${sec.k}`][0]);
        } else if (sec.ty === 'grid' && sec.rows && sec.cols) {
          ng[sec.k] = sec.rows.map((_, i) =>
            sec.cols!.map((_, j) => v[`c_${sec.k}_${i}_${j}`] || '')
          );
        } else if (sec.ty === 'iso' && sec.a) {
          ni[sec.k] = sec.a.map((_, i) => ({
            on: Boolean(v[`c_${sec.k}_${i}`]),
            by: v[`c_${sec.k}_by${i}`] || '',
            m: v[`c_${sec.k}_m${i}`] || '',
          }));
        } else if (v[`c_${sec.k}`] !== undefined) {
          nt[sec.k] = v[`c_${sec.k}`];
        }
      });
      setCfgChks(nc);
      setCfgYn(ny);
      setCfgRadio(nr);
      setCfgGrid(ng);
      setCfgIso(ni);
      setCfgText(nt);
    }
  };

  const computeProgressPct = (): number => {
    const a = formRootRef.current;
    if (!a) return 0;
    let tr = 0;
    let fr = 0;
    let ta = 0;
    let fa = 0;
    const seen: Record<string, number> = {};

    // site, dept, loc
    [site, dept, loc].forEach((val) => {
      tr++;
      ta++;
      if (val) {
        fr++;
        fa++;
      }
    });

    const baseVals: Record<string, string> = {
      nm: me.n || '',
      co: me.co || '',
    };

    a.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
      'input,textarea,select'
    ).forEach((e) => {
      if (
        !e.offsetParent ||
        e.closest('#ramsBlock,#draftbar,#formbar,.formbar') ||
        e.classList.contains('tmn') ||
        ['file', 'password', 'hidden', 'date', 'time', 'submit', 'button'].includes(e.type)
      )
        return;
      const w = e.closest('label') || e.parentElement;
      const rq = Boolean(w && w.querySelector('.wr'));
      if (e.type === 'checkbox' || e.type === 'radio') {
        if (e.name && (e.name === 'isu' || e.name === 'own')) return;
        if (e.name) {
          if (!seen[e.name]) {
            seen[e.name] = 1;
            ta++;
            if (
              Array.from(a.querySelectorAll<HTMLInputElement>(`input[name="${e.name}"]`)).some(
                (x) => x.checked
              )
            )
              fa++;
          }
        } else if (e.id) {
          ta++;
          if ((e as HTMLInputElement).checked) fa++;
        }
        if (rq) {
          tr++;
          if ((e as HTMLInputElement).checked) fr++;
        }
        return;
      }
      ta++;
      const def = e.dataset.draftBase ?? '';
      const ok = Boolean(e.value.trim()) && e.value !== def;
      if (ok) fa++;
      if (rq) {
        tr++;
        if (ok) fr++;
      }
    });
    if (team.length) {
      const ok = team.some((x) => x.trim());
      tr++;
      ta++;
      if (ok) {
        fr++;
        fa++;
      }
    }
    const useReq = tr >= 5;
    const t = useReq ? tr : ta;
    const f = useReq ? fr : fa;
    return t ? Math.round((f / t) * 100) : 0;
  };

  const dropDraft = (k: string) => {
    if (!k) return;
    rmSet(dKey(me.e, k), '');
    onDraftMetaChange(k, null);
    if (me.r === 'Receiver') {
      const sid = getSessionId();
      fetch('/api/draft', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(sid ? { 'X-PTW-Session': sid } : {}),
        },
        body: JSON.stringify({ kind: k, delete: true }),
        keepalive: true,
      }).catch(() => {});
    }
  };

  const saveDraft = (now = false) => {
    if (me.r !== 'Receiver' || !draftReadyRef.current) return;
    const pct = computeProgressPct();
    if (pct < DMIN) {
      if (rmGet(dKey(me.e, kind))) dropDraft(kind);
      return;
    }
    const d = { ...captureDraft(), pct };
    const tsNow = Date.now();
    try {
      localStorage.setItem(dKey(me.e, kind), JSON.stringify({ ts: tsNow, data: d }));
    } catch {
      // ignore
    }
    const sid = getSessionId();
    const body = JSON.stringify({ kind, data: d });
    fetch('/api/draft', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(sid ? { 'X-PTW-Session': sid } : {}),
      },
      body,
      keepalive: true,
    })
      .then((r) => r.json())
      .then((j) => {
        if (!now && j && j.ok) {
          onDraftMetaChange(kind, new Date(tsNow).toISOString(), pct);
          setDraftMsg(`Draft saved ${dTime(tsNow)}. You can continue it on any device.`);
        } else if (!now) {
          setDraftMsg('Saved on this device only.');
        }
      })
      .catch(() => {
        if (!now) setDraftMsg('Offline. Saved on this device only; it will sync when you edit again.');
      });
  };

  // Initial draft load on mount
  useEffect(() => {
    let active = true;
    draftReadyRef.current = false;
    setDraftReady(false);
    (async () => {
      if (me.r !== 'Receiver') return;
      let rec: { ts: number; data: any } | null = null;
      let locRec: { ts: number; data: any } | null = null;
      try {
        const sid = getSessionId();
        const r = await fetch('/api/draft?kind=' + encodeURIComponent(kind), {
          headers: sid ? { 'X-PTW-Session': sid } : {},
          credentials: 'same-origin',
        });
        const j = await r.json();
        if (j && j.draft) rec = { ts: Date.parse(j.draft.updated), data: j.draft.data };
      } catch {
        // ignore
      }
      try {
        locRec = JSON.parse(localStorage.getItem(dKey(me.e, kind)) || 'null');
      } catch {
        // ignore
      }
      if (locRec && locRec.data && (!rec || locRec.ts > rec.ts + 2000)) rec = locRec;
      if (!active) return;
      if (rec && rec.data && !(typeof rec.data.pct === 'number' && rec.data.pct < DMIN)) {
        applyDraft(rec.data);
        setDraftMsg(`Draft restored from ${dTime(rec.ts)}. Your changes keep saving automatically.`);
      }
      setTimeout(() => {
        if (active) {
          draftReadyRef.current = true;
          setDraftReady(true);
        }
      }, 700);
    })();
    return () => {
      active = false;
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [kind]);

  // Debounce save whenever form inputs change
  useEffect(() => {
    if (!draftReadyRef.current) return;
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      saveDraft(false);
    }, 1200);
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, [
    dirtyFlagRef.current,
    site,
    dept,
    loc,
    eq,
    it,
    dt,
    ed,
    start,
    finish,
    name,
    company,
    desc,
    team,
    em,
    ops,
    ms,
    gwHz,
    jr,
    ts,
    pc,
    gp,
    po,
    gr,
    iso,
    ise,
    ism,
    isp,
    il,
    ie,
    rp,
    rj,
    ty,
    pp,
    pr,
    gs,
    fw,
    cfgChks,
    cfgYn,
    cfgRadio,
    cfgGrid,
    cfgIso,
    cfgText,
    ramsData,
  ]);

  // Flush on page visibility hidden / pagehide
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
        saveDraft(true);
      }
    };
    const onHide = () => saveDraft(true);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', onHide);
    };
  });

  useImperativeHandle(ref, () => ({
    leave: async (discard = false) => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
      if (discard) {
        const ok = await onConfirm('Discard this draft and leave the form?');
        if (!ok) return;
        dropDraft(kind);
      } else {
        saveDraft(true);
      }
      onLeaveComplete();
    },
  }));

  const handleDiscardDraft = async () => {
    const ok = await onConfirm('Discard this draft and start the form again?');
    if (!ok) return;
    dropDraft(kind);
    draftReadyRef.current = false;
    setDraftMsg('');
    setSite('');
    setDept('');
    setLoc('');
    setEq('');
    setIt('');
    setDt(today());
    setEd(today());
    setStart('08:00');
    setFinish('17:00');
    setName(me.n || '');
    setCompany(me.co || '');
    setDesc('');
    setTeam([]);
    setEm('');
    setOps({});
    setMs(false);
    setGwHz([]);
    setJr([]);
    setTs('');
    setPc('');
    setGp([]);
    setPo('');
    setGr([]);
    setIso(false);
    setIse([]);
    setIsm([]);
    setIsp([]);
    setIl('');
    setIe(false);
    setRp(false);
    setRj('');
    setTy([]);
    setPp([]);
    setPr([]);
    setGs([]);
    setFw('');
    setCfgChks({});
    setCfgYn({});
    setCfgRadio({});
    setCfgGrid({});
    setCfgIso({});
    setCfgText({});
    setRamsData(buildInitialRamsData(undefined, sites, me));
    setErrors([]);
    document.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad'));
    setTimeout(() => {
      draftReadyRef.current = true;
    }, 700);
  };

  // Clear .bad highlight when interacting with marked element
  useEffect(() => {
    const root = formRootRef.current;
    if (!root) return;
    const clearBad = (ev: Event) => {
      const t = ev.target as HTMLElement | null;
      if (!t || !t.closest) return;
      if (ev.type === 'click' && !t.closest('.chip,label,summary')) return;
      const b = t.closest('.bad');
      if (b) {
        b.classList.remove('bad');
        setErrors((prev) =>
          prev.map((item) => ({
            ...item,
            cleared: item.el.length > 0 && item.el.every((x) => !x.classList.contains('bad')),
          }))
        );
      }
    };
    root.addEventListener('input', clearBad);
    root.addEventListener('change', clearBad);
    root.addEventListener('click', clearBad);
    return () => {
      root.removeEventListener('input', clearBad);
      root.removeEventListener('change', clearBad);
      root.removeEventListener('click', clearBad);
    };
  }, []);

  const goToEl = (el: HTMLElement | undefined) => {
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const f = el.matches('input,textarea,select')
      ? el
      : el.querySelector<HTMLElement>('input:not([type=hidden]),textarea,select');
    if (f && f.focus) {
      setTimeout(() => f.focus({ preventScroll: true }), 350);
    }
  };

  const triggerShowErrors = (
    rawList: { m: string; sel: string | (() => (HTMLElement | null | undefined)[]) }[]
  ) => {
    const root = formRootRef.current;
    if (!root) return;
    root.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad'));
    const mkEl = (el: Element): HTMLElement => {
      const inp = el as HTMLInputElement;
      if (inp.type === 'checkbox' || inp.type === 'radio') {
        return (el.closest('label') as HTMLElement) || (el as HTMLElement);
      }
      return el as HTMLElement;
    };
    const resolved: ValidationErrorItem[] = rawList.map((o) => {
      let arr: (HTMLElement | null | undefined)[] = [];
      try {
        arr =
          typeof o.sel === 'function'
            ? o.sel()
            : Array.from(root.querySelectorAll<HTMLElement>(o.sel));
      } catch {
        arr = [];
      }
      const targets = arr
        .filter((x): x is HTMLElement => Boolean(x))
        .map(mkEl)
        .filter((x) => !x.closest('[hidden]'));
      targets.forEach((x) => x.classList.add('bad'));
      return { m: o.m, el: targets, cleared: false };
    });
    const sortedBad = Array.from(new Set(resolved.flatMap((x) => x.el))).sort((a, b) =>
      a.compareDocumentPosition(b) & 4 ? -1 : 1
    );
    setErrors(resolved);
    setBadIndex(0);
    if (sortedBad[0]) goToEl(sortedBad[0]);
  };

  const remainingBadEls = () => {
    const root = formRootRef.current;
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLElement>('.bad')).sort((a, b) =>
      a.compareDocumentPosition(b) & 4 ? -1 : 1
    );
  };

  const nextBad = () => {
    const els = remainingBadEls();
    if (!els.length) return;
    const nextIdx = (badIndex + 1) % els.length;
    setBadIndex(nextIdx);
    goToEl(els[nextIdx]);
  };

  const submitPermit = async () => {
    if (!enabledTypes.includes(kind)) {
      await onAlert(
        `${
          isGW
            ? 'General Work permits'
            : isHW
              ? 'Hot Works permits'
              : 'This permit type'
        } are currently disabled by the administrator. Refresh the page or contact the administrator.`
      );
      return;
    }

    const root = formRootRef.current;
    if (!root) return;
    const errList: { m: string; sel: string | (() => (HTMLElement | null | undefined)[]) }[] = [];
    const bad = (m: string, sel: string | (() => (HTMLElement | null | undefined)[])) =>
      errList.push({ m, sel });
    const reqL = (n: string, A: string[]) =>
      Array.from(root.querySelectorAll<HTMLInputElement>(`input[name="${n}"]`)).filter(
        (x, i) => A[i] && A[i].endsWith('*') && !x.checked
      );

    const chosenOps = Object.entries(ops)
      .filter(([, val]) => val.checked)
      .map(([idx, val]) => ({ i: Number(idx), no: val.no.trim() }));

    if (!site) bad('Choose the site.', '#stb');
    else if (!dept) bad('Choose the department.', '#dpb');
    else if (!loc) bad('Choose the job location.', '#locb');

    if (dept && (!selIssuers.length || !selOwners.length)) {
      bad('Select at least one issuer and one area owner who are at work that day.', '#rt');
    }

    liveClashes
      .filter((x) => x.level === 'danger')
      .forEach((x) =>
        bad(
          `Clash with ${x.a.no} (${dkind(x.a.kind)}) in the same area and time. ${x.why} Choose another time or area.`,
          '#locb,#s,#f'
        )
      );

    if (!name.trim()) bad('Enter the receiver name.', '#nm');

    const miss = (A: string[], a: number[]) =>
      A.filter((x, i) => x.endsWith('*') && !a.includes(i)).length;

    let builtPermit: Omit<Permit, 'id' | 'no' | 'sig' | 'ret'>;

    if (isGW) {
      if (desc.trim().length < 10) bad('Describe the job.', '#ds');
      if (!ms) bad('Tick that the method statement / JSA is attached.', '#mq');
      if (!gwHz.length) {
        bad('Pick at least one type of hazard.', () => [
          root.querySelector<HTMLElement>('input[name="hz"]')?.closest('.c') as HTMLElement,
        ]);
      }
      if (!dt || !ed || dt < today()) bad('The start date cannot be in the past.', '#dt');
      else if (ed < dt) bad('The end date must not be before the start date.', '#ed');
      else if ((new Date(ed).getTime() - new Date(dt).getTime()) / 864e5 > 6) {
        bad('A general work permit lasts 7 days at most.', '#ed');
      }
      if (!start || !finish || start < '07:00' || finish > '19:00') {
        bad('Daily times must stay between 07:00 and 19:00.', '#s,#f');
      } else if (finish <= start) {
        bad('Finish time must be after start time.', '#f');
      }
      if (dt === today() && finish <= new Date().toTimeString().slice(0, 5)) {
        bad("Today's working window has already passed.", '#f');
      }
      chosenOps
        .filter((o) => !o.no)
        .forEach((o) => bad(`Enter the serial number for the ${OPS[o.i]}.`, `#on${o.i}`));
      if (jr.includes(0) && !chosenOps.some((o) => o.i === 7)) {
        bad(
          'Hot works are ticked, so tick the Hot work permit and enter its serial number.',
          'input[name="op"][value="7"],input[name="jr"][value="0"]'
        );
      }
      if (jr.includes(8) && !ts.trim()) {
        bad('Specify the temporary services.', '#ts,input[name="jr"][value="8"]');
      }
      const msCount = miss(JR, jr) + miss(GP, gp) + miss(GR, gr);
      if (msCount) {
        bad(
          `${msCount} required item(s) are not ticked in job requirements, PPE or precautions.`,
          () => [...reqL('jr', JR), ...reqL('gp', GP), ...reqL('gr', GR)]
        );
      }
      if (iso && (!ise.length || !ie)) {
        bad(
          'For isolations, pick the hazardous energy and confirm all isolations are proved effective.',
          () => [root.querySelector<HTMLElement>('#iso')?.closest('.c') as HTMLElement]
        );
      }
      if (!rp && !rj.trim()) bad('The rescue plan is not attached, so enter a justification.', '#rj');
      if (!em.trim()) bad('Enter the emergency response notes.', '#em');

      builtPermit = {
        kind: 'GW',
        site,
        dept,
        loc,
        ...(mapPin ? { mapPin } : {}),
        eq: eq.trim(),
        it: it.trim(),
        date: dt,
        end: ed,
        start,
        finish,
        name: name.trim(),
        company: company.trim(),
        desc: desc.trim(),
        ms,
        team: team.map((x) => x.trim()).filter(Boolean),
        hz: gwHz,
        jr,
        ts: ts.trim(),
        pc: pc.trim(),
        gp,
        po: po.trim(),
        gr,
        iso,
        ise,
        ism,
        isp,
        il: il.trim(),
        ok: ie,
        rp,
        rj: rj.trim(),
        em: em.trim(),
        op: chosenOps,
        by: me.e,
        issuers: selIssuers,
        owners: selOwners,
        days: [],
        ...(ramsEnabled ? { rams: cleanRamsForSave(ramsData) } : {}),
      };
    } else if (isHW) {
      if (desc.trim().length < 10) bad('Describe the hot works.', '#ds');
      if (!ty.length) {
        bad('Tick at least one type of work.', () => [
          root.querySelector<HTMLElement>('input[name="ty"]')?.closest('.c') as HTMLElement,
        ]);
      }
      if (dt < today()) bad('The date cannot be in the past.', '#dt');
      if (!start || !finish || start < '07:00' || finish > '19:00') {
        bad('Hot works are valid strictly between 07:00 and 19:00.', '#s,#f');
      } else if (finish <= start) {
        bad('Finish time must be after start time.', '#f');
      }
      if (dt === today() && finish <= new Date().toTimeString().slice(0, 5)) {
        bad('This permit window has already passed today.', '#f');
      }
      chosenOps
        .filter((o) => !o.no)
        .forEach((o) => bad(`Enter the serial number for the ${OPS[o.i]}.`, `#on${o.i}`));
      if (!fw.trim()) bad('Name the hot work watch.', '#fw');
      const missPr = miss(PREC, pr);
      if (missPr) bad(`${missPr} required precaution(s) are not ticked.`, () => reqL('pr', PREC));
      if (ty.includes(GASI) && gs.length < GAS.length) {
        bad('Complete the gas welding equipment checklist.', '#gsb');
      }
      if (!em.trim()) bad('Enter the emergency response notes.', '#em');

      builtPermit = {
        kind: 'HW',
        site,
        dept,
        date: dt,
        start,
        finish,
        loc,
        ...(mapPin ? { mapPin } : {}),
        name: name.trim(),
        company: company.trim(),
        eq: eq.trim(),
        desc: desc.trim(),
        team: team.map((x) => x.trim()).filter(Boolean),
        fw: fw.trim(),
        em: em.trim(),
        ty,
        pp,
        pr,
        gs,
        op: chosenOps,
        by: me.e,
        issuers: selIssuers,
        owners: selOwners,
        ...(ramsEnabled ? { rams: cleanRamsForSave(ramsData) } : {}),
      };
    } else {
      // CFG form
      const v: Record<string, any> = {};
      cfg.s.forEach((sec) => {
        if (sec.if && !(cfgChks[sec.if] || []).length) return;
        if (sec.ty === 'chk') {
          const picked = cfgChks[sec.k] || [];
          v[sec.k] = picked;
          if (sec.min && !picked.length) {
            bad(`Pick at least one in “${sec.t}”.`, () => [
              root.querySelector<HTMLElement>(`input[name="${sec.k}"]`)?.closest('.c') as HTMLElement,
            ]);
          }
          const m = (sec.a || []).filter((a, i) => a.endsWith('*') && !picked.includes(i)).length;
          if (m) bad(`${m} required item(s) not ticked in “${sec.t}”.`, () => reqL(sec.k, sec.a || []));
        } else if (sec.ty === 'yn') {
          const rows = cfgYn[sec.k] || [];
          const res = (sec.a || []).map((_, i) => ({
            a: rows[i]?.a || '',
            n: sec.act ? (rows[i]?.n || '').trim() : '',
          }));
          v[sec.k] = res;
          if (res.some((r) => !r.a)) {
            bad(`Answer every question in “${sec.t}”.`, () =>
              (sec.a || [])
                .map((_, i) => ({
                  el: root.querySelector<HTMLElement>(`input[name="c_${sec.k}_${i}"]`),
                  answered: Boolean(res[i]?.a),
                }))
                .filter((x) => !x.answered && x.el)
                .map((x) => x.el!.closest('div')?.parentElement as HTMLElement)
            );
          }
        } else if (sec.ty === 'radio') {
          const val = cfgRadio[sec.k] ?? -1;
          v[sec.k] = val;
          if (sec.req && val < 0) {
            bad(`Choose an option for “${sec.t}”.`, () => [
              root.querySelector<HTMLElement>(`input[name="c_${sec.k}"]`)?.closest('.c') as HTMLElement,
            ]);
          }
        } else if (sec.ty === 'note') {
          // no-op
        } else if (sec.ty === 'grid') {
          const gridRows = cfgGrid[sec.k] || [];
          const parsed: (number | '')[][] = (sec.rows || []).map((_, i) =>
            (sec.cols || []).map((__, j) => {
              const t = (gridRows[i]?.[j] ?? '').trim();
              return t === '' ? '' : Number(t);
            })
          );
          v[sec.k] = parsed;
          const emp: string[] = [];
          (sec.rows || []).forEach((r, i) => {
            (sec.cols || []).forEach((c, j) => {
              const val = parsed[i][j];
              const elSel = `#c_${sec.k}_${i}_${j}`;
              if (val === '') emp.push(elSel);
              else if (!c[2](val)) {
                bad(
                  `${r} reading: ${c[0]} ${val} is outside the safe limit (${c[1]}). Do not enter the space.`,
                  elSel
                );
              }
            });
          });
          if (emp.length) {
            bad(
              `Enter all the gas readings (${(sec.rows || []).join(', ')}) before the permit can be sent.`,
              emp.join(',')
            );
          }
        } else if (sec.ty === 'iso') {
          const rows = cfgIso[sec.k] || [];
          const res = (sec.a || []).map((_, i) => ({
            on: Boolean(rows[i]?.on),
            by: (rows[i]?.by || '').trim(),
            m: (rows[i]?.m || '').trim(),
          }));
          v[sec.k] = res;
          res.forEach((r, i) => {
            if (r.on && (!r.by || !r.m)) {
              bad(
                `${sec.a![i]}: say who isolated it and the method.`,
                [!r.by ? `#c_${sec.k}_by${i}` : '', !r.m ? `#c_${sec.k}_m${i}` : '']
                  .filter(Boolean)
                  .join(',')
              );
            }
          });
          if (sec.need && (v[sec.need] || []).length && !res.some((r) => r.on)) {
            bad('Hazardous energy was selected, so isolate and lock at least one source.', () => [
              root.querySelector<HTMLElement>(`#c_${sec.k}_0`)?.closest('.c') as HTMLElement,
            ]);
          }
        } else {
          const val = (cfgText[sec.k] || '').trim();
          v[sec.k] = val;
          if (sec.req && !val) bad(`Enter “${sec.t}”.`, `#c_${sec.k}`);
        }
      });

      if (dt < today()) bad('The date cannot be in the past.', '#dt');
      if (!start || !finish || start < '07:00' || finish > '19:00') {
        bad('This permit is valid strictly between 07:00 and 19:00.', '#s,#f');
      } else if (finish <= start) {
        bad('Finish time must be after start time.', '#f');
      }
      if (dt === today() && finish <= new Date().toTimeString().slice(0, 5)) {
        bad('This permit window has already passed today.', '#f');
      }
      chosenOps
        .filter((o) => !o.no)
        .forEach((o) => bad(`Enter the serial number for the ${OPS[o.i]}.`, `#on${o.i}`));
      if (!em.trim()) bad('Enter the emergency response notes.', '#em');

      builtPermit = {
        kind,
        site,
        dept,
        loc,
        ...(mapPin ? { mapPin } : {}),
        date: dt,
        start,
        finish,
        name: name.trim(),
        company: company.trim(),
        eq: eq.trim(),
        team: team.map((x) => x.trim()).filter(Boolean),
        em: em.trim(),
        op: chosenOps,
        by: me.e,
        issuers: selIssuers,
        owners: selOwners,
        v,
        ...(ramsEnabled ? { rams: cleanRamsForSave(ramsData) } : {}),
      };
    }

    if (errList.length) {
      triggerShowErrors(errList);
      return;
    }

    onRequestSign({
      title: 'Confirm and send permit',
      defaultName: builtPermit.name,
      mode: '',
      onConfirm: async (sig: SignEntry) => {
        const res = await apiR('/api/serial', { site: builtPermit.site, kind: builtPermit.kind });
        const no = res.ok && res.d?.no ? res.d.no : `${builtPermit.site}-${builtPermit.kind}-${Date.now() % 100000}`;
        const clashSummary = liveClashes.map((x) => ({
          no: x.a.no,
          level: x.level,
          why: x.why,
        }));
        const permit: Permit = {
          ...builtPermit,
          id: Date.now(),
          no,
          cl: clsOf(builtPermit),
          clash: clashSummary,
          sig: [sig],
          ret: [],
        };
        dropDraft(kind);
        const extraNotes = (builtPermit.issuers || []).map((to) => ({
          to,
          sub: `${permit.no} permit needs your confirmation`,
        }));
        await onPermitSubmitted(permit, extraNotes);
      },
    });
  };

  const renderCheckboxes = (
    groupName: string,
    items: string[],
    selected: number[],
    onToggle: (idx: number) => void,
    icons?: string[]
  ) => (
    <div className="k">
      {items.map((x, i) => (
        <label key={i}>
          <input
            type="checkbox"
            name={groupName}
            value={i}
            checked={selected.includes(i)}
            onChange={() => onToggle(i)}
          />
          {icons ? (
            <span className="ic">
              <SafetyIcon name={icons[i]} />
            </span>
          ) : null}
          {x.replace('*', '')}
          {x.endsWith('*') ? <b className="wr"> required</b> : null}
        </label>
      ))}
    </div>
  );

  const renderOps = (excludeIdx: number) => (
    <div className="k">
      {OPS.map((x, i) => {
        if (i === excludeIdx) return null;
        const cur = ops[i] || { checked: false, no: '' };
        return (
          <div key={i}>
            <label>
              <input
                type="checkbox"
                name="op"
                value={i}
                checked={cur.checked}
                onChange={(e) =>
                  setOps((prev) => ({
                    ...prev,
                    [i]: { checked: e.target.checked, no: prev[i]?.no || '' },
                  }))
                }
              />
              {x}
            </label>
            {cur.checked && (
              <input
                type="text"
                id={`on${i}`}
                placeholder="Serial number"
                value={cur.no}
                onChange={(e) =>
                  setOps((prev) => ({
                    ...prev,
                    [i]: { checked: true, no: e.target.value },
                  }))
                }
              />
            )}
          </div>
        );
      })}
    </div>
  );

  const renderSiteDeptLoc = () => {
    const isToday = dt === today();
    const avI = isToday && deptIssuers.some((u) => u.available);
    const avO = isToday && deptOwners.some((u) => u.available);

    return (
      <>
        <div style={{ gridColumn: '1/-1' }}>
          <label>Site</label>
          <div className="chips" id="stb">
            {sites.map((s) => (
              <button
                key={s.code}
                type="button"
                className={`chip ${site === s.code ? 'on' : ''}`}
                onClick={() => {
                  setSite(s.code);
                  setDept('');
                  setLoc('');
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
          <label style={{ marginTop: 12 }}>Department</label>
          <div className="chips" id="dpb">
            {site ? (
              deptsList.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`chip ${dept === d ? 'on' : ''}`}
                  onClick={() => {
                    setDept(d);
                    setLoc('');
                  }}
                >
                  {d}
                </button>
              ))
            ) : (
              <span className="mu">Select a site first</span>
            )}
          </div>
          <label style={{ marginTop: 12 }}>Job location (area)</label>
          <div className="chips" id="locb">
            {dept ? (
              areasList.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`chip ${loc === a ? 'on' : ''}`}
                  onClick={() => setLoc(a)}
                >
                  {a}
                </button>
              ))
            ) : (
              <span className="mu">Select a department first</span>
            )}
          </div>
          {me.r === 'Administrator' && (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="b s"
                  onClick={() => setShowPinMap((v) => !v)}
                >
                  {showPinMap
                    ? 'Hide UBL work location map'
                    : mapPin
                      ? `Work spot pinned (${mapPin.zoneLabel || loc || 'UBL'}) · Adjust`
                      : 'Pin exact work spot on UBL map (optional)'}
                </button>
                {mapPin && (
                  <span className="mu">
                    Pinned: {mapPin.zoneLabel || 'UBL'} ({Math.round(mapPin.x)}, {Math.round(mapPin.y)})
                  </span>
                )}
              </div>
              {showPinMap && (
                <div style={{ marginTop: 10 }}>
                  <SiteMap
                    mode="picker"
                    draftSite={site || 'UBL'}
                    draftDept={dept}
                    draftLoc={loc}
                    draftPin={mapPin}
                    pickActive
                    compact
                    onPickPin={(pin) =>
                      setMapPin({
                        ...pin,
                        updatedBy: me.e,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    onClearPin={() => setMapPin(null)}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </>
    );
  };

  const renderRecipientsAndClashes = () => {
    const isToday = dt === today();
    const avI = isToday && deptIssuers.some((u) => u.available);
    const avO = isToday && deptOwners.some((u) => u.available);

    const renderList = (
      listUsers: User[],
      selectedEmails: string[],
      setter: React.Dispatch<React.SetStateAction<string[]>>,
      anyAvail: boolean,
      inputName: string
    ) => {
      if (!listUsers.length) {
        return <span className="wr">No one is attached to this department yet.</span>;
      }
      return (
        <>
          {listUsers.map((u) => (
            <label
              key={u.e}
              className="k"
              style={{
                display: 'flex',
                gap: 8,
                color: 'var(--tx)',
                alignItems: 'center',
                flexWrap: 'wrap',
                padding: '6px 8px',
                borderRadius: 8,
                background: u.available ? 'color-mix(in srgb,var(--ok) 14%,transparent)' : undefined,
              }}
            >
              <input
                type="checkbox"
                name={inputName}
                value={u.e}
                checked={selectedEmails.includes(u.e)}
                onChange={(e) =>
                  setter(
                    e.target.checked
                      ? Array.from(new Set([...selectedEmails, u.e]))
                      : selectedEmails.filter((x) => x !== u.e)
                  )
                }
                style={{ width: 'auto' }}
              />
              <b>{u.n}</b>
              <span className="av">
                {u.available ? (
                  <span className="t ok">Available</span>
                ) : (
                  <span className="t" style={{ color: 'var(--mu)' }}>
                    Not signed in
                  </span>
                )}
              </span>
              <span className="mu">
                {u.e}
                {u.phone ? ` · ${u.phone}` : ''}
              </span>
            </label>
          ))}
          {isToday && !anyAvail ? (
            <div className="mu">
              No one here is signed in right now, so everyone attached is selected and will be
              notified by email.
            </div>
          ) : null}
        </>
      );
    };

    return (
      <>
        <div id="rt" className="mu" style={{ gridColumn: '1/-1' }}>
          {!dept ? (
            'Choose a department to see who will be notified.'
          ) : (
            <>
              <div className="mu">
                Issuers and area owners attached to {dept}. People who are signed in right now are
                marked <b>Available</b> and selected for you. Tick or untick anyone. Only ticked
                people are notified.
              </div>
              <h2 style={{ margin: '8px 0 4px' }}>{dept} issuer(s)</h2>
              {renderList(deptIssuers, selIssuers, setSelIssuers, avI, 'isu')}
              <h2 style={{ margin: '8px 0 4px' }}>{dept} area owner(s)</h2>
              {renderList(deptOwners, selOwners, setSelOwners, avO, 'own')}
            </>
          )}
        </div>
        {liveClashes.length > 0 && (
          <div id="cl" style={{ gridColumn: '1/-1' }}>
            {liveClashes.map((x, idx) => (
              <div key={idx} className={`er ${x.level === 'warn' ? 'wn' : ''}`}>
                <b>{x.level === 'danger' ? 'Clash: do not combine these' : 'Caution'}</b> ·{' '}
                {x.a.no} ({dkind(x.a.kind)}) is in the same area at the same time. {x.why}
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  const renderTeamBlock = () => (
    <>
      <div id="tml">
        {team.map((member, i) => (
          <div key={i} className="tr">
            <b>{i + 1}.</b>
            <input
              className="tmn"
              placeholder="Full name"
              value={member}
              onChange={(e) =>
                setTeam((prev) => prev.map((val, idx) => (idx === i ? e.target.value : val)))
              }
            />
            <button
              type="button"
              className="b s"
              onClick={() => setTeam((prev) => prev.filter((_, idx) => idx !== i))}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="b s" onClick={() => setTeam((prev) => [...prev, ''])}>
        Add team member
      </button>
    </>
  );

  const remBad = remainingBadEls().length;

  return (
    <div ref={formRootRef}>
      {draftMsg && (
        <div id="draftbar" className="draftbar noprint">
          <span>{draftMsg}</span>
          <button type="button" className="b s" onClick={handleDiscardDraft}>
            Discard draft
          </button>
        </div>
      )}

      {isGW && (
        <>
          <div className="c">
            <h2 style={{ margin: '0 0 4px' }}>General work permit</h2>
            <div className="mu">
              Valid for up to 7 days, each day between 07:00 and 19:00. Every day after the first
              needs a daily update confirmed by the receiver, issuer and area owner.
            </div>
          </div>

          <div className="c g">
            {renderSiteDeptLoc()}
            <div>
              <label>Plant / equipment detail</label>
              <input id="eq" value={eq} onChange={(e) => setEq(e.target.value)} />
            </div>
            <div>
              <label>Item no.</label>
              <input id="it" value={it} onChange={(e) => setIt(e.target.value)} />
            </div>
            <div>
              <label>Start date</label>
              <input
                id="dt"
                type="date"
                value={dt}
                min={today()}
                onChange={(e) => setDt(e.target.value)}
              />
            </div>
            <div>
              <label>End date (7 days at most)</label>
              <input
                id="ed"
                type="date"
                value={ed}
                min={today()}
                onChange={(e) => setEd(e.target.value)}
              />
            </div>
            <div>
              <label>Daily start time (from 07:00)</label>
              <input
                id="s"
                type="time"
                value={start}
                min="07:00"
                max="19:00"
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label>Daily finish time (to 19:00)</label>
              <input
                id="f"
                type="time"
                value={finish}
                min="07:00"
                max="19:00"
                onChange={(e) => setFinish(e.target.value)}
              />
            </div>
            <div>
              <label>Name of receiver</label>
              <input
                id="nm"
                data-draft-base={me.n || ''}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label>Contract company</label>
              <input
                id="co"
                data-draft-base={me.co || ''}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>
            {renderRecipientsAndClashes()}
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>Nature of work</h2>
            <label>Job description</label>
            <textarea id="ds" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
            <div className="g" style={{ marginTop: 10 }}>
              <div>
                <label className="k" style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="checkbox"
                    id="mq"
                    style={{ width: 'auto' }}
                    checked={ms}
                    onChange={(e) => setMs(e.target.checked)}
                  />{' '}
                  Method statement / JSA attached <b className="wr">required</b>
                </label>
              </div>
            </div>
            <h2>Other permits required</h2>
            <div className="mu">Tick each permit that applies and enter its serial number.</div>
            {renderOps(0)}
            <h2>Team members</h2>
            {renderTeamBlock()}
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>
              Types of hazards <span className="wr">pick at least one</span>
            </h2>
            {renderCheckboxes('hz', HZ, gwHz, (i) => toggleArr(gwHz, i, setGwHz), IH)}
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>Job requirements</h2>
            {renderCheckboxes('jr', JR, jr, (i) => toggleArr(jr, i, setJr), IJ)}
            <div className="g" style={{ marginTop: 10 }}>
              <div>
                <label>Temporary services (specify, required if ticked)</label>
                <input id="ts" value={ts} onChange={(e) => setTs(e.target.value)} />
              </div>
              <div>
                <label>Point of contact telephone / extension</label>
                <input id="pc" value={pc} onChange={(e) => setPc(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>Personal protective equipment and clothing</h2>
            {renderCheckboxes('gp', GP, gp, (i) => toggleArr(gp, i, setGp), IGP)}
            <label style={{ marginTop: 10 }}>Other PPE (specify)</label>
            <input id="po" value={po} onChange={(e) => setPo(e.target.value)} />
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>Precautions</h2>
            {renderCheckboxes('gr', GR, gr, (i) => toggleArr(gr, i, setGr), IGR)}
          </div>

          <div className="c">
            <label className="k" style={{ display: 'flex', gap: 8 }}>
              <input
                type="checkbox"
                id="iso"
                style={{ width: 'auto' }}
                checked={iso}
                onChange={(e) => setIso(e.target.checked)}
              />{' '}
              <b>Isolations / LOTO required</b>
            </label>
            {iso && (
              <div id="isb">
                <h2>Hazardous energy for isolation</h2>
                {renderCheckboxes('ise', ISE, ise, (i) => toggleArr(ise, i, setIse), IE)}
                <h2>Isolation methods</h2>
                {renderCheckboxes('ism', ISM, ism, (i) => toggleArr(ism, i, setIsm), IM)}
                <h2>Preparation for break</h2>
                {renderCheckboxes('isp', ISP, isp, (i) => toggleArr(isp, i, setIsp), IPR)}
                <div className="g" style={{ marginTop: 10 }}>
                  <div>
                    <label>Circuit number / padlock number used</label>
                    <input id="il" value={il} onChange={(e) => setIl(e.target.value)} />
                  </div>
                  <div>
                    <label className="k" style={{ display: 'flex', gap: 8, marginTop: 22 }}>
                      <input
                        type="checkbox"
                        id="ie"
                        style={{ width: 'auto' }}
                        checked={ie}
                        onChange={(e) => setIe(e.target.checked)}
                      />{' '}
                      All isolations proved effective <b className="wr">required</b>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="c">
            <label className="k" style={{ display: 'flex', gap: 8 }}>
              <input
                type="checkbox"
                id="rp"
                style={{ width: 'auto' }}
                checked={rp}
                onChange={(e) => setRp(e.target.checked)}
              />{' '}
              Emergency / rescue plan attached
            </label>
            {!rp && (
              <div id="rjb">
                <label style={{ marginTop: 8 }}>
                  If not attached, justify <b className="wr">required</b>
                </label>
                <input id="rj" value={rj} onChange={(e) => setRj(e.target.value)} />
              </div>
            )}
            <label style={{ marginTop: 12 }}>
              Emergency response notes <b className="wr">required</b>
            </label>
            <textarea id="em" rows={2} value={em} onChange={(e) => setEm(e.target.value)} />
          </div>
        </>
      )}

      {isHW && (
        <>
          <div className="c">
            <h2 style={{ margin: '0 0 4px' }}>Hot works permit</h2>
            <div className="mu">
              Valid strictly 07:00 to 19:00 on the day. Fill it in at the place of work.
            </div>
          </div>

          <div className="c g">
            {renderSiteDeptLoc()}
            <div>
              <label>Date</label>
              <input
                id="dt"
                type="date"
                value={dt}
                min={today()}
                onChange={(e) => setDt(e.target.value)}
              />
            </div>
            <div>
              <label>Start time (from 07:00)</label>
              <input
                id="s"
                type="time"
                value={start}
                min="07:00"
                max="19:00"
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label>Finish time (to 19:00)</label>
              <input
                id="f"
                type="time"
                value={finish}
                min="07:00"
                max="19:00"
                onChange={(e) => setFinish(e.target.value)}
              />
            </div>
            <div>
              <label>Name of receiver</label>
              <input
                id="nm"
                data-draft-base={me.n || ''}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label>Contract company</label>
              <input
                id="co"
                data-draft-base={me.co || ''}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>
            <div>
              <label>Plant / equipment</label>
              <input id="eq" value={eq} onChange={(e) => setEq(e.target.value)} />
            </div>
            {renderRecipientsAndClashes()}
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>Other permits required</h2>
            <div className="mu">Tick each permit that applies and enter its serial number.</div>
            {renderOps(7)}
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>Nature of work</h2>
            {renderCheckboxes('ty', TYPES, ty, (i) => toggleArr(ty, i, setTy), IT)}
            <label style={{ marginTop: 10 }}>Description of hot works</label>
            <textarea id="ds" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
            <label style={{ marginTop: 10 }}>Team members</label>
            {renderTeamBlock()}
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>Equipment and PPE</h2>
            {renderCheckboxes('pp', PPE, pp, (i) => toggleArr(pp, i, setPp), IP)}
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>Precautions required</h2>
            {renderCheckboxes('pr', PREC, pr, (i) => toggleArr(pr, i, setPr), IR)}
            <label style={{ marginTop: 10 }}>Hot work watch (fire watch) name</label>
            <input id="fw" value={fw} onChange={(e) => setFw(e.target.value)} />
          </div>

          {ty.includes(GASI) && (
            <div className="c" id="gsb">
              <h2 style={{ marginTop: 0 }}>
                Gas welding equipment checklist <span className="wr">required</span>
              </h2>
              {renderCheckboxes('gs', GAS, gs, (i) => toggleArr(gs, i, setGs), IG)}
            </div>
          )}

          <div className="c">
            <label>
              Emergency response notes <b className="wr">required</b>
            </label>
            <textarea id="em" rows={2} value={em} onChange={(e) => setEm(e.target.value)} />
          </div>
        </>
      )}

      {!isGW && !isHW && cfg && (
        <>
          <div className="c">
            <h2 style={{ margin: '0 0 4px' }}>
              {cfg.n} · {cfg.v}
            </h2>
            <div className="mu">
              Valid strictly 07:00 to 19:00 on the day. Fill it in at the place of work.
            </div>
          </div>

          <div className="c g">
            {renderSiteDeptLoc()}
            <div>
              <label>Date</label>
              <input
                id="dt"
                type="date"
                value={dt}
                min={today()}
                onChange={(e) => setDt(e.target.value)}
              />
            </div>
            <div>
              <label>Start time (from 07:00)</label>
              <input
                id="s"
                type="time"
                value={start}
                min="07:00"
                max="19:00"
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label>Finish time (to 19:00)</label>
              <input
                id="f"
                type="time"
                value={finish}
                min="07:00"
                max="19:00"
                onChange={(e) => setFinish(e.target.value)}
              />
            </div>
            <div>
              <label>Name of receiver</label>
              <input
                id="nm"
                data-draft-base={me.n || ''}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label>Contract company</label>
              <input
                id="co"
                data-draft-base={me.co || ''}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>
            <div>
              <label>Plant / equipment</label>
              <input id="eq" value={eq} onChange={(e) => setEq(e.target.value)} />
            </div>
            {renderRecipientsAndClashes()}
          </div>

          <div className="c">
            <h2 style={{ marginTop: 0 }}>Other permits required</h2>
            <div className="mu">Tick each permit that applies and enter its serial number.</div>
            {renderOps(cfg.x)}
            <h2>Team members</h2>
            {renderTeamBlock()}
          </div>

          {cfg.s.map((sec) => {
            if (sec.if && !(cfgChks[sec.if] || []).length) return null;
            return (
              <div key={sec.k} className="c">
                {sec.ty === 'chk' && (
                  <>
                    <h2 style={{ marginTop: 0 }}>
                      {sec.t}
                      {sec.min ? <span className="wr"> pick at least one</span> : null}
                    </h2>
                    {renderCheckboxes(
                      sec.k,
                      sec.a || [],
                      cfgChks[sec.k] || [],
                      (i) => toggleCfgChk(sec.k, i),
                      sec.ic
                    )}
                  </>
                )}

                {sec.ty === 'yn' && (
                  <>
                    <h2 style={{ marginTop: 0 }}>{sec.t}</h2>
                    {(sec.a || []).map((qText, i) => {
                      const row = (cfgYn[sec.k] || [])[i] || { a: '', n: '' };
                      return (
                        <div
                          key={i}
                          style={{ padding: '5px 0', borderBottom: '1px solid var(--ln)' }}
                        >
                          {qText}
                          <div
                            style={{
                              display: 'flex',
                              gap: 14,
                              alignItems: 'center',
                              marginTop: 4,
                            }}
                          >
                            {['Yes', 'No'].map((choice) => (
                              <label
                                key={choice}
                                className="k"
                                style={{ display: 'flex', gap: 4 }}
                              >
                                <input
                                  type="radio"
                                  name={`c_${sec.k}_${i}`}
                                  value={choice}
                                  style={{ width: 'auto' }}
                                  checked={row.a === choice}
                                  onChange={() =>
                                    setCfgYn((prev) => {
                                      const arr = [...(prev[sec.k] || [])];
                                      arr[i] = { a: choice, n: arr[i]?.n || '' };
                                      return { ...prev, [sec.k]: arr };
                                    })
                                  }
                                />
                                {choice}
                              </label>
                            ))}
                            {sec.act ? (
                              <input
                                id={`c_${sec.k}_a${i}`}
                                placeholder="Action"
                                value={row.n}
                                onChange={(e) =>
                                  setCfgYn((prev) => {
                                    const arr = [...(prev[sec.k] || [])];
                                    arr[i] = { a: arr[i]?.a || '', n: e.target.value };
                                    return { ...prev, [sec.k]: arr };
                                  })
                                }
                              />
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}

                {sec.ty === 'radio' && (
                  <>
                    <h2 style={{ marginTop: 0 }}>
                      {sec.t}
                      {sec.req ? <b className="wr"> required</b> : null}
                    </h2>
                    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                      {(sec.o || []).map((optLabel, i) => (
                        <label
                          key={i}
                          className="k"
                          style={{ display: 'flex', gap: 6, color: 'var(--tx)' }}
                        >
                          <input
                            type="radio"
                            name={`c_${sec.k}`}
                            value={i}
                            style={{ width: 'auto' }}
                            checked={cfgRadio[sec.k] === i}
                            onChange={() =>
                              setCfgRadio((prev) => ({
                                ...prev,
                                [sec.k]: i,
                              }))
                            }
                          />
                          {optLabel}
                        </label>
                      ))}
                    </div>
                  </>
                )}

                {sec.ty === 'note' &&
                  (sec.fold ? (
                    <details>
                      <summary>{sec.t}</summary>
                      <ul style={{ margin: '8px 0 0', paddingLeft: 20, color: 'var(--tx)' }}>
                        {(sec.items || []).map((item, i) => (
                          <li key={i} style={{ marginBottom: 4 }}>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : (
                    <>
                      <h2 style={{ marginTop: 0 }}>{sec.t}</h2>
                      <div style={{ color: 'var(--tx)' }}>{sec.p}</div>
                    </>
                  ))}

                {sec.ty === 'grid' && (
                  <>
                    <h2 style={{ marginTop: 0 }}>
                      {sec.t}
                      {sec.req ? <b className="wr"> required</b> : null}
                    </h2>
                    <div className="mu">
                      Safe limits: {(sec.cols || []).map((c) => `${c[0]} ${c[1]}`).join(' · ')}.
                      The permit cannot be sent if any reading is outside its limit.
                    </div>
                    <div style={{ overflowX: 'auto', marginTop: 6 }}>
                      <table>
                        <thead>
                          <tr>
                            <th></th>
                            {(sec.cols || []).map((c, j) => (
                              <th key={j}>{c[0]}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {(sec.rows || []).map((rLabel, i) => (
                            <tr key={i}>
                              <td>
                                <b>{rLabel}</b>
                              </td>
                              {(sec.cols || []).map((_, j) => {
                                const val = (cfgGrid[sec.k] || [])[i]?.[j] || '';
                                return (
                                  <td key={j}>
                                    <input
                                      type="number"
                                      step="any"
                                      inputMode="decimal"
                                      id={`c_${sec.k}_${i}_${j}`}
                                      style={{ minWidth: 76 }}
                                      value={val}
                                      onChange={(e) =>
                                        setCfgGrid((prev) => {
                                          const grid = (prev[sec.k] || []).map((rw) => [...rw]);
                                          grid[i] = grid[i] || [];
                                          grid[i][j] = e.target.value;
                                          return { ...prev, [sec.k]: grid };
                                        })
                                      }
                                    />
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {sec.ty === 'iso' && (
                  <>
                    <h2 style={{ marginTop: 0 }}>{sec.t}</h2>
                    <div className="mu">
                      Tick every source that has been isolated and locked, then say who did it and
                      how.
                    </div>
                    {(sec.a || []).map((srcLabel, i) => {
                      const row = (cfgIso[sec.k] || [])[i] || { on: false, by: '', m: '' };
                      return (
                        <div
                          key={i}
                          style={{ padding: '6px 0', borderBottom: '1px solid var(--ln)' }}
                        >
                          <label
                            className="k"
                            style={{
                              display: 'flex',
                              gap: 8,
                              color: 'var(--tx)',
                              alignItems: 'center',
                            }}
                          >
                            <input
                              type="checkbox"
                              id={`c_${sec.k}_${i}`}
                              style={{ width: 'auto' }}
                              checked={row.on}
                              onChange={(e) =>
                                setCfgIso((prev) => {
                                  const arr = [...(prev[sec.k] || [])];
                                  arr[i] = {
                                    on: e.target.checked,
                                    by: arr[i]?.by || '',
                                    m: arr[i]?.m || '',
                                  };
                                  return { ...prev, [sec.k]: arr };
                                })
                              }
                            />
                            {sec.ic?.[i] ? (
                              <span className="ic">
                                <SafetyIcon name={sec.ic[i]} />
                              </span>
                            ) : null}
                            <b>{srcLabel}</b> <span className="mu">area isolated / locked</span>
                          </label>
                          <div className="g" style={{ marginTop: 4 }}>
                            <input
                              id={`c_${sec.k}_by${i}`}
                              placeholder="Isolated by (name)"
                              value={row.by}
                              onChange={(e) =>
                                setCfgIso((prev) => {
                                  const arr = [...(prev[sec.k] || [])];
                                  arr[i] = {
                                    on: Boolean(arr[i]?.on),
                                    by: e.target.value,
                                    m: arr[i]?.m || '',
                                  };
                                  return { ...prev, [sec.k]: arr };
                                })
                              }
                            />
                            <input
                              id={`c_${sec.k}_m${i}`}
                              placeholder="Method"
                              value={row.m}
                              onChange={(e) =>
                                setCfgIso((prev) => {
                                  const arr = [...(prev[sec.k] || [])];
                                  arr[i] = {
                                    on: Boolean(arr[i]?.on),
                                    by: arr[i]?.by || '',
                                    m: e.target.value,
                                  };
                                  return { ...prev, [sec.k]: arr };
                                })
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}

                {(sec.ty === 'area' || sec.ty === 'text') && (
                  <>
                    <label>
                      {sec.t}
                      {sec.req ? <b className="wr"> required</b> : null}
                    </label>
                    {sec.ty === 'area' ? (
                      <textarea
                        id={`c_${sec.k}`}
                        rows={3}
                        value={cfgText[sec.k] || ''}
                        onChange={(e) =>
                          setCfgText((prev) => ({ ...prev, [sec.k]: e.target.value }))
                        }
                      />
                    ) : (
                      <input
                        id={`c_${sec.k}`}
                        value={cfgText[sec.k] || ''}
                        onChange={(e) =>
                          setCfgText((prev) => ({ ...prev, [sec.k]: e.target.value }))
                        }
                      />
                    )}
                  </>
                )}
              </div>
            );
          })}

          <div className="c">
            <label>
              Emergency response notes <b className="wr">required</b>
            </label>
            <textarea id="em" rows={2} value={em} onChange={(e) => setEm(e.target.value)} />
          </div>
        </>
      )}

      <RamsForm ramsEnabled={ramsEnabled} value={ramsData} onChange={setRamsData} />

      <div id="fe">
        {errors.length > 0 && (
          <div className="er">
            <b>
              {remBad
                ? `${remBad} item${remBad > 1 ? 's' : ''} still need${remBad > 1 ? '' : 's'} attention`
                : 'Everything is filled in. Press the button to continue.'}
            </b>{' '}
            (marked in red above)
            <ol style={{ margin: '6px 0 0', paddingLeft: 20 }}>
              {errors.map((o, i) => (
                <li
                  key={i}
                  style={o.cleared ? { textDecoration: 'line-through', opacity: 0.6 } : undefined}
                >
                  <a
                    href="#"
                    style={{ color: 'inherit' }}
                    onClick={(e) => {
                      e.preventDefault();
                      goToEl(o.el[0]);
                    }}
                  >
                    {o.m}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <p>
        <button type="button" className="b" onClick={submitPermit}>
          Confirm and send to issuer
        </button>{' '}
        <button type="button" className="b s" onClick={() => void onConfirm('Leave this form and keep your draft?').then((ok) => { if (ok) { saveDraft(true); onLeaveComplete(); } })}>
          Cancel
        </button>
      </p>

      {remBad > 0 && (
        <div id="fx">
          <span>
            <b>{remBad}</b> to fix
          </span>
          <button type="button" onClick={nextBad}>
            Next
          </button>
        </div>
      )}
    </div>
  );
});

export function EditReturnedPermit({
  permit,
  me,
  sites,
  ramsEnabled,
  onSaveResubmit,
  onCancel,
}: {
  permit: Permit | undefined;
  me: User;
  sites: Site[];
  ramsEnabled: boolean;
  onSaveResubmit: (updatedPermit: Permit, summary: string) => void;
  onCancel: () => void;
}) {
  if (!permit) {
    return (
      <div className="c">
        Permit not found.{' '}
        <button type="button" className="b s" onClick={onCancel}>
          Back
        </button>
      </div>
    );
  }

  const [site, setSite] = useState(permit.site || '');
  const [dept, setDept] = useState(permit.dept || '');
  const [loc, setLoc] = useState(permit.loc || '');
  const [date, setDate] = useState(permit.date || '');
  const [end, setEnd] = useState(permit.end || permit.date || '');
  const [start, setStart] = useState(permit.start || '08:00');
  const [finish, setFinish] = useState(permit.finish || '17:00');
  const [name, setName] = useState(permit.name || '');
  const [company, setCompany] = useState(permit.company || '');
  const [pc, setPc] = useState(permit.pc || '');
  const [eq, setEq] = useState(permit.eq || '');
  const [fw, setFw] = useState(permit.fw || '');
  const [desc, setDesc] = useState(permit.desc || '');
  const [teamText, setTeamText] = useState(
    (Array.isArray(permit.team) ? permit.team : String(permit.team || '').split('\n').filter(Boolean)).join('\n')
  );
  const [em, setEm] = useState(permit.em || '');
  const [ty, setTy] = useState<number[]>(permit.ty || []);
  const [pp, setPp] = useState<number[]>(permit.pp || []);
  const [pr, setPr] = useState<number[]>(permit.pr || []);
  const [gs, setGs] = useState<number[]>(permit.gs || []);
  const [opMap, setOpMap] = useState<Record<number, { checked: boolean; no: string }>>(() => {
    const m: Record<number, { checked: boolean; no: string }> = {};
    (permit.op || []).forEach((o) => {
      m[o.i] = { checked: true, no: o.no || '' };
    });
    return m;
  });
  const [ramsData, setRamsData] = useState<Record<string, any>>(() =>
    buildInitialRamsData(permit.rams || {}, sites, me)
  );
  const [summary, setSummary] = useState('');
  const [err, setErr] = useState('');

  const toggleArr = (arr: number[], i: number, setter: React.Dispatch<React.SetStateAction<number[]>>) => {
    setter(arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i]);
  };

  const renderChecks = (items: string[], sel: number[], setter: React.Dispatch<React.SetStateAction<number[]>>) => (
    <div className="k">
      {items.map((x, i) => (
        <label key={i}>
          <input type="checkbox" checked={sel.includes(i)} onChange={() => toggleArr(sel, i, setter)} />
          {x.replace('*', '')}
        </label>
      ))}
    </div>
  );

  const handleSave = () => {
    if (!summary.trim()) {
      setErr('Please describe the corrections made.');
      document.getElementById('ed_summary')?.focus();
      return;
    }
    if (!date.trim() || !start.trim() || !finish.trim() || finish <= start) {
      setErr('Enter a valid date and a finish time later than the start time.');
      return;
    }
    const chosenOps = Object.entries(opMap)
      .filter(([, v]) => v.checked)
      .map(([i, v]) => ({ i: Number(i), no: v.no.trim() }));
    if (chosenOps.some((o) => !o.no)) {
      setErr('Enter the serial number for every additional permit selected.');
      return;
    }

    const candidate: Record<string, any> = {
      site: site.trim(),
      dept: dept.trim(),
      loc: loc.trim(),
      date: date.trim(),
      start: start.trim(),
      finish: finish.trim(),
      name: name.trim(),
      company: company.trim(),
      pc: pc.trim(),
      eq: eq.trim(),
      desc: desc.trim(),
      team: teamText
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean),
      fw: fw.trim(),
      em: em.trim(),
      ty,
      pp,
      pr,
      ...(ramsEnabled ? { rams: cleanRamsForSave(ramsData) } : {}),
    };
    const changes: Record<string, any> = {};
    Object.entries(candidate).forEach(([k, val]) => {
      if (k in permit || (typeof val === 'string' && val !== '')) {
        changes[k] = val;
      }
    });
    if (permit.end !== undefined || permit.kind === 'GW') {
      changes.end = end.trim() || date.trim();
    }
    if (permit.gs !== undefined) changes.gs = gs;
    if ('op' in permit || chosenOps.length) changes.op = chosenOps;

    const tsNow = new Date().toISOString();
    const updated: Permit = {
      ...permit,
      ...changes,
      editedAt: tsNow,
      editedBy: me.e,
      reviewNotes: [
        ...(permit.reviewNotes || []),
        {
          e: me.e,
          role: me.r,
          name: me.n,
          comment: summary.trim(),
          decision: 'Permit corrected and resubmitted',
          ts: tsNow,
          readConfirmed: true,
        },
      ],
      workflowResponse: {
        e: me.e,
        name: me.n,
        comment: summary.trim(),
        ts: tsNow,
      },
      workflowState: 'resubmitted',
      workflowRequest: null,
    };

    onSaveResubmit(updated, summary.trim());
  };

  return (
    <>
      <div className="c">
        <button type="button" className="b s" onClick={onCancel}>
          ← Back to permit
        </button>
        <h2 style={{ marginTop: 10 }}>Edit returned permit · {permit.no}</h2>
        <div className="er">
          <b>Returned for correction</b>
          <br />
          {permit.workflowRequest?.comment ||
            'Review the comments in the permit history and update the fields below.'}
        </div>
        <div className="mu">
          Edit the permit fields directly, as you do when creating a permit. Changes are saved to
          this permit and remain subject to review.
        </div>
      </div>

      <div className="c">
        <h2 style={{ marginTop: 0 }}>Work details</h2>
        <div className="g">
          <div>
            <label>Site code</label>
            <input value={site} onChange={(e) => setSite(e.target.value)} />
          </div>
          <div>
            <label>Department / area</label>
            <input value={dept} onChange={(e) => setDept(e.target.value)} />
          </div>
          <div>
            <label>Job location</label>
            <input value={loc} onChange={(e) => setLoc(e.target.value)} />
          </div>
          <div>
            <label>Work start date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label>Work end date (if applicable)</label>
            <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
          <div>
            <label>Start time</label>
            <input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div>
            <label>Finish time</label>
            <input type="time" value={finish} onChange={(e) => setFinish(e.target.value)} />
          </div>
          <div>
            <label>Receiver name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label>Contract company</label>
            <input value={company} onChange={(e) => setCompany(e.target.value)} />
          </div>
          <div>
            <label>Point of contact</label>
            <input value={pc} onChange={(e) => setPc(e.target.value)} />
          </div>
          <div>
            <label>Plant / equipment</label>
            <input value={eq} onChange={(e) => setEq(e.target.value)} />
          </div>
          <div>
            <label>Fire / hot-work watch</label>
            <input value={fw} onChange={(e) => setFw(e.target.value)} />
          </div>
        </div>
        <label style={{ marginTop: 12 }}>Description / scope of work</label>
        <textarea rows={4} value={desc} onChange={(e) => setDesc(e.target.value)} />
        <label style={{ marginTop: 12 }}>Team members (one per line)</label>
        <textarea rows={4} value={teamText} onChange={(e) => setTeamText(e.target.value)} />
        <label style={{ marginTop: 12 }}>Emergency arrangements / response notes</label>
        <textarea rows={3} value={em} onChange={(e) => setEm(e.target.value)} />
      </div>

      <div className="c">
        <h2 style={{ marginTop: 0 }}>Nature of work</h2>
        {renderChecks(TYPES, ty, setTy)}
        <h2>Required PPE</h2>
        {renderChecks(PPE, pp, setPp)}
        <h2>Precautions / control measures</h2>
        {renderChecks(PREC, pr, setPr)}
        {permit.gs !== undefined && (
          <>
            <h2>Gas welding equipment checklist</h2>
            {renderChecks(GAS, gs, setGs)}
          </>
        )}
      </div>

      <div className="c">
        <h2 style={{ marginTop: 0 }}>Other permits required</h2>
        {OPS.map((x, i) => {
          const cur = opMap[i] || { checked: false, no: '' };
          return (
            <div
              key={i}
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0,1fr) minmax(110px,1fr)',
                gap: 8,
                alignItems: 'center',
                margin: '7px 0',
              }}
            >
              <label style={{ color: 'var(--tx)' }}>
                <input
                  type="checkbox"
                  checked={cur.checked}
                  style={{ width: 'auto' }}
                  onChange={(e) =>
                    setOpMap((prev) => ({
                      ...prev,
                      [i]: { checked: e.target.checked, no: prev[i]?.no || '' },
                    }))
                  }
                />{' '}
                {x}
              </label>
              <input
                placeholder="Serial no."
                value={cur.no}
                onChange={(e) =>
                  setOpMap((prev) => ({
                    ...prev,
                    [i]: { checked: true, no: e.target.value },
                  }))
                }
              />
            </div>
          );
        })}
      </div>

      <RamsForm prefix="ed_" ramsEnabled={ramsEnabled} value={ramsData} onChange={setRamsData} />

      <div className="c">
        <label>
          Correction summary for reviewer <b className="wr">required</b>
        </label>
        <textarea
          id="ed_summary"
          rows={3}
          placeholder="Explain what you changed to address the review comments"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        <div id="ed_error" className="wr" style={{ margin: '8px 0' }}>
          {err}
        </div>
        <button type="button" className="b" onClick={handleSave}>
          Save changes and resubmit for review
        </button>{' '}
        <button type="button" className="b s" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </>
  );
}
