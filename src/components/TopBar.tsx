import React, { useEffect, useRef } from 'react';
import { NAVICO } from '../data/permitConfig';
import type { AppView, User } from '../types';
import { ThemeIcon, Uic } from './Icons';

export function TopBar({
  me,
  pub,
  view,
  notice,
  unreadCount,
  queueCount,
  dark,
  onToggleTheme,
  onGoHome,
  onNavigate,
  onLogout,
  onLeaveForm,
}: {
  me: User | null;
  pub: boolean;
  view: AppView;
  notice: string;
  unreadCount: number;
  queueCount: number;
  dark: boolean;
  onToggleTheme: () => void;
  onGoHome: () => void;
  onNavigate: (v: AppView) => void;
  onLogout: () => void;
  onLeaveForm: (discard?: boolean) => void;
}) {
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fitTop = () => {
      const t = topRef.current;
      if (!t) return;
      t.classList.remove('wrap');
      if (window.innerWidth > 940) return;
      const b = t.querySelector<HTMLElement>('.brand');
      const r = t.querySelector<HTMLElement>('.tright');
      if (b && r && r.offsetTop > b.offsetTop + 20) {
        t.classList.add('wrap');
      }
    };
    fitTop();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(fitTop, 120);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      if (timer) clearTimeout(timer);
    };
  }, [me, view, pub, queueCount, unreadCount]);

  const initials = me
    ? String(me.n || '?')
        .split(/\s+/)
        .map((x) => x[0] || '')
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '';

  const adminTabs: [AppView, string][] = [
    ['a_over', 'Overview'],
    ['a_live', 'Live board'],
    ['a_acc', 'Accounts'],
    ['a_str', 'Sites'],
    ['a_types', 'Permit types'],
    ['a_per', 'Permits'],
    ['a_log', 'Audit log'],
    ['a_set', 'Settings'],
  ];

  const isFormView = view === 'new' || view === 'edit';
  const showHello = Boolean(me && !pub && view !== 'card' && !isFormView);
  const firstName = String(me?.n || '').split(' ')[0];
  const roleTag = me
    ? (
        {
          Receiver: 'Raise permits and track every sign-off.',
          Issuer: 'Review and confirm the permits waiting for you.',
          'Area Owner': 'Give the final confirmation for your area.',
          Administrator: 'Everything across both sites, live.',
        } as Record<string, string>
      )[me.r] || ''
    : '';

  return (
    <>
      <div className="top" ref={topRef}>
        <div
          className="brand"
          style={{ cursor: 'pointer' }}
          onClick={onGoHome}
          title="Go to the main page"
        >
          <span className="lg">
            <img src="/static/logo.png" alt="Uganda Breweries Limited" />
          </span>
          <h1>Permit to Work</h1>
        </div>

        <div id="nav">
          {me && !pub && view !== 'new' && (
            me.r === 'Administrator' ? (
              <div className="seg">
                {adminTabs.map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    className={view === v ? 'on' : ''}
                    onClick={() => onNavigate(v)}
                  >
                    <span className="ni">
                      <Uic name={NAVICO[label] || 'file'} size={17} />
                    </span>
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="seg">
                <button
                  type="button"
                  className={
                    view === 'contacts' || view === 'dash' || view === 'live' || view === 'queue'
                      ? ''
                      : 'on'
                  }
                  onClick={() => onNavigate('list')}
                >
                  <span className="ni">
                    <Uic name={NAVICO['Permits'] || 'file'} size={17} />
                  </span>
                  Permits
                </button>
                {(me.r === 'Issuer' || me.r === 'Area Owner') && (
                  <button
                    type="button"
                    className={view === 'queue' ? 'on' : ''}
                    onClick={() => onNavigate('queue')}
                  >
                    <span className="ni">
                      <Uic name={NAVICO['To approve'] || 'check'} size={17} />
                    </span>
                    To approve
                    {queueCount ? <span className="bdg2">{queueCount}</span> : null}
                  </button>
                )}
                {me.r !== 'Receiver' && (
                  <>
                    <button
                      type="button"
                      className={view === 'live' ? 'on' : ''}
                      onClick={() => onNavigate('live')}
                    >
                      <span className="ni">
                        <Uic name={NAVICO['Live board'] || 'bolt'} size={17} />
                      </span>
                      Live board
                    </button>
                    <button
                      type="button"
                      className={view === 'dash' ? 'on' : ''}
                      onClick={() => onNavigate('dash')}
                    >
                      <span className="ni">
                        <Uic name={NAVICO['Dashboard'] || 'chart'} size={17} />
                      </span>
                      Dashboard
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className={view === 'contacts' ? 'on' : ''}
                  onClick={() => onNavigate('contacts')}
                >
                  <span className="ni">
                    <Uic name={NAVICO['Contacts'] || 'phone'} size={17} />
                  </span>
                  Contacts
                </button>
              </div>
            )
          )}
        </div>

        <div className="tright">
          <div id="who" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {pub ? (
              <span className="mu">Read-only permit verification</span>
            ) : me ? (
              <>
                <button
                  type="button"
                  className="ib"
                  onClick={() => onNavigate('inbox')}
                  title="Notifications"
                  aria-label="Notifications"
                >
                  <Uic name="bell" size={20} />
                  {unreadCount > 0 && <span className="bdg">{unreadCount}</span>}
                </button>
                <div className="av">
                  <span className="avc">{initials}</span>
                  <span className="avt">
                    <b>{me.n}</b>
                    <small>{me.r}</small>
                  </span>
                </div>
                <button
                  type="button"
                  className="ib"
                  onClick={onLogout}
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <Uic name="logout" size={20} />
                </button>
              </>
            ) : null}
          </div>
          <button
            type="button"
            className="ib"
            id="th"
            onClick={onToggleTheme}
            title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <ThemeIcon dark={dark} />
          </button>
        </div>
      </div>

      <div id="notice">
        {!pub && me && notice ? (
          <div className="c" style={{ borderLeft: '6px solid #c98400' }}>
            {notice}
          </div>
        ) : null}
      </div>

      <div id="hello" className={isFormView ? 'fb' : ''}>
        {isFormView && me ? (
          <div className="formbar">
            <button type="button" className="b s" onClick={() => onLeaveForm(false)}>
              ← {view === 'new' ? 'Back to permits' : 'Back to the permit'}
            </button>
            <span className="mu fbm" id="fbm">
              {view === 'new' ? '' : 'Nothing is sent until you confirm.'}
            </span>
            <button
              type="button"
              className="b s"
              style={{ color: 'var(--wr)' }}
              onClick={() => onLeaveForm(true)}
            >
              {view === 'new' ? 'Discard and leave' : 'Cancel changes'}
            </button>
          </div>
        ) : showHello && me ? (
          <div className="hello">
            <div>
              <div className="hi">
                Welcome back, <b>{firstName}</b>
              </div>
              <div className="mu">{roleTag}</div>
              {(me.r === 'Issuer' || me.r === 'Area Owner') && queueCount > 0 && (
                <div className="qban">
                  <b>{queueCount}</b> permit{queueCount === 1 ? '' : 's'} waiting for your
                  confirmation{' '}
                  <button type="button" className="b" onClick={() => onNavigate('queue')}>
                    Open the approval queue
                  </button>
                </div>
              )}
            </div>
            <span className="datechip">
              <Uic name="clock" size={16} />
              {new Date().toLocaleDateString([], {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </span>
          </div>
        ) : null}
      </div>
    </>
  );
}
