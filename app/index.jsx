import FramedStream from 'framed-stream'
import { createRoot } from 'react-dom/client'
import App from './App.js'
import HRPC from '../schema/rpc'
import { store } from './store'

const link = `${Pear.config.applink}/worker/index.js`
const worker = Pear.worker.run(link)
const pipe = new FramedStream(worker)
export const rpc = new HRPC(pipe)

worker.on('error', (err) => {
  console.log('[client] Worker error: ', err)
})

const container = document.getElementById('root')
const root = createRoot(container)
root.render(<App />)

const resp = await rpc.initialize()

console.log(resp)

// store.setState((state) => ({
//   ...state,
//   currentRoom
// }))

async function teardown() {
  console.log('[client] Teardown')
  await worker.destroy()
}

Pear.teardown(async () => {
  await teardown()
})

Pear.updates(async () => {
  await teardown()
  Pear.reload()
})
