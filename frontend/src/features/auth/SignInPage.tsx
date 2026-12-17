import { zodResolver } from "@hookform/resolvers/zod";
import { resendSignUpCode, signIn } from "aws-amplify/auth";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "@/auth/AuthProvider";
import { pendingNewPassword, pendingSignIn } from "@/auth/pendingAuth";
import type { ReturnState } from "@/auth/RequireAuth";
import { Button } from "@/components/ui/Button";
import { FormAlert } from "@/components/ui/FormAlert";
import { Field, Input, PasswordInput } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { mapAuthError } from "@/lib/errors";
import { emailSchema } from "@/lib/validation";
import { AuthLayout } from "./AuthLayout";

const schema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

export function SignInPage() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as ReturnState | null) ?? {};
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: state.email ?? "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  // Signed up earlier but never verified: send a fresh code and go verify.
  const goVerify = async (email: string, password: string) => {
    pendingSignIn.set(email, password);
    await resendSignUpCode({ username: email }).catch(() => undefined);
    navigate(`/verify?email=${encodeURIComponent(email)}`, { state });
  };

  const onSubmit = async ({ email, password }: Values) => {
    setFormError(null);
    try {
      const { nextStep } = await signIn({ username: email, password });
      switch (nextStep.signInStep) {
        case "DONE":
          // PublicOnly sees the new session and sends the user on.
          await refresh();
          return;
        case "CONFIRM_SIGN_UP":
          await goVerify(email, password);
          return;
        case "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED":
          pendingNewPassword.set(email);
          navigate("/new-password", { state });
          return;
        case "RESET_PASSWORD":
          navigate(`/forgot-password?email=${encodeURIComponent(email)}`, { state });
          return;
        default:
          setFormError("This account needs a sign-in step this app doesn't support. Contact your administrator.");
      }
    } catch (error) {
      const name = (error as Error).name;
      if (name === "UserAlreadyAuthenticatedException") {
        await refresh();
        return;
      }
      if (name === "UserNotConfirmedException") {
        await goVerify(email, password);
        return;
      }
      setFormError(mapAuthError(error).message);
    }
  };

  return (
    <AuthLayout
      title="Sign in"
      footer={
        <>
          Don't have an account?{" "}
          <TextLink to="/signup" state={state}>
            Create one
          </TextLink>
        </>
      }
    >
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <FormAlert>{formError}</FormAlert>
        <Field label="Email" error={errors.email?.message}>
          {(p) => <Input {...p} {...form.register("email")} type="email" autoComplete="username" autoFocus={!state.email} />}
        </Field>
        <Field
          label="Password"
          error={errors.password?.message}
          labelAside={
            <TextLink
              to={`/forgot-password?email=${encodeURIComponent(form.watch("email"))}`}
              state={state}
              className="text-sm"
            >
              Forgot password?
            </TextLink>
          }
        >
          {(p) => (
            // Coming back with the email filled in (e.g. after a password reset): start in the password box.
            <PasswordInput {...p} {...form.register("password")} autoComplete="current-password" autoFocus={Boolean(state.email)} />
          )}
        </Field>
        <Button type="submit" variant="primary" loading={isSubmitting} className="mt-2 w-full">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
