namespace CloudDesk.Api.Auth;

public static class EmailMasker
{
    public static string? Mask(string? email)
    {
        if (string.IsNullOrEmpty(email)) return email;
        var at = email.IndexOf('@');
        return at < 1 ? "***" : email[0] + "***" + email[at..];
    }
}
