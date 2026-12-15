import type { TicketCategory, TicketPriority } from "@/api/types";

/**
 * Priority is drawn as 1-3 filled bars in grey, not colour: the UI keeps a
 * single accent, and the label is always shown next to the bars.
 */
/**
 * level: how many of the three bars are filled. bar: their colour. Only the
 * bars are coloured; the label stays neutral so status lozenges remain the
 * strongest colour in a row.
 */
export const priorityConfig: Record<TicketPriority, { label: string; level: 1 | 2 | 3; bar: string }> = {
  Low: { label: "Low", level: 1, bar: "fill-gray-500" },
  Medium: { label: "Medium", level: 2, bar: "fill-amber-500" },
  High: { label: "High", level: 3, bar: "fill-red-600" },
};

export const categoryConfig: Record<TicketCategory, { label: string }> = {
  TechnicalSupport: { label: "Technical support" },
  AccountIssues: { label: "Account issues" },
  SoftwareIssues: { label: "Software issues" },
  GeneralEnquiry: { label: "General enquiry" },
};
