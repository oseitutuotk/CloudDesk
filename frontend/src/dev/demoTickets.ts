import type { Ticket, TicketCategory, TicketPriority, TicketStatus } from "@/api/types";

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

const hex = (n: number) => n.toString(16).padStart(2, "0");

export function demoTickets(now = Date.now()): Ticket[] {
  return rows.map(([title, status, priority, category, createdMinsAgo, updatedMinsAgo], i) => {
    const createdAt = new Date(now - createdMinsAgo * 60_000).toISOString();
    const updatedAt = new Date(now - updatedMinsAgo * 60_000).toISOString();
    return {
      id: `${hex(0x3f + i * 23)}${hex(0xa2 + i * 7)}9c1e-4b7d-4c2a-9f10-${String(i).padStart(12, "0")}`,
      title,
      description: "Sample description.",
      category,
      priority,
      status,
      createdAt,
      updatedAt,
      statusHistory: [{ status: "Open", changedAt: createdAt, changedBy: "dev", changedByEmail: "ama.mensah@example.com" }],
      createdByEmail: "ama.mensah@example.com",
      allowedTransitions: [],
    };
  });
}
