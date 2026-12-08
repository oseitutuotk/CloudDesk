using CloudDesk.Api.Data;
using CloudDesk.Api.Dtos;
using CloudDesk.Api.Models;
using static CloudDesk.Api.Models.TicketEnums;

namespace CloudDesk.Api.Services;

public class TicketService : ITicketService
{
    private readonly ITicketRepository _repository;

    public TicketService(ITicketRepository repository)
    {
        _repository = repository;
    }

    public async Task<TicketResponse> CreateAsync(string userId, CreateTicketRequest request)
    {
        var ticket = new Ticket
        {
            UserId = userId,
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Category = request.Category!.Value,
            Priority = request.Priority!.Value,
        };

        ticket.StatusHistory.Add(new StatusHistoryEntry
        {
            Status = TicketStatus.Open,
            ChangedBy = userId,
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
            return null;
        }

        return ToResponse(ticket);
    }

    private static TicketResponse ToResponse(Ticket t) =>
        new(t.Id, t.Title, t.Description, t.Category, t.Priority,
            t.Status, t.CreatedAt, t.UpdatedAt, t.StatusHistory);
}