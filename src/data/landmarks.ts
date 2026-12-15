export interface Landmark {
  name: string;
  location: string;
  formed: string;
  why: string;
  wiki: string;
}

export const LANDMARKS: Record<string, Landmark[]> = {
  mercury: [
    { name: 'Caloris Basin', location: 'Northern hemisphere, ~1,550 km across', formed: 'One of the largest impact basins in the Solar System — a strike so powerful it likely triggered cracking and volcanism on the opposite side of the planet.', why: 'It records the violence of early Solar System bombardment and anchors Mercury\'s geological timeline.', wiki: 'Caloris_Basin' },
    { name: 'Rembrandt Basin', location: 'Southern hemisphere, ~715 km across', formed: 'A very old impact basin later flooded by smooth volcanic plains, discovered in MESSENGER images.', why: 'Its size ranking (second-largest on Mercury) helps date the planet\'s earliest crust.', wiki: 'Rembrandt_(crater)' },
  ],
  venus: [
    { name: 'Maxwell Montes', location: 'Ishtar Terra, ~11 km above mean surface', formed: 'Folded and faulted highland crust where converging tectonic stresses crumpled the surface, mapped by Magellan radar.', why: 'Venus\'s tallest mountains show how a stagnant-lid planet still deforms its crust without plate tectonics.', wiki: 'Maxwell_Montes' },
    { name: 'Maat Mons', location: 'Eastern hemisphere, ~8 km high, 395 km wide', formed: 'A broad shield volcano built by fluid lava flows; radar hints at possible recent eruptions.', why: 'A prime target for understanding whether Venus is still volcanically active today.', wiki: 'Maat_Mons' },
  ],
  earth: [
    { name: 'Mount Everest (Himalayas)', location: 'Nepal/China border, 8,849 m', formed: 'The Indian tectonic plate drives into Asia, crumpling marine sediments into the highest range on Earth — still rising a few millimetres a year.', why: 'Its uplift rate is a living example of continental collision, and its glaciers feed ~2 billion people downstream.', wiki: 'Mount_Everest' },
    { name: 'Grand Canyon', location: 'Arizona, USA — 446 km long', formed: 'The Colorado River incised through layered rock as the region was uplifted over the past ~6 million years, exposing ~2 billion years of strata.', why: 'A natural cross-section of Earth history used to calibrate the geological timescale.', wiki: 'Grand_Canyon' },
    { name: 'Amazon Basin', location: 'Northern South America, ~7 million km²', formed: 'The Amazon river system carved its basin as the Andes rose, diverting water eastward to the Atlantic.', why: 'It holds Earth\'s largest rainforest and river discharge — central to global carbon and water cycles.', wiki: 'Amazon_basin' },
    { name: 'Sahara Desert', location: 'North Africa, ~9.2 million km²', formed: 'Subtropical high pressure and drying after the African Humid Period (~5,500 years ago) turned savanna into desert.', why: 'The largest hot desert on Earth — and a record of how monsoons respond to orbital cycles.', wiki: 'Sahara' },
  ],
  mars: [
    { name: 'Olympus Mons', location: 'Tharsis region, ~22 km high, ~600 km wide', formed: 'A shield volcano built by fluid lava over hundreds of millions of years on a crust that barely moves — so one volcano could grow enormous.', why: 'The tallest volcano known; its size reveals how Mars\'s interior and crust differ from Earth\'s.', wiki: 'Olympus_Mons' },
    { name: 'Valles Marineris', location: 'Equatorial canyon system, ~4,000 km long', formed: 'The crust stretched and cracked as the Tharsis bulge grew; landslides and water later widened the chasms.', why: 'Longer than the USA is wide — it exposes layered rock recording Mars\'s climate shifts.', wiki: 'Valles_Marineris' },
    { name: 'Gale Crater', location: 'Equatorial Mars, ~154 km wide', formed: 'An impact crater later filled by a lake and sediments; layered mound Mount Sharp rises in its centre.', why: 'Curiosity found an ancient freshwater lake here — evidence Mars was once habitable.', wiki: 'Gale_(crater)' },
    { name: 'Jezero Crater', location: 'Northern Mars, ~45 km wide', formed: 'A lake basin fed by a river that built a delta ~3.5 billion years ago.', why: 'Perseverance is caching samples from this delta for possible return to Earth.', wiki: 'Jezero_(crater)' },
  ],
  jupiter: [
    { name: 'Great Red Spot', location: 'Southern hemisphere, wider than Earth', formed: 'A giant anticyclonic storm — possibly observed since the 1600s, certainly since the 1830s — sustained by Jupiter\'s powerful jet streams.', why: 'The longest-lived storm known; Juno is probing its depth and how it is shrinking.', wiki: 'Great_Red_Spot' },
    { name: 'Atmospheric Bands & Zones', location: 'Global cloud decks', formed: 'Opposing east–west jet streams shear ammonia clouds into alternating bright zones and dark belts.', why: 'They let scientists model giant-planet weather applicable to exoplanet atmospheres.', wiki: 'Atmosphere_of_Jupiter' },
  ],
  saturn: [
    { name: 'Ring System', location: '92,000–136,775 km from Saturn\'s centre', formed: 'Countless water-ice particles — from dust to house-sized boulders — likely from a moon torn apart by tides within the last few hundred million years.', why: 'Rings are a laboratory for disk physics that also explains how planets form.', wiki: 'Rings_of_Saturn' },
    { name: 'Cassini Division', location: 'Between the A and B rings, ~4,800 km wide', formed: 'Gravitational resonances with the moon Mimas pump particles out of this gap into other orbits.', why: 'Named for Giovanni Cassini (1675); its resonance structure reveals ring–moon dynamics.', wiki: 'Cassini_Division' },
    { name: 'Titan', location: 'Moon, 1.22 million km from Saturn', formed: 'Accreted from Saturn\'s nebula; a thick nitrogen atmosphere drives a methane weather cycle.', why: 'Huygens landed here in 2005 — lakes and rivers of liquid methane under an orange sky.', wiki: 'Titan_(moon)' },
    { name: 'Enceladus', location: 'Moon, ~238,000 km from Saturn', formed: 'A salty subsurface ocean forced through tiger-stripe fractures at the south pole.', why: 'Its geysers spray ocean water into space — a possible habitat to search for life.', wiki: 'Enceladus' },
  ],
  uranus: [
    { name: 'Atmospheric Features', location: 'Methane-rich atmosphere, −224 °C recorded', formed: 'A frigid ice-giant atmosphere of hydrogen, helium and methane, with high hazes smoothing most cloud contrast.', why: 'The coldest measured planetary atmosphere — a benchmark for ice-giant models awaiting an orbiter.', wiki: 'Uranus' },
    { name: 'Miranda\'s Verona Rupes', location: 'Moon Miranda, cliff ~20 km high', formed: 'Patchwork coronae terrain suggests resurfacing by ancient cryovolcanism and tectonic renewal.', why: 'Miranda\'s chasm is among the tallest cliffs known — a puzzle of how a tiny moon resurfaced.', wiki: 'Miranda_(moon)' },
  ],
  neptune: [
    { name: 'Great Dark Spot', location: 'Southern hemisphere (Voyager 2, 1989)', formed: 'A high-pressure storm system; the one seen by Voyager had vanished by 1994, replaced by others.', why: 'Shows Neptune\'s fast-evolving weather — a new dark spot appears every few years.', wiki: 'Great_Dark_Spot' },
    { name: 'Triton', location: 'Captured Kuiper Belt moon, retrograde orbit', formed: 'Icy plains of nitrogen frost with cantaloupe terrain and active nitrogen geysers.', why: 'Voyager\'s flyby showed a captured world still geologically active at 30 AU.', wiki: 'Triton_(moon)' },
  ],
  pluto: [
    { name: 'Tombaugh Regio (the Heart)', location: 'Equatorial hemisphere, ~1,000+ km', formed: 'A glacier of nitrogen ice (Sputnik Planitia) so massive it may have reoriented Pluto\'s spin axis.', why: 'New Horizons (2015) revealed convection cells — proof Pluto is geologically alive.', wiki: 'Tombaugh_Regio' },
  ],
};
export const landmarksFor = (id: string) => LANDMARKS[id] ?? [];
