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

        var result = await service.CreateAsync("user-1", ValidRequest());

        Assert.Equal(TicketStatus.Open, result.Status);
        Assert.Single(result.StatusHistory);
        Assert.Equal(TicketStatus.Open, result.StatusHistory[0].Status);
        Assert.Equal("user-1", result.StatusHistory[0].ChangedBy);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsTicket_WhenOwnerAsksForIt()
    {
        var service = CreateService();
        var created = await service.CreateAsync("user-1", ValidRequest());

        var result = await service.GetByIdAsync("user-1", created.Id);

        Assert.NotNull(result);
        Assert.Equal(created.Id, result.Id);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNull_WhenTicketBelongsToAnotherUser()
    {
        var service = CreateService();
        var created = await service.CreateAsync("user-1", ValidRequest());

        var result = await service.GetByIdAsync("user-2", created.Id);

        Assert.Null(result);
    }

    [Fact]
    public async Task GetMineAsync_ReturnsOnlyTheCallersTickets()
    {
        var service = CreateService();
        await service.CreateAsync("user-1", ValidRequest());
        await service.CreateAsync("user-1", ValidRequest());
        await service.CreateAsync("user-2", ValidRequest());

        var result = await service.GetMineAsync("user-1");

        Assert.Equal(2, result.Count);
    }

    [Fact]
    public void CreateTicketRequest_IsInvalid_WhenCategoryIsMissing()
    {
        var request = ValidRequest();
        request.Category = null;
        var results = new List<ValidationResult>();

        var isValid = Validator.TryValidateObject(
            request, new ValidationContext(request), results, validateAllProperties: true);

        Assert.False(isValid);
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(CreateTicketRequest.Category)));
    }
}