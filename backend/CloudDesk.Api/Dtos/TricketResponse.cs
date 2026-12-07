using CloudDesk.Api.Models;
using static CloudDesk.Api.Models.TicketEnums;

namespace CloudDesk.Api.Dtos;

public record TricketResponse(
    string Id,
    string Title,
    string Description,
    TicketCategory Category,
    TicketPriority Priority,
    TicketStatus Status,
    DateTime CreatedAt,
    DateTime UpdateAt,
    List<StatusHistoryEntry> StatusHistory
);
