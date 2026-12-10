import { AuthForm } from "@/components/auth-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-4 py-12">
      <div>
        <p className="tas-arcade tas-muted text-xs">
          <span aria-hidden className="mr-2 inline-block size-3 bg-mlb-red" />
          Welcome to the park
        </p>
        <h1 className="tas-display mt-2 text-[64px] leading-[0.95] uppercase sm:text-[96px] sm:leading-[0.9]">
          Take a Swing
        </h1>
        <p className="mt-4 text-lg font-medium">Five swings to name the mystery MLB player.</p>
      </div>
      <div className="tas-card">
        {error && (
          <p role="alert" className="mb-4 border-2 border-line-strong bg-miss p-3 text-on-red">
            Couldn&apos;t confirm your email link. Give it another swing.
          </p>
        )}
        <AuthForm />
      </div>
    </main>
  );
}
