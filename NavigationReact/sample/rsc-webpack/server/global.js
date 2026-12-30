'use strict';

// This is a server to host CDN distributed resources like Webpack bundles and SSR

const path = require('path');

// Do this as the first thing so that any code reading it knows the right env.
process.env.BABEL_ENV = process.env.NODE_ENV;

const babelRegister = require('@babel/register');
babelRegister({
  babelrc: false,
  ignore: [
    /\/(build|node_modules)\//,
    function (file) {
      if ((path.dirname(file) + '/').startsWith(__dirname + '/')) {
        // Ignore everything in this folder
        // because it's a mix of CJS and ESM
        // and working with raw code is easier.
        return true;
      }
      return false;
    },
  ],
  presets: ['@babel/preset-react'],
});

// Ensure environment variables are read.
require('../config/env');

const fs = require('fs').promises;
const compress = require('compression');
const chalk = require('chalk');
const express = require('express');
const http = require('http');
const React = require('react');

const {renderToPipeableStream} = require('react-dom/server');
const {createFromNodeStream} = require('react-server-dom-webpack/client');
const {PassThrough, Readable} = require('stream');

const app = express();

app.use(compress());
app.get(['/favicon.ico', '/.well-known/*.json'], function (req, res) {
  res.statusCode = 404;
  res.end();
});

if (process.env.NODE_ENV === 'development') {
  // In development we host the Webpack server for live bundling.
  const webpack = require('webpack');
  const webpackMiddleware = require('webpack-dev-middleware');
  const webpackHotMiddleware = require('webpack-hot-middleware');
  const paths = require('../config/paths');
  const configFactory = require('../config/webpack.config');
  const getClientEnvironment = require('../config/env');

  const env = getClientEnvironment(paths.publicUrlOrPath.slice(0, -1));

  const config = configFactory('development');
  const protocol = process.env.HTTPS === 'true' ? 'https' : 'http';
  const appName = require(paths.appPackageJson).name;

  // Create a webpack compiler that is configured with custom messages.
  const compiler = webpack(config);
  app.use(
    webpackMiddleware(compiler, {
      publicPath: paths.publicUrlOrPath.slice(0, -1),
      serverSideRender: true,
      headers: () => {
        return {
          'Cache-Control': 'no-store, must-revalidate',
        };
      },
    })
  );
  app.use(webpackHotMiddleware(compiler));
}

function request(options, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, res => {
      resolve(res);
    });
    req.on('error', e => {
      reject(e);
    });
    body.pipe(req);
  });
}

async function renderApp(req, res, next) {
  // Proxy the request to the regional server.
  const proxiedHeaders = {
    'X-Forwarded-Host': req.hostname,
    'X-Forwarded-For': req.ips,
    'X-Forwarded-Port': 3000,
    'X-Forwarded-Proto': req.protocol,
  };
  if (req.get('Accept'))
    proxiedHeaders['Accept'] = req.get('Accept');
  if (req.get('Content-type'))
    proxiedHeaders['Content-type'] = req.get('Content-type');

  const promiseForData = request(
    {
      host: '127.0.0.1',
      port: 3001,
      method: req.method,
      path: req.url,
      headers: proxiedHeaders,
    },
    req
  );

  if (req.accepts('text/html')) {
    try {
      const rscResponse = await promiseForData;
      if (rscResponse.statusCode !== 200) {
        res.status(rscResponse.statusCode);
        if (rscResponse.headers.location) res.set('Location', rscResponse.headers.location);
        res.end();
        return;
      }

      let virtualFs;
      let buildPath;
      if (process.env.NODE_ENV === 'development') {
        const {devMiddleware} = res.locals.webpack;
        virtualFs = devMiddleware.outputFileSystem.promises;
        buildPath = devMiddleware.stats.toJson().outputPath;
      } else {
        virtualFs = fs;
        buildPath = path.join(__dirname, '../build/');
      }
      // Read the module map from the virtual file system.
      const serverConsumerManifest = JSON.parse(
        await virtualFs.readFile(
          path.join(buildPath, 'react-ssr-manifest.json'),
          'utf8'
        )
      );

      // Read the entrypoints containing the initial JS to bootstrap everything.
      // For other pages, the chunks in the RSC payload are enough.
      const mainJSChunks = JSON.parse(
        await virtualFs.readFile(
          path.join(buildPath, 'entrypoint-manifest.json'),
          'utf8'
        )
      ).main.js;
      const [rscStream1, rscStreamRest] = Readable.toWeb(rscResponse).tee();
      const [rscStream2, rscStream3] = rscStreamRest.tee();
      const formStateStream = Readable.fromWeb(rscStream1);
      const {formState} = await createFromNodeStream(
        formStateStream,
        serverConsumerManifest
      );
      formStateStream.destroy();

      let cachedResult;
      let Root = () => {
        if (!cachedResult) {
          // Read this stream inside the render.
          cachedResult = createFromNodeStream(
            Readable.fromWeb(rscStream2),
            serverConsumerManifest
          );
        }
        return React.use(cachedResult).app;
      };
      const {injectRSCPayload} = await import('rsc-html-stream/server');
      const {SSRContext} = await import('navigation-react');
      // Render it into HTML by resolving the client components
      res.set('Content-type', 'text/html');
      const ssrErrors = new Map();
      const render = () => {
        const failed = new Map();
        const {pipe} = renderToPipeableStream(
          React.createElement(SSRContext.Provider, {value: ssrErrors}, React.createElement(Root)), {
          bootstrapScripts: mainJSChunks.map(filename => '/' + filename),
          formState,
          onShellReady() {
            res.status(ssrErrors.size ? 500 : 200);
            const htmlStream = new PassThrough();
            pipe(htmlStream);
            Readable.fromWeb(
              Readable.toWeb(htmlStream).pipeThrough(injectRSCPayload(rscStream3))
            ).pipe(res);
          },
          onError(error, {componentStack}) {
            console.error(error);
            failed.set(error, componentStack?.match(/SceneView:(\S+)/)?.[1]);
          },
          onShellError(error) {
            const id = failed.get(error);
            if (!id || ssrErrors.has(id)) {
              res.status(500).end();
              return;
            }
            ssrErrors.set(id, error);
            render();
          },
        });
      };
      render();
    } catch (e) {
      console.error(`Failed to SSR: ${e.stack}`);
      res.statusCode = 500;
      res.end();
    }
  } else {
    try {
      const rscResponse = await promiseForData;
      // For other request, we pass-through the RSC payload.
      res.set('Content-type', 'text/x-component');
      rscResponse.on('data', data => {
        res.write(data);
        res.flush();
      });
      rscResponse.on('end', data => {
        res.end();
      });
    } catch (e) {
      console.error(`Failed to proxy request: ${e.stack}`);
      res.statusCode = 500;
      res.end();
    }
  }
}

if (process.env.NODE_ENV === 'development') {
  app.use(express.static('public'));
} else {
  // In production we host the static build output.
  app.use(express.static('build'));
}

app.all('*', renderApp);

app.listen(3000, () => {
  console.log('Webpack Server listening on port 3000...');
});
