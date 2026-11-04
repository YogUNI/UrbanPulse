import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import apiRouter from './routes/api.js';

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Healthcheck
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'UrbanPulse API', timestamp: new Date().toISOString() });
});

// Mount API v1
app.use('/api/v1', apiRouter);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, data: null, error: 'Endpoint tidak ditemukan' });
});

// Start Server
app.listen(config.port, () => {
  console.log(`🚀 UrbanPulse Backend API running on http://localhost:${config.port}`);
  console.log(`📡 Base URL API: http://localhost:${config.port}/api/v1`);
});
