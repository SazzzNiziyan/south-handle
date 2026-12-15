/* Centralized soundtrack registry — the single source of truth for the music
   player (engine playback + AudioControls UI both consume this list).

   Files are user-supplied locals. Originals live untouched in the workspace
   `music/` directory (audio/ + images/); production copies sit in
   public/assets/music/<slug>/ under the supplied names. The supplied audio
   files were renamed by the user to short slugs (batman.mp3, avengers.mp3, …)
   — contents verified identical by byte size against the originally listed
   long filenames (e.g. "Alan Silvestri - Portals (From Avengers Endgame
   Audio Only).mp3" 4,877,720 B = avengers.mp3). Keep local only: distribution
   rights for these recordings are unconfirmed — do not upload/redistribute.

   Artwork (all supplied as .jpg in music/images/, copied beside each track):
   - demon-slayer-second-song-cover.jpg is the Tanjiro+Nezuko siblings image
     (byte-identical to the earlier Nezuko.jpg) → primary for track 6, the
     emotional sibling song "A Brother's Promise".
   - demon-slayer-tanjiro-no-uta-cover.jpg is a solo-Nezuko image
     (byte-identical to the earlier download.jpg) → track 7 (Ep.19 ending).
   Assignment follows image content per the original brief, not the filenames'
   apparent implication; filenames preserved as supplied.

   Durations probed with ffprobe at integration time (seconds). */
export interface MusicTrack {
  id: string;
  title: string;
  film: string;
  composer: string;
  audioPath: string;
  artworkPath?: string;
  artworkAltPath?: string;
  durationSec: number;
  /** placeholder-tile hue (degrees) used when no artwork was supplied */
  hue: number;
  status: 'ready';
}

const A = (slug: string, file: string) => encodeURI(`/assets/music/${slug}/${file}`);
const IMG = (slug: string, file: string) => `/assets/music/${slug}/${file}`;

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'batman',
    title: 'The Batman Theme',
    film: 'The Batman',
    composer: 'Not specified in supplied file',
    audioPath: A('batman', 'batman.mp3'),
    artworkPath: IMG('batman', 'batman-cover.jpg'),
    durationSec: 158,
    hue: 355,
    status: 'ready',
  },
  {
    id: 'avengers-portals',
    title: 'Portals',
    film: 'Avengers: Endgame',
    composer: 'Alan Silvestri',
    audioPath: A('avengers', 'avengers.mp3'),
    artworkPath: IMG('avengers', 'avengers-cover.jpg'),
    durationSec: 203,
    hue: 210,
    status: 'ready',
  },
  {
    id: 'interstellar-cornfield',
    title: 'Cornfield Chase',
    film: 'Interstellar',
    composer: 'Hans Zimmer',
    audioPath: A('interstellar', 'interstellar.mp3'),
    artworkPath: IMG('interstellar', 'interstellar-cover.jpg'),
    durationSec: 127,
    hue: 38,
    status: 'ready',
  },
  {
    id: 'joker-call-me-joker',
    title: 'Call Me Joker',
    film: 'Joker',
    composer: 'Hildur Guðnadóttir',
    audioPath: A('joker', 'joker.mp3'),
    artworkPath: IMG('joker', 'joker-cover.jpg'),
    durationSec: 289,
    hue: 150,
    status: 'ready',
  },
  {
    id: 'lalaland-mia-sebastian',
    title: "Mia & Sebastian's Theme",
    film: 'La La Land',
    composer: 'Justin Hurwitz',
    audioPath: A('lalaland', 'lalaland.mp3'),
    artworkPath: IMG('lalaland', 'lalaland-cover.jpg'),
    durationSec: 97,
    hue: 285,
    status: 'ready',
  },
  {
    id: 'demon-slayer-brothers-promise',
    title: "A Brother's Promise — Kamado Tanjiro no Uta",
    film: 'Demon Slayer: Kimetsu no Yaiba',
    composer: 'Go Shiina ft. Nami Nakagawa',
    audioPath: A('demon-slayer', 'demon-slayer-second-song.mp3'),
    artworkPath: IMG('demon-slayer', 'demon-slayer-second-song-cover.jpg'),
    artworkAltPath: IMG('demon-slayer', 'demon-slayer-tanjiro-no-uta-cover.jpg'),
    durationSec: 325,
    hue: 350,
    status: 'ready',
  },
  {
    id: 'demon-slayer-ep19',
    title: 'Kamado Tanjiro no Uta (Ep. 19 Ending Song)',
    film: 'Demon Slayer: Kimetsu no Yaiba',
    composer: 'Not specified in supplied file',
    audioPath: A('demon-slayer', 'demon-slayer-tanjiro-no-uta.mp3'),
    artworkPath: IMG('demon-slayer', 'demon-slayer-tanjiro-no-uta-cover.jpg'),
    durationSec: 326,
    hue: 350,
    status: 'ready',
  },
  {
    id: 'one-piece-gear5',
    title: 'Ore no Saikouchiten (Gear 5)',
    film: 'One Piece',
    composer: 'Kohei Tanaka',
    audioPath: A('one-piece', 'one-piece-gear5.mp3'),
    artworkPath: IMG('one-piece', 'one-piece-gear5-cover.jpg'),
    durationSec: 186,
    hue: 20,
    status: 'ready',
  },
  {
    id: 'aot-ashes-on-the-fire',
    title: 'Ashes on the Fire',
    film: 'Attack on Titan — Season 4',
    composer: 'Hiroyuki Sawano',
    audioPath: A('attack-on-titan', 'attack-on-titan.mp3'),
    artworkPath: IMG('attack-on-titan', 'attack-on-titan-cover.jpg'),
    durationSec: 308,
    hue: 15,
    status: 'ready',
  },
  {
    id: 'soft-piano',
    title: 'Soft Piano',
    film: 'SOLARIS opening theme',
    composer: 'Leberch (as supplied)',
    audioPath: A('soft-piano', 'soft-piano.mp3'),
    artworkPath: IMG('soft-piano', 'soft-piano-cover.jpg'),
    durationSec: 136,
    hue: 45,
    status: 'ready',
  },
];

export const DEFAULT_TRACK_ID = 'soft-piano';

export function trackById(id: string | null | undefined): MusicTrack | undefined {
  return MUSIC_TRACKS.find((t) => t.id === id);
}

export function nextTrackId(id: string | null | undefined, dir: 1 | -1 = 1): string {
  const i = Math.max(0, MUSIC_TRACKS.findIndex((t) => t.id === id));
  const n = MUSIC_TRACKS.length;
  return MUSIC_TRACKS[((i + dir) % n + n) % n].id;
}
