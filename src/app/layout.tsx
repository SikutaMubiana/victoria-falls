import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CurrencyProvider } from "@/components/providers/CurrencyProvider";
import { SupabaseConfigProvider } from "@/components/providers/SupabaseConfigProvider";
import { getCurrentUserAndProfile } from "@/lib/supabase/server";
import {
  getPublicSupabaseRuntimeEnv,
  isSupabaseConfigured,
} from "@/lib/supabase/config";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Victoria Falls Marketplace — Livingstone & Mosi-oa-Tunya Travel Services",
    template: "%s | Victoria Falls Marketplace",
  },
  description:
    "Discover, compare, plan, and book verified accommodation, Victoria Falls tours, Zambezi adventures, airport transfers, dining, and local guides in Livingstone, Zambia.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { profile } = await getCurrentUserAndProfile();
  const supabaseReady = isSupabaseConfigured();
  const publicSupabaseEnv = getPublicSupabaseRuntimeEnv();

  return (
    <html lang="en" className={`${fraunces.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen flex flex-col bg-mist-50 text-stone-900">
        {!supabaseReady && (
          <div className="bg-amber-950 text-amber-100 text-xs sm:text-sm py-2 px-4 text-center border-b border-amber-800">
            <span className="font-semibold text-amber-300">Demo Preview Mode:</span>{" "}
            Connect your Supabase credentials in <code className="bg-amber-900/80 px-1.5 py-0.5 rounded">.env.local</code> to enable live accounts, PostgreSQL bookings, provider uploads, and admin moderation.
          </div>
        )}
        <SupabaseConfigProvider
          url={publicSupabaseEnv.url}
          anonKey={publicSupabaseEnv.anonKey}
        >
          <CurrencyProvider>
            <Navbar profile={profile} supabaseReady={supabaseReady} />
            <main className="flex-1">{children}</main>
            <Footer />
          </CurrencyProvider>
        </SupabaseConfigProvider>
      </body>
    </html>
  );
}
