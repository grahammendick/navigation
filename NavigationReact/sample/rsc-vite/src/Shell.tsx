'use client';
import { useEffect, useMemo, useRef } from 'react';
import type { StateNavigator, FluentNavigator } from 'navigation';
import { NavigationHandler, SceneView } from 'navigation-react';
import ClientBoom from './ClientBoom';
import createStateNavigator from './stateNavigator';

const Shell = ({url, errorFallback, children}: {url: string, errorFallback: any, children: any}) => {
  const oldStateNavigator = useRef<StateNavigator>(null);
  const stateNavigator = useMemo(() => {
    const stateNavigator = createStateNavigator();
    const old = oldStateNavigator.current;
    if (!old) {
      stateNavigator.navigateLink(url, 'replace');
    } else {
      const navigateLink = (link: string, historyAction: 'none' | 'replace') => {
        try {
          stateNavigator.navigateLink(link, historyAction);
        } catch {
          const {state, data, crumbs} = old.parseLink(link);
          let fluentNavigator: FluentNavigator = stateNavigator.fluent();
          for (const crumb of crumbs)
            fluentNavigator = fluentNavigator.navigate(crumb.state.key, crumb.data);
          stateNavigator.navigateLink(fluentNavigator.navigate(state.key, data).url, historyAction);
        }
      };
      const {url: oldUrl, oldUrl: oldOldUrl} = old.stateContext;
      if (oldOldUrl) navigateLink(oldOldUrl, 'none');
      navigateLink(oldUrl, 'replace');
    }
    return stateNavigator;
  }, [createStateNavigator]);
  useEffect(() => {
    oldStateNavigator.current = stateNavigator;
  }, [stateNavigator]);
  return (
    <NavigationHandler stateNavigator={stateNavigator} errorFallback={errorFallback}>
      <SceneView active="person">
        <div>CLIENT ROOT</div>
        <ClientBoom id={3} />
        <SceneView active="person">
          <ClientBoom id={1} />
        </SceneView>
      </SceneView>
      {children}
    </NavigationHandler>
  );
};

export default Shell;
