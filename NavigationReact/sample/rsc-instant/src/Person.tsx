'use client'
import { NavigationBackLink } from 'navigation-react';
import ClientBoom from './ClientBoom';

const Person = ({children}: any) => {
  return (
    <>
      <NavigationBackLink distance={1}>Person Search</NavigationBackLink>
      <ClientBoom id={3} />
      {children}
    </>
  )
}

export default Person;
