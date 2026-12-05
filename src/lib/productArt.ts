export type GarmentType =
  | 'tshirt'
  | 'polo'
  | 'shirt'
  | 'hoodie'
  | 'blazer'
  | 'jacket'
  | 'trousers'
  | 'jeans'
  | 'dress'
  | 'skirt'
  | 'sweater';

export const GARMENT_TYPE_OPTIONS: Array<{ value: GarmentType; label: string }> = [
  { value: 'tshirt', label: 'Áo thun' },
  { value: 'polo', label: 'Áo Polo' },
  { value: 'shirt', label: 'Áo sơ mi' },
  { value: 'blazer', label: 'Blazer' },
  { value: 'jacket', label: 'Áo khoác' },
  { value: 'trousers', label: 'Quần tây' },
  { value: 'jeans', label: 'Quần Jeans' },
  { value: 'dress', label: 'Đầm' },
  { value: 'skirt', label: 'Chân váy' },
  { value: 'hoodie', label: 'Hoodie' },
  { value: 'sweater', label: 'Áo len' },
];

export function shadeHex(hex: string, percent: number): string {
  let clean = String(hex || '#334155').replace('#', '');
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return '#334155';
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 255) + Math.round(2.55 * percent)));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

function isLightColor(hex: string): boolean {
  let clean = String(hex || '#334155').replace('#', '');
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return false;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 195;
}

export function inferGarmentType(name?: string | null, category?: string | null): GarmentType {
  const text = `${name || ''} ${category || ''}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (text.includes('polo')) return 'polo';
  if (text.includes('so mi') || text.includes('shirt') && !text.includes('t-shirt') && !text.includes('tshirt')) return 'shirt';
  if (text.includes('hoodie')) return 'hoodie';
  if (text.includes('blazer') || text.includes('vest')) return 'blazer';
  if (text.includes('khoac') || text.includes('bomber') || text.includes('jacket') || text.includes('denim')) return 'jacket';
  if (text.includes('jean')) return 'jeans';
  if (text.includes('quan')) return 'trousers';
  if (text.includes('dam') || text.includes('dress')) return 'dress';
  if (text.includes('vay') || text.includes('skirt')) return 'skirt';
  if (text.includes('len') || text.includes('sweater') || text.includes('ni')) return 'sweater';
  return 'tshirt';
}

function garmentPath(type: GarmentType, fill: string, stroke: string, dark: string, light: string): string {
  switch (type) {
    case 'polo':
      return (
        `<path d="M125 90 L165 72 C180 86 220 86 235 72 L275 90 L318 145 L284 172 L262 146 L262 322 L138 322 L138 146 L116 172 L82 145 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M164 72 L182 108 L200 94 L218 108 L236 72" fill="${light}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round"/>` +
        `<rect x="193" y="96" width="14" height="48" rx="3" fill="${dark}" opacity="0.55"/>` +
        `<circle cx="200" cy="112" r="2.6" fill="#fff"/><circle cx="200" cy="128" r="2.6" fill="#fff"/>`
      );
    case 'shirt':
      return (
        `<path d="M132 86 L168 68 C184 82 216 82 232 68 L268 86 L316 168 L286 184 L262 142 L262 325 L138 325 L138 142 L114 184 L84 168 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M168 68 L184 104 L200 90 L216 104 L232 68" fill="${light}" stroke="${stroke}" stroke-width="2.6"/>` +
        `<line x1="200" y1="90" x2="200" y2="322" stroke="${stroke}" stroke-width="2.2" opacity="0.6"/>` +
        `<rect x="218" y="148" width="28" height="32" rx="3" fill="${light}" stroke="${stroke}" stroke-width="2" opacity="0.7"/>` +
        `<circle cx="200" cy="122" r="2.5" fill="${stroke}"/><circle cx="200" cy="162" r="2.5" fill="${stroke}"/><circle cx="200" cy="202" r="2.5" fill="${stroke}"/><circle cx="200" cy="242" r="2.5" fill="${stroke}"/>`
      );
    case 'hoodie':
      return (
        `<path d="M148 76 C168 48 232 48 252 76 L282 95 L324 210 L290 222 L266 154 L266 322 L134 322 L134 154 L110 222 L76 210 L118 95 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M156 76 C175 112 225 112 244 76" fill="${dark}" stroke="${stroke}" stroke-width="2.8"/>` +
        `<line x1="186" y1="102" x2="186" y2="148" stroke="#E5E7EB" stroke-width="3" stroke-linecap="round"/>` +
        `<line x1="214" y1="102" x2="214" y2="148" stroke="#E5E7EB" stroke-width="3" stroke-linecap="round"/>` +
        `<path d="M158 228 L242 228 L252 292 L148 292 Z" fill="${dark}" stroke="${stroke}" stroke-width="2.4" opacity="0.6"/>` +
        `<rect x="134" y="308" width="132" height="14" rx="4" fill="${dark}"/>`
      );
    case 'blazer':
      return (
        `<path d="M126 88 L172 68 L200 105 L228 68 L274 88 L318 225 L286 235 L260 154 L260 326 L140 326 L140 154 L114 235 L82 225 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M172 68 L184 166 L200 182 L216 166 L228 68" fill="${light}" stroke="${stroke}" stroke-width="2.4" opacity="0.88"/>` +
        `<path d="M172 68 L156 118 L184 166" fill="${dark}" stroke="${stroke}" stroke-width="2.4"/>` +
        `<path d="M228 68 L244 118 L216 166" fill="${dark}" stroke="${stroke}" stroke-width="2.4"/>` +
        `<line x1="200" y1="182" x2="200" y2="326" stroke="${stroke}" stroke-width="2.4"/>` +
        `<rect x="150" y="230" width="32" height="8" rx="2" fill="${dark}"/>` +
        `<rect x="218" y="230" width="32" height="8" rx="2" fill="${dark}"/>` +
        `<circle cx="200" cy="208" r="4" fill="${stroke}"/><circle cx="200" cy="242" r="4" fill="${stroke}"/>`
      );
    case 'jacket':
      return (
        `<path d="M128 84 L170 68 L230 68 L272 84 L322 222 L288 232 L262 152 L262 324 L138 324 L138 152 L112 232 L78 222 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<rect x="168" y="60" width="64" height="22" rx="4" fill="${dark}" stroke="${stroke}" stroke-width="2.6"/>` +
        `<line x1="200" y1="82" x2="200" y2="324" stroke="#E4E4E7" stroke-width="3.4"/>` +
        `<line x1="150" y1="226" x2="176" y2="274" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/>` +
        `<line x1="250" y1="226" x2="224" y2="274" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/>`
      );
    case 'trousers':
    case 'jeans':
      return (
        `<path d="M138 66 L262 66 L276 336 L220 336 L200 182 L180 336 L124 336 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<rect x="138" y="66" width="124" height="22" fill="${dark}" stroke="${stroke}" stroke-width="2.6"/>` +
        `<line x1="200" y1="88" x2="200" y2="152" stroke="${stroke}" stroke-width="2.4"/>` +
        `<path d="M142 104 Q166 122 170 90" fill="none" stroke="${stroke}" stroke-width="2.2"/>` +
        `<path d="M258 104 Q234 122 230 90" fill="none" stroke="${stroke}" stroke-width="2.2"/>` +
        (type === 'jeans'
          ? `<line x1="152" y1="180" x2="150" y2="326" stroke="${light}" stroke-width="2" stroke-dasharray="5 5" opacity="0.6"/>` +
            `<line x1="248" y1="180" x2="250" y2="326" stroke="${light}" stroke-width="2" stroke-dasharray="5 5" opacity="0.6"/>`
          : `<line x1="162" y1="110" x2="154" y2="332" stroke="${dark}" stroke-width="2" opacity="0.5"/>` +
            `<line x1="238" y1="110" x2="246" y2="332" stroke="${dark}" stroke-width="2" opacity="0.5"/>`)
      );
    case 'dress':
      return (
        `<path d="M154 74 L172 74 C180 96 220 96 228 74 L246 74 L258 164 L298 332 Q200 348 102 332 L142 164 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M142 164 L258 164" stroke="${dark}" stroke-width="6"/>` +
        `<line x1="168" y1="176" x2="146" y2="322" stroke="${dark}" stroke-width="2" opacity="0.45"/>` +
        `<line x1="200" y1="176" x2="200" y2="332" stroke="${dark}" stroke-width="2" opacity="0.45"/>` +
        `<line x1="232" y1="176" x2="254" y2="322" stroke="${dark}" stroke-width="2" opacity="0.45"/>`
      );
    case 'skirt':
      return (
        `<path d="M150 96 L250 96 L296 312 Q200 330 104 312 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<rect x="150" y="96" width="100" height="20" fill="${dark}" stroke="${stroke}" stroke-width="2.6"/>` +
        `<line x1="174" y1="116" x2="150" y2="310" stroke="${dark}" stroke-width="2" opacity="0.45"/>` +
        `<line x1="200" y1="116" x2="200" y2="316" stroke="${dark}" stroke-width="2" opacity="0.45"/>` +
        `<line x1="226" y1="116" x2="250" y2="310" stroke="${dark}" stroke-width="2" opacity="0.45"/>`
      );
    case 'sweater':
      return (
        `<path d="M130 88 L168 74 C184 90 216 90 232 74 L270 88 L322 216 L288 228 L262 152 L262 322 L138 322 L138 152 L112 228 L78 216 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M164 76 C182 98 218 98 236 76" fill="none" stroke="${dark}" stroke-width="8" stroke-linecap="round"/>` +
        `<rect x="138" y="304" width="124" height="18" fill="${dark}"/>` +
        `<line x1="160" y1="130" x2="240" y2="130" stroke="${light}" stroke-width="3" stroke-dasharray="8 6" opacity="0.55"/>` +
        `<line x1="152" y1="154" x2="248" y2="154" stroke="${light}" stroke-width="3" stroke-dasharray="8 6" opacity="0.4"/>`
      );
    default:
      return (
        `<path d="M126 88 L168 70 C184 88 216 88 232 70 L274 88 L320 144 L286 172 L262 146 L262 322 L138 322 L138 146 L114 172 L80 144 Z" fill="${fill}" stroke="${stroke}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M168 70 C184 94 216 94 232 70" fill="none" stroke="${dark}" stroke-width="5"/>` +
        `<line x1="138" y1="304" x2="262" y2="304" stroke="${dark}" stroke-width="1.8" stroke-dasharray="4 4" opacity="0.55"/>`
      );
  }
}

export function renderGarmentDataUri(
  type: GarmentType = 'tshirt',
  colorHex = '#1E3A5F',
  label = '',
  viewMode: 'front' | 'detail' | 'tag' = 'front'
): string {
  const fill = colorHex || '#1E3A5F';
  const lightBg = isLightColor(fill);
  const stroke = lightBg ? '#52525B' : shadeHex(fill, -26);
  const dark = shadeHex(fill, -16);
  const light = shadeHex(fill, 18);

  let extra = '';
  if (viewMode === 'detail') {
    extra =
      `<g transform="translate(260, 255)">` +
      `<circle cx="52" cy="52" r="46" fill="#FFFFFF" stroke="#D4D4D8" stroke-width="2.5"/>` +
      `<circle cx="52" cy="52" r="36" fill="${fill}" opacity="0.9"/>` +
      `<path d="M26 42 L78 42 M24 54 L80 54 M28 66 L76 66" stroke="${light}" stroke-width="2" stroke-dasharray="3 3"/>` +
      `<text x="52" y="114" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#52525B">CHẤT LIỆU</text>` +
      `</g>`;
  } else if (viewMode === 'tag') {
    extra =
      `<g transform="translate(270, 44)">` +
      `<rect x="0" y="0" width="96" height="44" rx="8" fill="#18181B"/>` +
      `<text x="48" y="20" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#FDBA74">N11 STUDIO</text>` +
      `<text x="48" y="34" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#E4E4E7">FORM CHUẨN</text>` +
      `</g>`;
  }

  const safeLabel = String(label || '').replace(/[<>&"']/g, '').slice(0, 28);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">` +
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0%" stop-color="#FAF8F5"/><stop offset="100%" stop-color="#EFECE5"/>` +
    `</linearGradient></defs>` +
    `<rect width="400" height="400" fill="url(#bg)"/>` +
    `<ellipse cx="200" cy="348" rx="92" ry="12" fill="rgba(24,24,27,0.08)"/>` +
    garmentPath(type, fill, stroke, dark, light) +
    extra +
    (safeLabel
      ? `<rect x="20" y="356" width="360" height="28" rx="14" fill="rgba(255,255,255,0.86)"/>` +
        `<text x="200" y="374" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="600" fill="#3F3F46">${safeLabel}</text>`
      : '') +
    `</svg>`;

  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}
