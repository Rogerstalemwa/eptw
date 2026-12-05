import React, { useRef, useState } from 'react';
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
  LSRC,
  OPS,
  PPE,
  PREC,
  PSTG,
  qrSvg,
  R,
  TYPES,
} from '../data/permitConfig';
import { resolvePermitPosition } from '../data/siteMapData';
import type { ActivityItem, LotoLine, MapPin, Permit, SignEntry, Site, User } from '../types';
import {
  apiR,
  apx,
  clashes,
  clsOf,
  dkind,
  exp,
  fmt,
  isoNeeded,
  lotoGate,
  lotoOpen,
  names,
  nxt,
  photoUrl,
  printSinglePermit,
  siteName,
  st,
  teamList,
  tos,
  today,
  uploadPhotoFile,
  userName,
  win,
} from '../utils/permitHelpers';
import { SafetyIcon, Uic } from './Icons';
import { RamsView } from './RamsView';
import type { SignRequest } from './SignModal';
import { SiteMap } from './SiteMap';

export function PermitCard({
  permit,
  me,
  pub,
  base,
  sites,
  users,
  activity,
  ramsEnabled,
  toolboxEnabled,
  forBatchPrint = false,
  onBack,
  onEdit,
  onMutatePermit,
  onPullRefresh,
  onRequestSign,
  onAlert,
  onConfirm,
  onPrompt,
  onToast,
}: {
  permit: Permit | undefined;
  me: User;
  pub: boolean;
  base: string;
  sites: Site[];
  users: User[];
  activity: ActivityItem[];
  ramsEnabled: boolean;
  toolboxEnabled: boolean;
  forBatchPrint?: boolean;
  onBack: () => void;
  onEdit: () => void;
  onMutatePermit: (
    updated: Permit,
    notifications?: { to: string; sub: string }[],
    statusMsg?: string
  ) => void;
  onPullRefresh: () => Promise<void>;
  onRequestSign: (req: SignRequest) => void;
  onAlert: (message: string) => Promise<void>;
  onConfirm: (message: string) => Promise<boolean>;
  onPrompt: (message: string, defaultValue?: string) => Promise<string | null>;
  onToast: (message: string) => void;
}) {
  const [lotoSrc, setLotoSrc] = useState(LSRC[0]);
  const [lotoPt, setLotoPt] = useState('');
  const [lotoTag, setLotoTag] = useState('');
  const [lightboxId, setLightboxId] = useState<number | null>(null);
  const [pinEditing, setPinEditing] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const photoStageRef = useRef<'before' | 'after' | 'other'>('before');

  if (!permit) {
    return (
      <div className="c">
        Permit not found.{' '}
        <button type="button" className="b s" onClick={onBack}>
          Back
        </button>
      </div>
    );
  }

  const p = permit;
  const [statusText, statusColor] = st(p);
  const nextRole = nxt(p);
  const sigLen = (p.sig || []).length;
  const retLen = (p.ret || []).length;
  const ph: 'a' | 'r' = sigLen < 3 ? 'a' : 'r';
  const canSign =
    nextRole === me.r &&
    tos(p, nextRole, users).includes(me.e) &&
    !(ph === 'a' && apx(p));
  const isGas = (p.ty || []).includes(GASI);
  const canCancel =
    !p.cx &&
    retLen === 0 &&
    (me.r === 'Administrator' || tos(p, me.r, users).includes(me.e));
  const T = teamList(p);
  const defaultOpen = forBatchPrint || pub || (canSign && me.r !== 'Receiver');
  const isGW = p.kind === 'GW';
  const cfg = CFG[p.kind];
  const dnext = isGW ? (p.days || []).find((d) => d.sg.length < 3) : undefined;
  const dr = dnext ? R[dnext.sg.length] : null;
  const canDay =
    Boolean(dnext) && !p.cx && dr === me.r && tos(p, dr!, users).includes(me.e);
  const canNewDay =
    isGW &&
    !p.cx &&
    me.r === 'Receiver' &&
    tos(p, 'Receiver', users).includes(me.e) &&
    sigLen === 3 &&
    retLen === 0 &&
    !exp(p) &&
    today() > p.date &&
    !(p.days || []).some((d) => d.date === today());

  const auditAndClone = (decision: string, comment: string, extra?: Partial<Permit>): Permit => ({
    ...p,
    ...extra,
    localAudit: [
      ...(p.localAudit || []),
      {
        by: me.e,
        name: me.n,
        role: me.r,
        decision,
        comment,
        ts: new Date().toISOString(),
      },
    ],
  });

  const handleAct = async () => {
    if (ph === 'a' && apx(p)) {
      await onAlert('This permit expired at 19:00 and can no longer be approved.');
      return;
    }
    const lg = lotoGate(p, ph);
    if (lg) {
      await onAlert(lg);
      return;
    }
    const mode = ph === 'a' ? 'review' : ph === 'r' && retLen === 0 ? 'ret' : '';
    onRequestSign({
      title: ph === 'a' ? 'Review & approve permit' : 'Confirm return',
      defaultName: me.n,
      mode,
      onConfirm: (s: SignEntry) => {
        const notifications: { to: string; sub: string }[] = [];
        let updated: Permit = { ...p };
        if (ph === 'a') {
          updated.reviewNotes = [
            ...(p.reviewNotes || []),
            {
              e: s.e,
              role: s.role,
              name: s.name,
              comment: s.reviewComment || '',
              decision: 'Approved',
              ts: s.ts,
              readConfirmed: Boolean(s.readConfirmed),
            },
          ];
          updated.workflowState = '';
          updated.workflowRequest = null;
          updated.sig = [...(p.sig || []), s];
          const k = updated.sig.length;
          if (k === 2) {
            tos(updated, 'Area Owner', users).forEach((to) =>
              notifications.push({ to, sub: `${p.no} permit needs your confirmation` })
            );
          } else {
            tos(updated, 'Receiver', users).forEach((to) =>
              notifications.push({ to, sub: `${p.no} permit approved and active` })
            );
          }
        } else {
          updated.ret = [...(p.ret || []), s];
          const k = updated.ret.length;
          if (k === 1 || k === 2) {
            tos(updated, R[k], users).forEach((to) =>
              notifications.push({ to, sub: `${p.no} return needs your confirmation` })
            );
          } else {
            tos(updated, 'Receiver', users).forEach((to) =>
              notifications.push({ to, sub: `${p.no} return closed` })
            );
          }
        }
        onMutatePermit(updated, notifications);
      },
    });
  };

  const handleReviewAction = async (decision: 'Returned for correction' | 'Clarification requested') => {
    const promptMsg =
      decision === 'Returned for correction'
        ? 'Explain what the Receiver must correct:'
        : 'What clarification is required?';
    const note = await onPrompt(promptMsg);
    if (note === null) return;
    if (!note.trim()) {
      await onAlert('Please enter review comments so the Receiver knows what action is required.');
      return;
    }
    const tsNow = new Date().toISOString();
    const updated = auditAndClone(decision, note.trim(), {
      reviewNotes: [
        ...(p.reviewNotes || []),
        {
          e: me.e,
          role: me.r,
          name: me.n,
          comment: note.trim(),
          decision,
          ts: tsNow,
          readConfirmed: true,
        },
      ],
      workflowState: decision === 'Returned for correction' ? 'correction' : 'clarification',
      workflowRequest: {
        decision,
        comment: note.trim(),
        by: me.e,
        name: me.n,
        role: me.r,
        ts: tsNow,
      },
      ...(decision === 'Returned for correction'
        ? { sig: (p.sig || []).slice(0, 1), workflowResponse: null }
        : {}),
    });
    const notesOut = Array.from(new Set([p.by]))
      .filter((e) => e && e !== me.e)
      .map((to) => ({ to, sub: `${p.no}: ${decision.toLowerCase()} — ${note.trim()}` }));
    onMutatePermit(updated, notesOut, `${p.no}: ${decision.toLowerCase()} recorded and sent to the Receiver.`);
  };

  const handleRespondReview = async () => {
    const request = p.workflowRequest;
    const wasCorrection = p.workflowState === 'correction';
    const response = await onPrompt(
      wasCorrection
        ? 'Describe the corrections made to address the review comments:'
        : 'Provide the clarification requested by the reviewer:'
    );
    if (response === null) return;
    if (!response.trim()) {
      await onAlert('Enter a response before resubmitting.');
      return;
    }
    const tsNow = new Date().toISOString();
    const updated: Permit = {
      ...p,
      reviewNotes: [
        ...(p.reviewNotes || []),
        {
          e: me.e,
          role: me.r,
          name: me.n,
          comment: response.trim(),
          decision: wasCorrection ? 'Correction response submitted' : 'Clarification provided',
          ts: tsNow,
          readConfirmed: true,
        },
      ],
      workflowResponse: { e: me.e, name: me.n, comment: response.trim(), ts: tsNow },
      workflowState: 'resubmitted',
      workflowRequest: null,
    };
    const requestor = request?.by;
    const recipients = [requestor, ...(p.issuers || []), ...(p.owners || [])].filter(
      (e, i, a): e is string => Boolean(e) && e !== me.e && a.indexOf(e) === i
    );
    const action = wasCorrection
      ? 'completed the requested corrections'
      : 'provided the requested clarification';
    const notesOut = recipients.map((to) => ({
      to,
      sub: `${p.no}: ${me.n} (${me.r}) has ${action}. Reviewer request: ${
        request?.comment || 'See the permit review history.'
      } Open the permit to review the response.`,
    }));
    onMutatePermit(
      updated,
      notesOut,
      `${p.no} response submitted. The reviewer who raised the request and the relevant approval team have been notified. The response must still be reviewed; it is not an approval.`
    );
  };

  const handleEditReturned = async () => {
    if (
      me.r !== 'Receiver' ||
      !tos(p, 'Receiver', users).includes(me.e) ||
      !['correction', 'clarification'].includes(p.workflowState || '')
    ) {
      await onAlert(
        'Only the assigned Receiver can edit a permit returned for correction or clarification.'
      );
      return;
    }
    onEdit();
  };

  const handleDaySign = async (dt: string) => {
    if (dt !== today() || !win()) {
      await onAlert('This daily update is only open on its own day, between 07:00 and 19:00.');
      return;
    }
    onRequestSign({
      title: 'Confirm daily update',
      defaultName: me.n,
      mode: '',
      onConfirm: (s: SignEntry) => {
        const nextDays = (p.days || []).map((d) =>
          d.date === dt ? { ...d, sg: [...d.sg, s] } : d
        );
        const dayObj = nextDays.find((d) => d.date === dt);
        const k = dayObj ? dayObj.sg.length : 0;
        const notesOut = tos(p, k === 3 ? 'Receiver' : 'Area Owner', users).map((to) => ({
          to,
          sub: `${p.no} daily update ${dt} ${
            k === 3 ? 'approved. Work may continue today.' : 'needs your confirmation'
          }`,
        }));
        onMutatePermit({ ...p, days: nextDays }, notesOut);
      },
    });
  };

  const handleDayNew = async () => {
    if (!win()) {
      await onAlert('Daily updates can only be made between 07:00 and 19:00.');
      return;
    }
    onRequestSign({
      title: 'Confirm daily update',
      defaultName: me.n,
      mode: 'day',
      onConfirm: (s: SignEntry) => {
        const nextDays = [
          ...(p.days || []),
          { date: today(), hf: s.hf || 'Yes', note: s.note || '', sg: [s] },
        ];
        const notesOut = tos(p, 'Issuer', users).map((to) => ({
          to,
          sub: `${p.no} daily update ${today()} needs your confirmation`,
        }));
        onMutatePermit({ ...p, days: nextDays }, notesOut);
      },
    });
  };

  const handleCancelP = () => {
    onRequestSign({
      title: 'Cancel permit',
      defaultName: me.n,
      mode: 'cancel',
      onConfirm: (s: SignEntry) => {
        const notesOut = Array.from(
          new Set([p.by, ...tos(p, 'Issuer', users), ...tos(p, 'Area Owner', users)])
        )
          .filter((e) => e !== me.e)
          .map((to) => ({ to, sub: `${p.no} permit cancelled by ${me.n}` }));
        onMutatePermit({ ...p, cx: s }, notesOut);
      },
    });
  };

  // Lifecycle handlers
  const lifecycleRecipients = () =>
    Array.from(new Set([p.by, ...(p.issuers || []), ...(p.owners || [])])).filter(
      (e) => e && e !== me.e
    );

  const handleSuspendWork = async () => {
    const reason = await onPrompt(
      'Why must work be suspended? Include the hazard, incident, changed conditions or other reason.'
    );
    if (reason === null) return;
    if (!reason.trim()) {
      await onAlert('A suspension reason is required.');
      return;
    }
    const tsNow = new Date().toISOString();
    const suspension = {
      active: true,
      reason: reason.trim(),
      by: me.e,
      name: me.n,
      role: me.r,
      since: tsNow,
    };
    const updated = auditAndClone('Work suspended', reason.trim(), {
      suspension,
      suspensionHistory: [...(p.suspensionHistory || []), { ...suspension }],
    });
    const notesOut = lifecycleRecipients().map((to) => ({
      to,
      sub: `${p.no}: WORK SUSPENDED by ${me.n}. Stop work and make the area safe. Reason: ${reason.trim()}`,
    }));
    onMutatePermit(updated, notesOut);
  };

  const handleResumeWork = async () => {
    if (!p.suspension?.active) return;
    const note = await onPrompt(
      'Record the checks completed before authorizing work to resume. Confirm hazards and controls have been reassessed.'
    );
    if (note === null) return;
    if (!note.trim()) {
      await onAlert('Record the resumption checks before continuing.');
      return;
    }
    const tsNow = new Date().toISOString();
    const updated = auditAndClone('Work resumed', note.trim(), {
      suspension: {
        ...p.suspension,
        active: false,
        resumedAt: tsNow,
        resumedBy: me.e,
        resumeName: me.n,
        resumeNote: note.trim(),
      },
    });
    const notesOut = lifecycleRecipients().map((to) => ({
      to,
      sub: `${p.no}: Work resumption authorized by ${me.n}. Checks: ${note.trim()}`,
    }));
    onMutatePermit(updated, notesOut);
  };

  const handleDeclareCompletion = async () => {
    if (p.suspension?.active) {
      await onAlert('A suspended permit cannot be declared complete until its status is resolved.');
      return;
    }
    const note = await onPrompt(
      'Describe work completed, housekeeping, tools/materials removed, isolations/temporary controls status, and how the area was left safe.'
    );
    if (note === null) return;
    if (!note.trim()) {
      await onAlert('A completion declaration is required.');
      return;
    }
    const tsNow = new Date().toISOString();
    const updated = auditAndClone('Work completion declared', note.trim(), {
      workCompletion: {
        by: me.e,
        name: me.n,
        role: me.r,
        note: note.trim(),
        ts: tsNow,
      },
    });
    const notesOut = lifecycleRecipients().map((to) => ({
      to,
      sub: `${p.no}: Work completion declared by ${me.n}. Closure verification is required. Note: ${note.trim()}`,
    }));
    onMutatePermit(updated, notesOut);
  };

  const handleVerifyClosure = async () => {
    if (!p.workCompletion) return;
    const note = await onPrompt(
      'Verify the area is safe, worksite handback is complete, required isolations are resolved or handed over, and records are complete. Enter your verification note.'
    );
    if (note === null) return;
    if (!note.trim()) {
      await onAlert('A closure verification note is required.');
      return;
    }
    const tsNow = new Date().toISOString();
    const updated = auditAndClone('Permit closure verified', note.trim(), {
      closureVerification: {
        by: me.e,
        name: me.n,
        role: me.r,
        note: note.trim(),
        ts: tsNow,
      },
    });
    const notesOut = lifecycleRecipients().map((to) => ({
      to,
      sub: `${p.no}: Permit closure verified by ${me.n}. Note: ${note.trim()}`,
    }));
    onMutatePermit(updated, notesOut);
  };

  const handleHandoverSign = async (stage: 'pre_work' | 'site_handback') => {
    const isPre = stage === 'pre_work';
    const promptText = isPre
      ? 'Confirm the permit scope, hazards, controls, isolation status, communication and stop-work conditions have been explained and understood.'
      : 'Confirm the worksite has been inspected, housekeeping and handback requirements checked, and any remaining hazards or isolations formally handed over.';
    const ok = await onConfirm(promptText);
    if (!ok) return;
    const note = await onPrompt(
      isPre
        ? 'Record any handover points, limitations or outstanding actions.'
        : 'Record inspection findings, outstanding actions or the condition of the returned worksite.'
    );
    if (note === null) return;
    if (!note.trim()) {
      await onAlert('A handover note is required.');
      return;
    }
    const typed = await onPrompt(`Type your full name to acknowledge this record: ${me.n}`);
    if (typed === null) return;
    if (typed.trim().toLocaleLowerCase() !== String(me.n).trim().toLocaleLowerCase()) {
      await onAlert('The typed name must match the signed-in account name.');
      return;
    }
    if ((p.handoverSignoffs || []).some((x) => x.stage === stage)) {
      await onAlert('This stage has already been signed off.');
      return;
    }
    const tsNow = new Date().toISOString();
    const updated = auditAndClone(
      isPre ? 'Pre-work handover acknowledged' : 'Site handback acknowledged',
      note.trim(),
      {
        handoverSignoffs: [
          ...(p.handoverSignoffs || []),
          {
            stage,
            by: me.e,
            name: me.n,
            role: me.r,
            note: note.trim(),
            typedName: typed.trim(),
            ts: tsNow,
          },
        ],
      }
    );
    const notesOut = lifecycleRecipients().map((to) => ({
      to,
      sub: `${p.no}: ${isPre ? 'Pre-work handover' : 'Site handback'} acknowledged by ${
        me.n
      }. Note: ${note.trim()}`,
    }));
    onMutatePermit(updated, notesOut);
  };

  // LOTO
  const handleLotoAdd = async () => {
    if (!lotoPt.trim() || !lotoTag.trim()) {
      await onAlert('Enter the isolation point and the lock or tag number.');
      return;
    }
    const line: LotoLine = {
      id: 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      src: lotoSrc,
      pt: lotoPt.trim(),
      tag: lotoTag.trim(),
      by: me.e,
      ts: new Date().toISOString(),
    };
    const updated = auditAndClone('Isolation line added', `${lotoSrc} · ${lotoTag.trim()}`, {
      loto: [...(p.loto || []), line],
    });
    setLotoPt('');
    setLotoTag('');
    onMutatePermit(updated);
  };

  const handleLotoStep = async (lid: string, step: 'applied' | 'verified' | 'removed') => {
    const line = (p.loto || []).find((x) => x.id === lid);
    if (!line || line[step]) return;
    const msgs = {
      applied: 'Confirm that this lock or tag has been applied at the isolation point.',
      verified: 'Confirm that you have verified this isolation (try-out or dead test done).',
      removed: 'Confirm that this lock or tag has been removed and the equipment is safe to restore.',
    };
    const ok = await onConfirm(msgs[step]);
    if (!ok) return;
    const nextLoto = (p.loto || []).map((x) =>
      x.id === lid ? { ...x, [step]: { name: me.n, e: me.e, ts: new Date().toISOString() } } : x
    );
    const updated = auditAndClone(`Isolation ${step}`, `${line.src} · ${line.tag}`, {
      loto: nextLoto,
    });
    onMutatePermit(updated);
  };

  const handleLotoDel = (lid: string) => {
    onMutatePermit({
      ...p,
      loto: (p.loto || []).filter((x) => x.id !== lid),
    });
  };

  // Photos
  const triggerPhotoPick = (stage: 'before' | 'after' | 'other') => {
    photoStageRef.current = stage;
    photoInputRef.current?.click();
  };

  const handlePhotoChange = async (file?: File) => {
    if (!file) return;
    onToast('Saving photo…');
    try {
      const res = await uploadPhotoFile(file, p.id, photoStageRef.current);
      if (!res.ok) {
        await onAlert(res.error || 'Could not save the photo.');
        return;
      }
      await onPullRefresh();
    } finally {
      onToast('');
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handlePhotoDel = async (photoId: number) => {
    const ok = await onConfirm('Remove this photo?');
    if (!ok) return;
    const r = await apiR('/api/photo', { id: photoId, delete: true });
    if (!r.ok) {
      await onAlert(r.d?.error || 'Could not remove the photo.');
      return;
    }
    await onPullRefresh();
  };

  // Doc uploads (RAMS docs / Toolbox Talk)
  const handleAttachDoc = async (file: File | undefined, field: 'ramsDocs' | 'toolboxDocs') => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      await onAlert('Please use a file smaller than 4 MB so the permit remains responsive on phones.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const nextDocs = [
        ...(p[field] || []),
        {
          name: file.name || field,
          type: file.type || 'application/octet-stream',
          data: String(reader.result),
          ts: new Date().toISOString(),
          by: me.e,
        },
      ];
      onMutatePermit({ ...p, [field]: nextDocs });
      void onAlert(`${field === 'ramsDocs' ? 'RAMS document' : 'Toolbox Talk'} attached to ${p.no}`);
    };
    reader.onerror = () => {
      void onAlert('Could not read the selected file. Try another scan or file.');
    };
    reader.readAsDataURL(file);
  };

  // Render helpers
  const renderChecklist = (
    items: string[],
    selected: number[] = [],
    showAll: boolean,
    icons?: string[]
  ) => {
    const rows = items
      .map((x, i) => {
        if (selected.includes(i)) {
          return (
            <div key={i}>
              ✓{' '}
              {icons?.[i] ? (
                <span className="ic">
                  <SafetyIcon name={icons[i]} />
                </span>
              ) : null}
              {x.replace('*', '')}
            </div>
          );
        }
        if (showAll) {
          return (
            <div key={i} className="mu">
              ✗{' '}
              {icons?.[i] ? (
                <span className="ic">
                  <SafetyIcon name={icons[i]} />
                </span>
              ) : null}
              {x.replace('*', '')}
            </div>
          );
        }
        return null;
      })
      .filter(Boolean);
    return rows.length ? rows : <div className="mu">None</div>;
  };

  const stamp = (x: SignEntry) =>
    x.img ? <img className="si" src={x.img} alt="signature" /> : <span className="cf">✓ Confirmed</span>;

  const permitClashes =
    !activity.length || p.cx || retLen >= 3
      ? []
      : clashes({ ...p, cl: p.cl || clsOf(p) }, activity);

  const lotoLines = p.loto || [];
  const lotoIsOpen = lotoOpen(p);
  const lotoIsRec = me.r === 'Administrator' || (me.r === 'Receiver' && p.by === me.e);
  const lotoIsRev =
    me.r === 'Administrator' ||
    (['Issuer', 'Area Owner'].includes(me.r) && tos(p, me.r, users).includes(me.e));
  const lotoCanEdit = lotoIsRec || lotoIsRev;

  const photos = p.photos || [];
  const canAddPhoto = me.r === 'Receiver' && p.by === me.e;

  const authority =
    me.r === 'Administrator' ||
    (['Issuer', 'Area Owner'].includes(me.r) && tos(p, me.r, users).includes(me.e));
  const isReceiver = me.r === 'Receiver' && tos(p, 'Receiver', users).includes(me.e);
  const approvedActive = sigLen >= 3 && !p.cx && retLen === 0 && !p.workCompletion;
  const handovers = p.handoverSignoffs || [];

  const borderTopColor =
    statusColor === 'ok' ? 'var(--ok)' : statusColor === 'wr' ? 'var(--wr)' : 'var(--am)';

  const qrData = p.tok ? `${base}verify/${p.tok}` : `UBL-PTW|${p.no}`;

  const renderContactsBlock = () => {
    const lookupRole = (role: string) => {
      const i = role === 'Receiver' ? 0 : role === 'Issuer' ? 1 : 2;
      const sg = (p.sig || [])[i];
      const findUser = (e: string) => users.find((x) => x.e === e);
      if (sg) {
        const em = sg.e || tos(p, role, users)[0] || '';
        const u = findUser(em);
        return [{ n: sg.name, e: em, ph: sg.ph || u?.phone || '', s: true }];
      }
      return tos(p, role, users).map((em) => {
        const u = findUser(em);
        return { n: u?.n || em, e: em, ph: u?.phone || '', s: false };
      });
    };

    return (
      <>
        <h2>Contacts</h2>
        <div className="g">
          {(['Receiver', 'Issuer', 'Area Owner'] as const).map((role) => {
            const list = lookupRole(role);
            return (
              <div key={role}>
                <div className="mu">
                  {role}
                  {role === 'Receiver'
                    ? p.company
                      ? ` · ${p.company}`
                      : ''
                    : list[0]?.s
                      ? ' · confirmed'
                      : ' · to confirm'}
                </div>
                {list.map((x, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && <hr style={{ border: 0, borderTop: '1px solid var(--ln)' }} />}
                    <div>
                      <b>{x.n}</b>
                    </div>
                    <div>
                      <a href={`mailto:${x.e}`}>{x.e}</a>
                    </div>
                    <div>
                      {x.ph ? (
                        <a href={`tel:${x.ph.replace(/ /g, '')}`}>{x.ph}</a>
                      ) : (
                        '-'
                      )}
                    </div>
                  </React.Fragment>
                ))}
              </div>
            );
          })}
        </div>
      </>
    );
  };

  const renderSignRows = (arr: SignEntry[], label: string) =>
    R.map((role, i) => {
      const x = arr[i];
      return (
        <tr key={role}>
          <td>
            {label} · {role}
          </td>
          <td>
            {x ? x.name : <span className="mu">pending · {names(p, role, users)}</span>}
          </td>
          <td>{x ? stamp(x) : null}</td>
          <td className="mu">{x ? fmt(x.ts) : ''}</td>
        </tr>
      );
    });

  const renderCfgSection = (sec: (typeof cfg.s)[number]) => {
    const val = (p.v || {})[sec.k];
    if (val === undefined) return null;
    if (sec.ty === 'grid') {
      return (
        <React.Fragment key={sec.k}>
          <h2>{sec.t}</h2>
          <div style={{ overflowX: 'auto' }}>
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
                    {(val[i] || []).map((num: any, j: number) => (
                      <td key={j}>{num}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mu">
            Safe limits: {(sec.cols || []).map((c) => `${c[0]} ${c[1]}`).join(' · ')}
          </div>
        </React.Fragment>
      );
    }
    if (sec.ty === 'iso') {
      const activeItems = (sec.a || [])
        .map((a, i) => ({ a, i, item: val[i] }))
        .filter((x) => x.item?.on);
      return (
        <React.Fragment key={sec.k}>
          <h2>{sec.t}</h2>
          {activeItems.length ? (
            activeItems.map(({ a, i, item }) => (
              <div key={i}>
                ✓{' '}
                {sec.ic?.[i] ? (
                  <span className="ic">
                    <SafetyIcon name={sec.ic[i]} />
                  </span>
                ) : null}
                {a} · by {item.by} · {item.m}
              </div>
            ))
          ) : (
            <div className="mu">None</div>
          )}
        </React.Fragment>
      );
    }
    if (sec.ty === 'chk') {
      return (
        <React.Fragment key={sec.k}>
          <h2>{sec.t}</h2>
          {renderChecklist(sec.a || [], val, Boolean(sec.all), sec.ic)}
        </React.Fragment>
      );
    }
    if (sec.ty === 'yn') {
      return (
        <React.Fragment key={sec.k}>
          <h2>{sec.t}</h2>
          {(sec.a || []).map((q, i) => (
            <div key={i}>
              {q}: <b>{val[i]?.a}</b>
              {val[i]?.n ? ` · ${val[i].n}` : ''}
            </div>
          ))}
        </React.Fragment>
      );
    }
    if (sec.ty === 'radio') {
      return val < 0 ? null : (
        <React.Fragment key={sec.k}>
          <div className="mu">{sec.t}</div>
          <div>{sec.o?.[val]}</div>
        </React.Fragment>
      );
    }
    return val ? (
      <React.Fragment key={sec.k}>
        <div className="mu" style={{ marginTop: 6 }}>
          {sec.t}
        </div>
        <div>{val}</div>
      </React.Fragment>
    ) : null;
  };

  return (
    <div className="permit-print">
      {!pub && !forBatchPrint && (
        <p className="no">
          <button type="button" className="b s" onClick={onBack}>
            Back
          </button>
        </p>
      )}

      <div className="pgrid">
        <aside className="pside">
          <div className="c" style={{ borderTop: `10px solid ${borderTopColor}` }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <span className="lg" style={{ marginBottom: 6 }}>
                  <img src="/static/logo.png" alt="Uganda Breweries Limited" />
                </span>
                <div className="mu">
                  {KN[p.kind || 'HW']} {p.no}
                  {p.site ? ` · ${siteName(sites, p.site)}` : ''}
                </div>
                <div className="win">
                  {p.start} – {p.finish}
                </div>
                <div className="mu">
                  {isGW ? `${p.date} to ${p.end} · daily` : `${p.date} ·`} valid only between 07:00
                  and 19:00
                  {p.end && p.end < today() && retLen === 0 ? ' · EXPIRED / RETURN REQUIRED' : ''}
                </div>
              </div>
              <div className="qr">
                <div dangerouslySetInnerHTML={{ __html: qrSvg(qrData) }} />
                <div className="mu" style={{ fontSize: 11, maxWidth: 150, textAlign: 'center' }}>
                  Scan to view this permit
                </div>
              </div>
            </div>

            <p>
              <span className={`t ${statusColor}`}>{statusText}</span>
            </p>

            {permitClashes.map((x, idx) => (
              <div key={idx} className={`er ${x.level === 'warn' ? 'wn' : ''}`}>
                <b>{x.level === 'danger' ? 'Clash: do not combine these' : 'Caution'}</b> ·{' '}
                {x.a.no} ({dkind(x.a.kind)}) is in the same area at the same time. {x.why}
              </div>
            ))}

            <div className="c" style={{ padding: '14px 16px' }}>
              <div className="steps">
                {R.map((r, i) => {
                  const sEntry = (p.sig || [])[i];
                  return (
                    <div key={r} className={`stp ${sEntry ? 'done' : ''}`}>
                      <span className="dot">
                        {sEntry ? <Uic name="check" size={15} /> : i + 1}
                      </span>
                      <div>
                        <b>{r}</b>
                        <small>
                          {sEntry
                            ? `${sEntry.name} · ${fmt(sEntry.ts)}`
                            : `Pending · ${names(p, r, users)}`}
                        </small>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="no pact">
              {canSign ? (
                <>
                  <button type="button" className="b" onClick={handleAct}>
                    {ph === 'a' ? 'Review & approve' : 'Confirm return'}
                  </button>{' '}
                </>
              ) : nextRole ? (
                <>
                  <span className="mu">
                    Waiting for {names(p, nextRole, users)} ({nextRole}) to confirm{' '}
                    {ph === 'a' ? 'the permit' : 'the return'}.
                  </span>{' '}
                </>
              ) : null}

              {canSign && ph === 'a' && me.r !== 'Receiver' && (
                <>
                  <button
                    type="button"
                    className="b s"
                    style={{ color: 'var(--wr)' }}
                    onClick={() => handleReviewAction('Returned for correction')}
                  >
                    Return for correction
                  </button>{' '}
                  <button
                    type="button"
                    className="b s"
                    onClick={() => handleReviewAction('Clarification requested')}
                  >
                    Request clarification
                  </button>{' '}
                </>
              )}

              {me.r === 'Receiver' &&
                tos(p, 'Receiver', users).includes(me.e) &&
                ['correction', 'clarification'].includes(p.workflowState || '') && (
                  <>
                    <button type="button" className="b s" onClick={handleEditReturned}>
                      Edit permit details
                    </button>{' '}
                    <button type="button" className="b" onClick={handleRespondReview}>
                      {p.workflowState === 'correction'
                        ? 'Respond and resubmit'
                        : 'Provide clarification'}
                    </button>{' '}
                  </>
                )}

              {canDay && dnext && (
                <>
                  <button
                    type="button"
                    className="b"
                    onClick={() => handleDaySign(dnext.date)}
                  >
                    Confirm daily update ({dnext.date})
                  </button>{' '}
                </>
              )}

              {canNewDay && (
                <>
                  <button type="button" className="b" onClick={handleDayNew}>
                    Start today's daily update
                  </button>{' '}
                </>
              )}

              {canCancel && (
                <>
                  <button
                    type="button"
                    className="b s"
                    style={{ color: 'var(--wr)' }}
                    onClick={handleCancelP}
                  >
                    Cancel permit
                  </button>{' '}
                </>
              )}

              {authority && approvedActive && !(p.suspension && p.suspension.active) && (
                <>
                  <button
                    type="button"
                    className="b s"
                    style={{ color: 'var(--wr)' }}
                    onClick={handleSuspendWork}
                  >
                    Suspend work
                  </button>{' '}
                </>
              )}

              {authority && p.suspension && p.suspension.active && (
                <>
                  <button type="button" className="b" onClick={handleResumeWork}>
                    Authorize resumption
                  </button>{' '}
                </>
              )}

              {isReceiver && approvedActive && !(p.suspension && p.suspension.active) && (
                <>
                  <button type="button" className="b" onClick={handleDeclareCompletion}>
                    Declare work complete
                  </button>{' '}
                </>
              )}

              {authority && p.workCompletion && !p.closureVerification && (
                <>
                  <button type="button" className="b" onClick={handleVerifyClosure}>
                    Verify closure
                  </button>{' '}
                </>
              )}

              {isReceiver &&
                approvedActive &&
                !p.workCompletion &&
                !(p.suspension && p.suspension.active) &&
                !handovers.some((x) => x.stage === 'pre_work') && (
                  <>
                    <button
                      type="button"
                      className="b s"
                      onClick={() => handleHandoverSign('pre_work')}
                    >
                      Acknowledge work handover
                    </button>{' '}
                  </>
                )}

              {authority &&
                p.workCompletion &&
                !handovers.some((x) => x.stage === 'site_handback') && (
                  <>
                    <button
                      type="button"
                      className="b s"
                      onClick={() => handleHandoverSign('site_handback')}
                    >
                      Acknowledge site handback
                    </button>{' '}
                  </>
                )}

              <button
                type="button"
                className="b s"
                onClick={() => printSinglePermit(p.no)}
              >
                Print permit
              </button>
            </p>
          </div>
        </aside>

        <div className="pmain">
          {p.workflowRequest && (
            <div className="c" style={{ borderLeft: '6px solid var(--wr)', margin: '10px 0' }}>
              <b>
                {p.workflowRequest.decision} · {p.workflowRequest.role} {p.workflowRequest.name}
              </b>
              <div className="mu">{fmt(p.workflowRequest.ts)}</div>
              <div>{p.workflowRequest.comment}</div>
              {p.workflowResponse && (
                <div style={{ marginTop: 8 }}>
                  <b>Receiver response</b>
                  <div>{p.workflowResponse.comment}</div>
                  <div className="mu">{fmt(p.workflowResponse.ts)}</div>
                </div>
              )}
            </div>
          )}

          {p.cx && (
            <div className="er">
              <b>Cancelled</b> by {p.cx.name} ({p.cx.role}) on {fmt(p.cx.ts)}.
              <br />
              Reason: {p.cx.reason}
            </div>
          )}

          {p.suspension && (
            <div className="c" style={{ borderLeft: '6px solid var(--wr)', margin: '10px 0' }}>
              <b>{p.suspension.active ? 'WORK SUSPENDED' : 'Suspension history'}</b>
              <div>{p.suspension.reason || ''}</div>
              <div className="mu">
                {p.suspension.active ? 'Suspended' : 'Last resumed'} by {p.suspension.name || ''} ·{' '}
                {fmt(p.suspension.since || p.suspension.resumedAt || new Date().toISOString())}
              </div>
              {p.suspension.resumeNote && (
                <div>Resumption note: {p.suspension.resumeNote}</div>
              )}
            </div>
          )}

          {p.workCompletion && (
            <div className="c" style={{ borderLeft: '6px solid var(--ok)', margin: '10px 0' }}>
              <b>Work completion declared</b>
              <div>{p.workCompletion.note || 'No additional note.'}</div>
              <div className="mu">
                {p.workCompletion.name || ''} · {fmt(p.workCompletion.ts)}
              </div>
              {p.closureVerification ? (
                <div style={{ marginTop: 6 }}>
                  <b>Closure verified</b>
                  <div>{p.closureVerification.note || ''}</div>
                  <div className="mu">
                    {p.closureVerification.name || ''} · {fmt(p.closureVerification.ts)}
                  </div>
                </div>
              ) : (
                <div className="wr">
                  Awaiting closure verification by the assigned Issuer or Area Owner.
                </div>
              )}
            </div>
          )}

          <div className="g">
            <div>
              <div className="mu">Department / area</div>
              {p.dept || '-'} · {p.loc}
            </div>
            <div>
              <div className="mu">Receiver / company</div>
              {p.name} · {p.company || '-'}
            </div>
            {isGW ? (
              <div>
                <div className="mu">Point of contact</div>
                {p.pc || '-'}
              </div>
            ) : cfg ? null : (
              <div>
                <div className="mu">Hot work watch</div>
                {p.fw}
              </div>
            )}
            <div>
              <div className="mu">Plant</div>
              {p.eq || '-'}
            </div>
            <div>
              <div className="mu">Issuer</div>
              {names(p, 'Issuer', users)}
            </div>
            <div>
              <div className="mu">Area owner</div>
              {names(p, 'Area Owner', users)}
            </div>
          </div>

          {renderContactsBlock()}

          {!forBatchPrint &&
            !pub &&
            me.r === 'Administrator' &&
            (p.site === 'UBL' || Boolean(p.mapPin) || Boolean(resolvePermitPosition(p))) && (
            <div style={{ marginTop: 14 }}>
              <div
                className="noprint"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                  marginBottom: 8,
                }}
              >
                <h2 style={{ margin: 0 }}>Live work location on UBL map</h2>
                {!pub && !p.cx && retLen < 3 && (isReceiver || authority) && (
                  <button
                    type="button"
                    className={`b s`}
                    onClick={() => setPinEditing((v) => !v)}
                  >
                    {pinEditing ? 'Done pinning' : 'Update live spot'}
                  </button>
                )}
              </div>
              <SiteMap
                mode="single"
                permit={p}
                users={users}
                pickActive={pinEditing}
                compact
                onPickPin={(pin: MapPin) => {
                  const updatedPin: MapPin = {
                    ...pin,
                    updatedBy: me.e,
                    updatedAt: new Date().toISOString(),
                  };
                  onMutatePermit(
                    auditAndClone(
                      'Live location updated',
                      `${updatedPin.zoneLabel || p.loc || 'UBL'} (${Math.round(updatedPin.x)}, ${Math.round(updatedPin.y)})`,
                      { mapPin: updatedPin }
                    ),
                    [],
                    `Live work location updated to ${updatedPin.zoneLabel || p.loc}.`
                  );
                  onToast('Live work location updated');
                }}
                onClearPin={() => {
                  const { mapPin: _removed, ...rest } = p;
                  onMutatePermit(
                    {
                      ...rest,
                      localAudit: [
                        ...(p.localAudit || []),
                        {
                          by: me.e,
                          name: me.n,
                          role: me.r,
                          decision: 'Live pin cleared',
                          comment: `Reset to ${p.loc}`,
                          ts: new Date().toISOString(),
                        },
                      ],
                    },
                    [],
                    'Work spot reset to area center.'
                  );
                }}
              />
            </div>
          )}

          {isGW ? (
            <>
              <h2>Work</h2>
              <p>{p.desc}</p>
              <div>
                <span className="mu">Method statement / JSA:</span>{' '}
                <span className="vv">
                  {p.ms ? 'Attached' : 'Not attached'}
                  {p.msr ? ` · ${p.msr}` : ''}
                  {p.it ? ` · Item no. ${p.it}` : ''}
                </span>
              </div>
              <div>
                <span className="mu">Other permits:</span>{' '}
                <span className="vv">
                  {(p.op || []).length
                    ? p.op!.map((o) => `${OPS[o.i]} ${o.no}`).join(', ')
                    : 'None'}
                </span>
              </div>
              <div className="mu">Team members</div>
              <ol style={{ margin: '2px 0 8px', paddingLeft: 24 }}>
                {T.length ? T.map((x, i) => <li key={i}>{x}</li>) : <li>None listed</li>}
              </ol>
              <div>
                <span className="mu">Rescue plan attached:</span>{' '}
                <span className="vv">{p.rp ? 'Yes' : `No · ${p.rj}`}</span>
              </div>
              <div>
                <span className="mu">Emergency notes:</span>{' '}
                <span className="vv">{p.em}</span>
              </div>

              <h2>Types of hazards</h2>
              {renderChecklist(HZ, p.hz, false, IH)}

              <details open={defaultOpen} style={{ marginTop: 12 }}>
                <summary>Full permit contents</summary>
                <h2>Job requirements</h2>
                {renderChecklist(JR, p.jr, true, IJ)}
                {p.ts && (
                  <div>
                    <span className="mu">Temporary services:</span>{' '}
                    <span className="vv">{p.ts}</span>
                  </div>
                )}
                <h2>PPE and clothing</h2>
                {renderChecklist(GP, p.gp, false, IGP)}
                {p.po && (
                  <div>
                    <span className="mu">Other:</span> <span className="vv">{p.po}</span>
                  </div>
                )}
                <h2>Precautions</h2>
                {renderChecklist(GR, p.gr, true, IGR)}
                <h2>Isolations / LOTO</h2>
                {p.iso ? (
                  <>
                    <div className="mu">Hazardous energy</div>
                    {renderChecklist(ISE, p.ise, false, IE)}
                    <div className="mu">Methods</div>
                    {renderChecklist(ISM, p.ism, false, IM)}
                    <div className="mu">Preparation for break</div>
                    {renderChecklist(ISP, p.isp, false, IPR)}
                    <div>
                      <span className="mu">Circuit / padlock no.:</span>{' '}
                      <span className="vv">
                        {p.il || '-'} · Proved effective: {p.ok ? 'Yes' : 'No'}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="mu">Not required</div>
                )}
              </details>
            </>
          ) : cfg ? (
            <>
              {cfg.s.filter((x) => !x.det).map(renderCfgSection)}
              <div style={{ marginTop: 8 }}>
                <span className="mu">Other permits:</span>{' '}
                <span className="vv">
                  {(p.op || []).length
                    ? p.op!.map((o) => `${OPS[o.i]} ${o.no}`).join(', ')
                    : 'None'}
                </span>
              </div>
              <div className="mu">Team members</div>
              <ol style={{ margin: '2px 0 8px', paddingLeft: 24 }}>
                {T.length ? T.map((x, i) => <li key={i}>{x}</li>) : <li>None listed</li>}
              </ol>
              <div>
                <span className="mu">Emergency notes:</span>{' '}
                <span className="vv">{p.em}</span>
              </div>
              <details open={defaultOpen} style={{ marginTop: 12 }}>
                <summary>Full permit contents</summary>
                {cfg.s.filter((x) => x.det).map(renderCfgSection)}
              </details>
            </>
          ) : (
            <>
              <h2>Work</h2>
              <div>
                {(p.ty || []).map((i) => `${IT[i]} ${TYPES[i]}`).join(' · ')}
              </div>
              <p>{p.desc}</p>
              <div>
                <span className="mu">Other permits:</span>{' '}
                <span className="vv">
                  {(p.op || []).length
                    ? p.op!.map((o) => `${OPS[o.i]} ${o.no}`).join(', ')
                    : 'None'}
                </span>
              </div>
              <div className="mu">Team members</div>
              <ol style={{ margin: '2px 0 8px', paddingLeft: 24 }}>
                {T.length ? T.map((x, i) => <li key={i}>{x}</li>) : <li>None listed</li>}
              </ol>
              <div>
                <span className="mu">Emergency notes:</span>{' '}
                <span className="vv">{p.em}</span>
              </div>
              <details open={defaultOpen} style={{ marginTop: 12 }}>
                <summary>Full permit contents</summary>
                <h2>PPE and equipment</h2>
                {renderChecklist(PPE, p.pp, false, IP)}
                <h2>Precautions</h2>
                {renderChecklist(PREC, p.pr, true, IR)}
                {isGas && (
                  <>
                    <h2>Gas welding equipment checklist</h2>
                    {renderChecklist(GAS, p.gs, true, IG)}
                  </>
                )}
              </details>
            </>
          )}

          {/* Isolation and LOTO */}
          {isoNeeded(p) && (lotoLines.length > 0 || (lotoIsOpen && lotoCanEdit)) && (
            <>
              <h2>Isolation and lock-out / tag-out</h2>
              <div className="c">
                <div className="mu" style={{ marginBottom: 8 }}>
                  Every energy source that is isolated for this job. Approval needs every line
                  applied and verified; the permit cannot be returned until every lock is removed.
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Energy source</th>
                        <th>Isolation point</th>
                        <th>Lock / tag no.</th>
                        <th>1. Applied</th>
                        <th>2. Verified</th>
                        <th>3. Removed</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {lotoLines.length ? (
                        lotoLines.map((l) => (
                          <tr key={l.id}>
                            <td>
                              <b>{l.src}</b>
                            </td>
                            <td>{l.pt}</td>
                            <td>{l.tag}</td>
                            <td>
                              {l.applied ? (
                                <span className="lts">
                                  ✓ {l.applied.name}
                                  <small>{fmt(l.applied.ts)}</small>
                                </span>
                              ) : lotoIsOpen && lotoIsRec ? (
                                <button
                                  type="button"
                                  className="b s"
                                  onClick={() => handleLotoStep(l.id, 'applied')}
                                >
                                  Apply
                                </button>
                              ) : (
                                <span className="mu">Pending</span>
                              )}
                            </td>
                            <td>
                              {l.verified ? (
                                <span className="lts">
                                  ✓ {l.verified.name}
                                  <small>{fmt(l.verified.ts)}</small>
                                </span>
                              ) : l.applied && lotoIsOpen && lotoIsRev ? (
                                <button
                                  type="button"
                                  className="b s"
                                  onClick={() => handleLotoStep(l.id, 'verified')}
                                >
                                  Verify
                                </button>
                              ) : (
                                <span className="mu">
                                  {l.applied ? 'Awaiting issuer' : '-'}
                                </span>
                              )}
                            </td>
                            <td>
                              {l.removed ? (
                                <span className="lts">
                                  ✓ {l.removed.name}
                                  <small>{fmt(l.removed.ts)}</small>
                                </span>
                              ) : l.applied && lotoIsOpen && lotoIsRec ? (
                                <button
                                  type="button"
                                  className="b s"
                                  onClick={() => handleLotoStep(l.id, 'removed')}
                                >
                                  Remove lock
                                </button>
                              ) : (
                                <span className="mu">-</span>
                              )}
                            </td>
                            <td>
                              {!l.applied && lotoIsOpen && lotoCanEdit && (
                                <button
                                  type="button"
                                  className="b s"
                                  style={{ color: 'var(--wr)' }}
                                  onClick={() => handleLotoDel(l.id)}
                                >
                                  Delete
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} className="mu">
                            No isolation recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {lotoIsOpen && lotoCanEdit && (
                  <div className="g noprint" style={{ marginTop: 10, alignItems: 'end' }}>
                    <div>
                      <label>Energy source</label>
                      <select value={lotoSrc} onChange={(e) => setLotoSrc(e.target.value)}>
                        {LSRC.map((x) => (
                          <option key={x} value={x}>
                            {x}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label>Isolation point</label>
                      <input
                        placeholder="e.g. Panel 3, breaker 12"
                        value={lotoPt}
                        onChange={(e) => setLotoPt(e.target.value)}
                      />
                    </div>
                    <div>
                      <label>Lock / tag no.</label>
                      <input
                        placeholder="e.g. L-014"
                        value={lotoTag}
                        onChange={(e) => setLotoTag(e.target.value)}
                      />
                    </div>
                    <div>
                      <button type="button" className="b" onClick={handleLotoAdd}>
                        Add isolation
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Site photos */}
          {(photos.length > 0 || (lotoIsOpen && canAddPhoto)) && (
            <>
              <h2>Site photos</h2>
              <div className="c">
                <div className="mu" style={{ marginBottom: 8 }}>
                  {canAddPhoto
                    ? 'Add photos of the work area so the issuer and area owner can verify it. Take them with the phone camera.'
                    : 'Photos added by the receiver for verification.'}
                </div>
                {(['before', 'after', 'other'] as const).map((k) => {
                  const q = photos.filter((x) => x.stage === k);
                  return (
                    <div key={k} className="phs">
                      <div className="phh">
                        <b>{PSTG[k]}</b> <span className="mu">{q.length}</span>
                        {lotoIsOpen && canAddPhoto && (
                          <button
                            type="button"
                            className="b s noprint"
                            onClick={() => triggerPhotoPick(k)}
                          >
                            + Add photo
                          </button>
                        )}
                      </div>
                      <div className="phg">
                        {q.length ? (
                          q.map((x) => (
                            <figure key={x.id} className="phf">
                              <img
                                loading="lazy"
                                src={photoUrl(x.id, pub ? p.tok : undefined)}
                                alt={PSTG[k]}
                                onClick={() => setLightboxId(x.id)}
                              />
                              <figcaption>
                                {userName(users, x.e)} · {fmt(x.ts)}
                                {lotoIsOpen && (me.r === 'Administrator' || x.e === me.e) && (
                                  <>
                                    {' '}
                                    <a
                                      href="#"
                                      className="noprint"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        void handlePhotoDel(x.id);
                                      }}
                                    >
                                      remove
                                    </a>
                                  </>
                                )}
                              </figcaption>
                            </figure>
                          ))
                        ) : (
                          <span className="mu">None yet</span>
                        )}
                      </div>
                    </div>
                  );
                })}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => void handlePhotoChange(e.target.files?.[0])}
                />
              </div>
            </>
          )}

          {/* RAMS */}
          {ramsEnabled && (
            <>
              <h2>RAMS · Risk Assessment and Method Statement</h2>
              <div className="c ramsview">
                <RamsView permit={p} />
                {(p.ramsDocs || []).length > 0 && (
                  <>
                    <hr style={{ border: 0, borderTop: '1px solid var(--ln)', margin: '12px 0' }} />
                    <b>Supporting RAMS documents</b>
                    {(p.ramsDocs || []).map((d, idx) => (
                      <div key={idx}>
                        <a href={d.data} download={d.name} target="_blank" rel="noreferrer">
                          {d.name}
                        </a>{' '}
                        · {fmt(d.ts)}
                      </div>
                    ))}
                  </>
                )}
                {(me.r === 'Administrator' || me.r === 'Issuer' || me.r === 'Area Owner') && (
                  <div className="no" style={{ marginTop: 10 }}>
                    <label>Add supporting RAMS document (PDF, image or document)</label>
                    <input
                      type="file"
                      accept="application/pdf,image/*,.doc,.docx"
                      capture="environment"
                      onChange={(e) => {
                        void handleAttachDoc(e.target.files?.[0], 'ramsDocs');
                        e.target.value = '';
                      }}
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {/* Toolbox Talk */}
          {me.r !== 'Viewer' && toolboxEnabled && (
            <>
              <h2>Toolbox Talk scan / attachment</h2>
              <div className="c">
                <div className="mu noprint">
                  Safety personnel can scan a signed Toolbox Talk with the phone camera or upload
                  an existing PDF/image. The file is attached to this permit record.
                </div>
                <label className="noprint">Scan with phone camera or choose a document</label>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  capture="environment"
                  onChange={(e) => {
                    void handleAttachDoc(e.target.files?.[0], 'toolboxDocs');
                    e.target.value = '';
                  }}
                />
                <div className="mu">
                  {(p.toolboxDocs || []).length
                    ? `${p.toolboxDocs!.length} attachment(s) saved`
                    : 'No Toolbox Talk attachment yet'}
                </div>
                {(p.toolboxDocs || []).map((d, idx) => (
                  <div key={idx}>
                    <a href={d.data} download={d.name} target="_blank" rel="noreferrer">
                      {d.name}
                    </a>{' '}
                    · {fmt(d.ts)}
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Digital handover & site handback */}
          {handovers.length > 0 && (
            <>
              <h2>Digital handover &amp; site handback</h2>
              <div className="c" style={{ padding: 10 }}>
                {handovers.map((x, i) => (
                  <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--ln)' }}>
                    <b>
                      {x.stage === 'pre_work'
                        ? 'Pre-work handover acknowledgement'
                        : 'Site handback acknowledgement'}
                    </b>
                    <div>{x.note || ''}</div>
                    <div className="mu">
                      {x.name} · {x.role} · {fmt(x.ts)} · account {x.by}
                    </div>
                    <div className="mu">Name confirmed: {x.typedName || x.name}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Review history */}
          {(p.reviewNotes || []).length > 0 && (
            <>
              <h2>Review history</h2>
              <div className="c" style={{ padding: 10 }}>
                {(p.reviewNotes || []).map((r, i) => (
                  <div key={i} style={{ padding: '7px 0', borderBottom: '1px solid var(--ln)' }}>
                    <b>
                      {r.role} · {r.name}
                    </b>
                    <div className="mu">
                      {fmt(r.ts)} · {r.decision || 'Reviewed'}
                    </div>
                    {r.comment ? (
                      <div>{r.comment}</div>
                    ) : (
                      <div className="mu">No additional comments.</div>
                    )}
                    <div className="mu">Full permit review acknowledged</div>
                  </div>
                ))}
              </div>
            </>
          )}

          <h2>Permit issue</h2>
          <table>
            <tbody>{renderSignRows(p.sig || [], 'Issue')}</tbody>
          </table>

          {isGW && (
            <>
              <h2>Daily updates</h2>
              <table>
                <tbody>
                  {(p.days || []).length ? (
                    (p.days || []).map((d, idx) => (
                      <tr key={idx}>
                        <td>
                          {d.date}
                          <div className="mu">Hazard free: {d.hf}</div>
                          <div className="mu">{d.note || ''}</div>
                        </td>
                        {R.map((r, i) => (
                          <td key={r}>
                            {d.sg[i] ? (
                              <>
                                {stamp(d.sg[i])}
                                <div className="mu">
                                  {d.sg[i].name} · {fmt(d.sg[i].ts)}
                                </div>
                              </>
                            ) : (
                              <span className="mu">pending {r}</span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="mu">
                        No daily updates yet. Day 1 is covered by the permit approval.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          <h2>Permit return</h2>
          <table>
            <tbody>{renderSignRows(p.ret || [], 'Return')}</tbody>
          </table>
          {p.ret?.[0]?.outcome && <div className="mu">{p.ret[0].outcome}</div>}
        </div>
      </div>

      {!forBatchPrint && (
        <div className="print-only mu" id="pstamp" style={{ textAlign: 'center', marginTop: 6 }} />
      )}

      {lightboxId !== null && (
        <div className="ovl" onClick={() => setLightboxId(null)}>
          <img
            src={photoUrl(lightboxId, pub ? p.tok : undefined)}
            alt="Permit photo preview"
            style={{ maxWidth: '96vw', maxHeight: '90vh', borderRadius: 16, boxShadow: '0 20px 60px #000a' }}
          />
        </div>
      )}
    </div>
  );
}
