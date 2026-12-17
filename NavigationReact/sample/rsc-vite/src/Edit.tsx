'use client'
import { useActionState } from 'react';
import { useNavigationEvent } from 'navigation-react';
import updateName from "./updateName";

const Edit = ({ id, name }: { id: number, name: string }) => {
  const {stateNavigator} = useNavigationEvent();
  const permalink = stateNavigator.historyManager.getHref(stateNavigator.getNavigationLink('people'));
  const [message, formAction] = useActionState(updateName, '', permalink);
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <input key={id} type="text" name="name" defaultValue={name} autoFocus />
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
      <span id="message">{message}</span>
    </form>
  )
}

export default Edit;
