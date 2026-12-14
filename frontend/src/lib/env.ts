import { z } from "zod";

/**
 * Vite exposes variables prefixed with VITE_ on import.meta.env at build time.
 * Validating them once here means a missing value fails loudly at startup
 * instead of as a confusing network or Cognito error later.
 */
const schema = z.object({
  VITE_API_URL: z.url(),
  VITE_AWS_REGION: z.string().min(1),
  VITE_COGNITO_USER_POOL_ID: z.string().min(1),
  VITE_COGNITO_CLIENT_ID: z.string().min(1),
});

const parsed = schema.safeParse(import.meta.env);

export const envError = parsed.success
  ? null
  : `Missing or invalid environment variables: ${parsed.error.issues
      .map((i) => i.path.join("."))
      .join(", ")}. Copy .env.example to .env.local and fill it in.`;

export const env = parsed.success
  ? { ...parsed.data, VITE_API_URL: parsed.data.VITE_API_URL.replace(/\/+$/, "") }
  : null;
