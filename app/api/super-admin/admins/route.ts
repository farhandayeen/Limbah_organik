import { auth } from '@/auth/config';
import { db } from '@/db';
import { users, audit_logs } from '@/db/schema';
import { hashPassword } from '@/lib/security';
import { eq } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/super-admin/admins
 * List all admin users
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const admins = await db
      .select()
      .from(users)
      .where(eq(users.role, 'admin_bumdes'));

    return NextResponse.json({
      success: true,
      admins: admins.map((admin) => ({
        id: admin.id,
        email: admin.email,
        role: admin.role,
        status: admin.status,
        createdAt: admin.createdAt,
        lastLogin: admin.lastLogin,
      })),
      total: admins.length,
    });
  } catch (error: any) {
    console.error('[v0] Get admins error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch admins' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/super-admin/admins
 * Create new admin user
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { email, phone, fullName } = body;

    if (!email || !fullName) {
      return NextResponse.json(
        { error: 'Email and full name are required' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 400 }
      );
    }

    // Generate temporary password
    const tempPassword = uuid().slice(0, 12);
    const hashedPassword = await hashPassword(tempPassword);
    const userId = uuid();

    const admin = await db
      .insert(users)
      .values({
        id: userId,
        email,
        password: hashedPassword,
        role: 'admin_bumdes',
        status: 'active',
        requirePasswordChange: true,
      })
      .returning();

    // Audit log
    await db.insert(audit_logs).values({
      userId: session.user.id,
      action: 'admin_created',
      resourceType: 'user',
      resourceId: admin[0].id,
      changes: JSON.stringify({ email, fullName, role: 'admin_bumdes' }),
      ipAddress: req.ip || 'unknown',
    });

    return NextResponse.json({
      success: true,
      admin: {
        id: admin[0].id,
        email: admin[0].email,
        role: admin[0].role,
      },
      tempPassword,
      message: 'Admin created. Share temporary password securely.',
    });
  } catch (error: any) {
    console.error('[v0] Create admin error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create admin' },
      { status: 400 }
    );
  }
}
