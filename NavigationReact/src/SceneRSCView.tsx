'use client'
import React, { useContext, useEffect, useLayoutEffect, useRef, useMemo, useCallback, useSyncExternalStore, Suspense } from 'react';
import { SceneViewProps } from './Props.js';
import useNavigationEvent from './useNavigationEvent.js';
import RefetchContext from './RefetchContext.js';
import SceneViewContext from './SceneViewContext.js';
import useRootViewRegistry from './useRootViewRegistry.js';
import ErrorBoundary from './ErrorBoundary.js';
import TransitionContext from './TransitionContext.js';
import NavigationContext from './NavigationContext.js';

const SceneViewInner = ({children, onMount, shown}) => {
    useLayoutEffect(() => {
        shown.current = true;
    }, [shown]);
    useEffect(() => {
        onMount();
    }, [onMount]);
    return children
};

const SceneView = ({active, name, __view, ancestors, rendered, pending, fallback, errorFallback, cache, keys, children}: SceneViewProps & {active: string | string[], ancestors: {key: string, view?: any}[], pending: boolean, rendered: boolean, keys: any, __view?: any}) => {
    const navigationEvent = useNavigationEvent();
    const {nextNavigationEvent} = useContext(TransitionContext);
    const {state, oldState, stateNavigator: {stateContext, historyManager}} = navigationEvent;
    const {oldUrl, historyAction, history, crumbs} = stateContext;
    const {deserialize, trigger, getCache, setCache} = useContext(RefetchContext);
    const shown = useRef(false);
    const {fetchingFn: ancestorFetchingFn} = useContext(SceneViewContext);
    const ancestorFetching = ancestorFetchingFn(navigationEvent);
    const ancestorFetchingNext = ancestorFetchingFn(nextNavigationEvent);
    const sceneViewKey = name || (typeof active === 'string' ? active : active[0]);
    const getShow = (stateKey: string) => (
        active != null && state && (
            typeof active === 'string' ? stateKey === active : active.indexOf(stateKey) !== -1
        )
    );
    const cacheIgnorable = navigationEvent['ignoreCache'];
    const ignoreCache = cacheIgnorable === true || cacheIgnorable === sceneViewKey;
    if (!navigationEvent['rscCache']) navigationEvent['rscCache'] = {};
    const cachedSceneViews = navigationEvent['rscCache'];
    const hydrating = useSyncExternalStore(useCallback(() => () => {}, []), () => false, () => true);
    if (hydrating && !ignoreCache && !cachedSceneViews[sceneViewKey]) cachedSceneViews[sceneViewKey] = children;
    if (!navigationEvent['trackable']) navigationEvent['trackable'] = {};
    if (navigationEvent['uncommitted'] && getShow(state?.key)) navigationEvent['trackable'][sceneViewKey] = true;
    const renderedSceneView = useRef(null);
    const renderedUrl = useRef(null);
    const renderedSuspense = useRef(true);
    const suspense = !rendered || !getShow(oldState?.key) ? !history || (state === oldState && oldUrl?.split('crumb=').length - 1 === crumbs.length) || !historyManager.refetch || typeof window === 'undefined' || !window.NavigationPrecommitController : renderedSuspense.current;
    useEffect(() => {
        renderedSuspense.current = suspense;
    }, [suspense]);
    const fetchingFn = useCallback(((navigationEvent) => {
        const {state, oldState, data, stateNavigator: {stateContext}} = navigationEvent;
        const {nextCrumb: {crumblessUrl}, oldData} = stateContext;
        const refetch = keys.current;
        const cacheIgnorable = navigationEvent['ignoreCache'];
        const ignoreCache = cacheIgnorable === true || cacheIgnorable === sceneViewKey;
        if (!getShow(state?.key)) return false;
        if (navigationEvent['rscCache']?.[sceneViewKey] || (rendered && !shown.current)) return true;
        if (!ignoreCache && renderedSceneView.current && renderedUrl.current === crumblessUrl) return false;
        if (!ignoreCache && getCache(sceneViewKey, navigationEvent, cache)) return false;
        if ((!getShow(oldState?.key) && !cacheIgnorable) || ignoreCache) return true;
        if (!rendered) return true;
        if (cacheIgnorable) return false;
        if (!refetch) return true;
        if (refetch.state && state !== oldState) return true;
        for(let i = 0; i < refetch.data.length; i++) {
            if (data[refetch.data[i]] !== oldData[refetch.data[i]]) return true;
        }
        return false;
    }), [sceneViewKey, keys, rendered, cache, getCache]);
    const fetching = fetchingFn(navigationEvent);
    const fetchingNext = fetchingFn(nextNavigationEvent);
    if (!cachedSceneViews[sceneViewKey] && !ancestorFetching && fetching) {
        cachedSceneViews[sceneViewKey] = deserialize({key: sceneViewKey, view: __view}, nextNavigationEvent);
    }
    if (!nextNavigationEvent['rscFetching']) nextNavigationEvent['rscFetching'] = {};
    if (!ancestorFetching && fetching) navigationEvent['rscFetching'][sceneViewKey] = true;
    if (!ancestorFetchingNext && fetchingNext) nextNavigationEvent['rscFetching'][sceneViewKey] ||= false;
    trigger(nextNavigationEvent);
    const sceneView = (() => {
        if (!getShow(state?.key)) return null;
        if (cachedSceneViews[sceneViewKey]) return cachedSceneViews[sceneViewKey];
        if (ancestorFetching) return children;
        return (!ignoreCache && getCache(sceneViewKey, navigationEvent, cache)) || renderedSceneView.current;
    })();
    const combinedFetchingFn = useCallback((navigationEvent) => (
        ancestorFetchingFn(navigationEvent) || fetchingFn(navigationEvent)
    ), [ancestorFetchingFn, fetchingFn]);
    const sceneViewContext = useMemo(() => ({
        ancestors: [{key: sceneViewKey, view: __view}, ...ancestors], fetchingFn: combinedFetchingFn, keys, cache, active
    }), [sceneViewKey, __view, ancestors, combinedFetchingFn, keys, cache, active]);
    return (
        <ErrorBoundary errorFallback={errorFallback} onError={() => {
            shown.current = false;
        }}>
            {(() => {
                const view = (
                    <SceneViewContext.Provider value={sceneViewContext}>
                        <SceneViewInner shown={shown} onMount={() => {
                            renderedSceneView.current = sceneView;
                            renderedUrl.current = stateContext.nextCrumb.crumblessUrl;
                            if (pending) return;
                            if (cache && sceneView && keys.current) {
                                const navigationData = {};
                                for (const key of keys.current.data) navigationData[key] = navigationEvent.data[key];
                                setCache(sceneViewKey, navigationEvent, navigationData, sceneView, sceneViewContext.ancestors.map(({key}) => key));
                            }
                            if (historyAction === 'none') return;
                            if (typeof window === 'undefined') return;
                            if (!sceneView || !navigationEvent['trackable'][sceneViewKey] || !historyManager.refetch || !window.navigation?.currentEntry) return;
                            const state = window.navigation.currentEntry.getState() || {};
                            const sceneViews = {...state['sceneViews'], [sceneViewKey]: {parent: ancestors[0]?.key ?? null, keys: keys.current}};
                            window.navigation.updateCurrentEntry({state: {...state, sceneViews}});
                        }}>{sceneView}</SceneViewInner>
                    </SceneViewContext.Provider>
                );
                return fallback !== undefined && sceneView && suspense ? <Suspense fallback={fallback}>{view}</Suspense> : view;
            })()}
        </ErrorBoundary>
    );
};

const SceneRSCView = (props: SceneViewProps & {active: string | string[], __view?: any}) => {
    const {name, cache, __view} = props;
    const rendered = useRef(false);
    const keys = useRef(null);
    const {ancestors, cache: ancestorCache, active: ancestorActive} = useContext(SceneViewContext);
    const active = props.active ?? ancestorActive;
    const registerSceneView = useRootViewRegistry();
    const ancestorNavigationEvent = useNavigationEvent();
    const {navigationEvent, nextNavigationEvent} = useContext(TransitionContext);
    const sceneViewKey = name || (typeof active === 'string' ? active : active[0]);
    useLayoutEffect(() => {
        registerSceneView({key: sceneViewKey, view: __view}, active);
    }, [registerSceneView, sceneViewKey, __view, active]);
    useEffect(() => {
        rendered.current = true;
    }, []);    
    const {state, data, stateNavigator: {stateContext}} = nextNavigationEvent;
    const {oldData} = stateContext;
    const getShow = (stateKey: string) => (
        active != null && state && (
            typeof active === 'string' ? stateKey === active : active.indexOf(stateKey) !== -1
        )
    );
    const refetch = keys.current;
    const optimistic = (() => {
        if (!rendered.current) return true;
        if (!getShow(state?.key) || !refetch) return false;
        for(let i = 0; i < refetch.data.length; i++) {
            if (data[refetch.data[i]] !== oldData[refetch.data[i]]) return false;
        }
        return true;
    })();
    return (
        <NavigationContext.Provider value={optimistic ? ancestorNavigationEvent : navigationEvent}>
            <SceneView {...props} active={active} cache={cache || ancestorCache} keys={keys} ancestors={ancestors} rendered={rendered.current} pending={navigationEvent !== nextNavigationEvent} />
        </NavigationContext.Provider>
    )
}

export default SceneRSCView;
