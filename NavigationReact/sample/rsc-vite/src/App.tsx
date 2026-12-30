import { SceneView } from 'navigation-react'
import Shell from './Shell'
import Error from './Error'
import Layout from './Layout'

const App = async ({ url }: any) => {
  return (
    <html>
      <head>
        <meta charSet="utf-8" />
        <title>Navigation React</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"></meta>
      </head>
      <body>
        <Shell url={url} errorFallback={Error}>
          <SceneView active={['people', 'person']} name="layout">
            <Layout />
          </SceneView>
        </Shell>
      </body>
    </html>
  );
}

export default App;
