import '@expo/metro-runtime';
import { registerRootComponent } from 'expo';
import { BundlerContext } from 'navigation-react';
import { renderSceneViews } from './server';
import { createFromReadableStream } from 'react-server-dom-webpack/client';
import { setServerCallback, createServerReference, callServerRSC } from './serverCallback';
import App from './App';

(globalThis as any).__webpack_get_script_filename__ = (id: string) => id;

const payloads = (globalThis as any).__NAVIGATION_RSC__ || {};
const bundler = {
  fetchRSC: (url: string, {body}: {body: any}) => {
    const key = `${body.url}|${Object.keys(body.sceneViews).sort()}`;
    const text = payloads[key];
    if (text === undefined) return renderSceneViews({...body, fromBundler: true});
    delete payloads[key];
    return (async () => (await createFromReadableStream(new Response(text).body, {callServer: callServerRSC}) as any)._value)();
  },
  setServerCallback,
  createServerReference,
  onHmrReload: (hmrReload: () => void) => {
    const listeners = ((globalThis as any).__EXPO_RSC_RELOAD_LISTENERS__ ||= []);
    listeners.push(hmrReload);
    return () => listeners.splice(listeners.indexOf(hmrReload), 1);
  },
};

registerRootComponent(() => (
  <BundlerContext.Provider value={bundler}>
    <App url={process.env.EXPO_OS === 'web' ? (globalThis as any).__NAVIGATION_LINK__ || location.pathname + location.search : undefined} />
  </BundlerContext.Provider>
));
