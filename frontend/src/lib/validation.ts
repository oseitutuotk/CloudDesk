import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter your email")
  .pipe(z.email("Enter a valid email address"));

/** Mirrors the Cognito pool's PasswordPolicy in infrastructure/template.yaml. */
export const passwordRules = [
  { id: "length", label: "At least 10 characters", test: (v: string) => v.length >= 10 },
  { id: "lower", label: "A lowercase letter", test: (v: string) => /[a-z]/.test(v) },
  { id: "upper", label: "An uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
  { id: "number", label: "A number", test: (v: string) => /\d/.test(v) },
] as const;

export const newPasswordSchema = z
  .string()
  .min(1, "Enter a password")
  .refine((v) => passwordRules.every((r) => r.test(v)), "Password doesn't meet all the requirements");

export const codeSchema = z.string().regex(/^\d{6}$/, "Enter the 6-digit code");
