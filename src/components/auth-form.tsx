"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);

    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const supabase = createClient();

    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }
      if (!data.session) {
        // Email confirmation is enabled in Supabase: the user must click the link first.
        setNotice("Check your email to confirm your account, then sign in.");
        setMode("signin");
        setLoading(false);
        return;
      }
    }

    router.replace("/play");
    router.refresh();
  }

  const isSignup = mode === "signup";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div role="tablist" aria-label="Sign in or sign up" className="grid grid-cols-2 gap-2">
        {(["signin", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError(null);
            }}
            className={`tas-arcade border-b-4 pb-2 text-sm ${
              mode === m ? "border-close text-chalk" : "border-transparent text-chalk-muted"
            }`}
          >
            {m === "signin" ? "Sign in" : "Sign up"}
          </button>
        ))}
      </div>

      <label className="flex flex-col gap-1">
        <span className="tas-arcade tas-muted text-xs">Email</span>
        <input name="email" type="email" required autoComplete="email" className="tas-input" />
      </label>

      <label className="flex flex-col gap-1">
        <span className="tas-arcade tas-muted text-xs">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={isSignup ? "new-password" : "current-password"}
          className="tas-input"
        />
        {isSignup && <span className="tas-muted text-sm">At least 8 characters.</span>}
      </label>

      {error && (
        <p role="alert" className="border-2 border-line-strong bg-miss p-3 text-on-red">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="border-2 border-line-strong bg-field-sunken p-3">
          {notice}
        </p>
      )}

      <Button type="submit" variant="primary" size="block" disabled={loading}>
        {loading ? "Stepping up…" : isSignup ? "Create account" : "Sign in"}
      </Button>
    </form>
  );
}
