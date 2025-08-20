import React from 'react'
import { useStore } from './store'
import TitleBarUI from './ui/TitleBar'
import Button from './ui/Button'
import { cn } from './utils'
import { rpc } from './spawn-worker'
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
    const { room } = await rpc.createRoom({ name: 'test' })

    store.setState((state) => ({
      ...state,
      rooms: [room, ...state.rooms]
    }))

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
  const { rooms, currentRoom } = useStore()

  return (
    <div
      className={cn('grid grid-cols-1 divide-y items-start', className)}
      {...props}
    >
      {rooms.map((room) => (
        <button
          key={room.key}
          onClick={() => goToRoom(room.key)}
          className={cn(
            'px-4 py-2 font-semibold truncate',
            currentRoom?.key === room.key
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
  const { currentRoom, events, eventsLoading } = useStore()

  if (!currentRoom) {
    return null
  }

  return (
    <div className='bg-muted p-5 flex flex-col h-full'>
      <div className='mb-4'>
        <h2>Current room:</h2>
        <h1 className='text-xl font-black'>{currentRoom.key}</h1>
      </div>

      <div className='flex-1 overflow-auto mb-4 bg-background rounded p-4'>
        <EventsList events={events} loading={eventsLoading} />
      </div>

      <MessageInput />
    </div>
  )
}

function MessageInput() {
  const [message, setMessage] = React.useState('')
  const [sending, setSending] = React.useState(false)

  async function sendMessage() {
    if (!message.trim() || sending) return

    setSending(true)
    try {
      await rpc.sendMessage({ text: message.trim() })
      setMessage('')
    } catch (err) {
      console.error('Failed to send message:', err)
    } finally {
      setSending(false)
    }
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

function EventsList({ events, loading }) {
  if (loading) {
    return (
      <div className='text-muted-foreground text-center py-8'>
        Loading messages...
      </div>
    )
  }

  if (events.length === 0) {
    return (
      <div className='text-muted-foreground text-center py-8'>
        No messages yet. Send one to get started!
      </div>
    )
  }

  return (
    <div className='space-y-3'>
      {events.map((event, index) => (
        <EventItem
          key={`${event.key}-${event.seq}-${event.index}`}
          event={event}
        />
      ))}
    </div>
  )
}

function EventItem({ event }) {
  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString()
  }

  if (event.type === 0) {
    // Message event
    return (
      <div className='border rounded p-3 bg-card'>
        <div className='flex justify-between items-start mb-1'>
          <span className='text-sm font-medium text-muted-foreground'>
            {event.key.slice(0, 8)}...
          </span>
          <span className='text-xs text-muted-foreground'>
            {formatTime(event.time)}
          </span>
        </div>
        <p className='text-sm'>{event.message?.text}</p>
      </div>
    )
  }

  // Other event types (join/leave) can be added here
  return (
    <div className='text-xs text-muted-foreground text-center py-1'>
      System event (type: {event.type})
    </div>
  )
}

export default App
