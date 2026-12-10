import Link from "next/link";
import { getServerSession } from "next-auth";

import { SignOutButton } from "@/components/sign-out-button";
import { authOptions } from "@/config/auth";

export async function Header() {
  const session = await getServerSession(authOptions);

  return (
    <header className="border-b border-line">
      <nav className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
        <Link href="/" className="font-semibold">
          web-template
        </Link>
        <div className="flex items-center gap-5 text-sm">
          <Link href="/about" className="hover:text-primary">
            About
          </Link>
          {session ? (
            <>
              <Link href="/dashboard" className="hover:text-primary">
                Dashboard
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/sign-in" className="hover:text-primary">
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="rounded-md bg-primary px-3 py-1.5 text-white hover:bg-primary-hover"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
