import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth/config';
import { getAdminDashboardStats } from '@/lib/admin-queries';

/**
 * GET /api/admin/dashboard - Get admin dashboard stats
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id || (session.user as any).role !== 'admin_bumdes') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!(session.user as any).bumdesId) {
      return NextResponse.json({ error: 'BUMDES not found' }, { status: 404 });
    }

    const stats = await getAdminDashboardStats((session.user as any).bumdesId);

    return NextResponse.json({ stats }, { status: 200 });
  } catch (error: any) {
    console.error('[v0] Get dashboard stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard stats' },
      { status: 500 }
    );
  }
}
