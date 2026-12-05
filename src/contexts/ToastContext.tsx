'use client';

import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { CheckIcon, CloseIcon, TagIcon } from '@/components/Icons';
import { Modal } from '@/components/Modal';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  isDanger?: boolean;
  onConfirm: () => void | Promise<void>;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
  confirm: (options: ConfirmOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = nextId.current++;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    },
    []
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    setConfirmState(options);
  }, []);

  const handleConfirmOk = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
    } finally {
      setConfirmBusy(false);
      setConfirmState(null);
    }
  };

  return (
    <ToastContext.Provider value={{ toast, confirm }}>
      {children}

      <div id="toast-root">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <span className="toast-icon">
              {t.type === 'success' ? (
                <CheckIcon />
              ) : t.type === 'error' ? (
                <CloseIcon />
              ) : (
                <TagIcon />
              )}
            </span>
            <div className="toast-msg">{t.message}</div>
            <button
              type="button"
              className="toast-close"
              aria-label="Đóng"
              onClick={() => dismiss(t.id)}
            >
              &times;
            </button>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        onClose={() => !confirmBusy && setConfirmState(null)}
        size="sm"
        isConfirm
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={confirmBusy}
              onClick={() => setConfirmState(null)}
            >
              Hủy
            </button>
            <button
              type="button"
              className={`btn ${confirmState?.isDanger ? 'btn-danger' : 'btn-primary'}`}
              disabled={confirmBusy}
              onClick={handleConfirmOk}
            >
              {confirmBusy ? 'Đang xử lý...' : confirmState?.confirmText || 'Xác nhận'}
            </button>
          </>
        }
      >
        <p style={{ margin: 0, lineHeight: 1.6 }}>{confirmState?.message}</p>
      </Modal>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
