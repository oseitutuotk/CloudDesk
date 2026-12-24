import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "@/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Dialog";

interface SignOutConfirmValue {
  /** Opens the "Sign out?" dialog. Signing out only happens if the person confirms. */
  requestSignOut: () => void;
}

const SignOutConfirmContext = createContext<SignOutConfirmValue | null>(null);

/**
 * One confirmation dialog shared by every sign-out button (sidebar and
 * avatar menu). An automatic sign-out after a 401 calls useAuth().signOut()
 * directly and never shows this.
 */
export function SignOutConfirmProvider({ children }: { children: ReactNode }) {
  const { signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const requestSignOut = useCallback(() => setOpen(true), []);
  const value = useMemo(() => ({ requestSignOut }), [requestSignOut]);

  const confirm = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
      setOpen(false);
    }
  };

  return (
    <SignOutConfirmContext.Provider value={value}>
      {children}
      <Modal
        open={open}
        onOpenChange={(next) => !signingOut && setOpen(next)}
        title="Sign out?"
        description="You'll need to sign in again to see your tickets."
        className="max-w-[400px]"
        placement="center"
        footer={
          <>
            <Button onClick={() => setOpen(false)} disabled={signingOut} autoFocus>
              Cancel
            </Button>
            <Button variant="danger" loading={signingOut} onClick={() => void confirm()}>
              Sign out
            </Button>
          </>
        }
      />
    </SignOutConfirmContext.Provider>
  );
}

export function useSignOutConfirm() {
  const value = useContext(SignOutConfirmContext);
  if (!value) throw new Error("useSignOutConfirm must be used inside SignOutConfirmProvider");
  return value;
}
