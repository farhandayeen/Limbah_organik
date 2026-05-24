import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth/config';
import { getMemberStats } from '@/lib/member-queries';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get member by user ID
    const member = await prisma.member.findUnique({
      where: { userId: session.user.id as string },
    });

    if (!member) {
      return NextResponse.json(
        { error: 'Member not found' },
        { status: 404 }
      );
    }

    // Get stats
    const stats = await getMemberStats(member.id);

    console.log('[v0] Stats retrieved:', stats);

    return NextResponse.json(stats, { status: 200 });
  } catch (error) {
    console.error('[v0] Stats error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
