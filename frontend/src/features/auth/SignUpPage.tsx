import { zodResolver } from "@hookform/resolvers/zod";
import { autoSignIn, signUp } from "aws-amplify/auth";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "@/auth/AuthProvider";
import { pendingSignIn } from "@/auth/pendingAuth";
import type { ReturnState } from "@/auth/RequireAuth";
import { Button } from "@/components/ui/Button";
import { FormAlert } from "@/components/ui/FormAlert";
import { Field, Input, PasswordInput } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { mapAuthError } from "@/lib/errors";
import { emailSchema, newPasswordSchema } from "@/lib/validation";
import { AuthLayout } from "./AuthLayout";
import { PasswordChecklist } from "./PasswordChecklist";

const schema = z
  .object({
    email: emailSchema,
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords don't match",
  });
type Values = z.infer<typeof schema>;

export function SignUpPage() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state as ReturnState | null) ?? {};
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { email: state.email ?? "", password: "", confirmPassword: "" },
  });
  const { errors, isSubmitting, submitCount } = form.formState;
  const password = form.watch("password");

  const onSubmit = async ({ email, password }: Values) => {
    setFormError(null);
    try {
      const { nextStep } = await signUp({
        username: email,
        password,
        // autoSignIn: Amplify signs the user in by itself once the email is verified.
        options: { userAttributes: { email }, autoSignIn: true },
      });
      if (nextStep.signUpStep === "COMPLETE_AUTO_SIGN_IN") {
        await autoSignIn();
        await refresh();
        return;
      }
      pendingSignIn.set(email, password);
      navigate(`/verify?email=${encodeURIComponent(email)}`, { state });
    } catch (error) {
      const mapped = mapAuthError(error);
      if (mapped.field === "email" || mapped.field === "password") {
        form.setError(mapped.field, { message: mapped.message }, { shouldFocus: true });
      } else {
        setFormError(mapped.message);
      }
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      footer={
        <>
          Already have an account?{" "}
          <TextLink to="/login" state={state}>
            Sign in
          </TextLink>
        </>
      }
    >
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <FormAlert>{formError}</FormAlert>
        <Field label="Email" error={errors.email?.message}>
          {(p) => <Input {...p} {...form.register("email")} type="email" autoComplete="email" autoFocus />}
        </Field>
        <div className="flex flex-col gap-2.5">
          <Field label="Password" error={errors.password?.message}>
            {(p) => <PasswordInput {...p} {...form.register("password")} autoComplete="new-password" />}
          </Field>
          <PasswordChecklist value={password} showErrors={submitCount > 0} />
        </div>
        <Field label="Confirm password" error={errors.confirmPassword?.message}>
          {(p) => <PasswordInput {...p} {...form.register("confirmPassword")} autoComplete="new-password" />}
        </Field>
        <Button type="submit" variant="primary" loading={isSubmitting} className="mt-2 w-full">
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
