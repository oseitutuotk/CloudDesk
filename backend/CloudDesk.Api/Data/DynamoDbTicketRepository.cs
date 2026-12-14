using System.Globalization;
using System.Text.Json;
using Amazon.DynamoDBv2;
using Amazon.DynamoDBv2.Model;
using CloudDesk.Api.Models;
using CloudDesk.Api.Services;

namespace CloudDesk.Api.Data;

public class DynamoDbTicketRepository : ITicketRepository
{
    private static readonly string[] KeyAttributes = ["ticketId", "userId", "status", "createdAt"];

    private readonly IAmazonDynamoDB _client;
    private readonly string _tableName;

    public DynamoDbTicketRepository(IAmazonDynamoDB client, string tableName)
    {
        _client = client;
        _tableName = tableName;
    }

    public async Task AddAsync(Ticket ticket)
    {
        await _client.PutItemAsync(new PutItemRequest
        {
            TableName = _tableName,
            Item = ToItem(ticket),
            ConditionExpression = "attribute_not_exists(ticketId)",
        });
    }

    public async Task UpdateAsync(Ticket ticket)
    {
        await _client.PutItemAsync(new PutItemRequest
        {
            TableName = _tableName,
            Item = ToItem(ticket),
            ConditionExpression = "attribute_exists(ticketId)",
        });
    }

    public async Task<Ticket?> GetByIdAsync(string id)
    {
        var response = await _client.GetItemAsync(new GetItemRequest
        {
            TableName = _tableName,
            Key = new Dictionary<string, AttributeValue> { ["ticketId"] = new() { S = id } },
        });

        return response.Item is { Count: > 0 } ? FromItem(response.Item) : null;
    }

    public async Task<List<Ticket>> GetByUserAsync(string userId)
    {
        var tickets = new List<Ticket>();
        Dictionary<string, AttributeValue>? startKey = null;

        do
        {
            var response = await _client.QueryAsync(new QueryRequest
            {
                TableName = _tableName,
                IndexName = "UserIdIndex",
                KeyConditionExpression = "userId = :u",
                ExpressionAttributeValues = new() { [":u"] = new AttributeValue { S = userId } },
                ScanIndexForward = false, // newest first
                ExclusiveStartKey = startKey,
            });

            tickets.AddRange((response.Items ?? []).Select(FromItem));
            startKey = response.LastEvaluatedKey is { Count: > 0 } ? response.LastEvaluatedKey : null;
        }
        while (startKey is not null);

        return tickets;
    }

    public async Task<(List<Ticket> Items, string? NextToken)> GetAllAsync(
        TicketStatus? status, int limit, string? nextToken)
    {
        var startKey = DecodeToken(nextToken);
        List<Dictionary<string, AttributeValue>> items;
        Dictionary<string, AttributeValue>? lastKey;

        if (status is not null)
        {
            var response = await _client.QueryAsync(new QueryRequest
            {
                TableName = _tableName,
                IndexName = "StatusIndex",
                KeyConditionExpression = "#s = :s",
                ExpressionAttributeNames = new() { ["#s"] = "status" }, // "status" is a reserved word
                ExpressionAttributeValues = new() { [":s"] = new AttributeValue { S = status.Value.ToString() } },
                ScanIndexForward = false,
                Limit = limit,
                ExclusiveStartKey = startKey,
            });
            items = response.Items ?? [];
            lastKey = response.LastEvaluatedKey;
        }
        else
        {
            var response = await _client.ScanAsync(new ScanRequest
            {
                TableName = _tableName,
                Limit = limit,
                ExclusiveStartKey = startKey,
            });
            items = response.Items ?? [];
            lastKey = response.LastEvaluatedKey;
        }

        return (items.Select(FromItem).ToList(), EncodeToken(lastKey));
    }

    // ---- Pagination tokens ----

    private static string? EncodeToken(Dictionary<string, AttributeValue>? key)
    {
        if (key is null || key.Count == 0) return null;
        var plain = key.ToDictionary(k => k.Key, k => k.Value.S ?? string.Empty);
        return Convert.ToBase64String(JsonSerializer.SerializeToUtf8Bytes(plain));
    }

    private static Dictionary<string, AttributeValue>? DecodeToken(string? token)
    {
        if (string.IsNullOrEmpty(token)) return null;

        try
        {
            var plain = JsonSerializer.Deserialize<Dictionary<string, string>>(Convert.FromBase64String(token));
            if (plain is null || plain.Keys.Any(k => !KeyAttributes.Contains(k)))
            {
                throw new InvalidPageTokenException();
            }
            return plain.ToDictionary(k => k.Key, k => new AttributeValue { S = k.Value });
        }
        catch (Exception ex) when (ex is FormatException or JsonException)
        {
            throw new InvalidPageTokenException();
        }
    }

    // ---- Mapping between Ticket and DynamoDB items ----

    private static Dictionary<string, AttributeValue> ToItem(Ticket t) => new()
    {
        ["ticketId"] = new() { S = t.Id },
        ["userId"] = new() { S = t.UserId },
        ["createdByEmail"] = new() { S = t.CreatedByEmail ?? string.Empty },
        ["title"] = new() { S = t.Title },
        ["description"] = new() { S = t.Description },
        ["category"] = new() { S = t.Category.ToString() },
        ["priority"] = new() { S = t.Priority.ToString() },
        ["status"] = new() { S = t.Status.ToString() },
        ["createdAt"] = new() { S = Format(t.CreatedAt) },
        ["updatedAt"] = new() { S = Format(t.UpdatedAt) },
        ["statusHistory"] = new()
        {
            L = t.StatusHistory.Select(h => new AttributeValue
            {
                M = new Dictionary<string, AttributeValue>
                {
                    ["status"] = new() { S = h.Status.ToString() },
                    ["changedAt"] = new() { S = Format(h.ChangedAt) },
                    ["changedBy"] = new() { S = h.ChangedBy },
                    ["changedByEmail"] = new() { S = h.ChangedByEmail ?? string.Empty },
                },
            }).ToList(),
        },
    };

    private static Ticket FromItem(Dictionary<string, AttributeValue> item) => new()
    {
        Id = Str(item, "ticketId"),
        UserId = Str(item, "userId"),
        CreatedByEmail = StrOrNull(item, "createdByEmail"),
        Title = Str(item, "title"),
        Description = Str(item, "description"),
        Category = Enum.Parse<TicketCategory>(Str(item, "category")),
        Priority = Enum.Parse<TicketPriority>(Str(item, "priority")),
        Status = Enum.Parse<TicketStatus>(Str(item, "status")),
        CreatedAt = Parse(Str(item, "createdAt")),
        UpdatedAt = Parse(Str(item, "updatedAt")),
        StatusHistory = (item["statusHistory"].L ?? []).Select(h => new StatusHistoryEntry
        {
            Status = Enum.Parse<TicketStatus>(Str(h.M, "status")),
            ChangedAt = Parse(Str(h.M, "changedAt")),
            ChangedBy = Str(h.M, "changedBy"),
            ChangedByEmail = StrOrNull(h.M, "changedByEmail"),
        }).ToList(),
    };

    private static string Str(Dictionary<string, AttributeValue> map, string key) =>
        map[key].S ?? string.Empty;

    private static string? StrOrNull(Dictionary<string, AttributeValue> map, string key) =>
        map.TryGetValue(key, out var value) && !string.IsNullOrEmpty(value.S)
            ? value.S
            : null;

    private static string Format(DateTime value) =>
        value.ToUniversalTime().ToString("O", CultureInfo.InvariantCulture);

    private static DateTime Parse(string value) =>
        DateTime.Parse(value, CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind);
}