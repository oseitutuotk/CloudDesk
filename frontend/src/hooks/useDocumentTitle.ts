import { useEffect } from "react";

const PRODUCT = "CloudDesk";

/** Sets the browser tab title, e.g. "My tickets – CloudDesk". */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    document.title = title ? `${title} – ${PRODUCT}` : PRODUCT;
  }, [title]);
}
