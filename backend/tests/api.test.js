// API tests using the in-memory repository (no database required).
const apiSuite = require('./apiSuite');
const { createMemoryRepository } = require('../src/repositories/memoryRepository');

apiSuite('Memory storage', async () => ({ repo: createMemoryRepository(), teardown: async () => {} }));
