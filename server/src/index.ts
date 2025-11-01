import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { config } from './config';
import { seedTemplates } from './services/templates';
import generateRouter from './routes/generate';
import projectsRouter from './routes/projects';
import planFreeformRouter from './routes/plan-freeform';

const app = express();

// Middleware
app.use(cors({
  origin: process.env['NODE_ENV'] === 'production' 
    ? ['http://localhost:5173'] 
    : true
}));
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/generate', generateRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/plan', planFreeformRouter);

// Error handling
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
async function startServer() {
  try {
    // Run migrations first
    console.log('Running database migrations...');
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execAsync = promisify(exec);
    
    try {
      await execAsync('pnpm run migrate:up');
      console.log('Database migrations completed successfully');
    } catch (migrationError) {
      console.log('Migrations may have already been run, continuing...');
    }

    // Seed templates on startup
    await seedTemplates();
    console.log('Templates seeded successfully');

    app.listen(config.PORT, () => {
      console.log(`Server running on port ${config.PORT}`);
      console.log(`Health check: http://localhost:${config.PORT}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
