"use client";

import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, BellRing, ShoppingBag, Fuel, Home, Briefcase } from "lucide-react";
import { useLanguage } from "@/lib/i18n/language-context";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { cn } from "@/lib/utils";

/**
 * Product-relevant motion scene for the auth screens — a living miniature
 * of the real dashboard (replaces the generic stock video). Pure CSS/SVG,
 * a few KB instead of a multi-MB video, theme- and RTL-aware.
 */

const BALANCES = [248500, 261300, 254880, 273420];
const CHART = "M0 118 C 40 112, 60 96, 95 98 S 150 70, 185 74 S 245 40, 280 46 S 340 22, 380 18";

export function ProductScene({ compact = false }: { compact?: boolean }) {
  const { t, money } = useLanguage();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % BALANCES.length), 3200);
    return () => window.clearInterval(id);
  }, []);

  if (compact) {
    return (
      <div className="relative isolate overflow-hidden rounded-2xl bg-navy-gradient p-4 text-white shadow-[0_16px_40px_-20px_rgb(11_27_51/0.8)]">
        <div aria-hidden className="bg-grid-light absolute inset-0 -z-10 opacity-40" />
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-white/65">{t.stats.totalBalance}</p>
            <p className="mt-1 font-display text-2xl font-extrabold tracking-tight">
              <AnimatedNumber value={BALANCES[step]} format={(n) => money(n, "PKR")} className="num tabular-nums" />
            </p>
          </div>
          <svg viewBox="0 0 380 130" className="h-12 w-32 rtl:-scale-x-100" aria-hidden>
            <path
              key={step}
              d={CHART}
              fill="none"
              stroke="#34d399"
              strokeWidth="6"
              strokeLinecap="round"
              pathLength={1000}
              style={{ strokeDasharray: 1000, ["--path-length" as string]: 1000 }}
              className="animate-[draw_2.4s_cubic-bezier(0.22,1,0.36,1)_both]"
            />
          </svg>
        </div>
      </div>
    );
  }

  const feed = [
    { icon: Briefcase, label: t.landing.mock.salary, amount: 120000, income: true, color: "#10b981" },
    { icon: Home, label: t.landing.mock.rent, amount: -45000, income: false, color: "#64748b" },
    { icon: ShoppingBag, label: t.landing.mock.groceries, amount: -8420, income: false, color: "#f97316" },
    { icon: Fuel, label: t.landing.mock.fuel, amount: -6200, income: false, color: "#3b82f6" },
  ];

  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[520px] select-none">
      {/* Main dashboard card */}
      <div className="relative overflow-hidden rounded-3xl border border-white/12 bg-white/[0.06] p-6 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] backdrop-blur-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-white/60">{t.stats.totalBalance}</p>
            <p className="mt-1.5 font-display text-4xl font-extrabold tracking-tight text-white">
              <AnimatedNumber value={BALANCES[step]} format={(n) => money(n, "PKR")} className="num tabular-nums" />
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs font-semibold text-emerald-200">
              <ArrowUpRight className="size-3.5" />
              <span className="num">+8.2%</span>
            </span>
          </div>
          {/* Donut */}
          <svg viewBox="0 0 42 42" className="size-20 -rotate-90 animate-[spin_24s_linear_infinite]">
            <circle cx="21" cy="21" r="15.9" fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="5" />
            <circle cx="21" cy="21" r="15.9" fill="none" stroke="#34d399" strokeWidth="5" strokeDasharray="38 62" strokeLinecap="round" />
            <circle cx="21" cy="21" r="15.9" fill="none" stroke="#f5b83d" strokeWidth="5" strokeDasharray="24 76" strokeDashoffset="-41" strokeLinecap="round" />
            <circle cx="21" cy="21" r="15.9" fill="none" stroke="#60a5fa" strokeWidth="5" strokeDasharray="18 82" strokeDashoffset="-68" strokeLinecap="round" />
          </svg>
        </div>

        {/* Live chart */}
        <div className="relative mt-5 h-32">
          <svg viewBox="0 0 380 130" preserveAspectRatio="none" className="absolute inset-0 h-full w-full rtl:-scale-x-100">
            <defs>
              <linearGradient id="scene-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
              </linearGradient>
            </defs>
            {[30, 65, 100].map((y) => (
              <line key={y} x1="0" x2="380" y1={y} y2={y} stroke="rgb(255 255 255 / 0.07)" strokeDasharray="4 6" />
            ))}
            <path d={`${CHART} L 380 130 L 0 130 Z`} fill="url(#scene-fill)" className="animate-[fade-in_1.2s_ease-out_both]" key={`f${step}`} />
            <path
              key={`l${step}`}
              d={CHART}
              fill="none"
              stroke="#34d399"
              strokeWidth="3.5"
              strokeLinecap="round"
              pathLength={1000}
              style={{ strokeDasharray: 1000, ["--path-length" as string]: 1000 }}
              className="animate-[draw_2.6s_cubic-bezier(0.22,1,0.36,1)_both]"
            />
            <circle cx="380" cy="18" r="6" fill="#34d399" className="animate-[pulse-ring_1.6s_ease-out_infinite]" />
          </svg>
        </div>

        {/* Income / expense bars */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/[0.06] p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/60">
              <ArrowDownLeft className="size-3.5 text-emerald-300" /> {t.stats.income}
            </p>
            <p className="num mt-1 font-display text-lg font-bold text-white">{money(120000, "PKR")}</p>
          </div>
          <div className="rounded-2xl bg-white/[0.06] p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white/60">
              <ArrowUpRight className="size-3.5 text-rose-300" /> {t.stats.expenses}
            </p>
            <p className="num mt-1 font-display text-lg font-bold text-white">{money(71320, "PKR")}</p>
          </div>
        </div>
      </div>

      {/* Transactions feed — rows arrive one by one, on a loop */}
      <div className="relative -mt-6 ms-8 me-[-12px] rounded-3xl border border-white/12 bg-[#0b1b33]/80 p-4 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)] backdrop-blur-xl sm:ms-16">
        <p className="mb-2 text-[11px] font-bold text-white/55">{t.dashboard.recent}</p>
        <ul className="space-y-1.5">
          {feed.map((row, i) => (
            <li
              key={row.label}
              className="flex items-center gap-3 rounded-xl px-1.5 py-1.5"
              style={{ animation: `slide-in-row 9.6s ${i * 0.6}s cubic-bezier(0.22,1,0.36,1) infinite both` }}
            >
              <span className="flex size-8 items-center justify-center rounded-lg text-white" style={{ background: row.color }}>
                <row.icon className="size-4" />
              </span>
              <span className="flex-1 text-sm font-semibold text-white/90">{row.label}</span>
              <span className={cn("num text-sm font-bold", row.income ? "text-emerald-300" : "text-white/80")}>
                {money(row.amount, "PKR", { sign: true })}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Floating notification */}
      <div className="absolute -top-5 -end-4 flex animate-float items-center gap-2.5 rounded-2xl border border-white/15 bg-white/95 px-3.5 py-2.5 text-[#0b1628] shadow-[0_20px_40px_-16px_rgb(0_0_0/0.5)] sm:-end-8">
        <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-500 text-white">
          <BellRing className="size-4" />
        </span>
        <span>
          <span className="block text-xs font-bold">{t.notifications.known["Income added"]}</span>
          <span className="num block text-[11px] font-semibold text-emerald-700">{money(120000, "PKR", { sign: true })}</span>
        </span>
      </div>
    </div>
  );
}
