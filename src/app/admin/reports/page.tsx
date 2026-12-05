'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DownloadIcon, PrintIcon } from '@/components/Icons';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage, statisticsApi } from '@/lib/api';
import { drawBarChart, drawDonutChart } from '@/lib/charts';
import { exportExcel, exportPDF } from '@/lib/exporter';
import { formatDate, formatVND } from '@/lib/format';
import type { ThongKeResponse } from '@/types/api';

type ReportTab = 'overview' | 'revenue' | 'products' | 'customers';

export default function AdminReportsPage() {
  const { toast } = useToast();

  const [tab, setTab] = useState<ReportTab>('overview');
  const [fromDate, setFromDate] = useState(() =>
    new Date(Date.now() - 180 * 86400000).toISOString().slice(0, 10)
  );
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<ThongKeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const barCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const donutCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const fetchStats = useCallback(
    async (tuNgay: string, denNgay: string) => {
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await statisticsApi.get({
          tuNgay: tuNgay || undefined,
          denNgay: denNgay || undefined,
        });
        setData(res.data);
      } catch (err) {
        const msg = getErrorMessage(err, 'Không thể tải dữ liệu thống kê.');
        setErrorMsg(msg);
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchStats(fromDate, toDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab !== 'overview' || !data || data.empty || !data.tongQuan || !data.doanhThu) return;
    const tq = data.tongQuan;
    const dt = data.doanhThu;

    const timer = setTimeout(() => {
      if (barCanvasRef.current) {
        drawBarChart(
          barCanvasRef.current,
          (dt.dailySeries || []).map((d) => d.date.slice(5)),
          (dt.dailySeries || []).map((d) => d.revenue),
          { isCurrency: true }
        );
      }
      if (donutCanvasRef.current) {
        const sc = tq.statusCounts || {};
        drawDonutChart(donutCanvasRef.current, [
          { label: 'Đã đặt', value: sc.da_dat || 0, color: '#1D4ED8' },
          { label: 'Đang chuẩn bị', value: sc.dang_chuan_bi || 0, color: '#D97706' },
          { label: 'Đang giao', value: sc.dang_giao_hang || 0, color: '#7C3AED' },
          { label: 'Thành công', value: sc.giao_hang_thanh_cong || 0, color: '#15803D' },
          { label: 'Thất bại', value: sc.giao_hang_that_bai || 0, color: '#B91C1C' },
        ]);
      }
    }, 30);

    return () => clearTimeout(timer);
  }, [tab, data]);

  const applyPreset = (days: number) => {
    const f = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    const t = new Date().toISOString().slice(0, 10);
    setFromDate(f);
    setToDate(t);
    fetchStats(f, t);
  };

  const buildExportPayload = () => {
    if (!data || data.empty || !data.tongQuan) {
      toast('Không có dữ liệu để xuất báo cáo.', 'error');
      return null;
    }
    const tq = data.tongQuan;
    const kpis = [
      { label: 'Tổng doanh thu', value: formatVND(tq.totalRevenue) },
      { label: 'Tổng đơn hàng', value: String(tq.totalOrders) },
      { label: 'Đơn thành công', value: String(tq.successfulOrders) },
      { label: 'Tổng tồn kho', value: String(tq.totalStock) },
    ];
    if (tab === 'products' && data.sanPham) {
      return {
        title: 'BÁO CÁO THỐNG KÊ SẢN PHẨM BÁN CHẠY',
        kpis,
        headers: ['Mã SP', 'Tên sản phẩm', 'Danh mục', 'SL đã bán', 'Doanh thu'],
        rows: data.sanPham.topProducts.map((p) => [
          p.maSanPham,
          p.tenSanPham,
          p.danhMuc,
          p.qtySold,
          formatVND(p.revenue),
        ]),
      };
    }
    if (tab === 'customers' && data.khachHang) {
      return {
        title: 'BÁO CÁO THỐNG KÊ KHÁCH HÀNG',
        kpis,
        headers: ['Khách hàng', 'Số điện thoại', 'Số đơn hợp lệ', 'Tổng chi tiêu'],
        rows: data.khachHang.topCustomers.map((c) => [
          c.hoTen,
          c.soDienThoai,
          c.orders,
          formatVND(c.totalSpend),
        ]),
      };
    }
    return {
      title: 'BÁO CÁO DOANH THU BÁN HÀNG',
      kpis,
      headers: ['Ngày', 'Tổng đơn', 'Đơn thất bại', 'Doanh thu'],
      rows: (data.doanhThu?.dailySeries || []).map((d) => [
        formatDate(d.date),
        d.orders,
        d.failedOrders,
        formatVND(d.revenue),
      ]),
    };
  };

  const handleExportExcel = () => {
    const p = buildExportPayload();
    if (!p) return;
    exportExcel(p.title, p.headers, p.rows, `bao-cao-n11-${tab}`);
    toast('Đã xuất file Excel (.xls) thành công.', 'success');
  };

  const handleExportPdf = () => {
    const p = buildExportPayload();
    if (!p) return;
    exportPDF(p.title, `${fromDate} → ${toDate}`, p.kpis, p.headers, p.rows);
  };

  const tq = data?.tongQuan;
  const pmCash = data?.doanhThu?.paymentCounts?.tien_mat || { count: 0, revenue: 0 };
  const pmQr = data?.doanhThu?.paymentCounts?.qr_chuyen_khoan || { count: 0, revenue: 0 };

  return (
    <>
      <div className="dash-toolbar">
        <div className="dash-filters">
          <label className="fw-600">Từ:</label>
          <input
            type="date"
            className="form-control"
            style={{ width: 155 }}
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <label className="fw-600">Đến:</label>
          <input
            type="date"
            className="form-control"
            style={{ width: 155 }}
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => fetchStats(fromDate, toDate)}
          >
            Xem thống kê
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => applyPreset(7)}
          >
            7 ngày
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => applyPreset(30)}
          >
            30 ngày
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => applyPreset(365)}
          >
            1 năm
          </button>
        </div>

        <div className="flex gap-2">
          <button type="button" className="btn btn-success btn-sm" onClick={handleExportExcel}>
            <DownloadIcon /> Xuất Excel
          </button>
          <button type="button" className="btn btn-dark btn-sm" onClick={handleExportPdf}>
            <PrintIcon /> Xuất PDF / In
          </button>
        </div>
      </div>

      {loading ? (
        <div className="card empty-state">
          <div className="spinner" />
          <p>Đang tổng hợp báo cáo thống kê...</p>
        </div>
      ) : errorMsg ? (
        <div className="card empty-state">
          <p className="text-danger fw-600">{errorMsg}</p>
        </div>
      ) : !data || data.empty || !tq ? (
        <div className="card empty-state">
          <p>Không có dữ liệu đơn hàng trong khoảng thời gian đã chọn.</p>
        </div>
      ) : (
        <>
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn${tab === 'overview' ? ' active' : ''}`}
              onClick={() => setTab('overview')}
            >
              Báo cáo tổng quan
            </button>
            <button
              type="button"
              className={`tab-btn${tab === 'revenue' ? ' active' : ''}`}
              onClick={() => setTab('revenue')}
            >
              Thống kê doanh thu
            </button>
            <button
              type="button"
              className={`tab-btn${tab === 'products' ? ' active' : ''}`}
              onClick={() => setTab('products')}
            >
              Thống kê sản phẩm
            </button>
            <button
              type="button"
              className={`tab-btn${tab === 'customers' ? ' active' : ''}`}
              onClick={() => setTab('customers')}
            >
              Thống kê khách hàng
            </button>
          </div>

          {tab === 'overview' ? (
            <>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div>
                    <div className="kpi-label">Doanh thu kỳ báo cáo</div>
                    <div className="kpi-value text-accent">{formatVND(tq.totalRevenue)}</div>
                    <div className="kpi-sub">Chiết khấu KM: {formatVND(tq.totalDiscount)}</div>
                  </div>
                </div>
                <div className="kpi-card">
                  <div>
                    <div className="kpi-label">Tổng số đơn hàng</div>
                    <div className="kpi-value">{tq.totalOrders}</div>
                    <div className="kpi-sub">
                      Thành công: {tq.successfulOrders} • Thất bại: {tq.failedOrders}
                    </div>
                  </div>
                </div>
                <div className="kpi-card">
                  <div>
                    <div className="kpi-label">Khách hàng hoạt động</div>
                    <div className="kpi-value">{tq.activeCustomers}</div>
                    <div className="kpi-sub">Tài khoản hợp lệ</div>
                  </div>
                </div>
                <div className="kpi-card">
                  <div>
                    <div className="kpi-label">Tồn kho hiện tại</div>
                    <div className="kpi-value">{tq.totalStock}</div>
                    <div className="kpi-sub">Sắp hết: {tq.lowStockVariants?.length || 0} SKU</div>
                  </div>
                </div>
              </div>

              <div className="chart-grid">
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Biểu đồ doanh thu theo ngày</h3>
                  </div>
                  <div className="card-body">
                    <div className="chart-canvas-wrap">
                      <canvas ref={barCanvasRef} />
                    </div>
                  </div>
                </div>
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">Tỷ lệ trạng thái đơn hàng</h3>
                  </div>
                  <div className="card-body">
                    <div className="chart-canvas-wrap">
                      <canvas ref={donutCanvasRef} />
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : tab === 'revenue' ? (
            <>
              <div className="form-row mb-4">
                <div className="card card-body">
                  <div className="kpi-label">Tiền mặt (COD / Tại quầy)</div>
                  <div className="kpi-value">{formatVND(pmCash.revenue)}</div>
                  <div className="kpi-sub">{pmCash.count} đơn hàng</div>
                </div>
                <div className="card card-body">
                  <div className="kpi-label">QR Chuyển khoản (VNPay)</div>
                  <div className="kpi-value text-info">{formatVND(pmQr.revenue)}</div>
                  <div className="kpi-sub">{pmQr.count} đơn hàng</div>
                </div>
              </div>
              <div className="card">
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Ngày</th>
                        <th>Số đơn hàng</th>
                        <th>Đơn thất bại/hủy</th>
                        <th className="text-right">Doanh thu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.doanhThu?.dailySeries || []).map((r) => (
                        <tr key={r.date}>
                          <td>{formatDate(r.date)}</td>
                          <td>{r.orders}</td>
                          <td>{r.failedOrders}</td>
                          <td className="text-right fw-700 text-accent">{formatVND(r.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : tab === 'products' ? (
            <>
              <div className="card mb-4">
                <div className="card-header">
                  <h3 className="card-title">Top sản phẩm bán chạy</h3>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Mã SP</th>
                        <th>Tên sản phẩm</th>
                        <th>Danh mục</th>
                        <th>SL đã bán</th>
                        <th className="text-right">Doanh thu ước tính</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.sanPham?.topProducts || []).map((p) => (
                        <tr key={p.sanPhamId}>
                          <td className="font-mono">{p.maSanPham}</td>
                          <td>
                            <strong>{p.tenSanPham}</strong>
                          </td>
                          <td>{p.danhMuc}</td>
                          <td>{p.qtySold}</td>
                          <td className="text-right fw-700">{formatVND(p.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Thống kê theo danh mục</h3>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Danh mục</th>
                        <th>Số lượng bán</th>
                        <th className="text-right">Doanh thu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.sanPham?.categoryStats || []).map((c) => (
                        <tr key={c.name}>
                          <td>
                            <strong>{c.name}</strong>
                          </td>
                          <td>{c.qty}</td>
                          <td className="text-right fw-600">{formatVND(c.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Khách hàng chi tiêu cao nhất</h3>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Họ tên</th>
                      <th>Số điện thoại</th>
                      <th>Số đơn hợp lệ</th>
                      <th className="text-right">Tổng chi tiêu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.khachHang?.topCustomers || []).map((c) => (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.hoTen}</strong>
                        </td>
                        <td>{c.soDienThoai}</td>
                        <td>{c.orders}</td>
                        <td className="text-right fw-700 text-accent">
                          {formatVND(c.totalSpend)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
