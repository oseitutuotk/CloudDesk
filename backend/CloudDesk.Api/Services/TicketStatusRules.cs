using CloudDesk.Api.Models;

namespace CloudDesk.Api.Services;

public static class TicketStatusRules
{
    private static readonly IReadOnlyList<TicketStatus> OpenTransitions =
        [TicketStatus.InProgress, TicketStatus.Closed];

    private static readonly IReadOnlyList<TicketStatus> InProgressTransitions =
        [TicketStatus.Resolved, TicketStatus.Open];

    private static readonly IReadOnlyList<TicketStatus> ResolvedTransitions =
        [TicketStatus.Closed, TicketStatus.InProgress];

    private static readonly IReadOnlyList<TicketStatus> ClosedTransitions = [];

    /// <summary>
    /// Whether the person who created a ticket may close it themselves:
    /// withdraw it while Open, or confirm the fix once Resolved. Not while an
    /// agent is working on it (InProgress), and Closed is final.
    /// </summary>
    public static bool RequesterCanClose(TicketStatus status) =>
        status is TicketStatus.Open or TicketStatus.Resolved;

    public static IReadOnlyList<TicketStatus> AllowedFrom(TicketStatus from) =>
        from switch
        {
            TicketStatus.Open => OpenTransitions,
            TicketStatus.InProgress => InProgressTransitions,
            TicketStatus.Resolved => ResolvedTransitions,
            TicketStatus.Closed => ClosedTransitions,
            _ => throw new ArgumentOutOfRangeException(nameof(from), from, null),
        };
}
