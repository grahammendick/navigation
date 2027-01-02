'use client'
import React, { useCallback, useContext, useOptimistic, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from 'react';
import { StateNavigator, StateContext, State } from 'navigation';
import NavigationContext from './NavigationContext.js';
import RefetchContext from './RefetchContext.js';
import TransitionContext from './TransitionContext.js';
import SceneViewContext from './SceneViewContext.js';
import BundlerContext from './BundlerContext.js';
import LinkUtility from './LinkUtility.js';
type Intercept = {resume?: () => void, commit?: () => void, signal?: AbortSignal, title?: string, controller?: NavigationPrecommitController, hasUAVisualTransition?: boolean, sceneViews?: any, scrollY?: number, cancelable?: boolean};
type RSCFetch = {reqViews: Record<string, any>, resolve: (sceneViews: Record<string, any>) => void, resViews: Promise<any>, timeout?: ReturnType<typeof setTimeout>};
type NavigationHandlerState = { ignoreCache?: boolean | Record<string, boolean>, rscCache?: any, rscFetching?: any, rscFetch?: RSCFetch, hasUAVisualTransition?: boolean, rscSceneViews?: Record<string, {parent: string, keys?: any, active: string | string[], view?: any}>, oldState: State, state: State, data: any, asyncData: any, stateNavigator: StateNavigator & { navigateLink: (...args: [...Parameters<StateNavigator['navigateLink']>, Intercept?]) => void } };

const NavigationHandler = ({stateNavigator, errorFallback, children}: {stateNavigator: StateNavigator, errorFallback?: any, children: any}) => {
    const [navigationEvent, setNavigationEvent] = useState<{data: NavigationHandlerState, stateNavigator: StateNavigator, intercept?: Intercept}>();
    const [_nextNavigationEvent, setNextNavigationEvent] = useOptimistic?.(navigationEvent) || [navigationEvent, () => {}];
    const [isPending, startTransition] = useTransition?.() || [false];
    const [, setTransitionAborted] = useState({});
    const nextNavigationEvent = !_nextNavigationEvent?.intercept?.signal?.aborted ? _nextNavigationEvent : navigationEvent;
    const navigationTransition = useMemo(() => ({navigationEvent: navigationEvent?.data, nextNavigationEvent: nextNavigationEvent?.data}), [navigationEvent, nextNavigationEvent]);
    const getShow = (active: string | string[], key: string) => (
        active != null && (typeof active === 'string' ? key === active : active.indexOf(key) !== -1)
    );
    const getActive = (sceneViews: NavigationHandlerState['rscSceneViews'], key: string) => (
        Object.keys(sceneViews || {}).reduce((active, sceneViewKey) => (
            getShow(sceneViews[sceneViewKey].active, key) ? {...active, [sceneViewKey]: sceneViews[sceneViewKey]} : active
        ), {} as NavigationHandlerState['rscSceneViews'])
    );
    const getShown = (sceneViews: NavigationHandlerState['rscSceneViews'], key: string) => {
        const shown = getActive(sceneViews, key);
        for (const sceneViewKey in shown) if (shown[sceneViewKey].keys === undefined) delete shown[sceneViewKey];
        return shown;
    };
    const getRoots = (sceneViews: NavigationHandlerState['rscSceneViews']) => (
        Object.keys(sceneViews || {}).reduce((roots, sceneViewKey) => {
            const {parent, active, view} = sceneViews[sceneViewKey];
            return parent === null ? {...roots, [sceneViewKey]: {active, view}} : roots;
        }, {} as Record<string, {active: string | string[], view?: any}>)
    );
    const committedEvent = useRef<NavigationHandlerState>(null);
    const cache = useRef([]);
    const prefetches = useRef([]);
    const invalidateListeners = useRef(new Set<(stateContext: StateContext) => void>());
    const ignoreNavigate = useRef(false);
    const expireCache = (sceneViewKeys: Record<string, boolean> | true, crumbs?: number) => {
        cache.current.forEach((crumbCache, i) => {
            if (crumbs !== undefined && i !== crumbs) return;
            for (const key in crumbCache.sceneViews) {
                if (sceneViewKeys === true || Object.keys(sceneViewKeys).some(sceneViewKey => crumbCache.sceneViews[key].ancestors.has(sceneViewKey))) delete crumbCache.sceneViews[key];
            }
        });
    };
    const markStale = (scope: string | true, {state, stateNavigator: {stateContext: {crumbs}}}: NavigationHandlerState) => {
        const stateKeys = [...crumbs.map(crumb => crumb.state.key), state.key];
        cache.current = stateKeys.map((stateKey, i) => (
            scope === true || stateKey === scope ? {stateKey, sceneViews: {}, stale: i < crumbs.length} : cache.current[i]
        ));
        invalidateListeners.current.forEach(listener => listener(stateNavigator.stateContext));
    };
    const filterPrefetches = (keep: (prefetch: any) => boolean) => {
        prefetches.current.forEach(crumbPrefetches => {
            crumbPrefetches.prefetches = crumbPrefetches.prefetches.filter(keep);
        });
    };
    const bundler = useContext(BundlerContext);
    const parentNavigationEvent = useContext(NavigationContext);
    const {fetchRSC: fetchServer, onHmrReload, setServerCallback, createServerReference} = bundler;
    const raiseNavigationEvent = useCallback((stateContext: StateContext = stateNavigator.stateContext, intercept: Intercept = {}, rscCache?: any) => {
        class AsyncStateNavigator extends StateNavigator {
            constructor() {
                super(stateNavigator, stateNavigator.historyManager);
                this.stateContext = stateContext;
                this.configure = stateNavigator.configure.bind(stateNavigator);
                this.onBeforeNavigate = stateNavigator.onBeforeNavigate.bind(stateNavigator);
                this.offBeforeNavigate = stateNavigator.offBeforeNavigate.bind(stateNavigator);
                this.onNavigate = stateNavigator.onNavigate.bind(stateNavigator);
                this.offNavigate = stateNavigator.offNavigate.bind(stateNavigator);
            }
            navigateLink(url: string, historyAction: 'add' | 'replace' | 'none' = 'add', history = false,
                suspendNavigation?: (stateContext: StateContext, resumeNavigation: () => void) => void,
                currentContext = this.stateContext, intercept: Intercept = {}) {
                if (!suspendNavigation)
                    suspendNavigation = (_stateContext, resumeNavigation) => resumeNavigation();
                let navigating = false;
                stateNavigator.navigateLink(url, historyAction, history, (stateContext, resumeNavigation) => {
                    suspendNavigation(stateContext, () => {
                        navigating = true;
                        const {state, oldState, oldUrl, crumbs} = stateContext;
                        const refresh = state === oldState && oldUrl?.split('crumb=').length - 1 === crumbs.length;
                        const committed = history && !intercept.cancelable;
                        const startTran = ((!committed || refresh) && startTransition) || ((transition) => transition());
                        intercept.title = typeof document !== 'undefined' && fetchServer ? document.title : null;
                        if (typeof window !== 'undefined' && fetchServer && window.navigation?.currentEntry) window.navigation.updateCurrentEntry({state: {...window.navigation.currentEntry.getState(), scrollY: window.scrollY}});
                        intercept.resume = resumeNavigation;
                        if (committed) {
                            ignoreNavigate.current = true;
                            try {
                                resumeNavigation();
                            } finally {
                                ignoreNavigate.current = false;
                            }
                            if (stateNavigator.stateContext !== stateContext) return;
                        }
                        startTran(() => {
                            raiseNavigationEvent(stateContext, intercept, this.stateContext['rscCache']);
                        });
                    })
                }, currentContext);
                if (!navigating) intercept?.commit?.();
            }
        }
        const asyncNavigator = new AsyncStateNavigator()
        const {url, oldState, state, data, oldData, asyncData, historyAction, history, crumbs, oldUrl} = asyncNavigator.stateContext;
        const refresh = state === oldState && oldUrl?.split('crumb=').length - 1 === crumbs.length;
        const prime = () => {
            const primeSceneViews = (sceneViews: any, oldSceneViews: any) => {
                const children = {};
                for (const sceneViewKey in sceneViews) (children[sceneViews[sceneViewKey].parent] ||= []).push(sceneViewKey);
                const fetching = (sceneViewKey: string) => {
                    const {keys: refetch} = sceneViews[sceneViewKey];
                    if (ignoreCache || !oldSceneViews[sceneViewKey]) return true;
                    if (!refetch) return true;
                    if (refetch.state && state !== oldState) return true;
                    for(let i = 0; i < refetch.data.length; i++) {
                        if (data[refetch.data[i]] !== oldData[refetch.data[i]]) return true;
                    }
                    return false;
                };
                const rscFetching = {};
                const primeChildren = (parent: string) => {
                    for (const sceneViewKey of children[parent] || []) {
                        if (fetching(sceneViewKey)) rscFetching[sceneViewKey] = false;
                        else primeChildren(sceneViewKey);
                    }
                };
                primeChildren(null);
                return rscFetching;
            };
            const {sceneViews} = intercept;
            if (history && sceneViews && window.NavigationPrecommitController)
                return primeSceneViews(sceneViews, window.navigation.currentEntry.getState()?.['sceneViews'] || {});
            const rscSceneViews = committedEvent.current?.rscSceneViews;
            return primeSceneViews(getActive(rscSceneViews, state.key), getActive(rscSceneViews, oldState?.key));
        };
        const stale = cache.current[crumbs.length]?.stale && cache.current[crumbs.length].stateKey === state.key;
        const ignoreCache = !!rscCache || stale;
        const rscFetching = oldUrl && !refresh ? prime() : undefined;
        const nextNavigationEvent = {data: {oldState, state, data, asyncData, stateNavigator: asyncNavigator, rscCache, ignoreCache, rscFetching, hasUAVisualTransition: intercept.hasUAVisualTransition}, stateNavigator, intercept};
        setNavigationEvent(nextNavigationEvent);
        if (intercept.resume && refresh) setNextNavigationEvent(nextNavigationEvent);
        if (typeof window !== 'undefined' && intercept.resume && window.NavigationPrecommitController && fetchServer && historyAction !== 'none' && !history && (!intercept.commit || intercept.controller)) {
            if (!intercept.controller) {
                window.navigation.addEventListener('navigate', e => {
                    if (e.info?.stateContext !== asyncNavigator.stateContext) return;
                    e.intercept({
                        focusReset: 'manual',
                        scroll: 'manual',
                        async precommitHandler(controller) {
                            return new Promise((resolve, reject) => {
                                intercept.commit = resolve;
                                intercept.signal = e.signal;
                                if (e.navigationType !== 'traverse') intercept.controller = controller;
                                e.signal.addEventListener('abort', () => {
                                    reject(e.signal.reason)
                                    setTransitionAborted({});
                                });
                            });
                        }
                    });
                }, {once: true});
            }
            const res = stateNavigator.historyManager.navigate(url, historyAction === 'replace', intercept.controller, asyncNavigator.stateContext);
            res?.committed.catch((e) => {
                if (!intercept?.signal?.aborted) throw e;
            });
        }
        return nextNavigationEvent;
    }, [stateNavigator, fetchServer]);
    const hydrating = useSyncExternalStore?.(useCallback(() => () => {}, []), () => false, () => true) ?? false;
    if (!navigationEvent) {
        const {data} = raiseNavigationEvent();
        if (hydrating && bundler.fetchRSC) bundler['hydrating'] = true;
        if (hydrating || bundler['hydrating']) data['hydrating'] = true;
        const {url} = data.stateNavigator.stateContext;
        const rscCaches = (parentNavigationEvent.state ? (parentNavigationEvent['rscCache'] ||= {}) : bundler.fetchRSC ? bundler : {})['rscCaches'] ||= {};
        if (rscCaches[url]) data.rscCache = rscCaches[url];
        else rscCaches[url] = data.rscCache ||= {};
    }
    useEffect(() => {
        if (!parentNavigationEvent.state) {
            delete bundler['rscCaches'];
            delete bundler['hydrating'];
        }
    }, [bundler, parentNavigationEvent]);
    const primeRefetch = (sceneViewKeys: Record<string, boolean> | true = true) => {
        if (sceneViewKeys !== true) return Object.keys(sceneViewKeys).reduce((rscFetching, sceneViewKey) => ({...rscFetching, [sceneViewKey]: false}), {});
        const {state: {key}, rscSceneViews} = navigationEvent.data;
        return Object.keys(getRoots(getShown(rscSceneViews, key))).reduce((rscFetching, rootKey) => ({...rscFetching, [rootKey]: false}), {});
    };
    const fetchRSC = useCallback(async (sceneViews: Record<string, any>, action: (...args: any[]) => any = null, args: any[] = null, navigationEventData: NavigationHandlerState = nextNavigationEvent.data) => {
        const sceneViewKeys = Object.keys(sceneViews);
        const current = navigationEventData === nextNavigationEvent.data;
        const currentStateContext = nextNavigationEvent.stateNavigator.stateContext;
        const {stateContext: nextStateContext, historyManager} = navigationEventData.stateNavigator
        const {url, oldUrl, nextCrumb} = nextStateContext;
        const crumbCache = cache.current[nextStateContext.crumbs.length];
        if (!current && crumbCache?.stateKey === navigationEventData.state.key) crumbCache.stale = false;
        const reqViews: Record<string, any> = !action ? {} : getShown(navigationEvent.data.rscSceneViews, navigationEvent.data.state.key);
        for (const sceneViewKey of sceneViewKeys) reqViews[sceneViewKey] = {...reqViews[sceneViewKey], view: sceneViews[sceneViewKey], render: true};
        const res = await fetchServer(historyManager.getHref(nextCrumb.crumblessUrl), {
            body: {url, oldUrl, sceneViews: reqViews, rootViews: getRoots(committedEvent.current?.rscSceneViews), action, args},
            signal: current ? nextNavigationEvent.intercept?.signal : undefined
        });
        if (!current) return res.sceneViews;
        const {stateContext: actualStateContext} = nextNavigationEvent.stateNavigator;
        if (actualStateContext !== currentStateContext && actualStateContext !== nextStateContext)
            return !action ? new Promise(() => {}) : res.data;
        const {state: {key}, stateNavigator: {stateContext: {crumbs}}} = nextNavigationEvent.data;
        const invalidate: string[] = res.invalidate || [];
        const resViewKeys = Object.keys(res.sceneViews || {});
        const invalidated = !!action && !res.url && !!resViewKeys.length && resViewKeys.reduce((keys, sceneViewKey) => ({...keys, [sceneViewKey]: true}), {});
        if (invalidated || invalidate.length) {
            if (invalidated) expireCache(invalidated, crumbs.length);
            for (const scope of invalidate) markStale(scope, nextNavigationEvent.data);
            filterPrefetches(prefetch => (
                invalidate.indexOf(prefetch.stateKey) === -1 && (!invalidated || prefetch.stateKey !== key)
            ));
        }
        if (res.url) {
            nextNavigationEvent.data.stateNavigator.stateContext['rscCache'] = res.sceneViews;
            nextNavigationEvent.data.stateNavigator.navigateLink(res.url, res.historyAction, false, undefined, stateNavigator.stateContext, nextNavigationEvent.intercept);
        } else if (invalidated) {
            startTransition(() => {
                setNavigationEvent({data: {...nextNavigationEvent.data, ignoreCache: invalidated, rscCache: res.sceneViews, rscFetching: undefined, rscFetch: undefined, rscSceneViews: undefined}, stateNavigator: nextNavigationEvent.stateNavigator});
            });
        }
        return !action ? !res.url ? res.sceneViews : new Promise(() => {}) : res.data;
    }, [stateNavigator, navigationEvent, nextNavigationEvent, fetchServer]);
    const serverCallback = useRef(fetchRSC);
    useLayoutEffect(() => { serverCallback.current = fetchRSC; });
    useLayoutEffect(() => { committedEvent.current = navigationEvent.data; }, [navigationEvent]);
    const makePrimary = () => setServerCallback?.((action: string, args: any[]) => serverCallback.current({}, createServerReference(action), args));
    useLayoutEffect(() => {
        if (!parentNavigationEvent.state) makePrimary();
    }, [setServerCallback, createServerReference, parentNavigationEvent]);
    const refetchControl = useMemo(() => ({
        makePrimary,
        invalidator: (scope: string | string[], navigationEventData: NavigationHandlerState) => {
            let invalidated: Record<string, boolean> | true = true;
            if (Array.isArray(scope)) {
                const rscSceneViews = getShown(navigationEventData.rscSceneViews, navigationEventData.state.key);
                const children = {};
                for (const sceneViewKey in rscSceneViews) (children[rscSceneViews[sceneViewKey].parent] ||= []).push(sceneViewKey);
                invalidated = {};
                const matchChildren = (parent: string) => {
                    for (const sceneViewKey of children[parent] || []) {
                        const {keys} = rscSceneViews[sceneViewKey];
                        if (!keys || scope.some(key => keys.data.indexOf(key) !== -1)) invalidated[sceneViewKey] = true;
                        else matchChildren(sceneViewKey);
                    }
                };
                matchChildren(null);
                if (!Object.keys(invalidated).length) return;
            }
            if (typeof scope === 'string') {
                filterPrefetches(prefetch => prefetch.stateKey !== scope);
                markStale(scope, navigationEvent.data);
                if (scope !== navigationEvent.data.state.key) return;
            } else {
                expireCache(invalidated, navigationEventData.stateNavigator.stateContext.crumbs.length);
                filterPrefetches(prefetch => prefetch.stateKey !== navigationEventData.state.key);
                if (navigationEventData !== navigationEvent.data) return;
            }
            startTransition(() => {
                setNavigationEvent({data: {...navigationEvent.data, ignoreCache: invalidated, rscCache: undefined, rscFetching: primeRefetch(invalidated), rscFetch: undefined, rscSceneViews: undefined}, stateNavigator: navigationEvent.stateNavigator});
            });
        },
        trackSceneView: ({key: sceneViewKey, view}: {key: string, view?: any}, sceneView: {parent: string, keys?: any, active: string | string[]}, navigationEventData: NavigationHandlerState) => {
            const rscSceneViews = navigationEventData.rscSceneViews ||= {};
            const {parent, keys, active} = {...rscSceneViews[sceneViewKey], ...sceneView};
            rscSceneViews[sceneViewKey] = {parent, keys, active, view};
            if (keys === undefined || !getShow(active, navigationEventData.state?.key)) return;
            if (typeof window === 'undefined' || !window.navigation?.currentEntry) return;
            if (navigationEventData !== navigationEvent.data || navigationEvent.intercept?.resume) return;
            if (navigationEventData.stateNavigator.stateContext.historyAction === 'none') return;
            const state = window.navigation.currentEntry.getState() || {};
            window.navigation.updateCurrentEntry({state: {...state, sceneViews: {...state['sceneViews'], [sceneViewKey]: {parent, keys}}}});
        },
        onInvalidate: (listener: (stateContext: StateContext) => void) => {
            invalidateListeners.current.add(listener);
            return () => invalidateListeners.current.delete(listener);
        },
        isStale: (crumb: number, stateKey: string) => !!cache.current[crumb]?.stale && cache.current[crumb].stateKey === stateKey,
        deserialize: async (sceneView: {key: string, view?: any}, navigationEventData: NavigationHandlerState, action: (...args: any[]) => any = null, args: any[] = null) => {
            if (action) return fetchRSC({}, action, args);
            const {key: sceneViewKey, view} = sceneView;
            const {state, data, stateNavigator: {stateContext: {oldUrl}}} = navigationEventData;
            const prefetch = prefetches.current[oldUrl?.split('crumb=').length - 1]?.prefetches.find(({stateKey, navigationData, ready}) => (
                ready && stateKey === state.key
                && Object.keys(navigationData).length === Object.keys(data).length
                && Object.keys(navigationData).every(key => LinkUtility.areEqual(navigationData[key], data[key]))
            ));
            if (prefetch) {
                const sceneView = await prefetch.getItem(sceneViewKey);
                if (sceneView) return sceneView;
                return (await fetchRSC({[sceneViewKey]: view}, null, null, navigationEventData))[sceneViewKey];
            }
            if (!navigationEventData.rscFetch) {
                let resolve: (sceneViews: Record<string, any>) => void;
                const promise = new Promise<Record<string, any>>(res => resolve = res);
                navigationEventData.rscFetch = {reqViews: {}, resolve, resViews: promise.then(sceneViews => fetchRSC(sceneViews, null, null, navigationEventData))};
            }
            const {rscFetch} = navigationEventData;
            rscFetch.reqViews[sceneViewKey] = view;
            const resViews = await rscFetch.resViews;
            return resViews[sceneViewKey];
        },
        getCache: (sceneViewKey: string, navigationEvent: any, cacheable: boolean) => {
            const {state, oldState, stateNavigator: {stateContext: {oldUrl, crumbs}}} = nextNavigationEvent.data;
            const refresh = state === oldState && oldUrl?.split('crumb=').length - 1 === crumbs.length;
            const {data: navigationData, stateNavigator: {stateContext: navigationContext}} = navigationEvent;
            return cacheable && refresh && [...(cache.current[navigationContext.crumbs.length]?.sceneViews[sceneViewKey]?.entries || [])].reverse().find(entry => (
                entry.navigationData
                && Object.keys(entry.navigationData).every(key => LinkUtility.areEqual(entry.navigationData[key], navigationData[key]))
            ))?.sceneView;
        },
        setCache: (sceneViewKey: string, navigationEvent: any, navigationData: any, sceneView: any, ancestors: string[]) => {
            const crumbCache = cache.current[navigationEvent.stateNavigator.stateContext.crumbs.length];
            if (crumbCache?.stateKey !== navigationEvent.state.key) return;
            const {entries = []} = crumbCache.sceneViews[sceneViewKey] || {};
            const matches = entry => (
                entry.navigationData
                && Object.keys(entry.navigationData).every(key => LinkUtility.areEqual(entry.navigationData[key], navigationData[key]))
            );
            crumbCache.sceneViews[sceneViewKey] = {ancestors: new Set(ancestors), entries: [...entries.filter(entry => !matches(entry)), {navigationData, sceneView}]};
        },
        prefetcher: async (url: string, navigationEventData: NavigationHandlerState) => {
            const {state: {key: stateKey}, data: navigationData} = stateNavigator.parseLink(url);
            const crumbs = navigationEventData.stateNavigator.stateContext.crumbs.length;
            const crumbPrefetches = prefetches.current[crumbs];
            if (crumbPrefetches?.stateKey !== navigationEventData.state.key) return;
            if (crumbPrefetches.prefetches.some(prefetch => (
                prefetch.stateKey === stateKey
                && Object.keys(prefetch.navigationData).length === Object.keys(navigationData).length
                && Object.keys(prefetch.navigationData).every(key => LinkUtility.areEqual(prefetch.navigationData[key], navigationData[key]))
            ))) return;
            const items = {}, resolvers = {}, rejecters = {};
            let done = false;
            const getItem = (key: string) => items[key] ||= done ? Promise.resolve() : new Promise((res, rej) => {
                resolvers[key] = res;
                rejecters[key] = rej;
            });
            const prefetch = {stateKey, navigationData, getItem, ready: false};
            crumbPrefetches.prefetches.push(prefetch);
            try {
                const crumblessUrl = stateNavigator.fluent().navigate(stateKey, navigationData).url;
                const {flattenedSceneViews} = await fetchServer(stateNavigator.historyManager.getHref(crumblessUrl), {
                    body: {url: crumblessUrl, rootViews: getRoots(navigationEvent.data.rscSceneViews), prefetch: true}
                });
                if (!flattenedSceneViews) {
                    filterPrefetches(item => item !== prefetch);
                    return;
                }
                prefetch.ready = true;
                for await (const {key, content: sceneView, ancestors} of flattenedSceneViews) {
                    getItem(key);
                    resolvers[key](sceneView);
                    if (prefetches.current[crumbs] !== crumbPrefetches || crumbPrefetches.prefetches.indexOf(prefetch) === -1 || stateKey !== navigationEventData.state.key) continue;
                    const crumbCache = cache.current[crumbs];
                    const {entries = []} = crumbCache.sceneViews[key] || {};
                    const entry = {navigationData: null, sceneView};
                    crumbCache.sceneViews[key] = {ancestors: new Set(ancestors), entries: [...entries, entry]};
                    sceneView.props.keys.then(({data: keys}) => {
                        entry.navigationData = {};
                        for (const key of keys) entry.navigationData[key] = navigationData[key];
                    }, () => {});
                }
                done = true;
                for (const key in resolvers) resolvers[key]();
            } catch (e) {
                filterPrefetches(item => item !== prefetch);
                for (const key in rejecters) rejecters[key](e);
            }
        },
        trigger: (navigationEventData: NavigationHandlerState) => {
            if (navigationEventData !== nextNavigationEvent.data || navigationEvent === nextNavigationEvent) {
                const fetching = navigationEventData['rscFetching'];
                const startFetch = Object.keys(fetching).every(key => fetching[key]);
                const {rscFetch} = navigationEventData;
                if (!rscFetch) return;
                const send = () => {
                    rscFetch.resolve(rscFetch.reqViews);
                    navigationEventData.rscFetch = undefined;
                };
                clearTimeout(rscFetch.timeout);
                if (startFetch) send();
                else rscFetch.timeout = setTimeout(() => {
                    for (const key in fetching) fetching[key] = true;
                    send();
                }, 100);
            }
        },
    }), [navigationEvent, nextNavigationEvent, fetchRSC]);
    useEffect(() => {
        const onNavigate = () => {
            if (!ignoreNavigate.current && navigationEvent.stateNavigator === stateNavigator && navigationEvent.data.stateNavigator.stateContext !== stateNavigator.stateContext)
                raiseNavigationEvent();
        };
        stateNavigator.onNavigate(onNavigate);
        return () => stateNavigator.offNavigate(onNavigate);
    }, [stateNavigator, navigationEvent, raiseNavigationEvent]);
    React.useInsertionEffect?.(() => {
        const commit = navigationEvent.intercept?.commit;
        const {state, stateNavigator: {stateContext: {crumbs}}} = navigationEvent.data;
        if (!isPending && navigationEvent.intercept && state) {
            const stateKeys = [...crumbs.map(crumb => crumb.state.key), state.key];
            cache.current = stateKeys.map((stateKey, i) => cache.current[i]?.stateKey === stateKey ? cache.current[i] : {stateKey, sceneViews: {}, stale: false});
            cache.current[crumbs.length].stale = false;
            prefetches.current = stateKeys.map((stateKey, i) => prefetches.current[i]?.stateKey === stateKey ? prefetches.current[i] : {stateKey, prefetches: []});
        }
        if (!isPending && commit) {
            commit();
            const oldTitle = navigationEvent.intercept?.title;
            if (typeof document !== 'undefined' && oldTitle) {
                const titleElement = document.createElement('title');
                titleElement.textContent = oldTitle;
                document.head.prepend(titleElement);
                window.navigation?.addEventListener('navigatesuccess', () => titleElement.remove(), {once: true});
            }
        }
    }, [isPending, navigationEvent]);
    useLayoutEffect(() => {
        const {commit, scrollY} = navigationEvent.intercept || {};
        if (isPending || !commit || !window.NavigationPrecommitController) return;
        const {state, oldState, crumbs, oldUrl} = navigationEvent.data.stateNavigator.stateContext;
        if (state === oldState && oldUrl?.split('crumb=').length - 1 === crumbs.length) return;
        window.scrollTo(0, scrollY || 0);
    }, [isPending, navigationEvent]);
    useEffect(() => {
        if (!isPending) {
            const oldTitle = navigationEvent.intercept?.title;
            let titleElement: HTMLTitleElement;
            if (typeof document !== 'undefined' && oldTitle) {
                titleElement = document.createElement('title');
                titleElement.textContent = oldTitle;
                document.head.prepend(titleElement);
            }
            if (typeof window !== 'undefined' && window.navigation?.transition) {
                const state = {...window.navigation.currentEntry.getState()};
                window.history.replaceState({...window.history.state}, null);
                window.navigation.updateCurrentEntry({state});
            }
            navigationEvent.intercept?.resume?.();
            titleElement?.remove();
            navigationEvent.intercept = {};
            const {state, stateNavigator: {stateContext: {historyAction}}} = navigationEvent.data;
            const rscSceneViews = getShown(navigationEvent.data.rscSceneViews, state?.key);
            if (typeof window !== 'undefined' && window.navigation?.currentEntry && Object.keys(rscSceneViews).length && historyAction !== 'none') {
                const state = window.navigation.currentEntry.getState() || {};
                const sceneViews = {...state['sceneViews']};
                for (const sceneViewKey in rscSceneViews) sceneViews[sceneViewKey] = {parent: rscSceneViews[sceneViewKey].parent, keys: rscSceneViews[sceneViewKey].keys};
                window.navigation.updateCurrentEntry({state: {...state, sceneViews}});
            }
        }
    }, [isPending, navigationEvent]);
    useEffect(() => {
        if (typeof window === 'undefined' || !fetchServer || !window.navigation) return;
        stateNavigator.historyManager.interceptHistory((navigationLink: string, {signal, hasUAVisualTransition, destination, cancelable}: NavigateEvent) => (
            new Promise((resolve, reject) => {
                const {sceneViews, scrollY} = destination.getState() as any || {};
                const intercept = {commit: resolve, signal, hasUAVisualTransition, sceneViews, scrollY, cancelable: cancelable && !!window.NavigationPrecommitController};
                navigationEvent.data.stateNavigator.navigateLink(navigationLink, undefined, true, undefined, undefined, intercept);
                signal.addEventListener('abort', () => {
                    reject(signal.reason);
                    setTransitionAborted({});
                });
            })
        ));
    }, [navigationEvent, stateNavigator.historyManager, fetchServer])
    useEffect(() => {
        const {stateNavigator: oldStateNavigator} = navigationEvent;
        if (stateNavigator !== oldStateNavigator) {
            if (oldStateNavigator.historyManager !== stateNavigator.historyManager)
                oldStateNavigator.historyManager.stop();
            raiseNavigationEvent(undefined, undefined, {});
        }
    }, [navigationEvent, stateNavigator]);
    useEffect(() => {
        const offHmrReload = onHmrReload?.(() => {
            markStale(true, navigationEvent.data);
            filterPrefetches(() => false);
            startTransition(() => {
                setNavigationEvent({data: {...navigationEvent.data, ignoreCache: true, rscCache: undefined, rscFetching: primeRefetch(), rscFetch: undefined, rscSceneViews: undefined}, stateNavigator: navigationEvent.stateNavigator});
            });
        });
        return offHmrReload;
    }, [navigationEvent, onHmrReload]);
    const sceneViewContext = useMemo(() => ({ancestors: [], fetchingFn: () => false, errorFallback}), [errorFallback]);
    return (
        <NavigationContext.Provider value={nextNavigationEvent?.data}>
            <TransitionContext.Provider value={navigationTransition}>
                <RefetchContext.Provider value={refetchControl}>
                    <SceneViewContext.Provider value={sceneViewContext}>
                        {children}
                    </SceneViewContext.Provider>
                </RefetchContext.Provider>
            </TransitionContext.Provider>
        </NavigationContext.Provider>
    )
}
export default NavigationHandler;
