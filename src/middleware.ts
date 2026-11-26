import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // Üye ve rol yönetimine erişim denetimi: Yalnızca Öğretmen ve Admin erişebilir!
    if (pathname.startsWith("/users") && token?.role !== "TEACHER" && token?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    // Ders oluşturma denetimi: Öğrenciler ders oluşturamaz
    if (pathname.startsWith("/courses/new") && token?.role === "STUDENT") {
      return NextResponse.redirect(new URL("/courses", req.url));
    }

    return NextResponse.next();
  },
  {
    secret: process.env.NEXTAUTH_SECRET || "robokod-atolyesi-super-secret-key-123456789",
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: [
    "/((?!api/auth|login|register|_next/static|_next/image|favicon.ico).*)",
  ],
};
