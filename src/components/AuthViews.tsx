import React, { useEffect, useRef, useState } from 'react';
import { apiR, rmGet, rmSet, setSessionId } from '../utils/permitHelpers';
import { EyeIcon } from './Icons';

function LogoBlock({ height }: { height: number }) {
  return (
    <div style={{ textAlign: 'center', marginBottom: 8 }}>
      <span className="lg">
        <img src="/static/logo.png" style={{ height }} alt="Uganda Breweries Limited" />
      </span>
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  inputRef,
}: {
  id?: string;
  value: string;
  onChange: (val: string) => void;
  autoComplete?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-wrap">
      <input
        ref={inputRef}
        id={id}
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ paddingRight: 48 }}
      />
      <button
        type="button"
        className="pw-eye"
        aria-label={show ? 'Hide password' : 'Show password'}
        title={show ? 'Hide password' : 'Show password'}
        onClick={() => setShow((v) => !v)}
      >
        <EyeIcon off={show} />
      </button>
    </div>
  );
}

export function SetupView({
  onComplete,
}: {
  onComplete: (recoveryKey: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');

  const doSetup = async () => {
    const r = await apiR<{ error?: string; key?: string; session?: string }>('/api/setup', {
      n: name,
      e: email,
      phone,
      pin,
    });
    if (!r.ok) {
      setErr(r.d.error || 'Could not create the account.');
      return;
    }
    if (r.d.session) setSessionId(r.d.session);
    await onComplete(r.d.key || '');
  };

  return (
    <div
      className="c"
      style={{ maxWidth: 460, margin: '24px auto' }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') void doSetup();
      }}
    >
      <LogoBlock height={84} />
      <h2 style={{ marginTop: 0, textAlign: 'center' }}>Set up the permit system</h2>
      <div className="mu" style={{ marginBottom: 10 }}>
        Create the administrator account. You will use it to create the issuer, area owner and
        receiver accounts and to manage sites, departments and areas.
      </div>
      <label>Full name</label>
      <input id="sn" value={name} onChange={(e) => setName(e.target.value)} />
      <label style={{ marginTop: 10 }}>Email (used to sign in)</label>
      <input id="se" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <label style={{ marginTop: 10 }}>Phone</label>
      <input id="sp" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <label style={{ marginTop: 10 }}>PIN / password (at least 4 characters)</label>
      <PasswordInput id="spin" value={pin} onChange={setPin} />
      <div id="sr" className="wr" style={{ margin: '8px 0' }}>
        {err}
      </div>
      <button type="button" className="b" style={{ width: '100%' }} onClick={doSetup}>
        Create administrator account
      </button>
    </div>
  );
}

export function RecoveryKeyView({
  recoveryKey,
  onAlert,
  onContinue,
}: {
  recoveryKey: string;
  onAlert: (msg: string) => void;
  onContinue: () => void;
}) {
  return (
    <div className="c" style={{ maxWidth: 520, margin: '24px auto' }}>
      <h2 style={{ marginTop: 0 }}>Save your recovery key</h2>
      <div className="mu">
        If you forget your PIN, this key lets you get back into the administrator account. It is
        shown only once, so write it down or print it and keep it somewhere safe. Anyone who has
        this key can reset the administrator PIN.
      </div>
      <div
        id="rk"
        style={{
          font: '600 28px ui-monospace,Consolas,monospace',
          textAlign: 'center',
          padding: 18,
          border: '2px dashed var(--ln)',
          borderRadius: 10,
          margin: '14px 0',
          wordBreak: 'break-all',
        }}
      >
        {recoveryKey}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="b s"
          onClick={() => {
            if (navigator.clipboard) {
              void navigator.clipboard.writeText(recoveryKey);
              onAlert('Recovery key copied.');
            }
          }}
        >
          Copy the key
        </button>
        <button type="button" className="b s" onClick={() => window.print()}>
          Print
        </button>
        <button type="button" className="b" onClick={onContinue}>
          I have saved it, continue
        </button>
      </div>
    </div>
  );
}

type ForgotStep = '' | 'email' | 'code' | 'key' | 'done' | 'newkey';

export function LoginView({
  notice,
  emailMode,
  onSignedIn,
  onEmailModeChange,
}: {
  notice: string;
  emailMode: 'file' | 'smtp';
  onSignedIn: () => Promise<void>;
  onEmailModeChange: (m: 'file' | 'smtp') => void;
}) {
  const [fg, setFg] = useState<ForgotStep>('');
  const [fgEmail, setFgEmail] = useState('');
  const [email, setEmail] = useState(() => rmGet('ptwEmail'));
  const [pin, setPin] = useState('');
  const [remember, setRemember] = useState(() => Boolean(rmGet('ptwRemember')));
  const [err, setErr] = useState('');
  const [deactContacts, setDeactContacts] = useState<
    { n: string; e: string; phone: string }[] | null
  >(null);

  // Forgot flow states
  const [code, setCode] = useState('');
  const [recKey, setRecKey] = useState('');
  const [fp1, setFp1] = useState('');
  const [fp2, setFp2] = useState('');
  const [fm, setFm] = useState('');

  const emailRef = useRef<HTMLInputElement>(null);
  const pinRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!fg) {
      setTimeout(() => {
        if (email && pinRef.current) pinRef.current.focus();
        else if (emailRef.current) emailRef.current.focus();
      }, 60);
    }
  }, [fg, email]);

  const signIn = async () => {
    const em = email.trim().toLowerCase();
    const r = await apiR<{
      ok?: boolean;
      session?: string;
      deactivated?: boolean;
      contacts?: { n: string; e: string; phone: string }[];
    }>('/api/login', {
      e: em,
      p: pin,
      remember,
    });
    if (r.ok) {
      rmSet('ptwRemember', remember ? '1' : '');
      rmSet('ptwEmail', remember ? em : '');
      if (r.d.session) setSessionId(r.d.session);
      await onSignedIn();
      return;
    }
    if (r.d.deactivated) {
      setDeactContacts(r.d.contacts || []);
      setErr('');
      return;
    }
    setDeactContacts(null);
    setErr('Email or PIN is not correct.');
  };

  const sendCode = async () => {
    const em = fgEmail.trim().toLowerCase();
    if (!em) {
      setFm('Enter your email.');
      return;
    }
    setFgEmail(em);
    const r = await apiR<{ mode?: 'file' | 'smtp' }>('/api/forgot', { e: em });
    if (r.ok) {
      if (r.d.mode) onEmailModeChange(r.d.mode);
      setFm('');
      setCode('');
      setFp1('');
      setFp2('');
      setFg('code');
    }
  };

  const doReset = async () => {
    if (fp1 !== fp2) {
      setFm('The two PINs are not the same.');
      return;
    }
    const r = await apiR<{ error?: string }>('/api/reset', {
      e: fgEmail,
      code,
      pin: fp1,
    });
    if (!r.ok) {
      setFm(r.d.error || 'Could not change the PIN.');
      return;
    }
    setFm('');
    setFg('done');
  };

  const doRecover = async () => {
    const em = fgEmail.trim().toLowerCase();
    setFgEmail(em);
    if (fp1 !== fp2) {
      setFm('The two PINs are not the same.');
      return;
    }
    const r = await apiR<{ error?: string; key?: string }>('/api/recover', {
      e: em,
      key: recKey,
      pin: fp1,
    });
    if (!r.ok) {
      setFm(r.d.error || 'Could not reset the PIN.');
      return;
    }
    setFm('');
    setFgEmail(r.d.key || '');
    setFg('newkey');
  };

  const fbox = (title: string, children: React.ReactNode) => (
    <div className="c" style={{ maxWidth: 460, margin: '24px auto' }}>
      <LogoBlock height={72} />
      <h2 style={{ marginTop: 0, textAlign: 'center' }}>{title}</h2>
      {children}
    </div>
  );

  const fbtn = (label: string, onClick: () => void) => (
    <p className="mu" style={{ textAlign: 'center', margin: '12px 0 0' }}>
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          setFm('');
          onClick();
        }}
      >
        {label}
      </a>
    </p>
  );

  if (fg === 'email') {
    return fbox(
      'Forgot your PIN or password?',
      <>
        <div
          onKeyDown={(e) => {
            if (e.key === 'Enter') void sendCode();
          }}
        >
          <div className="mu">
            Enter your email. We will send you a 6 digit code to choose a new PIN.
          </div>
          <label style={{ marginTop: 10 }}>Email</label>
          <input
            id="fe"
            type="email"
            value={fgEmail}
            onChange={(e) => setFgEmail(e.target.value)}
          />
          <div id="fm" style={{ margin: '8px 0' }}>
            {fm && <div className="er">{fm}</div>}
          </div>
          <button type="button" className="b" style={{ width: '100%' }} onClick={sendCode}>
            Send me a code
          </button>
        </div>
        {fbtn('I am the administrator and have a recovery key', () => setFg('key'))}
        {fbtn('Back to sign in', () => setFg(''))}
      </>
    );
  }

  if (fg === 'code') {
    return fbox(
      'Enter the code',
      <>
        <div
          onKeyDown={(e) => {
            if (e.key === 'Enter') void doReset();
          }}
        >
          <div className="mu">
            If an account exists for <b>{fgEmail}</b>, a code has been sent to that email address.
            It works for 15 minutes.
          </div>
          {emailMode === 'file' && (
            <div className="mu" style={{ marginTop: 8 }}>
              On this demo computer the email is saved as a file in the <b>outbox</b> folder.
            </div>
          )}
          <label style={{ marginTop: 10 }}>6 digit code</label>
          <input
            id="fc"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <label style={{ marginTop: 10 }}>New PIN / password (at least 4 characters)</label>
          <PasswordInput id="fp1" value={fp1} onChange={setFp1} />
          <label style={{ marginTop: 10 }}>Repeat the new PIN</label>
          <PasswordInput id="fp2" value={fp2} onChange={setFp2} />
          <div id="fm" style={{ margin: '8px 0' }}>
            {fm && <div className="er">{fm}</div>}
          </div>
          <button type="button" className="b" style={{ width: '100%' }} onClick={doReset}>
            Change my PIN
          </button>
        </div>
        {fbtn('Send a new code', () => void sendCode())}
        {fbtn('Back to sign in', () => setFg(''))}
      </>
    );
  }

  if (fg === 'key') {
    return fbox(
      'Administrator recovery',
      <>
        <div
          onKeyDown={(e) => {
            if (e.key === 'Enter') void doRecover();
          }}
        >
          <div className="mu">
            Enter your email and the recovery key you saved when the system was set up.
          </div>
          <label style={{ marginTop: 10 }}>Email</label>
          <input
            id="fe"
            type="email"
            value={fgEmail}
            onChange={(e) => setFgEmail(e.target.value)}
          />
          <label style={{ marginTop: 10 }}>Recovery key</label>
          <input
            id="fk"
            placeholder="XXXX-XXXX-XXXX-XXXX"
            style={{ textTransform: 'uppercase' }}
            value={recKey}
            onChange={(e) => setRecKey(e.target.value)}
          />
          <label style={{ marginTop: 10 }}>New PIN / password</label>
          <PasswordInput id="fp1" value={fp1} onChange={setFp1} />
          <label style={{ marginTop: 10 }}>Repeat the new PIN</label>
          <PasswordInput id="fp2" value={fp2} onChange={setFp2} />
          <div id="fm" style={{ margin: '8px 0' }}>
            {fm && <div className="er">{fm}</div>}
          </div>
          <button type="button" className="b" style={{ width: '100%' }} onClick={doRecover}>
            Reset my PIN
          </button>
        </div>
        {fbtn('Use an emailed code instead', () => setFg('email'))}
        {fbtn('Back to sign in', () => setFg(''))}
      </>
    );
  }

  if (fg === 'done') {
    return fbox(
      'PIN changed',
      <>
        <div className="c" style={{ borderLeft: '6px solid var(--ok)' }}>
          Your new PIN is ready. Sign in with it.
        </div>
        <button type="button" className="b" style={{ width: '100%' }} onClick={() => setFg('')}>
          Go to sign in
        </button>
      </>
    );
  }

  if (fg === 'newkey') {
    return fbox(
      'Your PIN is changed',
      <>
        <div className="mu">
          Your old recovery key no longer works. Save this new one somewhere safe, it is shown
          only once.
        </div>
        <div
          id="rk"
          style={{
            font: '600 26px ui-monospace,Consolas,monospace',
            textAlign: 'center',
            padding: 16,
            border: '2px dashed var(--ln)',
            borderRadius: 10,
            margin: '12px 0',
            wordBreak: 'break-all',
          }}
        >
          {fgEmail}
        </div>
        <button
          type="button"
          className="b s"
          style={{ width: '100%', marginBottom: 8 }}
          onClick={() => navigator.clipboard && void navigator.clipboard.writeText(fgEmail)}
        >
          Copy the key
        </button>
        <button
          type="button"
          className="b"
          style={{ width: '100%' }}
          onClick={() => {
            setFgEmail('');
            setFg('');
          }}
        >
          I have saved it, go to sign in
        </button>
      </>
    );
  }

  return (
    <>
      {notice ? (
        <div className="c" style={{ borderLeft: '6px solid #c98400' }}>
          {notice}
        </div>
      ) : null}
      <div
        className="c"
        style={{ maxWidth: 420, margin: '24px auto' }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') void signIn();
        }}
      >
        <LogoBlock height={84} />
        <h2 style={{ margin: '0 0 4px', textAlign: 'center', fontSize: 28, letterSpacing: '-.03em' }}>
          Welcome back
        </h2>
        <div className="mu" style={{ textAlign: 'center', marginBottom: 16 }}>
          Enter your credentials to access your account.
        </div>
        <label>Email</label>
        <input
          ref={emailRef}
          id="le"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label style={{ marginTop: 10 }}>PIN / password</label>
        <PasswordInput
          id="lp"
          value={pin}
          onChange={setPin}
          autoComplete="current-password"
          inputRef={pinRef}
        />
        <label className="rmrow">
          <input
            id="lrm"
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
          />{' '}
          Remember me on this device
        </label>
        <div id="lr" className={deactContacts ? '' : 'wr'} style={{ margin: '8px 0' }}>
          {deactContacts ? (
            <div className="er">
              <b>This account has been deactivated.</b>
              <br />
              Please contact the administrator to have it reactivated:
              {deactContacts.map((a, idx) => (
                <div key={idx} style={{ marginTop: 4 }}>
                  {a.n}
                  <br />
                  <a href={`mailto:${a.e}`} style={{ color: 'inherit' }}>
                    {a.e}
                  </a>
                  {a.phone ? (
                    <>
                      {' · '}
                      <a href={`tel:${a.phone.replace(/ /g, '')}`} style={{ color: 'inherit' }}>
                        {a.phone}
                      </a>
                    </>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            err
          )}
        </div>
        <button type="button" className="b" style={{ width: '100%' }} onClick={signIn}>
          Sign in
        </button>
        <p className="mu" style={{ textAlign: 'center', margin: '12px 0 0' }}>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setFgEmail(email.trim().toLowerCase());
              setFm('');
              setFg('email');
            }}
          >
            Forgot your PIN or password?
          </a>
        </p>
      </div>
    </>
  );
}
