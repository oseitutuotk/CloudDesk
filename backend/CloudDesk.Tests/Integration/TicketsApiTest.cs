using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

public class TicketsApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private HttpClient Client(string? sub = null, string? groups = null)
    {
        var c = factory.CreateClient();
        if (sub is not null) c.DefaultRequestHeaders.Add("X-Test-Sub", sub);
        if (groups is not null) c.DefaultRequestHeaders.Add("X-Test-Groups", groups);
        return c;
    }

    private async Task<string> CreateTicket(HttpClient c)
    {
        var res = await c.PostAsJsonAsync("/api/tickets", new
        {
            title = "Test",
            description = "Test description",
            category = "TechnicalSupport",
            priority = "Low"
        });
        res.EnsureSuccessStatusCode();
        return (await res.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetString()!;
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
        var id = await CreateTicket(Client("u1"));
        Assert.Equal(HttpStatusCode.NotFound, (await Client("u2").GetAsync($"/api/tickets/{id}")).StatusCode);
    }

    [Fact]
    public async Task Admin_GarbageToken_Returns400() =>
        Assert.Equal(HttpStatusCode.BadRequest,
            (await Client("a1", "[admin]").GetAsync("/api/admin/tickets?nextToken=garbage")).StatusCode);

    [Fact]
    public async Task Admin_InvalidTransition_Returns409()
    {
        var id = await CreateTicket(Client("u1"));
        var res = await Client("a1", "[admin]").PatchAsJsonAsync(
            $"/api/admin/tickets/{id}/status", new { status = "Open" });
        Assert.Equal(HttpStatusCode.Conflict, res.StatusCode);
    }
}