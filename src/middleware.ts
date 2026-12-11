import { NextResponse, type NextRequest } from "next/server";
import { isAllowedUpstreamHost } from "@/lib/mirror-url";

export function middleware(req: NextRequest) {
  const hostHeader = req.headers.get("host") || "";
  const hostname = hostHeader.split(":")[0].toLowerCase();

  // Only intercept wildcard `<upstream-host>.localhost` mirror requests
  if (!hostname.endsWith(".localhost") || hostname === "localhost") {
    return NextResponse.next();
  }

  const upstreamHost = hostname.slice(0, -".localhost".length);
  if (!isAllowedUpstreamHost(upstreamHost)) {
    return new NextResponse("Invalid mirror host", { status: 400 });
  }

  // Allow direct access to our own translator script on localhost if ever requested here
  if (req.nextUrl.pathname === "/dl-translator.js") {
    return NextResponse.next();
  }

  const rewriteUrl = req.nextUrl.clone();
  const originalPath = req.nextUrl.pathname === "/" ? "" : req.nextUrl.pathname;
  rewriteUrl.pathname = `/api/mirror/${upstreamHost}${originalPath}`;

  const res = NextResponse.rewrite(rewriteUrl);
  res.headers.set("x-dl-upstream-host", upstreamHost);
  return res;
}

export const config = {
  matcher: ["/((?!api/mirror|api/translate-stream|api/translate).*)"],
};
