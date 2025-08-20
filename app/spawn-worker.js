import FramedStream from 'framed-stream'
import HRPC from '../spec/rpc'

const link = `${Pear.config.applink}/worker/index.js`
const worker = Pear.worker.run(link)
const pipe = new FramedStream(worker)

export const rpc = new HRPC(pipe)

worker.on('error', (err) => {
  console.log('[client] Worker error: ', err)
})

worker.on('*', (e) => {
  console.log('[worker]', e)
})

export async function teardown() {
  console.log('[client] Teardown')
  await worker.destroy()
}

Pear.teardown(async () => {
  await teardown()
})

// Event stream subscription helper
export function subscribeToEvents() {
  const eventStream = rpc.subscribeEvents()

  eventStream.on('data', (data) => {
    console.log('Received event:', data.event)
    // Import addEvent dynamically to avoid circular imports
    import('./store.js').then(({ addEvent }) => {
      addEvent(data.event)
    })
  })

  eventStream.on('error', (err) => {
    console.error('Event stream error:', err)
  })

  eventStream.on('close', () => {
    console.log('Event stream closed')
  })

  return eventStream
}
