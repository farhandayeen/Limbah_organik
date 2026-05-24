import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth/config';
import { getMemberRewardClaims, createRewardClaim, getMemberStats } from '../queries';
import { rewardClaimSchema } from '@/lib/validations';
import { createAuditLog } from '@/lib/audit';
import { db } from '@/db';
import { members, systemSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { encryptData } from '@/lib/security';

/**
 * GET /api/member/rewards - Get member reward claims
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || session.user.role !== 'member') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get member
    const memberResult = await db
      .select()
      .from(members)
      .where(eq(members.userId, session.user.id));

    if (!memberResult[0]) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    const claims = await getMemberRewardClaims(memberResult[0].id);
    const stats = await getMemberStats(memberResult[0].id);

    return NextResponse.json(
      { claims, stats },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Get rewards error:', error);
    return NextResponse.json({ error: 'Failed to fetch rewards' }, { status: 500 });
  }
}

/**
 * POST /api/member/rewards - Create reward claim
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || session.user.role !== 'member') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validated = rewardClaimSchema.parse(body);

    // Get member
    const memberResult = await db
      .select()
      .from(members)
      .where(eq(members.userId, session.user.id));

    if (!memberResult[0]) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    const member = memberResult[0];

    // Get system settings
    const settingsResult = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.bumdesId, member.bumdesId));

    if (!settingsResult[0]) {
      return NextResponse.json({ error: 'System settings not found' }, { status: 404 });
    }

    const settings = settingsResult[0];

    // Check minimum claim
    if (Number(settings.minimumClaimAmount) > validated.pointsClaimed) {
      return NextResponse.json(
        { 
          error: `Minimum poin untuk pencairan adalah ${settings.minimumClaimAmount}` 
        },
        { status: 400 }
      );
    }

    // Create claim
    const claim = await createRewardClaim({
      memberId: member.id,
      bumdesId: member.bumdesId,
      pointsClaimed: validated.pointsClaimed,
      exchangeRate: Number(settings.exchangeRate),
      bankAccountNumber: encryptData(validated.bankAccountNumber),
      bankAccountName: validated.bankAccountName,
      bankName: validated.bankName,
    });

    await createAuditLog({
      action: 'REWARD_CLAIM_CREATED',
      entityType: 'claim',
      entityId: claim.id,
      newValues: {
        points: validated.pointsClaimed,
        bank: validated.bankName,
      },
      status: 'success',
    });

    return NextResponse.json(
      { message: 'Reward claim submitted successfully', claim },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Create reward claim error:', error);

    let message = 'Failed to create reward claim';
    let status = 500;

    if (error.name === 'ZodError') {
      message = error.errors[0].message;
      status = 400;
    }

    return NextResponse.json({ error: message }, { status });
  }
}
