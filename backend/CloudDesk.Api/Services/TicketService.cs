using CloudDesk.Api.Data;
using CloudDesk.Api.Dtos;
using CloudDesk.Api.Errors;
using CloudDesk.Api.Models;

namespace CloudDesk.Api.Services;

public class TicketService : ITicketService
{
    private readonly ITicketRepository _repository;

    public TicketService(ITicketRepository repository)
    {
        _repository = repository;
    }

    public async Task<TicketResponse> CreateAsync(
        string userId, CreateTicketRequest request, string? userEmail)
    {
        var ticket = new Ticket
        {
            UserId = userId,
            CreatedByEmail = userEmail,
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Category = request.Category!.Value,
            Priority = request.Priority!.Value,
        };

        ticket.StatusHistory.Add(new StatusHistoryEntry
        {
            Status = TicketStatus.Open,
            ChangedBy = userId,
            ChangedByEmail = userEmail,
        });

        await _repository.AddAsync(ticket);
        return ToResponse(ticket);
    }

    public async Task<List<TicketResponse>> GetMineAsync(string userId)
    {
        var tickets = await _repository.GetByUserAsync(userId);
        return tickets.Select(ToResponse).ToList();
    }

    public async Task<TicketResponse?> GetByIdAsync(string userId, string id)
    {
        var ticket = await _repository.GetByIdAsync(id);

        // Ownership check. Return null for "not found" AND "not yours",
        // so we never reveal that someone else's ticket exists.
        if (ticket is null || ticket.UserId != userId)
        {
            throw new NotFoundException($"Ticket {id} was not found");
        }

        return ToResponse(ticket);
    }

    private static TicketResponse ToResponse(Ticket t) =>
        new(t.Id, t.Title, t.Description, t.Category, t.Priority,
            t.Status, t.CreatedAt, t.UpdatedAt, t.StatusHistory,
            t.CreatedByEmail, TicketStatusRules.AllowedFrom(t.Status),
            TicketStatusRules.RequesterCanClose(t.Status));

    public async Task<PagedResponse<TicketResponse>> GetAllAsync(
        TicketStatus? status, int limit, string? nextToken)
    {
        var safeLimit = Math.Clamp(limit, 1, 50);
        var (items, next) = await _repository.GetAllAsync(status, safeLimit, nextToken);
        return new PagedResponse<TicketResponse>(items.Select(ToResponse).ToList(), next);
    }

    public async Task<TicketResponse> GetByIdForAdminAsync(string id)
    {
        var ticket = await _repository.GetByIdAsync(id)
            ?? throw new NotFoundException($"Ticket {id} was not found");
        return ToResponse(ticket);
    }

    /// <summary>The ticket's creator closes it (withdraw while Open, or confirm a fix once Resolved).</summary>
    public async Task<TicketResponse> CloseAsync(string userId, string id, string? userEmail)
    {
        var ticket = await _repository.GetByIdAsync(id);

        // Same as GetByIdAsync: "not yours" looks exactly like "not found".
        if (ticket is null || ticket.UserId != userId)
        {
            throw new NotFoundException($"Ticket {id} was not found");
        }

        if (!TicketStatusRules.RequesterCanClose(ticket.Status))
        {
            throw new InvalidStatusTransitionException(
                $"Ticket cannot be closed while it is {ticket.Status}");
        }

        ticket.Status = TicketStatus.Closed;
        ticket.UpdatedAt = DateTime.UtcNow;
        ticket.StatusHistory.Add(new StatusHistoryEntry
        {
            Status = TicketStatus.Closed,
            ChangedBy = userId,
            ChangedByEmail = userEmail,
        });

        await _repository.UpdateAsync(ticket);
        return ToResponse(ticket);
    }

    public async Task<TicketResponse> UpdateStatusAsync(
        string adminId, string id, TicketStatus newStatus, string? adminEmail)
    {
        var ticket = await _repository.GetByIdAsync(id)
            ?? throw new NotFoundException($"Ticket {id} was not found");

        if (!TicketStatusRules.AllowedFrom(ticket.Status).Contains(newStatus))
        {
            throw new CloudDesk.Api.Errors.InvalidStatusTransitionException(
                $"Ticket cannot move from {ticket.Status} to {newStatus}");
        }

        ticket.Status = newStatus;
        ticket.UpdatedAt = DateTime.UtcNow;
        ticket.StatusHistory.Add(new StatusHistoryEntry
        {
            Status = newStatus,
            ChangedBy = adminId,
            ChangedByEmail = adminEmail,
        });

        await _repository.UpdateAsync(ticket);
        return ToResponse(ticket);
    }
}