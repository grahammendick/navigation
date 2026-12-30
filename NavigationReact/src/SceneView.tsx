'use client'
import React, { useContext, useLayoutEffect, useMemo } from 'react';
import NavigationContext from './NavigationContext.js';
import SceneViewContext from './SceneViewContext.js';
import SSRContext from './SSRContext.js';
import { SceneViewProps } from './Props.js';
import ErrorBoundary from './ErrorBoundary.js';
import useRootViewRegistry from './useRootViewRegistry.js';
import SceneRSCView from './SceneRSCView.js';

const SceneViewInner = ({children}) => children;

const SceneView = ({errorFallback, client, children, ...props}: SceneViewProps) => {
    const {state, stateNavigator} = useContext(NavigationContext);
    const ancestorSceneViewContext = useContext(SceneViewContext);
    const ssrError = useContext(SSRContext);
    const active = props.active ?? ancestorSceneViewContext.active;
    const sceneViewContext = useMemo(() => ({...ancestorSceneViewContext, active, errorFallback: undefined}), [ancestorSceneViewContext, active]);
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
                const {name, active: childActive, client, __scene, __view, children} = sceneView.props || {};
                if (__scene || (sceneView.type === SceneView && client === false)) {
                    const viewActive = childActive ?? active;
                    registerSceneView({key: name, view: __view ?? children?.type}, viewActive);
                } else if (children) registerSceneViews(children);
            }
        }
        if (client) registerSceneViews();
    }, [registerSceneView, client, children, active]);
    if (client === false) return <SceneRSCView {...{...props, active, errorFallback, __view: children?.['type']} as any} />;
    return (
        <ErrorBoundary name={props.name} errorFallback={errorFallback ?? ancestorSceneViewContext.errorFallback} ssrError={ssrError === props.name ? ssrError : null}>
            <SceneViewContext.Provider value={sceneViewContext}>
                <SceneViewInner>
                    {show ? children : null}
                </SceneViewInner>
            </SceneViewContext.Provider>
        </ErrorBoundary>
    );
}
export default SceneView;
