import { useState } from 'react'
import TitleBar from './ui/TitleBar'
import Button from './ui/Button'

function App() {
  const [greeting, setGreeting] = useState('')
  async function ping() {
    const { greeting } = await window.ping()
    setGreeting(greeting)
  }

  return (
    <main className='min-h-screen flex flex-col'>
      <TitleBar />
      <div className='flex-1 p-12'>
        <Button onClick={ping}>Hi I'm Jam</Button>
        <h1>{greeting}</h1>
      </div>
    </main>
  )
}

export default App
