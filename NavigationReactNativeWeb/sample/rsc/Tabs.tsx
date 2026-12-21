'use client';
import { ReactNode, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { StateNavigator } from 'navigation';
import { NavigationHandler, useNavigationEvent } from 'navigation-react';
import { NavigationStack, Scene, NavigationBar, TabBar, TabBarItem, SceneTitle, useNavigated } from 'navigation-react-native';
import Home from './Home';
import Notifications from './Notifications';
import Tweet from './Tweet';
import Timeline from './Timeline';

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
  if (typeof window !== 'undefined') (window as any).__nav = stateNavigator;
  const tabs: any = {home: 0, notifications: 1};
  const [tab, setTab] = useState(tabs[data.tab]);
  const getHref = (link: string) => stateNavigator.historyManager.getHref(link);
  useNavigated(() => {
    if (Platform.OS === 'web') setTab(tabs[data.tab]);
  });
  return (
    <>
      <SceneTitle>{!tabs[data.tab] ? 'Home' : 'Notifications'}</SceneTitle>
      <NavigationBar hidden={true} />
      <TabBar
        tab={tab}
        primary={true}
        bottomTabs={true}
        barTintColor="#fff"
        selectedTintColor="deepskyblue"
        onChangeTab={(selectedTab) => {
          if (Platform.OS === 'web') {
            if (selectedTab === 1)
              stateNavigator.refresh({tab: 'notifications'});
            else
              history.back();
          } else {
            setTab(selectedTab);
          }
        }}>
        <TabBarItem
          title="Home"
          image={require('./home.png')}
          href={getHref(stateNavigator.getRefreshLink({tab: 'home'}))}>
          {Platform.OS === 'ios'
            ? (<NavigationHandler stateNavigator={homeNavigator}>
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
            ? (<NavigationHandler stateNavigator={notificationsNavigator}>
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
