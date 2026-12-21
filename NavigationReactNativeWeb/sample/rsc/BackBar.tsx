'use client';
import { Platform } from 'react-native';
import { useNavigationEvent } from 'navigation-react';
import { NavigationBar } from 'navigation-react-native';

const BackBar = ({title}: {title: string}) => {
  const {stateNavigator} = useNavigationEvent();
  return (
    <NavigationBar
      title={title}
      navigationImage={require('./arrow.png')}
      barTintColor="#fff"
      tintColor={Platform.OS !== 'ios' ? 'deepskyblue' : undefined}
      {...{navigationHref: stateNavigator.historyManager.getHref(stateNavigator.getNavigationBackLink(1))}}
      onNavigationPress={() => stateNavigator.navigateBack(1)} />
  );
};

export default BackBar;
