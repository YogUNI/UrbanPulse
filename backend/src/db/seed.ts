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
    .catch(() => process.exit(1));
}
