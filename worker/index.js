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

  return { rooms }
})

rpc.onCreateRoom(async () => {
  const encryptionKey = crypto.randomBytes(32)
  const room = new Room(store, { key: null, encryptionKey })
  await room.ready()

  console.log(room)

  const attrs = {
    key: b4a.toString(room.key, 'hex'),
    encryptionKey: encryptionKey.toString('hex'),
    createdAt: Date.now(),
    isCreator: true
  }

  await local.insert('@local/rooms', attrs)
  await local.flush()

  return { room: attrs }
})

log('Running')
