import Hyperdb from 'hyperdb'
import FramedStream from 'framed-stream'
import def from '../schema/db'
import HRPC from '../schema/rpc'
import Corestore from 'corestore'
import { nanoid } from '../app/utils'

function log(...rest) {
  console.log(`[worker]`, ...rest)
}

const store = new Corestore(Pear.config.storage + '/my-app')
const db = Hyperdb.bee(store.get({ name: 'dzb' }), def)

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
  await db.ready()

  const rooms = await db.find('@jam/rooms').toArray()

  return { rooms }
})

rpc.onCreateRoom(async ({ name }) => {
  const id = 'room_' + nanoid()
  const attrs = { id, name }
  log(attrs)
  await db.insert('@jam/rooms', attrs)
  await db.flush()
  const room = await db.get('@jam/rooms', { id })
  return { room }
})

log('Running')
