namespace CloudDesk.Api.Errors;

public class NotFoundException(string message) : Exception(message);
public class InvalidStatusTransitionException(string message) : Exception(message);
public class InvalidPageTokenException(string message) : Exception(message);