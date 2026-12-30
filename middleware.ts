import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, readSessionToken } from "@/services/server/session";

const PROTECTED_PATHS = [
  "/look",
  "/closet",
  "/profile",
  "/looks",
  "/create-look",
  "/about",
  "/complete-profile",
  "/checklist",
  "/mycloset",
  "/mylooks",
  "/newcloth",
  "/stylefeed",
  "/sharelookall",
  "/sharelookpersonal",
  "/sharelook",
  "/home",
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected = PROTECTED_PATHS.some((path) =>
    pathname.startsWith(path)
  );

  if (!isProtected) return NextResponse.next();

  const userId = await readSessionToken(
    req.cookies.get(SESSION_COOKIE)?.value
  );

  if (!userId) {
    const url = req.nextUrl.clone();
    url.pathname = "/welcome";

    if (pathname.startsWith("/look/")) {
      const lookId = pathname.split("/look/")[1];
      if (lookId) url.searchParams.set("redirectLookId", lookId);
    }

    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/look/:path*",
    "/closet/:path*",
    "/profile/:path*",
    "/looks/:path*",
    "/create-look/:path*",
    "/about/:path*",
    "/complete-profile/:path*",
    "/checklist/:path*",
    "/mycloset/:path*",
    "/mylooks/:path*",
    "/newcloth/:path*",
    "/stylefeed/:path*",
    "/sharelookall/:path*",
    "/sharelookpersonal/:path*",
    "/sharelook/:path*",
    "/home/:path*",
  ],
};
