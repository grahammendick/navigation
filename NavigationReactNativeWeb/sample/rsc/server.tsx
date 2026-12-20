'use server';
import { createServerNavigator } from 'navigation-react';
import createStateNavigator from './stateNavigator';
import App from './App';

export async function renderApp(url: string) {
  const serverNavigator = createServerNavigator(createStateNavigator(), url);
  if (!serverNavigator.stateContext.url) return {status: 404};
  const {state, data} = serverNavigator.stateContext;
  if (state.key === 'person' && data.id === 1) serverNavigator.refresh({...data, id: 2});
  if (serverNavigator.stateContext.oldUrl) return {status: 302, location: serverNavigator.historyManager.getHref(serverNavigator.stateContext.url)};
  const {app} = await serverNavigator.render(<App url={serverNavigator.stateContext.url} />);
  return {app};
}

export async function renderSceneViews(body: any) {
  return createServerNavigator(createStateNavigator(), body.url, body.action, body).render();
}
