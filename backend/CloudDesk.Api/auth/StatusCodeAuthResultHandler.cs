using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Policy;

namespace CloudDesk.Api.Auth;

public class StatusCodeAuthResultHandler : IAuthorizationMiddlewareResultHandler
{
    public Task HandleAsync(RequestDelegate next, HttpContext context,
        AuthorizationPolicy policy, PolicyAuthorizationResult result)
    {
        if (result.Challenged) { context.Response.StatusCode = 401; return Task.CompletedTask; }
        if (result.Forbidden)  { context.Response.StatusCode = 403; return Task.CompletedTask; }
        return next(context);
    }
}