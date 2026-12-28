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
  const rscText = new Response(rscStream2).text();
  const {status, location} = (await payload)._value;
  if (status) return {status, location};
  const template = await (await fetch(`${origin}/`, {headers: {accept: 'text/html'}})).text();
  const scripts = template.match(/<script src="[^"]+"[^>]*><\/script>/g)!.join('');
  function SsrRoot() {
    return use(payload)._value.app;
  }
  const stream = await renderToReadableStream(<SsrRoot />, {
    onError: (e: any) => console.log('SSR onError', e?.stack?.split('\n').slice(0, 6).join('\n') || e)
  });
  const sheet = (StyleSheet as any).getSheet();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let head = '';
  return {stream: stream.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      if (head === null) return controller.enqueue(chunk);
      head += decoder.decode(chunk, {stream: true});
      if (!head.includes('</head>')) return;
      controller.enqueue(encoder.encode(head.replace('</head>', `<style id="${sheet.id}">${sheet.textContent}</style>${scripts}</head>`)));
      head = null as any;
    },
    async flush(controller) {
      const rsc = JSON.stringify(await rscText).replace(/</g, '\\u003c');
      controller.enqueue(encoder.encode(`<script>globalThis.rscStream = new Response(${rsc}).body;</script>`));
    }
  }))};
}
