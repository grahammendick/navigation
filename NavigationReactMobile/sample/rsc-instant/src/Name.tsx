'use server'
import { useNavigationEvent } from 'navigation-react';
import { SceneTitle } from 'navigation-react-mobile';
import { getPerson } from './data';

const Name = async () => {
  const {data: {id}} = useNavigationEvent();
  const {name} = await getPerson(id);
  return (
    <>
      <SceneTitle>{name}</SceneTitle>
      <h1>{name}</h1>
    </>
  );
}

export default Name;
