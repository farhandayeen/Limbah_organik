import { prisma } from '../lib/prisma';
import { createUser } from '../lib/auth-queries';

async function main() {
  console.log('[v0] Seeding database...');

  // Create default organization
  let bumdes = await prisma.organization.findFirst({
    where: { name: 'BUMDES Default' },
  });

  if (!bumdes) {
    console.log('[v0] Creating default BUMDES...');
    bumdes = await prisma.organization.create({
      data: {
        name: 'BUMDES Default',
        address: 'Jl. Sampah Organik No. 123',
        contactPerson: 'Admin',
        email: 'admin@bumdes.local',
        phone: '08123456789',
        pointsPerKg: 10,
        exchangeRate: 0.5,
        minimumClaimAmount: 100,
      },
    });
    console.log('[v0] BUMDES created:', bumdes.name);
  } else {
    console.log('[v0] BUMDES already exists');
  }

  // Create waste categories
  const categories = ['Sampah Organik', 'Daun', 'Ranting', 'Sisa Makanan', 'Kompos Siap'];

  for (const category of categories) {
    const existing = await prisma.wasteCategory.findFirst({
      where: { name: category },
    });

    if (!existing) {
      await prisma.wasteCategory.create({
        data: {
          name: category,
          description: `Kategori ${category}`,
          pointMultiplier: 1.0,
        },
      });
      console.log('[v0] Category created:', category);
    }
  }

  // Create system settings
  let settings = await prisma.systemSettings.findFirst({
    where: { bumdesId: bumdes.id },
  });

  if (!settings) {
    console.log('[v0] Creating system settings...');
    settings = await prisma.systemSettings.create({
      data: {
        bumdesId: bumdes.id,
        pointsPerKg: 10,
        exchangeRate: 0.5,
        minimumClaimAmount: 100,
        sessionTimeout: 1800,
        passwordMinLength: 12,
        passwordHistory: 5,
        passwordExpire: 90,
        twoFARequired: false,
        emailVerification: false,
      },
    });
    console.log('[v0] Settings created');
  }

  // Create demo users
  const demoUsers = [
    {
      email: 'admin@bumdes.local',
      password: 'Admin@Bumdes123',
      name: 'Admin BUMDES',
      role: 'admin_bumdes',
    },
    {
      email: 'member1@example.com',
      password: 'Member@Bumdes123',
      name: 'Member Pertama',
      role: 'member',
    },
    {
      email: 'member2@example.com',
      password: 'Member@Bumdes123',
      name: 'Member Kedua',
      role: 'member',
    },
  ];

  for (const demo of demoUsers) {
    const existing = await prisma.user.findUnique({
      where: { email: demo.email },
    });

    if (!existing) {
      console.log(`[v0] Creating user: ${demo.email}`);
      await createUser(demo.email, demo.password, demo.name, undefined, bumdes.id);
    } else {
      console.log(`[v0] User already exists: ${demo.email}`);
    }
  }

  console.log('[v0] Seed complete!');
  console.log('');
  console.log('Demo credentials:');
  demoUsers.forEach((user) => {
    console.log(`  Email: ${user.email}`);
    console.log(`  Password: ${user.password}`);
    console.log(`  Role: ${user.role}`);
    console.log('');
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
