import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

import Hyperschema from 'hyperschema'
import HRPCBuilder from 'hrpc'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const SCHEMA_DIR = path.join(__dirname, 'schema')
const RPC_DIR = path.join(SCHEMA_DIR, 'rpc')
const HRPC_SCHEMA_DIR = path.join(RPC_DIR, 'schema')
const HRPC_RPC_DIR = path.join(RPC_DIR, 'hrpc')

function banner(msg) {
  console.log(`✅ ${msg}`)
}

const schema = Hyperschema.from(HRPC_SCHEMA_DIR)
const ns = schema.namespace('app')

ns.register({
  name: 'ready',
  fields: []
})

ns.register({
  name: 'hello-request',
  fields: [{ name: 'name', type: 'string' }]
})

ns.register({
  name: 'hello-response',
  fields: [{ name: 'greeting', type: 'string' }]
})

Hyperschema.toDisk(schema)
banner('Schema')

const hrpc = HRPCBuilder.from(HRPC_SCHEMA_DIR, HRPC_RPC_DIR)
const rpc = hrpc.namespace('app')

rpc.register({
  name: 'ready',
  request: {
    name: '@app/ready',
    send: true
  }
})

rpc.register({
  name: 'hello',
  request: { name: '@app/hello-request' },
  response: { name: '@app/hello-response' }
})

HRPCBuilder.toDisk(hrpc)
banner('RPC')
