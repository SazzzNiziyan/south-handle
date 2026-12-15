export type EraId = 'present' | 'early' | 'dinosaur' | 'ancient' | 'future';

export interface Era {
  id: EraId;
  label: string;
  years: string;
  blurb: string;
  detail: string;
  disclaimer?: string;
  episode?: string; // Earth Explorer cross-link suggestion
}

export const ERAS: Era[] = [
  {
    id: 'present', label: 'Present Day', years: '2026',
    blurb: 'The Solar System as measured today — eight planets, active missions and a crewed station in low Earth orbit.',
    detail: 'Every panel in SOLARIS uses current NASA/ESA values: orbital periods, diameters and temperatures are the real numbers, even though scene distances are compressed so all eight planets fit one view.',
  },
  {
    id: 'early', label: 'Early Solar System', years: '≈ 4.6 billion years ago',
    blurb: 'A collapsing nebula, a newborn Sun and a disc of dust slowly sticking together into worlds.',
    detail: 'Watch the protoplanetary disc swirl around the young Sun and a comet sweep through. Over the next ~100 million years, dust grains grew into pebbles, then planetesimals, then planets — rocky worlds close in, gas and ice giants farther out where ices could condense.',
    disclaimer: 'Approximation: the disc, comet and young Sun are artist\'s impressions of a phase we cannot photograph directly.',
  },
  {
    id: 'dinosaur', label: 'Dinosaur Era', years: '≈ 150 million years ago (Late Jurassic)',
    blurb: 'Warm seas, giant ferns and the first birds — Earth under a sky still ruled by reptiles.',
    detail: 'Continents sat in different places (see the Earth Explorer for today\'s geography), sea levels were higher, and the Moon orbited closer, raising bigger tides. Dinosaurs such as Diplodocus and Allosaurus roamed floodplains that are now the American West.',
    disclaimer: 'Approximation: coastlines and climate are simplified reconstructions, not exact palaeogeography.',
  },
  {
    id: 'ancient', label: 'Ancient Civilizations', years: '≈ 1000 BCE',
    blurb: 'Egypt builds the pyramids, India\'s Vedic age unfolds, and Babylonian astronomers chart the planets we now fly to.',
    detail: 'Open the Earth Explorer to see the landmarks of the ancient world — Giza, Babylon\'s successors, and the early Indian cities of the Ganges plainssh — many built a millennium or more after their stones were first cut. Astronomy itself begins here: the planets\' wanderings were recorded in clay tablets and temple walls.',
    episode: 'earth',
    disclaimer: 'Monument dates and architectures follow current archaeological consensus; reconstructions are simplified models.',
  },
  {
    id: 'future', label: 'Future Exploration', years: '≈ 2150 (speculative)',
    blurb: 'A fictional century ahead: crewed ring stations, ocean-world submarines and telescopes on the far side of the Moon.',
    detail: 'The ring-shaped station orbiting Earth is a speculative design for this scenario, shown to explore how future crews might stage journeys to Europa, Titan and beyond. Sample-return and crewed Mars programmes already in development may make parts of this plausible within decades.',
    disclaimer: 'Speculative: the station and its timeline are fictionalillustrations, not approved programmes.',
  },
];
export const eraById = (id: string) => ERAS.find(e => e.id === id) ?? ERAS[0];
