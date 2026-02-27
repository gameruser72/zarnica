import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import jwt from 'jsonwebtoken';
import config from '../config/index.js';

interface WebSocketClient extends WebSocket {
  userId?: string;
  isAlive: boolean;
}

class WebSocketManager {
  private wss: WebSocketServer;
  private clients: Map<string, WebSocketClient> = new Map();

  constructor(server: Server) {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.setupHandlers();
  }

  private setupHandlers(): void {
    this.wss.on('connection', (ws: WebSocketClient, req) => {
      ws.isAlive = true;

      const token = this.extractToken(req);
      if (token) {
        try {
          const decoded = jwt.verify(token, config.jwtSecret) as { id: string };
          ws.userId = decoded.id;
          this.clients.set(decoded.id, ws);
        } catch (error) {
          ws.close(1008, 'Invalid token');
          return;
        }
      }

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleMessage(ws, message);
        } catch (error) {
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
        }
      });

      ws.on('close', () => {
        if (ws.userId) {
          this.clients.delete(ws.userId);
        }
      });

      ws.send(JSON.stringify({ type: 'connected', message: 'WebSocket connected' }));
    });

    setInterval(() => {
      this.wss.clients.forEach((ws) => {
        const client = ws as WebSocketClient;
        if (!client.isAlive) {
          client.terminate();
          return;
        }
        client.isAlive = false;
        client.ping();
      });
    }, 30000);
  }

  private extractToken(req: any): string | null {
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    return url.searchParams.get('token');
  }

  private handleMessage(ws: WebSocketClient, message: any): void {
    switch (message.type) {
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong' }));
        break;
      case 'subscribe':
        break;
      default:
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
    }
  }

  public broadcast(message: any, excludeUserId?: string): void {
    const data = JSON.stringify(message);
    this.wss.clients.forEach((ws) => {
      const client = ws as WebSocketClient;
      if (client.readyState === WebSocket.OPEN && client.userId !== excludeUserId) {
        client.send(data);
      }
    });
  }

  public sendToUser(userId: string, message: any): void {
    const client = this.clients.get(userId);
    if (client && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  }

  public notifyNewNotification(userId: string, notification: any): void {
    this.sendToUser(userId, {
      type: 'notification',
      data: notification
    });
  }

  public notifyOrderUpdate(orderId: string, status: string, userId?: string): void {
    this.broadcast({
      type: 'order_update',
      data: { orderId, status }
    }, userId);
  }

  public getConnectedClientsCount(): number {
    return this.clients.size;
  }
}

export default WebSocketManager;
