using System.Security.Claims;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;

public class TestUserStartupFilter : IStartupFilter
{
    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
        app.Use(async (ctx, nxt) =>
        {
            if (ctx.Request.Headers.TryGetValue("X-Test-Sub", out var sub))
            {
                var claims = new List<Claim> { new("sub", sub!) };
                if (ctx.Request.Headers.TryGetValue("X-Test-Groups", out var groups))
                    claims.Add(new Claim("cognito:groups", groups!));
                if (ctx.Request.Headers.TryGetValue("X-Test-Email", out var email))
                    claims.Add(new Claim("email", email!));
                ctx.User = new ClaimsPrincipal(new ClaimsIdentity(claims, "Test"));
            }
            await nxt();
        });
        next(app);
    };
}