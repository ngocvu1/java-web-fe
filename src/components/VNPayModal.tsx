'use client';

import React, { useMemo, useState } from 'react';
import { CheckIcon, CloseIcon } from '@/components/Icons';
import { Modal } from '@/components/Modal';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, ordersApi } from '@/lib/api';
import { formatVND, renderQrSvg } from '@/lib/format';
import type { OrderDetailDto } from '@/types/api';

interface VNPayModalProps {
  order: OrderDetailDto | null;
  onComplete: (success: boolean, updatedOrder?: OrderDetailDto) => void;
  onClose: () => void;
}

export function VNPayModal({ order, onComplete, onClose }: VNPayModalProps) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const txCode = useMemo(() => {
    if (!order) return '';
    return `VNP${new Date().toISOString().replace(/\D/g, '').slice(0, 12)}${order.id}`;
  }, [order]);

  const qrSvg = useMemo(() => {
    if (!order) return '';
    return renderQrSvg(`${order.maDonHang}-${txCode}`);
  }, [order, txCode]);

  if (!order) return null;

  const handleConfirm = async (success: boolean) => {
    setBusy(true);
    try {
      const res = await ordersApi.confirmPayment(order.id, {
        success,
        maGiaoDich: txCode,
      });
      if (success) {
        toast(res.message || 'Thanh toán VNPay & Đặt hàng thành công!', 'success');
      } else {
        toast(res.message || 'Thanh toán bị hủy. Đã hoàn tồn kho.', 'error');
      }
      onComplete(success, res.data);
    } catch (err) {
      toast(getErrorMessage(err, 'Lỗi xác nhận thanh toán.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(order)}
      title="Thanh toán trực tuyến VNPay"
      onClose={() => !busy && onClose()}
      size="sm"
      closeOnBackdrop={false}
    >
      <div className="vnpay-box">
        <div style={{ fontWeight: 800, fontSize: 17, color: '#1D4ED8' }}>
          CỔNG THANH TOÁN QR VNPAY
        </div>
        <div className="text-muted" style={{ fontSize: 12.5 }}>
          Mã giao dịch: <strong className="font-mono">{txCode}</strong> • Mã ĐH:{' '}
          <strong>{order.maDonHang}</strong>
        </div>
        <div
          className="vnpay-qr-wrap"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <div
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: 'var(--accent)',
            marginBottom: 4,
          }}
        >
          {formatVND(order.tongTien)}
        </div>
        <div
          className="text-secondary"
          style={{ fontSize: 12.5, marginBottom: 16 }}
        >
          Nội dung CK: <strong>THANHTOAN {order.maDonHang}</strong>
        </div>
        <div className="flex gap-2" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-success"
            disabled={busy}
            onClick={() => handleConfirm(true)}
          >
            <CheckIcon /> {busy ? 'Đang xử lý...' : 'Xác nhận thanh toán thành công'}
          </button>
          <button
            type="button"
            className="btn btn-outline-danger"
            disabled={busy}
            onClick={() => handleConfirm(false)}
          >
            <CloseIcon /> Mô phỏng thanh toán thất bại
          </button>
        </div>
      </div>
    </Modal>
  );
}
