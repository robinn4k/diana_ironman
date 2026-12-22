import { exportBackup, logBackup } from '../db/repo'
import { today } from './clock'

export type SaveResult = 'saved' | 'cancelled' | 'failed'

/** Se prepara antes del toque: en iOS, compartir debe ocurrir justo después de la pulsación. */
export async function prepareBackup(): Promise<File> {
  return new File([await exportBackup()], `lazy-iron-${today()}.json`, { type: 'application/json' })
}
export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
export async function shareFile(file: File): Promise<SaveResult> {
  if (!navigator.canShare?.({ files: [file] })) { downloadFile(file); return 'saved' }
  try {
    await navigator.share({ files: [file] })
    return 'saved'
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled'
    downloadFile(file)
    return 'saved'
  }
}
export const rememberBackup = () => logBackup(today())
