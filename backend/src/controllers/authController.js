import * as authService from '../services/authService.js';
import { revokeToken } from '../utils/generateToken.js';

export async function register(req, res, next) {
  try {
    const { fullName, registerNumber, dateOfBirth, branch, email } = req.body;
    const result = await authService.registerStudent({
      fullName,
      registerNumber,
      dateOfBirth,
      branch,
      email,
    });

    res.status(201).json({
      success: true,
      message: 'Student registered successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { registerNumber, dateOfBirth, branch } = req.body;
    const result = await authService.loginStudent({
      registerNumber,
      dateOfBirth,
      branch,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
}

export async function logout(req, res) {
  revokeToken(req.tokenPayload);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

