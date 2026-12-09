using CloudDesk.Api.Dtos;
using CloudDesk.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace CloudDesk.Api.Controllers;

[ApiController]
[Route("api/tickets")]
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
        var created = await _service.CreateAsync(GetUserId(), request);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpGet]
    public async Task<ActionResult<List<TicketResponse>>> GetMine()
    {
        return Ok(await _service.GetMineAsync(GetUserId()));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<TicketResponse>> GetById(string id)
    {
        var ticket = await _service.GetByIdAsync(GetUserId(), id);
        return ticket is null ? NotFound() : Ok(ticket);
    }

    // TEMPORARY: stands in for the real user until Cognito is wired up.
    private string GetUserId() =>
        Request.Headers["X-Temp-User-Id"].FirstOrDefault() ?? "dev-user";
}