import { NavigationStack, Scene } from 'navigation-react-native';
import Shell from './Shell';
import People from './People';
import Person from './Person';

export default function App({url}: {url?: string}) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Navigation React Native Web</title>
        <style>{`
          html, body { height: 100%; }
          body { overflow: hidden; }
          #root { display: flex; height: 100%; flex: 1; }
        `}</style>
      </head>
      <body>
        <div id="root">
          <Shell url={url}>
            <NavigationStack>
              <Scene stateKey="people">
                <People />
              </Scene>
              <Scene stateKey="person">
                <Person />
              </Scene>
            </NavigationStack>
          </Shell>
        </div>
      </body>
    </html>
  );
}
