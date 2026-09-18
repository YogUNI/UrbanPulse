import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../db/index.js';
import { config } from '../config/index.js';
import { UserRole } from '../types/index.js';

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password } = req.body;

      if (!name || !email || !password) {
        res.status(400).json({ success: false, data: null, error: 'Nama, email, dan password wajib diisi' });
        return;
      }

      // Check existing email
      const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
      if (existingUser.rows.length > 0) {
        res.status(400).json({ success: false, data: null, error: 'Email sudah terdaftar' });
        return;
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const role: UserRole = 'citizen'; // Default role

      const insertRes = await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, email, role, created_at;`,
        [name, email.toLowerCase(), passwordHash, role]
      );

      const user = insertRes.rows[0];

      res.status(201).json({
        success: true,
        data: user,
        message: 'Registrasi berhasil',
        error: null,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ success: false, data: null, error: 'Email dan password wajib diisi' });
        return;
      }

      const userRes = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
      if (userRes.rows.length === 0) {
        res.status(401).json({ success: false, data: null, error: 'Kredensial tidak valid' });
        return;
      }

      const user = userRes.rows[0];
      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        res.status(401).json({ success: false, data: null, error: 'Kredensial tidak valid' });
        return;
      }

      if (user.is_banned) {
        res.status(403).json({
          success: false,
          data: null,
          error: 'Akun Anda telah dinonaktifkan (banned) oleh Administrator. Silakan hubungi pengelola sistem.',
        });
        return;
      }

      const payload = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };

      const accessToken = jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn as any });
      const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, { expiresIn: config.jwt.refreshExpiresIn as any });

      res.json({
        success: true,
        data: {
          accessToken,
          refreshToken,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar_url: user.avatar_url || null,
          },
        },
        error: null,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async getMe(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, data: null, error: 'Tidak terotentikasi' });
        return;
      }

      const userRes = await pool.query(
        'SELECT id, name, email, role, avatar_url, created_at FROM users WHERE id = $1',
        [req.user.id]
      );

      if (userRes.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'User tidak ditemukan' });
        return;
      }

      res.json({
        success: true,
        data: userRes.rows[0],
        error: null,
      });

    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }
}
