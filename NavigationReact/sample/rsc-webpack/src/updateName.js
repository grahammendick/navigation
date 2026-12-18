'use server'
import { getPerson } from './data.js';

export default async function updateName(data, scene) {
	const person = await getPerson(+`${data.get('id')}`);
	person.name = `${data.get('name')}`;
	scene.invalidate();
}
