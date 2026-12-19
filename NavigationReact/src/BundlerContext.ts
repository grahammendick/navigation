import { createContext } from 'react';

export default createContext<{fetchRSC: (url: string, options: {body: any, headers?: Record<string, string>, signal?: AbortSignal}) => Promise<any>, onHmrReload: (hmrReload: () => void) => () => void, setServerCallback: (callback: (action: string, args: any[]) => Promise<any>) => void, createServerReference: (id: string) => (...args: any[]) => any}>({fetchRSC: null, onHmrReload: null, setServerCallback: null, createServerReference: null});
