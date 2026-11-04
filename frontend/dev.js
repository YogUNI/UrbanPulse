import { fileURLToPath } from 'url';
import path from 'path';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
process.chdir(__dirname);

async function main() {
  try {
    // 1. Citizen Portal Server (Port 3000)
    const citizenServer = await createServer({
      configFile: path.resolve(__dirname, 'vite.config.ts'),
      root: __dirname,
    });
    await citizenServer.listen(3000);

    // 2. Admin Command Center Server (Port 3001)
    const adminServer = await createServer({
      configFile: path.resolve(__dirname, 'vite.admin.config.ts'),
      root: __dirname,
    });
    await adminServer.listen(3001);

    console.log('\n');
    console.log('  \x1b[1m\x1b[36mUrbanPulse Dual-Platform Dev Server Siap!\x1b[0m');
    console.log('  ────────────────────────────────────────────────────────');
    console.log('  \x1b[32m➜\x1b[0m  \x1b[1mPortal Warga (Citizen):\x1b[0m      \x1b[36mhttp://localhost:3000/\x1b[0m');
    console.log('  \x1b[33m➜\x1b[0m  \x1b[1mAdmin Command Center:\x1b[0m        \x1b[33mhttp://localhost:3001/\x1b[0m');
    console.log('  ────────────────────────────────────────────────────────\n');
  } catch (err) {
    console.error('Error starting servers:', err);
    process.exit(1);
  }
}

main();
