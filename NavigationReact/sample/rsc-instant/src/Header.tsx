'use client'
import { useNavigationEvent } from 'navigation-react';

const Header = ({children}: any) => {
  const {state, data: {id}} = useNavigationEvent();
  if (id === 9 || id === 99) throw new Error('Header failed');
  return state.key === 'people' ? (
    <>
      <title>People</title>
      <h1>People</h1>
    </>
  ) : children;
}

export default Header;
