import { INPUT } from '../config'
import { useMediaQuery } from './useMediaQuery'

export type ResolvedInputMode = 'keypad' | 'native'

// Touch screens get the on-screen keypad (no OS keyboard covering the photo);
// mouse and keyboard devices get a real text field. The native app forces 'keypad'.
export function useInputMode(): ResolvedInputMode {
  const coarse = useMediaQuery('(pointer: coarse)')
  if (INPUT.mode !== 'auto') return INPUT.mode
  return coarse ? 'keypad' : 'native'
}
