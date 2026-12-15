import { callServerRSC as expoCallServer } from 'expo-router/build/rsc/router/host';
import { createServerReference } from 'react-server-dom-webpack/client';

let callback: any = null;
export const setServerCallback = (cb: any) => { callback = cb; };
export const callServerRSC = (id: string, args: any[]) => {
  if (args[0]?.navigation || !callback) return expoCallServer(id, args);
  return callback(createServerReference(id, expoCallServer), args);
};
