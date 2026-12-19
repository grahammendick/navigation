'use strict';

const path = require('path');

const busboy = require('busboy');
const register = require('react-server-dom-webpack/node-register');
const { decodeReply, decodeReplyFromBusboy, decodeAction, decodeFormState } = require('react-server-dom-webpack/server');
const { Readable } = require('stream');

register();

const babelRegister = require('@babel/register');
babelRegister({
  babelrc: false,
  ignore: [
    /\/(build|node_modules)\//,
    function (file) {
      if ((path.dirname(file) + '/').startsWith(__dirname + '/')) {
        return true;
      }
      return false;
    },
  ],
  presets: ['@babel/preset-react'],
  plugins: ['@babel/transform-modules-commonjs'],
  sourceMaps: process.env.NODE_ENV === 'development' ? 'inline' : false,
});

const express = require('express');
const app = express();
const compress = require('compression');


app.use(compress());
app.use(express.json());
app.use(express.text());

const {readFile} = require('fs').promises;

const React = require('react');

globalThis.__webpack_require__ = (id) => import(id);
const serverManifest = new Proxy({}, {get: (_, id) => !id.includes('#') ? {id, chunks: [], async: true} : undefined});
const stateNavigator = require('../src/stateNavigator.js');

async function getModuleMap() {
  if (process.env.NODE_ENV === 'development') {
    return await (
      await fetch('http://localhost:3000/react-client-manifest.json')
    ).json();
  } else {
    return JSON.parse(
      await readFile(path.resolve(__dirname, `../build/react-client-manifest.json`), 'utf8')
    );
  }
}

app.get('*', async function (req, res, next) {
  try {
    const {createServerNavigator} = await import('navigation-react');
    const serverNavigator = createServerNavigator(stateNavigator.default(), req.url);
    if (!serverNavigator.stateContext.url) return res.status(404).end();
    if (serverNavigator.stateContext.oldUrl) return res.redirect(302, serverNavigator.stateContext.url);
    const m = await import('../src/App.js');
    const App = m.default.default || m.default;
    const {renderToPipeableStream} = await import(
      'react-server-dom-webpack/server'
    );
    const moduleMap = await getModuleMap();
    const {app} = await serverNavigator.render(React.createElement(App, {url: serverNavigator.stateContext.url}));
    const {pipe} = renderToPipeableStream({app}, moduleMap);
    pipe(res);
  } catch (e) {
    next(e);
  }
});

app.post('*', async function (req, res, next) {
  try {
    const {createServerNavigator} = await import('navigation-react');
    const {renderToPipeableStream} = await import(
      'react-server-dom-webpack/server'
    );
    const moduleMap = await getModuleMap();
    if (req.get('Accept')?.includes('text/x-component')) {
      let body = req.body;
      if (req.is('multipart/form-data')) {
        const bb = busboy({headers: req.headers});
        const reply = decodeReplyFromBusboy(bb, serverManifest);
        req.pipe(bb);
        body = await reply;
      } else if (!req.is('application/json')) {
        body = await decodeReply(req.body, serverManifest);
      }
      const serverNavigator = createServerNavigator(stateNavigator.default(), body.url, body.action, body);
      const {pipe} = renderToPipeableStream(await serverNavigator.render(), moduleMap);
      pipe(res);
    } else {
      const request = new Request('http://localhost', {
        method: 'POST',
        headers: {'Content-Type': req.get('Content-Type')},
        body: Readable.toWeb(req),
        duplex: 'half',
      });
      const formData = await request.formData();
      const action = await decodeAction(formData, serverManifest);
      const serverNavigator = createServerNavigator(stateNavigator.default(), req.url, action);
      const {url, oldUrl} = serverNavigator.stateContext;
      if (!url) return res.status(404).end();
      if (oldUrl) return res.redirect(303, url);
      const m = await import('../src/App.js');
      const App = m.default.default || m.default;
      const {app, data} = await serverNavigator.render(React.createElement(App, {url}));
      if (serverNavigator.stateContext.oldUrl) return res.redirect(303, serverNavigator.stateContext.url);
      const formState = await decodeFormState(data, formData, serverManifest);
      const {pipe} = renderToPipeableStream({app, formState}, moduleMap);
      pipe(res);
    }
  } catch (e) {
    next(e);
  }
});

app.listen(3001, () => {
  console.log('Server listening on port 3001...');
});
