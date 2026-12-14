/** Short, human-friendly ticket key from the GUID: "3f2a9c1e-..." -> "#3F2A9C". */
export function ticketKey(id: string): string {
  return `#${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}
