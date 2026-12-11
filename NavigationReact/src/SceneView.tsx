'use client'
import React, { useContext, useLayoutEffect, useMemo } from 'react';
import NavigationContext from './NavigationContext.js';
import SceneViewContext from './SceneViewContext.js';
import { SceneViewProps } from './Props.js';
import ErrorBoundary from './ErrorBoundary.js';
import useRootViewRegistry from './useRootViewRegistry.js';
import SceneRSCView from './SceneRSCView.js';

const SceneViewInner = ({children}) => children;

const SceneView = ({errorFallback, client, children, ...props}: SceneViewProps) => {
    const {state, stateNavigator} = useContext(NavigationContext);
    const ancestorSceneViewContext = useContext(SceneViewContext);
    const active = props.active ?? ancestorSceneViewContext.active;
    const sceneViewContext = useMemo(() => ({...ancestorSceneViewContext, active}), [ancestorSceneViewContext, active]);
    const registerSceneView = useRootViewRegistry();
    const show = active != null && state && (
        typeof active === 'string'
        ? state.key === active
        : (
            typeof active === 'function'
            ? active(stateNavigator.stateContext)
            : active.indexOf(state.key) !== -1
        ));
    useLayoutEffect(() => {
        const registerSceneViews = (elements = children) => {
            for(const sceneView of React.Children.toArray(elements) as any) {
                const {name, active: childActive, client, __scene, children} = sceneView.props || {};
                if (__scene || (sceneView.type === SceneView && client === false)) {
                    const viewActive = childActive ?? active;
                    const sceneViewKey = name || (typeof viewActive === 'string' ? viewActive : viewActive[0]);
                    registerSceneView({key: sceneViewKey}, viewActive);
                } else if (children) registerSceneViews(children);
            }
        }
        if (client) registerSceneViews();
    }, [registerSceneView, client, children, active]);
    if (client === false) return <SceneRSCView {...{...props, active, errorFallback} as any} />;
    return (
        <ErrorBoundary errorFallback={errorFallback}>
            <SceneViewContext.Provider value={sceneViewContext}>
                <SceneViewInner>
                    {show ? children : null}
                </SceneViewInner>
            </SceneViewContext.Provider>
        </ErrorBoundary>
    );
}
export default SceneView;
