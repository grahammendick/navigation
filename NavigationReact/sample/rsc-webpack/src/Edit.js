'use client'
import * as React from 'react';

const Edit = ({id, name, updateName}) => {
  return (
    <form action={updateName}>
      <input type="hidden" name="id" value={id} />
      <input key={id} type="text" name="name" defaultValue={name} autoFocus />
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
    </form>
  )
}

export default Edit;
