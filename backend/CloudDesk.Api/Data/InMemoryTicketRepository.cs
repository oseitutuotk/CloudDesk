using System;
using System.Collections.Concurrent;
using CloudDesk.Api.Models;
using CloudDesk.Api.Services;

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

    public Task UpdateAsync(Ticket ticket)
    {
        _tickets[ticket.Id] = ticket;
        return Task.CompletedTask;
    }

    public Task<(List<Ticket> Items, string? NextToken)> GetAllAsync(
        TicketStatus? status, int limit, string? nextToken)
    {
        var query = _tickets.Values.AsEnumerable();

        if (status is not null)
        {
            query = query.Where(t => t.Status == status);
        }

        var ordered = query.OrderByDescending(t => t.CreatedAt).ToList();

        if (nextToken is not null && !int.TryParse(nextToken, out var parsed))
        {
            throw new InvalidPageTokenException();
        }

        var skip = nextToken is null ? 0 : int.Parse(nextToken);
        var items = ordered.Skip(skip).Take(limit).ToList();
        var next = skip + items.Count < ordered.Count ? (skip + items.Count).ToString() : null;

        return Task.FromResult((items, next));
    }
    }
