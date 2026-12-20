'use client';
import { ReactNode } from 'react';
import { Pressable } from 'react-native';
import { useNavigationEvent } from 'navigation-react';

const Link = ({stateKey, navigationData, children}: {stateKey?: string, navigationData?: any, children: ReactNode}) => {
  const {data, stateNavigator} = useNavigationEvent();
  const link = stateKey
    ? stateNavigator.getNavigationLink(stateKey, navigationData)
    : stateNavigator.getRefreshLink({...data, ...navigationData});
  return (
    <Pressable
      role="link"
      {...{href: stateNavigator.historyManager.getHref(link)}}
      onPress={(e: any) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        stateNavigator.navigateLink(link);
      }}>
      {children}
    </Pressable>
  );
};

export default Link;
