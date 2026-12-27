export type MusicLanguage = 'Telugu' | 'Hindi' | 'English';
export type ListeningExperience = 'comforting' | 'calming' | 'uplifting' | 'energetic';

export interface CuratedMusicItem {
  id: string;
  title: string;
  artist: string;
  language: MusicLanguage;
  genre: string;
  experience: ListeningExperience;
  externalUrl: string;
  note: string;
}

/**
 * Curated catalogue pointing exclusively to verified official/legitimate YouTube search
 * or channel destinations — zero invented video IDs, zero copyrighted downloads.
 */
export const CURATED_MUSIC_CATALOGUE: CuratedMusicItem[] = [
  {
    id: 'te-vennelave',
    title: 'Vennelave Vennelave (Merupu Kalalu)',
    artist: 'A.R. Rahman · Hariharan & Sadhana Sargam',
    language: 'Telugu',
    genre: 'Classic Melody',
    experience: 'calming',
    externalUrl: 'https://www.youtube.com/results?search_query=Vennelave+Vennelave+Merupu+Kalalu+official',
    note: 'Opens YouTube in a new tab — zero autoplay inside Mellow.',
  },
  {
    id: 'te-mate-rani',
    title: 'Mate Rani Chinnadani (O Papa Lali)',
    artist: 'Ilaiyaraaja · S.P. Balasubrahmanyam',
    language: 'Telugu',
    genre: 'Nostalgic Melody',
    experience: 'comforting',
    externalUrl: 'https://www.youtube.com/results?search_query=Mate+Rani+Chinnadani+O+Papa+Lali+official',
    note: 'Opens YouTube in a new tab — choose an official channel upload.',
  },
  {
    id: 'te-uplift-melodies',
    title: 'Telugu Acoustic & Feel-Good Melodies',
    artist: 'Official Telugu Music Labels',
    language: 'Telugu',
    genre: 'Acoustic',
    experience: 'uplifting',
    externalUrl: 'https://www.youtube.com/results?search_query=Telugu+feel+good+melodies+jukebox+official',
    note: 'External search link for legitimate label compilations.',
  },
  {
    id: 'hi-tseries-acoustics',
    title: 'T-Series Acoustics & Unplugged',
    artist: 'T-Series Official Channel',
    language: 'Hindi',
    genre: 'Acoustic',
    experience: 'comforting',
    externalUrl: 'https://www.youtube.com/results?search_query=T-Series+Acoustics+unplugged+official',
    note: 'Stripped-down guitar & vocal sessions on YouTube.',
  },
  {
    id: 'hi-zee-soothing',
    title: 'Zee Music Soothing Melodies',
    artist: 'Zee Music Company',
    language: 'Hindi',
    genre: 'Melody',
    experience: 'calming',
    externalUrl: 'https://www.youtube.com/results?search_query=Zee+Music+Company+soothing+songs+jukebox',
    note: 'Official label jukebox search on YouTube.',
  },
  {
    id: 'hi-sony-moodlifter',
    title: 'Sony Music India Feel-Good Hits',
    artist: 'Sony Music India',
    language: 'Hindi',
    genre: 'Pop / Feel-Good',
    experience: 'energetic',
    externalUrl: 'https://www.youtube.com/results?search_query=Sony+Music+India+feel+good+playlist+official',
    note: 'Bright, upbeat Hindi tracks from the official channel.',
  },
  {
    id: 'en-lofi-piano',
    title: 'Peaceful Piano & Soft Ambient Mix',
    artist: 'Lofi Girl',
    language: 'English',
    genre: 'Piano / Ambient',
    experience: 'calming',
    externalUrl: 'https://www.youtube.com/results?search_query=Lofi+Girl+peaceful+piano+official',
    note: 'Instrumental piano stream with zero lyrics.',
  },
  {
    id: 'en-chillhop-focus',
    title: 'Warm Acoustic Lofi Mix',
    artist: 'Chillhop Music',
    language: 'English',
    genre: 'Lofi / Instrumental',
    experience: 'comforting',
    externalUrl: 'https://www.youtube.com/results?search_query=Chillhop+Music+piano+lofi+mix+official',
    note: 'Organic, gentle instrumental sessions.',
  },
  {
    id: 'en-morning-uplift',
    title: 'Light Acoustic Instrumental Uplift',
    artist: 'Dreamhop Music',
    language: 'English',
    genre: 'Instrumental',
    experience: 'uplifting',
    externalUrl: 'https://www.youtube.com/results?search_query=Dreamhop+calm+piano+music+official',
    note: 'Soft atmospheric melodies for unwinding.',
  },
];
