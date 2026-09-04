import { pool } from './db/index.js';
import { ReportService } from './services/reportService.js';

async function runEndToEndVerification() {
  console.log('🧪 Memulai Automated Verification Backend & GIS Logic...');

  // 1. Ambil ID User dan Kategori
  const citizenRes = await pool.query("SELECT id FROM users WHERE email = 'citizen@urbanpulse.id'");
  const citizen2Res = await pool.query("SELECT id FROM users WHERE email = 'citizen2@urbanpulse.id'");
  const adminRes = await pool.query("SELECT id FROM users WHERE email = 'admin@urbanpulse.id'");
  const officerRes = await pool.query("SELECT id FROM users WHERE email = 'officer@urbanpulse.id'");
  const catRes = await pool.query("SELECT id FROM categories WHERE name = 'Jalan Rusak / Berlubang'");

  const citizenId = citizenRes.rows[0].id;
  const citizen2Id = citizen2Res.rows[0].id;
  const adminId = adminRes.rows[0].id;
  const officerId = officerRes.rows[0].id;
  const categoryId = catRes.rows[0].id;

  console.log('1. User and Category IDs loaded.');

  // Lokasi Uji Coba: Monas Jakarta (-6.175392, 106.827153)
  const lat = -6.175392;
  const lng = 106.827153;

  // Bersihkan data test lama jika ada
  await pool.query("DELETE FROM reports WHERE title LIKE 'TEST_%'");

  // 2. Test Insert Laporan Pertama
  const insert1 = await pool.query(`
    INSERT INTO reports (user_id, category_id, title, description, location, status, confirmation_count)
    VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326), 'pending', 0)
    RETURNING id;
  `, [citizenId, categoryId, 'TEST_Jalan Rusak Monas', 'Lubang di dekat monas', lng, lat]);
  const rep1Id = insert1.rows[0].id;
  console.log('2. Report 1 created:', rep1Id);

  // 3. Test Deduplikasi 50m (Geser sedikit ~15 meter: -6.175300, 106.827150)
  const latNear = -6.175300;
  const lngNear = 106.827150;
  const dupId = await ReportService.findDuplicate(categoryId, latNear, lngNear);
  if (dupId === rep1Id) {
    console.log('✅ PostGIS 50m Deduplication BERHASIL mendeteksi laporan yang berdekatan!');
  } else {
    console.error('❌ Deduplikasi gagal: tidak mendeteksi laporan yang sama');
    process.exit(1);
  }

  // 4. Test Lokasi di Luar Radius 50m (Geser ~500 meter: -6.179000, 106.827150)
  const latFar = -6.179000;
  const lngFar = 106.827150;
  const farDup = await ReportService.findDuplicate(categoryId, latFar, lngFar);
  if (farDup === null) {
    console.log('✅ PostGIS Spatial Boundary Check BERHASIL (di luar radius 50m tidak diduplikasi)!');
  } else {
    console.error('❌ PostGIS Boundary Check gagal');
    process.exit(1);
  }

  // 5. Test State Machine & Threshold
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Tambah 5 konfirmasi ke laporan 1
    await client.query("UPDATE reports SET confirmation_count = 5 WHERE id = $1", [rep1Id]);
    await ReportService.handleConfirmationThreshold(client, rep1Id);
    await client.query('COMMIT');
  } finally {
    client.release();
  }

  const checkStatus = await pool.query("SELECT status FROM reports WHERE id = $1", [rep1Id]);
  if (checkStatus.rows[0].status === 'under_review') {
    console.log('✅ State Machine Threshold BERHASIL: status otomatis naik ke under_review!');
  } else {
    console.error('❌ State Machine Threshold gagal, status saat ini:', checkStatus.rows[0].status);
    process.exit(1);
  }

  // Bersihkan data test
  await pool.query("DELETE FROM reports WHERE id = $1", [rep1Id]);
  console.log('✨ Semua logic database, PostGIS spatial query, dan business rules lulus verifikasi!');
  process.exit(0);
}

runEndToEndVerification().catch(e => {
  console.error('Verification error:', e);
  process.exit(1);
});
