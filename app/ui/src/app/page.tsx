import Link from "next/link";

export default function HomePage() {
  return (
    <section className="py-12 text-center">
      <h1 className="text-5xl font-bold tracking-tight">Hello!</h1>
      <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
        web-template is a starter for web applications. Use me if you're
        building something new and exciting!
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link
          href="/sign-up"
          className="rounded-md bg-primary px-4 py-2 text-white hover:bg-primary-hover"
        >
          Get started
        </Link>
        <Link
          href="/about"
          className="rounded-md border border-line-strong px-4 py-2 hover:bg-subtle"
        >
          Learn more
        </Link>
      </div>
    </section>
  );
}
