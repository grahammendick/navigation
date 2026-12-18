'use server';
import { createServerNavigator } from 'navigation-react';
import createStateNavigator from './stateNavigator';

export async function renderSceneViews(body: any) {
  return createServerNavigator(createStateNavigator(), body.url, body.action, body).render();
}
