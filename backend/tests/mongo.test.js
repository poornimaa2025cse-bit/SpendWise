// The same API tests against a real MongoDB. Uses a throwaway database that is
// emptied before and after. Override with MONGODB_TEST_URI (name must contain "test").
const mongoose = require('mongoose');
const apiSuite = require('./apiSuite');
const { connectDatabase } = require('../src/config/db');
const { createMongoRepository } = require('../src/repositories/mongoRepository');

const uri = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/spendwise_test';

apiSuite('MongoDB storage', async () => {
  const repo = createMongoRepository();
  await connectDatabase(uri);
  if (!mongoose.connection.name.includes('test')) {
    await mongoose.disconnect();
    throw new Error('Refusing to run: the test database name must contain "test".');
  }
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
  return {
    repo,
    teardown: async () => {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    },
  };
});
