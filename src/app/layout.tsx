import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CISM Master — Daily Revision Studio',
  description:
    'Full-stack ISACA CISM (Nov 3, 2026 Outline) Daily Revision Studio with domain-weighted mock exams, blind-spot analytics, flashcards, and AI coaching.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col antialiased">
        {children}
      </body>
    </html>
  );
}
