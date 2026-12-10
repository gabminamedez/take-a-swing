import Link from "next/link";

export default function NotFound() {
  return (
    <section className="py-12 text-center">
      <p className="text-sm font-semibold text-muted">404</p>
      <h1 className="mt-2 text-3xl font-semibold">Page not found</h1>
      <p className="mt-4 text-muted">
        The page you are looking for does not exist.
      </p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-md bg-primary px-4 py-2 text-white hover:bg-primary-hover"
      >
        Go home
      </Link>
    </section>
  );
}
