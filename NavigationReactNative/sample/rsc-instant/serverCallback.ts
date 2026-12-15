import { callServerRSC as expoCallServer } from 'expo-router/rsc/internal';
import { createServerReference } from 'react-server-dom-webpack/client';

export * from 'expo-router/rsc/internal';
let callback: any = null;
export const setServerCallback = (cb: any) => { callback = cb; };
export const callServerRSC = (id: string, args: any[]) => {
  if (args[0]?.fromBundler) return expoCallServer(id, args);
  return callback(createServerReference(id, expoCallServer), args);
};
