import { LogOut } from "lucide-react";
import { Avatar, AvatarSkeleton } from "@/components/ui/Avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/Dropdown";
import { useRef } from "react";
import { useMe } from "@/hooks/useMe";
import { useSignOutConfirm } from "./SignOutConfirm";

/** The avatar button and its menu: the only place to sign out. */
export function AccountMenu() {
  const { requestSignOut } = useSignOutConfirm();
  // Opening a dialog while the menu is still closing leaves the page unclickable
  // (both fight over focus and pointer events), so wait until the menu has closed.
  const signOutAfterClose = useRef(false);
  const { data: me, isPending } = useMe();

  if (isPending) return <AvatarSkeleton />;

  const email = me?.email ?? null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="rounded-full transition-shadow hover:ring-3 hover:ring-line data-[state=open]:ring-3 data-[state=open]:ring-line"
        >
          <Avatar email={email} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-64"
        onCloseAutoFocus={(e) => {
          if (!signOutAfterClose.current) return;
          signOutAfterClose.current = false;
          e.preventDefault(); // the dialog takes focus instead of the avatar button
          requestSignOut();
        }}
      >
        <DropdownMenuLabel className="flex flex-col gap-1 px-2 py-2">
          <span className="text-xs text-muted">Signed in as</span>
          <span className="truncate text-base font-medium text-ink" title={email ?? undefined}>
            {email ?? "Unknown email"}
          </span>
          {me?.isAdmin && (
            <span className="mt-0.5 w-fit rounded-full bg-hover px-2 py-0.5 text-xs font-medium text-ink">Admin</span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="danger" icon={<LogOut size={14} />} onSelect={() => (signOutAfterClose.current = true)}>
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
