import type { Metadata } from 'next';
// Fonts are bundled from npm (no network at build time, works in Docker).
import '@fontsource-variable/oswald';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sprint Raid',
  description: 'Gamified backlog grooming. A CG Labs project.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
