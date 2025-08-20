import { Store, useStore as useTanstackStore } from '@tanstack/react-store'
import { rpc } from './worker'

export const store = new Store({
  currentRoom: null,
  rooms: []
})

store.subscribe(({ currentVal }) => {
  console.log({ ...currentVal })
})

export function useStore(cb) {
  return useTanstackStore(store, cb)
}

export function goToRoom(room) {
  store.setState((state) => ({
    ...state,
    currentRoom: room?.key
  }))
}

rpc.initialize().then(({ rooms }) => {
  store.setState((state) => ({
    ...state,
    currentRoom: state.currentRoom?.key || rooms[0]?.key,
    rooms
  }))
})
