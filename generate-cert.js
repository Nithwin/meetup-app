const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const certDir = path.join(__dirname, 'certs');
const keyPath = path.join(certDir, 'key.pem');
const certPath = path.join(certDir, 'cert.pem');

// Create certs directory if it doesn't exist
if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir, { recursive: true });
}

// Check if certificates already exist
if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  console.log('✅ Certificates already exist');
  process.exit(0);
}

console.log('🔐 Generating self-signed SSL certificates...');

try {
  // Generate self-signed certificate
  // Valid for 365 days, works for localhost and IP addresses
  execSync(
    `openssl req -x509 -newkey rsa:4096 -keyout "${keyPath}" -out "${certPath}" -days 365 -nodes -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"`,
    { stdio: 'inherit' }
  );
  console.log('✅ Certificates generated successfully!');
  console.log(`   Key: ${keyPath}`);
  console.log(`   Cert: ${certPath}`);
} catch (error) {
  console.error('❌ Error generating certificates. Make sure OpenSSL is installed.');
  console.error('   Windows: Download from https://slproweb.com/products/Win32OpenSSL.html');
  console.error('   Or use: npm install -g mkcert');
  process.exit(1);
}

