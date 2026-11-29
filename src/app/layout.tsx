import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/sora";
import "./globals.css";
import { BRAND } from "@/config/norsConfig";
import DisclaimerTicker from "@/components/DisclaimerTicker";
import BookingStatusBanner from "@/components/BookingStatusBanner";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: `${BRAND.gameShort} Reservation Portal · ${BRAND.studio}`,
  description: BRAND.disclaimer,
};

export const viewport: Viewport = {
  themeColor: "#0b1d3a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-cream text-ink">
        <DisclaimerTicker />
        <SiteHeader />
        <BookingStatusBanner />
        <main className="pt-9">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
