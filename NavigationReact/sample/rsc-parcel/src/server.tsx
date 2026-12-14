import express from 'express';
import { Readable } from 'stream';
import { renderRequest, renderRSC } from '@parcel/rsc/node';
import { createTemporaryReferenceSet, decodeReply, loadServerAction } from 'react-server-dom-parcel/server.edge';
import { createServerNavigator } from 'navigation-react';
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
    const serverNavigator = createServerNavigator({stateNavigator: createStateNavigator(), body: {url: req.url}});
    if (!serverNavigator.stateContext.url) {
      res.status(404).end();
      return;
    }
    if (serverNavigator.stateContext.oldUrl) return res.redirect(302, serverNavigator.stateContext.url);
    await renderRequest(req, res, await serverNavigator.render(<App url={serverNavigator.stateContext.url} />), {component: App});
  } catch (e) {
    next(e);
  }
});

app.post('*', async (req, res, next) => {
  try {
    let body = req.body;
    if (req.headers['content-type'] !== 'application/json') {
      const request = new Request(`https://${req.get('host')}`, {
        headers: req.headers as any,
        method: 'POST',
        body: Readable.toWeb(req) as ReadableStream,
        // @ts-ignore
        duplex: 'half' as any,
      });
      body = await decodeReply(
        !req.headers['content-type']?.startsWith('multipart/form-data') ? await request.text() : await request.formData(),
        {temporaryReferences: createTemporaryReferenceSet()}
      );
    }
    const serverNavigator = createServerNavigator({stateNavigator: createStateNavigator(), body, loadServerAction});
    res.set('Content-Type', 'text/x-component');
    renderRSC(await serverNavigator.render()).pipe(res);
  } catch (e) {
    next(e);
  }
});

app.listen(3001, () => {
  console.log('Server listening on port 3001...');
});
