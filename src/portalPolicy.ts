/**
 * Troop 789 only. The shell may show the Scout Portal and the same-site
 * files it needs. Every other link is handed to Safari, including Troop 456,
 * the leaders site, and the public troop pages.
 */

export const PORTAL_URL = "https://example.org/scouts/";

const PORTAL_PREFIXES: Record<string, string> = {
  "example.org": "/scouts",
  "www.example.org": "/scouts",
  "legacy.example.org": "/troop789/scouts",
  "www.legacy.example.org": "/troop789/scouts",
};

export type NavDecision = "allow" | "external" | "block";

export function decideNavigation(rawUrl: string, isTopFrame: boolean): NavDecision {
  const url = rawUrl.trim();
  if (url.length === 0) {
    return "block";
  }
  if (url === "about:blank" || url.startsWith("about:") || url.startsWith("blob:") || url.startsWith("data:")) {
    return "allow";
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return "block";
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol === "https:" || protocol === "http:" || protocol === "wss:" || protocol === "ws:") {
    if (isPortalOrAsset(parsed)) {
      return "allow";
    }
    if (protocol === "wss:" || protocol === "ws:" || !isTopFrame) {
      return "block";
    }
    return "external";
  }

  if (protocol === "mailto:" || protocol === "tel:" || protocol === "sms:") {
    return isTopFrame ? "external" : "block";
  }

  return "block";
}

function isPortalOrAsset(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  const PORTAL_PREFIX = PORTAL_PREFIXES[host];
  if (!PORTAL_PREFIX) {
    return false;
  }
  if (url.port && url.port !== "443" && url.port !== "80") {
    return false;
  }

  let path: string;
  try {
    path = decodeURIComponent(url.pathname).toLowerCase();
  } catch {
    path = url.pathname.toLowerCase();
  }
  if (path.length > 1 && path.endsWith("/")) {
    path = path.replace(/\/+$/, "");
  }

  if (path === PORTAL_PREFIX || path.startsWith(`${PORTAL_PREFIX}/`)) {
    return true;
  }
  // Cloudflare challenges and bot scripts that sit in front of the portal.
  if (path === "/cdn-cgi" || path.startsWith("/cdn-cgi/")) {
    return true;
  }
  return false;
}
