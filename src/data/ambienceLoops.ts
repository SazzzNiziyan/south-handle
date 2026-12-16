/* User-supplied ambience loop registry — the single source of truth mapping
   each soundscape environment to its supplied recording. The engine plays
   these as looping decks through the ambient bus (see src/audio/engine.ts);
   the previous synthesized noise layers remain only as a load-failure fallback.

   Originals live untouched in the workspace `Ambience/` directory; production
   copies sit in public/assets/ambience/ under the supplied names:
   - space-ambience.mp3   → space (33.6 s loop)
   - desert-ambience.mp3  → sahara (125.7 s)
   - forest-ambience.mov  → amazon (75.8 s): the .mov container held an MP3
     audio stream, stream-copied to forest-ambience.mp3 because browsers do
     not reliably play .mov audio; contents unchanged (3,033,767 B).
   - city-ambience.mp3    → city (489.8 s)
   Durations probed with ffprobe at integration time (seconds). Files are
   user-supplied locals — distribution rights for these recordings are
   unconfirmed, same status as the soundtrack MP3s in musicTracks.ts. */
import type { Soundscape } from '../audio/engine';

export interface AmbienceLoop {
  env: Soundscape;
  /** served path under public/ */
  src: string;
  /** filename exactly as supplied in Ambience/ */
  suppliedName: string;
  durationSec: number;
}

const A = (file: string) => encodeURI(`/assets/ambience/${file}`);

export const AMBIENCE_LOOPS: Record<Soundscape, AmbienceLoop> = {
  space: { env: 'space', src: A('space-ambience.mp3'), suppliedName: 'space-ambience.mp3', durationSec: 34 },
  sahara: { env: 'sahara', src: A('desert-ambience.mp3'), suppliedName: 'desert-ambience.mp3', durationSec: 126 },
  amazon: { env: 'amazon', src: A('forest-ambience.mp3'), suppliedName: 'forest-ambience.mov (audio stream extracted)', durationSec: 76 },
  city: { env: 'city', src: A('city-ambience.mp3'), suppliedName: 'city-ambience.mp3', durationSec: 490 },
};

export function ambienceLoopFor(env: Soundscape): AmbienceLoop {
  return AMBIENCE_LOOPS[env];
}
