import { createContext } from 'react';

export default createContext<{fetchRSC: (url: string, options: {body: any, headers?: Record<string, string>, signal?: AbortSignal}) => Promise<any>, onHmrReload: (hmrReload: () => void) => () => void, setServerCallback: (callback: (id: string, args: any[]) => Promise<any>) => void}>({fetchRSC: null, onHmrReload: null, setServerCallback: null});
