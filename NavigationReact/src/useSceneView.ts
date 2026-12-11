import { useCallback, useContext } from 'react';
import RefetchContext from './RefetchContext.js';
import SceneViewContext from './SceneViewContext.js';

const useSceneView = (fn: (...args: any) => any) => {
    const {deserialize} = useContext(RefetchContext);
    const {ancestors: [sceneViewKey], view} = useContext(SceneViewContext);
    return useCallback((...args: any[]) => (
        deserialize({key: sceneViewKey, view}, null, fn as any, args)
    ), [fn, sceneViewKey, view, deserialize]);
}
export default useSceneView;
