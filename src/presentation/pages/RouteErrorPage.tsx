import { isRouteErrorResponse, useRouteError } from "react-router";
import { ButtonLink } from "../components/Button";
import { Divider } from "../components/Ornaments";
import { PageLayout } from "../components/PageLayout";
import { NotFoundPage } from "./NotFoundPage";

export function RouteErrorPage() {
  const error = useRouteError();

  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;

  if (import.meta.env.DEV) console.error(error);

  return (
    <PageLayout title="Something went wrong" backTo="/">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="font-decorative text-3xl font-bold">Something has gone awry</p>
        <Divider className="w-48" />
        <p className="text-lg text-ink-700 italic">Try reloading the page.</p>
        <ButtonLink to="/" className="mt-2">
          Return to the games
        </ButtonLink>
      </div>
    </PageLayout>
  );
}
