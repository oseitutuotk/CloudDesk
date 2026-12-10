using System;
using CloudDesk.Api.Models;

namespace CloudDesk.Api.Services;

public class TicketNotFoundException(string id)
    : Exception($"Ticket {id} was not found");

public class InvalidStatusTransitionException(TicketStatus from, TicketStatus to)
    : Exception($"Ticket cannot move from {from} to {to}");

public class InvalidPageTokenException() : Exception("The page token is invalid.");

