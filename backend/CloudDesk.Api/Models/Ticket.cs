using System;


namespace CloudDesk.Api.Models;

public class Ticket
{
    public string Id { get; set; } = Guid.NewGuid().ToString();

    public string UserId { get; set; } = string.Empty;

    public string? CreatedByEmail { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Description { get; set;} = string.Empty;

    public TicketStatus Status { get; set; }

    public TicketCategory Category { get; set; }

    public TicketPriority Priority { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<StatusHistoryEntry> StatusHistory { get; set; } = new();

}

public class StatusHistoryEntry
{
    public TicketStatus Status { get; set; }

    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

    public string ChangedBy { get; set; } = string.Empty;

    public string? ChangedByEmail { get; set; }
}