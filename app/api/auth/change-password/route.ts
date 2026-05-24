import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth/config';
import { prisma } from '@/lib/prisma';
import { verifyPassword, hashPassword } from '@/lib/auth-queries';
import { createAuditLog } from '@/lib/audit';
import z from 'zod';

const changePasswordSchema = z.object({
  currentPassword: z.string().min(12),
  newPassword: z.string().min(12),
  confirmPassword: z.string().min(12),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Validate input
    const validated = changePasswordSchema.parse(body);

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: session.user.id as string },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Verify current password
    const isValidPassword = await verifyPassword(validated.currentPassword, user.password);
    if (!isValidPassword) {
      await createAuditLog(
        session.user.id as string,
        (session.user as any).bumdesId || '',
        'update',
        'user',
        session.user.id as string,
        request.headers.get('x-forwarded-for') || undefined,
        request.headers.get('user-agent') || undefined,
        JSON.stringify({ reason: 'invalid_current_password' })
      );
      return NextResponse.json(
        { error: 'Current password is incorrect' },
        { status: 401 }
      );
    }

    // Hash new password
    const hashedPassword = await hashPassword(validated.newPassword);

    // Save old password to history
    await prisma.passwordHistory.create({
      data: {
        userId: session.user.id as string,
        passwordHash: user.password,
      },
    });

    // Update password
    await prisma.user.update({
      where: { id: session.user.id as string },
      data: { password: hashedPassword },
    });

    // Audit log
    await createAuditLog(
      session.user.id as string,
      (session.user as any).bumdesId || '',
      'update',
      'user',
      session.user.id as string,
      request.headers.get('x-forwarded-for') || undefined,
      request.headers.get('user-agent') || undefined,
      JSON.stringify({ action: 'password_changed' })
    );

    return NextResponse.json(
      { message: 'Password changed successfully' },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('[v0] Change password error:', error);

    let message = 'Change password failed';
    let status = 500;

    if (error.name === 'ZodError') {
      message = error.errors[0].message;
      status = 400;
    }

    return NextResponse.json({ error: message }, { status });
  }
}
