import type { StatusHistoryEntry, Ticket, TicketCategory, TicketPriority, TicketStatus } from "@/api/types";

const PATH: TicketStatus[] = ["Open", "InProgress", "Resolved", "Closed"];
const REQUESTER = "ama.mensah@example.com";
const AGENT = "kofi.boateng@example.com";

/** Status changes spread evenly between creation and the last update. */
function historyFor(status: TicketStatus, created: number, updated: number, i: number): StatusHistoryEntry[] {
  const steps = PATH.slice(0, PATH.indexOf(status) + 1);
  return steps.map((s, step) => ({
    status: s,
    changedAt: new Date(steps.length === 1 ? created : created + ((updated - created) * step) / (steps.length - 1)).toISOString(),
    changedBy: "dev",
    // Older tickets predate the email field: show one without an actor.
    changedByEmail: step === 0 ? REQUESTER : i === 7 ? null : AGENT,
  }));
}

const DESCRIPTION = `Since this morning the VPN drops roughly every 20 minutes while I'm in the office. It reconnects on its own after a minute or two, but any open remote sessions are lost.

Steps:
1. Connect to the VPN from the office Wi-Fi
2. Leave a remote desktop session open
3. Wait about 20 minutes

At home on the same laptop it stays connected all day.`;

/** Sample data for the /_shell preview only. */
const rows: [string, TicketStatus, TicketPriority, TicketCategory, number, number][] = [
  ["VPN disconnects every 20 minutes on the office network", "InProgress", "High", "TechnicalSupport", 26, 2],
  ["Can't reset my password from the sign-in page", "Open", "Medium", "AccountIssues", 5, 5],
  ["Excel crashes when opening shared workbooks from the finance drive", "Open", "High", "SoftwareIssues", 50, 40],
  ["Request access to the design team's shared calendar", "Resolved", "Low", "GeneralEnquiry", 200, 30],
  ["Laptop fan is very loud after the latest update", "Open", "Low", "TechnicalSupport", 75, 75],
  ["Two-factor codes arrive late or not at all", "InProgress", "Medium", "AccountIssues", 120, 9],
  ["Printer on floor 3 shows offline", "Closed", "Medium", "TechnicalSupport", 400, 300],
  ["Licence for the PDF editor expired", "Resolved", "Medium", "SoftwareIssues", 900, 600],
  ["Where do I submit expense receipts now?", "Closed", "Low", "GeneralEnquiry", 3000, 2900],
];

/** Mock-only copy of the backend's TicketStatusRules transitions, for the preview data. */
export const MOCK_RULES: Record<TicketStatus, TicketStatus[]> = {
  Open: ["InProgress", "Closed"],
  InProgress: ["Resolved", "Open"],
  Resolved: ["Closed", "InProgress"],
  Closed: [],
};

/** Mock-only copy of the backend's TicketStatusRules.RequesterCanClose, for the preview data. */
export const mockRequesterCanClose = (status: TicketStatus) => status === "Open" || status === "Resolved";

const hex = (n: number) => n.toString(16).padStart(2, "0");

export function demoTickets(now = Date.now()): Ticket[] {
  return rows.map(([title, status, priority, category, createdMinsAgo, updatedMinsAgo], i) => {
    const created = now - createdMinsAgo * 60_000;
    const updated = now - updatedMinsAgo * 60_000;
    const createdAt = new Date(created).toISOString();
    const updatedAt = new Date(updated).toISOString();
    return {
      id: `${hex(0x3f + i * 23)}${hex(0xa2 + i * 7)}9c1e-4b7d-4c2a-9f10-${String(i).padStart(12, "0")}`,
      title,
      description: i === 0 ? DESCRIPTION : "Sample description for the preview.",
      category,
      priority,
      status,
      createdAt,
      updatedAt,
      statusHistory: historyFor(status, created, updated, i),
      createdByEmail: REQUESTER,
      allowedTransitions: MOCK_RULES[status],
      requesterCanClose: mockRequesterCanClose(status),
    };
  });
}

const REQUESTERS = [
  "yaw.asante@example.com",
  "efua.owusu@example.com",
  "kwame.darko-addo@example.com",
  null,
  "abena.frimpong@example.com",
];
const EXTRA_TITLES = [
  "Monitor flickers when docked",
  "Shared mailbox missing from Outlook",
  "Cannot install the new expenses app",
  "Wi-Fi in meeting room B keeps dropping",
  "Account locked after password change",
  "Teams calls have no audio on headset",
  "Request a second monitor",
  "Spreadsheet macros blocked by security settings",
  "Onboarding laptop for a new starter",
  "Keyboard shortcuts stopped working in the CRM",
  "Can't see last month's invoices",
  "Calendar invites arrive an hour late",
  "Need access to the analytics dashboard",
  "Phone not syncing work email",
  "Scanner saves files as blank pages",
  "Password manager extension won't load",
  "VPN asks for credentials twice",
];

/** Sample data for the /_shell/admin preview: tickets from several people, enough for a few pages. */
export function adminDemoTickets(now = Date.now()): Ticket[] {
  const statuses: TicketStatus[] = ["Open", "Open", "InProgress", "Resolved", "Open", "Closed"];
  const priorities: TicketPriority[] = ["Medium", "High", "Low"];
  const categories: TicketCategory[] = ["TechnicalSupport", "AccountIssues", "SoftwareIssues", "GeneralEnquiry"];
  const extra = EXTRA_TITLES.map((title, j): Ticket => {
    const i = j + rows.length;
    const status = statuses[j % statuses.length]!;
    const created = now - (60 + j * 137) * 60_000;
    const updated = created + (j % 3) * 45 * 60_000;
    const requester = REQUESTERS[j % REQUESTERS.length] ?? null;
    return {
      id: `${hex(0x10 + j * 11)}${hex(0x40 + j * 5)}7d2a-1c3e-4f5a-8b6c-${String(i).padStart(12, "0")}`,
      title,
      description: "Sample description for the preview.",
      category: categories[j % categories.length]!,
      priority: priorities[j % priorities.length]!,
      status,
      createdAt: new Date(created).toISOString(),
      updatedAt: new Date(updated).toISOString(),
      statusHistory: historyFor(status, created, updated, i).map((h, step) =>
        step === 0 ? { ...h, changedByEmail: requester } : h,
      ),
      createdByEmail: requester,
      allowedTransitions: [],
      requesterCanClose: mockRequesterCanClose(status),
    };
  });
  return [...demoTickets(now), ...extra];
}
