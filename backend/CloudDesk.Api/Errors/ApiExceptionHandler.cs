using Microsoft.AspNetCore.Diagnostics;
using CloudDesk.Api.Services;

namespace CloudDesk.Api.Errors;

public class ApiExceptionHandler(IProblemDetailsService problemDetails,
    ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception ex, CancellationToken ct)
    {
        var (status, title) = ex switch
        {
            NotFoundException => (404, "Not found"),
            InvalidStatusTransitionException => (409, "Invalid status transition"),
            InvalidPageTokenException => (400, "Invalid page token"),
            _ => (500, "Server error")
        };

        if (status == 500) logger.LogError(ex, "Unhandled exception");

        context.Response.StatusCode = status;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            Exception = ex,
            ProblemDetails = { Status = status, Title = title,
                               Detail = status == 500 ? null : ex.Message }
        });
    }
}