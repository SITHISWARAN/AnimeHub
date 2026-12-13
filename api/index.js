import { createApp } from '../server/app.js';

// Vercel serverless entry point exporting the configured Express application without app.listen().
const app = createApp();

export default app;
