'use client'
import { Children } from 'react';
import { NavigationBackLink } from 'navigation-react';
import ClientBoom from './ClientBoom';

const Person = ({children}: any) => {
  const [header, details] = Children.toArray(children);
  return (
    <>
      <ClientBoom id={3} />
      {header}
      <NavigationBackLink distance={1}>Person Search</NavigationBackLink>
      {details}
    </>
  )
}

export default Person;
