import type { Metadata } from "next";

export const metadata: Metadata = { title: "About · web-template" };

const STACK = [
  ["Frontend", "Next.js, TypeScript, Tailwind CSS"],
  ["Backend", "FastAPI, SQLAlchemy, Alembic"],
  ["Database", "PostgreSQL"],
];

export default function AboutPage() {
  return (
    <section className="max-w-2xl">
      <h1 className="text-3xl font-semibold">About</h1>
      <p className="mt-4 text-muted">
        This is a template for new web applications. Replace this page with what
        your app is about.
      </p>
      <dl className="mt-8 divide-y divide-line border-y border-line">
        {STACK.map(([term, description]) => (
          <div key={term} className="grid grid-cols-3 gap-4 py-3 text-sm">
            <dt className="font-medium">{term}</dt>
            <dd className="col-span-2 text-muted">{description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
