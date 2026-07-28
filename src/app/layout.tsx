import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "PnL Trak",
  title: {
    default: "PnL Trak",
    template: "%s · PnL Trak",
  },
  description: "Mobile-first trading journal with an AI analyst.",
  // favicon.ico, icon.svg and apple-icon.png are wired up automatically from
  // the app/ file conventions; opengraph-image.tsx supplies the share card.
  openGraph: {
    type: "website",
    siteName: "PnL Trak",
    title: "PnL Trak",
    description: "Mobile-first trading journal with an AI analyst.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "PnL Trak",
    description: "Mobile-first trading journal with an AI analyst.",
  },
  appleWebApp: {
    capable: true,
    title: "PnL Trak",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider>
          {children}
          <Toaster position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
