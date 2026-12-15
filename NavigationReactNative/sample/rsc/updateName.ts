'use server';
import { getPerson } from './data';

export default async function updateName(id: number, name: string, {invalidate, stateNavigator}: any) {
  const person = await getPerson(id);
  person.name = name;
  invalidate(true);
  if (name === 'go') stateNavigator.navigate('people');
}
