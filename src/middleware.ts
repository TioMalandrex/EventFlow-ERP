export { default } from "next-auth/middleware"

export const config = {
  matcher: [
    /*
     * Protect all routes except:
     * - /                (public landing page)
     * - /login, /register  (auth pages)
     * - /supplier/:token   (public supplier portal)
     * - /api/auth/*        (NextAuth endpoints)
     * - /api/auth/register (registration endpoint)
     * - /_next/*, /favicon.ico (static files)
     */
    "/((?!$|login|register|supplier|api/supplier|api/auth|_next|favicon.ico).*)",
  ],
}
