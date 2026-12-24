using CloudDesk.Api.Auth;
using CloudDesk.Api.Dtos;
using CloudDesk.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CloudDesk.Api.Controllers;

[ApiController]
[Route("api/tickets")]
[Authorize]
public class TicketsController : ControllerBase
{
    private readonly ITicketService _service;

    public TicketsController(ITicketService service)
    {
        _service = service;
    }

    [HttpPost]
    public async Task<ActionResult<TicketResponse>> Create(CreateTicketRequest request)
    {
        var userId = User.GetUserId()!;
        var created = await _service.CreateAsync(userId, request, User.GetEmail());
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpGet]
    public async Task<ActionResult<List<TicketResponse>>> GetMine()
    {
        var userId = User.GetUserId()!;
        return Ok(await _service.GetMineAsync(userId));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<TicketResponse>> GetById(string id)
    {
        var userId = User.GetUserId()!;
        var ticket = await _service.GetByIdAsync(userId, id);
        return ticket is null ? NotFound() : Ok(ticket);
    }

    /// <summary>The creator closes their own ticket. Only while Open or Resolved; 409 otherwise.</summary>
    [HttpPost("{id}/close")]
    public async Task<ActionResult<TicketResponse>> Close(string id) =>
        Ok(await _service.CloseAsync(User.GetUserId()!, id, User.GetEmail()));

    [HttpGet("/api/me")]
    public IActionResult Me() =>
        Ok(new
        {
            userId = User.GetUserId(),
            email = User.GetEmail(),
            groups = User.GetGroups(),
            isAdmin = User.IsAdmin()
        });
}