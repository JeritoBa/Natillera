using Natillera.Backend.Application.Users;

namespace Natillera.Backend.Tests.Application;

public class SavingsReturnTests
{
    [Theory]
    [InlineData(0)]
    [InlineData(-10)]
    public void Percent_NoPaidFees_ReturnsNull_DASH16(int paidFees) =>
        Assert.Null(SavingsReturn.Percent(paidFees, 5000m));

    [Fact]
    public void Percent_EarningsOverPaidFees_DASH16() =>
        Assert.Equal(10.00m, SavingsReturn.Percent(400000m, 40000m));

    [Fact]
    public void Percent_RoundsHalfAwayFromZero_DASH16()
    {
        Assert.Equal(0.13m, SavingsReturn.Percent(80000m, 100m));   // 0.125 -> 0.13 (banker's would give 0.12)
        Assert.Equal(33.33m, SavingsReturn.Percent(3m, 1m));
    }

    [Fact]
    public void Percent_ZeroEarnings_ReturnsZero_DASH16() =>
        Assert.Equal(0m, SavingsReturn.Percent(120000m, 0m));
}
