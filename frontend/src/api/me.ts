import { apiRequest } from "./apiClient";
import type { Me } from "./types";

export const meQueryKey = ["me"] as const;

export function getMe() {
  return apiRequest<Me>("/api/me");
}
