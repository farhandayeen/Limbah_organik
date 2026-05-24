import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { getUserByEmail, verifyPassword, recordLoginAttempt } from '@/lib/auth-queries';
import { prisma } from '@/lib/prisma';

export const { auth, handlers, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials, req) {
        try {
          if (!credentials?.email || !credentials?.password) {
            throw new Error('Email dan password wajib diisi');
          }

          const user = await getUserByEmail(credentials.email);
          if (!user) {
            await recordLoginAttempt(
              credentials.email,
              req.headers?.get('x-forwarded-for') || 'unknown',
              req.headers?.get('user-agent') || undefined,
              false,
              'User not found'
            );
            throw new Error('Email atau password salah');
          }

          if (!user.isActive) {
            throw new Error('Akun Anda telah dinonaktifkan');
          }

          const isPasswordValid = await verifyPassword(credentials.password, user.password);
          if (!isPasswordValid) {
            await recordLoginAttempt(
              credentials.email,
              req.headers?.get('x-forwarded-for') || 'unknown',
              req.headers?.get('user-agent') || undefined,
              false,
              'Invalid password'
            );
            throw new Error('Email atau password salah');
          }

          // Record successful login
          await recordLoginAttempt(
            credentials.email,
            req.headers?.get('x-forwarded-for') || 'unknown',
            req.headers?.get('user-agent') || undefined,
            true
          );

          // Update last login
          await prisma.user.update({
            where: { id: user.id },
            data: { lastLogin: new Date() },
          });

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            bumdesId: user.bumdesId,
          };
        } catch (error) {
          console.error('[v0] Auth error:', error);
          throw error;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
        token.bumdesId = (user as any).bumdesId;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).bumdesId = token.bumdesId;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    signOut: '/',
    error: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 60, // 30 minutes
  },
  secret: process.env.NEXTAUTH_SECRET,
});

