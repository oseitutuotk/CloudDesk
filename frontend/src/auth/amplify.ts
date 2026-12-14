import { Amplify } from "aws-amplify";
import { env } from "@/lib/env";

/**
 * Configures only the Auth category. Amplify stores tokens in localStorage
 * and refreshes them with the refresh token when fetchAuthSession() is called.
 */
export function configureAmplify() {
  if (!env) return;
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: env.VITE_COGNITO_USER_POOL_ID,
        userPoolClientId: env.VITE_COGNITO_CLIENT_ID,
        loginWith: { email: true },
      },
    },
  });
}
