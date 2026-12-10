namespace CloudDesk.Api.Dtos;

public record PagedResponse<T>(List<T> Items, string? NextToken);