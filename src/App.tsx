import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminConsole } from './components/AdminConsole';
import { ApprovalQueue } from './components/ApprovalQueue';
import { LoginView, RecoveryKeyView, SetupView } from './components/AuthViews';
import { ContactsView } from './components/ContactsView';
import { Dashboard } from './components/Dashboard';
import { DialogModal, type DialogState } from './components/DialogModal';
import { InboxView } from './components/InboxView';
import { LiveBoard } from './components/LiveBoard';
import { PermitCard } from './components/PermitCard';
import {
  EditReturnedPermit,
  NewPermitForm,
  type NewPermitFormHandle,
} from './components/PermitForms';
import { PermitList } from './components/PermitList';
import { SignModal, type SignRequest } from './components/SignModal';
import { TopBar } from './components/TopBar';
import { BUILD, KN } from './data/permitConfig';
import type {
  ActivityItem,
  AppStateResponse,
  AppView,
  DraftMeta,
  Note,
  Permit,
  SignEntry,
  Site,
  User,
} from './types';
import {
  api,
  apiR,
  awaitsMe,
  batchState,
  dKey,
  isOverdueP,
  makeNote,
  setSessionId,
  tos,
} from './utils/permitHelpers';

function getInitialDark(): boolean {
  try {
    const saved = localStorage.getItem('ptw_theme');
    if (saved) {
      document.documentElement.dataset.theme = saved;
      return saved === 'dark';
    }
  } catch {
    // ignore storage errors
  }
  return typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
}

const VIEWER_USER: User = {
  e: '',
  n: 'Verification Viewer',
  r: 'Viewer',
  d: [],
  site: '',
  co: null,
  phone: '',
};

export default function App() {
  const verifyToken = useMemo(() => {
    const m = window.location.pathname.match(/^\/verify\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }, []);
  const pub = Boolean(verifyToken);

  const [dark, setDark] = useState<boolean>(getInitialDark);
  const [loaded, setLoaded] = useState(false);

  const [me, setMe] = useState<User | null>(null);
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [recoveryKey, setRecoveryKey] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [permits, setPermits] = useState<Permit[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [drafts, setDrafts] = useState<DraftMeta[]>([]);
  const [notice, setNotice] = useState('');
  const [emailMode, setEmailMode] = useState<'file' | 'smtp'>('file');
  const [enabledTypes, setEnabledTypes] = useState<string[]>([
    'GW',
    'EX',
    'HW',
    'WH',
    'HO',
    'WO',
    'CS',
  ]);
  const [ramsEnabled, setRamsEnabled] = useState(false);
  const [toolboxEnabled, setToolboxEnabled] = useState(false);
  const [batchKinds, setBatchKinds] = useState<string[]>(['GW']);
  const [base, setBase] = useState(() => `${window.location.origin}/`);

  const [pubPermit, setPubPermit] = useState<Permit | null>(null);
  const [pubErr, setPubErr] = useState(false);

  const [view, setView] = useState<AppView>('list');
  const [nk, setNk] = useState('GW');
  const [curPermitId, setCurPermitId] = useState<number | null>(null);
  const [tab, setTab] = useState<'pending' | 'active' | 'closed'>('pending');
  const [statusMsg, setStatusMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [deskBarOpen, setDeskBarOpen] = useState(false);
  const [blocker, setBlocker] = useState<{ title: string; message: string; list: Permit[] } | null>(
    null
  );

  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [signRequest, setSignRequest] = useState<SignRequest | null>(null);

  const meRef = useRef(me);
  const permitsRef = useRef(permits);
  const notesRef = useRef(notes);
  const viewRef = useRef(view);
  const signRef = useRef(signRequest);
  meRef.current = me;
  permitsRef.current = permits;
  notesRef.current = notes;
  viewRef.current = view;
  signRef.current = signRequest;

  const snapRef = useRef<Record<string, string>>({});
  const pendRef = useRef<Record<string, number>>({});
  const lastPayloadRef = useRef<string>('');
  const knownNoteIdsRef = useRef<Set<string> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const newFormRef = useRef<NewPermitFormHandle | null>(null);

  // Sync body classes expected by src/index.css
  useEffect(() => {
    document.body.classList.toggle('shell', Boolean(me && !pub));
    document.body.classList.toggle('formview', view === 'new');
    document.body.classList.toggle('adm', Boolean(me && me.r === 'Administrator'));
    return () => {
      document.body.classList.remove('shell', 'formview', 'adm');
    };
  }, [me, pub, view]);

  // Desktop-mode warning on phones
  useEffect(() => {
    try {
      if (sessionStorage.getItem('ptwdesk')) return;
      const small = Math.min(window.screen.width, window.screen.height) <= 600;
      if (
        window.matchMedia('(pointer:coarse)').matches &&
        small &&
        window.innerWidth > 700
      ) {
        setDeskBarOpen(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const dismissDeskBar = useCallback(() => {
    try {
      sessionStorage.setItem('ptwdesk', '1');
    } catch {
      // ignore
    }
    setDeskBarOpen(false);
  }, []);

  const toggleTheme = useCallback(() => {
    setDark((prev) => {
      const next = prev ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem('ptw_theme', next);
      } catch {
        // ignore
      }
      return !prev;
    });
  }, []);

  const showToast = useCallback((msgText: string) => {
    setToastMsg(msgText);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (msgText) {
      toastTimerRef.current = setTimeout(() => {
        setToastMsg('');
      }, 2800);
    }
  }, []);

  const showAlert = useCallback((message: string) => {
    return new Promise<void>((resolve) => {
      setDialog({ type: 'alert', message, resolve });
    });
  }, []);

  const showConfirm = useCallback((message: string) => {
    return new Promise<boolean>((resolve) => {
      setDialog({ type: 'confirm', message, resolve: (v) => resolve(Boolean(v)) });
    });
  }, []);

  const showPrompt = useCallback((message: string, defaultValue = '') => {
    return new Promise<string | null>((resolve) => {
      setDialog({ type: 'prompt', message, defaultValue, resolve });
    });
  }, []);

  const flushDirty = useCallback((nextPermits: Permit[], nextNotes: Note[]) => {
    if (!meRef.current) return;
    nextPermits.forEach((p) => {
      const j = JSON.stringify(p);
      const k = `p${p.id}`;
      if (snapRef.current[k] !== j && !pendRef.current[k]) {
        pendRef.current[k] = 1;
        void api('/api/permit', p).then((r) => {
          pendRef.current[k] = 0;
          if (r) snapRef.current[k] = j;
          const latest = permitsRef.current.find((x) => x.id === p.id);
          if (r && latest && JSON.stringify(latest) !== snapRef.current[k]) {
            flushDirty(permitsRef.current, notesRef.current);
          }
        });
      }
    });
    nextNotes.forEach((n) => {
      const j = JSON.stringify(n);
      const k = `n${n.id}`;
      if (snapRef.current[k] !== j && !pendRef.current[k]) {
        pendRef.current[k] = 1;
        void api('/api/notes', [n]).then((r) => {
          pendRef.current[k] = 0;
          if (r) snapRef.current[k] = j;
          const latest = notesRef.current.find((x) => x.id === n.id);
          if (r && latest && JSON.stringify(latest) !== snapRef.current[k]) {
            flushDirty(permitsRef.current, notesRef.current);
          }
        });
      }
    });
  }, []);

  const pull = useCallback(async (force = false) => {
    const s = await api<AppStateResponse>('/api/state');
    if (!s) {
      setLoaded(true);
      return;
    }
    if (s.build && s.build !== BUILD) {
      window.location.reload();
      return;
    }
    const incoming = (s.notes || []).filter((n) => s.me && n.to === s.me.e && !n.rd);
    const incomingIds = new Set(incoming.map((n) => String(n.id)));
    if (knownNoteIdsRef.current === null) {
      knownNoteIdsRef.current = incomingIds;
    } else {
      knownNoteIdsRef.current = incomingIds;
    }

    if (!force && (signRef.current || viewRef.current === 'new' || viewRef.current === 'edit')) {
      if (s.users && meRef.current) setUsers(s.users);
      if (s.activity) setActivity(s.activity);
      if (s.sites) setSites(s.sites);
      if (Array.isArray(s.permit_types)) setEnabledTypes(s.permit_types);
      if (s.notice !== undefined) setNotice(s.notice || '');
      if (s.base) setBase(s.base);
      setRamsEnabled(s.rams_enabled === true);
      setToolboxEnabled(s.toolbox_enabled === true);
      setDrafts(s.drafts || []);
      setBatchKinds(s.batch_kinds || ['GW']);
      setLoaded(true);
      return;
    }

    const serialized = JSON.stringify(s);
    if (!force && serialized === lastPayloadRef.current) {
      setLoaded(true);
      return;
    }
    lastPayloadRef.current = serialized;

    const prevMe = meRef.current;
    const nextMe = s.me || null;
    setUsers(s.users || []);
    setMe(nextMe);
    if (s.base) setBase(s.base);
    if (s.activity) setActivity(s.activity);
    setSetupNeeded(Boolean(s.setup));
    setNotice(s.notice || '');
    if (s.email_mode) setEmailMode(s.email_mode);
    setRamsEnabled(s.rams_enabled === true);
    setToolboxEnabled(s.toolbox_enabled === true);
    setDrafts(s.drafts || []);
    setBatchKinds(s.batch_kinds || ['GW']);
    if (s.sites) setSites(s.sites);
    if (Array.isArray(s.permit_types)) setEnabledTypes(s.permit_types);

    const localDirtyPermits = permitsRef.current.filter(
      (p) => snapRef.current[`p${p.id}`] !== JSON.stringify(p)
    );
    const localDirtyNotes = notesRef.current.filter(
      (n) => snapRef.current[`n${n.id}`] !== JSON.stringify(n)
    );

    const srvPermits = s.permits || [];
    const mergedPermits = srvPermits
      .map((p) => localDirtyPermits.find((l) => l.id === p.id) || p)
      .concat(localDirtyPermits.filter((l) => !srvPermits.some((p) => p.id === l.id)));

    const srvNotes = s.notes || [];
    const mergedNotes = srvNotes.concat(
      localDirtyNotes.filter((l) => !srvNotes.some((n) => n.id === l.id))
    );

    const nextSnap: Record<string, string> = {};
    srvPermits.forEach((p) => {
      nextSnap[`p${p.id}`] = JSON.stringify(p);
    });
    srvNotes.forEach((n) => {
      nextSnap[`n${n.id}`] = JSON.stringify(n);
    });
    snapRef.current = nextSnap;

    permitsRef.current = mergedPermits;
    notesRef.current = mergedNotes;
    setPermits(mergedPermits);
    setNotes(mergedNotes);

    if (!nextMe) {
      setView('list');
    } else if (!prevMe && nextMe.r === 'Administrator') {
      setView('a_over');
    }
    setLoaded(true);
  }, []);

  const loadPublic = useCallback(async () => {
    if (!verifyToken) return;
    const s = await api<{
      permit: Permit;
      base: string;
      sites: Site[];
      rams_enabled: boolean;
      users: User[];
    }>(`/api/verify/${encodeURIComponent(verifyToken)}`);
    if (!s || !s.permit) {
      setPubErr(true);
      setPubPermit(null);
      setLoaded(true);
      return;
    }
    setPubErr(false);
    setPubPermit(s.permit);
    if (s.base) setBase(s.base);
    if (s.sites) setSites(s.sites);
    setRamsEnabled(Boolean(s.rams_enabled));
    if (s.users) setUsers(s.users);
    setLoaded(true);
  }, [verifyToken]);

  useEffect(() => {
    if (pub) {
      void loadPublic();
      const iv = setInterval(() => void loadPublic(), 10000);
      return () => clearInterval(iv);
    } else {
      void pull(true);
      const iv = setInterval(() => void pull(false), 10000);
      return () => clearInterval(iv);
    }
  }, [pub, loadPublic, pull]);

  const navigate = useCallback((nextView: AppView) => {
    setStatusMsg('');
    setView(nextView);
    window.scrollTo(0, 0);
  }, []);

  const handleLeaveForm = useCallback(
    async (discard = false) => {
      if (viewRef.current === 'new') {
        if (newFormRef.current) {
          await newFormRef.current.leave(discard);
        } else {
          setView('list');
          window.scrollTo(0, 0);
        }
      } else {
        setView('card');
        window.scrollTo(0, 0);
      }
    },
    []
  );

  const handleGoHome = useCallback(async () => {
    if (!meRef.current || pub) return;
    if (viewRef.current === 'new' || viewRef.current === 'edit') {
      await handleLeaveForm(false);
      return;
    }
    setStatusMsg('');
    setView(meRef.current.r === 'Administrator' ? 'a_over' : 'list');
    window.scrollTo(0, 0);
  }, [pub, handleLeaveForm]);

  const handleLogout = useCallback(async () => {
    await apiR('/api/logout', {});
    setSessionId('');
    setMe(null);
    setPermits([]);
    setNotes([]);
    setDrafts([]);
    setRecoveryKey('');
    setCurPermitId(null);
    setStatusMsg('');
    lastPayloadRef.current = '';
    snapRef.current = {};
    await pull(true);
  }, [pull]);

  const startNewPermit = useCallback(
    (kind: string) => {
      if (me && me.r === 'Receiver') {
        const od = permits.filter((p) => p.by === me.e && isOverdueP(p));
        if (od.length) {
          setBlocker({
            title: 'Return your overdue permits first',
            message:
              'These permits were not returned on time. Return them before you start or sign a new permit.',
            list: od,
          });
          return;
        }
      }
      setNk(kind);
      setStatusMsg('');
      setView('new');
      window.scrollTo(0, 0);
    },
    [me, permits]
  );

  const handleDeleteDraft = useCallback(
    async (kind: string) => {
      if (!me) return;
      const ok = await showConfirm('Delete this saved draft?');
      if (!ok) return;
      try {
        localStorage.removeItem(dKey(me.e, kind));
      } catch {
        // ignore
      }
      await apiR('/api/draft', { kind, delete: true });
      setDrafts((prev) => prev.filter((x) => x.kind !== kind));
    },
    [me, showConfirm]
  );

  const handleDraftMetaChange = useCallback(
    (kind: string, updatedIso: string | null, pct?: number | null) => {
      setDrafts((prev) => {
        if (updatedIso === null) {
          return prev.filter((x) => x.kind !== kind);
        }
        const entry: DraftMeta = {
          kind,
          updated: updatedIso,
          pct: typeof pct === 'number' ? pct : null,
        };
        const rest = prev.filter((x) => x.kind !== kind);
        return [...rest, entry];
      });
    },
    []
  );

  const mutateAndSavePermit = useCallback(
    (
      updatedPermit: Permit,
      notifications: { to: string; sub: string }[] = [],
      nextMsg?: string
    ) => {
      const nextPermits = permitsRef.current.some((p) => p.id === updatedPermit.id)
        ? permitsRef.current.map((p) => (p.id === updatedPermit.id ? updatedPermit : p))
        : [...permitsRef.current, updatedPermit];

      const newNotes = notifications.map((n) => makeNote(n.to, n.sub, updatedPermit.id));
      const nextNotes = newNotes.length ? [...notesRef.current, ...newNotes] : notesRef.current;

      permitsRef.current = nextPermits;
      notesRef.current = nextNotes;
      setPermits(nextPermits);
      if (newNotes.length) setNotes(nextNotes);
      if (nextMsg !== undefined) setStatusMsg(nextMsg);

      flushDirty(nextPermits, nextNotes);
    },
    [flushDirty]
  );

  const handlePermitSubmitted = useCallback(
    async (permit: Permit, extraNotes: { to: string; sub: string }[]) => {
      mutateAndSavePermit(
        permit,
        extraNotes,
        `${permit.no} saved and sent for confirmation.`
      );
      setCurPermitId(permit.id);
      setTab('pending');
      setView('card');
      window.scrollTo(0, 0);
    },
    [mutateAndSavePermit]
  );

  const handleEditResubmit = useCallback(
    (updatedPermit: Permit, summary: string) => {
      const nextRecipients = tos(updatedPermit, 'Issuer', users).concat(
        tos(updatedPermit, 'Area Owner', users)
      );
      const uniqueRecipients = Array.from(new Set(nextRecipients));
      const nextNotes = uniqueRecipients.map((to) => ({
        to,
        sub: `${updatedPermit.no} was updated after review and resubmitted: ${summary}`,
      }));
      const stamped: Permit = {
        ...updatedPermit,
        localAudit: [
          ...(updatedPermit.localAudit || []),
          {
            ts: new Date().toISOString(),
            actor: me?.e || '',
            name: me?.n || '',
            role: me?.r || '',
            action: 'Permit edited and resubmitted',
            detail: summary,
          },
        ],
      };
      mutateAndSavePermit(
        stamped,
        nextNotes,
        `${updatedPermit.no} updated and resubmitted for review.`
      );
      setView('card');
      window.scrollTo(0, 0);
    },
    [me, users, mutateAndSavePermit]
  );

  const handleBatchApprove = useCallback(
    (ids: number[]) => {
      if (!me) return;
      let count = 0;
      const skipped: string[] = [];
      let nextPermits = [...permitsRef.current];
      const newNotes: Note[] = [];

      ids.forEach((id) => {
        const idx = nextPermits.findIndex((x) => x.id === id);
        const p = idx >= 0 ? nextPermits[idx] : undefined;
        if (!p || !awaitsMe(p, me) || !batchState(p, batchKinds).ok) {
          skipped.push(p ? p.no : String(id));
          return;
        }
        const nowIso = new Date().toISOString();
        const sigEntry: SignEntry = {
          e: me.e,
          ph: me.phone || '',
          outcome: '',
          hf: '',
          note: '',
          reason: '',
          reviewComment: `Approved in a batch of ${ids.length}`,
          readConfirmed: true,
          role: me.r,
          name: me.n,
          ts: nowIso,
        };
        const updated: Permit = {
          ...p,
          sig: [...(p.sig || []), sigEntry],
          reviewNotes: [
            ...(p.reviewNotes || []),
            {
              e: me.e,
              role: me.r,
              name: me.n,
              comment: `Approved in a batch of ${ids.length}`,
              decision: 'Approved',
              ts: nowIso,
              readConfirmed: true,
            },
          ],
          workflowState: '',
          workflowRequest: null,
          localAudit: [
            ...(p.localAudit || []),
            {
              ts: nowIso,
              actor: me.e,
              name: me.n,
              role: me.r,
              action: 'Approved in batch',
              detail: `Batch of ${ids.length}`,
            },
          ],
        };
        nextPermits[idx] = updated;

        const sigLen = updated.sig.length;
        const nextRole = sigLen === 2 ? 'Area Owner' : sigLen === 3 ? 'Receiver' : '';
        if (nextRole) {
          tos(updated, nextRole, users).forEach((to) => {
            newNotes.push(
              makeNote(
                to,
                `${updated.no} permit ${
                  sigLen === 3 ? 'approved. Work may start.' : 'needs your confirmation'
                }`,
                updated.id
              )
            );
          });
        }
        count++;
      });

      const nextNotes = newNotes.length ? [...notesRef.current, ...newNotes] : notesRef.current;
      permitsRef.current = nextPermits;
      notesRef.current = nextNotes;
      setPermits(nextPermits);
      if (newNotes.length) setNotes(nextNotes);
      setStatusMsg(
        `${count} permit${count === 1 ? '' : 's'} approved${
          skipped.length ? `. Not approved: ${skipped.join(', ')}.` : '.'
        }`
      );
      flushDirty(nextPermits, nextNotes);
    },
    [me, batchKinds, users, flushDirty]
  );

  const handleMarkAllRead = useCallback(() => {
    if (!me) return;
    let changed = false;
    const nextNotes = notesRef.current.map((n) => {
      if (n.to === me.e && !n.rd) {
        changed = true;
        return { ...n, rd: true };
      }
      return n;
    });
    if (changed) {
      notesRef.current = nextNotes;
      setNotes(nextNotes);
      flushDirty(permitsRef.current, nextNotes);
    }
  }, [me, flushDirty]);

  const handleOpenNote = useCallback(
    (noteId: number, pid: number) => {
      const nextNotes = notesRef.current.map((n) =>
        n.id === noteId ? { ...n, rd: true } : n
      );
      notesRef.current = nextNotes;
      setNotes(nextNotes);
      flushDirty(permitsRef.current, nextNotes);
      setCurPermitId(pid);
      setStatusMsg('');
      setView('card');
      window.scrollTo(0, 0);
    },
    [flushDirty]
  );

  const handleAdminCancelPermit = useCallback(
    (p: Permit, sig: SignEntry) => {
      const updated: Permit = {
        ...p,
        cx: sig,
      };
      const recipients = Array.from(
        new Set([
          ...tos(updated, 'Receiver', users),
          ...tos(updated, 'Issuer', users),
          ...tos(updated, 'Area Owner', users),
        ])
      );
      const extraNotes = recipients.map((to) => ({
        to,
        sub: `${updated.no} was cancelled by the administrator: ${sig.reason || ''}`,
      }));
      mutateAndSavePermit(updated, extraNotes);
    },
    [users, mutateAndSavePermit]
  );

  const handleAdminResetPermits = useCallback(async () => {
    await api('/api/reset', {});
    lastPayloadRef.current = '';
    snapRef.current = {};
    setCurPermitId(null);
    await pull(true);
  }, [pull]);

  const unreadCount = useMemo(
    () => (me ? notes.filter((n) => n.to === me.e && !n.rd).length : 0),
    [me, notes]
  );

  const queueCount = useMemo(() => {
    if (!me || (me.r !== 'Issuer' && me.r !== 'Area Owner')) return 0;
    return permits.filter(
      (p) =>
        (p.sig || []).length < 3 &&
        !p.cx &&
        awaitsMe(p, me) &&
        tos(p, me.r, users).includes(me.e)
    ).length;
  }, [me, permits, users]);

  const currentPermit = useMemo(
    () => permits.find((p) => p.id === curPermitId),
    [permits, curPermitId]
  );

  return (
    <>
      <div id="deskBar" className="deskbar" hidden={!deskBarOpen}>
        <span>
          Desktop site is turned on in your phone browser. Turn it off for a clearer mobile
          layout.
        </span>
        <button type="button" onClick={dismissDeskBar}>
          OK
        </button>
      </div>

      <div className="w">
        <TopBar
          me={me}
          pub={pub}
          view={view}
          notice={notice}
          unreadCount={unreadCount}
          queueCount={queueCount}
          dark={dark}
          onToggleTheme={toggleTheme}
          onGoHome={() => void handleGoHome()}
          onNavigate={navigate}
          onLogout={() => void handleLogout()}
          onLeaveForm={(discard) => void handleLeaveForm(discard)}
        />

        <div id="app">
          {!loaded ? null : pub ? (
            pubErr || !pubPermit ? (
              <div className="c">
                <h2>Permit not found</h2>
                <div className="mu">This verification link is invalid or has expired.</div>
              </div>
            ) : (
              <PermitCard
                permit={pubPermit}
                me={VIEWER_USER}
                pub
                base={base}
                sites={sites}
                users={users}
                activity={activity}
                ramsEnabled={ramsEnabled}
                toolboxEnabled={false}
                onBack={() => {}}
                onEdit={() => {}}
                onMutatePermit={() => {}}
                onPullRefresh={loadPublic}
                onRequestSign={() => {}}
                onAlert={showAlert}
                onConfirm={showConfirm}
                onPrompt={showPrompt}
                onToast={showToast}
              />
            )
          ) : recoveryKey ? (
            <RecoveryKeyView
              recoveryKey={recoveryKey}
              onAlert={(m) => void showAlert(m)}
              onContinue={() => {
                setRecoveryKey('');
                void pull(true);
              }}
            />
          ) : setupNeeded && !me ? (
            <SetupView
              onComplete={async (key) => {
                setRecoveryKey(key);
                await pull(true);
              }}
            />
          ) : !me ? (
            <LoginView
              notice={notice}
              emailMode={emailMode}
              onSignedIn={() => pull(true)}
              onEmailModeChange={setEmailMode}
            />
          ) : view === 'new' ? (
            <NewPermitForm
              ref={newFormRef}
              kind={nk}
              me={me}
              sites={sites}
              users={users}
              activity={activity}
              enabledTypes={enabledTypes}
              ramsEnabled={ramsEnabled}
              onAlert={showAlert}
              onConfirm={showConfirm}
              onRequestSign={setSignRequest}
              onDraftMetaChange={handleDraftMetaChange}
              onPermitSubmitted={handlePermitSubmitted}
              onLeaveComplete={() => {
                setView('list');
                window.scrollTo(0, 0);
              }}
            />
          ) : view === 'edit' ? (
            <EditReturnedPermit
              permit={currentPermit}
              me={me}
              sites={sites}
              ramsEnabled={ramsEnabled}
              onSaveResubmit={handleEditResubmit}
              onCancel={() => {
                setView('card');
                window.scrollTo(0, 0);
              }}
            />
          ) : view === 'card' ? (
            <PermitCard
              permit={currentPermit}
              me={me}
              pub={false}
              base={base}
              sites={sites}
              users={users}
              activity={activity}
              ramsEnabled={ramsEnabled}
              toolboxEnabled={toolboxEnabled}
              onBack={() => {
                setStatusMsg('');
                setView(me.r === 'Administrator' ? 'a_per' : 'list');
                window.scrollTo(0, 0);
              }}
              onEdit={() => {
                setView('edit');
                window.scrollTo(0, 0);
              }}
              onMutatePermit={mutateAndSavePermit}
              onPullRefresh={() => pull(true)}
              onRequestSign={setSignRequest}
              onAlert={showAlert}
              onConfirm={showConfirm}
              onPrompt={showPrompt}
              onToast={showToast}
            />
          ) : view === 'inbox' ? (
            <InboxView
              me={me}
              notes={notes}
              onBack={() => {
                setView(me.r === 'Administrator' ? 'a_over' : 'list');
                window.scrollTo(0, 0);
              }}
              onMarkAllRead={handleMarkAllRead}
              onOpenNote={handleOpenNote}
            />
          ) : me.r === 'Administrator' || view.startsWith('a_') ? (
            <AdminConsole
              view={view.startsWith('a_') ? view : 'a_over'}
              me={me}
              permits={permits}
              users={users}
              sites={sites}
              activity={activity}
              notice={notice}
              base={base}
              enabledTypes={enabledTypes}
              ramsEnabled={ramsEnabled}
              toolboxEnabled={toolboxEnabled}
              batchKinds={batchKinds}
              onNavigate={navigate}
              onOpenPermit={(id) => {
                setCurPermitId(id);
                setView('card');
                window.scrollTo(0, 0);
              }}
              onUpdateNotice={setNotice}
              onUpdateTypes={setEnabledTypes}
              onUpdateRams={setRamsEnabled}
              onUpdateToolbox={setToolboxEnabled}
              onUpdateBatchKinds={setBatchKinds}
              onUpdateSites={setSites}
              onCancelPermit={handleAdminCancelPermit}
              onResetAllPermits={handleAdminResetPermits}
              onPullRefresh={() => pull(true)}
              onAlert={showAlert}
              onConfirm={showConfirm}
              onPrompt={showPrompt}
              onShowNewRecoveryKey={(k) => setRecoveryKey(k)}
              onRequestSign={setSignRequest}
              onToast={showToast}
            />
          ) : view === 'queue' && (me.r === 'Issuer' || me.r === 'Area Owner') ? (
            <ApprovalQueue
              me={me}
              permits={permits}
              sites={sites}
              users={users}
              batchKinds={batchKinds}
              onOpenPermit={(id) => {
                setCurPermitId(id);
                setView('card');
                window.scrollTo(0, 0);
              }}
              onBatchApprove={handleBatchApprove}
            />
          ) : view === 'live' && me.r !== 'Receiver' ? (
            <LiveBoard
              permits={permits}
              sites={sites}
              users={users}
              onOpenPermit={(id) => {
                setCurPermitId(id);
                setView('card');
                window.scrollTo(0, 0);
              }}
            />
          ) : view === 'dash' && me.r !== 'Receiver' ? (
            <Dashboard
              permits={permits}
              sites={sites}
              activity={activity}
              onOpenPermit={(id) => {
                setCurPermitId(id);
                setView('card');
                window.scrollTo(0, 0);
              }}
              onAlert={showAlert}
            />
          ) : view === 'contacts' ? (
            <ContactsView me={me} users={users} sites={sites} />
          ) : (
            <PermitList
              me={me}
              permits={permits}
              users={users}
              drafts={drafts}
              enabledTypes={enabledTypes}
              tab={tab}
              statusMsg={statusMsg}
              onSelectTab={setTab}
              onStartNew={startNewPermit}
              onDeleteDraft={(k) => void handleDeleteDraft(k)}
              onOpenPermit={(id) => {
                setCurPermitId(id);
                setStatusMsg('');
                setView('card');
                window.scrollTo(0, 0);
              }}
            />
          )}
        </div>
      </div>

      {blocker && (
        <div id="blk" className="ovl">
          <div
            className="c"
            style={{ maxWidth: 540, width: '100%', borderTop: '8px solid var(--wr)', margin: 0 }}
          >
            <h2 style={{ marginTop: 0 }}>{blocker.title}</h2>
            <div>{blocker.message}</div>
            <div style={{ margin: '14px 0' }}>
              {blocker.list.map((p) => (
                <div key={p.id} className="blkrow">
                  <div>
                    <b>{p.no || 'Permit'}</b> · {KN[p.kind] || p.kind}
                    <div className="mu">
                      {p.date}
                      {p.end && p.end !== p.date ? ` to ${p.end}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="b"
                    onClick={() => {
                      setBlocker(null);
                      setCurPermitId(p.id);
                      setView('card');
                      window.scrollTo(0, 0);
                    }}
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
            <button type="button" className="b s" onClick={() => setBlocker(null)}>
              Close
            </button>
          </div>
        </div>
      )}

      <div id="ptoast" className="ptoast" hidden={!toastMsg}>
        {toastMsg}
      </div>

      <SignModal request={signRequest} me={me} onClose={() => setSignRequest(null)} />
      <DialogModal dialog={dialog} onClose={() => setDialog(null)} />
    </>
  );
}
