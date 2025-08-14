import FramedStream from 'framed-stream'
import HRPC from '../schema/rpc'

const link = `${Pear.config.applink}/worker/index.js`
const worker = Pear.worker.run(link)
const pipe = new FramedStream(worker)

export const rpc = new HRPC(pipe)

worker.on('error', (err) => {
  console.log('[client] Worker error: ', err)
})

worker.on('*', (e) => {
  console.log(e)
})

export async function teardown() {
  console.log('[client] Teardown')
  await worker.destroy()
}

Pear.teardown(async () => {
  await teardown()
})

// await rpc.initialize()

// console.log(resp)
