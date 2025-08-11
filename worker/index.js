/* global Pear */
/* global jam */

import Corestore from 'corestore'
import FramedStream from 'framed-stream'
import HRPC from '../schema/rpc/hrpc'

function log(...rest) {
  console.log(`[worker]`, ...rest)
}

const store = new Corestore(Pear.config.storage)
const worker = Pear.worker.pipe()
const pipe = new FramedStream(worker)
const rpc = new HRPC(pipe)

async function teardown() {
  await store.close()
  rpc.close()
  worker.destroy()
}

worker.on('close', teardown)
worker.on('end', teardown)
worker.on('error', (err) => {
  log('Error: ', err)
})

rpc.onHello((msg) => {
  return { greeting: `hello ${msg.name}, I'm worker` }
})

log('Running')
