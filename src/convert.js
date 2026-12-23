import { parseHTML } from 'linkedom';
import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
// Removed before converting: menus, footer, scripts, styling, forms, promo
// popups and anything Webflow hides. Add a selector if junk shows up.
const REMOVE_SELECTORS = [
  'header', 'nav', 'footer', '[role="banner"]',
  'script', 'style', 'noscript', 'template', 'link', 'meta',
  'svg', 'canvas', 'iframe', 'video', 'audio', 'picture', 'img', 'source',
  'form', 'button', 'input', 'select', 'textarea', 'label',
  '[hidden]', '[aria-hidden="true"]',
  '.w-condition-invisible', '.w-dyn-empty', '.hide', '.w-nav', '.w-form',
  '[class*="countdown"]', '[class*="eoy-popup"]', '[class*="holiday-popup"]',
];

const INLINE = 'span, a, strong, b, em, i, small, code';

// Takes the full HTML of a Webflow page and returns clean Markdown.
export function htmlToMarkdown(html, pageUrl) {
  const { document } = parseHTML(html);

  const title =
    meta(document, 'property', 'og:title') ||
    document.querySelector('title')?.textContent?.trim() ||
    '';
  const description =
    meta(document, 'name', 'description') || meta(document, 'property', 'og:description');

  // Whole body, minus menus/footer/scripts. (Not just <main>: on the
  // homepage most sections sit after <main>, not inside it.)
  const root = document.body;
  for (const sel of REMOVE_SELECTORS) {
    root.querySelectorAll(sel).forEach((el) => el.remove());
  }
  // Webflow often puts tags/chips side by side with no space between them
  // ("Live previewRole-based workflows"). Add a separator so words don't merge.
  root.querySelectorAll(INLINE).forEach((el) => {
    const next = el.nextSibling;
    if (!next) return;
    if (next.nodeType === 1 && next.matches(INLINE)) {
      el.after(document.createTextNode(' · '));
    } else if (next.nodeType === 3 && /^[^\s.,;:!?)\]]/.test(next.textContent)) {
      el.after(document.createTextNode(' '));
    }
  });
  // Inline display:none elements.
  root.querySelectorAll('[style]').forEach((el) => {
    if (/display\s*:\s*none/i.test(el.getAttribute('style') || '')) el.remove();
  });
  // Make links absolute; drop links that go nowhere but keep their text.
  root.querySelectorAll('a').forEach((a) => {
    const href = (a.getAttribute('href') || '').trim();
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) {
      a.replaceWith(...a.childNodes);
      return;
    }
    try {
      a.setAttribute('href', new URL(href, pageUrl).href);
    } catch {
      a.replaceWith(...a.childNodes);
      return;
    }
    // Flatten button-style links to one line of text. Webflow buttons often
    // repeat the label for hover animations ("Start a Project Start a Project").
    if (a.querySelector('div, p, h1, h2, h3, h4, h5, h6, span, strong, b')) {
      const parts = [];
      collectText(a, parts);
      const unique = parts.filter((t, i) => parts.indexOf(t) === i);
      let label = unique.join(' ');
      // "Work with Us Work with Us" → "Work with Us"
      const half = label.slice(0, (label.length - 1) / 2);
      if (half && label === `${half} ${half}`) label = half;
      a.textContent = label;
    }
  });

  const turndown = new TurndownService({
    headingStyle: 'atx',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
  });
  turndown.use(gfm);
  // Links with no visible text are noise.
  turndown.addRule('emptyLinks', {
    filter: (node) => node.nodeName === 'A' && !node.textContent.trim(),
    replacement: () => '',
  });

  let body = turndown.turndown(root);
  body = body
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const out = [];
  if (!root.querySelector('h1') && title) out.push(`# ${title}`, '');
  out.push(`Canonical: ${pageUrl}`, '');
  if (description) out.push(`> ${description}`, '');
  out.push(body, '');
  return out.join('\n');
}

function collectText(node, parts) {
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      const t = child.textContent.replace(/\s+/g, ' ').trim();
      if (t && t !== '·') parts.push(t);
    } else if (child.nodeType === 1) {
      collectText(child, parts);
    }
  }
}

function meta(document, attr, value) {
  return document.querySelector(`meta[${attr}="${value}"]`)?.getAttribute('content')?.trim() || '';
}
