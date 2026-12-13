using Microsoft.EntityFrameworkCore;
using Natillera.Backend.Application.Transactions;
using Natillera.Backend.Application.Users;
using Natillera.Backend.Domain.Enums;

namespace Natillera.Backend.Infrastructure.Persistence.Repositories;

public sealed class MemberDetailRepository(NatilleraDbContext dbContext) : IMemberDetailRepository
{
    public async Task<MemberDetailData?> GetDetailAsync(Guid memberId, Guid savingPeriodId, CancellationToken cancellationToken = default)
    {
        var member = await dbContext.Users.AsNoTracking()
            .Where(user => user.Id == memberId && user.Role == UserRole.Member)
            .Select(user => new MemberInfoResponse(user.Id, user.FirstName, user.LastName, user.Email, user.Phone,
                user.Role, user.IsActive, user.CreatedAt, user.UpdatedAt))
            .FirstOrDefaultAsync(cancellationToken);
        if (member is null) return null;

        var paidFees = dbContext.MonthlyPayments.AsNoTracking()
            .Where(payment => payment.SavingPeriodId == savingPeriodId && payment.UserId == memberId && payment.Status == PaymentStatus.Paid);

        var savings = await paidFees
            .Select(payment => (decimal?)payment.Amount)
            .SumAsync(cancellationToken) ?? 0m;

        var paidFeesCount = await paidFees.CountAsync(cancellationToken); // DASH-15

        var activityEarnings = await dbContext.ActivityAssignments.AsNoTracking()
            .Where(assignment => assignment.Activity.SavingPeriodId == savingPeriodId && assignment.UserId == memberId && assignment.Status != AssignmentStatus.Cancelled)
            .Select(assignment => (decimal?)(assignment.QuantityAssigned * (assignment.Activity.UnitSalePrice - assignment.Activity.UnitCost)))
            .SumAsync(cancellationToken) ?? 0m;

        var sharedInterestPool = InterestPool.Net(await SharedInterestPoolQuery.RawAsync(dbContext, savingPeriodId, cancellationToken)); // DASH-12

        // PER-07: members have no period, the interest share is divided among those active today.
        var activeMembersCount = await dbContext.Users.AsNoTracking()
            .CountAsync(user => user.IsActive && user.Role == UserRole.Member, cancellationToken);

        var pendingPayments = await dbContext.MonthlyPayments.AsNoTracking()
            .Where(payment => payment.SavingPeriodId == savingPeriodId && payment.UserId == memberId && payment.Status == PaymentStatus.Pending)
            .OrderBy(payment => payment.SavingPeriod.Year).ThenBy(payment => payment.Month).ThenBy(payment => payment.CreatedAt)
            .Select(payment => new MemberPendingPaymentResponse(payment.Id, payment.SavingPeriod.Year, payment.Month, payment.Amount,
                payment.Status, payment.CreatedAt, payment.TransactionId))
            .ToArrayAsync(cancellationToken);

        // Same linkage criteria as DashboardRepository.GetMemberSummaryAsync.
        var userTransactionIds = dbContext.MonthlyPayments.Where(payment => payment.UserId == memberId && payment.TransactionId != null).Select(payment => payment.TransactionId!.Value)
            .Union(dbContext.Loans.Where(loan => loan.BorrowerId == memberId).Select(loan => loan.TransactionId))
            .Union(dbContext.LoanPayments.Where(payment => payment.Loan.BorrowerId == memberId).Select(payment => payment.TransactionId))
            .Union(dbContext.Performances.Where(performance => performance.Loan.BorrowerId == memberId && performance.TransactionId != null).Select(performance => performance.TransactionId!.Value))
            .Union(dbContext.ActivityAssignments.Where(assignment => assignment.UserId == memberId && assignment.TransactionId != null).Select(assignment => assignment.TransactionId!.Value));

        var transactions = await dbContext.Transactions.AsNoTracking()
            .Where(transaction => transaction.SavingPeriodId == savingPeriodId && userTransactionIds.Contains(transaction.Id) && !transaction.IsCancelled)
            .OrderBy(transaction => transaction.OccurredAt)
            .Select(transaction => new MemberTransactionResponse(transaction.Id, transaction.Amount, transaction.Direction,
                transaction.Type, transaction.OccurredAt, transaction.Description))
            .ToArrayAsync(cancellationToken);

        return new MemberDetailData(member, savings, paidFeesCount, activityEarnings, sharedInterestPool, activeMembersCount,
            pendingPayments, transactions);
    }
}
