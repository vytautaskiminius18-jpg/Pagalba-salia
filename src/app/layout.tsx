import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { ServiceWorker } from "@/components/ServiceWorker";

export const metadata: Metadata = {
  title: { default: "Pagalba šalia", template: "%s · Pagalba šalia" },
  description: "Kaimynai padeda kaimynams: paprašykite pagalbos arba padėkite žmogui netoliese. Jūsų adresas niekam nerodomas.",
  applicationName: "Pagalba šalia",
  appleWebApp: { capable: true, title: "Pagalba šalia", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false, email: false, address: false },
  // Link preview card (Facebook, Messenger, Viber...): tapping it opens the app.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://pagalba-salia-k1w2.vercel.app"),
  openGraph: {
    type: "website",
    locale: "lt_LT",
    siteName: "Pagalba šalia",
    title: "Pagalba šalia – kai reikia pagalbos, kaimynas visai šalia",
    description: "Nemokama programėlė kaimynų pagalbai. Paprašykite pagalbos arba padėkite žmogui netoliese. Jūsų adresas niekam nerodomas.",
    images: [{ url: "/brand/og.jpg", width: 1200, height: 630, alt: "Pagalba šalia: dvi rankos tiesiasi viena į kitą" }],
  },
  twitter: { card: "summary_large_image", images: ["/brand/og.jpg"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fbf6ee",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="lt">
      <body className="antialiased">
        <AppProvider>{children}</AppProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
