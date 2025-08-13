import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

import Hyperschema from 'hyperschema'
import HRPCBuilder from 'hrpc'
import HyperdbBuilder from 'hyperdb/builder'
import Hyperdispatch from 'hyperdispatch'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const SCHEMA_DIR = path.join(__dirname, 'schema')

const DB_DIR = path.join(SCHEMA_DIR, 'db')
const DISPATCH_DIR = path.join(SCHEMA_DIR, 'dispatch')
const RPC_DIR = path.join(SCHEMA_DIR, 'rpc')

function banner(msg) {
  console.log(`✅ ${msg}`)
}

/* --- SHARED -------------------------------------------------- */

const schema = Hyperschema.from(SCHEMA_DIR)

const shared = schema.namespace('jam')

/* --- SHARED: RESOURCES --- */

shared.register({
  name: 'room',
  compact: false,
  fields: [
    {
      name: 'key',
      type: 'fixed32',
      required: true
    }
  ]
})

/* --- Schema: RPC -------------------------------------------------- */

const rpcNs = schema.namespace('rpc')

rpcNs.register({
  name: 'initialize-req',
  fields: []
})

rpcNs.register({
  name: 'initialize-resp',
  fields: [
    {
      name: 'rooms',
      type: '@jam/room',
      array: true
    }
  ]
})

Hyperschema.toDisk(schema)
banner('Schema')

/* --- DB -------------------------------------------------- */

const hyperdb = HyperdbBuilder.from(SCHEMA_DIR, DB_DIR)

const db = hyperdb.namespace('jam')

db.collections.register({
  name: 'rooms',
  schema: '@jam/room',
  key: ['key']
})

HyperdbBuilder.toDisk(hyperdb)
banner('DB')

/* --- DISPATCH -------------------------------------------------- */

const hyperdispatch = Hyperdispatch.from(SCHEMA_DIR, DISPATCH_DIR)
const dispatch = hyperdispatch.namespace('jam')

// dispatch.register({
//   name: 'set-current-room',
//   requestType: '@jam/set-current-room'
// })

Hyperdispatch.toDisk(hyperdispatch)
banner('Dispatch')

/* --- RPC -------------------------------------------------- */

const hrpc = HRPCBuilder.from(SCHEMA_DIR, RPC_DIR)

const rpc = hrpc.namespace('rpc')

rpc.register({
  name: 'initialize',
  request: { name: '@rpc/initialize-req' },
  response: { name: '@rpc/initialize-resp' }
})

HRPCBuilder.toDisk(hrpc)
banner('RPC')
