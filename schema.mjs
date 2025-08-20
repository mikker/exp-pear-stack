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
      type: 'fixed32',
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

const jam = schema.namespace('jam')

jam.register({
  name: 'message',
  compact: false,
  fields: [
    {
      name: 'text',
      type: 'string',
      required: true
    },
    {
      name: 'time',
      type: 'int',
      required: true
    }
  ]
})

jam.register({
  name: 'event',
  compact: false,
  fields: [
    {
      name: 'key',
      type: 'string',
      required: true
    },
    {
      name: 'seq',
      type: 'int',
      required: true
    },
    {
      name: 'index',
      type: 'uint',
      required: true
    },
    {
      name: 'type',
      type: 'int',
      required: true
    },
    {
      name: 'time',
      type: 'int',
      required: true
    },
    {
      name: 'message',
      type: '@jam/message',
      required: false
    }
  ]
})

const dispatchNs = schema.namespace('dispatch')

dispatchNs.register({
  name: 'add-message',
  fields: [
    {
      name: 'message',
      type: '@jam/message',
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

rpcNs.register({
  name: 'go-to-room-req',
  fields: [
    {
      name: 'key',
      type: 'string'
    }
  ]
})

rpcNs.register({
  name: 'go-to-room-resp',
  fields: [
    {
      name: 'room',
      type: '@local/room'
    }
  ]
})

rpcNs.register({
  name: 'send-message-req',
  fields: [
    {
      name: 'text',
      type: 'string'
    }
  ]
})

rpcNs.register({
  name: 'subscribe-events-req',
  fields: []
})

rpcNs.register({
  name: 'subscribe-events-resp',
  fields: [
    {
      name: 'event',
      type: '@jam/event'
    }
  ]
})

rpcNs.register({
  name: 'get-events-req',
  fields: [
    {
      name: 'roomKey',
      type: 'string',
      required: true
    },
    {
      name: 'limit',
      type: 'uint',
      required: false
    }
  ]
})

rpcNs.register({
  name: 'get-events-resp',
  fields: [
    {
      name: 'events',
      type: '@jam/event',
      array: true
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
  schema: '@local/room',
  key: ['key']
})

HyperdbBuilder.toDisk(localdb)
banner('LOCAL')

const hyperdb = HyperdbBuilder.from(SCHEMA_DIR, DB_DIR)
const db = hyperdb.namespace('jam')

db.collections.register({
  name: 'message',
  schema: '@jam/message',
  key: []
})

db.collections.register({
  name: 'events',
  schema: '@jam/event',
  key: ['index']
})

HyperdbBuilder.toDisk(hyperdb)
banner('DB')

/* --- DISPATCH -------------------------------------------------- */

const hyperdispatch = Hyperdispatch.from(SCHEMA_DIR, DISPATCH_DIR)
const dispatch = hyperdispatch.namespace('jam')

dispatch.register({
  name: 'add-message',
  requestType: '@dispatch/add-message'
})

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

rpc.register({
  name: 'send-message',
  request: { name: '@rpc/send-message-req', send: true }
})

rpc.register({
  name: 'subscribe-events',
  request: { name: '@rpc/subscribe-events-req' },
  response: { name: '@rpc/subscribe-events-resp', stream: true }
})

rpc.register({
  name: 'get-events',
  request: { name: '@rpc/get-events-req' },
  response: { name: '@rpc/get-events-resp' }
})

rpc.register({
  name: 'go-to-room',
  request: { name: '@rpc/go-to-room-req' },
  response: { name: '@rpc/go-to-room-resp' }
})

HRPCBuilder.toDisk(hrpc)
banner('RPC')
