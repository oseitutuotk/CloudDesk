using CloudDesk.Api.Auth;
using CloudDesk.Api.Dtos;
using CloudDesk.Api.Models;
using CloudDesk.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CloudDesk.Api.Controllers;

[ApiController]
[Route("api/admin/tickets")]
[Authorize(Policy = "Admin")]
public class AdminTicketsController : ControllerBase
{
    private readonly ITicketService _service;

    public AdminTicketsController(ITicketService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> List(
        [FromQuery] TicketStatus? status,
        [FromQuery] int limit = 20,
        [FromQuery] string? nextToken = null)
    {
        limit = Math.Clamp(limit, 1, 50);
        var response = await _service.GetAllAsync(status, limit, nextToken);
        if (User.IsDemoAdmin())
        {
            response = response with { Items = response.Items.Select(MaskTicket).ToList() };
        }
        return Ok(response);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> Get(string id)
    {
        var ticket = await _service.GetByIdForAdminAsync(id);
        return Ok(User.IsDemoAdmin() ? MaskTicket(ticket) : ticket);
    }

    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, UpdateStatusRequest request)
    {
        var ticket = await _service.UpdateStatusAsync(
            User.GetUserId()!,
            id,
            request.Status,
            User.GetEmail());
        return Ok(User.IsDemoAdmin() ? MaskTicket(ticket) : ticket);
    }

    private static TicketResponse MaskTicket(TicketResponse ticket) =>
        ticket with
        {
            CreatedByEmail = EmailMasker.Mask(ticket.CreatedByEmail),
            StatusHistory = ticket.StatusHistory
                .Select(entry => new StatusHistoryEntry
                {
                    Status = entry.Status,
                    ChangedAt = entry.ChangedAt,
                    ChangedBy = entry.ChangedBy,
                    ChangedByEmail = EmailMasker.Mask(entry.ChangedByEmail)
                })
                .ToList()
        };
}
