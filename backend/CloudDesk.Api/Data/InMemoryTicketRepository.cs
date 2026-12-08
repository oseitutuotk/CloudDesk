using System;
using System.Collections.Concurrent;
using CloudDesk.Api.Models;

namespace CloudDesk.Api.Data;

public class InMemoryTicketRepository : ITicketRepository
{
    private readonly ConcurrentDictionary<string, Ticket> _tickets= new();
    public Task AddAsync(Ticket ticket)
    {
        _tickets[ticket.Id] = ticket;
        return Task.CompletedTask;
    }

    public Task<Ticket?> GetByIdAsync(string id)
    {
        _tickets.TryGetValue(id, out var ticket);
        return Task.FromResult(ticket);
    }

    public Task<List<Ticket>> GetByUserAsync(string userId)
    {
        var result = _tickets.Values
        .Where(t => t.UserId == userId)
        .OrderByDescending(t => t.CreatedAt)
        .ToList();

        return Task.FromResult(result);
    }
}
