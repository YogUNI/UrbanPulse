import bcrypt from 'bcrypt';
import { pool } from './index.js';

export async function seedDatabase() {
  console.log('🌱 Melakukan seeding data awal...');
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Seed Categories (Master data)
    const categories = [
      { name: 'Jalan Rusak / Berlubang', priority_weight: 4 },
      { name: 'Banjir / Genangan Air', priority_weight: 5 },
      { name: 'Penumpukan Sampah Liar', priority_weight: 3 },
      { name: 'Lampu Jalan Mati / PJU Rusak', priority_weight: 2 },
      { name: 'Fasilitas Umum / Trotoar Rusak', priority_weight: 2 },
      { name: 'Pohon Tumbang / Membahayakan', priority_weight: 5 },
    ];

    console.log('Inserting master categories...');
    const categoryMap = new Map<string, string>();
    for (const cat of categories) {
      const res = await client.query(
        `INSERT INTO categories (name, priority_weight)
         VALUES ($1, $2)
         ON CONFLICT (name) DO UPDATE SET priority_weight = EXCLUDED.priority_weight
         RETURNING id, name;`,
        [cat.name, cat.priority_weight]
      );
      categoryMap.set(res.rows[0].name, res.rows[0].id);
    }

    // 2. Seed Default Users (Admin, Officer, Citizen)
    console.log('Inserting default users...');
    const saltRounds = 10;
    const defaultPassword = 'Password123!';
    const passwordHash = await bcrypt.hash(defaultPassword, saltRounds);

    const users = [
      { name: 'Super Admin UrbanPulse', email: 'admin@urbanpulse.id', role: 'admin' },
      { name: 'Petugas Lapangan Dinas PU', email: 'officer@urbanpulse.id', role: 'officer' },
      { name: 'Warga Peduli (Budi)', email: 'citizen@urbanpulse.id', role: 'citizen' },
      { name: 'Warga Peduli (Siti)', email: 'citizen2@urbanpulse.id', role: 'citizen' },
    ];

    const userMap = new Map<string, string>();
    for (const u of users) {
      const res = await client.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
         RETURNING id, role, email;`,
        [u.name, u.email, passwordHash, u.role]
      );
      userMap.set(u.email, res.rows[0].id);
    }

    // 3. Seed 4 Initial Suara Warga (Testimonials) if empty
    await client.query(`
      CREATE TABLE IF NOT EXISTS testimonials (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(120) NOT NULL,
        city VARCHAR(100) NOT NULL,
        role VARCHAR(120) NOT NULL,
        report_type VARCHAR(150) NOT NULL,
        comment TEXT NOT NULL,
        rating INT NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
        resolved_time VARCHAR(60) NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const testiCount = await client.query('SELECT COUNT(*)::int AS total FROM testimonials');
    if ((testiCount.rows[0]?.total ?? 0) === 0) {
      const initialTestimonials = [
        {
          name: 'Budi Santoso',
          city: 'Jakarta Barat',
          role: 'Warga Kebon Jeruk',
          report_type: 'Jalan Rusak Berlubang',
          comment:
            'Lubang jalan depan gang yang bahaya banget pas malam hari akhirnya diaspal mulus setelah warga sekitar kompak lapor di UrbanPulse. Keren banget bisa liat bukti foto after-nya!',
          rating: 5,
          resolved_time: '18 Jam',
        },
        {
          name: 'Siti Rahmawati',
          city: 'Bandung',
          role: 'Warga Dago',
          report_type: 'Lampu Penerangan Padam',
          comment:
            'Lampu jalan padam hampir sebulan langsung menyala kembali dalam kurun 24 jam setelah tiket diverifikasi. Notifikasinya sangat jelas dari petugas berangkat sampai selesai.',
          rating: 5,
          resolved_time: '14 Jam',
        },
        {
          name: 'Kevin Wijaya',
          city: 'Surabaya',
          role: 'Warga Gubeng',
          report_type: 'Saluran Air / Drainase',
          comment:
            'Gak perlu kenal orang dinas atau bikin surat berbelit-belit. Cukup jepret foto dari kamera HP, lokasinya otomatis pas dan petugas dinas PU langsung meluncur.',
          rating: 5,
          resolved_time: '22 Jam',
        },
        {
          name: 'Rina Andriani',
          city: 'Medan',
          role: 'Warga Medan Kota',
          report_type: 'Tumpukan Sampah Liar',
          comment:
            'Suka sekali dengan transparansi sistemnya. Kita warga merasa dihargai karena setiap laporan dipantau publik dan gak hilang di tengah jalan.',
          rating: 5,
          resolved_time: '12 Jam',
        },
      ];
      for (const t of initialTestimonials) {
        await client.query(
          `INSERT INTO testimonials (name, city, role, report_type, comment, rating, resolved_time, is_active)
           VALUES ($1, $2, $3, $4, $5, $6, $7, true)`,
          [t.name, t.city, t.role, t.report_type, t.comment, t.rating, t.resolved_time]
        );
      }
    }

    await client.query('COMMIT');
    console.log('✅ Seeding data awal berhasil diselesaikan!');
    console.log('Akun default (Password: Password123!):');
    console.log('- Admin   : admin@urbanpulse.id');
    console.log('- Officer : officer@urbanpulse.id');
    console.log('- Citizen : citizen@urbanpulse.id');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Gagal melakukan seeding data:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (process.argv[1]?.includes('seed')) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Seeding gagal:', err?.message || err);
      process.exit(1);
    });
}
