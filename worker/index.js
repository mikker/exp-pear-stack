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

  let currentRoomData = null
  if (rooms.length > 0) {
    currentRoomData = await setCurrentRoom(rooms[0])
  }

  return { currentRoom: currentRoomData, rooms }
})

rpc.onCreateRoom(async () => {
  const key = crypto.randomBytes(32)
  const encryptionKey = crypto.randomBytes(32)

  const attrs = {
    key: b4a.toString(key, 'hex'),
    encryptionKey,
    createdAt: Date.now(),
    isCreator: true
  }

  log('Created room: ', attrs)

  await local.insert('@local/rooms', attrs)
  await local.flush()

  return { room: attrs }
})

rpc.onGoToRoom(async ({ key }) => {
  const room = await local.get('@local/rooms', { key })

  setCurrentRoom(room)

  return { room }
})

rpc.onSendMessage(async ({ text }) => {
  log({ text })
  await currentRoom.sendMessage({ text })
})

rpc.onSubscribeEvents(async (stream) => {
  log('New events subscriber')
  if (currentRoom) {
    currentRoom.addEventSubscriber(stream)
  }
})

rpc.onGetEvents(async ({ roomKey, limit = 50 }) => {
  // Check if we have a current room and it matches the requested room
  if (
    !currentRoom ||
    !currentRoom.key ||
    currentRoom.key.toString('hex') !== roomKey
  ) {
    // If not, we need to temporarily load the room to get its events
    const room = await local.get('@local/rooms', { key: roomKey })
    if (!room) {
      return { events: [] }
    }

    // Create a temporary room instance just for querying
    const tempRoom = new Room(store.namespace(b4a.from(roomKey, 'hex')), {
      key: roomKey,
      encryptionKey: b4a.from(room.encryptionKey),
      isCreator: room.isCreator
    })

    await tempRoom.ready()
    const events = await tempRoom.getEvents(limit)
    await tempRoom.close()

    return { events }
  }

  // Use current room if it matches
  const events = await currentRoom.getEvents(limit)
  return { events }
})

async function setCurrentRoom(roomData) {
  const { key, encryptionKey, isCreator } = roomData
  const byteKey = b4a.from(key, 'hex')

  // Ensure encryptionKey is a Buffer for the Room constructor
  const roomEncryptionKey = Buffer.isBuffer(encryptionKey)
    ? encryptionKey
    : b4a.from(encryptionKey)

  currentRoom = new Room(store.namespace(byteKey), {
    key,
    encryptionKey: roomEncryptionKey,
    isCreator
  })
  await currentRoom.ready()

  // Return the room data with proper Buffer for RPC encoding
  return { ...roomData, encryptionKey: roomEncryptionKey }
}

log('Running')
