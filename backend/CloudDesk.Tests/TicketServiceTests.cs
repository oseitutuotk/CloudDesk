using System.ComponentModel.DataAnnotations;
using CloudDesk.Api.Data;
using CloudDesk.Api.Dtos;
using CloudDesk.Api.Models;
using CloudDesk.Api.Services;

namespace CloudDesk.Tests;

public class TicketServiceTests
{
    private static TicketService CreateService() => new(new InMemoryTicketRepository());

    private static CreateTicketRequest ValidRequest() => new()
    {
        Title = "Cannot log in",
        Description = "I get an error on the login page",
        Category = TicketCategory.AccountIssues,
        Priority = TicketPriority.High,
    };

    [Fact]
    public async Task CreateAsync_NewTicketIsOpenWithInitialHistory()
    {
        var service = CreateService();

        var result = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");

        Assert.Equal(TicketStatus.Open, result.Status);
        Assert.Equal("user-1@example.com", result.CreatedByEmail);
        Assert.NotEmpty(result.AllowedTransitions);
        Assert.Single(result.StatusHistory);
        Assert.Equal(TicketStatus.Open, result.StatusHistory[0].Status);
        Assert.Equal("user-1", result.StatusHistory[0].ChangedBy);
        Assert.Equal("user-1@example.com", result.StatusHistory[0].ChangedByEmail);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsTicket_WhenOwnerAsksForIt()
    {
        var service = CreateService();
        var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");

        var result = await service.GetByIdAsync("user-1", created.Id);

        Assert.NotNull(result);
        Assert.Equal(created.Id, result.Id);
    }

    [Fact]
    public async Task GetByIdAsync_ThrowsNotFound_WhenTicketBelongsToAnotherUser()
    {
        var service = CreateService();
        var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");

        await Assert.ThrowsAsync<CloudDesk.Api.Errors.NotFoundException>(() =>
            service.GetByIdAsync("user-2", created.Id));
    }

    [Fact]
    public async Task GetByIdAsync_ThrowsNotFound_WhenTicketIsMissing()
    {
        var service = CreateService();

        await Assert.ThrowsAsync<CloudDesk.Api.Errors.NotFoundException>(() =>
            service.GetByIdAsync("missing", "user1"));
    }

    [Fact]
    public async Task GetMineAsync_ReturnsOnlyTheCallersTickets()
    {
        var service = CreateService();
        await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");
        await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");
        await service.CreateAsync("user-2", ValidRequest(), "user-2@example.com");

        var result = await service.GetMineAsync("user-1");

        Assert.Equal(2, result.Count);
    }

    [Fact]
    public void CreateTicketRequest_IsInvalid_WhenCategoryIsMissing()
    {
        var request = ValidRequest() with { Category = null };
        var results = new List<ValidationResult>();

        var isValid = Validator.TryValidateObject(
            request, new ValidationContext(request), results, validateAllProperties: true);

        Assert.False(isValid);
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(CreateTicketRequest.Category)));
    }

    [Fact]
public async Task UpdateStatusAsync_ValidTransition_UpdatesStatusAndAddsHistory()
{
    var service = CreateService();
    var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");

    var updated = await service.UpdateStatusAsync(
        "admin-1", created.Id, TicketStatus.InProgress, "admin@example.com");

    Assert.Equal(TicketStatus.InProgress, updated.Status);
    Assert.Equal(2, updated.StatusHistory.Count);
    Assert.Equal("admin-1", updated.StatusHistory[1].ChangedBy);
    Assert.Equal("admin@example.com", updated.StatusHistory[1].ChangedByEmail);
}

[Fact]
public async Task UpdateStatusAsync_InvalidTransition_Throws()
{
    var service = CreateService();
    var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");

    await Assert.ThrowsAsync<CloudDesk.Api.Errors.InvalidStatusTransitionException>(() =>
        service.UpdateStatusAsync(
            "admin-1", created.Id, TicketStatus.Resolved, "admin@example.com"));
}

[Fact]
public async Task UpdateStatusAsync_UnknownTicket_Throws()
{
    var service = CreateService();

    await Assert.ThrowsAsync<CloudDesk.Api.Errors.NotFoundException>(() =>
        service.UpdateStatusAsync(
            "admin-1", "does-not-exist", TicketStatus.InProgress, "admin@example.com"));
}

[Theory]
[InlineData(TicketStatus.Open)]
[InlineData(TicketStatus.InProgress)]
[InlineData(TicketStatus.Resolved)]
public async Task UpdateStatusAsync_ClosedTicketCannotMove(TicketStatus target)
{
    var service = CreateService();
    var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");
    await service.UpdateStatusAsync(
        "admin-1", created.Id, TicketStatus.Closed, "admin@example.com");

    await Assert.ThrowsAsync<CloudDesk.Api.Errors.InvalidStatusTransitionException>(() =>
        service.UpdateStatusAsync(
            "admin-1", created.Id, target, "admin@example.com"));
}

[Fact]
public async Task GetAllAsync_FiltersByStatus()
{
    var service = CreateService();
    var first = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");
    await service.CreateAsync("user-2", ValidRequest(), "user-2@example.com");
    await service.UpdateStatusAsync(
        "admin-1", first.Id, TicketStatus.InProgress, "admin@example.com");

    var result = await service.GetAllAsync(TicketStatus.InProgress, 10, null);

    Assert.Single(result.Items);
    Assert.Equal(first.Id, result.Items[0].Id);
}

[Fact]
public async Task GetAllAsync_PagesThroughResults()
{
    var service = CreateService();
    for (var i = 0; i < 3; i++)
    {
        await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");
    }

    var page1 = await service.GetAllAsync(null, 2, null);
    var page2 = await service.GetAllAsync(null, 2, page1.NextToken);

    Assert.Equal(2, page1.Items.Count);
    Assert.NotNull(page1.NextToken);
    Assert.Single(page2.Items);
    Assert.Null(page2.NextToken);
}

    // ---- Requester closes their own ticket ----

    [Fact]
    public async Task CloseAsync_OpenTicket_ClosesAndRecordsRequesterInHistory()
    {
        var service = CreateService();
        var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");

        var closed = await service.CloseAsync("user-1", created.Id, "user-1@example.com");

        Assert.Equal(TicketStatus.Closed, closed.Status);
        Assert.False(closed.RequesterCanClose);
        Assert.Empty(closed.AllowedTransitions);
        Assert.Equal(2, closed.StatusHistory.Count);
        Assert.Equal(TicketStatus.Closed, closed.StatusHistory[1].Status);
        Assert.Equal("user-1", closed.StatusHistory[1].ChangedBy);
        Assert.Equal("user-1@example.com", closed.StatusHistory[1].ChangedByEmail);
    }

    [Fact]
    public async Task CloseAsync_ResolvedTicket_Closes()
    {
        var service = CreateService();
        var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");
        await service.UpdateStatusAsync("admin-1", created.Id, TicketStatus.InProgress, "admin@example.com");
        await service.UpdateStatusAsync("admin-1", created.Id, TicketStatus.Resolved, "admin@example.com");

        var closed = await service.CloseAsync("user-1", created.Id, "user-1@example.com");

        Assert.Equal(TicketStatus.Closed, closed.Status);
    }

    [Fact]
    public async Task CloseAsync_InProgressTicket_Throws()
    {
        var service = CreateService();
        var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");
        await service.UpdateStatusAsync("admin-1", created.Id, TicketStatus.InProgress, "admin@example.com");

        await Assert.ThrowsAsync<CloudDesk.Api.Errors.InvalidStatusTransitionException>(() =>
            service.CloseAsync("user-1", created.Id, "user-1@example.com"));
    }

    [Fact]
    public async Task CloseAsync_AlreadyClosedTicket_Throws()
    {
        var service = CreateService();
        var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");
        await service.CloseAsync("user-1", created.Id, "user-1@example.com");

        await Assert.ThrowsAsync<CloudDesk.Api.Errors.InvalidStatusTransitionException>(() =>
            service.CloseAsync("user-1", created.Id, "user-1@example.com"));
    }

    [Fact]
    public async Task CloseAsync_AnotherUsersTicket_ThrowsNotFound()
    {
        var service = CreateService();
        var created = await service.CreateAsync("user-1", ValidRequest(), "user-1@example.com");

        await Assert.ThrowsAsync<CloudDesk.Api.Errors.NotFoundException>(() =>
            service.CloseAsync("user-2", created.Id, "user-2@example.com"));
    }

    [Theory]
    [InlineData(TicketStatus.Open, true)]
    [InlineData(TicketStatus.InProgress, false)]
    [InlineData(TicketStatus.Resolved, true)]
    [InlineData(TicketStatus.Closed, false)]
    public void RequesterCanClose_OnlyOpenOrResolved(TicketStatus status, bool expected) =>
        Assert.Equal(expected, TicketStatusRules.RequesterCanClose(status));
}
