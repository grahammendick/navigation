'use server-entry'
import { SceneView } from 'navigation-react';
import Filter from './Filter';
import List from './List';

const Search = async () => {
  return (
    <>
      <Filter />
      <SceneView name="list">
        <List />
      </SceneView>
    </>
  );
}

export default Search;
