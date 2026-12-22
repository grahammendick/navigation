'use server';
import Tabs from './Tabs';
import Home from './Home';
import Notifications from './Notifications';
import { getFollows } from './data';

const TabsScene = async () => {
  const follows = await getFollows();
  const ios = process.env.EXPO_OS === 'ios';
  return <Tabs home={!ios && <Home />} notifications={!ios && <Notifications />} follows={follows.length} />;
};

export default TabsScene;
