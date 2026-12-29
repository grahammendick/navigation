'use server'
import { SceneView, NavigationBackLink, useNavigationEvent } from 'navigation-react';
import { SceneTitle } from 'navigation-react-mobile';
import { getPerson } from './data';
import Gender from './Gender';
import Friends from './Friends';
import Edit from './Edit';

const Person = async () => {
  const {data: {id}} = useNavigationEvent();
  if (id === 6 && !globalThis['failedOnce']) { globalThis['failedOnce'] = true; throw new Error('BOOM ONCE'); }
  const {name, dateOfBirth, email, phone} = await getPerson(id);
  return (
    <>
      <SceneTitle>{name}</SceneTitle>
      <h1>{name}</h1>
      <div>
        <NavigationBackLink distance={1}>Person Search</NavigationBackLink>
        <div>
          <Edit id={id} name={name} />
          <div>Date of Birth</div>
          <div>{dateOfBirth}</div>
          <div>Email</div>
          <div>{email}</div>
          <div>Phone</div>
          <div>{phone}</div>
        </div>
        <Gender>
          <SceneView name="friends" fallback={null}>
            <Friends />
          </SceneView>
        </Gender>
      </div>
    </>
  )
}

export default Person;
