using System;

namespace CloudDesk.Api.Models;

public class TicketEnums
{
    public enum TicketStatus { Open, InProgress, Resolved, Closed }

    public enum TicketPriority { Low, Medium, High }

    public enum TicketCategory { TechnicalSupport, AccountIssues, SoftwareIssues, GeneralInquiry }
}
