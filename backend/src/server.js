const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { loadConfig } = require('./config/env');
const { createApp } = require('./app');

async function start() {
  const config = loadConfig();
  let repo;

  if (config.demoMode) {
    const { createMemoryRepository } = require('./repositories/memoryRepository');
    const { seedDemoData, DEMO_USER } = require('./services/demoSeed');
    repo = createMemoryRepository();
    await seedDemoData(repo);
    console.log('\n*** DEMO MODE: no database. Nothing is saved; data resets on restart. ***');
    console.log(`*** Demo login: ${DEMO_USER.email} / ${DEMO_USER.password} ***\n`);
  } else {
    const { connectDatabase } = require('./config/db');
    const { createMongoRepository } = require('./repositories/mongoRepository');
    repo = createMongoRepository();
    try {
      await connectDatabase(config.mongoUri);
    } catch (error) {
      throw new Error(`Could not connect to MongoDB: ${error.message}\nCheck that MongoDB is running and MONGODB_URI in backend/.env is correct.`);
    }
  }

  const server = createApp({ repo, config }).listen(config.port, () => {
    console.log(`SpendWise API running on http://localhost:${config.port}`);
  });
  server.on('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${config.port} is already in use. Change PORT in backend/.env.` : error);
    process.exit(1);
  });
}

start().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
