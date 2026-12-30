'use server-entry'
import { SceneView, NavigationBackLink, useNavigationEvent } from 'navigation-react';
import { getPerson } from './data';
import Gender from './Gender';
import Friends from './Friends';
import Edit from './Edit';
import updateName from './updateName';

const Profile = async () => {
  const {data: {id}} = useNavigationEvent();
  if (id === 12) throw new Error('Person failed');
  const {name, dateOfBirth, email, phone} = await getPerson(id);
  return (
    <>
      <div>
        <NavigationBackLink distance={1}>Person Search</NavigationBackLink>
        <div>
          <Edit id={id} name={name} action={updateName} />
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

export default Profile;
