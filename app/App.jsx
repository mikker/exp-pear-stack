import React from 'react'
import { useStore } from './store'
import TitleBarUI from './ui/TitleBar'
import Button from './ui/Button'
import { cn } from './utils'
import { rpc } from './worker'
import { store, goToRoom } from './store'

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
    const { room } = await rpc.createRoom({})
    await goToRoom(room.key)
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
  const {
    rooms: { data: rooms },
    currentRoom
  } = useStore()

  return (
    <div className={cn('flex flex-col divide-y', className)} {...props}>
      {rooms.map((room) => (
        <button
          key={room.key}
          onClick={async () => {
            await goToRoom(room.key)
          }}
          className={cn(
            'px-4 py-2 font-semibold truncate',
            currentRoom === room.key
              ? 'bg-primary text-primary-foreground'
              : 'hover:bg-muted '
          )}
        >
          {room.key}
        </button>
      ))}
    </div>
  )
}

function CurrentRoom() {
  const { currentRoom } = useStore()

  if (!currentRoom) {
    return null
  }

  return (
    <div className='bg-muted p-5 flex flex-col h-full'>
      <div className='mb-4'>
        <h2>Current room:</h2>
        <h1 className='text-xl font-black'>{currentRoom}</h1>
      </div>

      <div className='flex-1 overflow-auto mb-4 bg-background rounded p-4'>
        <EventsList />
      </div>

      <MessageInput />
    </div>
  )
}

function MessageInput() {
  const [message, setMessage] = React.useState('')
  const [sending, setSending] = React.useState(false)

  async function sendMessage() {
    await rpc.sendMessage({ text: message })
    setMessage('')
  }

  function handleKeyPress(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className='flex gap-2'>
      <input
        type='text'
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyPress={handleKeyPress}
        placeholder='Type a message...'
        disabled={sending}
        className='flex-1 px-3 py-2 border rounded bg-background focus:outline-none focus:ring-2 focus:ring-primary'
      />
      <Button onClick={sendMessage} disabled={!message.trim() || sending}>
        {sending ? 'Sending...' : 'Send'}
      </Button>
    </div>
  )
}

function EventsList() {
  const {
    currentRoom,
    events: { data: events }
  } = useStore()

  async function fetch() {
    const { events } = await rpc.fetchEvents({})

    store.setState((state) => ({
      ...state,
      events: { data: events, loading: false, error: null }
    }))
  }

  React.useEffect(() => {
    fetch()
  }, [currentRoom])

  return (
    <div className='bg-green-200'>
      {events.reverse().map((e) => (
        <div key={e.seq}>
          <time>{e.time}:</time> {e.text}
        </div>
      ))}
    </div>
  )
}

export default App
