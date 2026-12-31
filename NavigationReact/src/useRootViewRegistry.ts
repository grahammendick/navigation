import { useCallback, useContext } from 'react';
import RefetchContext from './RefetchContext.js';
import SceneViewContext from './SceneViewContext.js';
import TransitionContext from './TransitionContext.js';

const useRootViewRegistry = () => {
    const {trackSceneView} = useContext(RefetchContext);
    const {navigationEvent} = useContext(TransitionContext);
    const {ancestors: [sceneView]} = useContext(SceneViewContext);
    return useCallback((rootView: {key: string, view?: any}, active: string | string[], keys?: any) => {
        if (sceneView == null) trackSceneView(rootView, {parent: null, active, ...(keys !== undefined && {keys})}, navigationEvent);
    }, [trackSceneView, navigationEvent, sceneView]);
}
export default useRootViewRegistry;
