import Hyperschema from 'hyperschema'
import HRPCBuilder from 'hrpc'
import HyperdbBuilder from 'hyperdb/builder'
import Hyperdispatch from 'hyperdispatch'

const SCHEMA_DIR = './spec/schema'
const LOCAL_DIR = './spec/local'
const DB_DIR = './spec/db'
const DISPATCH_DIR = './spec/dispatch'
const RPC_DIR = './spec/rpc'

function banner(msg) {
  console.log(`✅ ${msg}`)
}

/* --- SHARED -------------------------------------------------- */

const schema = Hyperschema.from(SCHEMA_DIR)
const localNs = schema.namespace('local')

localNs.register({
  name: 'room',
  compact: false,
  fields: [
    {
      name: 'key',
      type: 'string',
      required: true
    },
    {
      name: 'encryptionKey',
      type: 'string',
      required: true
    },
    {
      name: 'createdAt',
      type: 'int',
      required: false
    },
    {
      name: 'isCreator',
      type: 'bool',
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
      type: '@local/room',
      array: true
    },
    {
      name: 'currentRoom',
      type: '@local/room'
    }
  ]
})

rpcNs.register({
  name: 'create-room-req',
  fields: []
})

rpcNs.register({
  name: 'create-room-resp',
  fields: [
    {
      name: 'room',
      type: '@local/room'
    }
  ]
})

Hyperschema.toDisk(schema)
banner('Schema')

/* --- LOCAL -------------------------------------------------- */

const localdb = HyperdbBuilder.from(SCHEMA_DIR, LOCAL_DIR)
const local = localdb.namespace('local')

local.collections.register({
  name: 'rooms',
  schema: '@local/room'
})

HyperdbBuilder.toDisk(localdb)
banner('LOCAL')

const hyperdb = HyperdbBuilder.from(SCHEMA_DIR, DB_DIR)
const db = hyperdb.namespace('jam')

// db.collections.register({
//   name: 'config',
//   schema: '@jam/config'
// })
//
// db.collections.register({
//   name: 'rooms',
//   schema: '@jam/room',
//   key: ['key']
// })

HyperdbBuilder.toDisk(hyperdb)
banner('DB')

/* --- DISPATCH -------------------------------------------------- */

const hyperdispatch = Hyperdispatch.from(SCHEMA_DIR, DISPATCH_DIR)
const dispatch = hyperdispatch.namespace('jam')

// // dispatch.register({
// //   name: 'create-room',
// //   requestType: '@dispatch/create-room'
// // })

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
