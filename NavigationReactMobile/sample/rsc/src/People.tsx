'use server'
import { SceneView } from 'navigation-react';
import { SceneTitle } from 'navigation-react-mobile';
import Filter from './Filter';
import List from './List';

const People = async () => {
  return (
    <>
      <SceneTitle>People</SceneTitle>
      <h1>People</h1>
      <Filter />
      <SceneView name="list">
        <List />
      </SceneView>
    </>
  );
}

export default People;
