import React from 'react';
import { StateNavigator } from 'navigation';
import NavigationHandler from './NavigationHandler.server.js';
import ServerSceneView from './SceneView.server.js';

const createServerNavigator = ({ stateNavigator, body, loadServerAction }: { stateNavigator: StateNavigator, body: any, loadServerAction?: (id: string) => Promise<any> }) => {
    const serverNavigator = new StateNavigator(stateNavigator, stateNavigator.historyManager);
    try {
        if (body.oldUrl) serverNavigator.navigateLink(body.oldUrl);
        if (body.url) serverNavigator.navigateLink(typeof body.url === 'function' ? body.url(serverNavigator.fluent()) : body.url);
    } catch (e) {
    }
    const stateContext = serverNavigator.stateContext;
    const render = async (app?: any) => {
        const { url, oldUrl } = body;
        if ((url && !stateContext.url) || (oldUrl && !stateContext.oldUrl)) throw new Error('Invalid navigation');
        if (app) {
            return (
                <NavigationHandler stateNavigator={serverNavigator}>
                    {app}
                </NavigationHandler>
            );
        }
        const { sceneViews = {}, rootViews, action, args, prefetch } = body;
        let data = null; let invalidate = [] as (string | false | null)[] | true;
        if (serverNavigator.stateContext === stateContext && action) {
            const serverAction = typeof action === 'string' ? await loadServerAction(action) : action;
            const scene = {
                stateNavigator: serverNavigator,
                invalidate: (scope?: boolean | string) => {
                    if (invalidate === true) return;
                    if (scope === true) invalidate = true;
                    else invalidate.push(scope === undefined ? null : scope);
                }
            };
            data = await serverAction.apply(null, url ? [...args, scene] : args);
        }
        if (!url) return { data };
        const { state } = serverNavigator.stateContext;
        const navigated = serverNavigator.stateContext !== stateContext;
        if (prefetch && navigated) return { flattenedSceneViews: null };
        const queue: {key: string, content: any}[] = [];
        let open = 0, wake: () => void = null;
        const notify = () => {
            wake?.();
            wake = null;
        };
        const flattenedSceneViews = prefetch ? {
            push(sceneView: {key: string, content: any}) {
                queue.push(sceneView);
                notify();
            },
            start() {
                open++;
            },
            finish() {
                open--;
                notify();
            },
            async *[Symbol.asyncIterator]() {
                while (true) {
                    while (queue.length) yield queue.shift();
                    if (open === 0) return;
                    await new Promise<void>(resolve => wake = resolve);
                }
            }
        } : null;
        const SceneView = ServerSceneView as any;
        const sceneInvalidated = invalidate === true || invalidate.indexOf(null) !== -1 || invalidate.indexOf(stateContext.state.key) !== -1;
        const viewInvalidated = invalidate !== true && invalidate.indexOf(false) !== -1;
        const activeViews = (navigated || sceneInvalidated || prefetch) ? Object.keys(rootViews).reduce((activeRoots, rootKey) => {
            const { active } = rootViews[rootKey];
            const show = active != null && (
                typeof active === 'string' ? state.key === active : active.indexOf(state.key) !== -1
            );
            if (show) activeRoots.push(rootKey);
            return activeRoots;
        }, [] as string[]) : ((!action || viewInvalidated) ? Object.keys(sceneViews) : []);
        return {
            data,
            invalidate,
            url: navigated ? serverNavigator.stateContext.url : null,
            historyAction: navigated ? serverNavigator.stateContext.historyAction : null,
            sceneViews: activeViews.reduce((SceneViews: any, activeKey: string) => {
                const Content = sceneViews[activeKey] ?? rootViews[activeKey].view;
                SceneViews[activeKey] = (
                    <NavigationHandler stateNavigator={serverNavigator} flattenedSceneViews={flattenedSceneViews}>
                        <SceneView fetching active={[state.key]} name={activeKey}><Content /></SceneView>
                    </NavigationHandler>
                );
                return SceneViews;
            }, {}),
            flattenedSceneViews
        };
    };
    return Object.assign(serverNavigator, { render });
};
export default createServerNavigator;
