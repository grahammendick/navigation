'use server'
import { getPerson } from './data';

export default async function updateName(data: FormData, scene?: any) {
	const person = await getPerson(+`${data.get('id')}`);
	person.name = `${data.get('name')}`;
	if (data.get('name') === 'scene') scene.invalidate();
	else scene.invalidate(data.get('name') === 'gender' ? ['gender'] : ['id']);
}
