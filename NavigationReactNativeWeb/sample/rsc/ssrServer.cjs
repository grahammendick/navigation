const http = require('http');
const vm = require('vm');
const { createRequire } = require('module');
const SAMPLE = __dirname;
const PROD = !!process.env.PROD;
const ORIGIN = PROD ? 'http://localhost:8082' : 'http://localhost:8081';
const fs = require('fs');
const path = require('path');
const SSR_DIR = path.join(SAMPLE, 'dist/server/ssr');
const chunkFile = id => path.join(SSR_DIR, 'chunks', id.replace(/[\/\\]/g, '__') + '.js');
globalThis.__NAVIGATION_ORIGIN__ = ORIGIN;
const PORT = +(process.env.PORT || 3000);
const req = createRequire(SAMPLE + '/package.json');
const nodeRequire = id => req(id.replace(/^node:/, ''));
const Q = 'platform=web&dev=true&minify=false&lazy=false&transform.environment=node&resolver.environment=node&transform.engine=hermes';
const evalBundle = src => vm.compileFunction(src, ['require'])(nodeRequire);
const loaded = new Set();
globalThis.__webpack_chunk_load__ = async id => {
  if (loaded.has(id)) return; loaded.add(id);
  if (PROD) return evalBundle(fs.readFileSync(chunkFile(id), 'utf8'));
  const res = await fetch(`${ORIGIN}/${id}.bundle?${Q}&modulesOnly=true&runModule=false&resolver.clientboundary=true&xRSC=1`);
  const src = await res.text();
  if (res.status !== 200) throw new Error('chunk ' + id + ' ' + res.status + ' ' + src.slice(0, 300));
  evalBundle(src);
};
globalThis.__webpack_require__ = id => globalThis.__r(id);
let ssr;
const loadSsr = async () => {
  if (PROD) { evalBundle(fs.readFileSync(path.join(SSR_DIR, 'ssr.js'), 'utf8')); ssr = globalThis.__r('ssr.tsx?platform=web&env=node'); return; }
  const res = await fetch(`${ORIGIN}/ssr.bundle?${Q}&modulesOnly=false&runModule=true`);
  const src = await res.text();
  if (res.status !== 200) throw new Error('ssr bundle ' + res.status + ' ' + src.slice(0, 500));
  evalBundle(src);
  ssr = globalThis.__r('ssr.tsx?platform=web&env=node');
};
const proxy = (request, response) => {
  const r = http.request(ORIGIN + request.url, {method: request.method, headers: request.headers}, res => {
    response.writeHead(res.statusCode, res.headers); res.pipe(response);
  });
  r.on('error', e => { response.writeHead(502); response.end(String(e)); });
  request.pipe(r);
};
http.createServer(async (request, response) => {
  const page = request.method === 'GET' && (request.headers.accept || '').includes('text/html');
  if (!page) return proxy(request, response);
  try {
    if (!ssr) await loadSsr();
    const template = await (await fetch(ORIGIN + '/', {headers: {accept: 'text/html'}})).text();
    const {status, location, html, css, cssId, payloads, url, rsc} = await ssr.render(request.url);
    if (status === 404) { response.writeHead(404); return response.end('Not Found'); }
    if (status === 302) { response.writeHead(302, {location}); return response.end(); }
    const out = template
      .replace('</head>', `<style id="${cssId}">${css}</style><script>globalThis.__EXPO_ROUTER_HYDRATE__ = true; globalThis.__NAVIGATION_RSC__ = ${JSON.stringify(payloads).replace(/</g, '\\u003c')}; globalThis.__NAVIGATION_LINK__ = ${JSON.stringify(url).replace(/</g, '\\u003c')}; globalThis.rscStream = new Response(${JSON.stringify(rsc).replace(/</g, '\\u003c')}).body;</script></head>`)
      .replace('<div id="root"></div>', `<div id="root">${html}</div>`);
    response.writeHead(200, {'content-type': 'text/html'}); response.end(out);
  } catch (e) {
    console.log('SSR ERR', e.stack);
    response.writeHead(500); response.end(String(e.stack));
  }
}).listen(PORT, () => console.log('ssr server on', PORT));
