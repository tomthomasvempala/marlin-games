import { isRouteErrorResponse, useRouteError } from "react-router";
import { ButtonLink } from "../components/Button";
import { PageLayout } from "../components/PageLayout";
import { NotFoundPage } from "./NotFoundPage";

export function RouteErrorPage() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;

  if (import.meta.env.DEV) console.error(error);

  return (
    <PageLayout title="Something went wrong" backTo="/">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-5xl" aria-hidden>
          🌊
        </p>
        <p className="text-lg font-semibold">Something went wrong.</p>
        <p className="text-sm text-slate-400">Try reloading the page.</p>
        <ButtonLink to="/">Back to games</ButtonLink>
      </div>
    </PageLayout>
  );
}
