import { Request, Response, NextFunction } from 'express';
import { ClerkExpressRequireAuth, StrictAuthProp, clerkClient } from '@clerk/clerk-sdk-node';
import { ApiError } from '../utils/ApiError';
import { pool } from '../config/db';
import { asyncHandler } from '../utils/asyncHandler';

// Extend Express Request
declare global {
  namespace Express {
    interface Request extends StrictAuthProp {
      user?: any;
    }
  }
}

// 1. Clerk middleware verifies the JWT token
export const clerkAuth = ClerkExpressRequireAuth({});

// 2. Fetch user from SQL DB using clerk_user_id — auto-creates if not found
export const fetchSqlUser = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  if (!req.auth || !req.auth.userId) {
    return next(new ApiError(401, 'Please authenticate'));
  }

  const clerkUserId = req.auth.userId;
  const claims = (req.auth as any).sessionClaims || {};

  // Resolve admin status from Clerk metadata (all possible JWT paths)
  const clerkRole =
    claims?.metadata?.role ||
    claims?.public_metadata?.role ||
    claims?.publicMetadata?.role;
  const isClerkAdmin = clerkRole === 'admin';

  // Try to find the user
  let result = await pool.query(
    'SELECT user_id, clerk_user_id, name, email, is_admin FROM users WHERE clerk_user_id = $1',
    [clerkUserId]
  );

  if (result.rows.length === 0) {
    // Auto-create from Clerk session claims on first sign-in
    const email = claims?.email ?? `${clerkUserId}@clerk.user`;
    const name = [claims?.first_name, claims?.last_name].filter(Boolean).join(' ') || 'CraveBite User';

    result = await pool.query(
      `INSERT INTO users (clerk_user_id, name, email, is_admin)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (clerk_user_id) DO UPDATE
         SET name = EXCLUDED.name,
             email = EXCLUDED.email,
             is_admin = CASE WHEN EXCLUDED.is_admin = TRUE THEN TRUE ELSE users.is_admin END
       RETURNING user_id, clerk_user_id, name, email, is_admin`,
      [clerkUserId, name, email, isClerkAdmin]
    );
  } else if (isClerkAdmin && !result.rows[0].is_admin) {
    // Clerk says admin but DB doesn't — sync it up automatically
    result = await pool.query(
      'UPDATE users SET is_admin = TRUE WHERE clerk_user_id = $1 RETURNING user_id, clerk_user_id, name, email, is_admin',
      [clerkUserId]
    );
  }

  req.user = result.rows[0];
  next();
});

// Existing routes just use `authenticate`, so we wrap both here
export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  clerkAuth(req as any, res as any, (err: any) => {
    if (err) return next(err);
    fetchSqlUser(req, res, next);
  });
};

export const adminOnly = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  // Fetch publicMetadata directly from Clerk API — more reliable than JWT claims
  // because Clerk doesn't include publicMetadata in JWT by default.
  try {
    const clerkUser = await clerkClient.users.getUser(req.auth.userId);
    const isClerkAdmin = clerkUser.publicMetadata?.role === 'admin';
    const isDbAdmin = req.user?.is_admin;

    if (isClerkAdmin || isDbAdmin) {
      // If Clerk says admin but DB doesn't yet, sync it
      if (isClerkAdmin && !isDbAdmin) {
        await pool.query(
          'UPDATE users SET is_admin = TRUE WHERE clerk_user_id = $1',
          [req.auth.userId]
        );
      }
      return next();
    }
  } catch (_) {
    // Fallback to DB check if Clerk API fails
    if (req.user?.is_admin) return next();
  }

  return next(new ApiError(403, 'Admin access required'));
});

