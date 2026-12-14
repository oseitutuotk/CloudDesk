import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/auth/AuthProvider";
import { useMe } from "@/hooks/useMe";
import { apiErrorMessage } from "@/lib/errors";

/**
 * TEMPORARY: stands in for the app shell (step 4) so the auth flows can be
 * tested end to end. Its sign-out button goes away when the avatar menu arrives.
 */
export function TemporaryHome({ label }: { label: string }) {
  const { signOut } = useAuth();
  const me = useMe();

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-6 py-16">
      <h1 className="text-title font-semibold">{label}</h1>
      <div className="rounded-card border border-line bg-surface p-4 text-sm">
        {me.isPending ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-24" />
          </div>
        ) : me.isError ? (
          <p className="text-danger">{apiErrorMessage(me.error)}</p>
        ) : (
          <dl className="grid grid-cols-[96px_1fr] gap-y-1">
            <dt className="text-muted">Email</dt>
            <dd>{me.data.email ?? "Not available"}</dd>
            <dt className="text-muted">Admin</dt>
            <dd>{me.data.isAdmin ? "Yes" : "No"}</dd>
            <dt className="text-muted">Groups</dt>
            <dd>{me.data.groups.join(", ") || "None"}</dd>
          </dl>
        )}
      </div>
      <Button onClick={() => void signOut()} className="self-start">
        Sign out
      </Button>
    </main>
  );
}
