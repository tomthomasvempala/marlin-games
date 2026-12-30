import { ButtonLink } from "../components/Button";
import { PageLayout } from "../components/PageLayout";

export function NotFoundPage({ message = "That page doesn't exist." }: { message?: string }) {
  return (
    <PageLayout title="Not found" backTo="/">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-5xl" aria-hidden>
          🐟
        </p>
        <p className="text-lg font-semibold">{message}</p>
        <ButtonLink to="/">Back to games</ButtonLink>
      </div>
    </PageLayout>
  );
}
