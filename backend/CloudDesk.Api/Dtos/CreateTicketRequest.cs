using System.ComponentModel.DataAnnotations;
using static CloudDesk.Api.Models.TicketEnums;

namespace CloudDesk.Api.Dtos;

public class CreateTicketRequest
{
    [Required, StringLength(100, MinimumLength = 3)]
     public string Title { get; set; } = string.Empty;

    [Required, StringLength(2000, MinimumLength = 10 )]
    public string Description { get; set;} = string.Empty;

    [Required]
    public TicketCategory? Category { get; set; }

    [Required]
    public TicketPriority? Priority { get; set; }
}
