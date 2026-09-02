import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import Ambient from "@/components/Ambient";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const body = Instrument_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const SITE_URL = "https://know-your-contract.vercel.app";
// binary assets are hosted on Supabase storage (like the contract PDF) so
// deploys stay text-only; sources live in the repo's assets/ folder
const ASSETS =
  "https://kfwykfwhykltcdmkjeef.supabase.co/storage/v1/object/public/docs";
const OG_IMAGE = `${ASSETS}/og.jpg`;
const TAGLINE =
  "This AI helps you find what your contract says. Your delegate helps you act on it.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Know Your Contract",
  description: TAGLINE,
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Contract",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: `${ASSETS}/icon-192.png`, sizes: "192x192", type: "image/png" },
    ],
    apple: `${ASSETS}/apple-touch-icon.png`,
  },
  openGraph: {
    title: "Know Your Contract",
    description: TAGLINE,
    url: SITE_URL,
    siteName: "Know Your Contract",
    type: "website",
    images: [
      { url: OG_IMAGE, width: 1200, height: 630, alt: "Know Your Contract" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Know Your Contract",
    description: TAGLINE,
    images: [OG_IMAGE],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0a0c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full antialiased`}
    >
      <body className="h-full">
        <Ambient />
        {children}
      </body>
    </html>
  );
}
