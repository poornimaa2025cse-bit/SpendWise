// Creates backend/.env from .env.example with a freshly generated JWT secret.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const target = path.join(root, '.env');

if (fs.existsSync(target)) {
  console.log('.env already exists - leaving it unchanged.');
} else {
  const example = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(target, example.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`));
  console.log('Created backend/.env with a new JWT secret.');
  console.log('Check MONGODB_URI inside it, then run: npm run dev');
}
