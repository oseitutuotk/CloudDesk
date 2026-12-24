using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

public class TicketsApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private HttpClient Client(string? sub = null, string? groups = null, string? email = null)
    {
        var c = factory.CreateClient();
        if (sub is not null) c.DefaultRequestHeaders.Add("X-Test-Sub", sub);
        if (groups is not null) c.DefaultRequestHeaders.Add("X-Test-Groups", groups);
        if (email is not null) c.DefaultRequestHeaders.Add("X-Test-Email", email);
        return c;
    }

    private async Task<JsonElement> CreateTicket(HttpClient c)
    {
        var res = await c.PostAsJsonAsync("/api/tickets", new
        {
            title = "Test",
            description = "Test description",
            category = "TechnicalSupport",
            priority = "Low"
        });
        res.EnsureSuccessStatusCode();
        return await res.Content.ReadFromJsonAsync<JsonElement>();
    }

    [Fact]
    public async Task NoUser_Returns401() =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await Client().GetAsync("/api/tickets")).StatusCode);

    [Fact]
    public async Task NonAdmin_OnAdminEndpoint_Returns403() =>
        Assert.Equal(HttpStatusCode.Forbidden, (await Client("u1").GetAsync("/api/admin/tickets")).StatusCode);

    [Fact]
    public async Task OtherUsersTicket_Returns404()
    {
        var id = (await CreateTicket(Client("u1"))).GetProperty("id").GetString()!;
        Assert.Equal(HttpStatusCode.NotFound, (await Client("u2").GetAsync($"/api/tickets/{id}")).StatusCode);
    }

    [Fact]
    public async Task Admin_GarbageToken_Returns400() =>
        Assert.Equal(HttpStatusCode.BadRequest,
            (await Client("a1", "[admin]").GetAsync("/api/admin/tickets?nextToken=garbage")).StatusCode);

    [Fact]
    public async Task Admin_InvalidTransition_Returns409()
    {
        var id = (await CreateTicket(Client("u1"))).GetProperty("id").GetString()!;
        var res = await Client("a1", "[admin]").PatchAsJsonAsync(
            $"/api/admin/tickets/{id}/status", new { status = "Open" });
        Assert.Equal(HttpStatusCode.Conflict, res.StatusCode);
    }

    [Fact]
    public async Task Admin_CanGetAnotherUsersTicket()
    {
        var id = (await CreateTicket(Client("u1"))).GetProperty("id").GetString()!;

        var res = await Client("a1", "[admin]").GetAsync($"/api/admin/tickets/{id}");

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
    }

    [Fact]
    public async Task DemoAdmin_GetsMaskedRequesterAndHistoryEmails()
    {
        var requester = Client("u1", email: "requester@example.com");
        var id = (await CreateTicket(requester)).GetProperty("id").GetString()!;

        var res = await Client("demo1", "[demo-admin]").GetAsync($"/api/admin/tickets/{id}");

        res.EnsureSuccessStatusCode();
        var ticket = await res.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("r***@example.com", ticket.GetProperty("createdByEmail").GetString());
        Assert.Equal("r***@example.com",
            ticket.GetProperty("statusHistory")[0].GetProperty("changedByEmail").GetString());
    }

    [Fact]
    public async Task RealAdmin_GetsFullRequesterAndHistoryEmails()
    {
        var requester = Client("u1", email: "requester@example.com");
        var id = (await CreateTicket(requester)).GetProperty("id").GetString()!;

        var res = await Client("a1", "[admin]").GetAsync($"/api/admin/tickets/{id}");

        res.EnsureSuccessStatusCode();
        var ticket = await res.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("requester@example.com", ticket.GetProperty("createdByEmail").GetString());
        Assert.Equal("requester@example.com",
            ticket.GetProperty("statusHistory")[0].GetProperty("changedByEmail").GetString());
    }

    [Fact]
    public async Task NormalUser_CannotGetAdminTicketById()
    {
        var id = (await CreateTicket(Client("u1"))).GetProperty("id").GetString()!;

        var res = await Client("u2").GetAsync($"/api/admin/tickets/{id}");

        Assert.Equal(HttpStatusCode.Forbidden, res.StatusCode);
    }

    [Fact]
    public async Task CreateTicket_CarriesRequesterEmailAndAllowedTransitions()
    {
        var created = await CreateTicket(Client("u1", email: "u1@example.com"));

        Assert.Equal("u1@example.com", created.GetProperty("createdByEmail").GetString());
        Assert.True(created.GetProperty("allowedTransitions").GetArrayLength() > 0);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(121)]
    public async Task CreateTicket_InvalidTitle_Returns400(int titleLength)
    {
        var res = await Client("u1").PostAsJsonAsync("/api/tickets", new
        {
            title = new string('A', titleLength),
            description = "Test description",
            category = "TechnicalSupport",
            priority = "Low"
        });

        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    // ---- POST /api/tickets/{id}/close ----

    [Fact]
    public async Task Owner_CanCloseOpenTicket()
    {
        var owner = Client("u1", email: "u1@example.com");
        var created = await CreateTicket(owner);
        Assert.True(created.GetProperty("requesterCanClose").GetBoolean());
        var id = created.GetProperty("id").GetString()!;

        var res = await owner.PostAsync($"/api/tickets/{id}/close", null);

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        var body = await res.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Closed", body.GetProperty("status").GetString());
        Assert.False(body.GetProperty("requesterCanClose").GetBoolean());
    }

    [Fact]
    public async Task OtherUser_CannotCloseTicket_Returns404()
    {
        var id = (await CreateTicket(Client("u1"))).GetProperty("id").GetString()!;

        var res = await Client("u2").PostAsync($"/api/tickets/{id}/close", null);

        Assert.Equal(HttpStatusCode.NotFound, res.StatusCode);
    }

    [Fact]
    public async Task NoUser_CannotCloseTicket_Returns401()
    {
        var id = (await CreateTicket(Client("u1"))).GetProperty("id").GetString()!;

        Assert.Equal(HttpStatusCode.Unauthorized, (await Client().PostAsync($"/api/tickets/{id}/close", null)).StatusCode);
    }

    [Fact]
    public async Task Owner_CannotCloseInProgressTicket_Returns409()
    {
        var owner = Client("u1");
        var id = (await CreateTicket(owner)).GetProperty("id").GetString()!;
        (await Client("a1", "[admin]").PatchAsJsonAsync(
            $"/api/admin/tickets/{id}/status", new { status = "InProgress" })).EnsureSuccessStatusCode();

        var res = await owner.PostAsync($"/api/tickets/{id}/close", null);

        Assert.Equal(HttpStatusCode.Conflict, res.StatusCode);
    }
}
