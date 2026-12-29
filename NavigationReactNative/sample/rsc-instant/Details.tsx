'use server';
import { Text, View } from 'react-native';
import { SceneView, useNavigationEvent } from 'navigation-react';
import { getPerson } from './data';
import Gender from './Gender';
import Friends from './Friends';
import Edit from './Edit';

const Details = async () => {
  const {data: {id}} = useNavigationEvent();
  if (id === 6 && !globalThis['failedOnce']) { globalThis['failedOnce'] = true; throw new Error('BOOM ONCE'); }
  const {name, dateOfBirth, email, phone} = await getPerson(id);
  return (
    <View>
      <Edit key={id} id={id} name={name} />
      <Text>Date of Birth</Text>
      <Text>{dateOfBirth}</Text>
      <Text>Email</Text>
      <Text>{email}</Text>
      <Text>Phone</Text>
      <Text>{phone}</Text>
      <Gender>
        <SceneView name="friends" fallback={null}>
          <Friends />
        </SceneView>
      </Gender>
    </View>
  );
};

export default Details;
