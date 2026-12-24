using CloudDesk.Api.Models;

namespace CloudDesk.Api.Dtos;

public record TicketResponse(
    string Id,
    string Title,
    string Description,
    TicketCategory Category,
    TicketPriority Priority,
    TicketStatus Status,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    List<StatusHistoryEntry> StatusHistory,
    string? CreatedByEmail,
    IReadOnlyList<TicketStatus> AllowedTransitions,
    bool RequesterCanClose
);
