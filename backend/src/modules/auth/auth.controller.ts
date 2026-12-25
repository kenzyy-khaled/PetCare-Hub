import type { Request, Response } from 'express';
import { loginUser, registerUser } from './auth.service.js';
import { AppError } from '../../utils/http.js';

export async function register(req: Request, res: Response) {
  try {
    const { name, email, password, phone, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Name, email and password are required',
      });
    }

    const user = await registerUser({
      name,
      email,
      password,
      phone,
      role,
    });

    return res.status(201).json({
      message: 'Registration successful',
      user,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ message: error.message });
    }

    const message =
      error instanceof Error ? error.message : 'Registration failed';

    const status = message === 'Email is already registered' ? 409 : 400;

    return res.status(status).json({ message });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required',
      });
    }

    const result = await loginUser(email, password);

    return res.status(200).json({
      message: 'Login successful',
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Login failed';

    const status =
      message === 'Account is suspended' ? 403 : 401;

    return res.status(status).json({ message });
  }
}