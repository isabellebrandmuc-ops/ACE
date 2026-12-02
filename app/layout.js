import './globals.css';
import SWRegistrieren from '@/components/SWRegistrieren';

export const metadata = {
  title: 'Ace – dein Lerncoach',
  description: 'Jeden Tag ein bisschen Schule, mit einem KI-Coach, den Eltern einrichten.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Ace', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icon.svg', apple: '/icon-180.png' }
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2347b8' };

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;800&display=swap" />
      </head>
      <body>{children}<SWRegistrieren /></body>
    </html>
  );
}
