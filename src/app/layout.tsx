import type { Metadata } from 'next';
import './globals.css';
import AuthProvider from '@/components/AuthProvider';
import { ThemeProvider } from '@/components/ThemeProvider';
import SessionSync from '@/components/SessionSync';

export const metadata: Metadata = {
  title: 'PROJEX | Project Management',
  description: 'Next-Gen Project Management Suite with AI & NAS Archival.',
  manifest: '/manifest.json',
  icons: {
    icon: '/projexxx-horizontal.jpeg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="data-theme" defaultTheme="light">
          <AuthProvider>
            <SessionSync />
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
