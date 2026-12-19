import { callServerRSC as expoCallServer } from 'expo-router/rsc/internal';
import { createServerReference as createServerReferenceRSDW } from 'react-server-dom-webpack/client';

export * from 'expo-router/rsc/internal';
let callback: any = null;
export const setServerCallback = (cb: any) => { callback = cb; };
export const createServerReference = (id: string) => createServerReferenceRSDW(id, expoCallServer);
export const callServerRSC = (id: string, args: any[]) => {
  if (args[0]?.fromBundler) return expoCallServer(id, args);
  return callback(id, args);
};
