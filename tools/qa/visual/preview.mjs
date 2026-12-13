// Local preview launcher for an extracted, asset-free production build.
// Reads the owner's scenery from disk. No symlinks, downloads or project writes.
import { createServer } from 'node:http';
import { statSync, createReadStream, existsSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const supplied = resolve(process.argv[2] || process.cwd());
const fits = p => existsSync(join(p, 'aircraft/a320neo/a320neo.glb')) && existsSync(join(p, 'sf/terrain/index.json'));
const pack = [supplied, join(supplied, 'assets')].find(fits);
const port = Number(process.argv[3] || 3041);
if (!pack || !existsSync(join(root, 'index.html'))) {
  console.error('Run the extracted preview with the location of your installed simulator or its assets folder.');
  console.error('node preview.mjs "/path/to/aeorolab-flight-simulator"');
  process.exit(1);
}
const mime = {
  '.js':'text/javascript', '.json':'application/json', '.html':'text/html', '.css':'text/css',
  '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp',
  '.wasm':'application/wasm', '.woff2':'font/woff2', '.mp3':'audio/mpeg', '.ogg':'audio/ogg',
  '.wav':'audio/wav', '.m4a':'audio/mp4', '.glb':'model/gltf-binary', '.ktx2':'image/ktx2',
};
createServer((req,res) => {
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
  if (!['127.0.0.1','localhost'].includes(req.headers.host?.split(':')[0])) return res.writeHead(403).end();
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const local = pathname === '/assets/versions.json' || !pathname.startsWith('/assets/');
    const base = local ? root : pack;
    const rel = local ? pathname.slice(1) || 'index.html' : pathname.slice(8);
    if (rel.split(/[\\/]/).includes('..')) return res.writeHead(403).end();
    const file = resolve(base, rel);
    if (!file.startsWith(base + sep)) return res.writeHead(403).end();
    const stat = statSync(file, { throwIfNoEntry:false });
    if (!stat?.isFile()) return res.writeHead(404).end();
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    const start = range ? Number(range[1]) : 0;
    const end = range?.[2] ? Math.min(Number(range[2]),stat.size-1) : stat.size-1;
    if (start > end) return res.writeHead(416).end();
    if (range) res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+stat.size);
    res.writeHead(range ? 206 : 200, {
      'Content-Type':mime[extname(file)] || 'application/octet-stream',
      'Content-Length':end-start+1, 'Accept-Ranges':'bytes','Cache-Control':'no-cache',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res);
  } catch { res.writeHead(400).end(); }
}).listen(port, '127.0.0.1', () => console.log('Open http://127.0.0.1:'+port+'/review.html'));
