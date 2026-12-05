'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { API_BASE_URL } from '@/lib/api';
import { GarmentType, inferGarmentType, renderGarmentDataUri } from '@/lib/productArt';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  productName?: string | null;
  categoryName?: string | null;
  productCode?: string | null;
  colorHex?: string | null;
  garmentType?: GarmentType;
  viewMode?: 'front' | 'detail' | 'tag';
  className?: string;
  style?: React.CSSProperties;
}

function resolveImageUrl(src?: string | null): string | null {
  if (!src || !src.trim()) return null;
  const trimmed = src.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return API_BASE_URL ? `${API_BASE_URL}${trimmed}` : trimmed;
  }
  return trimmed;
}

export function ProductImage({
  src,
  alt,
  productName,
  categoryName,
  productCode,
  colorHex,
  garmentType,
  viewMode = 'front',
  className,
  style,
}: ProductImageProps) {
  const resolved = useMemo(() => resolveImageUrl(src), [src]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  const fallbackSrc = useMemo(() => {
    const type = garmentType || inferGarmentType(productName || alt, categoryName);
    const label = productCode || productName || alt;
    return renderGarmentDataUri(type, colorHex || '#1E3A5F', label, viewMode);
  }, [garmentType, productName, alt, categoryName, productCode, colorHex, viewMode]);

  const finalSrc = !resolved || failed ? fallbackSrc : resolved;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={finalSrc}
      alt={alt}
      className={className}
      style={style}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
