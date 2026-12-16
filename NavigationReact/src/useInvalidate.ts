import { useCallback, useContext } from 'react';
import RefetchContext from './RefetchContext.js';
import useNavigationEvent from './useNavigationEvent.js';

const useInvalidate = () => {
    const {invalidator} = useContext(RefetchContext);
    const navigationEvent = useNavigationEvent();
    return useCallback((scope?: string | string[]) => invalidator(scope, navigationEvent), [invalidator, navigationEvent]);
}
export default useInvalidate;
