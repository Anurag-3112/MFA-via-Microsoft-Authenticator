import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5001;
const app = createApp();

await connectDB();

app.listen(PORT, () => {
  console.log(`[server] Listening on http://localhost:${PORT}`);
});
