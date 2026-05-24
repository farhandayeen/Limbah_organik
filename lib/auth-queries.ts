import { prisma } from '@/lib/prisma';
import bcryptjs from 'bcryptjs';

export async function getUserByEmail(email: string) {
  return await prisma.user.findUnique({
    where: { email },
    include: { member: true },
  });
}

export async function getUserById(id: string) {
  return await prisma.user.findUnique({
    where: { id },
    include: { member: true },
  });
}

export async function createUser(
  email: string,
  password: string,
  name: string,
  phone?: string,
  bumdesId?: string
) {
  const hashedPassword = await bcryptjs.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
      phone,
      bumdesId,
      role: 'member',
    },
    include: { member: true },
  });

  // Jika role adalah member, buat record di tabel Member
  if (user.role === 'member' && bumdesId) {
    await prisma.member.create({
      data: {
        userId: user.id,
        bumdesId,
      },
    });
  }

  return user;
}

export async function verifyPassword(password: string, hash: string) {
  return await bcryptjs.compare(password, hash);
}

export async function updatePassword(userId: string, newPassword: string) {
  const hashedPassword = await bcryptjs.hash(newPassword, 12);

  // Save to password history
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (user) {
    await prisma.passwordHistory.create({
      data: {
        userId,
        passwordHash: user.password,
      },
    });
  }

  // Update password
  return await prisma.user.update({
    where: { id: userId },
    data: { password: hashedPassword },
  });
}

export async function recordLoginAttempt(
  email: string,
  ipAddress: string,
  userAgent: string | undefined,
  success: boolean,
  failureReason?: string
) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  return await prisma.loginAttempt.create({
    data: {
      email,
      ipAddress,
      userAgent,
      success,
      failureReason,
      userId: user?.id || '',
    },
  });
}

export async function createSession(
  userId: string,
  token: string,
  ipAddress: string | undefined,
  userAgent: string | undefined
) {
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

  return await prisma.session.create({
    data: {
      userId,
      token,
      expiresAt,
      ipAddress,
      userAgent,
    },
  });
}

export async function getSession(token: string) {
  return await prisma.session.findUnique({
    where: { token },
    include: { user: { include: { member: true } } },
  });
}

export async function invalidateSession(token: string) {
  return await prisma.session.delete({
    where: { token },
  }).catch(() => null); // Handle if session doesn't exist
}

export async function createAuditLog(
  userId: string,
  bumdesId: string,
  action: string,
  resource: string,
  resourceId?: string,
  ipAddress?: string,
  userAgent?: string,
  changes?: string,
  status: string = 'success',
  errorMessage?: string
) {
  return await prisma.auditLog.create({
    data: {
      userId,
      bumdesId,
      action,
      resource,
      resourceId,
      ipAddress,
      userAgent,
      changes,
      status,
      errorMessage,
    },
  });
}
