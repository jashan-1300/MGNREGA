// frontend/app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'मनरेगा जानकारी - MGNREGA District Performance',
  description: 'अपने जिले का MGNREGA प्रदर्शन देखें - View your district MGNREGA performance',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hi">
      <body>{children}</body>
    </html>
  );
}