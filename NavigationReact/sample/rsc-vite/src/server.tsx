import { renderToReadableStream, createTemporaryReferenceSet, decodeReply, loadServerAction } from '@vitejs/plugin-rsc/rsc';
import { createServerNavigator } from 'navigation-react';
import createStateNavigator from './stateNavigator.ts';

export default async function handler(request: Request): Promise<Response> {
  return request.method === 'GET' ? get(request) : post(request);
}

const get = async (request: Request) => {
  const {pathname, search} = new URL(request.url);
  let serverNavigator;
  try {
    serverNavigator = createServerNavigator({stateNavigator: createStateNavigator(), body: {url: `${pathname}${search}`}});
  } catch(e) {
    return new Response('Not Found', {status: 404});
  }
  const App = (await import('./App.tsx')).default;
  const rscStream = renderToReadableStream(await serverNavigator.render(<App url={serverNavigator.stateContext.url} />));
  const ssrEntryModule = await import.meta.viteRsc.loadModule<typeof import('./server.ssr.tsx')>('ssr', 'index');
  const htmlStream = await ssrEntryModule.renderHTML(rscStream);
  return new Response(htmlStream, {headers: {'Content-type': 'text/html'}});
}

const post = async (request: Request) => {
  const serverNavigator = createServerNavigator({stateNavigator: createStateNavigator(), body: await decodeBody(request), loadServerAction});
  return new Response(renderToReadableStream(await serverNavigator.render()), {headers: {'Content-type': 'text/x-component'}});
}

const decodeBody = async (req: Request) => {
  if (req.headers.get('content-type') !== 'application/json') {
    const temporaryReferences = createTemporaryReferenceSet();
    const body = !req.headers.get('content-type')?.startsWith('multipart/form-data') ? await req.text() : await req.formData();
    return decodeReply(body, {temporaryReferences});
  }
  return req.json();
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
