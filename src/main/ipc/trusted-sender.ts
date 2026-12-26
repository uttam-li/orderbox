import { isTrustedAppUrl } from '../security/urls'

type FrameLike = { url: string }

/**
 * Only the application's own top-level frame may invoke a business handler.
 * Disposed frames can throw on access, so that case is treated as untrusted.
 */
export function isTrustedIpcSender(
  event: { sender: { mainFrame: FrameLike }; senderFrame: FrameLike | null },
  trustUrl: (candidate: string) => boolean = isTrustedAppUrl
): boolean {
  try {
    return (
      event.senderFrame !== null &&
      event.senderFrame === event.sender.mainFrame &&
      trustUrl(event.senderFrame.url)
    )
  } catch {
    return false
  }
}
