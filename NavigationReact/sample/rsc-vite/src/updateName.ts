'use server'
import { getPerson } from './data';

export default async function updateName(data: FormData, { invalidate, stateNavigator }: any) {
	const person = await getPerson(+`${data.get('id')}`);
	person.name = `${data.get('name')}`;
	invalidate();
	if (person.name === 'go') stateNavigator.navigate('people');
}
