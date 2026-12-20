/**
 * The three presentations of the one LUMA identity. All three are derived from
 * the same approved atlas (see scripts/luma-variants/build-sheets.py) and share
 * the gaze mapping, pose map, tail and paw geometry.
 */
export type FoxLook = 'color' | 'pixel' | 'calm'

export function foxSheetUrl(look: FoxLook, sheet: 'directions' | 'reactions') {
  return look === 'color'
    ? `/mascots/fox-${sheet}.webp`
    : `/mascots/${look}/fox-${sheet}.webp`
}

export interface FoxPalette {
  orange: string
  shade: string
  cream: string
  line: string
  gold: string
  goldLight: string
  goldLine: string
  violet: string
  leaf: string
  leafLine: string
  scarf: string
  scarfLine: string
  jewel: string
}

const color: FoxPalette = {
  orange: '#f07838',
  shade: '#d9622a',
  cream: '#f8e0c8',
  line: '#2a1410',
  gold: '#f0b429',
  goldLight: '#fff3bf',
  goldLine: '#7a4b00',
  violet: '#7351bc',
  leaf: '#4f9d69',
  leafLine: '#2f6a45',
  scarf: '#3a9d9a',
  scarfLine: '#1f6665',
  jewel: '#d6455d',
}

export const foxPalette: Record<FoxLook, FoxPalette> = {
  color,
  // The pixel look keeps the fox's own colours; Pixelize snaps the shapes to the grid.
  pixel: { ...color, violet: '#b78cff' },
  calm: {
    orange: '#9fbca9',
    shade: '#7f9f8c',
    cream: '#f3f0e6',
    line: '#1d3328',
    gold: '#c8b86a',
    goldLight: '#efe7c4',
    goldLine: '#5d5421',
    violet: '#2f5d46',
    leaf: '#5f8f6f',
    leafLine: '#1d3328',
    scarf: '#2f5d46',
    scarfLine: '#1d3328',
    jewel: '#2f5d46',
  },
}
