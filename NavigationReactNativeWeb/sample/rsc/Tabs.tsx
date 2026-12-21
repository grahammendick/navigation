'use client';
import { ReactNode, useState } from 'react';
import { Platform } from 'react-native';
import { useNavigationEvent } from 'navigation-react';
import { NavigationBar, TabBar, TabBarItem, useNavigated } from 'navigation-react-native';

const Tabs = ({home, notifications, follows}: {home: ReactNode, notifications: ReactNode, follows: number}) => {
  const [notified, setNotified] = useState(false);
  const {stateNavigator, data} = useNavigationEvent();
  const tabs: any = {home: 0, notifications: 1};
  const [tab, setTab] = useState(tabs[data.tab]);
  const getHref = (link: string) => stateNavigator.historyManager.getHref(link);
  useNavigated(() => {
    if (Platform.OS === 'web') {
      document.title = !tabs[data.tab] ? 'Home' : 'Notifications';
      setTab(tabs[data.tab]);
    }
  });
  return (
    <>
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
          {...{href: getHref(stateNavigator.getRefreshLink({tab: 'home'}))}}>
          {home}
        </TabBarItem>
        <TabBarItem
          title="Notifications"
          image={require('./notifications.png')}
          {...{href: getHref(stateNavigator.getRefreshLink({tab: 'notifications'}))}}
          badge={!notified ? '' + follows : undefined}
          onPress={() => {setNotified(true)}}>
          {notifications}
        </TabBarItem>
      </TabBar>
    </>
  );
};

export default Tabs;
