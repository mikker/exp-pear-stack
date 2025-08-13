import { useStore } from './store'
import TitleBar from './ui/TitleBar'

function App() {
  const { currentRoom } = useStore()

  return (
    <main className='min-h-screen flex flex-col'>
      <TitleBar />
      <div className='flex-1 p-12'>
        <h1>{currentRoom || 'No room'}</h1>
      </div>
    </main>
  )
}

export default App
