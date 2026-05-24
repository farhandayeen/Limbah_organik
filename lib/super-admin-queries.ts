import { prisma } from './prisma';

// Get all organizations
export async function getAllOrganizations(limit = 50, offset = 0) {
  return prisma.organization.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset,
  });
}

// Get organization by ID
export async function getOrganizationById(id: string) {
  return prisma.organization.findUnique({
    where: { id },
    include: { settings: true },
  });
}

// Create organization
export async function createOrganization(data: {
  name: string;
  address: string;
  contactPerson: string;
  email: string;
  phone: string;
  pointsPerKg?: number;
  exchangeRate?: number;
}) {
  return prisma.organization.create({
    data: {
      ...data,
      pointsPerKg: data.pointsPerKg || 10,
      exchangeRate: data.exchangeRate || 0.5,
    },
  });
}

// Update organization
export async function updateOrganization(id: string, data: any) {
  return prisma.organization.update({
    where: { id },
    data,
  });
}

// Get all admin users for organization
export async function getOrganizationAdmins(bumdesId: string, limit = 50, offset = 0) {
  return prisma.user.findMany({
    where: {
      bumdesId,
      role: 'admin_bumdes',
    },
    include: {
      member: true,
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset,
  });
}

// Create admin user
export async function createAdminUser(data: {
  email: string;
  password: string;
  name: string;
  bumdesId: string;
}) {
  const { password, ...rest } = data;
  const bcrypt = await import('bcryptjs');
  const hashedPassword = await bcrypt.hash(password, 12);

  return prisma.user.create({
    data: {
      ...rest,
      password: hashedPassword,
      role: 'admin_bumdes',
    },
  });
}

// Get system settings
export async function getSystemSettings(bumdesId: string) {
  return prisma.systemSettings.findUnique({
    where: { bumdesId },
  });
}

// Update system settings
export async function updateSystemSettings(bumdesId: string, data: any) {
  return prisma.systemSettings.upsert({
    where: { bumdesId },
    create: {
      bumdesId,
      ...data,
    },
    update: data,
  });
}

// Get audit logs for organization
export async function getOrganizationAuditLogs(bumdesId: string, limit = 50, offset = 0) {
  return prisma.auditLog.findMany({
    where: { bumdesId },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset,
  });
}

// Get organization stats
export async function getOrganizationStats(bumdesId: string) {
  const totalMembers = await prisma.member.count({ where: { bumdesId } });
  const totalAdmins = await prisma.user.count({
    where: { bumdesId, role: 'admin_bumdes' },
  });
  
  const totalWeight = await prisma.wasteDeposit.aggregate({
    where: { bumdesId, status: 'verified' },
    _sum: { weight: true },
  });

  const totalPoints = await prisma.member.aggregate({
    where: { bumdesId },
    _sum: { totalPoints: true },
  });

  const totalRewardsPaid = await prisma.rewardClaim.aggregate({
    where: { member: { bumdesId }, status: 'paid' },
    _sum: { rupiah: true },
  });

  return {
    totalMembers,
    totalAdmins,
    totalWeight: totalWeight._sum.weight || 0,
    totalPoints: totalPoints._sum.totalPoints || 0,
    totalRewardsPaid: totalRewardsPaid._sum.rupiah || 0,
  };
}
