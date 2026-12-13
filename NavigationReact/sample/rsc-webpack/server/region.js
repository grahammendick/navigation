'use strict';

const path = require('path');

const busboy = require('busboy');
const register = require('react-server-dom-webpack/node-register');
const { decodeReply, decodeReplyFromBusboy } = require('react-server-dom-webpack/server');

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
    const serverNavigator = createServerNavigator({stateNavigator: stateNavigator.default(), body: {url: req.url}});
    if (!serverNavigator.stateContext.url) return res.status(404).end();
    if (serverNavigator.stateContext.oldUrl) return res.redirect(302, serverNavigator.stateContext.url);
    const m = await import('../src/App.js');
    const App = m.default.default || m.default;
    const {renderToPipeableStream} = await import(
      'react-server-dom-webpack/server'
    );
    const moduleMap = await getModuleMap();
    const {pipe} = renderToPipeableStream(await serverNavigator.render(React.createElement(App, {url: serverNavigator.stateContext.url})), moduleMap);
    pipe(res);
  } catch (e) {
    next(e);
  }
});

app.post('*', async function (req, res, next) {
  try {
    let body = req.body;
    if (req.is('multipart/form-data')) {
      const bb = busboy({headers: req.headers});
      const reply = decodeReplyFromBusboy(bb);
      req.pipe(bb);
      body = await reply;
    } else if (!req.is('application/json')) {
      body = await decodeReply(req.body);
    }
    const loadServerAction = async (actionId) => {
      const [filepath, name] = actionId.split('#');
      return (await import(filepath))[name];
    };
    const {createServerNavigator} = await import('navigation-react');
    const serverNavigator = createServerNavigator({stateNavigator: stateNavigator.default(), body, loadServerAction});
    const {renderToPipeableStream} = await import(
      'react-server-dom-webpack/server'
    );
    const moduleMap = await getModuleMap();
    const {pipe} = renderToPipeableStream(await serverNavigator.render(), moduleMap);
    pipe(res);
  } catch (e) {
    next(e);
  }
});

app.listen(3001, () => {
  console.log('Server listening on port 3001...');
});
