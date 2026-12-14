import { zodResolver } from "@hookform/resolvers/zod";
import { confirmResetPassword, resetPassword, signIn } from "aws-amplify/auth";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/auth/AuthProvider";
import type { ReturnState } from "@/auth/RequireAuth";
import { Button } from "@/components/ui/Button";
import { CodeInput } from "@/components/ui/CodeInput";
import { FormAlert } from "@/components/ui/FormAlert";
import { Field, Input, PasswordInput } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { useCooldown } from "@/hooks/useCooldown";
import { mapAuthError } from "@/lib/errors";
import { codeSchema, emailSchema, newPasswordSchema } from "@/lib/validation";
import { AuthLayout } from "./AuthLayout";
import { PasswordChecklist } from "./PasswordChecklist";

const requestSchema = z.object({ email: emailSchema });
const confirmSchema = z.object({ code: codeSchema, newPassword: newPasswordSchema });

type RequestValues = z.infer<typeof requestSchema>;
type ConfirmValues = z.infer<typeof confirmSchema>;

/** Two steps on one screen: ask for the email, then the code and a new password. */
export function ForgotPasswordPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const state = (location.state as ReturnState | null) ?? {};
  const [email, setEmail] = useState<string | null>(null);

  const footer = (
    <>
      Remembered it?{" "}
      <TextLink to="/login" state={{ ...state, email: email ?? params.get("email") ?? undefined }}>
        Back to sign in
      </TextLink>
    </>
  );

  if (!email) {
    return (
      <AuthLayout title="Reset your password" subtitle="Enter your email and we'll send you a code." footer={footer}>
        <RequestStep defaultEmail={params.get("email") ?? ""} onSent={setEmail} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle={
        <>
          Enter the code we sent to <span className="font-medium text-ink">{email}</span>, then a new password.
        </>
      }
      footer={footer}
    >
      <ConfirmStep email={email} onChangeEmail={() => setEmail(null)} />
    </AuthLayout>
  );
}

function RequestStep({ defaultEmail, onSent }: { defaultEmail: string; onSent: (email: string) => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<RequestValues>({
    resolver: zodResolver(requestSchema),
    mode: "onTouched",
    defaultValues: { email: defaultEmail },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = async ({ email }: RequestValues) => {
    setFormError(null);
    try {
      await resetPassword({ username: email });
      onSent(email);
    } catch (error) {
      setFormError(mapAuthError(error).message);
    }
  };

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormAlert>{formError}</FormAlert>
      <Field label="Email" error={errors.email?.message}>
        {(p) => <Input {...p} {...form.register("email")} type="email" autoComplete="username" autoFocus />}
      </Field>
      <Button type="submit" variant="primary" loading={isSubmitting} className="mt-2 w-full">
        Send code
      </Button>
    </form>
  );
}

function ConfirmStep({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const cooldown = useCooldown(30);

  const form = useForm<ConfirmValues>({
    resolver: zodResolver(confirmSchema),
    mode: "onTouched",
    defaultValues: { code: "", newPassword: "" },
  });
  const { errors, isSubmitting, submitCount } = form.formState;

  const onSubmit = async ({ code, newPassword }: ConfirmValues) => {
    setFormError(null);
    try {
      await confirmResetPassword({ username: email, confirmationCode: code, newPassword });
    } catch (error) {
      const mapped = mapAuthError(error);
      if (mapped.field === "code") form.setError("code", { message: mapped.message });
      else if (mapped.field === "password") form.setError("newPassword", { message: mapped.message }, { shouldFocus: true });
      else setFormError(mapped.message);
      return;
    }

    // The password is changed; sign straight in with it.
    try {
      const { nextStep } = await signIn({ username: email, password: newPassword });
      if (nextStep.signInStep === "DONE") {
        toast.success("Password changed");
        await refresh();
        return;
      }
    } catch {
      // Fall back to the sign-in screen below.
    }
    toast.success("Password changed", { description: "Sign in with your new password." });
    navigate("/login", { replace: true, state: { ...(location.state as ReturnState | null), email } });
  };

  const resend = async () => {
    setResending(true);
    setFormError(null);
    try {
      await resetPassword({ username: email });
      cooldown.restart();
      form.setValue("code", "");
      toast.success(`We sent a new code to ${email}`);
    } catch (error) {
      setFormError(mapAuthError(error).message);
    } finally {
      setResending(false);
    }
  };

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormAlert>{formError}</FormAlert>
      <Field label="Verification code" error={errors.code?.message}>
        {(p) => (
          <Controller
            control={form.control}
            name="code"
            render={({ field }) => (
              <CodeInput {...p} value={field.value} onChange={field.onChange} autoFocus />
            )}
          />
        )}
      </Field>
      <div className="flex flex-col gap-2.5">
        <Field label="New password" error={errors.newPassword?.message}>
          {(p) => <PasswordInput {...p} {...form.register("newPassword")} autoComplete="new-password" />}
        </Field>
        <PasswordChecklist value={form.watch("newPassword")} showErrors={submitCount > 0} />
      </div>
      <Button type="submit" variant="primary" loading={isSubmitting} className="mt-2 w-full">
        Reset password
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        {cooldown.ready ? (
          <button type="button" onClick={resend} disabled={resending} className="font-medium text-accent hover:underline disabled:opacity-55">
            {resending ? "Sending…" : "Resend code"}
          </button>
        ) : (
          <span className="tabular">Resend code in {cooldown.remaining}s</span>
        )}
        <button type="button" onClick={onChangeEmail} className="font-medium text-accent hover:underline">
          Use a different email
        </button>
      </div>
    </form>
  );
}
