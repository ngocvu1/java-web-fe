export function drawBarChart(
  canvas: HTMLCanvasElement,
  labels: string[],
  values: number[],
  options: { isCurrency?: boolean; color?: string } = {}
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx || !canvas.parentElement) return;

  const rect = canvas.parentElement.getBoundingClientRect();
  const width = Math.max(320, rect.width || 540);
  const height = Math.max(220, rect.height || 270);
  const dpr = window.devicePixelRatio || 1;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  const pad = { top: 24, right: 20, bottom: 44, left: 72 };
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;

  if (!values || values.length === 0) {
    ctx.fillStyle = '#71717A';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Chưa có dữ liệu biểu đồ', width / 2, height / 2);
    return;
  }

  const maxVal = Math.max(...values, 1);
  ctx.strokeStyle = '#E4E4E7';
  ctx.fillStyle = '#71717A';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';

  for (let i = 0; i <= 4; i += 1) {
    const y = pad.top + (ch * i) / 4;
    const val = Math.round((maxVal * (4 - i)) / 4);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
    const lbl = options.isCurrency
      ? val >= 1000000
        ? `${(val / 1000000).toFixed(1)}tr`
        : `${Math.round(val / 1000)}k`
      : String(val);
    ctx.fillText(lbl, pad.left - 8, y + 4);
  }

  const step = cw / values.length;
  const barW = Math.min(36, step * 0.58);
  for (let j = 0; j < values.length; j += 1) {
    const barH = (values[j] / maxVal) * ch;
    const bx = pad.left + j * step + (step - barW) / 2;
    const by = pad.top + ch - barH;
    ctx.fillStyle = options.color || '#C2410C';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(bx, by, barW, barH, [5, 5, 0, 0]);
    } else {
      ctx.rect(bx, by, barW, barH);
    }
    ctx.fill();

    if (j % Math.ceil(values.length / 8) === 0 || values.length <= 8) {
      ctx.fillStyle = '#52525B';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(labels[j]).slice(0, 10), bx + barW / 2, height - pad.bottom + 18);
    }
  }
}

export function drawDonutChart(
  canvas: HTMLCanvasElement,
  items: Array<{ label: string; value: number; color: string }>
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx || !canvas.parentElement) return;

  const rect = canvas.parentElement.getBoundingClientRect();
  const width = Math.max(260, rect.width || 340);
  const height = Math.max(220, rect.height || 270);
  const dpr = window.devicePixelRatio || 1;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  const total = items.reduce((s, it) => s + Number(it.value || 0), 0);
  if (total <= 0) {
    ctx.fillStyle = '#71717A';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Chưa có dữ liệu', width / 2, height / 2);
    return;
  }

  const cx = Math.min(110, width * 0.32);
  const cy = height / 2;
  const radius = Math.min(82, cy - 16);
  let startAngle = -Math.PI / 2;

  items.forEach((it) => {
    if (!it.value) return;
    const slice = (it.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, startAngle + slice);
    ctx.closePath();
    ctx.fillStyle = it.color;
    ctx.fill();
    startAngle += slice;
  });

  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.56, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(total), cx, cy + 4);
  ctx.fillStyle = '#71717A';
  ctx.font = '11px sans-serif';
  ctx.fillText('Đơn hàng', cx, cy + 19);

  const lx = cx + radius + 24;
  const ly = Math.max(28, cy - (items.length * 26) / 2);
  ctx.textAlign = 'left';
  items.forEach((it, idx) => {
    const y = ly + idx * 28;
    ctx.fillStyle = it.color;
    ctx.fillRect(lx, y, 12, 12);
    ctx.fillStyle = '#18181B';
    ctx.font = '12.5px sans-serif';
    ctx.fillText(`${it.label} (${it.value})`, lx + 18, y + 10);
  });
}
