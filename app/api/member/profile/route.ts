import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth/config';
import { db } from '@/db';
import { members, users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { memberUpdateSchema } from '@/lib/validations';
import { createAuditLog } from '@/lib/audit';

/**
 * GET /api/member/profile - Get member profile
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || session.user.role !== 'member') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const memberResult = await db
      .select()
      .from(members)
      .where(eq(members.userId, session.user.id));

    if (!memberResult[0]) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    const userResult = await db
      .select()
      .from(users)
      .where(eq(users.id, session.user.id));

    return NextResponse.json(
      {
        user: userResult[0],
        member: memberResult[0],
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Get profile error:', error);
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
  }
}

/**
 * PATCH /api/member/profile - Update member profile
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || session.user.role !== 'member') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validated = memberUpdateSchema.parse(body);

    // Get member
    const memberResult = await db
      .select()
      .from(members)
      .where(eq(members.userId, session.user.id));

    if (!memberResult[0]) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Update user info if provided
    if (validated.firstName || validated.lastName) {
      await db
        .update(users)
        .set({
          firstName: validated.firstName || undefined,
          lastName: validated.lastName || undefined,
        })
        .where(eq(users.id, session.user.id));
    }

    // Update member info
    const updateData: any = {};
    if (validated.alamat) updateData.alamat = validated.alamat;
    if (validated.kelurahan) updateData.kelurahan = validated.kelurahan;
    if (validated.rt) updateData.rt = validated.rt;
    if (validated.rw) updateData.rw = validated.rw;

    const updatedMember = await db
      .update(members)
      .set(updateData)
      .where(eq(members.id, memberResult[0].id))
      .returning();

    await createAuditLog({
      action: 'PROFILE_UPDATED',
      entityType: 'member',
      entityId: memberResult[0].id,
      oldValues: {
        alamat: memberResult[0].alamat,
        kelurahan: memberResult[0].kelurahan,
      },
      newValues: updateData,
      status: 'success',
    });

    return NextResponse.json(
      { message: 'Profile updated successfully', member: updatedMember[0] },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Update profile error:', error);

    let message = 'Failed to update profile';
    let status = 500;

    if (error.name === 'ZodError') {
      message = error.errors[0].message;
      status = 400;
    }

    return NextResponse.json({ error: message }, { status });
  }
}
