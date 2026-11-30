"use client";

import { useEffect, useState } from "react";

// global-error replaces the root layout, so providers, fonts and Tailwind
// tokens are unavailable. Styles are inline; language comes from the cookie.
const COPY = {
  en: {
    brand: "Hisab Kitab",
    title: "Something went seriously wrong",
    body: "The app hit an unexpected error and couldn't recover. Your data is safe. Please try again.",
    ref: "Reference",
    retry: "Try again",
    home: "Back to home",
  },
  ur: {
    brand: "حساب کتاب",
    title: "کچھ بہت غلط ہو گیا",
    body: "ایپ میں غیر متوقع خرابی آئی اور وہ سنبھل نہ سکی۔ آپ کا ڈیٹا محفوظ ہے۔ براہ کرم دوبارہ کوشش کریں۔",
    ref: "حوالہ",
    retry: "دوبارہ کوشش کریں",
    home: "ہوم پر واپس",
  },
};

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [lang] = useState<"en" | "ur">(() =>
    typeof document !== "undefined" && /(?:^|;\s*)hk-lang=ur/.test(document.cookie) ? "ur" : "en"
  );

  useEffect(() => {
    console.error("[app:global-error]", error);
  }, [error]);

  const c = COPY[lang];

  return (
    <html lang={lang} dir={lang === "ur" ? "rtl" : "ltr"}>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "4rem 1.5rem",
          textAlign: "center",
          background: "linear-gradient(135deg,#0b1b33,#12305a 55%,#0f4c5c)",
          color: "#e6edf7",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Naskh Arabic', sans-serif",
          lineHeight: lang === "ur" ? 1.8 : 1.5,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 40 }}>
          <svg width="36" height="36" viewBox="0 0 32 32" aria-hidden>
            <rect width="32" height="32" rx="9" fill="#ffffff14" />
            <rect x="5" y="17" width="5.5" height="10" rx="1.6" fill="#34d399" opacity="0.55" />
            <rect x="13.25" y="11" width="5.5" height="16" rx="1.6" fill="#34d399" opacity="0.8" />
            <rect x="21.5" y="5" width="5.5" height="22" rx="1.6" fill="#f5b83d" />
          </svg>
          <span style={{ fontWeight: 800, fontSize: 18 }}>{c.brand}</span>
        </div>

        <h1 style={{ margin: 0, fontSize: "1.75rem", fontWeight: 800 }}>{c.title}</h1>
        <p style={{ margin: "0.75rem 0 0", maxWidth: 440, color: "#b9c6d8" }}>{c.body}</p>
        {error.digest && (
          <p
            style={{
              margin: "1rem 0 0",
              padding: "0.375rem 0.75rem",
              borderRadius: 8,
              background: "#ffffff12",
              color: "#b9c6d8",
              fontFamily: "ui-monospace, monospace",
              fontSize: 12,
            }}
          >
            {c.ref}: {error.digest}
          </p>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 32 }}>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              height: 46,
              padding: "0 1.25rem",
              border: "none",
              borderRadius: 12,
              background: "#059669",
              color: "#fff",
              fontSize: 15,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            {c.retry}
          </button>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: 46,
              padding: "0 1.25rem",
              borderRadius: 12,
              border: "1px solid #ffffff26",
              background: "#ffffff12",
              color: "#fff",
              fontSize: 15,
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            {c.home}
          </a>
        </div>
      </body>
    </html>
  );
}
