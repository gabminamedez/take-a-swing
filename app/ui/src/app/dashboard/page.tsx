import type { Metadata } from "next";

import { DashboardContent } from "@/components/dashboard-content";
import { requireServerSession } from "@/helpers/server-auth";

export const metadata: Metadata = { title: "Dashboard · web-template" };

export default async function DashboardPage() {
  await requireServerSession();

  return (
    <section>
      <DashboardContent />
    </section>
  );
}
