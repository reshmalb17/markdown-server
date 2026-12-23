# consentbit-markdown

Serves a plain-text **Markdown copy** of the ConsentBit homepage, so AI tools (ChatGPT, Perplexity, etc.) can read the content easily.

- Normal page: `https://www.consentbit.com/`
- Markdown copy: `https://www.consentbit.com/index.md`

It reads the live homepage, keeps only the main content (headings, text, lists, tables, links), and returns it as Markdown. Menus, the footer, scripts, images and promo popups are removed. Because it reads the live page on every request, the copy updates automatically when the page is edited in Webflow.

The response includes:

| Header | Value |
|---|---|
| Status | `200` |
| `Content-Type` | `text/markdown; charset=utf-8` |
| `Link` | `<https://www.consentbit.com/>; rel="canonical"` (tells Google the normal page is the main one) |

**Storage:** none. No D1, KV or R2. The Markdown is generated fresh on each request.

---

## Project files

| File | Purpose |
|---|---|
| `src/convert.js` | Converts page HTML to Markdown and removes the menu, footer, scripts and popups. Shared by both versions below. |
| `server.js` | Local Node server. Also saves the result as `index.md` in this folder. |
| `src/worker.js` | Cloudflare Worker version (what runs in production). |
| `wrangler.toml` | Cloudflare Worker settings (name, routes). |
| `package.json` | npm scripts and dependencies. |

---

## Requirements

- **Node.js 18 or newer.** Check with `node -v`.
- **npm** (comes with Node.js).
- For Cloudflare: access to the Cloudflare account that holds `consentbit.com`, with permission for **Workers** and **DNS**.

---

## 1. Install (npm)

```bash
cd "MarkDown -Server"
npm install
```

This installs:

- `linkedom`: reads the page HTML
- `turndown` + `turndown-plugin-gfm`: convert HTML to Markdown (including tables)
- `wrangler`: Cloudflare's command-line tool (for the Worker only)

---

## 2. Run locally

### Option A: Node server (simplest)

```bash
npm start
```

Open <http://localhost:3000/index.md>.

Each visit reads the live homepage, returns the Markdown, and saves it as `index.md` in this folder.

### Option B: Cloudflare Worker, locally

```bash
npm run dev
```

Open the URL Wrangler prints (usually <http://localhost:8787/index.md>). This runs the real Worker code in Cloudflare's local runtime. Nothing is deployed.

---

## 3. Deploy to Cloudflare

### Step 1: Log in (one time)

```bash
npx wrangler login
```

A browser window opens. Sign in to the Cloudflare account that holds `consentbit.com` and click **Allow**.

Check you're logged in to the right account:

```bash
npx wrangler whoami
```

### Step 2: Check the build (optional, deploys nothing)

```bash
npm run check
```

You should see `Total Upload: ...` and `--dry-run: exiting now.`

### Step 3: Test deploy to workers.dev (live site not affected)

```bash
npm run deploy
```

Wrangler prints a URL like:

```
https://consentbit-markdown.<your-subdomain>.workers.dev
```

Open `<that URL>/index.md` and check the Markdown looks right.

> First time using Workers on this account? Cloudflare may ask you to choose a `workers.dev` subdomain. Pick any name.

### Step 4: Go live on www.consentbit.com/index.md

Right now `www.consentbit.com` points straight to Webflow (DNS only, grey cloud), so Cloudflare can't run a Worker on it yet.

1. **Cloudflare dashboard → consentbit.com → DNS → Records.**
   Find the `www` record (CNAME → `cdn.webflow.com`) and switch the cloud to **orange (Proxied)**. Save.
2. **SSL/TLS → Overview:** make sure the mode is **Full (strict)**.
3. In `wrangler.toml`, uncomment the routes block:

   ```toml
   routes = [
     { pattern = "www.consentbit.com/index.md", zone_name = "consentbit.com" },
   ]
   ```

4. Deploy again:

   ```bash
   npm run deploy
   ```

5. Test:

   ```bash
   curl -i https://www.consentbit.com/index.md
   ```

   Check for `HTTP 200`, `content-type: text/markdown; charset=utf-8` and the `link: <...>; rel="canonical"` header.
6. Open the normal homepage and a few other pages. Check that the forms, login/signup links and checkout still work.

The Worker only runs on the exact path `/index.md`. Every other page still goes straight to Webflow.

**Do the proxy switch at a quiet time.** It routes all `www.consentbit.com` traffic through the Cloudflare zone.

### Step 5: Tell AI tools where the copy is (Webflow)

In Webflow: **Pages → Home → ⚙ Page settings → Custom code → Inside `<head>` tag**, add:

```html
<link rel="alternate" type="text/markdown" href="https://www.consentbit.com/index.md">
```

Save, then **Publish**.

Optional: list the page in `llms.txt` (Webflow **Site settings → SEO**).

---

## Undo / rollback

| To undo | Do this |
|---|---|
| Stop the Worker on www only | Comment out `routes` in `wrangler.toml`, then run `npm run deploy` |
| Send www straight to Webflow again | Cloudflare DNS → `www` record → switch back to **grey (DNS only)**. Takes effect almost immediately. |
| Remove the Worker completely | `npx wrangler delete` |

---

## Changing what gets removed

If unwanted text shows up in the Markdown (a new popup, banner, etc.), add its CSS selector to the `REMOVE_SELECTORS` list at the top of `src/convert.js`, for example:

```js
'[class*="new-promo"]',
```

Test with `npm start`, then run `npm run deploy` again.

## Adding more pages later

In `src/worker.js`, map more `.md` paths to their pages, then add one route per path in `wrangler.toml`, for example:

```toml
{ pattern = "www.consentbit.com/pricing.md", zone_name = "consentbit.com" },
```

---

## npm scripts

| Command | What it does |
|---|---|
| `npm start` | Run the local Node server on port 3000 |
| `npm run dev` | Run the Worker locally with Wrangler |
| `npm run check` | Build the Worker without deploying (dry run) |
| `npm run deploy` | Deploy the Worker to Cloudflare |

## Costs

The Cloudflare Workers free plan includes 100,000 requests per day. One Markdown page uses only a tiny fraction of that.
