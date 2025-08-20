import { Store, useStore as useTanstackStore } from '@tanstack/react-store'
import { rpc, subscribeToEvents } from './spawn-worker'

export const store = new Store({
  currentRoom: null,
  rooms: [],
  events: [],
  eventsLoading: false
})

store.subscribe(({ currentVal, prevVal }) => {
  console.groupCollapsed('State update')
  console.log('Current', { ...currentVal })
  console.log('Previous', { ...prevVal })
  console.groupEnd()
})

export function useStore(cb) {
  return useTanstackStore(store, cb)
}

rpc.initialize().then(({ currentRoom, rooms }) => {
  store.setState((state) => ({
    ...state,
    currentRoom,
    rooms
  }))

  // Subscribe to events after initialization
  subscribeToEvents()
})

export function addEvent(event) {
  store.setState((state) => ({
    ...state,
    events: [...state.events, event]
  }))
}

export async function goToRoom(key) {
  // Clear events immediately when switching rooms
  store.setState((state) => ({
    ...state,
    events: [],
    eventsLoading: true
  }))

  const { room } = await rpc.goToRoom({ key })

  // Fetch existing events for this room
  const { events } = await rpc.getEvents({ roomKey: key, limit: 100 })

  store.setState((state) => ({
    ...state,
    currentRoom: room,
    events: events || [],
    eventsLoading: false
  }))
}
