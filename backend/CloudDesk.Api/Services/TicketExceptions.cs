using System;

namespace CloudDesk.Api.Services;

public class TicketNotFoundException(string id)
    : Exception($"Ticket {id} was not found");

public class InvalidPageTokenException() : Exception("The page token is invalid.");

