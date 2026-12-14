import { describe, expect, it } from 'vitest'
import { isSafeExternalUrl, isTrustedUrl } from './urls'

const devUrl = 'http://localhost:5173/'
const packagedUrl = 'file:///C:/app/out/renderer/index.html'

describe('isTrustedUrl', () => {
  it('accepts the renderer origin in development', () => {
    expect(isTrustedUrl('http://localhost:5173/notes', devUrl)).toBe(true)
  })

  it('rejects hosts that merely share a prefix', () => {
    expect(isTrustedUrl('http://localhost:5173.evil.com/notes', devUrl)).toBe(false)
  })

  it('rejects a different port or protocol', () => {
    expect(isTrustedUrl('http://localhost:4000/', devUrl)).toBe(false)
    expect(isTrustedUrl('https://localhost:5173/', devUrl)).toBe(false)
  })

  it('accepts the packaged index document with hash routing', () => {
    expect(isTrustedUrl(`${packagedUrl}#/notes`, packagedUrl)).toBe(true)
  })

  it('rejects other local files', () => {
    expect(isTrustedUrl('file:///C:/app/out/renderer/other.html', packagedUrl)).toBe(false)
    expect(isTrustedUrl('file:///C:/Windows/system32/calc.exe', packagedUrl)).toBe(false)
  })

  it('rejects malformed urls', () => {
    expect(isTrustedUrl('not a url', devUrl)).toBe(false)
  })
})

describe('isSafeExternalUrl', () => {
  it('allows http, https and mailto', () => {
    expect(isSafeExternalUrl('https://example.com')).toBe(true)
    expect(isSafeExternalUrl('http://example.com')).toBe(true)
    expect(isSafeExternalUrl('mailto:dev@example.com')).toBe(true)
  })

  it('rejects file and custom protocols', () => {
    expect(isSafeExternalUrl('file:///C:/Windows/system32/calc.exe')).toBe(false)
    expect(isSafeExternalUrl('smb://server/share')).toBe(false)
    expect(isSafeExternalUrl('javascript:alert(1)')).toBe(false)
  })
})
