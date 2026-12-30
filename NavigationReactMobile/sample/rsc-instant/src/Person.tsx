'use client'
import { Children } from 'react';
import { NavigationBackLink, useNavigationEvent } from 'navigation-react';

const Person = ({children}: any) => {
  const {data: {id}} = useNavigationEvent();
  if (id === 12) throw new Error('Person failed');
  const [header, details] = Children.toArray(children);
  return (
    <>
      {header}
      <NavigationBackLink distance={1}>Person Search</NavigationBackLink>
      {details}
    </>
  )
}

export default Person;
