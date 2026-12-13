namespace Natillera.Backend.Application.Users;

/// <summary>DASH-16: period-to-date return of a member's paid fees (not annualized).</summary>
public static class SavingsReturn
{
    /// <summary>(earnings / paid fees) x 100, 2 decimals, half away from zero; null when there are no paid fees.</summary>
    public static decimal? Percent(decimal paidFees, decimal earnings) =>
        paidFees <= 0m ? null : Math.Round(earnings / paidFees * 100m, 2, MidpointRounding.AwayFromZero);
}
