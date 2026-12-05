'use client';

import React, { useEffect } from 'react';
import { CloseIcon } from '@/components/Icons';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  closeOnBackdrop?: boolean;
  isConfirm?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Modal({
  open,
  title,
  onClose,
  size = 'md',
  closeOnBackdrop = true,
  isConfirm = false,
  footer,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeOnBackdrop) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, closeOnBackdrop, onClose]);

  if (!open) return null;

  const sizeClass = size === 'md' ? '' : ` modal-${size}`;

  return (
    <div
      className={`modal-backdrop${isConfirm ? ' is-confirm' : ''}`}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={`modal-dialog${sizeClass}`} role="dialog" aria-modal="true">
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button
            type="button"
            className="modal-close"
            aria-label="Đóng"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-footer">{footer}</div> : null}
      </div>
    </div>
  );
}
