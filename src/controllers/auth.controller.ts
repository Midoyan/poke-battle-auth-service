import type { RequestHandler } from 'express';
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";

import { ACCESS_JWT_SECRET, ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL, SALT_ROUNDS } from '#config';

import { User } from "../models/index.ts";
import RefreshToken from "../models/RefreshToken.ts";

export const register: RequestHandler = async (req, res, next) => {
  // TODO: Implement user registration
  // Make sure to securely hash the password and storing only the hash
  // Issue an access and a refresh token and put them in cookies
  // Also store the refresh token in your db

try {
    const {
      body: { firstName, lastName, email, password },
    } = req;

    const found = await User.exists({ email });
    if (found)
      throw new Error("user already exist", { cause: { status: 409 } });

    const hash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await User.create({ firstName, lastName, email, password: hash });

    const payload = { email: user.email, id: user._id };

    const accessToken = jwt.sign(payload, ACCESS_JWT_SECRET, {
      expiresIn: ACCESS_TOKEN_TTL,
    });

    await RefreshToken.deleteMany({ userId: user._id });
    const refreshToken = crypto.randomUUID();
    await RefreshToken.create({ token: refreshToken, userId: user._id});

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_TTL*1000,
    });

    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: ACCESS_TOKEN_TTL*1000,
    });

    res.status(201).json({ msg: "Successfully registered" });
  } catch (error) {
    next(error);
  }
};

export const login: RequestHandler = async (req, res, next) => {
  // TODO: Implement user login
  // Check if the user exists in the database
  // Compare the password from the request with the hash in your db
  // Send an Error "Incorrect credentials" if either no user is found (invalid email) or the password is incorrect
  // Issue tokens and put them into cookies
  // Also store the refresh token in your db

    try {
    const {
      body: { email, password },
    } = req;

    const user = await User.findOne({ email }).select("+password");

    if (!user)
      throw new Error("Incorrect credentials", { cause: { status: 401 } });

    const match = await bcrypt.compare(password, user.password);

    if (!match)
      throw new Error("Incorrect credentials", { cause: { status: 401 } });

    const payload = { email: user.email, id: user._id };

    const accessToken = jwt.sign(payload, ACCESS_JWT_SECRET, {
      expiresIn: ACCESS_TOKEN_TTL,
    });

    await RefreshToken.deleteMany({ userId: user._id });

    const refreshToken = crypto.randomUUID();
    await RefreshToken.create({ token: refreshToken, userId: user._id });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_TTL*1000,
    });

    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: ACCESS_TOKEN_TTL*1000,
    });

    res.status(200).json({ msg: "Successfully logged in" });
  } catch (error) {
    next(error);
  }
};

export const delUser: RequestHandler = async (req, res, next) => {
  try {
    const { accessToken } = req.cookies;
    if (!accessToken)
      throw new Error("No Access Token Provided", { cause: { status: 401 } });

    try {
      const payload = jwt.verify(accessToken, ACCESS_JWT_SECRET) as jwt.JwtPayload;
      if (!payload.id ) {
        throw new Error("Invalid access token.", { cause: { status: 401 } });
      }

    const id=payload.id;
    const user = await User.findById(id);
    if (!user) throw new Error("User Not Found", { cause: { status: 404 } }); // better: neutral message

    await user.deleteOne();
    await RefreshToken.deleteMany({ userId: user._id });

    res.clearCookie("accessToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
    });

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    res.status(200).json({ msg: "User deleted" });
    return;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
       res.setHeader("WWW-Authenticate", 'Bearer error="token_expired", error_description="The access token expired"');
       res.status(401).json({ message: "Access token expired" });
       return;
      }
      return next(new Error("Invalid access token.", { cause: { status: 401 } }));
    }
  } catch (error) {
    return next(error);
  }
};


export const refresh: RequestHandler = async (req, res, next) => {
  // TODO: Implement access token refresh and refresh token rotation
  // Get the refresh token from the cookies and verify it
  // Look up the refresh token in the database, throw and error, if it canot be found
  // delete the old refresh token, look up the user and issue new tokens
  // store the new refresh token in your db and send both access and refresh token via cookies
  // every time both (!) tokens are renewed
  try {
    const { refreshToken } = req.cookies;
    if (!refreshToken)
      throw new Error("No Refresh Token Provided", { cause: { status: 401 } });

    const dbToken = await RefreshToken.findOne({ token: refreshToken });
    if (!dbToken)
      throw new Error("Refresh Token Not Found in DB", { cause: { status: 401 } }); // better: neutral message

    const user = await User.findById(dbToken.userId);
    await dbToken.deleteOne();
    if (!user) throw new Error("User Not Found", { cause: { status: 404 } }); // better: neutral message

    const newRefreshToken = crypto.randomUUID();
    await RefreshToken.create({ token: newRefreshToken, userId: user._id });

    const payload = { email: user.email, id: user._id };
    const newAccessToken = jwt.sign(payload, ACCESS_JWT_SECRET, {
      expiresIn: ACCESS_TOKEN_TTL,
    });

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_TTL*1000,
    });

    res.cookie("accessToken", newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: ACCESS_TOKEN_TTL*1000,
    });

    res.status(200).json({ msg: "Tokens refreshed" });
  } catch (error) {
    next(error);
  }
};

export const logout: RequestHandler = async (req, res, next) => {
  // TODO: Implement logout by removing the tokens
  // Get the tokens from the cookies
  // Delete the refresh token from your database
  // Clear both cookies
  // A longer living access token, or a token in a higher risk use case would need to be put on a token blacklist - another entry in your db - and checked on validation
  // Since our access tokens are valid for a couple of minutes the risk here is acceptable

   try { // no error, just best effort
    const { refreshToken } = req.cookies;

    if (refreshToken) {
      await RefreshToken.deleteOne({ token: refreshToken });
    }

    res.clearCookie("accessToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    res.status(200).json({ msg: "Successfully logged out" });
   } catch (error) {
    next(error);
  }
};

export const me: RequestHandler = async (req, res, next) => {
  // TODO: Implement a me handler
  // Get the access token and use it to retrieve the user's data
  // Make sure that the token is valid and not expired
  // When expired, send a WWW-Authenticate Header with a 'token_expired' payload
  try {
    const { accessToken } = req.cookies;
    if (!accessToken)
      throw new Error("No Access Token Provided", { cause: { status: 401 } });

    try {
      const payload = jwt.verify(accessToken, ACCESS_JWT_SECRET) as jwt.JwtPayload;
      if (!payload.id || !payload.email) {
        throw new Error("Invalid access token.", { cause: { status: 401 } });
      }

      const email=payload.email;
      const user = await User.findOne({email});
      if (!user) throw new Error("User Not Found", { cause: { status: 401 } }); // better: neutral message

      res.status(200).json(user);
      return;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
       res.setHeader("WWW-Authenticate", 'Bearer error="token_expired", error_description="The access token expired"');
       res.status(401).json({ message: "Access token expired" });
       return;
      }
      return next(new Error("Invalid access token.", { cause: { status: 401 } }));
    }
  } catch (error) {
    return next(error);
  }
};

