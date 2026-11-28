export type AvatarId =
  | 'kucing-hoodie'
  | 'robot-mini'
  | 'ksatria-kopi'
  | 'penyihir-bug'
  | 'rubah-piksel'
  | 'bebek-koding'
  | 'ninja-sinyal'
  | 'alien-kampus';

export interface ChibiAvatarPreset {
  id: AvatarId;
  name: string;
  tagline: string;
  palette: Record<string, string>;
  grid: string[]; // 16 rows x 16 cols
}

export interface AvatarBgSwatch {
  id: string;
  label: string;
  hex: string;
  borderHex: string;
}

export const AVATAR_BG_SWATCHES: AvatarBgSwatch[] = [
  { id: 'teal', label: 'Teal', hex: '#0BC2CF', borderHex: '#088F99' },
  { id: 'lime', label: 'Lime', hex: '#A3EA2A', borderHex: '#76B314' },
  { id: 'amber', label: 'Amber', hex: '#F59E0B', borderHex: '#B45309' },
  { id: 'sky', label: 'Biru', hex: '#38BDF8', borderHex: '#0284C7' },
  { id: 'coral', label: 'Merah', hex: '#FB7185', borderHex: '#E11D48' },
  { id: 'slate', label: 'Abu', hex: '#64748B', borderHex: '#334155' },
];

export const DEFAULT_AVATAR_ID: AvatarId = 'kucing-hoodie';
export const DEFAULT_AVATAR_COLOR = '#0BC2CF';

export const CHIBI_AVATARS: ChibiAvatarPreset[] = [
  {
    id: 'kucing-hoodie',
    name: 'Kucing Hoodie',
    tagline: 'Santai tapi cepat',
    palette: {
      K: '#111827',
      O: '#FB923C',
      L: '#FDBA74',
      W: '#FFF7ED',
      P: '#FDA4AF',
      T: '#0BC2CF',
      D: '#0E7490',
    },
    grid: [
      '..KK........KK..',
      '.KOOK......KOOK.',
      '.KOLOKKKKKKOLOK.',
      '.KOOOOOOOOOOOOK.',
      '.KOOOOOOOOOOOOK.',
      '.KOKWOOOOOOKWOK.',
      '.KOKKOOOOOOKKOK.',
      '.KOPOOKKKKOOPOK.',
      '..KOOOOOOOOOOK..',
      '..KTTTTTTTTTTK..',
      '.KTTDDDDDDDDTTK.',
      '.KTTDDDDDDDDTTK.',
      '.KTTDDDDDDDDTTK.',
      '..KTTTTTTTTTTK..',
      '...KKK....KKK...',
      '................',
    ],
  },
  {
    id: 'robot-mini',
    name: 'Robot Mini',
    tagline: 'Hitung tanpa lelah',
    palette: {
      K: '#111827',
      Y: '#A3EA2A',
      G: '#CBD5E1',
      S: '#94A3B8',
      D: '#1E293B',
      C: '#0BC2CF',
      W: '#F8FAFC',
    },
    grid: [
      '.......KK.......',
      '......KYYK......',
      '.......KK.......',
      '...KKKKKKKKKK...',
      '..KGGGGGGGGGGK..',
      '..KGDDDDDDDDGK..',
      '..KGDCCDDCCDGK..',
      '..KGDDDDDDDDGK..',
      '..KGDDDDDDDDGK..',
      '..KSSSSSSSSSSK..',
      '.KKGGGGGGGGGGKK.',
      '.KGGCCCCCCCCGGK.',
      '.KGGCCCCCCCCGGK.',
      '..KSSSSSSSSSSK..',
      '...KKK....KKK...',
      '................',
    ],
  },
  {
    id: 'ksatria-kopi',
    name: 'Ksatria Kopi',
    tagline: 'Tahan begadang',
    palette: {
      K: '#111827',
      R: '#EF4444',
      S: '#E2E8F0',
      M: '#94A3B8',
      D: '#334155',
      F: '#FDE68A',
      B: '#0284C7',
    },
    grid: [
      '.....KKKKKK.....',
      '....KRRRRRRK....',
      '...KKKKKKKKKK...',
      '..KSSSSSSSSSSK..',
      '..KSSMMMMMMSSK..',
      '..KSDDDDDDDDSK..',
      '..KSDWFFFFWDSK..',
      '..KSDFFFFFFDSK..',
      '..KSSMMMMMMSSK..',
      '..KBBBBBBBBBBK..',
      '.KBBSSSSSSSSBBK.',
      '.KBBSSSSSSSSBBK.',
      '..KBBBBBBBBBBK..',
      '..KDDDDDDDDDDK..',
      '...KKK....KKK...',
      '................',
    ].map((row) => row.replace(/W/g, 'K')),
  },
  {
    id: 'penyihir-bug',
    name: 'Penyihir Kode',
    tagline: 'Pembasmi error',
    palette: {
      K: '#111827',
      H: '#0F766E',
      T: '#14B8A6',
      Y: '#F59E0B',
      F: '#FED7AA',
      W: '#FFFFFF',
      B: '#1E3A8A',
    },
    grid: [
      '.......KK.......',
      '......KHHK......',
      '.....KHHHHK.....',
      '....KHHHHHHK....',
      '..KKTTTTTTTTKK..',
      '.KYYYYYYYYYYYYK.',
      '..KFFFFFFFFFFK..',
      '..KFKWFFFFKWKK..',
      '..KFKKFFFFKKFK..',
      '..KFFFFFFFFFFK..',
      '..KBBBBBBBBBBK..',
      '.KBBTTTTTTTTBBK.',
      '.KBBTTTTTTTTBBK.',
      '..KBBBBBBBBBBK..',
      '...KKK....KKK...',
      '................',
    ],
  },
  {
    id: 'rubah-piksel',
    name: 'Rubah Piksel',
    tagline: 'Lincah & jeli',
    palette: {
      K: '#111827',
      R: '#EA580C',
      O: '#F97316',
      W: '#FFFBEB',
      G: '#15803D',
      Y: '#FACC15',
    },
    grid: [
      '.KK..........KK.',
      '.KORK......KROK.',
      '.KOORKKKKKKROOK.',
      '.KOOOOOOOOOOOOK.',
      '.KOOOOOOOOOOOOK.',
      '.KOKWOOOOOOKWOK.',
      '.KOWWOOOOOOWWOK.',
      '.KWWWWKKKKWWWWK.',
      '..KWWWWWWWWWWK..',
      '..KGGGGGGGGGGK..',
      '.KGGYYYYYYYYGGK.',
      '.KGGGGGGGGGGGGK.',
      '..KGGGGGGGGGGK..',
      '..KRRRRRRRRRRK..',
      '...KKK....KKK...',
      '................',
    ],
  },
  {
    id: 'bebek-koding',
    name: 'Bebek Koding',
    tagline: 'Debug pakai bebek',
    palette: {
      K: '#111827',
      Y: '#FACC15',
      L: '#FEF08A',
      O: '#F97316',
      W: '#FFFFFF',
      B: '#0EA5E9',
    },
    grid: [
      '.....KKKKKK.....',
      '....KYYYYYYK....',
      '...KYYYYYYYYK...',
      '..KYYKKKKKKYYK..',
      '..KYKKWKKKWKKYK.',
      '..KYKKKKKKKKKYK.',
      '..KYYOOOOOOYYK..',
      '..KYYOOOOOOYYK..',
      '...KYYYYYYYYK...',
      '..KBBBBBBBBBBK..',
      '.KBBLLLLLLLLBBK.',
      '.KBBLLLLLLLLBBK.',
      '..KBBBBBBBBBBK..',
      '...KOOOOOOOOOK..',
      '...KKK....KKK...',
      '................',
    ],
  },
  {
    id: 'ninja-sinyal',
    name: 'Ninja Sinyal',
    tagline: 'Cepat & senyap',
    palette: {
      K: '#111827',
      D: '#1E293B',
      L: '#A3EA2A',
      F: '#FDE68A',
      W: '#FFFFFF',
      S: '#475569',
    },
    grid: [
      '....KKKKKKKK....',
      '...KDDDDDDDDK...',
      '..KLLLLLLLLLLK..',
      '..KDDDDDDDDDDK..',
      '..KDFFFFFFFFDK..',
      '..KDFKWFFWKFDK..',
      '..KDFKKFFKKFDK..',
      '..KDDDDDDDDDDK..',
      '..KDDDDDDDDDDK..',
      '.KSSSSSSSSSSSSK.',
      '.KSDDLLLLLLDDSK.',
      '.KSDDDDDDDDDDSK.',
      '..KDDDDDDDDDDK..',
      '..KSSSSSSSSSSK..',
      '...KKK....KKK...',
      '................',
    ],
  },
  {
    id: 'alien-kampus',
    name: 'Alien Kampus',
    tagline: 'Dari planet tugas',
    palette: {
      K: '#111827',
      G: '#A3EA2A',
      D: '#4D7C0F',
      W: '#FFFFFF',
      T: '#0BC2CF',
      B: '#0F172A',
    },
    grid: [
      '..KK........KK..',
      '..KGK......KGK..',
      '...KGKKKKKKGK...',
      '..KGGGGGGGGGGK..',
      '..KGGGGGGGGGGK..',
      '.KGGKKWGGWKKGGK.',
      '.KGGKKKGGKKKGGK.',
      '.KGGGGGGGGGGGGK.',
      '..KGGGDDDDGGGK..',
      '..KTTTTTTTTTTK..',
      '.KTTBBBBBBBBTTK.',
      '.KTTBBBBBBBBTTK.',
      '..KTTTTTTTTTTK..',
      '...KDDDDDDDDK...',
      '...KKK....KKK...',
      '................',
    ],
  },
];

export function getChibiPreset(avatarId?: string | null): ChibiAvatarPreset {
  return CHIBI_AVATARS.find((a) => a.id === avatarId) || CHIBI_AVATARS[0];
}
