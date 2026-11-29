// Design tokens for the Paytm clone.
// Brand colours are the publicly reported Paytm navy and cyan; everything else is a
// quiet neutral ramp so the brand colours carry the identity (unslop: quiet chrome).

export const color = {
  navy: '#172B75',
  navyPressed: '#0F1F5C',
  cyan: '#00BCF1',
  cyanInk: '#0A8FC2', // cyan dark enough to read as text on white (4.5:1)
  cyanTint: '#E6F7FD',
  cyanTintStrong: '#CDEFFB',

  bg: '#F3F4F6', // app background behind cards
  surface: '#FFFFFF',
  surfaceSunken: '#F7F8FA',
  hairline: 'rgba(23, 27, 38, 0.08)',

  text: '#16181D',
  textSecondary: '#5B6170',
  textMuted: '#8A90A0',
  onNavy: '#FFFFFF',

  success: '#1FA85A',
  successTint: '#E7F6EE',
  danger: '#D93C3C',
  dangerTint: '#FDECEC',
  warning: '#B97A00',
  gold: '#C8961E',
  goldTint: '#FBF3DD',
  heart: '#E5383B',
  black: '#000000',
};

// 4px grid
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 28, 8: 32, 10: 40, 12: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 } as const;

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const size = { xs: 11, sm: 12, md: 14, base: 15, lg: 17, xl: 20, h2: 24, h1: 28, amount: 40 } as const;

export const shadow = {
  card: {
    shadowColor: '#0B1020',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  float: {
    shadowColor: '#0B1020',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
};

export const icon = { stroke: 1.75, sm: 18, md: 22, lg: 26 } as const;

// Avatar background tints, picked by name hash so a person keeps one colour everywhere.
export const avatarTints = [
  { bg: '#C9F1E6', fg: '#0E6B53' },
  { bg: '#FBD9DD', fg: '#A0233A' },
  { bg: '#DCE4FF', fg: '#26338F' },
  { bg: '#FFE7C7', fg: '#8A4B00' },
  { bg: '#E6DDFB', fg: '#4B2C99' },
  { bg: '#D3F0FB', fg: '#0B5F82' },
  { bg: '#E3EFD3', fg: '#3F6B12' },
];
