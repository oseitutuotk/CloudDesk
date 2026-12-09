using System;
using CloudDesk.Api.Dtos;

namespace CloudDesk.Api.Services;

public interface ITicketService
{
    Task<TicketResponse> CreateAsync(string userId, CreateTicketRequest request);

    Task<List<TicketResponse>> GetMineAsync(string userId);

    Task<TicketResponse?> GetByIdAsync(string userId, string id);
}
