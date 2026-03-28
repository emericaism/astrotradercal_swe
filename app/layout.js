// app/layout.js
export const metadata = {
  title: 'Astro Trader — Celestial Financial Calendar',
  description: 'Astrology-based trading calendar powered by Swiss Ephemeris',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
