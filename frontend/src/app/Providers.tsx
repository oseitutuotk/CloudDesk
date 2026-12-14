import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/Toaster";
import { TooltipProvider } from "@/components/ui/Tooltip";

/** App-wide context. The query client and auth provider join in the auth step. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    // reducedMotion="user": motion skips transform animations when the OS asks for reduced motion.
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={400} skipDelayDuration={200}>
        {children}
        <Toaster />
      </TooltipProvider>
    </MotionConfig>
  );
}
