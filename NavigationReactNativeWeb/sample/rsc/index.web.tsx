import '@expo/metro-runtime';
import 'expo';
import { startTransition, use } from 'react';
import ReactDOM from 'react-dom/client';
import { createFromReadableStream } from 'react-server-dom-webpack/client';
import { createSheet } from 'react-native-web/dist/exports/StyleSheet/dom';
import { BundlerContext } from 'navigation-react';
import { renderSceneViews } from './server';
import { setServerCallback, createServerReference, callServerRSC } from './serverCallback';

(globalThis as any).__webpack_get_script_filename__ = (id: string) => id;
(globalThis as any).rnwSheet = createSheet();

const { rscStream } = globalThis as any;
const initialPayload = createFromReadableStream(rscStream, {callServer: callServerRSC}) as any;
const bundler = {
  fetchRSC: (url: string, {body}: {body: any}) => renderSceneViews({...body, fromBundler: true}),
  onHmrReload: (hmrReload: () => void) => {
    const listeners = ((globalThis as any).__EXPO_RSC_RELOAD_LISTENERS__ ||= []);
    listeners.push(hmrReload);
    return () => listeners.splice(listeners.indexOf(hmrReload), 1);
  },
  setServerCallback,
  createServerReference,
};

const Root = () => (use(initialPayload) as any)._value.app;

startTransition(() => {
  ReactDOM.hydrateRoot(document, (
    <BundlerContext.Provider value={bundler}>
      <Root />
    </BundlerContext.Provider>
  ));
});
