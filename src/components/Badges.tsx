'use client';

import React from 'react';
import {
  ORDER_STATUS_BADGE_CLASS,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STEP_INDEX,
  PAYMENT_STATUS_LABELS,
} from '@/lib/enums';
import type { OrderStatus, PaymentStatus } from '@/types/api';

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const cls = ORDER_STATUS_BADGE_CLASS[status] || 'badge-muted';
  const label = ORDER_STATUS_LABELS[status] || status;
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const cls = status === 'da_thanh_toan' ? 'badge-success' : 'badge-warning';
  const label = PAYMENT_STATUS_LABELS[status] || status;
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function OrderStepper({ status }: { status: OrderStatus }) {
  if (status === 'giao_hang_that_bai') {
    return (
      <div className="order-stepper">
        <div className="order-step failed">
          <div className="order-step-dot">✕</div>
          <span>Giao hàng thất bại / Đã hủy</span>
        </div>
      </div>
    );
  }
  const idx = ORDER_STATUS_STEP_INDEX[status] ?? 0;
  const steps = ['Đã đặt', 'Đang chuẩn bị', 'Đang giao hàng', 'Giao thành công'];
  return (
    <div className="order-stepper">
      {steps.map((lbl, i) => {
        const cls = i < idx ? 'done' : i === idx ? 'active' : '';
        return (
          <div key={lbl} className={`order-step ${cls}`}>
            <div className="order-step-dot">{i < idx ? '✓' : i + 1}</div>
            <span>{lbl}</span>
          </div>
        );
      })}
    </div>
  );
}
