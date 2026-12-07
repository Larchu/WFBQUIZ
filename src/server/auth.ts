import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours (full bar night)
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 20;

const activeSessions = new Map<string, number>(); // token -> expiresAt
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function getEnvAdminPin(): string {
  return (process.env.ADMIN_PIN ?? '').trim();
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPinAgainstHash(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(pin, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyAdminPin(pin: string, storedHash?: string): boolean {
  const envPin = getEnvAdminPin();
  if (envPin.length > 0) {
    const a = crypto.createHash('sha256').update(pin).digest();
    const b = crypto.createHash('sha256').update(envPin).digest();
    return crypto.timingSafeEqual(a, b);
  }
  if (!storedHash) return false;
  return verifyPinAgainstHash(pin, storedHash);
}

export function isAdminConfigured(storedHash?: string): boolean {
  return getEnvAdminPin().length > 0 || Boolean(storedHash);
}

export function createAdminSession(): string {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

export function validateAdminToken(token: string | null | undefined): boolean {
  if (!token || typeof token !== 'string' || token.length < 32) return false;
  const exp = activeSessions.get(token);
  if (!exp) return false;
  if (Date.now() > exp) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

export function revokeAdminToken(token: string | null | undefined): void {
  if (token) activeSessions.delete(token);
}

export function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || typeof auth !== 'string') return null;
  const match = auth.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);
  return match ? match[1] : null;
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!validateAdminToken(token)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

export function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const key = ip || 'unknown';
  const entry = loginAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, exp] of activeSessions.entries()) {
    if (now > exp) activeSessions.delete(token);
  }
}
