"use client";

import { useEffect } from "react";

import { fetchUser } from "@/redux-store/user";
import { useAppDispatch, useAppSelector } from "@/redux-store";

export function DashboardContent() {
  const dispatch = useAppDispatch();
  const { user, isLoading, error } = useAppSelector((state) => state.user);

  useEffect(() => {
    dispatch(fetchUser());
  }, [dispatch]);

  if (!user) {
    return (
      <p className="text-muted">
        {error ?? (isLoading ? "Loading…" : null)}
      </p>
    );
  }

  return (
    <>
      <h1 className="text-3xl font-semibold">
        Welcome, {user.name ?? user.email}
      </h1>
      <p className="mt-2 text-muted">
        This page is only visible when you are signed in.
      </p>
      <dl className="mt-8 max-w-md divide-y divide-line rounded-md border border-line text-sm">
        <div className="flex justify-between px-4 py-3">
          <dt className="font-medium">Email</dt>
          <dd className="text-muted">{user.email}</dd>
        </div>
        <div className="flex justify-between px-4 py-3">
          <dt className="font-medium">User ID</dt>
          <dd className="font-mono text-muted">{user.id}</dd>
        </div>
      </dl>
    </>
  );
}
