import { prisma } from './prisma';

export async function createAuditLog(
  userId: string,
  bumdesId: string,
  action: string,
  resource: string,
  resourceId: string | null,
  ipAddress?: string,
  userAgent?: string,
  changes?: string
) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        bumdesId,
        action,
        resource,
        resourceId,
        ipAddress,
        userAgent,
        changes,
        status: 'success',
      },
    });
  } catch (error) {
    console.error('[v0] Error creating audit log:', error);
  }
}

export async function getAuditLogs(
  bumdesId: string,
  limit: number = 50,
  offset: number = 0
) {
  return prisma.auditLog.findMany({
    where: { bumdesId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset,
    include: {
      user: {
        select: { id: true, email: true, name: true },
      },
    },
  });
}

export async function getAuditLogCount(bumdesId: string) {
  return prisma.auditLog.count({
    where: { bumdesId },
  });
}
