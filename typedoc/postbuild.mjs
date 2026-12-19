import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const docsDir = path.join(rootDir, 'docs');
const staticDir = path.join(__dirname, 'static');

// 1. Copy static images and favicon assets into docs/
fs.cpSync(path.join(staticDir, 'images'), path.join(docsDir, 'images'), { recursive: true });
fs.cpSync(path.join(staticDir, 'favicons'), path.join(docsDir, 'favicons'), { recursive: true });

// 2. Inject full PNG / Apple Touch / Web App Manifest favicon links into all generated HTML files
function walkHtml(dir)
{
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }))
  {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory())
    {
      files.push(...walkHtml(fullPath));
    }
    else if (entry.isFile() && entry.name.endsWith('.html'))
    {
      files.push(fullPath);
    }
  }
  return files;
}

for (const htmlFile of walkHtml(docsDir))
{
  const html = fs.readFileSync(htmlFile, 'utf8');
  if (html.includes('apple-touch-icon.png')) { continue; }

  const updated = html.replace(
    /<link rel="icon" href="([^"]*?)assets\/favicon\.ico"\/>/,
    (_, basePrefix) =>
      `<link rel="icon" href="${basePrefix}assets/favicon.ico" sizes="any"/>` +
      `<link rel="icon" type="image/png" sizes="32x32" href="${basePrefix}favicons/favicon-32x32.png"/>` +
      `<link rel="icon" type="image/png" sizes="16x16" href="${basePrefix}favicons/favicon-16x16.png"/>` +
      `<link rel="apple-touch-icon" sizes="180x180" href="${basePrefix}favicons/apple-touch-icon.png"/>` +
      `<link rel="manifest" href="${basePrefix}favicons/site.webmanifest"/>`
  );

  if (updated !== html)
  {
    fs.writeFileSync(htmlFile, updated, 'utf8');
  }
}
