
const http = require('http');

const server = http.createServer((req, res) => {
    res.writeHead(200, {
        'Content-Type': 'text/html'
    });

    res.end(`
        <html>
        <head>
            <title>DevOps Project</title>
        </head>
        <body style="text-align:center; font-family:Arial;">
            <h1>Automated Version Control System-Updated....</h1>
            <h2>Welcome to My DevOps Project!</h2>
            <p>Git and GitHub manage the source code.</p>
            <p>Jenkins automates the pipeline.</p>
            <p>Docker runs the application.</p>
            <h3>Application Running Successfully!</h3>
        </body>
        </html>
    `);
});

server.listen(3000, () => {
    console.log('Server running at http://localhost:3000');
});
