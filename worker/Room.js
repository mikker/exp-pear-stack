import Corestore from 'corestore'
import ReadyResource from 'ready-resource'
import Hyperswarm from 'hyperswarm'
import Autobase from 'autobase'
import HyperDB from 'hyperdb'
import BlindPairing from 'blind-pairing'
import definition from '../spec/db'
import { Router } from '../spec/dispatch'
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
    const base = new Autobase(store, key, {
      encrypt: true,
      encryptionKey,
      open(store) {
        return HyperDB.bee(store.get('view'), definition, {
          extension: false,
          autoUpdate: true
        })
      },
      apply: this._apply.bind(this)
    })

    const router = new Router()
    // routes

    const pairing = new BlindPairing(swarm)

    this.store = store
    this.swarm = swarm
    this.base = base
    this.router = router
    this.pairing = pairing

    this.ready()
  }

  get key() {
    return this.base.key
  }

  async _open() {
    await this.base.ready()
    this.swarm.join(this.base.discoveryKey)
  }

  async _close() {
    await this.pairing.close()
    await this.base.close()
    await this.swarm.close()
    await this.store.close()
  }

  async _apply(nodes, view, base) {
    for (const node of nodes) {
      await this.router.dispatch(node.value, { view, base })
    }
    await view.flush()
  }
}
