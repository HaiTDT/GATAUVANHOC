import type { Role } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload, type Secret } from "jsonwebtoken";
import { prisma } from "../lib/prisma";
import { getVerifiedAuthUser } from "../lib/cache";

type AuthJwtPayload = JwtPayload & {
  sub: string;
  email: string;
  role: Role;
};

const getJwtSecret = (): Secret | null => process.env.JWT_SECRET ?? null;

const getBearerToken = (authorization?: string): string | null => {
  if (!authorization) {
    return null;
  }

  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return null;
  }

  return token;
};

export const authenticateJwt = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const token = getBearerToken(req.headers.authorization);
  const jwtSecret = getJwtSecret();

  if (!token || !jwtSecret) {
    return res.status(401).json({
      message: "Unauthorized"
    });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret) as AuthJwtPayload;

    if (!decoded.sub || !decoded.email || !decoded.role) {
      return res.status(401).json({
        message: "Unauthorized"
      });
    }
    
    // Verify user exists using short TTL cache (avoids DB roundtrip on every request)
    const user = await getVerifiedAuthUser(decoded.sub, () =>
      prisma.user.findUnique({
        where: { id: decoded.sub },
        select: { id: true, email: true, role: true }
      })
    );

    if (!user) {
      return res.status(401).json({
        message: "User no longer exists"
      });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role as Role
    };

    return next();
  } catch {
    return res.status(401).json({
      message: "Unauthorized"
    });
  }
};
