import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { login_attempts } from '@/db/schema';
import { eq, and, gt } from 'drizzle-orm';

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxAttempts: number; // Max attempts per window
  skipSuccessfulRequests?: boolean;
}

const LOGIN_CONFIG: RateLimitConfig = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxAttempts: 5,
  skipSuccessfulRequests: true,
};

const API_CONFIG: RateLimitConfig = {
  windowMs: 60 * 1000, // 1 minute
  maxAttempts: 100,
};

const ADMIN_API_CONFIG: RateLimitConfig = {
  windowMs: 60 * 1000, // 1 minute
  maxAttempts: 1000,
};

/**
 * Check if IP/email combination has exceeded rate limit
 */
export async function checkLoginRateLimit(
  email: string,
  ipAddress: string
): Promise<{ allowed: boolean; attemptsRemaining: number; resetTime: Date }> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - LOGIN_CONFIG.windowMs);

  // Count failed attempts in window
  const attempts = await db
    .select()
    .from(login_attempts)
    .where(
      and(
        eq(login_attempts.email, email),
        eq(login_attempts.ipAddress, ipAddress),
        gt(login_attempts.timestamp, windowStart),
        eq(login_attempts.success, false)
      )
    );

  const attemptsCount = attempts.length;
  const allowed = attemptsCount < LOGIN_CONFIG.maxAttempts;
  const attemptsRemaining = Math.max(0, LOGIN_CONFIG.maxAttempts - attemptsCount);

  // Calculate reset time (when oldest attempt expires)
  let resetTime = new Date(now.getTime() + LOGIN_CONFIG.windowMs);
  if (attempts.length > 0) {
    resetTime = new Date(
      attempts[0].timestamp.getTime() + LOGIN_CONFIG.windowMs
    );
  }

  return { allowed, attemptsRemaining, resetTime };
}

/**
 * Record login attempt
 */
export async function recordLoginAttempt(
  email: string,
  ipAddress: string,
  success: boolean,
  reason?: string
): Promise<void> {
  await db.insert(login_attempts).values({
    email,
    ipAddress,
    success,
    reason: reason || (success ? 'successful_login' : 'invalid_credentials'),
    timestamp: new Date(),
  });
}

/**
 * Clear old login attempts (run periodically)
 */
export async function clearOldLoginAttempts(): Promise<number> {
  const windowStart = new Date(
    Date.now() - LOGIN_CONFIG.windowMs * 2
  );

  const deleted = await db
    .delete(login_attempts)
    .where(gt(login_attempts.timestamp, windowStart));

  return deleted.rowCount || 0;
}

/**
 * API Rate Limiter
 */
export function createApiRateLimiter(config: RateLimitConfig) {
  return async (ipAddress: string): Promise<boolean> => {
    // TODO: Implement Redis-based rate limiting for production
    // For now, return true (all requests allowed)
    // In production, use:
    // - Redis INCR with TTL
    // - Or database tracking
    return true;
  };
}
