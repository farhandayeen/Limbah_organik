import { auth } from '@/auth/config';
import { db } from '@/db';
import { system_settings, audit_logs } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/super-admin/settings
 * Get global system settings
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const settings = await db.select().from(system_settings);

    return NextResponse.json({
      success: true,
      settings: settings.reduce((acc, setting) => {
        acc[setting.key] = setting.value;
        return acc;
      }, {} as Record<string, any>),
    });
  } catch (error: any) {
    console.error('[v0] Get settings error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/super-admin/settings
 * Update global system settings
 */
export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    // Validate settings
    const validKeys = [
      'pointsPerKg',
      'exchangeRate',
      'minimumClaimAmount',
      'maxDepositPerSubmission',
      'sessionTimeout',
      'passwordMinLength',
      'require2FA',
      'systemAnnouncement',
    ];

    const settings = [];

    for (const [key, value] of Object.entries(body)) {
      if (!validKeys.includes(key)) {
        return NextResponse.json(
          { error: `Invalid setting key: ${key}` },
          { status: 400 }
        );
      }

      const existing = await db
        .select()
        .from(system_settings)
        .where(eq(system_settings.key, key))
        .limit(1);

      if (existing.length > 0) {
        // Update existing
        const updated = await db
          .update(system_settings)
          .set({ value: JSON.stringify(value) })
          .where(eq(system_settings.key, key))
          .returning();
        settings.push(updated[0]);
      } else {
        // Create new
        const created = await db
          .insert(system_settings)
          .values({ key, value: JSON.stringify(value) })
          .returning();
        settings.push(created[0]);
      }
    }

    // Audit log
    await db.insert(audit_logs).values({
      userId: session.user.id,
      action: 'system_settings_updated',
      resourceType: 'system_settings',
      resourceId: 'global',
      changes: JSON.stringify(body),
      ipAddress: req.ip || 'unknown',
    });

    return NextResponse.json({
      success: true,
      settings: settings.reduce((acc, setting) => {
        acc[setting.key] = JSON.parse(setting.value);
        return acc;
      }, {} as Record<string, any>),
    });
  } catch (error: any) {
    console.error('[v0] Update settings error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update settings' },
      { status: 400 }
    );
  }
}
