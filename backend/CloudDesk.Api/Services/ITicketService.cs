using System;
using CloudDesk.Api.Dtos;
using CloudDesk.Api.Models;

namespace CloudDesk.Api.Services;

public interface ITicketService
{
    Task<TicketResponse> CreateAsync(
        string userId, CreateTicketRequest request, string? userEmail);

    Task<List<TicketResponse>> GetMineAsync(string userId);

    Task<TicketResponse?> GetByIdAsync(string userId, string id);

    Task<PagedResponse<TicketResponse>> GetAllAsync(TicketStatus? status, int limit, string? nextToken);
    Task<TicketResponse> GetByIdForAdminAsync(string id);
    Task<TicketResponse> CloseAsync(string userId, string id, string? userEmail);
    Task<TicketResponse> UpdateStatusAsync(
        string adminId, string id, TicketStatus newStatus, string? adminEmail);
}
