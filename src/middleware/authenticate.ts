import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import {ACCESS_JWT_SECRET} from '#config';

const authenticate: RequestHandler = (req, _res, next) => {
  const { accessToken } = req.cookies; // requires cookie-parser dependency
  if (!accessToken)
    throw new Error("Not authenticated", { cause: { status: 401 } });

  try {
      const payload = jwt.verify(accessToken, ACCESS_JWT_SECRET) as jwt.JwtPayload;
      if (!payload.id || !payload.email) {
        return new Error("Invalid access token.", { cause: { status: 401 } });
      }
      const user = {
        id: payload.id,
        email: payload.email,
      };
    req.user = user;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return next(
        new Error("Expired access token", {
          cause: { status: 401, code: "ACCESS_TOKEN_EXPIRED" },
        }),
      );
    }
    return next(new Error("Invalid access token.", { cause: { status: 401 } }));
  }
  next();
};

export default authenticate;

