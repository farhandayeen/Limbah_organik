import { auth } from '@/auth/config';
import { prisma } from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import z from 'zod';
import { NextRequest, NextResponse } from 'next/server';

const manualDepositSchema = z.object({
  memberId: z.string(),
  weight: z.number().positive(),
  category: z.string().default('mixed'),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user || (session.user as any).role !== 'admin_bumdes') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const validatedData = manualDepositSchema.parse(body);

    // Verify member exists
    const member = await prisma.member.findUnique({
      where: { id: validatedData.memberId },
      include: { organization: true },
    });

    if (!member || member.isSuspended) {
      return NextResponse.json({ error: 'Member not found or suspended' }, { status: 400 });
    }

    // Calculate points
    const pointsPerKg = member.organization.pointsPerKg;
    const pointsAwarded = Math.floor(validatedData.weight * pointsPerKg);

    // Create deposit
    const deposit = await prisma.wasteDeposit.create({
      data: {
        memberId: validatedData.memberId,
        bumdesId: member.bumdesId,
        weight: validatedData.weight,
        category: validatedData.category,
        notes: validatedData.notes,
        status: 'verified',
        verifiedBy: session.user.id as string,
        verifiedAt: new Date(),
        pointsAwarded,
      },
    });

    // Award points
    await prisma.pointsTransaction.create({
      data: {
        memberId: validatedData.memberId,
        depositId: deposit.id,
        type: 'earned',
        amount: pointsAwarded,
        reason: `Manual input: ${validatedData.weight}kg ${validatedData.category}`,
      },
    });

    // Update member points
    await prisma.member.update({
      where: { id: validatedData.memberId },
      data: {
        totalPoints: { increment: pointsAwarded },
        availablePoints: { increment: pointsAwarded },
      },
    });

    // Audit log
    await createAuditLog(
      session.user.id as string,
      member.bumdesId,
      'create',
      'waste_deposit',
      deposit.id,
      req.headers.get('x-forwarded-for') || undefined,
      req.headers.get('user-agent') || undefined,
      JSON.stringify(validatedData)
    );

    return NextResponse.json(
      { success: true, deposit, pointsAwarded },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('[v0] Manual deposit error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create deposit' },
      { status: 400 }
    );
  }
}
