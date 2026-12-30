import { use } from 'react';
import { renderToReadableStream } from 'react-dom/server.edge';
import { createFromReadableStream, encodeReply } from 'react-server-dom-webpack/client';
import { StyleSheet } from 'react-native';
import { SSRContext } from 'navigation-react';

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
  const ssrErrors = new Map<string, any>();
  const render = async (): Promise<ReadableStream<Uint8Array>> => {
    const failed = new Map<any, string | undefined>();
    try {
      return await renderToReadableStream(
        <SSRContext.Provider value={ssrErrors}>
          <SsrRoot />
        </SSRContext.Provider>, {
        onError: (error: any, {componentStack}) => {
          console.log('SSR onError', error?.stack?.split('\n').slice(0, 6).join('\n') || error);
          failed.set(error, componentStack?.match(/SceneView:(\S+)/)?.[1]);
        },
      });
    } catch (error) {
      const id = failed.get(error);
      if (!id || ssrErrors.has(id)) throw error;
      ssrErrors.set(id, error);
      return render();
    }
  };
  const stream = await render();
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
  const addedRules = () => {
    const {id, textContent} = (StyleSheet as any).getSheet();
    const added: [number, string][] = [];
    let group = 0;
    for (const rule of textContent.split('\n')) {
      const marker = rule.match(/^\[stylesheet-group="(.+)"\]\{\}$/);
      if (marker) group = Number(marker[1]);
      if (!marker && !rules.has(rule)) added.push([group, rule]);
      rules.add(rule);
    }
    return {id, textContent, added};
  };
  return {status: ssrErrors.size ? 500 : 200, stream: stream.pipeThrough(new TransformStream({
    transform(chunk, controller) {
      if (head !== null) {
        head += decoder.decode(chunk, {stream: true});
        if (!head.includes('</head>')) return;
        const {id, textContent} = addedRules();
        const rulesInit = `globalThis.rnwInsert = rules => {
          if (globalThis.rnwSheet) return rules.forEach(([group, rule]) => rnwSheet.insert(rule, group));
          const sheet = document.getElementById('${id}').sheet;
          for (const [group, rule] of rules) {
            let at = sheet.cssRules.length, found = false;
            for (let i = 0; i < sheet.cssRules.length; i++) {
              const g = Number(sheet.cssRules[i].selectorText?.match(/^\\[stylesheet-group="(.+)"\\]$/)?.[1]);
              if (g === group) found = true;
              if (g > group) { at = i; break; }
            }
            try {
              if (!found) sheet.insertRule('[stylesheet-group="' + group + '"]{}', at++);
              sheet.insertRule(rule, at);
            } catch {}
          }
        };`;
        chunk = encoder.encode(head.replace('</head>', `<style id="${id}">${textContent}</style><script>${rscInit}${rulesInit}</script>${scripts}</head>`));
        head = null as any;
      } else if (!timeout) {
        const {added} = addedRules();
        if (added.length) controller.enqueue(encoder.encode(`<script>rnwInsert(${JSON.stringify(added).replace(/</g, '\\u003c')})</script>`));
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
