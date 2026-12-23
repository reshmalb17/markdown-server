// Cloudflare Worker: reads the ConsentBit homepage and returns it as Markdown.
// Same converter as the local server (server.js).
import { htmlToMarkdown } from './convert.js';

const PAGE_URL = 'https://www.consentbit.com/';

export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname !== '/index.md') {
      return new Response('Open /index.md', { status: 404 });
    }

    try {
      // 1. Read the page
      const html = await (await fetch(PAGE_URL)).text();
      // 2. Convert it to Markdown
      const markdown = htmlToMarkdown(html, PAGE_URL);
      // 3. Send it back
      return new Response(markdown, {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          Link: `<${PAGE_URL}>; rel="canonical"`,
        },
      });
    } catch (err) {
      return new Response('Error: ' + err.message, { status: 500 });
    }
  },
};
