'use client';
import { ReactNode, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { StateNavigator } from 'navigation';
import { NavigationHandler, useNavigationEvent } from 'navigation-react';
import { NavigationStack, Scene, NavigationBar, TabBar, TabBarItem, SceneTitle } from 'navigation-react-native';
import Home from './Home';
import Notifications from './Notifications';
import Tweet from './Tweet';
import Timeline from './Timeline';
import ErrorFallback from './ErrorFallback';

const useStateNavigator = () => {
  const {stateNavigator} = useNavigationEvent();
  return useMemo(() => {
    const navigator = new StateNavigator(stateNavigator);
    navigator.historyManager.disabled = true;
    navigator.historyManager.stop();
    return navigator;
  }, []);
};

const Tabs = ({home, notifications, follows}: {home: ReactNode, notifications: ReactNode, follows: number}) => {
  const [notified, setNotified] = useState(false);
  const homeNavigator = useStateNavigator();
  const notificationsNavigator = useStateNavigator();
  const {stateNavigator, data} = useNavigationEvent();
  const tabs: any = {home: 0, notifications: 1};
  const getHref = (link: string) => stateNavigator.historyManager.getHref(link);
  return (
    <>
      <SceneTitle>{!tabs[data.tab] ? 'Home' : 'Notifications'}</SceneTitle>
      <NavigationBar hidden={true} />
      <TabBar
        tab={tabs[data.tab]}
        primary={true}
        bottomTabs={true}
        barTintColor="#fff"
        selectedTintColor="deepskyblue"
        onChangeTab={(selectedTab) => stateNavigator.refresh({tab: selectedTab ? 'notifications' : 'home'}, 'replace')}>
        <TabBarItem
          title="Home"
          image={require('./home.png')}
          href={getHref(stateNavigator.getRefreshLink({tab: 'home'}))}>
          {Platform.OS === 'ios'
            ? (<NavigationHandler stateNavigator={homeNavigator} errorFallback={ErrorFallback}>
                <NavigationStack>
                  <Scene stateKey="home" client={false}><Home /></Scene>
                  <Scene stateKey="tweet" client={false}><Tweet /></Scene>
                  <Scene stateKey="timeline" client={false}><Timeline /></Scene>
                </NavigationStack>
              </NavigationHandler>)
            : home}
        </TabBarItem>
        <TabBarItem
          title="Notifications"
          image={require('./notifications.png')}
          href={getHref(stateNavigator.getRefreshLink({tab: 'notifications'}))}
          badge={!notified ? '' + follows : undefined}
          onPress={() => {setNotified(true)}}>
          {Platform.OS === 'ios'
            ? (<NavigationHandler stateNavigator={notificationsNavigator} errorFallback={ErrorFallback}>
                <NavigationStack>
                  <Scene stateKey="notifications" client={false}><Notifications /></Scene>
                  <Scene stateKey="tweet" client={false}><Tweet /></Scene>
                  <Scene stateKey="timeline" client={false}><Timeline /></Scene>
                </NavigationStack>
              </NavigationHandler>)
            : notifications}
        </TabBarItem>
      </TabBar>
    </>
  );
};

export default Tabs;
