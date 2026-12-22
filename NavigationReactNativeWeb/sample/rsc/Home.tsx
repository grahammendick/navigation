'use server';
import { NavigationBar, CoordinatorLayout } from 'navigation-react-native';
import Tweets from './Tweets';
import { getHome } from './data';

const Home = async () => {
  const tweets = await getHome();
  return (
    <CoordinatorLayout>
      <NavigationBar title="Home" barTintColor="#fff" />
      <Tweets tweets={tweets} />
    </CoordinatorLayout>
  );
};

export default Home;
