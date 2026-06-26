// -------------------------------------------------
// FastAPI Mock Server.
// Simulates the /analyze endpoint for development and Docker.
// Returns deterministic analysis results based on quote ID.
// -------------------------------------------------

const http = require('http');

const PORT = 8000;

const server = http.createServer((req, res) => {
  // CORS headers
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health check
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200);
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  // POST /analyze
  if (req.method === 'POST' && req.url === '/analyze') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const quoteId = data.quote_id || 'unknown';

        console.log(`[FastAPI Mock] Analyzing quote: ${quoteId}`);

        // Simulate processing time (200-800ms)
        const delay = 200 + Math.random() * 600;

        setTimeout(() => {
          // Deterministic-ish risk based on quote ID
          const risks = ['Low', 'Medium', 'High'];
          const hash = quoteId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
          const risk = risks[hash % risks.length];
          const confidence = 75 + Math.floor(Math.random() * 25);

          const missingItems = risk === 'High'
            ? ['Technical specifications', 'Budget breakdown']
            : risk === 'Medium'
              ? ['Timeline estimate']
              : [];

          const response = {
            risk,
            confidence,
            missing_items: missingItems,
          };

          console.log(`[FastAPI Mock] Result for ${quoteId}:`, JSON.stringify(response));

          res.writeHead(200);
          res.end(JSON.stringify(response));
        }, delay);
      } catch (err) {
        console.error('[FastAPI Mock] Parse error:', err.message);
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  // 404 for everything else
  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`[FastAPI Mock] Running on port ${PORT}`);
});
