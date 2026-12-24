import { Inbox, LayoutList, LogOut, type LucideIcon } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tooltip } from "@/components/ui/Tooltip";
import { useMe } from "@/hooks/useMe";
import { cn } from "@/lib/cn";
import { LogoMark } from "./LogoMark";
import { useSignOutConfirm } from "./SignOutConfirm";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const userNav: NavItem = { to: "/tickets", label: "My tickets", icon: Inbox };
const adminNav: NavItem = { to: "/admin/tickets", label: "All tickets", icon: LayoutList };

interface SidebarProps {
  /** Icon rail (72px) instead of the full sidebar (240px). The toggle lives in the top bar. */
  collapsed: boolean;
  /** Called after a link is chosen, so the mobile drawer can close. */
  onNavigate?: () => void;
  className?: string;
}

/*
 * Every icon sits on the same vertical line in both states: the centre of
 * the 72px rail (36px from the left edge), which is also the logo's centre.
 * Only the width changes when collapsing, and labels are clipped rather than
 * moved, so nothing jumps sideways.
 *
 *   logo:  24px padding + 24px mark                            -> centre at 36px
 *   links: 16px list padding + 11px link padding + 18px icon   -> centre at 36px
 *
 * Links are 40px pills, 2px apart. Collapsed, the pill is 40px wide too, so
 * the selected item becomes a circle around its icon.
 *
 * Sizes here are exact pixels, not spacing classes, so the alignment holds
 * whatever the spacing unit is.
 */
export function Sidebar({ collapsed, onNavigate, className }: SidebarProps) {
  const { data: me, isPending } = useMe();

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex h-full flex-col overflow-hidden bg-surface shadow-[inset_-1px_0_0_var(--color-line)] transition-[width] duration-150 ease-out",
        collapsed ? "w-rail" : "w-sidebar",
        className,
      )}
    >
      <div className="flex h-topbar shrink-0 items-center gap-[10px] px-[24px]">
        <LogoMark size={24} />
        <span
          className={cn(
            "whitespace-nowrap text-md font-semibold tracking-[-0.01em] transition-opacity duration-150",
            collapsed && "opacity-0",
          )}
          aria-hidden={collapsed}
        >
          CloudDesk
        </span>
      </div>

      <ul className="flex flex-1 flex-col gap-[2px] px-[16px] py-[16px]">
        <li>
          <SidebarLink item={userNav} collapsed={collapsed} onNavigate={onNavigate} />
        </li>
        {isPending ? (
          <li className="flex h-[40px] items-center px-[11px]">
            <Skeleton className={collapsed ? "size-4" : "h-3.5 w-24"} />
          </li>
        ) : (
          me?.isAdmin && (
            <li>
              <SidebarLink item={adminNav} collapsed={collapsed} onNavigate={onNavigate} />
            </li>
          )
        )}
      </ul>

      <div className="shrink-0 border-t border-line px-[16px] py-[16px]">
        <SignOutButton collapsed={collapsed} onNavigate={onNavigate} />
      </div>
    </nav>
  );
}

function SidebarLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const link = (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      aria-label={collapsed ? item.label : undefined}
      // A plain string, not NavLink's className function: the collapsed rail wraps
      // this link in a Tooltip, whose trigger merges classNames as strings and would
      // mangle a function. NavLink marks the current page with aria-current="page".
      className={cn(
        "flex h-[40px] items-center gap-[12px] whitespace-nowrap rounded-full px-[11px] text-base text-muted transition-colors",
        "hover:bg-hover hover:text-ink",
        "aria-[current=page]:bg-accent/10 aria-[current=page]:font-medium aria-[current=page]:text-accent",
      )}
    >
      <Icon aria-hidden size={18} className="shrink-0" />
      <span className={cn("transition-opacity duration-150", collapsed && "opacity-0")}>{item.label}</span>
    </NavLink>
  );

  return collapsed ? (
    <Tooltip content={item.label} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  );
}

/** Same shape and icon line as the nav links; red on hover. Asks for confirmation first. */
function SignOutButton({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { requestSignOut } = useSignOutConfirm();
  const button = (
    <button
      type="button"
      onClick={() => {
        onNavigate?.(); // closes the mobile drawer
        requestSignOut();
      }}
      aria-label={collapsed ? "Sign out" : undefined}
      className={cn(
        "flex h-[40px] w-full items-center gap-[12px] whitespace-nowrap rounded-full px-[11px] text-base text-muted transition-colors",
        "hover:bg-danger-soft hover:text-danger focus-visible:bg-danger-soft focus-visible:text-danger",
      )}
    >
      <LogOut aria-hidden size={18} className="shrink-0" />
      <span className={cn("transition-opacity duration-150", collapsed && "opacity-0")}>Sign out</span>
    </button>
  );

  return collapsed ? (
    <Tooltip content="Sign out" side="right">
      {button}
    </Tooltip>
  ) : (
    button
  );
}
