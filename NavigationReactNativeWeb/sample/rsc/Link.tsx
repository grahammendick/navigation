'use client';
import { ReactNode } from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import { useNavigationEvent } from 'navigation-react';

const Link = ({stateKey, navigationData, style, children}: {stateKey?: string, navigationData?: any, style?: StyleProp<ViewStyle>, children: ReactNode}) => {
  const {data, stateNavigator} = useNavigationEvent();
  const link = stateKey
    ? stateNavigator.getNavigationLink(stateKey, navigationData)
    : stateNavigator.getRefreshLink({...data, ...navigationData});
  return (
    <Pressable
      role="link"
      style={style}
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
