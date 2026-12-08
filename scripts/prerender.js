// Writes one static HTML file per route into dist/ so crawlers that don't run
// JS get real content + per-page title/meta/canonical/JSON-LD.
// The client still mounts with createRoot, so the UI is unchanged.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dist = path.resolve("dist");
const ssr = await import(pathToFileURL(path.resolve("dist-ssr/entry-server.js")).href);
const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
// Untouched shell for unknown routes (vercel.json rewrites to it), so 404s
// don't inherit the homepage's prerendered content and canonical.
fs.writeFileSync(path.join(dist, "spa.html"), template);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function setAttr(html, re, value) {
  if (!re.test(html)) throw new Error(`prerender: tag not found ${re}`);
  return html.replace(re, `$1${esc(value)}$2`);
}

for (const route of Object.keys(ssr.PAGES)) {
  const seo = ssr.getPageSeo(route);
  const url = ssr.absoluteUrl(route);
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(seo.title)}</title>`)
    .replace('<div id="root"></div>', `<div id="root">${ssr.render(route)}</div>`)
    .replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json">${JSON.stringify(ssr.buildGraph(seo)).replace(/</g, "\\u003c")}</script>`,
    );
  const meta = (attr, key) => new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`);
  html = setAttr(html, meta("name", "description"), seo.description);
  html = setAttr(html, /(<link\s+rel="canonical"\s+href=")[^"]*(")/, url);
  html = setAttr(html, meta("property", "og:url"), url);
  html = setAttr(html, meta("property", "og:title"), seo.title);
  html = setAttr(html, meta("property", "og:description"), seo.description);
  html = setAttr(html, meta("name", "twitter:title"), seo.title);
  html = setAttr(html, meta("name", "twitter:description"), seo.description);
  html = setAttr(html, meta("name", "robots"), seo.robots);
  html = setAttr(html, meta("name", "googlebot"), seo.robots);

  const out = route === "/" ? path.join(dist, "index.html") : path.join(dist, `${route.slice(1)}.html`);
  fs.writeFileSync(out, html);
  console.log(`prerendered ${route} -> ${path.relative(dist, out)}`);
}

fs.rmSync("dist-ssr", { recursive: true, force: true });
