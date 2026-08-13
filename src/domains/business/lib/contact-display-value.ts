const INSTAGRAM_RESERVED = new Set([
  "p",
  "reel",
  "reels",
  "stories",
  "explore",
  "accounts",
]);

const TELEGRAM_RESERVED = new Set(["joinchat", "addstickers", "proxy", "socks", "s"]);

function handleFromPath(path: string, reserved: ReadonlySet<string>): string | null {
  const segments = path.replace(/\/+$/, "").split("/").filter(Boolean);
  const first = segments[0];
  if (!first || reserved.has(first.toLowerCase()) || first.startsWith("+")) {
    return null;
  }
  const decoded = decodeURIComponent(first).replace(/^@/, "");
  return decoded ? `@${decoded}` : null;
}

function socialHandleFromHref(href: string): string | null {
  try {
    const url = new URL(href);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "instagram.com" || host === "instagr.am") {
      return handleFromPath(url.pathname, INSTAGRAM_RESERVED);
    }

    if (host === "t.me" || host === "telegram.me" || host === "telegram.org") {
      const segments = url.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
      if (segments[0]?.toLowerCase() === "s" && segments[1]) {
        const decoded = decodeURIComponent(segments[1]).replace(/^@/, "");
        return decoded ? `@${decoded}` : null;
      }
      return handleFromPath(url.pathname, TELEGRAM_RESERVED);
    }
  } catch {
    return null;
  }

  return null;
}

export function getContactDisplayValue(href: string): string {
  if (href.startsWith("tel:")) {
    return decodeURIComponent(href.slice(4));
  }
  if (href.startsWith("mailto:")) {
    return decodeURIComponent(href.slice(7));
  }
  return socialHandleFromHref(href) ?? href;
}
