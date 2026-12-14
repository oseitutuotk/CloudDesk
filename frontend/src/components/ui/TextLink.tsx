import { Link, type LinkProps } from "react-router-dom";
import { cn } from "@/lib/cn";

export const textLinkClasses =
  "rounded-[2px] font-medium text-accent underline-offset-2 hover:text-accent-hover hover:underline";

export function TextLink({ className, ...props }: LinkProps) {
  return <Link className={cn(textLinkClasses, className)} {...props} />;
}
