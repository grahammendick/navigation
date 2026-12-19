import * as React from 'react';
import ReactDOM from 'react-dom/client';
import { encodeReply, createFromFetch, createFromReadableStream, createServerReference, createTemporaryReferenceSet } from 'react-server-dom-webpack/client';
import { rscStream } from 'rsc-html-stream/client';
import { BundlerContext, createFetchRSC } from 'navigation-react';

let callback;
const serverCallback = (id, args) => callback(id, args);

const fetchRSC = createFetchRSC({
  createFromFetch: (response, options) => createFromFetch(response, {...options, callServer: serverCallback}),
  createTemporaryReferenceSet,
  encodeReply
});

const bundler = {
  fetchRSC,
  onHmrReload: (hmrReload) => {
    const onHmrReload = (status) => {
        if (status !== 'idle') return;
        hmrReload();
    };
    import.meta.webpackHot?.addStatusHandler(onHmrReload);
    return () => import.meta.webpackHot?.removeStatusHandler(onHmrReload);
  },
  setServerCallback: (cb) => { callback = cb; },
  createServerReference: (id) => createServerReference(id, serverCallback)
};

const {app, formState} = await createFromReadableStream(rscStream, {callServer: serverCallback});

React.startTransition(() => {
  ReactDOM.hydrateRoot(document, (
    <BundlerContext.Provider value={bundler}>
      {app}
    </BundlerContext.Provider>
  ), {formState});
});

