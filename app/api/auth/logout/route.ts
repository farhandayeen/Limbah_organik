import { NextRequest, NextResponse } from 'next/server';
import { auth, signOut } from '@/auth/config';
import { createAuditLog } from '@/lib/auth-queries';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (session?.user?.id) {
      await createAuditLog(
        session.user.id as string,
        (session.user as any).bumdesId || '',
        'delete',
        'session',
        (session.user as any).id,
        request.headers.get('x-forwarded-for') || undefined,
        request.headers.get('user-agent') || undefined,
        JSON.stringify({ action: 'logout' })
      );
    }

    await signOut({ redirectTo: '/' });

    return NextResponse.json({ message: 'Logout berhasil' }, { status: 200 });
  } catch (error) {
    console.error('[v0] Logout error:', error);
    return NextResponse.json({ error: 'Logout gagal' }, { status: 500 });
  }
}
