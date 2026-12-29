import { NavigationStack, Scene } from 'navigation-react-native';
import Shell from './Shell';
import Error from './Error';
import TabsScene from './TabsScene';
import Tweet from './Tweet';
import Timeline from './Timeline';

export default function App() {
  return (
    <Shell errorFallback={Error}>
      <NavigationStack>
        <Scene stateKey="tabs" client={false}>
          <TabsScene />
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
