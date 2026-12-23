// Basic server: reads the ConsentBit homepage and creates index.md from it.
//
//   npm install
//   npm start   →  open http://localhost:3000/index.md
//
import http from 'node:http';
import fs from 'node:fs/promises';
import { htmlToMarkdown } from './src/convert.js';

const PORT = 3000;
const PAGE_URL = 'https://www.consentbit.com/';

http
  .createServer(async (req, res) => {
    if (req.url !== '/index.md') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Open /index.md');
    }

    try {
      // 1. Read the page
      const html = await (await fetch(PAGE_URL)).text();
      // 2. Convert it to Markdown
      const markdown = htmlToMarkdown(html, PAGE_URL);
      // 3. Save it as a file
      await fs.writeFile('index.md', markdown, 'utf8');
      // 4. Send it back
      res.writeHead(200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        Link: `<${PAGE_URL}>; rel="canonical"`,
      });
      res.end(markdown);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Error: ' + err.message);
    }
  })
  .listen(PORT, () => console.log(`Open http://localhost:${PORT}/index.md`));
