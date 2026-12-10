import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

import { ApiError, apiFetch } from "@/clients/api";
import type { User } from "@/types/user";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/sign-in",
  },
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) return null;

        try {
          const user = await apiFetch<User>("/api/auth/verify", {
            method: "POST",
            json: { email: credentials.email, password: credentials.password },
          });
          return { id: user.id, email: user.email, name: user.name };
        } catch (error) {
          // 401 = wrong email or password; anything else is logged so it isn't mistaken for bad credentials
          if (!(error instanceof ApiError && error.status === 401)) {
            console.error("Sign-in failed while calling the API", error);
          }
          return null;
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.id) session.user.id = token.id;
      return session;
    },
  },
};
