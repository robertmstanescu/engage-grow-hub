/**
 * Visitor analytics — client-side helpers.
 *
 * Every page view sends a beacon to `track-visitor`. Until the visitor
 * presses "Accept all", nothing is stored on their device for counting and
 * no identifier is sent: the server counts one visit per 24 hours with a
 * code that changes daily. After "Accept all" a visitor cookie is set so
 * return visits can be recognised; refusing or withdrawing deletes it.
 */
import { readChoice } from "@/lib/consent";

export const VISITOR_COOKIE_NAME = "tmc_visitor_id";
const VISITOR_COOKIE_TTL_DAYS = 365;

/** Browser storage used before 30 Dec 2026; removed from returning visitors. */
const OLD_STORAGE_KEYS = ["mh_visitor_id", "tmc_attribution", "tmc_analytics_consent_v1"];

export type ConsentState = "accepted" | "necessary" | "none";

export const getConsentState = (): ConsentState => {
  const choice = readChoice("analytics");
  return choice === "granted" ? "accepted" : choice === "denied" ? "necessary" : "none";
};

export const readVisitorCookie = (): string | null => {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${VISITOR_COOKIE_NAME}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
};

const writeVisitorCookie = (value: string, expires: Date): void => {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${VISITOR_COOKIE_NAME}=${encodeURIComponent(value)}; Expires=${expires.toUTCString()}; Path=/; SameSite=Lax${secure}`;
};

/**
 * The visitor id to send: only for someone who accepted, renewed on every
 * visit. For anyone else the cookie is deleted and nothing is sent.
 */
export const visitorIdFor = (consent: ConsentState): string | null => {
  if (typeof document === "undefined") return null;
  if (consent !== "accepted") {
    if (readVisitorCookie()) writeVisitorCookie("", new Date(0));
    return null;
  }
  const id = readVisitorCookie() ?? crypto.randomUUID();
  writeVisitorCookie(id, new Date(Date.now() + VISITOR_COOKIE_TTL_DAYS * 86_400_000));
  return id;
};

export const forgetOldTracking = (): void => {
  try {
    for (const key of OLD_STORAGE_KEYS) window.localStorage.removeItem(key);
  } catch {
    /* storage blocked: nothing was kept */
  }
};

/** Search engine name for a referrer, or `null` when it is not one. */
export function detectSearchEngine(referrerUrl: string): string | null {
  if (!referrerUrl) return null;
  try {
    const host = new URL(referrerUrl).hostname.toLowerCase();
    if (host.includes("google.")) return "Google";
    if (host.includes("bing.")) return "Bing";
    if (host.includes("duckduckgo.")) return "DuckDuckGo";
    if (host.includes("yahoo.")) return "Yahoo";
    if (host.includes("brave.")) return "Brave";
    if (host.includes("ecosia.")) return "Ecosia";
    if (host.includes("yandex.")) return "Yandex";
    if (host.includes("baidu.")) return "Baidu";
    if (host.includes("perplexity.ai")) return "Perplexity";
    if (host.includes("chat.openai.com") || host.includes("chatgpt.com")) return "ChatGPT";
    return null;
  } catch {
    return null;
  }
}
