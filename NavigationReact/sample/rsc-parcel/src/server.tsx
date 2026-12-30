import express from 'express';
import { Readable } from 'stream';
import type { ReadableStream as NodeReadableStream } from 'stream/web';
import { renderToReadableStream, createTemporaryReferenceSet, decodeReply, decodeAction, decodeFormState } from 'react-server-dom-parcel/server.edge';
import { createServerNavigator } from 'navigation-react';
import { renderHTML } from './server.ssr' with {env: 'react-client'};
import createStateNavigator from './stateNavigator';
import App from './App';

const app = express();

app.use(express.static('dist'));
app.use(express.json());

app.get(['/favicon.ico', '/.well-known/*.json'], (_req, res) => {
  res.statusCode = 404;
  res.end();
});

app.get('*', async (req, res, next) => {
  try {
    const serverNavigator = createServerNavigator(createStateNavigator(), req.url);
    if (!serverNavigator.stateContext.url) {
      res.status(404).end();
      return;
    }
    if (serverNavigator.stateContext.oldUrl) return res.redirect(302, serverNavigator.stateContext.url);
    const {app} = await serverNavigator.render(<App url={serverNavigator.stateContext.url} />);
    const {htmlStream, status} = await renderHTML(renderToReadableStream({app}), (App as any).bootstrapScript);
    res.status(status).set('Content-Type', 'text/html');
    Readable.fromWeb(htmlStream as NodeReadableStream).pipe(res);
  } catch (e) {
    next(e);
  }
});

app.post('*', async (req, res, next) => {
  try {
    const request = () => new Request(`https://${req.get('host')}`, {
      headers: req.headers as any,
      method: 'POST',
      body: Readable.toWeb(req) as ReadableStream,
      // @ts-ignore
      duplex: 'half' as any,
    });
    if (req.headers.accept?.includes('text/x-component')) {
      let body = req.body;
      if (req.headers['content-type'] !== 'application/json') {
        body = await decodeReply(
          !req.headers['content-type']?.startsWith('multipart/form-data') ? await request().text() : await request().formData(),
          {temporaryReferences: createTemporaryReferenceSet()}
        );
      }
      const serverNavigator = createServerNavigator(createStateNavigator(), body.url, body.action, body);
      res.set('Content-Type', 'text/x-component');
      Readable.fromWeb(renderToReadableStream(await serverNavigator.render()) as NodeReadableStream).pipe(res);
    } else {
      const formData = await request().formData();
      const action = await decodeAction(formData);
      const serverNavigator = createServerNavigator(createStateNavigator(), req.url, action);
      const {url, oldUrl} = serverNavigator.stateContext;
      if (!url) {
        res.status(404).end();
        return;
      }
      if (oldUrl) return res.redirect(303, url);
      const {app, data} = await serverNavigator.render(<App url={url} />);
      if (serverNavigator.stateContext.oldUrl) return res.redirect(303, serverNavigator.stateContext.url);
      const formState = await decodeFormState(data, formData);
      const {htmlStream, status} = await renderHTML(renderToReadableStream({app, formState}), (App as any).bootstrapScript, formState);
      res.status(status).set('Content-Type', 'text/html');
      Readable.fromWeb(htmlStream as NodeReadableStream).pipe(res);
    }
  } catch (e) {
    next(e);
  }
});

app.listen(3001, () => {
  console.log('Server listening on port 3001...');
});
