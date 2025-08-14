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
      name: 'id',
      type: 'string',
      required: true
    },
    {
      name: 'name',
      type: 'string',
      required: true
    }
  ]
})

shared.register({
  name: 'message',
  compact: false,
  fields: [
    {
      name: 'body',
      type: 'string',
      required: true
    }
  ]
})

// const dispatchNs = schema.namespace('dispatch')
//
// dispatchNs.register({
//   name: 'create-room',
//   fields: [
//     {
//       name: 'name',
//       type: 'string',
//       required: true
//     }
//   ]
// })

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

rpcNs.register({
  name: 'create-room-req',
  fields: [
    {
      name: 'name',
      type: 'string'
    }
  ]
})

rpcNs.register({
  name: 'create-room-resp',
  fields: [
    {
      name: 'room',
      type: '@jam/room'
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
  key: ['id']
})

HyperdbBuilder.toDisk(hyperdb)
banner('DB')

/* --- DISPATCH -------------------------------------------------- */

const hyperdispatch = Hyperdispatch.from(SCHEMA_DIR, DISPATCH_DIR)
const dispatch = hyperdispatch.namespace('jam')

// dispatch.register({
//   name: 'create-room',
//   requestType: '@dispatch/create-room'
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

rpc.register({
  name: 'create-room',
  request: { name: '@rpc/create-room-req' },
  response: { name: '@rpc/create-room-resp' }
})

HRPCBuilder.toDisk(hrpc)
banner('RPC')
