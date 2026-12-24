import { Suspense, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Sheet } from "@/components/ui/Dialog";
import { CreateTicketProvider } from "@/features/tickets/CreateTicketProvider";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { Sidebar } from "./Sidebar";
import { SignOutConfirmProvider } from "./SignOutConfirm";
import { TopBar } from "./TopBar";

/**
 * Signed-in layout. The sidebar is sticky on desktop and an off-canvas drawer
 * below the md breakpoint (768px). The page itself scrolls (not an inner div),
 * so the list keeps its scroll position while the detail panel is open.
 */
export function AppShell() {
  const [collapsed, setCollapsed] = useLocalStorageState("clouddesk.sidebar.collapsed", false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Navigating (or pressing Back) clears a crashed page.
  const { pathname } = useLocation();

  return (
    <CreateTicketProvider>
      <SignOutConfirmProvider>
        <div className="flex min-h-dvh">
          <div className="sticky top-0 hidden h-dvh shrink-0 md:block">
            <Sidebar collapsed={collapsed} />
          </div>

          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen} side="left" title="Menu" className="w-sidebar md:hidden">
            <Sidebar collapsed={false} onNavigate={() => setDrawerOpen(false)} className="shadow-none" />
          </Sheet>

          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar
              onOpenMenu={() => setDrawerOpen(true)}
              sidebarCollapsed={collapsed}
              onToggleSidebar={() => setCollapsed((c) => !c)}
            />
            <main className="flex-1">
              <ErrorBoundary resetKey={pathname}>
                {/* The sidebar and top bar stay on screen while a page's code downloads. */}
                <Suspense fallback={null}>
                  <Outlet />
                </Suspense>
              </ErrorBoundary>
            </main>
          </div>
        </div>
      </SignOutConfirmProvider>
    </CreateTicketProvider>
  );
}
