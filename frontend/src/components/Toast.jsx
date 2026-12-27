import { useEffect } from 'react';

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast || toast.type === 'error') return;
    const timer = setTimeout(() => onClose(null), 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className={isError ? 'toast toast--error' : 'toast'} role={isError ? 'alert' : 'status'}>
      <span className="toast__icon" aria-hidden="true">
        {isError ? '✕' : '✓'}
      </span>
      <p>{toast.text}</p>
      <button type="button" className="toast__close" onClick={() => onClose(null)} aria-label="Close message">
        ✕
      </button>
    </div>
  );
}
