import { createApp } from './app.js';
import { env } from './config/env.js';
const app = createApp();
app.listen(env.port, () => {
    console.log(`VITStay Backend API listening on http://localhost:${env.port}`);
    console.log(`Environment: ${env.nodeEnv} | CORS Origin: ${env.corsOrigin}`);
});
