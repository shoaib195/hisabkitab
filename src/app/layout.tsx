import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import {
  Geist_Mono,
  Manrope,
  Noto_Naskh_Arabic,
  Noto_Nastaliq_Urdu,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { Providers } from "@/components/providers";
import { LANG_COOKIE, dirOf, isLang, type Lang } from "@/lib/i18n/config";
import { getServerDictionary } from "@/lib/i18n/server";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const notoNaskh = Noto_Naskh_Arabic({
  variable: "--font-urdu",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const notoNastaliq = Noto_Nastaliq_Urdu({
  variable: "--font-urdu-display",
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerDictionary();
  return {
    title: {
      default: `${t.brand} — ${t.landing.hero.title1} ${t.landing.hero.title2}`,
      template: `%s · ${t.brand}`,
    },
    description: t.landing.hero.body,
    formatDetection: { telephone: false, email: false, address: false },
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: t.brand,
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fa" },
    { media: "(prefers-color-scheme: dark)", color: "#070d18" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieLang = (await cookies()).get(LANG_COOKIE)?.value;
  const lang: Lang = isLang(cookieLang) ? cookieLang : "en";

  return (
    <html
      lang={lang}
      dir={dirOf(lang)}
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${manrope.variable} ${geistMono.variable} ${notoNaskh.variable} ${notoNastaliq.variable} ${lang === "ur" ? "lang-ur" : ""} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <Providers initialLang={lang}>{children}</Providers>
      </body>
    </html>
  );
}
