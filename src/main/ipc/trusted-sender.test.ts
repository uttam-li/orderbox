import { describe, expect, it } from 'vitest'
import { isTrustedIpcSender } from './trusted-sender'

function eventWith(frame: { url: string } | null, mainFrame: { url: string }) {
  return { sender: { mainFrame }, senderFrame: frame }
}

describe('isTrustedIpcSender', () => {
  const topFrame = { url: 'file:///app/index.html' }

  it('accepts only the main frame when its URL is trusted', () => {
    expect(isTrustedIpcSender(eventWith(topFrame, topFrame), () => true)).toBe(true)
    expect(isTrustedIpcSender(eventWith(topFrame, topFrame), () => false)).toBe(false)
  })

  it('rejects subframes and missing frames', () => {
    const childFrame = { url: 'file:///app/index.html' }
    expect(isTrustedIpcSender(eventWith(childFrame, topFrame), () => true)).toBe(false)
    expect(isTrustedIpcSender(eventWith(null, topFrame), () => true)).toBe(false)
  })
})
