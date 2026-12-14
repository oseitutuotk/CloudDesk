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
        limit = Math.Clamp(limit, 1, 100);
        return Ok(await _service.GetAllAsync(status, limit, nextToken));
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> Get(string id) =>
        Ok(await _service.GetByIdForAdminAsync(id));

    [HttpPatch("{id}/status")]
    public async Task<IActionResult> UpdateStatus(string id, UpdateStatusRequest request)
    {
        var ticket = await _service.UpdateStatusAsync(
            User.GetUserId()!,
            id,
            request.Status,
            User.GetEmail());
        return Ok(ticket);
    }
}
