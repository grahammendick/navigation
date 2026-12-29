'use client';
import { Pressable, ScrollView, Text } from 'react-native';
import { NavigationBar } from 'navigation-react-native';
import { useNavigationEvent } from 'navigation-react';

const ErrorFallback = () => {
  const {data, stateNavigator} = useNavigationEvent();
  const link = stateNavigator.getRefreshLink({...data});
  return (
    <>
      <NavigationBar title="Error" barTintColor="#fff" />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.error}>
        <Text>Something went wrong</Text>
        <Pressable
          role="link"
          {...{href: stateNavigator.historyManager.getHref(link)}}
          onPress={(e: any) => {
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            stateNavigator.navigateLink(link, 'replace');
          }}>
          <Text>Try again</Text>
        </Pressable>
      </ScrollView>
    </>
  );
};

export default ErrorFallback;

const styles = {
  error: {
    padding: 10,
  },
} as const;
