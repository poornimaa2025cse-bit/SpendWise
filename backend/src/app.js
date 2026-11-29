const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { createApiRouter } = require('./routes');
const { securityHeaders } = require('./middleware/security');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// The repository (MongoDB or demo memory) is injected, which also helps testing.
function createApp({ repo, config }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use(cors({ origin: config.clientOrigins, exposedHeaders: ['Content-Disposition'] }));
  app.use(express.json({ limit: '50kb' }));

  app.use('/api', createApiRouter({ repo, config }));
  app.use('/api', notFound);

  // In production the built React app is served by the same server.
  const dist = path.join(__dirname, '../../frontend/dist');
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist));
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
