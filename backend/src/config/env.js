const crypto = require('crypto');

function loadConfig(env = process.env, argv = process.argv) {
  const demoMode = argv.includes('--demo') || env.DEMO_MODE === 'true';
  const production = env.NODE_ENV === 'production';
  let jwtSecret = env.JWT_SECRET;
  const weakSecret = !jwtSecret || jwtSecret.length < 32 || jwtSecret.startsWith('replace_with');

  if (!demoMode) {
    const problems = [];
    if (!env.MONGODB_URI) problems.push('MONGODB_URI is not set.');
    if (weakSecret) problems.push('JWT_SECRET must be a random string of at least 32 characters.');
    if (problems.length) {
      throw new Error([
        'SpendWise cannot start:',
        ...problems.map((p) => `  - ${p}`),
        '',
        'Fix: run "npm run setup" in the backend folder and check backend/.env,',
        'or try it without a database using "npm run demo" (data is NOT saved).',
      ].join('\n'));
    }
  } else if (weakSecret) {
    jwtSecret = crypto.randomBytes(48).toString('hex');
  }

  return {
    demoMode,
    production,
    port: Number(env.PORT) || 5000,
    mongoUri: env.MONGODB_URI,
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN || '7d',
    clientOrigins: (env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean),
  };
}

module.exports = { loadConfig };
