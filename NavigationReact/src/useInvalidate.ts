import { useCallback, useContext } from 'react';
import RefetchContext from './RefetchContext.js';
import SceneViewContext from './SceneViewContext.js';
import useNavigationEvent from './useNavigationEvent.js';

const useInvalidate = () => {
    const {invalidator} = useContext(RefetchContext);
    const {ancestors: [sceneView]} = useContext(SceneViewContext);
    const navigationEvent = useNavigationEvent();
    return useCallback((scope?: boolean | string | string[]) => invalidator(scope, sceneView, navigationEvent), [invalidator, sceneView, navigationEvent]);
}
export default useInvalidate;
