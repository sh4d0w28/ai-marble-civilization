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
