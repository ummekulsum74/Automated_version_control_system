
const http = require('http');
const fs = require('fs');
const path = require('path');
const client = require('prom-client');

const PORT = 3000;

// Prometheus Registry
const register = new client.Registry();

// Collect default Node.js metrics
client.collectDefaultMetrics({ register });

// Custom HTTP request counter
const httpRequests = new client.Counter({
    name: 'app_http_requests_total',
    help: 'Total number of HTTP requests received'
});

register.registerMetric(httpRequests);

// MIME types
const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript'
};

// Create HTTP server
const server = http.createServer(async (req, res) => {

    // Count incoming requests
    httpRequests.inc();

    // Prometheus Metrics Endpoint
    if (req.url === '/metrics') {
        res.writeHead(200, {
            'Content-Type': register.contentType
        });

        return res.end(await register.metrics());
    }

    // Health Check Endpoint
    if (req.url === '/health') {
        res.writeHead(200, {
            'Content-Type': 'application/json'
        });

        return res.end(JSON.stringify({
            status: 'Running',
            message: 'Application is healthy'
        }));
    }

    // Serve frontend files
    let requestedFile = req.url === '/'
        ? 'index.html'
        : decodeURIComponent(req.url.split('?')[0].slice(1));

    const filePath = path.join(__dirname, requestedFile);

    if (!filePath.startsWith(__dirname + path.sep)) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    fs.readFile(filePath, (err, content) => {

        if (err) {
            res.writeHead(404);
            return res.end('File not found');
        }

        const contentType =
            mimeTypes[path.extname(filePath)] || 'application/octet-stream';

        res.writeHead(200, {
            'Content-Type': contentType
        });

        res.end(content);
    });
});

// Start server
server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
