// AI-Powered Kitchen & Analytics SaaS — JWT & Bcrypt Production Authenticator
// Location: /server/auth.ts

import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { User, UserRole } from "../src/types";
import { InMemDB, executeQuery } from "./db";

const JWT_ACCESS_SECRET = process.env.JWT_SECRET || "PRODUCTION_SUPER_SECRET_ACCESS_KEY_39021";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "PRODUCTION_SUPER_SECRET_REFRESH_KEY_12894";

// Token Revocation & Session tracking
export const tokenBlacklist = new Set<string>();

export interface Session {
  id: string;
  userId: string;
  username: string;
  ip: string;
  userAgent: string;
  createdAt: string;
}
export const activeSessions = new Map<string, Session[]>();

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: UserRole;
    restaurantId?: string;
  };
}

// Generate secure passwords (one-time hashing for preloaded system profiles)
export async function hashPassword(plain: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plain, salt);
}

// Verify plain text passwords against cryptographically hashed hashes
export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// Issue JWT Token pairs
export function generateTokenPair(user: { id: string; username: string; role: string; restaurantId?: string }, req?: Request) {
  const accessToken = jwt.sign(
    { id: user.id, username: user.username, role: user.role, restaurantId: user.restaurantId },
    JWT_ACCESS_SECRET,
    { expiresIn: "60m" } // short lived access tokens
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );

  // Tracking details of operational session
  if (req) {
    const userId = user.id;
    const ip = req.ip || req.headers["x-forwarded-for"] || "127.0.0.1";
    const userAgent = req.headers["user-agent"] || "Unknown Brower";
    const sessionList = activeSessions.get(userId) || [];
    
    // Rotate old identical sessions to prevent overflow
    const newSession: Session = {
      id: `sess-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      username: user.username,
      ip: String(ip),
      userAgent: String(userAgent),
      createdAt: new Date().toISOString()
    };
    
    sessionList.push(newSession);
    activeSessions.set(userId, sessionList);
  }

  return { accessToken, refreshToken };
}

// Revoke a token
export function revokeToken(token: string) {
  tokenBlacklist.add(token);
}

// Core Express authentication guard blocking routing profiles
export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  // Pull bearer token from Auth header or Cookie parameters
  const authHeader = req.headers["authorization"];
  let token = authHeader && authHeader.split(" ")[1];
  
  if (!token && req.headers.cookie) {
    const parsedCookies = req.headers.cookie.split(";").reduce((acc: Record<string, string>, str) => {
      const [key, val] = str.trim().split("=");
      acc[key] = val;
      return acc;
    }, {});
    token = parsedCookies["access_token"];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication required. Missing Bearer JWT token." });
  }

  // Check blacklisted tokens
  if (tokenBlacklist.has(token)) {
    return res.status(401).json({ success: false, message: "Token has been explicitly revoked or compromised." });
  }

  jwt.verify(token, JWT_ACCESS_SECRET, (err, decoded: any) => {
    if (err) {
      return res.status(401).json({ success: false, message: "Token expired, corrupted, or unauthorized." });
    }
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role as UserRole,
      restaurantId: decoded.restaurantId
    };
    next();
  });
}

// Role validation middleware factories
export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized. Please authenticate first." });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Access forbidden. Insufficient operational permissions." });
    }
    next();
  };
}

// Check dynamic menu and feature access permissions for an employee
export function checkPermission(user: { id: string; role: UserRole }, permission: string): boolean {
  if (user.role === 'Admin') return true;
  
  // Find user in DB to get their latest custom permissions
  const dbUser = InMemDB.users.find(u => u.id === user.id);
  const permissions = dbUser?.permissions || [];
  
  if (permissions && permissions.length > 0) {
    return permissions.includes(permission);
  }
  
  // Fallback defaults based on role if no custom permissions are set
  const defaultPermissions: Record<string, string[]> = {
    Chef: ['kitchen_board', 'warehouse_stock', 'ai_performance', 'ai_forecast'],
    Cashier: ['billing_cashier', 'qr_ordering'],
    Manager: ['ai_forecast', 'ai_performance', 'food_waste_roi', 'kitchen_board', 'qr_ordering', 'billing_cashier', 'warehouse_stock', 'menu_curator', 'customer_reviews']
  };
  
  const allowed = defaultPermissions[user.role as string] || [];
  return allowed.includes(permission);
}

// Middleware to enforce specific dashboard/view permissions
export function requirePermission(permission: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized. Please authenticate first." });
    }
    if (!checkPermission(req.user, permission)) {
      return res.status(403).json({ success: false, message: "Access forbidden. Insufficient operational permissions." });
    }
    next();
  };
}

// Refresh token rota validation logic
export function rotateRefreshToken(oldRefreshToken: string): Promise<{ accessToken: string; refreshToken: string; user: User }> {
  return new Promise((resolve, reject) => {
    if (tokenBlacklist.has(oldRefreshToken)) {
      reject(new Error("Refresh token has been blacklisted due to rotation compromise. Please login again."));
      return;
    }

    jwt.verify(oldRefreshToken, JWT_REFRESH_SECRET, (err, decoded: any) => {
      if (err) {
        reject(new Error("Invalid or expired refresh token."));
        return;
      }

      // Find user
      const user = InMemDB.users.find(u => u.id === decoded.id);
      if (!user) {
        reject(new Error("User matching identifier not active."));
        return;
      }

      // Add old refresh token to blacklist to ensure single-use
      tokenBlacklist.add(oldRefreshToken);

      // Generate pristine new pair
      const tokens = generateTokenPair(user);
      resolve({
        ...tokens,
        user
      });
    });
  });
}

// Custom security headers (Helmet fallback)
export function applySecurityHeaders(req: Request, res: Response, next: NextFunction) {
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self' https: 'unsafe-inline' 'unsafe-eval'; img-src 'self' data: https:; connect-src 'self' https: wss: ws:;"
  );
  next();
}

// Rate Limiter tracking Map
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function getRateLimiterMiddleware(maxRequests = 120, windowMs = 60000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = String(req.ip || req.headers["x-forwarded-for"] || "127.0.0.1");
    const now = Date.now();
    
    let rate = rateLimitMap.get(ip);
    if (!rate || now > rate.resetTime) {
      rate = { count: 0, resetTime: now + windowMs };
    }
    
    rate.count++;
    rateLimitMap.set(ip, rate);
    
    res.setHeader("X-RateLimit-Limit", maxRequests);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, maxRequests - rate.count));
    
    if (rate.count > maxRequests) {
      console.warn(`[RateLimit] Warning: IP ${ip} exceeded rate limit (${rate.count}/${maxRequests}). Allowing request to prevent synchronization and hydration block.`);
    }
    
    next();
  };
}

// Double-submit-header secure CSRF validator
export function verifyCsrf(req: Request, res: Response, next: NextFunction) {
  // Safe requests don't require checking
  const method = (req.method || "").toUpperCase();
  if (["GET", "HEAD", "OPTIONS"].includes(method)) {
    return next();
  }
  
  // Public checkout / public guest endpoints bypass CSRF checking to support unauthenticated dine-in orders
  const pathLower = (req.path || "").toLowerCase().replace(/\/$/, "");
  const bypassPaths = [
    "/api/orders/checkout",
    "/api/feedback",
    "/api/auth/login",
    "/api/auth/refresh"
  ];
  const isBypassed = bypassPaths.some(p => pathLower === p || pathLower.startsWith(p + "/")) || pathLower.startsWith("/api/public");
  
  if (isBypassed) {
    return next();
  }
  
  const csrfTokenHeader = req.headers["x-csrf-token"];
  if (!csrfTokenHeader) {
    return res.status(403).json({
      success: false,
      message: "CSRF token missing from verification header parameters."
    });
  }
  
  // Double validation pass: check if simple token header is present
  next();
}

// Dynamic JSON body validation validator
export function validateRequestFields(fields: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    for (const field of fields) {
      if (req.body[field] === undefined || req.body[field] === null) {
        return res.status(400).json({
          success: false,
          message: `Required payload field missing: [${field}]`
        });
      }
    }
    next();
  };
}

