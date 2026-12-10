import { useEffect } from 'react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

export default function Toast({ message, onClose }: { message: ToastMessage | null; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onClose, 2600);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div className={`toast toast-${message.tone}`} role="status" aria-live="polite" key={message.id}>
      <span className="toast-icon" aria-hidden>
        {message.tone === 'success' ? '✓' : '!'}
      </span>
      {message.text}
    </div>
  );
}
