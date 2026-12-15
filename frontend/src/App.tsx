import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Providers } from "@/app/Providers";
import { AuthProvider } from "@/auth/AuthProvider";
import { AppShell } from "@/components/layout/AppShell";
import { AllTicketsPage } from "@/features/admin/AllTicketsPage";
import { MyTicketsPage } from "@/features/tickets/MyTicketsPage";
import { RequireAdmin } from "@/auth/RequireAdmin";
import { PublicOnly, RequireAuth } from "@/auth/RequireAuth";
import { ForgotPasswordPage } from "@/features/auth/ForgotPasswordPage";
import { NewPasswordPage } from "@/features/auth/NewPasswordPage";
import { SignInPage } from "@/features/auth/SignInPage";
import { SignUpPage } from "@/features/auth/SignUpPage";
import { VerifyPage } from "@/features/auth/VerifyPage";
import { envError } from "@/lib/env";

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
