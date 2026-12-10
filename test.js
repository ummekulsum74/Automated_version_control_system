
const http = require('http');

const server = http.createServer((req, res) => {
    res.end('Application is working!');
});

server.listen(4000, () => {
    console.log('Test server started');

    http.get('http://localhost:4000', (response) => {
        let data = '';

        response.on('data', chunk => data += chunk);

        response.on('end', () => {
            if (data === 'Application is working!') {
                console.log('TEST PASSED');
            } else {
                console.log('TEST FAILED');
                process.exitCode = 1;
            }

            server.close();
        });
    });
});
