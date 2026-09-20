/**
 * End-to-End Test for Authentication, Approval/Rejection Workflow, and SMTP Email Notifications
 */
const http = require('http');

const PORT = process.env.PORT || 5001;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const request = (endpoint, options = {}, data = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(endpoint, BASE_URL);
    const reqOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    };

    const req = http.request(reqOptions, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, text: body });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
};

async function runTests() {
  console.log('==================================================');
  console.log('  STARTING NEXVAULT AUTHENTICATION & SMTP WORKFLOW TESTS');
  console.log('==================================================\n');

  try {
    // 1. Health check
    const health = await request('/api/health');
    console.log('✔ [1/7] Health Check:', health.status === 200 ? 'PASSED' : 'FAILED', health.data);

    // 2. Register Company A (Target for Approval)
    const testEmailA = `test.approval.${Date.now()}@logistics.com`;
    const regA = await request('/api/auth/register', { method: 'POST' }, {
      companyName: 'Starlight Global Logistics',
      contactName: 'Rohit Sharma',
      workEmail: testEmailA,
      warehouseCount: 3,
      password: 'password2026'
    });
    console.log('✔ [2/7] Company Registration (Status: Pending):', regA.status === 201 ? 'PASSED' : 'FAILED');
    console.log('        Company ID:', regA.data.company.id, '| Reference:', regA.data.reference);

    // 3. Attempt Login While Pending
    const pendingLogin = await request('/api/auth/login', { method: 'POST' }, {
      email: testEmailA,
      password: 'password2026',
      role: 'company-admin'
    });
    console.log('✔ [3/7] Block Sign-In for Pending Account:', pendingLogin.status === 403 ? 'PASSED (Blocked as expected)' : 'FAILED', pendingLogin.data.message);

    // 4. Platform Admin Approves Company A
