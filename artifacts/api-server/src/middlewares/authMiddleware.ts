import type { NextFunction, Request, Response } from "express";

import { getSessionUser, SESSION_COOKIE, type AuthUser } from "../lib/auth";

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      isAuthenticated(): this is AuthedRequest;
    }

    interface AuthedRequest extends Request {
      user: AuthUser;
    }
  }
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  req.isAuthenticated = function (this: Request): this is Express.AuthedRequest {
    return Boolean(this.user);
  };

  const sid = req.cookies?.[SESSION_COOKIE] as string | undefined;
  if (sid) {
    try {
      const user = await getSessionUser(sid);
      if (user) req.user = user;
    } catch (error) {
      // Never log the error object here: ORM errors can embed query
      // parameters, and the session id is a bearer credential.
      const err = error as NodeJS.ErrnoException;
      req.log?.warn(
        { name: err.name, code: err.code },
        "Failed to load session",
      );
    }
  }
  next();
}
