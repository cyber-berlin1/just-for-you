import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const distAssetsDir = path.join(rootDir, 'dist', 'assets');
const cssFile = fs
  .readdirSync(distAssetsDir)
  .find((f) => f.endsWith('.css'));

if (!cssFile) {
  throw new Error('Compiled CSS file not found in dist/assets. Run npm run build first.');
}

const cssContent = fs
  .readFileSync(path.join(distAssetsDir, cssFile), 'utf8')
  .replace(/<\/style/gi, '<\\/style');

const result = await build({
  entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  globalName: 'OurMuseumApp',
  jsx: 'automatic',
  target: ['es2020', 'chrome90', 'edge90', 'firefox90', 'safari15'],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [
    {
      name: 'ignore-css',
      setup(pluginBuild) {
        pluginBuild.onLoad({ filter: /\.css$/ }, () => ({
          contents: '',
          loader: 'js',
        }));
      },
    },
  ],
});

const jsContent = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Our Museum — A Gallery, Just for You</title>
    <meta name="description" content="An interactive 3D romantic museum walkthrough and proposal gallery." />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
    />
    <style>${cssContent}</style>
  </head>
  <body class="bg-[#141214] text-[#2b2023] overflow-hidden select-none">
    <div id="root"></div>
    <script>${jsContent}</script>
  </body>
</html>
`;

const outPath = path.join(rootDir, 'public', 'Our-Museum-Offline.html');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built offline standalone HTML (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB) -> ${outPath}`);
