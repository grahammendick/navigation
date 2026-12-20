'use server';
import { createServerNavigator } from 'navigation-react';
import createStateNavigator from './stateNavigator';
import App from './App';

export async function renderApp(url: string) {
  const serverNavigator = createServerNavigator(createStateNavigator(), url);
  const {app} = await serverNavigator.render(<App url={serverNavigator.stateContext.url} />);
  return {app};
}

export async function renderSceneViews(body: any) {
  return createServerNavigator(createStateNavigator(), body.url, body.action, body).render();
}
