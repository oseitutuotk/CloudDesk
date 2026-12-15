import { useLocation, useNavigate, useParams } from "react-router-dom";

/**
 * List pages are mounted at "<list>/*": the part after it ("*") is the id of
 * the ticket open in the detail panel. Links keep the query string, so the
 * list's filters survive opening and closing a ticket.
 */
export function usePanelRoute() {
  const location = useLocation();
  const navigate = useNavigate();
  const openId = useParams()["*"] || null;
  const basePath = openId
    ? location.pathname.slice(0, -(openId.length + 1))
    : location.pathname.replace(/\/$/, "");

  return {
    openId,
    hrefFor: (id: string) => `${basePath}/${id}${location.search}`,
    close: () => navigate({ pathname: basePath, search: location.search }),
  };
}
