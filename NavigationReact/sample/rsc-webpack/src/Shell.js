'use client';
import * as React from 'react';
import { useEffect, useMemo, useRef } from 'react';
import { NavigationHandler } from 'navigation-react';
import createStateNavigator from './stateNavigator.js';

const Shell = ({url, errorFallback, children}) => {
  const oldStateNavigator = useRef(null);
  const stateNavigator = useMemo(() => {
    const stateNavigator = createStateNavigator();
    const old = oldStateNavigator.current;
    if (!old) {
      stateNavigator.navigateLink(url, 'replace');
    } else {
      const navigateLink = (link, historyAction) => {
        try {
          stateNavigator.navigateLink(link, historyAction);
        } catch {
          const {state, data, crumbs} = old.parseLink(link);
          let fluentNavigator = stateNavigator.fluent();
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
      {children}
    </NavigationHandler>
  );
};

export default Shell;
