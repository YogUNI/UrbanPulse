import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../db/index.js';

export class UserController {
  static async getUsers(req: Request, res: Response): Promise<void> {
    try {
      const { role } = req.query;
      let queryText = 'SELECT id, name, email, role, avatar_url, is_banned, created_at FROM users';
      const params: any[] = [];


      if (role) {
        queryText += ' WHERE role = $1';
        params.push(String(role));
      }

      queryText += ' ORDER BY created_at DESC';

      const result = await pool.query(queryText, params);
      res.json({ success: true, data: result.rows, error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async updateUserRole(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const { role } = req.body;

      if (!['citizen', 'admin', 'officer'].includes(role)) {
        res.status(400).json({ success: false, data: null, error: 'Role tidak valid' });
        return;
      }

      const result = await pool.query(
        'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role, is_banned',
        [role, id]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'User tidak ditemukan' });
        return;
      }

      res.json({ success: true, data: result.rows[0], error: null });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async toggleBanUser(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const { is_banned } = req.body;

      if (typeof is_banned !== 'boolean') {
        res.status(400).json({ success: false, data: null, error: 'Status is_banned harus boolean' });
        return;
      }

      // Pastikan tidak mem-ban diri sendiri
      if (req.user && req.user.id === id) {
        res.status(400).json({ success: false, data: null, error: 'Tidak dapat menonaktifkan akun sendiri' });
        return;
      }

      const result = await pool.query(
        'UPDATE users SET is_banned = $1 WHERE id = $2 RETURNING id, name, email, role, is_banned',
        [is_banned, id]
      );

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'User tidak ditemukan' });
        return;
      }

      const user = result.rows[0];

      // Jika diban, buat notifikasi ke user tersebut
      if (is_banned) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message)
           VALUES ($1, $2, $3)`,
          [
            id,
            'Akun Anda Dinonaktifkan',
            'Akun Anda telah dinonaktifkan oleh Administrator karena melanggar ketentuan pelaporan.',
          ]
        ).catch(() => {}); // Optional fail-safe jika tabel notifikasi opsional
      }

      res.json({
        success: true,
        data: user,
        message: is_banned ? 'Akun pengguna berhasil dinonaktifkan (Banned)' : 'Akun pengguna berhasil dipulihkan (Unbanned)',
        error: null,
      });
    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }

  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, data: null, error: 'Tidak terotentikasi' });
        return;
      }

      const userId = req.user.id;
      const { name, email, avatar_url, current_password, new_password } = req.body;

      if (!name && !email && avatar_url === undefined && !new_password) {
        res.status(400).json({ success: false, data: null, error: 'Tidak ada data yang diubah' });
        return;
      }

      // Cek user saat ini
      const userRes = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
      if (userRes.rows.length === 0) {
        res.status(404).json({ success: false, data: null, error: 'User tidak ditemukan' });
        return;
      }
      const currentUser = userRes.rows[0];

      // Jika mau ganti password, wajib verifikasi current_password
      let passwordHash = currentUser.password_hash;
      if (new_password) {
        if (!current_password) {
          res.status(400).json({ success: false, data: null, error: 'Password saat ini wajib diisi untuk mengganti password baru' });
          return;
        }
        const isMatch = await bcrypt.compare(current_password, currentUser.password_hash);
        if (!isMatch) {
          res.status(400).json({ success: false, data: null, error: 'Password saat ini salah' });
          return;
        }
        passwordHash = await bcrypt.hash(new_password, 10);
      }

      const updatedName = name?.trim() || currentUser.name;
      const updatedEmail = email?.trim().toLowerCase() || currentUser.email;
      const updatedAvatarUrl = avatar_url !== undefined ? avatar_url : currentUser.avatar_url;

      // Cek jika email baru sudah dipakai akun lain
      if (updatedEmail !== currentUser.email) {
        const checkEmail = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [updatedEmail, userId]);
        if (checkEmail.rows.length > 0) {
          res.status(400).json({ success: false, data: null, error: 'Email sudah terdaftar oleh pengguna lain' });
          return;
        }
      }

      const result = await pool.query(
        `UPDATE users 
         SET name = $1, email = $2, password_hash = $3, avatar_url = $4
         WHERE id = $5 
         RETURNING id, name, email, role, avatar_url, is_banned, created_at`,
        [updatedName, updatedEmail, passwordHash, updatedAvatarUrl, userId]
      );

      res.json({
        success: true,
        data: result.rows[0],
        message: 'Profil berhasil diperbarui!',
        error: null,
      });

    } catch (error: any) {
      res.status(500).json({ success: false, data: null, error: error.message });
    }
  }
}

