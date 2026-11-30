export type Lang = "en" | "ur";

export const LANG_COOKIE = "hk-lang";
export const LANG_STORAGE_KEY = "hk:lang";

export function isLang(value: unknown): value is Lang {
  return value === "en" || value === "ur";
}

export function dirOf(lang: Lang): "ltr" | "rtl" {
  return lang === "ur" ? "rtl" : "ltr";
}
