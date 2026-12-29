'use server';
import { ScrollView, Text } from 'react-native';
import { SceneView, useNavigationEvent } from 'navigation-react';
import { NavigationBar } from 'navigation-react-native';
import { getPerson } from './data';
import Gender from './Gender';
import Friends from './Friends';
import Edit from './Edit';
import ClientBoom from './ClientBoom';

const Person = async () => {
  const {data: {id}} = useNavigationEvent();
  if (id === 1) throw new Error('BOOM');
  const {name, dateOfBirth, email, phone} = await getPerson(id);
  return (
    <>
      <NavigationBar title={name} />
      <ClientBoom id={3} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.person}>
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
      </ScrollView>
    </>
  );
};

export default Person;

const styles = {
  person: {
    padding: 10,
  },
} as const;
