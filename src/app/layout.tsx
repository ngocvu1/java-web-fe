import type { Metadata } from 'next';
import '@/styles/variables.css';
import '@/styles/storefront.css';
import '@/styles/dashboard.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: 'N11 Fashion Studio — Hệ thống Quản lý Cửa hàng Quần áo (Nhóm 11)',
  description:
    'Hệ thống quản lý bán hàng quần áo N11 Fashion Studio — Tích hợp Spring Boot REST API.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
