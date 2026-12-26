import assert from 'node:assert/strict'
import test from 'node:test'
import { groupHeadroom } from './resources.mjs'

const headroom = files => groupHeadroom(path => {
  if (path === '/proc/self/cgroup') return '0::/shared/render\n'
  return files[path.slice('/sys/fs/cgroup/'.length)]
})

test('a shared parent can throttle an unlimited renderer before its hard limit', () => {
  const files = {
    'shared/render/memory.current': '110', 'shared/render/memory.max': 'max',
    'shared/memory.current': '720', 'shared/memory.high': '800', 'shared/memory.max': '1200',
  }
  assert.equal(headroom(files), 80)
  assert.equal(headroom({ ...files, 'shared/render/memory.max': '160' }), 50)
  assert.equal(headroom({ ...files, 'shared/memory.current': '850' }), 0)
})

test('missing cgroup information leaves the system estimate alone', () => {
  assert.equal(headroom({}), Infinity)
  assert.equal(groupHeadroom(() => { throw Error('unavailable') }), Infinity)
  assert.equal(groupHeadroom(() => '0::/../../outside'), Infinity)
  assert.equal(groupHeadroom(path => path === '/proc/self/cgroup' ? '0::/' : path.endsWith('current') ? '50' : '90'), 40)
})
