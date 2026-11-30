import { cookies } from "next/headers";
import type { Metadata } from "next";
import { en, type Dictionary } from "./dictionaries/en";
import { ur } from "./dictionaries/ur";
import { LANG_COOKIE, isLang, type Lang } from "./config";

export async function getServerLang(): Promise<Lang> {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return isLang(value) ? value : "en";
}

export async function getServerDictionary(): Promise<Dictionary> {
  return (await getServerLang()) === "ur" ? ur : en;
}

/** Localised <title> for an app page, e.g. pageMetadata("dashboard"). */
export async function pageMetadata(key: keyof Dictionary["pages"]): Promise<Metadata> {
  const t = await getServerDictionary();
  return { title: t.pages[key].title, description: t.pages[key].subtitle };
}
