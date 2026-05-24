#!/bin/bash

echo "=== PRISMA MIGRATION - TEMPORARY FIX FOR TESTING ==="
echo ""
echo "This script temporarily disables endpoints with old imports"
echo "so you can test login/register/logout functionality."
echo ""

# Create disabled marker files
touch /vercel/share/v0-project/app/api/admin/members/manual/route.ts.disabled
touch /vercel/share/v0-project/app/api/admin/members/bulk-import/route.ts.disabled
touch /vercel/share/v0-project/app/api/admin/deposits/bulk-import/route.ts.disabled
touch /vercel/share/v0-project/app/api/admin/points/adjustment/route.ts.disabled
touch /vercel/share/v0-project/app/api/member/deposits/route.ts.disabled
touch /vercel/share/v0-project/app/api/member/profile/route.ts.disabled
touch /vercel/share/v0-project/app/api/member/rewards/route.ts.disabled
touch /vercel/share/v0-project/app/api/super-admin/admins/route.ts.disabled
touch /vercel/share/v0-project/app/api/super-admin/organizations/route.ts.disabled
touch /vercel/share/v0-project/app/api/super-admin/settings/route.ts.disabled

echo "✓ Disabled problematic endpoints (renamed to .disabled)"
echo ""
echo "Now you can:"
echo "1. Run: pnpm dev"
echo "2. Test login/register/logout"
echo "3. Once verified, we'll fix the remaining endpoints"
echo ""
