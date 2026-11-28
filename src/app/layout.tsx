import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";

import { ServiceWorkerRegistrar } from "@/components/service-worker-registrar";

import "./globals.css";

const shippori = Shippori_Mincho({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-shippori",
  display: "swap",
});

const zen = Zen_Kaku_Gothic_New({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-zen",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Steady", template: "%s · Steady" },
  description:
    "A calm weekly habit tracker for rest, movement, fuel, people and play.",
  applicationName: "Steady",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Steady",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32 48x48", type: "image/x-icon" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  // Matches the manifest's theme_color in both schemes.
  themeColor: "#55663F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <ClerkProvider appearance={{ variables: { colorPrimary: "#55663F" } }}>
      <html lang="en">
        <body className={`${zen.variable} ${shippori.variable} antialiased`}>
          {children}
          <ServiceWorkerRegistrar />
        </body>
      </html>
    </ClerkProvider>
  );
}
