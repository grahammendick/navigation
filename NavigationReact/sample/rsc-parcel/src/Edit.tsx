'use client'
import { useActionState } from 'react';

const Edit = ({ id, name, action }: { id: number, name: string, action: any }) => {
  const [message, formAction] = useActionState(action, '');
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
