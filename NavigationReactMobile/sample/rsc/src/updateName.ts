"use server";
import { getPerson } from './data';

export default async function updateName(_message: string, data: FormData, scene?: any) {
	const person = await getPerson(+`${data.get('id')}`);
	person.name = `${data.get('name')}`;
	scene.invalidate(['id']);
	scene.invalidate('people');
	if (person.name === 'go') scene.stateNavigator.navigate('people');
	return `Saved ${person.name}`;
}
