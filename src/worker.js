// Cloudflare Worker: reads the ConsentBit homepage and returns it as Markdown.
// Same converter as the local server (server.js).
import { htmlToMarkdown } from './convert.js';

const PAGE_URL = 'https://www.consentbit.com/';
const PAGES = {
  '/index.md': 'https://www.consentbit.com/',
  '/contact.md': 'https://www.consentbit.com/contact',
};

export default {
async fetch(request) {
const { pathname } = new URL(request.url);
const pageUrl = PAGES[pathname];
if (!pageUrl) {
return new Response('Not found', { status: 404 });
}

try {
  // 1. Read the page
  const html = await (await fetch(pageUrl)).text();
  // 2. Convert it to Markdown
  const markdown = htmlToMarkdown(html, pageUrl);
  // 3. Send it back
  return new Response(markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      Link: `<${pageUrl}>; rel="canonical"`,
    },
  });
} catch (err) {
  return new Response('Error: ' + err.message, { status: 500 });
}

},
};
