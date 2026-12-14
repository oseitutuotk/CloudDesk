import { cn } from "@/lib/cn";
import { Skeleton } from "./Skeleton";

/** "ama.mensah@x.com" -> "AM", "daberko@x.com" -> "DA" */
export function initialsFromEmail(email: string | null | undefined): string {
  const local = email?.split("@")[0] ?? "";
  const parts = local.split(/[._\-+]+/).filter(Boolean);
  const letters =
    parts.length >= 2 ? `${parts[0]![0]}${parts[1]![0]}` : local.replace(/[^a-z]/gi, "").slice(0, 2);
  return letters.toUpperCase() || "?";
}

const sizes = { sm: "size-6 text-[10px]", md: "size-8 text-xs" } as const;

export function Avatar({
  email,
  size = "md",
  className,
}: {
  email: string | null | undefined;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid shrink-0 select-none place-items-center rounded-full bg-gray-200 font-semibold text-gray-700",
        sizes[size],
        className,
      )}
    >
      {initialsFromEmail(email)}
    </span>
  );
}

export function AvatarSkeleton({ size = "md" }: { size?: keyof typeof sizes }) {
  return <Skeleton className={cn("rounded-full", sizes[size])} />;
}
