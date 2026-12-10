using System.Security.Claims;

namespace CloudDesk.Api.Auth;

public static class ClaimsPrincipalExtensions
{
    public static string? GetUserId(this ClaimsPrincipal user) =>
        user.FindFirst("sub")?.Value;

    public static IReadOnlyList<string> GetGroups(this ClaimsPrincipal user) =>
        user.FindAll("cognito:groups")
            .SelectMany(c => c.Value.Trim('[', ']')
                .Split([' ', ','], StringSplitOptions.RemoveEmptyEntries))
            .ToList();

    public static bool IsAdmin(this ClaimsPrincipal user) =>
        user.GetGroups().Contains("admin");
}