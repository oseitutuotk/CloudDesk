import { autoSignIn, confirmSignUp, resendSignUpCode, signIn } from "aws-amplify/auth";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/auth/AuthProvider";
import { pendingSignIn } from "@/auth/pendingAuth";
import type { ReturnState } from "@/auth/RequireAuth";
import { Button } from "@/components/ui/Button";
import { CodeInput } from "@/components/ui/CodeInput";
import { FormAlert } from "@/components/ui/FormAlert";
import { Field } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { useCooldown } from "@/hooks/useCooldown";
import { mapAuthError } from "@/lib/errors";
import { AuthLayout } from "./AuthLayout";

export function VerifyPage() {
  const [params] = useSearchParams();
  const email = params.get("email") ?? "";
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as ReturnState | null) ?? {};

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const cooldown = useCooldown(30);

  if (!email) return <Navigate to="/signup" replace state={state} />;

  const verify = async (value: string) => {
    if (submitting) return;
    if (!/^\d{6}$/.test(value)) {
      setCodeError("Enter the 6-digit code");
      return;
    }
    setSubmitting(true);
    setCodeError(null);
    setFormError(null);
    try {
      const { nextStep } = await confirmSignUp({ username: email, confirmationCode: value });

      // Signed up in this tab: Amplify can finish signing in by itself.
      if (nextStep.signUpStep === "COMPLETE_AUTO_SIGN_IN") {
        try {
          await autoSignIn();
          pendingSignIn.take(email);
          await refresh();
          return;
        } catch {
          // Fall through to the stored credentials or the sign-in screen.
        }
      }

      // Came here from the sign-in screen: we still hold the password in memory.
      const creds = pendingSignIn.take(email);
      if (creds) {
        const result = await signIn({ username: creds.email, password: creds.password });
        if (result.nextStep.signInStep === "DONE") {
          await refresh();
          return;
        }
      }

      toast.success("Email verified", { description: "Sign in to continue." });
      navigate("/login", { replace: true, state: { ...state, email } });
    } catch (error) {
      const mapped = mapAuthError(error);
      if (mapped.field === "code") setCodeError(mapped.message);
      else setFormError(mapped.message);
      setCode("");
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    setResending(true);
    setFormError(null);
    try {
      await resendSignUpCode({ username: email });
      cooldown.restart();
      setCode("");
      setCodeError(null);
      toast.success(`We sent a new code to ${email}`);
    } catch (error) {
      setFormError(mapAuthError(error).message);
    } finally {
      setResending(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void verify(code);
  };

  return (
    <AuthLayout
      title="Check your email"
      subtitle={
        <>
          Enter the 6-digit code we sent to <span className="font-medium text-ink">{email}</span>.
        </>
      }
      footer={
        <>
          Wrong email?{" "}
          <TextLink to="/signup" state={state}>
            Start again
          </TextLink>
        </>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormAlert>{formError}</FormAlert>
        <Field label="Verification code" error={codeError ?? undefined}>
          {(p) => (
            <CodeInput
              {...p}
              value={code}
              onChange={(v) => {
                setCode(v);
                if (codeError) setCodeError(null);
              }}
              onComplete={(v) => void verify(v)}
              disabled={submitting}
              autoFocus
            />
          )}
        </Field>
        <Button type="submit" variant="primary" loading={submitting} className="w-full">
          Verify email
        </Button>
        <p className="text-sm text-muted">
          Didn't get it?{" "}
          {cooldown.ready ? (
            <button type="button" onClick={resend} disabled={resending} className="font-medium text-accent hover:underline disabled:opacity-55">
              {resending ? "Sending…" : "Resend code"}
            </button>
          ) : (
            <span className="tabular">Resend code in {cooldown.remaining}s</span>
          )}
        </p>
      </form>
    </AuthLayout>
  );
}
