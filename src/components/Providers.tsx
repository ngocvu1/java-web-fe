'use client';

import React from 'react';
import { AuthModals } from '@/components/AuthModals';
import { AuthProvider } from '@/contexts/AuthContext';
import { CartProvider } from '@/contexts/CartContext';
import { ToastProvider } from '@/contexts/ToastContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <CartProvider>
          {children}
          <AuthModals />
          <div id="print-area" />
        </CartProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
