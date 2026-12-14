using System.ComponentModel.DataAnnotations;
using CloudDesk.Api.Models;

namespace CloudDesk.Api.Dtos;

public sealed record CreateTicketRequest
{
    [Required, StringLength(120)]
    public required string Title { get; init; }

    [Required, StringLength(5000)]
    public required string Description { get; init; }

    [Required]
    public required TicketCategory? Category { get; init; }

    [Required]
    public required TicketPriority? Priority { get; init; }
}
