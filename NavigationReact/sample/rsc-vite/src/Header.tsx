'use server'
import { useNavigationEvent } from 'navigation-react';
import { getPerson } from './data';

const Header = async () => {
  const {data: {id}} = useNavigationEvent();
  if (id === 9) throw new Error('Header failed');
  const title = id ? (await getPerson(id)).name : 'People';
  return (
    <>
      <title>{title}</title>
      <h1>{title}</h1>
    </>
  );
}

export default Header;
