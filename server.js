
const http = require('http');
const fs = require('fs');
const path = require('path');
const promClient = require('prom-client');

const PORT = 3000;

// ===============================
// PROMETHEUS CONFIGURATION
// ===============================
const register = new promClient.Registry();

promClient.collectDefaultMetrics({ register });

const httpRequests = new promClient.Counter({
    name: 'app_http_requests_total',
    help: 'Total number of HTTP requests received by the application',
    registers: [register]
});

// ===============================
// MIME TYPES
// ===============================
const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

// ===============================
// HELPER: SEND JSON
// ===============================
function sendJSON(res, statusCode, data) {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json'
    });
    res.end(JSON.stringify(data));
}

// ===============================
// HELPER: PROMETHEUS QUERY
// ===============================
async function queryPrometheus(query) {
    const url =
        `http://prometheus:9090/api/v1/query?query=${encodeURIComponent(query)}`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Prometheus returned status ${response.status}`);
    }

    const data = await response.json();

    if (data.status !== 'success') {
        throw new Error('Prometheus query failed');
    }

    return Number(data.data.result[0]?.value[1] ?? 0);
}

// ===============================
// APPLICATION SERVER
// ===============================
const server = http.createServer(async (req, res) => {
    httpRequests.inc();

    const requestPath = (req.url || '/').split('?')[0];

    // -------------------------------
    // HEALTH CHECK
    // -------------------------------
    if (requestPath === '/health') {
        return sendJSON(res, 200, {
            status: 'Running',
            message: 'Application is healthy'
        });
    }

    // -------------------------------
    // PROMETHEUS METRICS
    // -------------------------------
    if (requestPath === '/metrics') {
        res.writeHead(200, {
            'Content-Type': register.contentType
        });

        return res.end(await register.metrics());
    }

    // -------------------------------
    // PROMETHEUS ANALYTICS
    // -------------------------------
    if (requestPath === '/api/analytics') {
        try {
            const queries = {
                totalRequests: 'app_http_requests_total',
                memoryUsage: 'process_resident_memory_bytes',
                cpuUsage: 'rate(process_cpu_seconds_total[1m]) * 100',
                uptime: 'time() - process_start_time_seconds'
            };

            const results = await Promise.all(
                Object.entries(queries).map(async ([key, query]) => {
                    return [key, await queryPrometheus(query)];
                })
            );

            return sendJSON(res, 200, Object.fromEntries(results));

        } catch (error) {
            console.error('Analytics error:', error);

            return sendJSON(res, 503, {
                error: 'Unable to fetch Prometheus analytics'
            });
        }
    }

    // -------------------------------
    // JENKINS BUILD ANALYTICS
    // -------------------------------
    if (requestPath === '/api/jenkins') {
        try {
            const username = process.env.JENKINS_USERNAME;
            const apiToken = process.env.JENKINS_API_TOKEN;

            if (!username || !apiToken) {
                throw new Error('Jenkins credentials are not configured');
            }

            const jenkinsURL =
                'http://jenkins:8080/job/Automated_Version_Control/api/json';

            const tree = 'builds[number,result,duration,timestamp]{0,100}';

            const auth = Buffer
                .from(`${username}:${apiToken}`)
                .toString('base64');

            const response = await fetch(
                `${jenkinsURL}?tree=${encodeURIComponent(tree)}`,
                {
                    headers: {
                        Authorization: `Basic ${auth}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(
                    `Jenkins API returned status ${response.status}`
                );
            }

            const data = await response.json();
            const builds = data.builds || [];

            const successfulBuilds = builds.filter(
                build => build.result === 'SUCCESS'
            ).length;

            const failedBuilds = builds.filter(
                build => build.result === 'FAILURE'
            ).length;

            const completedBuilds = builds.filter(
                build => build.duration > 0
            );

            const averageDuration = completedBuilds.length
                ? completedBuilds.reduce(
                    (total, build) => total + build.duration,
                    0
                ) / completedBuilds.length
                : 0;

            return sendJSON(res, 200, {
                totalBuilds: builds.length,
                successfulBuilds,
                failedBuilds,
                averageDuration,
                latestBuild: builds[0] || null,
                builds
            });

        } catch (error) {
            console.error('Jenkins analytics error:', error);

            return sendJSON(res, 503, {
                error: 'Unable to fetch Jenkins build analytics'
            });
        }
    }

    // -------------------------------
    // SERVE FRONTEND FILES
    // -------------------------------
    const requestedFile = requestPath === '/'
        ? 'index.html'
        : decodeURIComponent(requestPath).replace(/^\/+/, '');

    const publicDirectory = path.resolve(__dirname);
    const filePath = path.resolve(publicDirectory, requestedFile);

    if (
        filePath !== publicDirectory &&
        !filePath.startsWith(publicDirectory + path.sep)
    ) {
        return sendJSON(res, 403, {
            error: 'Access denied'
        });
    }

    fs.readFile(filePath, (error, content) => {
        if (error) {
            return sendJSON(res, 404, {
                error: 'File not found'
            });
        }

        const contentType =
            mimeTypes[path.extname(filePath).toLowerCase()] ||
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
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Application running on port ${PORT}`);
});
