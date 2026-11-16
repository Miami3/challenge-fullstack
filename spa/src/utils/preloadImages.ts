/**
 * Resolves once every image has loaded (or failed, or `timeoutMs` passed),
 * so a broken cover never blocks the page forever.
 */
export function preloadImages(urls: (string | undefined)[], timeoutMs = 10_000): Promise<void> {
  const loads = urls
    .filter((url): url is string => !!url)
    .map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image()
          img.onload = img.onerror = () => resolve()
          img.src = url
        }),
    )
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, timeoutMs))
  return Promise.race([Promise.all(loads).then(() => undefined), timeout])
}
