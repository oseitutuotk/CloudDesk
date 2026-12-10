using CloudDesk.Api.Models;

namespace CloudDesk.Api.Data;

public interface ITicketRepository
{
    Task AddAsync(Ticket ticket);
    Task<Ticket?> GetByIdAsync(string id);
    Task<List<Ticket>> GetByUserAsync(string userId);
    Task UpdateAsync(Ticket ticket);
    Task<(List<Ticket> Items, string? NextToken)> GetAllAsync(
        TicketStatus? status, int limit, string? nextToken);
}