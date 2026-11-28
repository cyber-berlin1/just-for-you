import { GALLERY_PHOTOS } from '../data/memories';

export interface GalleryConfig {
  NAME: string;
  HIS_NAME: string;
  PHOTO_SRC: string;
  MEMORIES: string[];
  PLAQUE_SUBTITLE: string;
  PLAQUE_YEAR: string;
  SUB: string;
  FOREVER: string;
  MESSAGE: string;
  NO_LINES: string[];
  WIN_TITLE: string;
  WIN_MSG: string;
}

export const GALLERY_CONFIG: GalleryConfig = {
  NAME: 'Yashra',
  HIS_NAME: 'Berlin',
  PHOTO_SRC: GALLERY_PHOTOS[0] ?? '',
  MEMORIES: GALLERY_PHOTOS,
  PLAQUE_SUBTITLE: 'Portrait of the love of my life',
  PLAQUE_YEAR: '2026',
  SUB: 'i made you a whole museum 🥹',
  FOREVER: 'forever starts now ❤️',
  MESSAGE:
    'From the day I met you, ordinary moments became my favourite ones. You are my calm, my laughter and my home. I want every tomorrow with you.',
  NO_LINES: [
    'baby... the other button 👀',
    'i made you a whole museum 🥺',
    "okay now you're doing it on purpose 🙄",
    'the YES button is getting bigger...',
    'this button is shy. try the other one 💕',
    'pretty please? 🥺',
    'error: no is unavailable today',
    'okay... last chance? 🥹',
  ],
  WIN_TITLE: 'You said yes.',
  WIN_MSG:
    '{name}, you just made me the happiest person alive. Our best chapter starts now.',
};
