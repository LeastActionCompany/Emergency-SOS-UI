import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../../models/index.js";
import { getEnv } from "../../config/env.js";

export function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  const source = typeof user.toObject === "function" ? user.toObject() : user;
  const { password, ...safeUser } = source;
  return safeUser;
}

function buildPayload(user) {
  return {
    sub: user._id.toString(),
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

export function signTokens(user) {
  const env = getEnv();
  const payload = buildPayload(user);

  return {
    accessToken: jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtAccessTtl }),
    refreshToken: jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtRefreshTtl }),
  };
}

function unauthorizedResponse(req, res) {
  return res.status(401).json({
    statusCode: 401,
    path: req.originalUrl,
    timestamp: new Date().toISOString(),
    error: {
      message: "Unauthorized",
      statusCode: 401,
    },
  });
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

    if (!token) {
      return unauthorizedResponse(req, res);
    }

    const payload = jwt.verify(token, getEnv().jwtSecret);
    const user = await User.findById(payload.sub);

    if (!user || user.isBlocked) {
      return unauthorizedResponse(req, res);
    }

    req.user = payload;
    req.authUser = user;
    return next();
  } catch {
    return unauthorizedResponse(req, res);
  }
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        statusCode: 403,
        path: req.originalUrl,
        timestamp: new Date().toISOString(),
        error: {
          message: "You do not have access to this resource",
          statusCode: 403,
        },
      });
    }

    return next();
  };
}

export { bcrypt, jwt };
