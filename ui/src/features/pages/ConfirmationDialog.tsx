import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button, Modal } from '../../ui';

/** Review the consequence before dispatch; Cancel receives the initial focus. */
export function ConfirmationDialog({ title, description, confirmLabel, onConfirm, onClose, children }: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  children?: ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const pendingRef = useRef(false);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  const close = useCallback(() => { if (!pendingRef.current) closeRef.current(); }, []);
  const confirm = async () => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError('');
    try {
      await onConfirm();
      pendingRef.current = false;
      closeRef.current();
    } catch {
      pendingRef.current = false;
      setPending(false);
      setError('The action could not be requested. Please try again.');
    }
  };
  return <Modal label={title} onClose={close} className="library-confirmation" width={480}>
    <div onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
    }}>
      <div className="ui-modal__header"><h2 className="ui-modal__title">{title}</h2><p className="ui-modal__description">{description}</p></div>
      <div className="confirmation-details">{children}</div>
      {error ? <p className="library-error" role="alert">{error}</p> : null}
      <div className="modal-actions">
        <Button variant="ghost" disabled={pending} onClick={close}>Cancel</Button>
        <Button variant="secondary" className="destructive-confirm" disabled={pending} onClick={confirm}>{pending ? 'Working…' : confirmLabel}</Button>
      </div>
    </div>
  </Modal>;
}
