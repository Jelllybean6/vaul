const http = require('node:http');
const fs = require('node:fs');
const files = new Map([
  ['index.html', 'text/html'],
  ['lab.js', 'text/javascript'],
  ['lab.css', 'text/css'],
  ['notices.txt', 'text/plain'],
]);
http
  .createServer((req, res) => {
    const file = req.url.split('?')[0].slice(1) || 'index.html';
    if (!files.has(file)) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader('Content-Type', files.get(file) + '; charset=utf-8');
    res.end(fs.readFileSync('dist/' + file));
  })
  .listen(4188, '127.0.0.1', () => console.log('Vaul Lab: http://127.0.0.1:4188'));
