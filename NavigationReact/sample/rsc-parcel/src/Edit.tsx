'use client'

const Edit = ({ id, name, action }: { id: number, name: string, action: any }) => {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input key={id} type="text" name="name" defaultValue={name} autoFocus />
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
    </form>
  )
}

export default Edit;
