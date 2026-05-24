#!/bin/bash

echo "=== Organic Waste Management System - Prisma v7 Setup ==="
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "ERROR: .env.local file not found!"
    echo "Please create .env.local with DATABASE_URL"
    exit 1
fi

echo "Step 1: Installing dependencies..."
pnpm install

echo ""
echo "Step 2: Generating Prisma Client..."
pnpm exec prisma generate

echo ""
echo "Step 3: Pushing schema to database..."
pnpm exec prisma db push

echo ""
echo "Step 4: Seeding database..."
pnpm exec prisma db seed

echo ""
echo "✓ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Run 'pnpm dev' to start dev server"
echo "2. Visit http://localhost:3000"
echo "3. Test with:"
echo "   - Register: POST http://localhost:3000/api/auth/register"
echo "   - Login: Visit http://localhost:3000/login"
echo ""
