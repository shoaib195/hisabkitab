"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  FileSpreadsheet,
  Fingerprint,
  Gauge,
  KeyRound,
  Languages,
  Lightbulb,
  LockKeyhole,
  MailCheck,
  PlusCircle,
  BookOpen,
  ShieldCheck,
  Timer,
  UserPlus,
  Wallet,
} from "lucide-react";
import { ProductScene } from "@/components/auth/product-scene";
import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n/language-context";
import { cn } from "@/lib/utils";

function SectionHeading({
  kicker,
  title,
  body,
  center,
  onDark,
}: {
  kicker: string;
  title: string;
  body?: string;
  center?: boolean;
  onDark?: boolean;
}) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <p
        className={cn(
          "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold",
          onDark ? "bg-white/10 text-emerald-300" : "bg-primary/10 text-primary"
        )}
      >
        <span className={cn("size-1.5 rounded-full", onDark ? "bg-emerald-300" : "bg-primary")} />
        {kicker}
      </p>
      <h2
        className={cn(
          "mt-4 font-display text-3xl leading-[1.12] font-extrabold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem]",
          onDark && "text-white"
        )}
      >
        {title}
      </h2>
      {body && (
        <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", onDark ? "text-white/70" : "text-muted-foreground")}>{body}</p>
      )}
    </div>
  );
}

export function LandingPage() {
  const { t, lang, setLang, money } = useLanguage();
  const L = t.landing;

  const features = [
    { icon: PlusCircle, title: L.features.f1t, body: L.features.f1b, tone: "bg-primary/10 text-primary" },
    { icon: Gauge, title: L.features.f2t, body: L.features.f2b, tone: "bg-info/10 text-info" },
    { icon: BarChart3, title: L.features.f3t, body: L.features.f3b, tone: "bg-income/10 text-income" },
    { icon: Lightbulb, title: L.features.f4t, body: L.features.f4b, tone: "bg-savings/12 text-savings" },
    { icon: FileSpreadsheet, title: L.features.f5t, body: L.features.f5b, tone: "bg-expense/10 text-expense" },
    { icon: Languages, title: L.features.f6t, body: L.features.f6b, tone: "bg-navy/10 text-navy dark:bg-white/10 dark:text-white" },
    { icon: BookOpen, title: L.features.f7t, body: L.features.f7b, tone: "bg-primary/10 text-primary" },
  ];

  const steps = [
    { icon: UserPlus, title: L.how.s1t, body: L.how.s1b },
    { icon: Wallet, title: L.how.s2t, body: L.how.s2b },
    { icon: BarChart3, title: L.how.s3t, body: L.how.s3b },
  ];

  const security = [
    { icon: Fingerprint, title: L.security.i1t, body: L.security.i1b },
    { icon: MailCheck, title: L.security.i2t, body: L.security.i2b },
    { icon: Timer, title: L.security.i3t, body: L.security.i3b },
    { icon: KeyRound, title: L.security.i4t, body: L.security.i4b },
  ];

  const faqs = [
    { q: L.faq.q1, a: L.faq.a1 },
    { q: L.faq.q2, a: L.faq.a2 },
    { q: L.faq.q3, a: L.faq.a3 },
    { q: L.faq.q4, a: L.faq.a4 },
    { q: L.faq.q5, a: L.faq.a5 },
  ];

  const stats = [
    { v: L.stats.s1v, l: L.stats.s1l },
    { v: L.stats.s2v, l: L.stats.s2l },
    { v: L.stats.s3v, l: L.stats.s3l },
    { v: L.stats.s4v, l: L.stats.s4l },
  ];

  return (
    <>
      {/* ───────────── Hero ───────────── */}
      <section className="relative isolate overflow-hidden bg-navy-gradient pt-24 pb-16 text-white sm:pt-32 sm:pb-24 lg:pt-36 lg:pb-32">
        <div aria-hidden className="bg-grid-light absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
        <div aria-hidden className="absolute -top-40 start-1/4 -z-10 size-[36rem] animate-blob rounded-full bg-emerald-500/20 blur-3xl" />
        <div aria-hidden className="absolute -bottom-48 -end-32 -z-10 size-[30rem] animate-blob rounded-full bg-amber-400/10 blur-3xl [animation-delay:-11s]" />

        <div className="mx-auto grid w-full min-w-0 max-w-7xl items-center gap-10 px-4 sm:gap-12 sm:px-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10 lg:px-8">
          <div className="page-enter min-w-0">
            <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-[0.6875rem] font-bold text-white/85 backdrop-blur sm:px-3.5 sm:text-xs">
              <ShieldCheck className="size-3.5 shrink-0 text-emerald-300 sm:size-4" />
              <span className="truncate">{L.hero.badge}</span>
            </p>
            <h1 className="mt-5 font-display text-[2.15rem] leading-[1.12] font-extrabold tracking-tight text-pretty sm:mt-6 sm:text-5xl md:text-6xl lg:text-[4.25rem] lg:leading-[1.05]">
              {L.hero.title1}{" "}
              <span className="bg-[linear-gradient(90deg,#34d399,#a7f3d0_45%,#f5b83d)] bg-clip-text text-transparent">
                {L.hero.title2}
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-pretty text-white/75 sm:mt-6 sm:text-lg">{L.hero.body}</p>

            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap">
              <Link href="/register" className={cn(buttonVariants({ variant: "brand", size: "xl" }), "w-full sm:w-auto")}>
                {L.hero.ctaPrimary}
                <ArrowRight className="flip-rtl" />
              </Link>
              <a href="#how" className={cn(buttonVariants({ variant: "on-dark", size: "xl" }), "w-full sm:w-auto")}>
                {L.hero.ctaSecondary}
              </a>
            </div>

            <ul className="mt-7 flex flex-col gap-2.5 text-sm font-medium text-white/70 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
              {[L.hero.point1, L.hero.point2, L.hero.point3].map((p) => (
                <li key={p} className="flex min-w-0 items-center gap-2">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/20">
                    <Check className="size-3 text-emerald-300" strokeWidth={3} />
                  </span>
                  <span className="min-w-0">{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="page-enter min-w-0 [animation-delay:150ms] lg:ps-4">
            <div className="mx-auto w-full min-w-0 max-w-[420px] sm:max-w-[480px] lg:max-w-none">
              <ProductScene />
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── Stats strip ───────────── */}
      <section aria-label={L.nav.features} className="relative z-10 -mt-10 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border/70 bg-border/70 shadow-lift md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.l} className="min-w-0 bg-card px-3 py-5 text-center sm:px-5 sm:py-8">
              <p className="num font-display text-2xl font-extrabold tracking-tight text-primary sm:text-4xl">{s.v}</p>
              <p className="mt-1.5 text-[0.75rem] font-medium text-pretty text-muted-foreground sm:text-[0.8125rem]">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───────────── Features ───────────── */}
      <section id="features" className="scroll-mt-24 px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading kicker={L.features.kicker} title={L.features.title} body={L.features.body} center />
          <ul className="mt-10 grid gap-4 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <li
                key={f.title}
                className={cn(
                  "reveal group relative overflow-hidden rounded-3xl border border-border/70 bg-card p-6 shadow-card hover-lift sm:p-7",
                  i === 0 && "lg:row-span-2"
                )}
              >
                <span className={cn("flex size-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105", f.tone)}>
                  <f.icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold tracking-tight">{f.title}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{f.body}</p>

                {i === 0 && (
                  <div aria-hidden className="mt-7 space-y-2.5 rounded-2xl border border-border/70 bg-muted/40 p-4">
                    {[
                      { l: L.mock.salary, v: 120000, c: "#10b981" },
                      { l: L.mock.rent, v: -45000, c: "#64748b" },
                      { l: L.mock.groceries, v: -8420, c: "#f97316" },
                    ].map((r) => (
                      <div key={r.l} className="flex items-center gap-3 rounded-xl bg-card p-2.5 shadow-sm">
                        <span className="size-8 rounded-lg" style={{ background: r.c }} />
                        <span className="flex-1 text-sm font-semibold">{r.l}</span>
                        <span className={cn("num text-sm font-bold", r.v > 0 ? "text-income" : "text-foreground")}>
                          {money(r.v, "PKR", { sign: true })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────── How it works ───────────── */}
      <section id="how" className="scroll-mt-24 border-y border-border/70 bg-card px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading kicker={L.how.kicker} title={L.how.title} center />
          <ol className="relative mt-14 grid gap-6 md:grid-cols-3">
            <span aria-hidden className="absolute inset-x-[16%] top-8 hidden h-px bg-[linear-gradient(90deg,transparent,var(--border),var(--primary),var(--border),transparent)] md:block" />
            {steps.map((s, i) => (
              <li key={s.title} className="reveal relative text-center">
                <span className="relative mx-auto flex size-16 items-center justify-center rounded-2xl bg-navy-gradient text-emerald-300 shadow-lg ring-8 ring-card">
                  <s.icon className="size-7" aria-hidden />
                  <span className="num absolute -end-2 -top-2 flex size-7 items-center justify-center rounded-full bg-gold-gradient text-xs font-extrabold text-[#3b2503] ring-4 ring-card">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-6 font-display text-lg font-bold">{s.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-[0.9375rem] leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────── Bilingual ───────────── */}
      <section className="px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="mx-auto grid min-w-0 max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading kicker={L.bilingual.kicker} title={L.bilingual.title} body={L.bilingual.body} />
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "ur" : "en")}
              className={cn(buttonVariants({ variant: "navy", size: "lg" }), "mt-8")}
            >
              <Languages />
              {L.bilingual.cta}
            </button>
          </div>
          <div className="relative grid gap-4 sm:grid-cols-2" aria-hidden>
            {(lang === "ur" ? (["ur"] as const) : (["en", "ur"] as const)).map((l) => (
              <div
                key={l}
                dir={l === "ur" ? "rtl" : "ltr"}
                lang={l}
                className={cn(
                  "reveal rounded-3xl border border-border/70 bg-card p-5 shadow-lift",
                  l === "ur" && lang === "en" && "sm:translate-y-10",
                  l === "ur" && "font-[family-name:var(--font-urdu)]",
                  lang === "ur" && "sm:col-span-2 sm:mx-auto sm:w-full sm:max-w-sm"
                )}
              >
                <p className="text-xs font-semibold text-muted-foreground">{l === "en" ? "Total balance" : "کل بیلنس"}</p>
                <p className="num mt-1 font-display text-2xl font-extrabold">{l === "en" ? "Rs 248,500" : "248,500 روپے"}</p>
                <div className="mt-4 space-y-2">
                  {[
                    { en: "Salary", ur: "تنخواہ", v: "+120,000", c: "text-income" },
                    { en: "Rent", ur: "کرایہ", v: "−45,000", c: "text-foreground" },
                    { en: "Groceries", ur: "سودا سلف", v: "−8,420", c: "text-foreground" },
                  ].map((r) => (
                    <div key={r.en} className="flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2 text-sm">
                      <span className="font-semibold">{l === "en" ? r.en : r.ur}</span>
                      <span className={cn("num font-bold", r.c)}>{r.v}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-4 rounded-xl bg-savings/10 px-3 py-2 text-xs font-semibold text-savings">
                  {l === "en" ? "You saved 18% more than last month." : "آپ نے پچھلے مہینے سے 18% زیادہ بچت کی۔"}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Security ───────────── */}
      <section id="security" className="relative isolate scroll-mt-24 overflow-hidden bg-navy-gradient px-4 py-20 text-white sm:px-6 sm:py-28 lg:px-8">
        <div aria-hidden className="bg-grid-light absolute inset-0 -z-10 opacity-50" />
        <div aria-hidden className="absolute -end-40 top-0 -z-10 size-[30rem] rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_1.3fr] lg:items-center">
          <div>
            <SectionHeading kicker={L.security.kicker} title={L.security.title} body={L.security.body} onDark />
            <div className="mt-8 flex size-20 items-center justify-center rounded-3xl border border-white/15 bg-white/8">
              <LockKeyhole className="size-9 text-emerald-300" aria-hidden />
            </div>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {security.map((s) => (
              <li key={s.title} className="reveal rounded-3xl border border-white/10 bg-white/[0.05] p-6 backdrop-blur transition-colors hover:bg-white/[0.08]">
                <s.icon className="size-6 text-emerald-300" aria-hidden />
                <h3 className="mt-4 font-display text-base font-bold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-white/65">{s.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────── FAQ ───────────── */}
      <section id="faq" className="scroll-mt-24 px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="mx-auto max-w-3xl">
          <SectionHeading kicker={L.faq.kicker} title={L.faq.title} center />
          <div className="mt-12 space-y-3">
            {faqs.map((item, i) => (
              <details
                key={item.q}
                open={i === 0}
                className="group rounded-2xl border border-border/70 bg-card shadow-card transition-colors open:border-primary/30"
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 text-start font-semibold sm:gap-4 sm:px-5 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1">{item.q}</span>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted transition-transform duration-300 group-open:rotate-180 group-open:bg-primary group-open:text-primary-foreground">
                    <ChevronDown className="size-4" />
                  </span>
                </summary>
                <p className="px-5 pb-5 text-[0.9375rem] leading-relaxed text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ───────────── Final CTA ───────────── */}
      <section className="px-4 pb-20 sm:px-6 sm:pb-28 lg:px-8">
        <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-[1.5rem] bg-brand-gradient px-5 py-12 text-center text-white shadow-[0_40px_80px_-40px_rgb(5_150_105/0.8)] sm:rounded-[2rem] sm:px-12 sm:py-20">
          <div aria-hidden className="bg-grid-light absolute inset-0 -z-10 opacity-60" />
          <div aria-hidden className="absolute -top-24 start-1/2 -z-10 size-96 -translate-x-1/2 rounded-full bg-white/15 blur-3xl" />
          <h2 className="mx-auto max-w-2xl font-display text-3xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl">
            {L.cta.title}
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-white/85">{L.cta.body}</p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register" className={cn(buttonVariants({ variant: "navy", size: "xl" }), "w-full sm:w-auto dark:bg-[#0b1b33] dark:text-white dark:hover:bg-[#12305a]")}>
              {L.cta.primary}
              <ArrowRight className="flip-rtl" />
            </Link>
            <Link href="/login" className={cn(buttonVariants({ variant: "on-dark", size: "xl" }), "w-full sm:w-auto")}>
              {L.cta.secondary}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
