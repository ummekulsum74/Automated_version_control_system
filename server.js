
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript'
};

const server = http.createServer((req, res) => {

    // Health check endpoint
    if (req.url === '/health') {
        res.writeHead(200, {
            'Content-Type': 'application/json'
        });

        return res.end(JSON.stringify({
            status: 'Running',
            message: 'Application is healthy'
        }));
    }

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

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
