import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    
    // For unauthorized API requests, return a 401 JSON response instead of redirecting to /login
    if (!req.nextauth.token && pathname.startsWith("/api")) {
      return new NextResponse(
        JSON.stringify({ error: "Unauthorized — Authentication Required" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }
    
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  // Protect all routes except auth fundamentals, public assets, and specific internal files
  matcher: [
    "/((?!login|signup|api/auth|api/users/search-employees|public|_next/static|_next/image|projexxx|favicon.ico).*)",
  ],
};
