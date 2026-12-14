import type { TicketCategory, TicketPriority } from "@/api/types";

/**
 * Priority is drawn as 1-3 filled bars in grey, not colour: the UI keeps a
 * single accent, and the label is always shown next to the bars.
 */
export const priorityConfig: Record<TicketPriority, { label: string; level: 1 | 2 | 3 }> = {
  Low: { label: "Low", level: 1 },
  Medium: { label: "Medium", level: 2 },
  High: { label: "High", level: 3 },
};

export const categoryConfig: Record<TicketCategory, { label: string }> = {
  TechnicalSupport: { label: "Technical support" },
  AccountIssues: { label: "Account issues" },
  SoftwareIssues: { label: "Software issues" },
  GeneralEnquiry: { label: "General enquiry" },
};
