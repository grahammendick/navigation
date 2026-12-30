'use server'
import { SceneView } from 'navigation-react';
import { getUser } from './data';
import People from './People';
import Person from './Person';
import Header from './Header';

const Layout = async () => {
  const {name} = await getUser();
  return (
    <>
      <div>Signed in as {name}</div>
      <SceneView active={['people', 'person']} name="header">
        <Header />
      </SceneView>
      <SceneView active="people" name="people">
        <People />
      </SceneView>
      <SceneView active="person" name="person">
        <Person />
      </SceneView>
    </>
  );
}

export default Layout;
