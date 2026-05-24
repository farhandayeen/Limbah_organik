import { defineConfig } from '@prisma/internals';

export default defineConfig({
  engine: {
    binaryTargets: ['native'],
  },
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});
