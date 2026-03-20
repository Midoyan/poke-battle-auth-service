import { Router } from 'express';
import { login, logout, me, refresh, register, delUser } from '#controllers';
import { validateBodyZod } from '#middleware';
import { loginSchema, registerSchema } from '#schemas'; // TODO: use the schemas for validation

const authRoutes = Router();

authRoutes.post('/register', validateBodyZod(registerSchema), register);

authRoutes.post('/login', validateBodyZod(loginSchema), login);

authRoutes.post('/refresh', refresh);

authRoutes.post('/logout', logout);

authRoutes.get('/delete', delUser);

authRoutes.get('/me', me);

export default authRoutes;
