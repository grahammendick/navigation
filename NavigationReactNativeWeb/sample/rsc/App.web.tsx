import { NavigationStack, Scene } from 'navigation-react-native';
import Shell from './Shell';
import ErrorFallback from './ErrorFallback';
import TabsScene from './TabsScene';
import Tweet from './Tweet';
import Timeline from './Timeline';

export default function App({url}: {url?: string}) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <style>{`
          html, body { height: 100%; }
          body { overflow: hidden; }
          #root { display: flex; height: 100%; flex: 1; }
        `}</style>
      </head>
      <body>
        <div id="root">
          <Shell url={url} errorFallback={ErrorFallback}>
            <NavigationStack
              customAnimation
              crumbStyle={[
                {type: 'alpha', start: 0},
                {type: 'scale', startX: 0.8, startY: '0.8'},
                {type: 'translate', startX: '5%'},
              ]}
              unmountStyle={{type: 'translate', startX: '100%'}}>
              <Scene stateKey="tabs">
                <TabsScene />
              </Scene>
              <Scene stateKey="tweet">
                <Tweet />
              </Scene>
              <Scene stateKey="timeline">
                <Timeline />
              </Scene>
            </NavigationStack>
          </Shell>
        </div>
      </body>
    </html>
  );
}
