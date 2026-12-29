'use client';
import { useNavigationEvent } from 'navigation-react';

const ClientBoom = ({id}: {id: number}) => {
  const {data} = useNavigationEvent();
  if (data.id === id) throw new Error('CLIENT BOOM');
  return null;
};

export default ClientBoom;
