'use client'
import { NavigationBackLink, useNavigationEvent } from 'navigation-react';

const Person = ({children}: any) => {
  const {data: {id}} = useNavigationEvent();
  if (id === 12 || id === 99) throw new Error('Person failed');
  return (
    <>
      <NavigationBackLink distance={1}>Person Search</NavigationBackLink>
      {children}
    </>
  )
}

export default Person;
