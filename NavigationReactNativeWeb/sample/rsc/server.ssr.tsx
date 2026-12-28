import { use } from 'react';
import { renderToReadableStream } from 'react-dom/server.edge';
import { createFromReadableStream, encodeReply } from 'react-server-dom-webpack/client';
import { StyleSheet } from 'react-native';

const origin = (globalThis as any).__NAVIGATION_ORIGIN__ || 'http://localhost:8081';
const ref = (id: string) => ({id: `${id}?platform=web&env=node`, chunks: [id, ''], async: true});
const moduleMap = new Proxy({}, {get: (_, id: string) => new Proxy({}, {get: (_, name: string) => ({...ref(id), name})})});

export async function renderHTML(url: string) {
  const res = await fetch(`${origin}/_flight/web/ACTION_./server.tsx/renderApp.txt`, {
    method: 'POST', body: await encodeReply([url]) as any, headers: {accept: 'text/x-component', 'expo-platform': 'web'}
  });
  const [rscStream1, rscStream2] = res.body!.tee();
  const payload: Promise<any> = createFromReadableStream(rscStream1, {serverConsumerManifest: {moduleMap, serverModuleMap: null, moduleLoading: null}});
  const {status, location} = (await payload)._value;
  if (status) return {status, location};
  const template = await (await fetch(`${origin}/`, {headers: {accept: 'text/html'}})).text();
  const srcs = [...template.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)].map(([, src]) => src.replace(/&amp;/g, '&'));
  const scripts = `<script>for (const src of ${JSON.stringify(srcs).replace(/</g, '\\u003c')}) { const s = document.createElement('script'); s.src = src; s.async = false; document.head.appendChild(s); }</script>`;
  function SsrRoot() {
    return use(payload)._value.app;
  }
  const stream = await renderToReadableStream(<SsrRoot />, {
    onError: (e: any) => console.log('SSR onError', e?.stack?.split('\n').slice(0, 6).join('\n') || e)
  });
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const rscDecoder = new TextDecoder();
  let rsc = '';
  const rscDone = (async () => {
    for await (const chunk of rscStream2 as any) rsc += rscDecoder.decode(chunk, {stream: true});
    rsc += rscDecoder.decode();
  })();
  const rscScript = (end: boolean) => {
    const text = rsc;
    rsc = '';
    return encoder.encode((text ? `<script>rscPush(${JSON.stringify(text).replace(/</g, '\\u003c')})</script>` : '') + (end ? '<script>rscClose()</script>' : ''));
  };
  const rscInit = 'globalThis.rscStream = new ReadableStream({start(c) { const e = new TextEncoder(); globalThis.rscPush = s => c.enqueue(e.encode(s)); globalThis.rscClose = () => c.close(); }});';
  let head = '';
  let timeout: any;
  const rules = new Set<string>();
  const rulesStyle = () => {
    const {id, textContent} = (StyleSheet as any).getSheet();
    const added = textContent.split('\n').filter((rule: string) => !rules.has(rule));
    added.forEach((rule: string) => rules.add(rule));
    return {id, css: added.join('\n')};
  };
  return {stream: stream.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      if (head !== null) {
        head += decoder.decode(chunk, {stream: true});
        if (!head.includes('</head>')) return;
        const {id, css} = rulesStyle();
        chunk = encoder.encode(head.replace('</head>', `<style id="${id}">${css}</style><script>${rscInit}</script>${scripts}</head>`));
        head = null as any;
      } else if (!timeout) {
        const {css} = rulesStyle();
        if (css) controller.enqueue(encoder.encode(`<style>${css}</style>`));
      }
      controller.enqueue(chunk);
      timeout ??= setTimeout(() => {
        timeout = null;
        controller.enqueue(rscScript(false));
      });
    },
    async flush(controller) {
      await rscDone;
      clearTimeout(timeout);
      controller.enqueue(rscScript(true));
    }
  }))};
}
