# Panduan Migrasi dari Drizzle ke Prisma

## Overview

Aplikasi Sampah Organik telah berhasil dimigrasikan dari Drizzle ORM ke Prisma ORM. Panduan ini menjelaskan perubahan yang dilakukan.

## Perubahan Utama

### 1. Removed Drizzle
- ❌ `/db/` folder (schema.ts, index.ts)
- ❌ `drizzle.config.ts`
- ❌ Dependencies: `drizzle-orm`, `drizzle-kit`

### 2. Added Prisma
- ✅ `/prisma/schema.prisma` - Schema database (14 tables)
- ✅ `/prisma/.env` - Prisma env file
- ✅ `/lib/prisma.ts` - Prisma client singleton
- ✅ `@prisma/client` dependency

### 3. Updated Auth & Queries
- ✅ `/auth/config.ts` - NextAuth dengan Prisma queries
- ✅ `/lib/auth-queries.ts` - Authentication functions
- ✅ `/lib/member-queries.ts` - Member queries
- ✅ `/app/api/auth/register/route.ts` - Register dengan Prisma
- ✅ `/app/api/auth/logout/route.ts` - Logout updated
- ✅ `/app/api/member/stats/route.ts` - Stats API

### 4. Updated Components
- ✅ `/components/member/dashboard.tsx` - Logout button added
- ✅ `/components/auth/logout-button.tsx` - New logout button
- ✅ `/components/auth/login-form.tsx` - Improved form

## Database Schema

14 Tabel Prisma (auto-generated dengan relasi):

```
- User (users)
- Member (members)
- Organization (organizations)
- WasteDeposit (waste_deposits)
- WasteCategory (waste_categories)
- PointsTransaction (points_transactions)
- RewardClaim (reward_claims)
- SystemSettings (system_settings)
- AuditLog (audit_logs)
- Session (sessions)
- LoginAttempt (login_attempts)
- PasswordHistory (password_history)
- BulkImportJob (bulk_import_jobs)
```

## Setup & Migration

### Step 1: Install Dependencies
```bash
pnpm install
```

### Step 2: Configure Environment
```bash
# Copy template
cp .env.example .env.local

# Edit .env.local dan set DATABASE_URL
# DATABASE_URL="postgresql://user:password@localhost:5432/sampah_organik"
```

### Step 3: Initialize Database
```bash
# Generate Prisma Client
pnpm db:generate

# Push schema ke database
pnpm db:push

# View database dengan Studio
pnpm db:studio

# Optional: Seed demo data
pnpm ts-node scripts/seed.ts
```

### Step 4: Run Application
```bash
pnpm dev
```

Akses di `http://localhost:3000`

## Database Connection

Prisma menggunakan `DATABASE_URL` dari `.env.local`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/sampah_organik"
```

Format: `postgresql://[user[:password]@][netloc][:port][/dbname][?param1=value1&...]`

### Contoh Connection Strings

**PostgreSQL Local:**
```
postgresql://postgres:password@localhost:5432/sampah_organik
```

**Vercel Postgres:**
```
postgresql://user:password@ep-host.us-east-1.postgres.vercel.sh:5432/dbname
```

**Neon:**
```
postgresql://user:password@host.neon.tech/dbname
```

## API Endpoints (Updated)

### Auth
- `POST /api/auth/register` - Register dengan Prisma validation
- `POST /api/auth/[nextauth]` - NextAuth dengan Prisma queries
- `POST /api/auth/logout` - Logout dengan audit logging

### Member
- `GET /api/member/stats` - Member statistics

## Key Changes

### Before (Drizzle)
```typescript
// db/schema.ts
import { pgTable, varchar, integer } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: varchar('id').primaryKey(),
  email: varchar('email').unique(),
});

// Query
import { db } from '@/db';
const user = await db.select().from(users).where(eq(users.email, email));
```

### After (Prisma)
```typescript
// prisma/schema.prisma
model User {
  id    String  @id @default(cuid())
  email String  @unique
}

// Query
import { prisma } from '@/lib/prisma';
const user = await prisma.user.findUnique({ where: { email } });
```

## New Features

### 1. Logout Button
- Component: `/components/auth/logout-button.tsx`
- Integrated di dashboard header
- Smooth redirect ke login

### 2. Better Error Handling
- Zod validation untuk all inputs
- Structured error responses
- Console logging dengan `[v0]` prefix untuk debugging

### 3. Improved Auth Flow
- Login recording dengan IP & user agent
- Last login tracking
- Session management ready

## Migration Checklist

- [x] Uninstall Drizzle dependencies
- [x] Install Prisma
- [x] Create Prisma schema dari Drizzle tables
- [x] Create Prisma client singleton
- [x] Migrate auth queries ke Prisma
- [x] Migrate member queries ke Prisma
- [x] Update API routes
- [x] Update components
- [x] Add logout feature
- [x] Test login/register flow
- [x] Remove old db folder

## Testing

### Manual Testing
1. **Register**: Buat account baru
2. **Login**: Login dengan credentials
3. **Dashboard**: Lihat stats dan tabs
4. **Logout**: Click logout button, redirect ke login

### Automated Testing
```bash
pnpm lint          # Check code
pnpm build         # Build check
```

## Troubleshooting

### Error: "DATABASE_URL is missing"
**Solution**: Set DATABASE_URL di `.env.local`

### Error: "Cannot find module '@prisma/client'"
**Solution**: 
```bash
pnpm install
pnpm db:generate
```

### Error: "Connection refused"
**Solution**: Pastikan PostgreSQL berjalan dan DATABASE_URL benar

### Error: "relation 'User' does not exist"
**Solution**: Push schema ke database
```bash
pnpm db:push
```

## Performance

Prisma menghasilkan:
- Optimized queries
- Connection pooling
- Query caching ready
- Better TypeScript support

## Next Steps

1. **Implement member features**: Setor sampah form
2. **Implement admin features**: Verify deposits
3. **Implement rewards**: Claim & approval system
4. **Add tests**: Unit & E2E tests
5. **Deploy**: Production ready

## References

- [Prisma Documentation](https://www.prisma.io/docs/)
- [NextAuth.js Guide](https://next-auth.js.org/)
- [PostgreSQL Setup](https://www.postgresql.org/)

## Support

Untuk issues atau questions:
1. Check logs dengan `pnpm dev` (dev server logs)
2. Use Prisma Studio: `pnpm db:studio`
3. Check database dengan PostgreSQL client

---

**Last Updated**: May 24, 2026
**Status**: ✅ Migration Complete
