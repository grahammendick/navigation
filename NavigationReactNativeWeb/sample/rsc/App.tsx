import { NavigationStack, Scene } from 'navigation-react-native';
import Shell from './Shell';
import Home from './Home';
import Tweet from './Tweet';
import Timeline from './Timeline';

export default function App() {
  return (
    <Shell>
      <NavigationStack>
        <Scene stateKey="home" client={false}>
          <Home />
        </Scene>
        <Scene stateKey="tweet" client={false}>
          <Tweet />
        </Scene>
        <Scene stateKey="timeline" client={false}>
          <Timeline />
        </Scene>
      </NavigationStack>
    </Shell>
  );
}
