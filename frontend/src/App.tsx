import { lazy, Suspense, type ComponentType } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Providers } from "@/app/Providers";
import { AuthProvider } from "@/auth/AuthProvider";
import { RequireAdmin } from "@/auth/RequireAdmin";
import { PublicOnly, RequireAuth } from "@/auth/RequireAuth";
import { envError } from "@/lib/env";

/**
 * Each page is downloaded the first time it's shown, so signed-out visitors
 * never load the ticket screens and signed-in users never load sign-up.
 * React.lazy expects a default export; this picks a named one instead.
 */
function lazyNamed<M, K extends keyof M>(load: () => Promise<M>, name: K) {
  return lazy(async () => ({ default: (await load())[name] as ComponentType }));
}

const SignInPage = lazyNamed(() => import("@/features/auth/SignInPage"), "SignInPage");
const SignUpPage = lazyNamed(() => import("@/features/auth/SignUpPage"), "SignUpPage");
const VerifyPage = lazyNamed(() => import("@/features/auth/VerifyPage"), "VerifyPage");
const ForgotPasswordPage = lazyNamed(() => import("@/features/auth/ForgotPasswordPage"), "ForgotPasswordPage");
const NewPasswordPage = lazyNamed(() => import("@/features/auth/NewPasswordPage"), "NewPasswordPage");
const AppShell = lazyNamed(() => import("@/components/layout/AppShell"), "AppShell");
const MyTicketsPage = lazyNamed(() => import("@/features/tickets/MyTicketsPage"), "MyTicketsPage");
const AllTicketsPage = lazyNamed(() => import("@/features/admin/AllTicketsPage"), "AllTicketsPage");

// Only bundled in development; the import is removed from production builds.
const UiGallery = import.meta.env.DEV ? lazy(() => import("@/dev/UiGallery")) : null;
const DevShell = import.meta.env.DEV ? lazy(() => import("@/dev/DevShell")) : null;

export function App() {
  if (envError) return <ConfigurationNeeded message={envError} />;

  return (
    <Providers>
      {/* Opt in to v7 behaviour now; it silences the upgrade warnings. */}
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          {/* Shown only on the very first load of a page's code. Later navigations are
              transitions (v7_startTransition), so the current screen stays up meanwhile. */}
          <Suspense fallback={null}>
          <Routes>
            <Route element={<PublicOnly />}>
              <Route path="/login" element={<SignInPage />} />
              <Route path="/signup" element={<SignUpPage />} />
              <Route path="/verify" element={<VerifyPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/new-password" element={<NewPasswordPage />} />
            </Route>

            <Route element={<RequireAuth />}>
              <Route element={<AppShell />}>
                {/* "/*" keeps the list mounted under /tickets/:id; the detail panel opens over it. */}
                <Route path="/tickets/*" element={<MyTicketsPage />} />
                <Route element={<RequireAdmin />}>
                  <Route path="/admin/tickets/*" element={<AllTicketsPage />} />
                </Route>
              </Route>
            </Route>

            {UiGallery && (
              <Route
                path="/_ui"
                element={
                  <Suspense>
                    <UiGallery />
                  </Suspense>
                }
              />
            )}
            {DevShell && (
              <Route
                element={
                  <Suspense>
                    <DevShell />
                  </Suspense>
                }
              >
                <Route element={<AppShell />}>
                  <Route path="/_shell/*" element={<MyTicketsPage />} />
                  <Route path="/_shell/admin/*" element={<AllTicketsPage />} />
                </Route>
              </Route>
            )}
            <Route path="*" element={<Navigate to="/tickets" replace />} />
          </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </Providers>
  );
}

function ConfigurationNeeded({ message }: { message: string }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="max-w-md rounded-card border border-line bg-surface p-6">
        <h1 className="text-md font-semibold">Configuration needed</h1>
        <p className="mt-2 text-muted">{message}</p>
      </div>
    </main>
  );
}
