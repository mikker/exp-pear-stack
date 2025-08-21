import Hyperdb from 'hyperdb'
import b4a from 'b4a'
import crypto from 'hypercore-crypto'
import FramedStream from 'framed-stream'
import Corestore from 'corestore'
import LocalDbDef from '../spec/local'
import HRPC from '../spec/rpc'
import Room from './Room'

function log(...rest) {
  console.log(`[worker]`, ...rest)
}

const supportPath = Pear.config.storage + '/my-app'
const store = new Corestore(supportPath)
const local = Hyperdb.rocks(supportPath + '/local-db', LocalDbDef)

const worker = Pear.worker.pipe()
const pipe = new FramedStream(worker)
const rpc = new HRPC(pipe)

let currentRoom = null

async function teardown() {
  log('Teardown')
  if (currentRoom) currentRoom.close()

  await local.close()
  await store.close()
  await pipe.close()
  await worker.destroy()
}

worker.on('close', teardown)
worker.on('end', teardown)
worker.on('error', (err) => {
  log('Error: ', err)
})

rpc.onInitialize(async () => {
  await local.ready()

  let rooms = await local.find('@local/rooms').toArray()

  await setCurrentRoom(rooms[0])

  return { currentRoom: rooms[0], rooms }
})

rpc.onCreateRoom(async () => {
  const encryptionKey = crypto.randomBytes(32)

  const room = new Room(store.namespace(crypto.randomBytes(32)), null, {
    encryptionKey
  })
  await room.ready()

  const attrs = {
    key: b4a.toString(room.key, 'hex'),
    encryptionKey,
    createdAt: Date.now(),
    isCreator: true
  }

  log('Created room: ', attrs)

  await local.insert('@local/rooms', attrs)
  await local.flush()

  await setCurrentRoom(attrs)

  return { room: attrs }
})

rpc.onGoToRoom(async ({ key }) => {
  const room = await local.get('@local/rooms', { key })

  await setCurrentRoom(room)

  return { room }
})

rpc.onSendMessage(async ({ text }) => {
  return await currentRoom.addEvent({ text, type: 0 })
})

// rpc.onSubscribeEvents(async (stream) => {
//   if (currentRoom) {
//     currentRoom.addEventSubscriber(stream)
//   }
// })

rpc.onFetchEvents(async ({ limit }) => {
  const events = await currentRoom.fetchEvents({ limit })
  return { events }
})

async function setCurrentRoom(room) {
  if (!room) return

  await currentRoom?.close()

  const { key, encryptionKey, isCreator } = room
  const byteKey = b4a.from(key, 'hex')

  currentRoom = await new Room(store.namespace(byteKey), byteKey, {
    encryptionKey
  })

  await currentRoom.ready()
}

log('Running')
