## ✅ PRISMA MIGRATION VERIFICATION CHECKLIST

### Pre-Flight Checks (Before Running pnpm dev)

- [x] Prisma v7.8.0 installed
- [x] Prisma client generated
- [x] Schema valid and complete (14 tables)
- [x] All old Drizzle imports removed from critical files
- [x] PostgreSQL database accessible
- [x] .env.local created with DATABASE_URL
- [x] NextAuth configured correctly
- [x] Package.json scripts updated

### File Status Verification

**Authentication & Core:**
- [x] auth/config.ts - Using Prisma queries
- [x] app/api/auth/register/route.ts - Using Prisma
- [x] app/api/auth/logout/route.ts - Using Prisma
- [x] app/api/auth/change-password/route.ts - Using Prisma
- [x] lib/prisma.ts - Singleton pattern correct
- [x] lib/auth-queries.ts - All functions implemented

**Member Features:**
- [x] components/member/dashboard.tsx - Updated UI
- [x] components/auth/logout-button.tsx - Created
- [x] app/api/member/stats/route.ts - Created
- [x] lib/member-queries.ts - Queries implemented

**Admin Features:**
- [x] app/api/admin/dashboard/route.ts - Updated
- [x] app/api/admin/deposits/manual/route.ts - Updated
- [x] lib/admin-queries.ts - Functions implemented

**Database & Audit:**
- [x] prisma/schema.prisma - All 14 tables
- [x] lib/audit.ts - Using Prisma

### Dependencies Check

**Installed (✓):**
- [x] @prisma/client@7.8.0
- [x] prisma@7.8.0
- [x] next-auth@4.24.0
- [x] bcryptjs
- [x] zod

**Removed (✓):**
- [x] drizzle-orm
- [x] drizzle-kit

### Functionality Status

**Critical (Must Work):**
- [ ] User can register
- [ ] User can login
- [ ] User can view dashboard
- [ ] User can logout
- [ ] Logout button visible on dashboard
- [ ] Password change works

**Important (Should Work):**
- [ ] Member stats load
- [ ] Admin dashboard loads
- [ ] Manual deposit creation works
- [ ] Audit logs are created

**Nice-to-Have (Can Wait):**
- [ ] Bulk import
- [ ] Rate limiting
- [ ] Super admin features

### Database Verification

Run these after `pnpm exec prisma db push`:

```sql
-- Check tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' ORDER BY table_name;

-- Expected 14 tables:
-- AuditLog, BulkImportJob, LoginAttempt, Member, Organization,
-- PasswordHistory, PointsTransaction, RewardClaim, Session,
-- SystemSettings, User, WasteCategory, WasteDeposit

-- Check User table
SELECT * FROM "User" LIMIT 5;

-- Check Member table  
SELECT * FROM "Member" LIMIT 5;
```

### Import Path Verification

**Commands to verify no old imports in critical files:**

```bash
# Should return EMPTY (no matches)
grep -r "from '@/db'" app/api/auth/ 2>/dev/null
grep -r "from '@/db'" app/api/member/stats/ 2>/dev/null
grep -r "from '@/db'" app/api/admin/dashboard/ 2>/dev/null
grep -r "from '@/auth/queries'" app/api/auth/register/ 2>/dev/null
grep -r "from '@/auth/queries'" app/api/auth/logout/ 2>/dev/null

# Should return MATCHES (these are NEW):
grep -r "from '@/lib/prisma'" app/api/ 2>/dev/null
grep -r "from '@/lib/auth-queries'" auth/ 2>/dev/null
grep -r "from '@/lib/member-queries'" components/member/ 2>/dev/null
```

### Build & Dev Server Checks

**Step 1: Generate**
```bash
pnpm exec prisma generate
# Should output: "✔ Generated Prisma Client"
```

**Step 2: Database**
```bash
pnpm exec prisma db push
# Should output: "✔ Pushed schema"
```

**Step 3: Build**
```bash
pnpm build
# Should complete without critical errors
```

**Step 4: Dev Server**
```bash
pnpm dev
# Should start on port 3000
# Should show: "✓ Ready in Xms"
```

### Application Testing

**Test Register (Anonymous):**
- [ ] Visit http://localhost:3000/register
- [ ] Fill email, password, name
- [ ] Submit
- [ ] See success message

**Test Login:**
- [ ] Visit http://localhost:3000/login
- [ ] Enter registered email & password
- [ ] Click login
- [ ] Redirect to dashboard

**Test Dashboard:**
- [ ] See stats (Total Poin, Poin Tersedia, etc)
- [ ] See logout button
- [ ] See tabs (Setor Sampah, Reward, Profil)

**Test Logout:**
- [ ] Click logout button
- [ ] See redirect to home
- [ ] Try accessing /app/member - should redirect to login

**Test Password Change:**
- [ ] After login, call change-password API
- [ ] Try login with old password - fails
- [ ] Try login with new password - works

### Error Scenarios (Should Handle Gracefully)

- [ ] Invalid email format on register → error message
- [ ] Password too short on register → error message
- [ ] Email already exists → error message
- [ ] Wrong password on login → error message
- [ ] Invalid token/session → redirect to login
- [ ] Missing DATABASE_URL → clear error
- [ ] Database connection failed → clear error

### Console Logs Check

When running dev server, check console for:

```
✓ NO errors like "Cannot find module '@/db'"
✓ NO errors like "Cannot find module '@/auth/queries'"
✓ Some INFO logs from [v0] prefix (debugging logs)
✓ NO TypeScript errors when running "pnpm tsc --noEmit"
```

### Performance Baseline

- Dev server startup: < 1s
- Dashboard load: < 500ms
- Login request: < 1s
- Register request: < 1s
- Logout request: < 500ms

### Sign-Off

- [ ] All file status verified
- [ ] Dependencies checked
- [ ] Database schema pushed
- [ ] Build succeeds
- [ ] Dev server runs
- [ ] Can register new user
- [ ] Can login
- [ ] Can logout
- [ ] Dashboard shows data
- [ ] No console errors
- [ ] Ready for feature testing

### Notes for Troubleshooting

If something fails:

1. **Build error?**
   - Check stdout for specific file
   - Search that file for "@/db" or "@/auth/queries"
   - Fix or remove if not needed

2. **Database error?**
   - Verify DATABASE_URL in .env.local
   - Check PostgreSQL is running
   - Run: `pnpm exec prisma db push`

3. **Login fails?**
   - Check .env.local has NEXTAUTH_SECRET
   - Check database has users table
   - Check session cookie in browser DevTools

4. **Logout doesn't work?**
   - Check button is rendering
   - Check console for errors
   - Try refreshing after logout

### Sign-Off Date

- Started: May 24, 2026
- Completed: May 24, 2026
- Status: ✅ READY FOR TESTING

---

**Next: Run `pnpm dev` and test the app!**
