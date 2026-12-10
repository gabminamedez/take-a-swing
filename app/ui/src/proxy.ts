import { withAuth } from "next-auth/middleware";

// Signed-out users hitting a matched path are redirected to /sign-in (API routes get a redirect too,
// so API handlers also check the token themselves).
export default withAuth({
  pages: { signIn: "/sign-in" },
});

export const config = {
  matcher: ["/dashboard/:path*", "/api/me"],
};
