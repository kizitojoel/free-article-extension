// Shared logic for building unlock URLs. Imported by both the service worker
// (background.js) and the popup (popup.js) as an ES module.

// archive.today mirrors, in preferred order. They serve the same data; if one
// is blocked on your network or down, another usually resolves.
export const MIRRORS = [
  "archive.ph",
  "archive.today",
  "archive.is",
  "archive.md",
  "archive.li",
  "archive.fo",
  "archive.vn",
];

export const DEFAULT_MIRROR = MIRRORS[0];

// Hosts served by Medium's platform (so Freedium applies). medium.com plus a
// few well-known Medium-hosted publications.
const MEDIUM_HOSTS = [
  "medium.com",
  "towardsdatascience.com",
  "betterprogramming.pub",
  "levelup.gitconnected.com",
  "uxdesign.cc",
  "javascript.plainenglish.io",
];

// Only these are worth unlocking. Skip chrome://, extension pages, archives
// themselves, etc.
export function isUnlockableUrl(url) {
  if (!url) return false;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    // Don't recursively unlock an already-unlocked page.
    const host = u.hostname.replace(/^www\./, "");
    if (MIRRORS.includes(host)) return false;
    if (host === "web.archive.org" || host === "archive.org") return false;
    if (host === "12ft.io" || host === "freedium.cfd") return false;
    return true;
  } catch {
    return false;
  }
}

export function isMedium(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return MEDIUM_HOSTS.includes(host);
  } catch {
    return false;
  }
}

// --- URL builders -----------------------------------------------------------

// Newest EXISTING snapshot. Fast, but 404s (shows a "no results" page) when
// nobody has archived this URL yet.
export function archiveTodayUrl(url, mirror = DEFAULT_MIRROR) {
  return `https://${mirror}/newest/${url}`;
}

// On-demand: ask archive.today's server to fetch & archive the page NOW, then
// serve the fresh snapshot. Works when no existing copy exists. Slow, may show
// a CAPTCHA — hence a separate "last resort" button, never a silent fallback.
export function archiveNowUrl(url, mirror = DEFAULT_MIRROR) {
  return `https://${mirror}/?run=1&url=${encodeURIComponent(url)}`;
}

// Wayback: /web/2/ auto-redirects to the closest snapshot. Used as the fallback
// when the availability API (below) returns nothing.
export function waybackFallbackUrl(url) {
  return `https://web.archive.org/web/2/${url}`;
}

// CORS-friendly JSON API. Returns the exact snapshot URL if one exists, else null.
export async function waybackAvailable(url) {
  try {
    const api = `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`;
    const res = await fetch(api);
    if (!res.ok) return null;
    const data = await res.json();
    const snap = data?.archived_snapshots?.closest;
    return snap?.available ? snap.url : null;
  } catch {
    return null;
  }
}

export function freediumUrl(url) {
  return `https://freedium.cfd/${url}`;
}

export function twelveFtUrl(url) {
  return `https://12ft.io/proxy?q=${encodeURIComponent(url)}`;
}

// Ordered chain shown in the popup. `kind` drives how popup.js resolves the
// target: sync builders vs the async Wayback check vs the slow archive-now.
// `mediumOnly` entries are only shown for Medium hosts.
export const CHAIN = [
  { id: "archive-today", label: "archive.today", kind: "archive-today", hint: "Newest existing snapshot" },
  { id: "wayback", label: "Wayback Machine", kind: "wayback", hint: "Checks availability, jumps to a real snapshot" },
  { id: "freedium", label: "Freedium", kind: "freedium", hint: "Best for Medium articles", mediumOnly: true },
  { id: "twelveft", label: "12ft.io", kind: "twelveft", hint: "Tertiary proxy" },
];
