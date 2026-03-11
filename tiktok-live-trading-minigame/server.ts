import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // SSE Clients
  let clients: express.Response[] = [];

  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    clients.push(res);

    req.on('close', () => {
      clients = clients.filter(c => c !== res);
    });
  });

  // TikTok Event Endpoint (Alias for simplicity)
  app.all('/webhook', (req, res) => {
    handleTikTokEvent(req, res, clients);
  });

  // TikTok Event Endpoint
  app.all('/api/tiktok/event', (req, res) => {
    handleTikTokEvent(req, res, clients);
  });

  function handleTikTokEvent(req: express.Request, res: express.Response, clients: express.Response[]) {
    console.log(`--- Incoming Webhook (${req.method}) ---`);
    
    // Use body for POST, query for GET
    const payload = req.method === 'GET' ? req.query : req.body;
    
    console.log('Payload:', JSON.stringify(payload, null, 2));

    let type = payload.type || payload.event;
    let data = payload.data;
    
    // If data isn't a nested object, try to construct it from the flat payload
    if (!data && (payload.nickname || payload.comment || payload.gift_name)) {
      data = {
        nickname: payload.nickname || payload.user || payload.nickname_raw || 'User',
        comment: payload.comment || payload.text || payload.comment_raw || '',
        giftName: payload.gift_name || payload.giftName || payload.gift_name_raw || ''
      };
    }

    if (!type || !data) {
      // If it's a simple hit without data, we might still want to log it
      console.log('Webhook hit with no specific event data.');
      return res.status(200).json({ status: 'ok', message: 'Endpoint active' });
    }
    
    console.log(`Broadcasting ${type} event from ${data.nickname}`);
    
    // Broadcast to all SSE clients
    const ssePayload = JSON.stringify({ type, data });
    clients.forEach(client => {
      try {
        client.write(`data: ${ssePayload}\n\n`);
      } catch (err) {
        console.error('Error writing to client:', err);
      }
    });
    
    res.json({ status: 'ok', broadcasted: true });
  }

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
