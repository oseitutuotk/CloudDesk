import { zodResolver } from "@hookform/resolvers/zod";
import { confirmSignIn } from "aws-amplify/auth";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "@/auth/AuthProvider";
import { pendingNewPassword } from "@/auth/pendingAuth";
import type { ReturnState } from "@/auth/RequireAuth";
import { Button } from "@/components/ui/Button";
import { FormAlert } from "@/components/ui/FormAlert";
import { Field, PasswordInput } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { mapAuthError } from "@/lib/errors";
import { newPasswordSchema } from "@/lib/validation";
import { AuthLayout } from "./AuthLayout";
import { PasswordChecklist } from "./PasswordChecklist";

const schema = z
  .object({
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });
type Values = z.infer<typeof schema>;

/**
 * Users created by an administrator sign in with a temporary password; Cognito
 * then answers CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED and they land here.
 */
export function NewPasswordPage() {
  const challenge = pendingNewPassword.get();
  const location = useLocation();
  const state = (location.state as ReturnState | null) ?? {};

  // Arrived directly or after a refresh: the sign-in challenge is gone.
  if (!challenge) return <Navigate to="/login" replace state={state} />;

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Your account was created with a temporary password. Choose your own to finish signing in."
      footer={
        <TextLink to="/login" state={{ ...state, email: challenge.email }}>
          Back to sign in
        </TextLink>
      }
    >
      <NewPasswordForm />
    </AuthLayout>
  );
}

function NewPasswordForm() {
  const { refresh } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { newPassword: "", confirmPassword: "" },
  });
  const { errors, isSubmitting, submitCount } = form.formState;

  const onSubmit = async ({ newPassword }: Values) => {
    setFormError(null);
    try {
      const { nextStep } = await confirmSignIn({ challengeResponse: newPassword });
      if (nextStep.signInStep === "DONE") {
        pendingNewPassword.clear();
        await refresh();
        return;
      }
      setFormError("This account needs a sign-in step this app doesn't support. Contact your administrator.");
    } catch (error) {
      const mapped = mapAuthError(error);
      if (mapped.field === "password") form.setError("newPassword", { message: mapped.message }, { shouldFocus: true });
      else setFormError(mapped.message);
    }
  };

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormAlert>{formError}</FormAlert>
      <div className="flex flex-col gap-2.5">
        <Field label="New password" error={errors.newPassword?.message}>
          {(p) => <PasswordInput {...p} {...form.register("newPassword")} autoComplete="new-password" autoFocus />}
        </Field>
        <PasswordChecklist value={form.watch("newPassword")} showErrors={submitCount > 0} />
      </div>
      <Field label="Confirm password" error={errors.confirmPassword?.message}>
        {(p) => <PasswordInput {...p} {...form.register("confirmPassword")} autoComplete="new-password" />}
      </Field>
      <Button type="submit" variant="primary" loading={isSubmitting} className="mt-2 w-full">
        Set password
      </Button>
    </form>
  );
}
