import { useEffect } from "react";

const PRODUCT = "CloudDesk";

/**
 * Sets the browser tab title, e.g. "My tickets – CloudDesk", and puts the
 * previous title back on unmount (so closing the detail panel restores it).
 */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} – ${PRODUCT}` : PRODUCT;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
