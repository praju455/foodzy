import { Request, Response, NextFunction } from 'express';
import { ClerkExpressRequireAuth, StrictAuthProp } from '@clerk/clerk-sdk-node';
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

// 2. Fetch user from SQL DB using clerk_user_id
export const fetchSqlUser = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  if (!req.auth || !req.auth.userId) {
    return next(new ApiError(401, 'Please authenticate'));
  }

  const clerkUserId = req.auth.userId;
  
  const result = await pool.query('SELECT user_id, clerk_user_id, name, email, is_admin FROM users WHERE clerk_user_id = $1', [clerkUserId]);
  
  if (result.rows.length === 0) {
    return next(new ApiError(401, 'User not found in database'));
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
  // We can check Clerk metadata, or our SQL column. We check both to be safe.
  const clerkRole = (req.auth as any)?.sessionClaims?.metadata?.role;
  const isDbAdmin = req.user?.is_admin;
  
  if (clerkRole === 'admin' || isDbAdmin) {
    return next();
  }
  
  return next(new ApiError(403, 'Admin access required'));
});
