import React, { useEffect, useState } from 'react';
import type { SignEntry, User } from '../types';

export type SignMode = '' | 'cancel' | 'ret' | 'day' | 'review';

export interface SignRequest {
  title: string;
  defaultName: string;
  mode: SignMode;
  onConfirm: (entry: SignEntry) => void;
}

export function SignModal({
  request,
  me,
  onClose,
}: {
  request: SignRequest | null;
  me: User | null;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [outcome, setOutcome] = useState('Work complete, area safe and clear');
  const [hf, setHf] = useState('Yes');
  const [dayNote, setDayNote] = useState('');
  const [readConfirmed, setReadConfirmed] = useState(false);
  const [reviewComment, setReviewComment] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (request) {
      setName(request.defaultName || '');
      setReason('');
      setOutcome('Work complete, area safe and clear');
      setHf('Yes');
      setDayNote('');
      setReadConfirmed(false);
      setReviewComment('');
      setErr('');
    }
  }, [request]);

  if (!request || !me) return null;

  const rs = request.mode;
  const declaration =
    rs === 'cancel'
      ? 'I confirm that this permit should be cancelled.'
      : rs === 'ret'
        ? 'I confirm that the work is complete, or has been left safe, as stated below.'
        : rs === 'day'
          ? 'I confirm that the area has been inspected as stated.'
          : rs === 'review'
            ? 'Review the complete permit above before continuing. Your decision and comments will be recorded.'
            : 'I have read this permit and confirm that the details and precautions are as stated.';

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setErr('Enter your full name.');
      return;
    }
    const trimmedReason = rs === 'cancel' ? reason.trim() : '';
    if (rs === 'cancel' && !trimmedReason) {
      setErr('Enter the reason for cancelling.');
      return;
    }
    if (rs === 'review' && !readConfirmed) {
      setErr('Please confirm that you have reviewed the full permit.');
      return;
    }
    const entry: SignEntry = {
      e: me.e,
      ph: me.phone || '',
      outcome: rs === 'ret' ? outcome : '',
      hf: rs === 'day' ? hf : '',
      note: rs === 'day' ? dayNote.trim() : '',
      reason: trimmedReason,
      reviewComment: rs === 'review' ? reviewComment.trim() : '',
      readConfirmed: rs === 'review' ? readConfirmed : false,
      role: me.r,
      name: trimmed,
      ts: new Date().toISOString(),
    };
    const cb = request.onConfirm;
    onClose();
    cb(entry);
  };

  return (
    <div id="md">
      <div className="c" style={{ maxWidth: 460, width: '100%' }}>
        <h2 id="mt" style={{ marginTop: 0 }}>
          {request.title}
        </h2>
        <div id="mdc" style={{ marginBottom: 10 }}>
          {declaration}
        </div>
        {rs === 'cancel' && (
          <div id="mr" style={{ marginBottom: 8 }}>
            <label>Reason for cancelling</label>
            <input id="mx" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        )}
        {rs === 'ret' && (
          <div id="mo" style={{ marginBottom: 8 }}>
            <label>Work outcome</label>
            <select id="mox" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
              <option>Work complete, area safe and clear</option>
              <option>Work not complete, area left safe</option>
            </select>
          </div>
        )}
        {rs === 'day' && (
          <div id="mh" style={{ marginBottom: 8 }}>
            <label>Area left hazard-free?</label>
            <select id="mhs" value={hf} onChange={(e) => setHf(e.target.value)}>
              <option>Yes</option>
              <option>No</option>
            </select>
            <label style={{ marginTop: 8 }}>Inspection notes (optional)</label>
            <input id="mhn" value={dayNote} onChange={(e) => setDayNote(e.target.value)} />
          </div>
        )}
        {rs === 'review' && (
          <div id="mrev" style={{ marginBottom: 8 }}>
            <label
              className="k"
              style={{
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
                color: 'var(--tx)',
                marginBottom: 8,
              }}
            >
              <input
                type="checkbox"
                id="mread"
                style={{ width: 'auto', marginTop: 3 }}
                checked={readConfirmed}
                onChange={(e) => setReadConfirmed(e.target.checked)}
              />
              <span>
                I have opened and reviewed the full permit details, hazards, controls, and
                precautions before confirming.
              </span>
            </label>
            <label>Review / approval comments (optional)</label>
            <textarea
              id="mcomment"
              rows={2}
              placeholder="Optional conditions, observations, or confirmation notes"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
            />
          </div>
        )}
        <label>Type your full name</label>
        <input
          id="mn"
          placeholder="Your full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div id="me" className="wr" style={{ margin: '8px 0' }}>
          {err}
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 10 }}>
          <button type="button" className="b s" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="b" onClick={submit}>
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
