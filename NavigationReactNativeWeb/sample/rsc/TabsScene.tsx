'use server';
import Tabs from './Tabs';
import Home from './Home';
import Notifications from './Notifications';
import { getFollows } from './data';

const TabsScene = async () => {
  const follows = await getFollows();
  return <Tabs home={<Home />} notifications={<Notifications />} follows={follows.length} />;
};

export default TabsScene;
