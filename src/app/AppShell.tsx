import { Suspense } from "react";
import { Outlet, ScrollRestoration } from "react-router";
import { LoadingState } from "@/presentation/components/LoadingState";

export function AppShell() {
  return (
    <>
      <Suspense fallback={<LoadingState />}>
        <Outlet />
      </Suspense>
      <ScrollRestoration />
    </>
  );
}
