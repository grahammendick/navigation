'use client'
import updateName from "./updateName";

const Edit = ({ id, name }: { id: number, name: string }) => {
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
