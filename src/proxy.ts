import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Proxy-based authentication for Next.js 16+
 * This replaces the deprecated middleware.ts convention.
 *
 * Edge-compatible auth using JWT cookies - doesn't use Prisma to work on Edge runtime.
 */

export const proxy = async (req: NextRequest) => {
  const { pathname } = req.nextUrl;

  // Define route patterns
  const isLoginPage = pathname === "/login";
  const isRegisterPage = pathname === "/register";
  const isAuthRoute = pathname.startsWith("/api/auth");
  const isPublicRoute =
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon");

  // Allow auth routes and static files to pass through
  if (isAuthRoute || pathname.startsWith("/_next")) {
    return NextResponse.next();
  }

  // Get the session token from cookie (Auth.js v5 JWT)
  const sessionToken =
    req.cookies.get("authjs.session-token")?.value ||
    req.cookies.get("__Secure-authjs.session-token")?.value;

  const isAuthenticated = !!sessionToken;

  // Redirect logged-in users away from login/register pages
  if ((isLoginPage || isRegisterPage) && isAuthenticated) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Redirect unauthenticated users to login (except public routes)
  if (!isLoginPage && !isRegisterPage && !isPublicRoute && !isAuthenticated) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
};

export const config = {
  matcher: [
    // Match all paths except static files and images
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
