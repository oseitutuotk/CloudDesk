using System;
using CloudDesk.Api.Dtos;

namespace CloudDesk.Api.Services;

public interface ITicketService
{
    Task<TicketResponse> CreateAsync(string Id, CreateTicketRequest request);

    Task<List<TicketResponse>> GetMineAsync(string Id);

    Task<TicketResponse?> GetByIdAsync (string userId, string id);
}
