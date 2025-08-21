import { Store, useStore as useTanstackStore } from '@tanstack/react-store'
import { rpc } from './worker'

const initialState = {
  currentRoom: null,
  rooms: { data: [], loading: false, error: null },
  events: { data: [], loading: false, error: null }
}

export const store = new Store(initialState)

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
    currentRoom: currentRoom?.key,
    rooms: { data: rooms, loading: false, error: null }
  }))
})

export async function goToRoom(key) {
  store.setState((state) => ({
    ...state,
    currentRoom: key
  }))

  await rpc.goToRoom({ key })
}
