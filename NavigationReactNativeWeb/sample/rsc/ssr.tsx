import { use } from 'react';
import { renderToReadableStream } from 'react-dom/server.edge';
import { createFromReadableStream, encodeReply } from 'react-server-dom-webpack/client';
import { BundlerContext } from 'navigation-react';
import { setServerCallback, createServerReference } from './serverCallback';
import { StyleSheet } from 'react-native';
import App from './App';
import createStateNavigator from './stateNavigator';

const origin = (globalThis as any).__NAVIGATION_ORIGIN__ || 'http://localhost:8081';
const ref = (id: string) => ({id: `${id}?platform=web&env=node`, chunks: [id, ''], async: true});
const moduleMap = new Proxy({}, {get: (_, id: string) => new Proxy({}, {get: (_, name: string) => ({...ref(id), name})})});

const createBundler = (payloads: Record<string, string>) => ({
  fetchRSC: (url: string, {body}: {body: any}) => (async () => {
    const reply = await encodeReply([{...body, fromBundler: true}]);
    const res = await fetch(`${origin}/_flight/web/ACTION_./server.tsx/renderSceneViews.txt`, {
      method: 'POST', body: reply as any, headers: {accept: 'text/x-component', 'expo-platform': 'web'}
    });
    const text = await res.text();
    payloads[`${body.url}|${Object.keys(body.sceneViews).sort()}`] = text;
    const data: any = await createFromReadableStream(new Response(text).body, {serverConsumerManifest: {moduleMap, serverModuleMap: null, moduleLoading: null}});
    return data._value;
  })(),
  setServerCallback,
  createServerReference,
  onHmrReload: () => () => {},
});

export async function render(url: string) {
  const stateNavigator = createStateNavigator();
  try {
    stateNavigator.navigateLink(stateNavigator.historyManager.buildCurrentUrl?.(url) ?? url);
  } catch (e) {
  }
  if (!stateNavigator.stateContext.url) return {status: 404};
  const {state, data} = stateNavigator.stateContext;
  if (state.key === 'person' && data.id === 1) stateNavigator.refresh({...data, id: 2});
  if (stateNavigator.stateContext.oldUrl) return {status: 302, location: stateNavigator.historyManager.getHref(stateNavigator.stateContext.url)};
  const payloads: Record<string, string> = {};
  const bundler = createBundler(payloads);
  const res = await fetch(`${origin}/_flight/web/ACTION_./server.tsx/renderApp.txt`, {
    method: 'POST', body: await encodeReply([url]) as any, headers: {accept: 'text/x-component', 'expo-platform': 'web'}
  });
  const [rscStream1, rscStream2] = res.body!.tee();
  let payload: Promise<any>;
  function SsrRoot() {
    payload ??= createFromReadableStream(rscStream1, {serverConsumerManifest: {moduleMap, serverModuleMap: null, moduleLoading: null}});
    return use(payload)._value.app;
  }
  const rscText = new Response(rscStream2).text();
  const stream = await renderToReadableStream(
    <BundlerContext.Provider value={bundler}>
      <SsrRoot />
    </BundlerContext.Provider>,
    {onError: (e: any) => console.log('SSR onError', e?.stack?.split('\n').slice(0, 6).join('\n') || e)}
  );
  await stream.allReady;
  const html = await new Response(stream).text();
  const sheet = (StyleSheet as any).getSheet();
  return {html, css: sheet.textContent, cssId: sheet.id, payloads, url: stateNavigator.stateContext.url, rsc: await rscText};
}
