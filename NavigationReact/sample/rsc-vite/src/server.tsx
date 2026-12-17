import { renderToReadableStream, createTemporaryReferenceSet, decodeReply, decodeAction, loadServerAction } from '@vitejs/plugin-rsc/rsc';
import { createServerNavigator } from 'navigation-react';
import createStateNavigator from './stateNavigator.ts';

export default async function handler(request: Request): Promise<Response> {
  return request.method === 'GET' ? get(request) : post(request);
}

const get = async (request: Request) => {
  const {pathname, search} = new URL(request.url);
  const serverNavigator = createServerNavigator(createStateNavigator(), `${pathname}${search}`);
  if (!serverNavigator.stateContext.url) return new Response('Not Found', {status: 404});
  if (serverNavigator.stateContext.oldUrl) return Response.redirect(new URL(serverNavigator.stateContext.url, request.url), 302);
  const App = (await import('./App.tsx')).default;
  const rscStream = renderToReadableStream(await serverNavigator.render(<App url={serverNavigator.stateContext.url} />));
  const ssrEntryModule = await import.meta.viteRsc.loadModule<typeof import('./server.ssr.tsx')>('ssr', 'index');
  const htmlStream = await ssrEntryModule.renderHTML(rscStream);
  return new Response(htmlStream, {headers: {'Content-type': 'text/html'}});
}

const post = async (request: Request) => {
  if (!request.headers.get('accept')?.includes('text/x-component')) return formPost(request);
  const contentType = request.headers.get('content-type');
  const body = contentType === 'application/json' ? await request.json() : await decodeReply(
    contentType?.startsWith('multipart/form-data') ? await request.formData() : await request.text(),
    {temporaryReferences: createTemporaryReferenceSet()}
  );
  const action = typeof body.action === 'string' ? await loadServerAction(body.action) : body.action;
  const serverNavigator = createServerNavigator(createStateNavigator(), body.url, body, action);
  return new Response(renderToReadableStream(await serverNavigator.render()), {headers: {'Content-type': 'text/x-component'}});
}

const formPost = async (request: Request) => {
  const {pathname, search} = new URL(request.url);
  const action = await decodeAction(await request.formData());
  const serverNavigator = createServerNavigator(createStateNavigator(), `${pathname}${search}`, undefined, action);
  const {url, oldUrl} = serverNavigator.stateContext;
  if (!url) return new Response('Not Found', {status: 404});
  if (oldUrl) return Response.redirect(new URL(url, request.url), 303);
  const App = (await import('./App.tsx')).default;
  const app = await serverNavigator.render(<App url={url} />);
  if (serverNavigator.stateContext.url !== url) return Response.redirect(new URL(serverNavigator.stateContext.url, request.url), 303);
  const rscStream = renderToReadableStream(app);
  const ssrEntryModule = await import.meta.viteRsc.loadModule<typeof import('./server.ssr.tsx')>('ssr', 'index');
  const htmlStream = await ssrEntryModule.renderHTML(rscStream);
  return new Response(htmlStream, {headers: {'Content-type': 'text/html'}});
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
