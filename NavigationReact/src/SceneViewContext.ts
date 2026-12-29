import { createContext, ReactNode, RefObject } from 'react';

export default createContext<{ancestors: {key: string, view?: any}[], fetchingFn: (navigationEvent: any) => boolean, keys?: RefObject<{data: string[], state: boolean}>, cache?: boolean, active?: any, errorFallback?: ReactNode}>({ancestors: [], fetchingFn: () => false});
