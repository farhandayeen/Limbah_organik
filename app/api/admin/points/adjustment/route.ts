import { auth } from '@/auth/config';
import { db } from '@/db';
import { points_transactions, members, audit_logs } from '@/db/schema';
import { pointsAdjustmentSchema } from '@/lib/validations';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/admin/points/adjustment
 * Admin manually adjust member points
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'admin_bumdes') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const validatedData = pointsAdjustmentSchema.parse(body);

    // Get member current points
    const member = await db
      .select()
      .from(members)
      .where(eq(members.id, validatedData.memberId))
      .limit(1);

    if (!member || member[0].status !== 'active') {
      return NextResponse.json(
        { error: 'Member not found or inactive' },
        { status: 400 }
      );
    }

    const currentPoints = member[0].totalPoints || 0;
    const newPoints = currentPoints + validatedData.adjustment;

    // Ensure points don't go negative
    if (newPoints < 0) {
      return NextResponse.json(
        { error: `Invalid adjustment. Current: ${currentPoints}, Result would be: ${newPoints}` },
        { status: 400 }
      );
    }

    // Create points transaction
    const transaction = await db
      .insert(points_transactions)
      .values({
        memberId: validatedData.memberId,
        points: validatedData.adjustment,
        type: validatedData.type || 'adjustment',
        reference: `manual_adjustment_${Date.now()}`,
        description: validatedData.reason,
      })
      .returning();

    // Create audit log
    await db.insert(audit_logs).values({
      userId: session.user.id,
      action: 'points_adjustment',
      resourceType: 'points_transaction',
      resourceId: transaction[0].id,
      changes: JSON.stringify({
        memberId: validatedData.memberId,
        adjustment: validatedData.adjustment,
        reason: validatedData.reason,
        previousPoints: currentPoints,
        newPoints: newPoints,
      }),
      ipAddress: req.ip || 'unknown',
    });

    return NextResponse.json({
      success: true,
      transaction: transaction[0],
      pointsSummary: {
        previousPoints: currentPoints,
        adjustment: validatedData.adjustment,
        newPoints: newPoints,
      },
    });
  } catch (error: any) {
    console.error('[v0] Points adjustment error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to adjust points' },
      { status: 400 }
    );
  }
}
