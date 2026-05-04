import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { router } from './routes';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

app.use('/api/v1', router);

app.listen(PORT, () => {
  console.info(`[server] Mini Jira API running on http://localhost:${PORT}`);
});

export default app;
