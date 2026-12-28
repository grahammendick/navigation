const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SAMPLE = __dirname;
const METRO = process.env.METRO || 'http://localhost:8081';
const OUT = path.join(SAMPLE, 'dist/server/ssr');
const Q = 'platform=web&dev=false&minify=true&lazy=false&transform.environment=node&resolver.environment=node&transform.engine=hermes';
const hashAssets = src => src.replace(/\/assets\/\?unstable_path=([^"']+)/g, (url, assetPath) => {
  const asset = path.join(SAMPLE, decodeURIComponent(assetPath));
  if (!fs.existsSync(asset)) return url;
  const {dir, name, ext} = path.parse(path.relative(SAMPLE, asset));
  const hash = crypto.createHash('md5').update(fs.readFileSync(asset)).digest('hex');
  const hashed = path.posix.join('/assets', dir, `${name}.${hash}${ext}`);
  return fs.existsSync(path.join(SAMPLE, 'dist/client', hashed)) ? hashed : url;
});
const file = id => path.join(OUT, 'chunks', id.replace(/[\/\\]/g, '__') + '.js');
(async () => {
  fs.mkdirSync(path.join(OUT, 'chunks'), {recursive: true});
  const res = await fetch(`${METRO}/server.ssr.bundle?${Q}&modulesOnly=false&runModule=true`);
  if (res.status !== 200) throw new Error('ssr ' + res.status);
  fs.writeFileSync(path.join(OUT, 'ssr.js'), hashAssets(await res.text()).replace(/\n\/\/# sourceMappingURL=.*$/, ''));
  const manifest = require(path.join(SAMPLE, 'dist/server/_expo/rsc/web/ssr-manifest.js'));
  const ids = Object.values(manifest).map(([id]) => id).filter(id => !/expo-router|expo-modules-core/.test(id));
  let ok = 0;
  for (const id of ids) {
    const r = await fetch(`${METRO}/${id}.bundle?${Q}&modulesOnly=true&runModule=false&resolver.clientboundary=true&xRSC=1`);
    if (r.status !== 200) { console.log('skip', id, r.status); continue; }
    fs.writeFileSync(file(id), hashAssets(await r.text()).replace(/\n\/\/# sourceMappingURL=.*$/, '')); ok++;
  }
  console.log('ssr.js +', ok, 'chunks of', ids.length);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
