// Regenerates public/sitemap.xml from the card database.
// Usage: node scripts/generate-sitemap.mjs [https://your-domain]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = (process.argv[2] || 'https://simplgainx-git.web.app').replace(/\/+$/, '');
const db = JSON.parse(fs.readFileSync(path.join(root, 'server/data/cardsDatabase.json'), 'utf-8'));
const today = new Date().toISOString().slice(0, 10);
const staticPaths = ['/', '/ask-before-you-pay', '/why-simplgainx', '/learn', '/cards', '/how-we-rank', '/how-it-works', '/about', '/contact', '/privacy', '/terms', '/grievance', '/advisor'];
const cardPaths = db.cards.map((c) => `/cards/${c.id.replace(/_/g, '-')}`);
const urls = [...staticPaths, ...cardPaths]
  .map((p) => `  <url><loc>${origin}${p}</loc><lastmod>${today}</lastmod></url>`)
  .join('\n');
fs.writeFileSync(
  path.join(root, 'public/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
);
fs.writeFileSync(
  path.join(root, 'public/robots.txt'),
  `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /wallet\n\nSitemap: ${origin}/sitemap.xml\n`
);
console.log(`Wrote ${staticPaths.length + cardPaths.length} URLs for ${origin}`);
