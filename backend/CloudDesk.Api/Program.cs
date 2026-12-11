using Amazon.DynamoDBv2;
using Amazon.Lambda.AspNetCoreServer.Hosting;
using CloudDesk.Api.Auth;
using CloudDesk.Api.Data;
using CloudDesk.Api.Errors;
using CloudDesk.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Scalar.AspNetCore;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services
    .AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddAuthorization(o =>
    o.AddPolicy("Admin", p => p.RequireAssertion(ctx => ctx.User.IsAdmin())));
builder.Services.AddSingleton<IAuthorizationMiddlewareResultHandler, StatusCodeAuthResultHandler>();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ApiExceptionHandler>();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

var tableName = builder.Configuration["TICKETS_TABLE_NAME"];

if (string.IsNullOrWhiteSpace(tableName))
{
    // Local development without AWS: keep using memory.
    builder.Services.AddSingleton<ITicketRepository, InMemoryTicketRepository>();
}
else
{
    builder.Services.AddSingleton<IAmazonDynamoDB>(_ => new AmazonDynamoDBClient());
    builder.Services.AddSingleton<ITicketRepository>(sp =>
        new DynamoDbTicketRepository(sp.GetRequiredService<IAmazonDynamoDB>(), tableName));
}

builder.Services.AddScoped<ITicketService, TicketService>();

builder.Services.AddAWSLambdaHosting(LambdaEventSource.HttpApi);

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseExceptionHandler();
app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();

public partial class Program { }
