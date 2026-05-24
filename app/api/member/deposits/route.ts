import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth/config';
import {
  getMemberDeposits,
  createWasteDeposit,
  getWasteCategories,
} from '../queries';
import { wasteDepositCreateSchema } from '@/lib/validations';
import { createAuditLog } from '@/lib/audit';
import { db } from '@/db';
import { systemSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';

/**
 * GET /api/member/deposits - Get member deposits
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || session.user.role !== 'member') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    const deposits = await getMemberDeposits(session.user.id, { limit, offset });

    return NextResponse.json({ deposits }, { status: 200 });
  } catch (error: any) {
    console.error('Get deposits error:', error);
    return NextResponse.json({ error: 'Failed to fetch deposits' }, { status: 500 });
  }
}

/**
 * POST /api/member/deposits - Create waste deposit
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || session.user.role !== 'member') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validated = wasteDepositCreateSchema.parse(body);

    // Get member info
    const { db: database } = await import('@/db');
    const { members } = await import('@/db/schema');
    const memberResult = await database
      .select()
      .from(members)
      .where((t) => t.userId === session.user.id);

    if (!memberResult[0]) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    const member = memberResult[0];

    // Get system settings for points per kg
    const settingsResult = await database
      .select()
      .from(systemSettings)
      .where((t) => t.bumdesId === member.bumdesId);

    const pointsPerKg = settingsResult[0]
      ? Number(settingsResult[0].pointsPerKg)
      : 10;

    // Create deposit
    const deposit = await createWasteDeposit({
      memberId: member.id,
      bumdesId: member.bumdesId,
      depositDate: validated.depositDate,
      weightKg: validated.weightKg,
      categoryId: validated.categoryId,
      notes: validated.notes,
      pointsPerKg,
      inputMethod: 'member',
      inputBy: session.user.id,
    });

    await createAuditLog({
      action: 'DEPOSIT_CREATED',
      entityType: 'deposit',
      entityId: deposit.id,
      newValues: {
        weight: validated.weightKg,
        category: validated.categoryId,
      },
      status: 'success',
    });

    return NextResponse.json(
      { message: 'Deposit created successfully', deposit },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Create deposit error:', error);

    let message = 'Failed to create deposit';
    let status = 500;

    if (error.name === 'ZodError') {
      message = error.errors[0].message;
      status = 400;
    }

    return NextResponse.json({ error: message }, { status });
  }
}
