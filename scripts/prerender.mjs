// Pre-renders selected routes to static HTML after `vite build`, so crawlers
// and other automated systems can read the pages without executing JavaScript.
// Human visitors still download the same bundle and hydrate into the full SPA.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const distDir = join(root, 'dist')

const SITE = 'https://www.frecolimited.co.uk'

// The built client HTML (hashed asset tags already injected) is our template.
const template = readFileSync(join(distDir, 'index.html'), 'utf8')

// Routes to pre-render, each with its own <title> and meta description.
const ROUTES = [
  {
    path: '/',
    title: 'Freco Limited — Engines, Gearboxes, Parts & Alloy Wheels',
    description:
      'Hand-tested car engines, gearboxes, genuine replacement parts and premium alloy wheels, shipped across the UK with a warranty on every order.',
  },
  {
    path: '/shop',
    title: 'Shop — Engines, Gearboxes, Parts & Alloy Wheels | Freco Limited',
    description:
      'Browse car engines, gearboxes, engine parts, car parts and alloy wheels from Freco Limited. Quality-tested stock with UK delivery.',
  },
  {
    path: '/about',
    title: 'About Us | Freco Limited',
    description:
      'Freco Limited is a UK supplier of tested car engines, gearboxes, parts and alloy wheels — with a warranty on every order, nationwide delivery and in-person collection.',
  },
  {
    path: '/contact',
    title: 'Contact Us | Freco Limited',
    description:
      'Get in touch with Freco Limited about engines, parts, gearboxes and alloy wheels — phone, email and in-person collection details.',
  },
  {
    path: '/delivery',
    title: 'Shipping & Delivery | Freco Limited',
    description:
      'How Freco Limited delivers across mainland UK: delivery charges, free delivery over £1,000 and free click & collect.',
  },
  {
    path: '/returns',
    title: 'Refunds & Returns Policy | Freco Limited',
    description:
      'Your right to cancel and return, how refunds are paid and the returns process at Freco Limited.',
  },
  {
    path: '/warranty',
    title: 'Warranty Policy | Freco Limited',
    description:
      'Warranty length and conditions on engines, gearboxes and parts supplied by Freco Limited.',
  },
  {
    path: '/terms',
    title: 'Terms & Conditions | Freco Limited',
    description: 'The terms and conditions of sale for orders placed with Freco Limited.',
  },
  {
    path: '/trade-terms',
    title: 'Trade Terms & Conditions | Freco Limited',
    description:
      'Trade terms and conditions for business and trade customers of Freco Limited.',
  },
  {
    path: '/privacy',
    title: 'Privacy Policy | Freco Limited',
    description: 'How Freco Limited collects, uses and protects your personal data.',
  },
]

// Product detail pages — one per product in the catalogue, so every product is
// crawlable with its own title and description.
const products = JSON.parse(
  readFileSync(join(root, 'src', 'data', 'products.json'), 'utf8'),
)
const truncate = (s, n) => {
  const t = String(s).replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t
}
const PRODUCT_ROUTES = products.map((p) => ({
  path: `/product/${p.id}`,
  title: `${p.name} | Freco Limited`,
  description: truncate(
    p.shortDescription || p.description || `${p.name} from Freco Limited.`,
    160,
  ),
}))

const ALL_ROUTES = [...ROUTES, ...PRODUCT_ROUTES]

const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escapeAttr = (s) => escapeHtml(s).replace(/"/g, '&quot;')

const { render } = await import(
  pathToFileURL(join(root, 'dist-ssr', 'entry-server.js')).href
)

function buildPage(route) {
  const { html } = render(route.path)
  const canonical = SITE + (route.path === '/' ? '/' : route.path)

  let page = template
  // Inject the rendered app markup. Use a function replacement so any `$` in
  // the HTML isn't treated as a replace-pattern token.
  page = page.replace(
    /<div id="root">\s*<\/div>/,
    () => `<div id="root">${html}</div>`,
  )
  page = page.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(route.title)}</title>`)
  page = page.replace(
    /<meta name="description"[^>]*>/,
    () => `<meta name="description" content="${escapeAttr(route.description)}" />`,
  )
  if (!/rel="canonical"/.test(page)) {
    page = page.replace('</head>', `    <link rel="canonical" href="${canonical}" />\n  </head>`)
  }
  return page
}

function outFile(routePath) {
  if (routePath === '/') return join(distDir, 'index.html')
  return join(distDir, routePath.replace(/^\//, ''), 'index.html')
}

for (const route of ALL_ROUTES) {
  const out = outFile(route.path)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, buildPage(route), 'utf8')
}
console.log(
  `prerendered ${ALL_ROUTES.length} pages (${ROUTES.length} content + ${PRODUCT_ROUTES.length} products)`,
)

// SPA fallback shell: an empty-#root copy of the template, served by Netlify
// for routes we don't pre-render (cart, checkout, product pages) so they
// client-render cleanly without a hydration mismatch.
writeFileSync(join(distDir, 'app-shell.html'), template, 'utf8')

// sitemap.xml listing the crawlable pages.
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  ALL_ROUTES.map(
    (r) => `  <url><loc>${SITE}${r.path === '/' ? '/' : r.path}</loc></url>`,
  ).join('\n') +
  `\n</urlset>\n`
writeFileSync(join(distDir, 'sitemap.xml'), sitemap, 'utf8')

// robots.txt — allow everything, point crawlers at the sitemap.
writeFileSync(
  join(distDir, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`,
  'utf8',
)

console.log('wrote app-shell.html, sitemap.xml and robots.txt')
