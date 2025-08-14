import { useStore, goToRoom } from './store'
import TitleBarUI from './ui/TitleBar'
import Button from './ui/Button'
import { cn } from './utils'
import { rpc } from './worker'

function App() {
  return (
    <main className='overflow-hidden h-screen grid grid-cols-[minmax(25%,200px)_auto] grid-rows-[auto_1fr] '>
      <TitleBar className='col-span-2' />
      <Sidebar className='border-r overflow-auto' />
      <CurrentRoom className='overflow-auto' />
    </main>
  )
}

function TitleBar({ ...props }) {
  async function handleCreateRoom() {
    const { room } = await rpc.createRoom({ name: 'test' })
    goToRoom(room)
  }

  return (
    <TitleBarUI {...props}>
      <div className='flex-1' />
      <Button className='[-webkit-app-region:none]' onClick={handleCreateRoom}>
        Create room
      </Button>
    </TitleBarUI>
  )
}

function Sidebar({ className, ...props }) {
  const { rooms, currentRoom } = useStore()

  return (
    <div
      className={cn('grid grid-cols-1 place-items-stretch divide-y', className)}
      {...props}
    >
      {rooms.map((room) => (
        <button
          key={room.id}
          onClick={() => goToRoom(room)}
          className={cn(
            'flex px-4 py-2 font-semibold',
            currentRoom === room.id
              ? 'bg-primary text-primary-foreground'
              : 'hover:bg-muted '
          )}
        >
          {room.name}
        </button>
      ))}
    </div>
  )
}

function CurrentRoom() {
  const { currentRoom } = useStore()

  return (
    <div className='bg-muted p-5'>
      <h2>Current room:</h2>
      <h1 className='text-xl font-black'>{currentRoom}</h1>
    </div>
  )
}

export default App
