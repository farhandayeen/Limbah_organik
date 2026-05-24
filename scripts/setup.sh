#!/bin/bash

# Organic Waste Management System - Setup Script
# This script initializes the Prisma database and seeds initial data

set -e

echo "🌱 Setting up Sampah Organik System..."
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ .env.local not found!"
    echo "📝 Please create .env.local with DATABASE_URL and NEXTAUTH_SECRET"
    exit 1
fi

# Check if DATABASE_URL is set
if ! grep -q "DATABASE_URL" .env.local; then
    echo "❌ DATABASE_URL not found in .env.local"
    exit 1
fi

echo "✅ .env.local found"
echo ""

# Generate Prisma Client
echo "🔧 Generating Prisma Client..."
pnpm exec prisma generate

echo ""
echo "🗄️  Pushing schema to database..."
pnpm exec prisma db push --skip-generate

echo ""
echo "🌱 Database setup complete!"
echo ""
echo "📚 Next steps:"
echo "1. Run 'pnpm dev' to start development server"
echo "2. Open http://localhost:3000 to access the application"
echo "3. Register a new account to test login"
echo ""
echo "💡 Useful commands:"
echo "  pnpm db:studio  - Open Prisma Studio to manage data"
echo "  pnpm db:migrate - Create migrations"
echo "  pnpm build      - Build for production"
echo ""
