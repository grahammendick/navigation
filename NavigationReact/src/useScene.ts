import { useCallback, useContext } from 'react';
import RefetchContext from './RefetchContext.js';

const useScene = (fn: (...args: any) => any) => {
    const {deserialize} = useContext(RefetchContext);
    return useCallback((...args: any[]) => (
        deserialize(null, null, fn as any, args)
    ), [fn, deserialize]);
}
export default useScene;
