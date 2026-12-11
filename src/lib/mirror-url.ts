/**
 * Convert a real official URL like:
 *   https://developer.apple.com/design/human-interface-guidelines/buttons
 * into a local wildcard-subdomain mirror URL:
 *   http://developer.apple.com.localhost:3000/design/human-interface-guidelines/buttons
 *
 * Because macOS/Chrome/Safari/Firefox natively resolve `*.localhost` to loopback,
 * every design system keeps its EXACT real pathname (`/components/buttons/overview`)
 * so Angular, Vue Router, Next.js, and Remix SPAs render 100% intact with all images!
 */
export function toMirrorUrl(
  targetUrl: string,
  appOrigin: string,
  opts?: { mode?: string; engine?: string; paneId?: string }
): string {
  try {
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return targetUrl;
    }
    const app = new URL(appOrigin);
    const portPart = app.port ? `:${app.port}` : "";
    const mirrorHost = `${parsed.hostname}.localhost${portPart}`;
    const out = new URL(
      `${app.protocol}//${mirrorHost}${parsed.pathname}${parsed.search}${parsed.hash}`
    );
    if (opts?.mode) out.searchParams.set("__dl_mode", opts.mode);
    if (opts?.engine) out.searchParams.set("__dl_engine", opts.engine);
    if (opts?.paneId) out.searchParams.set("__dl_pane", opts.paneId);
    return out.href;
  } catch {
    return targetUrl;
  }
}

export function isAllowedUpstreamHost(host: string): boolean {
  const h = host.toLowerCase().trim();
  if (!h || !h.includes(".")) return false;
  if (
    h === "localhost" ||
    h.endsWith(".localhost") ||
    h.startsWith("127.") ||
    h.startsWith("10.") ||
    h.startsWith("192.168.") ||
    h === "0.0.0.0" ||
    h === "::1"
  ) {
    return false;
  }
  return /^[a-z0-9.-]+$/i.test(h);
}
