// Build-time only: used by scripts/prerender.js to render each route to static HTML.
/* eslint-disable react-refresh/only-export-components -- never hot-reloaded */
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App.jsx";

export { getPageSeo, PAGES } from "./seo/pageSeo";
export { buildGraph } from "./seo/schema";
export { absoluteUrl } from "./seo/siteConfig";

export function render(url) {
  return renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>,
  );
}
