using System.Security.Claims;

namespace CloudDesk.Api.Auth;

public static class ClaimsPrincipalExtensions
{
    public static string? GetUserId(this ClaimsPrincipal user) =>
        user.FindFirst("sub")?.Value;

    public static string? GetEmail(this ClaimsPrincipal user) =>
        user.FindFirst("email")?.Value;

    public static IReadOnlyList<string> GetGroups(this ClaimsPrincipal user) =>
        user.FindAll("cognito:groups")
            .SelectMany(c => c.Value.Trim('[', ']')
                .Split([' ', ','], StringSplitOptions.RemoveEmptyEntries))
            .ToList();

    public static bool IsAdmin(this ClaimsPrincipal user)
    {
        var groups = user.GetGroups();
        return groups.Contains("admin") || groups.Contains("demo-admin");
    }

    public static bool IsDemoAdmin(this ClaimsPrincipal user)
    {
        var groups = user.GetGroups();
        return groups.Contains("demo-admin") && !groups.Contains("admin");
    }
}