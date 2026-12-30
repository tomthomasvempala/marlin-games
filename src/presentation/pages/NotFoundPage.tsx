import { ButtonLink } from "../components/Button";
import { Divider } from "../components/Ornaments";
import { PageLayout } from "../components/PageLayout";

export function NotFoundPage({ message = "This path leads off the edge of the map." }: { message?: string }) {
  return (
    <PageLayout title="Lost" backTo="/">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="font-decorative text-3xl font-bold">Here be dragons</p>
        <Divider className="w-48" />
        <p className="text-lg text-ink-700 italic">{message}</p>
        <ButtonLink to="/" className="mt-2">
          Return to the games
        </ButtonLink>
      </div>
    </PageLayout>
  );
}
