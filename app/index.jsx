import { createRoot } from 'react-dom/client'
import App from './App.js'
import { teardown } from './spawn-worker'

const container = document.getElementById('root')
const root = createRoot(container)
root.render(<App />)

Pear.updates(async () => {
  await teardown()
  Pear.reload()
})
