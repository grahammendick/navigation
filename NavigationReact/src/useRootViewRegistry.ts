import { useContext } from 'react';
import RefetchContext from './RefetchContext.js';
import SceneViewContext from './SceneViewContext.js';

const noop = () => {};

const useRootViewRegistry = () => {
    const {registerSceneView} = useContext(RefetchContext);
    const {ancestors: [sceneView]} = useContext(SceneViewContext);
    return sceneView == null ? registerSceneView : noop;
}
export default useRootViewRegistry;
