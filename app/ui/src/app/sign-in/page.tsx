"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";

import { AuthCard, FormError, SubmitButton } from "@/components/auth-card";
import { FormField } from "@/components/form-field";
import { safeRedirectPath } from "@/helpers/safe-redirect";
import { useAppDispatch } from "@/redux-store";
import { clearUser } from "@/redux-store/user";

export default function SignInPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const callbackUrl = safeRedirectPath(searchParams.get("callbackUrl"));
  const [error, setError] = useState<string | null>(
    searchParams.get("error") ? "Invalid email or password." : null,
  );
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirect: false,
    });

    if (!result?.ok) {
      setError("Invalid email or password.");
      setPending(false);
      return;
    }
    // Drop any cached user so the next page loads the newly signed-in account.
    dispatch(clearUser());
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <AuthCard
      title="Sign in"
      footer={
        <>
          No account yet?{" "}
          <Link
            href="/sign-up"
            className="font-medium text-secondary underline"
          >
            Sign up
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <FormError message={error} />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <SubmitButton pending={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
