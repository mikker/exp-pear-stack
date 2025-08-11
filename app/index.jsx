import FramedStream from 'framed-stream'
import { createRoot } from 'react-dom/client'
import App from './App.js'
import HRPC from '../schema/rpc/hrpc'

Pear.updates(() => Pear.reload())

const link = `${Pear.config.applink}/worker/index.js`
const worker = Pear.worker.run(link)
const pipe = new FramedStream(worker)
const rpc = new HRPC(pipe)

Pear.teardown(async () => {
  worker.close()
  rpc.close()
})

worker.on('error', (err) => {
  console.log('[client] Worker error: ', err)
})

const container = document.getElementById('root')
const root = createRoot(container)
root.render(<App />)

console.log('Running')

window.ping = async () => {
  const greeting = await rpc.hello({ name: 'Jam' })
  return greeting
}

rpc.onReady((msg) => {
  console.log(msg)
})

rpc.onHello((msg) => {
  console.log(msg)
})
