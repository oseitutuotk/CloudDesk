using System;
using CloudDesk.Api.Models;

namespace CloudDesk.Api.Data;

public interface ITicketRepository
{
    Task AddSync(Ticket ticket);
    Task<Ticket?> GetByIdAsync(string Id);
    Task<List<Ticket>>GetByUserAsync(string UserId);
}
