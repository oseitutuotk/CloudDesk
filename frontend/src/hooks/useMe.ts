import { useQuery } from "@tanstack/react-query";
import { getMe, meQueryKey } from "@/api/me";
import { useAuth } from "@/auth/AuthProvider";

/**
 * The signed-in user's profile and admin flag. Fetched once after sign-in and
 * cached for the session (staleTime: Infinity); sign-out clears the cache.
 */
export function useMe() {
  const { status } = useAuth();
  return useQuery({
    queryKey: meQueryKey,
    queryFn: getMe,
    enabled: status === "signedIn",
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
