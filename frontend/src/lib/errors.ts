import { isApiError } from "@/api/apiClient";

export type AuthErrorField = "email" | "password" | "code";

export interface MappedAuthError {
  message: string;
  /** Which field the message belongs under; undefined means a form-level error. */
  field?: AuthErrorField;
}

const TOO_MANY = "Too many attempts. Wait a few minutes, then try again.";

/** Turns Cognito / Amplify errors into messages a person can act on. */
export function mapAuthError(error: unknown): MappedAuthError {
  const name = (error as { name?: string })?.name ?? "";
  const message = (error as { message?: string })?.message ?? "";

  switch (name) {
    case "NotAuthorizedException":
      if (/attempts exceeded/i.test(message)) return { message: TOO_MANY };
      if (/disabled/i.test(message)) return { message: "This account is disabled. Contact your administrator." };
      if (/session is expired|invalid session/i.test(message))
        return { message: "This sign-in took too long. Start again." };
      return { message: "Incorrect email or password" };
    case "UserNotFoundException":
      return { message: "Incorrect email or password" };
    case "UsernameExistsException":
      return { field: "email", message: "An account with this email already exists. Sign in instead." };
    case "CodeMismatchException":
      return { field: "code", message: "That code isn't right. Check the email and try again." };
    case "ExpiredCodeException":
      return { field: "code", message: "This code has expired. Request a new one." };
    case "InvalidPasswordException":
      return { field: "password", message: "This password doesn't meet the requirements." };
    case "LimitExceededException":
    case "TooManyRequestsException":
    case "TooManyFailedAttemptsException":
      return { message: TOO_MANY };
    case "NetworkError":
      return { message: "Couldn't reach the sign-in service. Check your connection and try again." };
    default:
      return { message: "Something went wrong. Try again." };
  }
}

/** A short message for an API failure, for toasts and inline error blocks. */
export function apiErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.isNetworkError) return error.detail!;
    if (error.status >= 500) return "The server had a problem. Try again in a moment.";
    return error.detail ?? error.title;
  }
  return "Something went wrong. Try again.";
}
