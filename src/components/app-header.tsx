import { createClient } from "@/lib/supabase/server";

import { NavLinks } from "./nav-links";
import { UserMenu } from "./user-menu";

export async function AppHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const name = user?.email?.split("@")[0] ?? "Player";

  return (
    <header className="border-b-2 border-line bg-field">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6">
          <a href="/play" className="flex items-center gap-2" aria-label="Take a Swing home">
            <span aria-hidden className="inline-block size-3 bg-mlb-red" />
            <span className="tas-display text-2xl leading-none uppercase sm:text-[32px]">
              Take a Swing
            </span>
          </a>
          <NavLinks className="hidden sm:flex" />
        </div>
        {user && <UserMenu name={name} email={user.email ?? ""} />}
      </div>
      <NavLinks
        className="fixed inset-x-0 bottom-0 z-10 h-14 justify-around border-t-2 border-line bg-field-raised sm:hidden"
        tabBar
      />
    </header>
  );
}
