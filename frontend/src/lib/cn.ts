import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Joins class names and lets later Tailwind classes win over earlier ones,
 * so <Button className="h-10"> replaces the default h-8 instead of fighting it.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
