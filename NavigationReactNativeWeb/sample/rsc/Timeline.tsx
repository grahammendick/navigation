'use server';
import { useNavigationEvent } from 'navigation-react';
import { SceneTitle } from 'navigation-react-native';
import Profile from './Profile';
import { getTimeline } from './data';

const Timeline = async () => {
  const {data: {id}} = useNavigationEvent();
  const timeline = await getTimeline(id);
  return (
    <>
      <SceneTitle>{timeline.name}</SceneTitle>
      <Profile {...timeline} />
    </>
  );
};

export default Timeline;
