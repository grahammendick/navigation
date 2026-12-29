import { NavigationStack, Scene } from 'navigation-react-native';
import Shell from './Shell';
import ErrorFallback from './ErrorFallback';
import People from './People';
import Person from './Person';

export default function App() {
  return (
    <Shell errorFallback={ErrorFallback}>
      <NavigationStack>
        <Scene stateKey="people" client={false}>
          <People />
        </Scene>
        <Scene stateKey="person" client={false}>
          <Person />
        </Scene>
      </NavigationStack>
    </Shell>
  );
}
