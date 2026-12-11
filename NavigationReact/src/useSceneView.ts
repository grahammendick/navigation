import { useCallback, useContext } from 'react';
import RefetchContext from './RefetchContext.js';
import SceneViewContext from './SceneViewContext.js';

const useSceneView = (fn: (...args: any) => any) => {
    const {deserialize} = useContext(RefetchContext);
    const {ancestors: [sceneView]} = useContext(SceneViewContext);
    return useCallback((...args: any[]) => (
        deserialize(sceneView, null, fn as any, args)
    ), [fn, sceneView, deserialize]);
}
export default useSceneView;
