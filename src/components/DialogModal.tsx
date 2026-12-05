import React, { useEffect, useRef, useState } from 'react';

export interface DialogState {
  type: 'alert' | 'confirm' | 'prompt';
  message: string;
  defaultValue?: string;
  resolve: (val: any) => void;
}

export function DialogModal({
  dialog,
  onClose,
}: {
  dialog: DialogState | null;
  onClose: () => void;
}) {
  const [val, setVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (dialog) {
      setVal(dialog.defaultValue || '');
      if (dialog.type === 'prompt') {
        setTimeout(() => inputRef.current?.focus(), 40);
      }
    }
  }, [dialog]);

  if (!dialog) return null;

  const confirm = () => {
    const res = dialog.resolve;
    onClose();
    if (dialog.type === 'prompt') res(val);
    else if (dialog.type === 'confirm') res(true);
    else res(undefined);
  };

  const cancel = () => {
    const res = dialog.resolve;
    onClose();
    if (dialog.type === 'prompt') res(null);
    else if (dialog.type === 'confirm') res(false);
    else res(undefined);
  };

  return (
    <div
      className="ovl"
      style={{ zIndex: 90 }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') cancel();
        if (e.key === 'Enter' && dialog.type !== 'prompt') confirm();
      }}
    >
      <div className="c" style={{ maxWidth: 460, width: '100%', margin: 0 }}>
        <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginBottom: 12 }}>
          {dialog.message}
        </div>
        {dialog.type === 'prompt' && (
          <input
            ref={inputRef}
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirm();
            }}
            style={{ marginBottom: 12 }}
          />
        )}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {dialog.type !== 'alert' && (
            <button type="button" className="b s" onClick={cancel}>
              Cancel
            </button>
          )}
          <button type="button" className="b" onClick={confirm}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
