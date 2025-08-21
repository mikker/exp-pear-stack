import Corestore from 'corestore'
import ReadyResource from 'ready-resource'
import Hyperswarm from 'hyperswarm'
import Autobase from 'autobase'
import HyperDB from 'hyperdb'
import BlindPairing from 'blind-pairing'
import DbSchema from '../spec/db'
import { Router, encode } from '../spec/dispatch'

export default class Room extends ReadyResource {
  constructor(store, key, opts = {}) {
    super()

    this.router = new Router()
    this.store = store
    this.encryptionKey = opts.encryptionKey || null
    this.bootstrap = opts.bootstrap || null

    this.router.add('@jam/add-event', async (data, context) => {
      const last = await context.view.findOne('@jam/events', { reverse: true })
      const index = last ? last.index + 1 : 0

      await context.view.insert('@jam/events', {
        key: context.writer,
        seq: context.seq,
        index,
        type: 0,
        time: data.time,
        text: data.text
      })

      await context.view.flush()
    })

    this.base = new Autobase(this.store, key, {
      encrypt: true,
      encryptionKey: this.encryptionKey,
      open(store) {
        return HyperDB.bee(store.get('view'), DbSchema, {
          extension: false,
          autoUpdate: true
        })
      },
      apply: this._apply.bind(this)
    })

    this.base.on('update', () => {
      this.emit('update')
    })

    this.ready()
  }

  async _open() {
    await this.base.ready()

    this.swarm = new Hyperswarm({
      keyPair: await this.store.createKeyPair('hyperswarm'),
      bootstrap: this.bootstrap
    })

    this.swarm.on('connection', (conn) => this.store.replicate(conn))

    this.pairing = new BlindPairing(this.swarm)

    // this.member = this.pairing.addMember({
    //   discoveryKey: this.base.discoveryKey,
    //   onadd: async (candidate) => {
    //     console.log('onadd', candidate)
    //     // const id = candidate.inviteId
    //     // const inv
    //   }
    // })

    this.swarm.join(this.base.discoveryKey)
  }

  async _close() {
    await this.pairing.close()
    await this.swarm.destroy()
    await this.base.close()
  }

  async _apply(nodes, view, base) {
    for (const node of nodes) {
      await this.router.dispatch(node.value, {
        writer: node.from.key,
        seq: node.length - 1,
        view,
        base
      })
    }
    await view.flush()
  }

  get key() {
    return this.base.key
  }

  async addEvent({ ...attrs }) {
    await this.base.ready()

    const event = {
      time: Date.now(),
      ...attrs
    }

    await this.base.append(encode('@jam/add-event', event))

    return { event }
  }

  async fetchEvents({ limit = 50 }) {
    await this.base.ready()

    const events = await this.base.view
      .find('@jam/events', { reverse: true, limit })
      .toArray()

    return events
  }
}
