"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { en, type Dictionary } from "./dictionaries/en";
import { ur } from "./dictionaries/ur";
import { LANG_COOKIE, LANG_STORAGE_KEY, dirOf, type Lang } from "./config";
import {
  compactNumber,
  formatDate,
  formatLongDay,
  formatMoney,
  formatSeriesKey,
  interpolate,
  relativeTime,
} from "./format";

export type { Lang };

const dictionaries: Record<Lang, Dictionary> = { en, ur };

const MESSAGE_PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Invalid OTP\. (\d+) attempts? remaining\.$/, (m) => `غلط کوڈ۔ ${m[1]} کوششیں باقی ہیں۔`],
  [
    /^Please wait (\d+)s before requesting another code\.$/,
    (m) => `نیا کوڈ منگوانے سے پہلے ${m[1]} سیکنڈ انتظار کریں۔`,
  ],
  [
    /^Too many (?:registration )?(?:attempts|requests)\. Try again in (\d+)s\.$/,
    (m) => `بہت زیادہ کوششیں۔ ${m[1]} سیکنڈ بعد دوبارہ کوشش کریں۔`,
  ],
  [/^(.+) was updated successfully\.$/, (m) => `${m[1]} کامیابی سے اپ ڈیٹ ہوا۔`],
  [/^(.+) was removed\.$/, (m) => `${m[1]} ہٹا دیا گیا۔`],
];

type I18nValue = {
  lang: Lang;
  dir: "ltr" | "rtl";
  isRTL: boolean;
  setLang: (lang: Lang) => void;
  t: Dictionary;
  /** Interpolate a dictionary string: f(t.history.showing, { from: 1 }) */
  f: (template: string, values?: Record<string, string | number>) => string;
  /** Translate an English server / validation message. */
  msg: (message: string | undefined | null, fallback?: string) => string;
  money: (amount: number | string, currency: string, opts?: { decimals?: boolean; sign?: boolean }) => string;
  compact: (n: number) => string;
  date: (d: Date | string | number, pref?: string) => string;
  longDay: (d: Date | string | number) => string;
  ago: (d: Date | string | number) => string;
  seriesLabel: (s: { key?: string; granularity?: "month" | "day" | "weekday"; label: string }) => string;
  category: (name: string | null | undefined) => string;
  payment: (method: string | null | undefined) => string;
};

const LanguageContext = createContext<I18nValue | null>(null);

function applyToDocument(lang: Lang) {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = dirOf(lang);
  html.classList.toggle("lang-ur", lang === "ur");
}

export function LanguageProvider({
  children,
  initialLang = "en",
}: {
  children: React.ReactNode;
  initialLang?: Lang;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    applyToDocument(lang);
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    applyToDocument(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  const value = useMemo<I18nValue>(() => {
    const t = dictionaries[lang];
    return {
      lang,
      dir: dirOf(lang),
      isRTL: lang === "ur",
      setLang,
      t,
      f: interpolate,
      msg: (message, fallback) => {
        if (!message) return fallback ?? t.common.genericError;
        if (lang === "en") return message;
        const exact = t.messages[message];
        if (exact) return exact;
        for (const [re, render] of MESSAGE_PATTERNS) {
          const m = message.match(re);
          if (m) return render(m);
        }
        return fallback ?? t.common.genericError;
      },
      money: (amount, currency, opts) => formatMoney(amount, currency, lang, opts),
      compact: (n) => compactNumber(n, lang),
      date: (d, pref) => formatDate(d, lang, pref),
      longDay: (d) => formatLongDay(d, lang),
      ago: (d) => relativeTime(d, lang),
      seriesLabel: (s) => formatSeriesKey(s.key, s.granularity, s.label, lang),
      category: (name) => {
        if (!name) return t.common.uncategorized;
        return t.categories[name] ?? name;
      },
      payment: (method) => {
        const key = (method || "cash") as keyof Dictionary["payment"];
        return t.payment[key] ?? (method || "cash").replace(/_/g, " ");
      },
    };
  }, [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}

/** Short alias used across the app. */
export const useI18n = useLanguage;
