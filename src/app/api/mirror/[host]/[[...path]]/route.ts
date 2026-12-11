import { NextResponse, type NextRequest } from "next/server";
import { isAllowedUpstreamHost } from "@/lib/mirror-url";

export const dynamic = "force-dynamic";

const STRIP_RESPONSE_HEADERS = new Set([
  "x-frame-options",
  "content-security-policy",
  "content-security-policy-report-only",
  "cross-origin-embedder-policy",
  "cross-origin-opener-policy",
  "cross-origin-resource-policy",
  "strict-transport-security",
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "set-cookie",
  "x-content-type-options",
]);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildEarlyShim(params: {
  upstreamHost: string;
  appOrigin: string;
  portPart: string;
  mode: string;
  engine: string;
  paneId: string;
}) {
  const { upstreamHost, appOrigin, portPart, mode, engine, paneId } = params;
  return `<script>
(function(){
  var UPSTREAM_HOST = ${JSON.stringify(upstreamHost)};
  var PORT_PART = ${JSON.stringify(portPart)};
  var APP_ORIGIN = ${JSON.stringify(appOrigin)};
  window.__DL_CONFIG__ = {
    mode: ${JSON.stringify(mode)},
    engine: ${JSON.stringify(engine)},
    paneId: ${JSON.stringify(paneId)},
    appOrigin: APP_ORIGIN,
    upstreamHost: UPSTREAM_HOST
  };

  // Strip internal __dl_* query params from address bar cleanly before SPA routers inspect location.search
  try {
    var cleanUrl = new URL(window.location.href);
    var dirty = false;
    ["__dl_mode","__dl_engine","__dl_pane"].forEach(function(k){
      if (cleanUrl.searchParams.has(k)) { cleanUrl.searchParams.delete(k); dirty = true; }
    });
    if (dirty) {
      window.history.replaceState(window.history.state, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    }
  } catch(_) {}

  // Prevent proxied site from hijacking localhost ServiceWorker
  try {
    if (navigator.serviceWorker) {
      navigator.serviceWorker.register = function(){ return Promise.resolve({ scope: "/", unregister: function(){ return Promise.resolve(true); } }); };
    }
  } catch(_) {}

  function rewriteSameHostUrl(raw) {
    if (typeof raw !== "string") return raw;
    if (raw.indexOf(APP_ORIGIN) === 0) return raw;
    try {
      var u = new URL(raw, window.location.href);
      if (u.hostname === UPSTREAM_HOST) {
        return window.location.protocol + "//" + UPSTREAM_HOST + ".localhost" + PORT_PART + u.pathname + u.search + u.hash;
      }
    } catch(_) {}
    return raw;
  }

  // Rewrite absolute same-host fetch() calls to stay same-origin (zero CORS!)
  var origFetch = window.fetch;
  if (origFetch) {
    window.fetch = function(input, init) {
      if (typeof input === "string") {
        input = rewriteSameHostUrl(input);
      } else if (input && typeof input.url === "string") {
        var next = rewriteSameHostUrl(input.url);
        if (next !== input.url) {
          input = new Request(next, input);
        }
      }
      return origFetch.call(this, input, init);
    };
  }

  // Rewrite XMLHttpRequest same-host URLs
  var origXhrOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url) {
    var args = Array.prototype.slice.call(arguments);
    if (typeof url === "string") args[1] = rewriteSameHostUrl(url);
    return origXhrOpen.apply(this, args);
  };

  // Notify parent workbench whenever SPA navigates client-side
  function notifyRoute() {
    try {
      window.parent.postMessage({
        type: "dl:route",
        paneId: window.__DL_CONFIG__.paneId,
        url: "https://" + UPSTREAM_HOST + window.location.pathname + window.location.search + window.location.hash,
        title: document.title || UPSTREAM_HOST
      }, "*");
    } catch(_) {}
  }

  var origPush = history.pushState;
  history.pushState = function() {
    var r = origPush.apply(this, arguments);
    setTimeout(notifyRoute, 50);
    return r;
  };
  var origReplace = history.replaceState;
  history.replaceState = function() {
    var r = origReplace.apply(this, arguments);
    setTimeout(notifyRoute, 50);
    return r;
  };
  window.addEventListener("popstate", function(){ setTimeout(notifyRoute, 50); });
  window.addEventListener("load", function(){ setTimeout(notifyRoute, 120); });
})();
</script>`;
}

async function handleMirror(
  req: NextRequest,
  context: { params: Promise<{ host: string; path?: string[] }> }
) {
  const { host, path = [] } = await context.params;
  if (!isAllowedUpstreamHost(host)) {
    return new NextResponse("Forbidden host", { status: 403 });
  }

  const hostHeader = req.headers.get("host") || "localhost:3000";
  const portMatch = hostHeader.match(/:(\d+)$/);
  const portPart = portMatch ? `:${portMatch[1]}` : "";
  const appOrigin = `http://localhost${portPart}`;

  // Extract internal DesignLens control params & strip them before calling upstream
  const upstreamSearch = new URLSearchParams(req.nextUrl.search);
  const dlMode = upstreamSearch.get("__dl_mode") || "zh";
  const dlEngine = upstreamSearch.get("__dl_engine") || "auto";
  const dlPane = upstreamSearch.get("__dl_pane") || "main";
  upstreamSearch.delete("__dl_mode");
  upstreamSearch.delete("__dl_engine");
  upstreamSearch.delete("__dl_pane");

  const pathStr = path.length > 0 ? `/${path.join("/")}` : "/";
  const qs = upstreamSearch.toString();
  const upstreamUrl = `https://${host}${pathStr}${qs ? `?${qs}` : ""}`;

  const fwdHeaders = new Headers();
  fwdHeaders.set(
    "User-Agent",
    req.headers.get("user-agent") ||
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
  );
  fwdHeaders.set("Accept", req.headers.get("accept") || "*/*");
  fwdHeaders.set("Accept-Language", "en-US,en;q=0.9,zh-CN;q=0.8");
  fwdHeaders.set("Referer", `https://${host}/`);
  if (req.method !== "GET" && req.method !== "HEAD") {
    const ct = req.headers.get("content-type");
    if (ct) fwdHeaders.set("Content-Type", ct);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 18000);

    const upstreamRes = await fetch(upstreamUrl, {
      method: req.method,
      headers: fwdHeaders,
      body:
        req.method === "GET" || req.method === "HEAD"
          ? undefined
          : await req.arrayBuffer(),
      redirect: "manual",
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));

    // Handle HTTP redirects by keeping user inside the mirror
    if (
      upstreamRes.status >= 300 &&
      upstreamRes.status < 400 &&
      upstreamRes.headers.get("location")
    ) {
      const rawLoc = upstreamRes.headers.get("location")!;
      try {
        const resolved = new URL(rawLoc, upstreamUrl);
        const targetLoc = new URL(
          `http://${resolved.hostname}.localhost${portPart}${resolved.pathname}${resolved.search}${resolved.hash}`
        );
        if (dlMode) targetLoc.searchParams.set("__dl_mode", dlMode);
        if (dlEngine) targetLoc.searchParams.set("__dl_engine", dlEngine);
        if (dlPane) targetLoc.searchParams.set("__dl_pane", dlPane);
        return NextResponse.redirect(targetLoc.href, upstreamRes.status);
      } catch {
        // fall through
      }
    }

    const outHeaders = new Headers();
    upstreamRes.headers.forEach((v, k) => {
      if (!STRIP_RESPONSE_HEADERS.has(k.toLowerCase())) {
        outHeaders.set(k, v);
      }
    });

    const contentType = upstreamRes.headers.get("content-type") || "";
    const mirrorOrigin = `http://${host}.localhost${portPart}`;

    // Rewrite HTML pages & inject early shim + fast streaming translator
    if (contentType.includes("text/html")) {
      let html = await upstreamRes.text();

      // Remove CSP meta tags, integrity hashes, nonces
      html = html.replace(
        /<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi,
        ""
      );
      html = html.replace(/\sintegrity=["'][^"']*["']/gi, "");
      html = html.replace(/\snonce=["'][^"']*["']/gi, "");

      // Rewrite absolute same-host URLs (https://host/... -> http://host.localhost:3000/...)
      const hostRe = new RegExp(`https?://${escapeRegex(host)}(?=[/"'\\s),])`, "gi");
      html = html.replace(hostRe, mirrorOrigin);

      const earlyShim = buildEarlyShim({
        upstreamHost: host,
        appOrigin,
        portPart,
        mode: dlMode,
        engine: dlEngine,
        paneId: dlPane,
      });
      const translatorTag = `<script src="${appOrigin}/dl-translator.js" defer></script>`;

      if (/<head[^>]*>/i.test(html)) {
        html = html.replace(/<head[^>]*>/i, (m) => `${m}\n${earlyShim}`);
      } else {
        html = `${earlyShim}\n${html}`;
      }

      if (/<\/body>/i.test(html)) {
        html = html.replace(/<\/body>/i, `${translatorTag}\n</body>`);
      } else {
        html += `\n${translatorTag}`;
      }

      outHeaders.set("Content-Type", "text/html; charset=utf-8");
      outHeaders.set("Cache-Control", "no-store");
      return new NextResponse(html, {
        status: upstreamRes.status,
        headers: outHeaders,
      });
    }

    // Rewrite same-host absolute URLs inside CSS stylesheets
    if (contentType.includes("text/css")) {
      let css = await upstreamRes.text();
      const hostRe = new RegExp(`https?://${escapeRegex(host)}`, "gi");
      css = css.replace(hostRe, mirrorOrigin);
      outHeaders.set("Cache-Control", "public, max-age=3600");
      return new NextResponse(css, {
        status: upstreamRes.status,
        headers: outHeaders,
      });
    }

    // Stream binary / JS / JSON / fonts / images straight through untouched
    const buf = await upstreamRes.arrayBuffer();
    if (!outHeaders.has("Cache-Control")) {
      outHeaders.set("Cache-Control", "public, max-age=3600");
    }
    return new NextResponse(buf, {
      status: upstreamRes.status,
      headers: outHeaders,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "上游官网连接超时或失败";
    const errHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
      body{font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;background:#111318;color:#e5e7eb;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;}
      .card{max-width:480px;background:#191c23;border:1px solid #2b303c;border-radius:14px;padding:24px;line-height:1.7;}
      h2{margin:0 0 8px;font-size:16px;} p{margin:6px 0;font-size:13px;color:#9ca3af;}
      code{color:#f87171;background:#111318;padding:2px 6px;border-radius:4px;font-size:12px;}
      a{color:#60a5fa;}
    </style></head><body><div class="card">
      <h2>无法加载目标官网</h2>
      <p>请求 <code>${upstreamUrl.replace(/</g, "&lt;")}</code> 时出错：<code>${msg.replace(/</g, "&lt;")}</code></p>
      <p>请检查网络或代理环境，或点击 <a href="${upstreamUrl.replace(/"/g, "&quot;")}" target="_blank" rel="noreferrer">在新标签页直接打开原官网</a>。</p>
    </div></body></html>`;
    return new NextResponse(errHtml, {
      status: 502,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ host: string; path?: string[] }> }
) {
  return handleMirror(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ host: string; path?: string[] }> }
) {
  return handleMirror(req, context);
}

export async function HEAD(
  req: NextRequest,
  context: { params: Promise<{ host: string; path?: string[] }> }
) {
  return handleMirror(req, context);
}
