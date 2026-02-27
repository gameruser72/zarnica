import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

import config from './config/index.js';
import { initializeDatabase, seedDatabase } from './database/init.js';
import WebSocketManager from './websocket/server.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import vehicleRoutes from './routes/vehicles.js';
import driverRoutes from './routes/drivers.js';
import orderRoutes from './routes/orders.js';
import routeRoutes from './routes/routes.js';
import notificationRoutes from './routes/notifications.js';
import warehouseRoutes from './routes/warehouse.js';
import settingsRoutes from './routes/settings.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = createServer(app);

const wsManager = new WebSocketManager(server);

app.use(cors({
  origin: [
    `http://localhost:${config.frontendPort}`,
    `http://127.0.0.1:${config.frontendPort}`,
    'http://localhost:41009',
    'http://127.0.0.1:41009'
  ],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

if (config.nodeEnv === 'development') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });
}

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    websocketClients: wsManager.getConnectedClientsCount()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/routes', routeRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/warehouse', warehouseRoutes);
app.use('/api/settings', settingsRoutes);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: config.nodeEnv === 'development' ? err.message : 'Internal server error' 
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

async function startServer() {
  try {
    initializeDatabase();
    seedDatabase();

    server.listen(config.port, () => {
      console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   НТЦ Зарница - Logistics API Server               ║
║                                                        ║
║   Server running on port: ${config.port}                     ║
║   Frontend port: ${config.frontendPort}                               ║
║   WebSocket: /ws                                   ║
║                                                        ║
║   Environment: ${config.nodeEnv}                               ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export { wsManager };
