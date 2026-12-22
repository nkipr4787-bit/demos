import {createService, submission, lookup} from './integration.mjs'
import {runPipeline} from './pipeline.mjs'

const service = createService()
let busy = false
self.onmessage = async ({data}) => {
  if (busy) return
  busy = true
  const stage = async (id, text, state = 'running', checks) => {
    postMessage({kind: 'stage', id, text, state, checks})
    if (state === 'running' && !data.reduced) {
      await new Promise(resolve => setTimeout(resolve, 380))
    }
  }
  try {
    if (data.kind === 'release') {
      const result = await runPipeline(service, data.change, stage)
      postMessage({kind: 'release', ...result})
    } else {
      const retry = data.kind === 'retry'
      const request = retry ? lookup(data.application) : submission(data.file, data.document)
      const response = await service.handle(request, {stall: !retry && data.stall, stage})
      const body = await response.json()
      postMessage({
        kind: 'response', status: response.status, body, count: service.count,
        route: request.method + ' ' + new URL(request.url).pathname,
        audit: service.audit.at(-1)
      })
    }
  } catch {
    postMessage({kind: 'error'})
  } finally {
    busy = false
  }
}
