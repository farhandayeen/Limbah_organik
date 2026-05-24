import { prisma } from './prisma';

// Get admin dashboard stats
export async function getAdminDashboardStats(bumdesId: string) {
  const totalMembers = await prisma.member.count({ where: { bumdesId } });
  const activemembers = await prisma.member.count({
    where: { bumdesId, isSuspended: false },
  });
  
  const totalDeposits = await prisma.wasteDeposit.aggregate({
    where: { bumdesId, status: 'verified' },
    _sum: { weight: true },
  });

  const pendingDeposits = await prisma.wasteDeposit.count({
    where: { bumdesId, status: 'pending' },
  });

  const totalPoints = await prisma.member.aggregate({
    where: { bumdesId },
    _sum: { totalPoints: true },
  });

  const pendingRewards = await prisma.rewardClaim.count({
    where: { member: { bumdesId }, status: 'pending' },
  });

  return {
    totalMembers,
    activemembers,
    totalWeight: totalDeposits._sum.weight || 0,
    pendingDeposits,
    totalPoints: totalPoints._sum.totalPoints || 0,
    pendingRewards,
  };
}

// Get pending deposits for verification
export async function getPendingDeposits(bumdesId: string, limit = 50, offset = 0) {
  return prisma.wasteDeposit.findMany({
    where: { bumdesId, status: 'pending' },
    include: {
      member: { include: { user: { select: { name: true, email: true } } } },
    },
    orderBy: { depositDate: 'desc' },
    take: limit,
    skip: offset,
  });
}

// Verify deposit
export async function verifyDeposit(
  depositId: string,
  approve: boolean,
  verifiedBy: string,
  bumdesId: string
) {
  if (approve) {
    const deposit = await prisma.wasteDeposit.findUnique({
      where: { id: depositId },
      include: { organization: true },
    });

    if (!deposit) throw new Error('Deposit not found');

    const pointsPerKg = deposit.organization?.pointsPerKg || 10;
    const pointsAwarded = Math.floor(deposit.weight * pointsPerKg);

    // Update deposit status
    const updated = await prisma.wasteDeposit.update({
      where: { id: depositId },
      data: {
        status: 'verified',
        verifiedBy,
        verifiedAt: new Date(),
        pointsAwarded,
      },
    });

    // Award points to member
    await prisma.pointsTransaction.create({
      data: {
        memberId: deposit.memberId,
        depositId,
        type: 'earned',
        amount: pointsAwarded,
        reason: `Setor sampah terverifikasi: ${deposit.weight}kg`,
        status: 'completed',
      },
    });

    // Update member points
    await prisma.member.update({
      where: { id: deposit.memberId },
      data: {
        totalPoints: { increment: pointsAwarded },
        availablePoints: { increment: pointsAwarded },
      },
    });

    return updated;
  } else {
    return prisma.wasteDeposit.update({
      where: { id: depositId },
      data: { status: 'rejected', verifiedBy, verifiedAt: new Date() },
    });
  }
}

// Get all members
export async function getAllMembers(bumdesId: string, limit = 50, offset = 0) {
  return prisma.member.findMany({
    where: { bumdesId },
    include: { user: { select: { name: true, email: true, phone: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset,
  });
}

// Get member detail
export async function getMemberDetail(memberId: string) {
  return prisma.member.findUnique({
    where: { id: memberId },
    include: {
      user: true,
      deposits: { orderBy: { depositDate: 'desc' }, take: 10 },
      rewardClaims: { orderBy: { claimDate: 'desc' }, take: 10 },
      pointTransactions: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  });
}

// Get pending rewards
export async function getPendingRewards(bumdesId: string, limit = 50, offset = 0) {
  return prisma.rewardClaim.findMany({
    where: { member: { bumdesId }, status: 'pending' },
    include: { member: { include: { user: { select: { name: true, email: true } } } } },
    orderBy: { claimDate: 'desc' },
    take: limit,
    skip: offset,
  });
}

// Approve reward
export async function approveReward(rewardId: string, approvedBy: string) {
  return prisma.rewardClaim.update({
    where: { id: rewardId },
    data: {
      status: 'approved',
      approvedBy,
      approvedAt: new Date(),
    },
  });
}

// Reject reward
export async function rejectReward(rewardId: string, reason: string, approvedBy: string) {
  return prisma.rewardClaim.update({
    where: { id: rewardId },
    data: {
      status: 'rejected',
      rejectionReason: reason,
      approvedBy,
      approvedAt: new Date(),
    },
  });
}

// Mark reward as paid
export async function markRewardPaid(rewardId: string) {
  return prisma.rewardClaim.update({
    where: { id: rewardId },
    data: {
      status: 'paid',
      paidAt: new Date(),
    },
  });
}
