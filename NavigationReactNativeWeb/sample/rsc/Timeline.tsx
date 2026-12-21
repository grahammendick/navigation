'use server';
import { useNavigationEvent } from 'navigation-react';
import Profile from './Profile';
import { getTimeline } from './data';

const Timeline = async () => {
  const {data: {id}} = useNavigationEvent();
  const timeline = await getTimeline(id);
  return <Profile {...timeline} />;
};

export default Timeline;
