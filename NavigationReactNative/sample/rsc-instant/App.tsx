import { Text } from 'react-native';
import { SceneView } from 'navigation-react';
import { NavigationStack, Scene } from 'navigation-react-native';
import Shell from './Shell';
import ErrorFallback from './ErrorFallback';
import People from './People';
import List from './List';
import Person from './Person';
import Name from './Name';
import Details from './Details';

export default function App() {
  return (
    <Shell errorFallback={ErrorFallback}>
      <NavigationStack>
        <Scene stateKey="people">
          <People>
            <SceneView name="people" client={false} fallback={<Text>loading...</Text>}>
              <List />
            </SceneView>
          </People>
        </Scene>
        <Scene stateKey="person" errorFallback={<Text>Person failed</Text>}>
          <Person>
            <SceneView name="header" client={false} fallback={null}>
              <Name />
            </SceneView>
            <SceneView name="person" client={false} fallback={<Text>loading...</Text>}>
              <Details />
            </SceneView>
          </Person>
        </Scene>
      </NavigationStack>
    </Shell>
  );
}
