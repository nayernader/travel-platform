import type { Metadata } from "next";
import { Suspense } from "react";
import { Cormorant_Garamond, Geist, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/footer";
import { VerifyEmailBar } from "@/components/account/verify-email-banner";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { Navbar } from "@/components/navbar";
import { THEME_SCRIPT } from "@/components/theme-toggle";
import { LoadingState } from "@/components/ui";
import { AuthProvider } from "@/context/auth-context";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Headings: an elegant serif
const serif = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
    // Each section sets its own name: "Flights · Travel Platform"
  title: { default: "Travel Platform", template: "%s · Travel Platform" },
  description: "Plan trips, book flights and hotels, and share itineraries",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the theme script adds the "dark" class before React starts
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} ${serif.variable} h-full antialiased`}>
      <head>
        {/* Dark mode: starts light; turns dark before the first paint if the user picked it (no flash) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) add attributes to <body> */}
      <body className="min-h-full flex flex-col font-sans" suppressHydrationWarning>
        <AuthProvider>
          {/* Suspense: pages with [id] in the URL only know the URL at runtime (cacheComponents), so
              anything reading it (navbar, tab bar, useParams/useSearchParams in pages) streams in here. */}
          <Suspense fallback={<div className="h-16" />}>
            <Navbar />
          </Suspense>
          <Suspense fallback={null}>
            <VerifyEmailBar />
          </Suspense>
          <main className="flex-1 pb-16 lg:pb-0">
            <Suspense fallback={<LoadingState />}>{children}</Suspense>
          </main>
          <Footer />
          <Suspense fallback={null}>
            <MobileTabBar />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}