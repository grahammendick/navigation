'use server'
import { SceneView, useNavigationEvent } from 'navigation-react';
import { getPerson } from './data';
import Gender from './Gender';
import Friends from './Friends';
import Edit from './Edit';

const Details = async () => {
  const {data: {id}} = useNavigationEvent();
  if (id === 6 && !globalThis['failedOnce']) { globalThis['failedOnce'] = true; throw new Error('BOOM ONCE'); }
  const {name, dateOfBirth, email, phone} = await getPerson(id);
  return (
    <>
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
        <SceneView name="friends" fallback={<h2>loading...</h2>}>
          <Friends />
        </SceneView>
      </Gender>
    </>
  )
}

export default Details;
