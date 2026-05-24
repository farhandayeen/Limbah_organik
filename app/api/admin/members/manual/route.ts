import { auth } from '@/auth/config';
import { db } from '@/db';
import { users, members, audit_logs } from '@/db/schema';
import { memberCreateSchema } from '@/lib/validations';
import { hashPassword } from '@/lib/security';
import { v4 as uuid } from 'uuid';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/admin/members/manual
 * Admin manually creates a new member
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
    const validatedData = memberCreateSchema.parse(body);

    // Check if email already exists
    const existingUser = await db
      .select()
      .from(users)
      .where((t) => t.email === validatedData.email)
      .limit(1);

    if (existingUser.length > 0) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 400 }
      );
    }

    // Generate temporary password
    const tempPassword = uuid().slice(0, 12);
    const hashedPassword = await hashPassword(tempPassword);
    const userId = uuid();

    // Create user account
    const user = await db
      .insert(users)
      .values({
        id: userId,
        email: validatedData.email,
        password: hashedPassword,
        role: 'member',
        status: 'active',
        requirePasswordChange: true,
      })
      .returning();

    // Create member profile
    const member = await db
      .insert(members)
      .values({
        userId: userId,
        name: validatedData.name,
        phone: validatedData.phone,
        address: validatedData.address,
        village: validatedData.village,
        rt: validatedData.rt,
        rw: validatedData.rw,
        status: 'active',
      })
      .returning();

    // Create audit log
    await db.insert(audit_logs).values({
      userId: session.user.id,
      action: 'member_created_manual',
      resourceType: 'member',
      resourceId: member[0].id,
      changes: JSON.stringify({
        name: validatedData.name,
        email: validatedData.email,
        phone: validatedData.phone,
      }),
      ipAddress: req.ip || 'unknown',
    });

    return NextResponse.json({
      success: true,
      member: {
        id: member[0].id,
        userId,
        name: validatedData.name,
        email: validatedData.email,
        phone: validatedData.phone,
      },
      tempPassword: tempPassword,
      message: 'Member created successfully. Send temporary password to member.',
    });
  } catch (error: any) {
    console.error('[v0] Manual member creation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create member' },
      { status: 400 }
    );
  }
}
