import Corestore from 'corestore'
import ReadyResource from 'ready-resource'
import Hyperswarm from 'hyperswarm'
import Autobase from 'autobase'
import HyperDB from 'hyperdb'
import BlindPairing from 'blind-pairing'
import definition from '../spec/db'
import { Router, encode } from '../spec/dispatch'
//
export default class Room extends ReadyResource {
  constructor(store, opts = {}) {
    super()

    const swarm = (() => {
      const swarm = new Hyperswarm({})
      swarm.on('connection', (conn) => store.replicate(conn))
      return swarm
    })()

    const key = opts.key
    const encryptionKey = opts.encryptionKey
    const isCreator = opts.isCreator || false

    const base = new Autobase(store, isCreator ? null : key, {
      encrypt: true,
      encryptionKey,
      bootstrap: isCreator ? null : key,
      open(store) {
        return HyperDB.bee(store.get('view'), definition, {
          extension: false,
          autoUpdate: true
        })
      },
      apply: this._apply.bind(this)
    })

    const router = new Router()

    router.add('@jam/add-message', async (data, context) => {
      const last = await context.view.findOne('@jam/events', { reverse: true })
      const index = last ? (last.index || 0) + 1 : 0

      console.log('Last event:', last)
      console.log('Next index:', index)

      await context.view.insert('@jam/events', {
        key: 'temp-writer',
        seq: 1,
        index: index,
        type: 0,
        time: data.message.time || Date.now(),
        message: data.message
      })
    })

    const pairing = new BlindPairing(swarm)

    this.store = store
    this.swarm = swarm
    this.base = base
    this.router = router
    this.pairing = pairing
    this.isCreator = isCreator
    this.eventSubscribers = []

    this.ready()
  }

  get key() {
    return this.base.key
  }

  async sendMessage({ text }) {
    const message = { text, time: Date.now() }

    const node = encode('@jam/add-message', { message })

    await this.base.ready()
    await this.base.append(node)
    console.log('1')
  }

  async _open() {
    await this.base.ready()

    // For existing rooms, add ourselves as a writer by appending a writer addition
    if (!this.isCreator) {
      await this.base.append({ addWriter: this.base.local.key })
    }

    // Listen for updates and notify subscribers
    this.base.on('update', () => {
      this.notifyEventSubscribers()
    })

    this.swarm.join(this.base.discoveryKey)
  }

  addEventSubscriber(stream) {
    this.eventSubscribers.push(stream)

    // Clean up when stream closes
    stream.on('close', () => {
      const index = this.eventSubscribers.indexOf(stream)
      if (index > -1) {
        this.eventSubscribers.splice(index, 1)
      }
    })
  }

  async getEvents(limit = 50) {
    await this.base.ready()

    const events = await this.base.view
      .find('@jam/events', {
        reverse: true,
        limit
      })
      .toArray()

    // Return in chronological order (oldest first)
    return events.reverse()
  }

  async notifyEventSubscribers() {
    if (this.eventSubscribers.length === 0) return

    const event = await this.base.view.findOne('@jam/events', {
      reverse: true
    })

    if (event) {
      this.eventSubscribers.forEach((stream) => {
        stream.write({ event })
      })
    }
  }

  async _close() {
    await this.pairing.close()
    await this.base.close()
    await this.swarm.close()
    await this.store.close()
  }

  async _apply(nodes, view, host) {
    for (const node of nodes) {
      if (node.value.addWriter) {
        await host.addWriter(node.value.addWriter, { indexer: true })
        continue
      }
      await this.router.dispatch(node.value, { view, host })
    }
    await view.flush()
  }
}
