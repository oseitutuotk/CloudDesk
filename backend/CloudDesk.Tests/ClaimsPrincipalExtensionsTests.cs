using System.Security.Claims;
using CloudDesk.Api.Auth;

namespace CloudDesk.Tests;

public class ClaimsPrincipalExtensionsTests
{
    [Fact]
    public void GetGroups_ReturnsAdmin_WhenAdminClaimIsPresent()
    {
        var principal = CreatePrincipal("[admin]");

        Assert.True(principal.IsAdmin());
    }

    [Fact]
    public void DemoAdmin_IsAdminButNotRealAdmin()
    {
        var principal = CreatePrincipal("[demo-admin]");

        Assert.True(principal.IsAdmin());
        Assert.True(principal.IsDemoAdmin());
        Assert.False(CreatePrincipal("[admin]").IsDemoAdmin());
    }

    [Fact]
    public void GetGroups_ReturnsTwoGroups_WhenAdminAndSupportClaimsArePresent()
    {
        var principal = CreatePrincipal("[admin support]");

        Assert.Equal(["admin", "support"], principal.GetGroups());
    }

    [Fact]
    public void GetGroups_ReturnsEmptyListAndNotAdmin_WhenClaimIsMissing()
    {
        var principal = new ClaimsPrincipal(new ClaimsIdentity());

        Assert.Empty(principal.GetGroups());
        Assert.False(principal.IsAdmin());
    }

    private static ClaimsPrincipal CreatePrincipal(string groups) =>
        new(new ClaimsIdentity(
            [new Claim("cognito:groups", groups)],
            "test"));
}
