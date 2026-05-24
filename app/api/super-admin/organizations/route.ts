import { auth } from '@/auth/config';
import { db } from '@/db';
import { organizations, audit_logs } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/super-admin/organizations
 * List all organizations
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orgs = await db.select().from(organizations);

    return NextResponse.json({
      success: true,
      organizations: orgs,
      total: orgs.length,
    });
  } catch (error: any) {
    console.error('[v0] Get organizations error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch organizations' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/super-admin/organizations
 * Create new organization (BUMDES)
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      name,
      address,
      contactPerson,
      email,
      phone,
      bankAccount,
      status = 'active',
    } = body;

    if (!name || !address || !contactPerson) {
      return NextResponse.json(
        { error: 'Name, address, and contact person are required' },
        { status: 400 }
      );
    }

    // Check if organization name already exists
    const existing = await db
      .select()
      .from(organizations)
      .where(eq(organizations.name, name))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: 'Organization name already exists' },
        { status: 400 }
      );
    }

    const org = await db
      .insert(organizations)
      .values({
        name,
        address,
        contactPerson,
        email,
        phone,
        bankAccount,
        status,
      })
      .returning();

    // Audit log
    await db.insert(audit_logs).values({
      userId: session.user.id,
      action: 'organization_created',
      resourceType: 'organization',
      resourceId: org[0].id,
      changes: JSON.stringify({ name, address, contactPerson }),
      ipAddress: req.ip || 'unknown',
    });

    return NextResponse.json({
      success: true,
      organization: org[0],
    });
  } catch (error: any) {
    console.error('[v0] Create organization error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create organization' },
      { status: 400 }
    );
  }
}

/**
 * PATCH /api/super-admin/organizations/[id]
 * Update organization
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const org = await db
      .update(organizations)
      .set(body)
      .where(eq(organizations.id, params.id))
      .returning();

    if (org.length === 0) {
      return NextResponse.json(
        { error: 'Organization not found' },
        { status: 404 }
      );
    }

    // Audit log
    await db.insert(audit_logs).values({
      userId: session.user.id,
      action: 'organization_updated',
      resourceType: 'organization',
      resourceId: org[0].id,
      changes: JSON.stringify(body),
      ipAddress: req.ip || 'unknown',
    });

    return NextResponse.json({
      success: true,
      organization: org[0],
    });
  } catch (error: any) {
    console.error('[v0] Update organization error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update organization' },
      { status: 400 }
    );
  }
}
