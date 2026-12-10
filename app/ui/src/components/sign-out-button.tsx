"use client";

import { signOut } from "next-auth/react";

import { useAppDispatch } from "@/redux-store";
import { clearUser } from "@/redux-store/user";

export function SignOutButton() {
  const dispatch = useAppDispatch();

  return (
    <button
      type="button"
      onClick={() => {
        dispatch(clearUser());
        signOut({ callbackUrl: "/" });
      }}
      className="hover:text-primary cursor-pointer"
    >
      Sign out
    </button>
  );
}
