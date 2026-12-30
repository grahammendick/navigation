'use client'

const Edit = ({ id, name, action }: { id: number, name: string, action: any }) => {
  if (typeof window === 'undefined' && id === 10) throw new Error('Edit failed');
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
