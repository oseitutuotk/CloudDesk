import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Providers } from "@/app/Providers";
import { TemporaryHome } from "@/app/TemporaryHome";
import { AuthProvider } from "@/auth/AuthProvider";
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

export function App() {
  if (envError) return <ConfigurationNeeded message={envError} />;

  return (
    <Providers>
      <BrowserRouter>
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
              {/* Placeholder pages until the app shell (step 4) and screens (steps 5-8) land. */}
              <Route path="/tickets/*" element={<TemporaryHome label="My tickets" />} />
              <Route element={<RequireAdmin />}>
                <Route path="/admin/tickets/*" element={<TemporaryHome label="All tickets" />} />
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
