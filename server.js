
const http = require('http');
const fs = require('fs');
const path = require('path');
const client = require('prom-client');

const PORT = 3000;

// ===============================
// PROMETHEUS REGISTRY
// ===============================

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

// ===============================
// HTTP SERVER
// ===============================

const server = http.createServer(async (req, res) => {

    // Count incoming requests
    httpRequests.inc();

    // ===============================
    // PROMETHEUS METRICS ENDPOINT
    // ===============================

    if (req.url === '/metrics') {
        res.writeHead(200, {
            'Content-Type': register.contentType
        });

        return res.end(await register.metrics());
    }

    // ===============================
    // ANALYTICS DASHBOARD API
    // ===============================
if (req.url.split('?')[0] === '/api/analytics') {
        try {
            const queries = {
                totalRequests: 'app_http_requests_total',
                memoryUsage: 'process_resident_memory_bytes',
                cpuUsage: 'rate(process_cpu_seconds_total[1m]) * 100',
                uptime: 'time() - process_start_time_seconds'
            };

            const results = await Promise.all(
                Object.entries(queries).map(async ([key, query]) => {

                    const url =
                        `http://prometheus:9090/api/v1/query?query=${encodeURIComponent(query)}`;

                    const response = await fetch(url);

                    if (!response.ok) {
                        throw new Error('Prometheus query failed');
                    }

                    const data = await response.json();

                    if (data.status !== 'success') {
                        throw new Error('Prometheus returned an error');
                    }

                    const value =
                        data.data.result[0]?.value[1] ?? 0;

                    return [key, Number(value)];
                })
            );

            res.writeHead(200, {
                'Content-Type': 'application/json'
            });

            return res.end(
                JSON.stringify(Object.fromEntries(results))
            );

        } catch (error) {

            console.error('Analytics error:', error);

            res.writeHead(503, {
                'Content-Type': 'application/json'
            });

            return res.end(JSON.stringify({
                error: 'Unable to fetch Prometheus analytics'
            }));
        }
    }

    // ===============================
    // HEALTH CHECK ENDPOINT
    // ===============================

    if (req.url === '/health') {
        res.writeHead(200, {
            'Content-Type': 'application/json'
        });

        return res.end(JSON.stringify({
            status: 'Running',
            message: 'Application is healthy'
        }));
    }

    // ===============================
    // SERVE FRONTEND FILES
    // ===============================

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
            mimeTypes[path.extname(filePath)] ||
            'application/octet-stream';

        res.writeHead(200, {
            'Content-Type': contentType
        });

        res.end(content);
    });
});

// ===============================
// START SERVER
// ===============================

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
