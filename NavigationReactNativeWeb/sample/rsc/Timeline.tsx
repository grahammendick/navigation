'use server';
import { Text } from 'react-native';
import SlowText from './SlowText';
import PadText from './PadText';
import { SceneView, useNavigationEvent } from 'navigation-react';
import { SceneTitle } from 'navigation-react-native';
import Profile from './Profile';
import { getTimeline } from './data';

export const Slow = async () => {
  await new Promise(r => setTimeout(r, 3000));
  return <SlowText />;
};

const Timeline = async () => {
  const {data: {id}} = useNavigationEvent();
  const timeline = await getTimeline(id);
  return (
    <>
      <SceneTitle>{timeline.name}</SceneTitle>
      <PadText />
      <SceneView name="slow" fallback={<Text>LOADING</Text>}>
        <Slow />
      </SceneView>
      <Profile {...timeline} />
    </>
  );
};

export default Timeline;
