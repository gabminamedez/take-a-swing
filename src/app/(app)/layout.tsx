import { AppHeader } from "@/components/app-header";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-8 pb-24 sm:py-12">{children}</main>
    </>
  );
}
