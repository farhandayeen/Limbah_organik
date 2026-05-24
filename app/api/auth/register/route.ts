import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createUser } from '@/lib/auth-queries';
import { createAuditLog } from '@/lib/auth-queries';
import z from 'zod';

const registerSchema = z.object({
  email: z.string().email('Email tidak valid'),
  password: z.string().min(12, 'Password minimal 12 karakter'),
  name: z.string().min(3, 'Nama minimal 3 karakter'),
  phone: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('[v0] Register request:', { email: body.email, name: body.name });

    // Validate
    const validation = registerSchema.safeParse(body);
    if (!validation.success) {
      console.log('[v0] Validation error:', validation.error);
      return NextResponse.json(
        { error: validation.error.errors[0]?.message || 'Validasi gagal' },
        { status: 400 }
      );
    }

    const { email, password, name, phone } = validation.data;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email sudah terdaftar' },
        { status: 409 }
      );
    }

    // Get default BUMDES (first organization)
    const defaultBumdes = await prisma.organization.findFirst({
      orderBy: { createdAt: 'asc' },
    });

    if (!defaultBumdes) {
      return NextResponse.json(
        { error: 'Sistem belum siap. Hubungi admin.' },
        { status: 500 }
      );
    }

    // Create user
    const user = await createUser(email, password, name, phone, defaultBumdes.id);

    console.log('[v0] User created:', { id: user.id, email: user.email });

    // Log audit
    await createAuditLog(
      user.id,
      defaultBumdes.id,
      'create',
      'user',
      user.id,
      request.headers.get('x-forwarded-for') || undefined,
      request.headers.get('user-agent') || undefined,
      JSON.stringify({ email, name, phone })
    );

    return NextResponse.json(
      {
        message: 'Registrasi berhasil. Silakan login.',
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[v0] Register error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Registrasi gagal' },
      { status: 500 }
    );
  }
}
