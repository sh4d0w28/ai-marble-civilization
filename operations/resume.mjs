// The viewer can fall back to a fresh championship on an incompatible save.
// A recording host must preserve its last checkpoint instead of overwriting it.
export class ResumeError extends Error {}

export function verifyResume(status, saved, release) {
  // Older packages (before live updates) do not expose a release ID.
  if (status.release !== undefined && status.release !== release)
    throw new ResumeError('Unexpected game release ' + status.release)
  if (!saved) return
  for (const key of ['seed', 'number', 'attempt', 'revision']) {
    if (status[key] !== saved[key])
      throw new ResumeError('Checkpoint mismatch for ' + key)
  }
  if ('scores' in status && JSON.stringify(status.scores) !== JSON.stringify(saved.scores))
    throw new ResumeError('Checkpoint mismatch for standings')
  if (!Array.isArray(saved.kinds) || JSON.stringify(status.layout) !== JSON.stringify(saved.kinds))
    throw new ResumeError('Checkpoint mismatch for course layout')
}

// The last durable checkpoint is the cursor for scored heats. A void
// advances the attempt only. Three voids reset the course and attempt.
export function acceptResult(previous,next){
  if(previous&&JSON.stringify(previous)===JSON.stringify(next))return false
  const heat=previous?.number??1
  const attempt=previous?.attempt??0
  if(next.last?.heat!==heat||next.number!==heat+(next.last.voided?0:1)||
     next.attempt!==(next.last.voided?(attempt+1)%3:0))
    throw new ResumeError('Out-of-order heat checkpoint')
  if(next.last.voided){
    if(JSON.stringify(next.scores)!==JSON.stringify(previous?.scores))
      throw new ResumeError('Void changed standings')
  }else if(next.last.places?.length!==8||new Set(next.last.places.map(p=>p.id)).size!==8)
    throw new ResumeError('Incomplete finish order')
  return true
}
