import { prisma } from '@/lib/prisma';

export async function getMemberData(memberId: string) {
  return await prisma.member.findUnique({
    where: { id: memberId },
    include: {
      user: true,
      deposits: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      pointTransactions: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });
}

export async function getMemberDeposits(memberId: string, limit = 20) {
  return await prisma.wasteDeposit.findMany({
    where: { memberId },
    orderBy: { depositDate: 'desc' },
    take: limit,
    include: {
      pointTransactions: true,
    },
  });
}

export async function getMemberRewards(memberId: string, limit = 20) {
  return await prisma.rewardClaim.findMany({
    where: { memberId },
    orderBy: { claimDate: 'desc' },
    take: limit,
  });
}

export async function getMemberStats(memberId: string) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
  });

  const deposits = await prisma.wasteDeposit.count({
    where: { memberId },
  });

  const totalWeight = await prisma.wasteDeposit.aggregate({
    where: { memberId },
    _sum: { weight: true },
  });

  const pendingRewards = await prisma.rewardClaim.count({
    where: { memberId, status: 'pending' },
  });

  return {
    totalPoints: member?.totalPoints || 0,
    availablePoints: member?.availablePoints || 0,
    spentPoints: member?.spentPoints || 0,
    totalDeposits: deposits,
    totalWeight: totalWeight._sum.weight || 0,
    pendingRewards,
  };
}

export async function submitDeposit(
  memberId: string,
  weight: number,
  category: string,
  notes?: string,
  photo?: string
) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: { organization: true },
  });

  if (!member) throw new Error('Member not found');

  const pointsAwarded = Math.floor(weight * (member.organization?.pointsPerKg || 10));

  const deposit = await prisma.wasteDeposit.create({
    data: {
      memberId,
      bumdesId: member.bumdesId,
      weight,
      category,
      notes,
      photo,
      pointsAwarded,
      status: 'pending',
    },
  });

  // Create points transaction
  await prisma.pointsTransaction.create({
    data: {
      memberId,
      depositId: deposit.id,
      type: 'earned',
      amount: pointsAwarded,
      reason: `Setor sampah ${weight}kg - ${category}`,
      status: 'pending',
    },
  });

  return deposit;
}

export async function submitRewardClaim(
  memberId: string,
  pointsRequested: number
) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: { organization: true },
  });

  if (!member) throw new Error('Member not found');

  if (pointsRequested > (member.availablePoints || 0)) {
    throw new Error('Poin tidak cukup');
  }

  if (pointsRequested < (member.organization?.minimumClaimAmount || 100)) {
    throw new Error(`Minimum poin untuk klaim adalah ${member.organization?.minimumClaimAmount || 100}`);
  }

  const rupiah = pointsRequested * (member.organization?.exchangeRate || 0.5);

  const claim = await prisma.rewardClaim.create({
    data: {
      memberId,
      pointsRequested,
      rupiah,
      status: 'pending',
    },
  });

  return claim;
}
