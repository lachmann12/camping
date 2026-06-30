import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Camping Availability',
  description: 'Browse NY State Parks camping availability via Reserve America',
  icons: {
    icon: '/images/icons/tent.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}