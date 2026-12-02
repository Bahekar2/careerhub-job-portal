import 'dotenv/config';
import http from 'http';
import app, { allowedOrigins } from './app.js';
import connectDB from './config/db.js';
import { initSocket } from './utils/socket.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);
initSocket(server, allowedOrigins());

connectDB()
  .then(() => server.listen(PORT, () => console.log(`API + Socket.IO running on port ${PORT}`)))
  .catch((err) => { console.error('Failed to start:', err.message); process.exit(1); });
