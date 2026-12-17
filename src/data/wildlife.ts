/* Amazon species appended below — see AMAZON_ANIMALS export at end of file.
   NOTE (2026-12-15 Amazon cleanup): the Amazon runtime environment is
   unmounted; AMAZON_ANIMALS / AMAZON_ANIMALS_2 / ALL_AMAZON_ANIMALS /
   AMAZON_PLANTS are PRESERVED metadata for the rebuilt forest environment.
   Nothing imports them at runtime until re-wired. Animal GLBs + registry
   entries (sketchfabAssets.ts) remain live. See docs/amazon-animal-audit.md. */

export interface Species {
  id: string;
  common: string;
  latin: string;
  habitat: string;
  diet: string;
  behaviour: string;
  adaptations: string;
  status: string;
  kind: 'camel' | 'fox' | 'antelope' | 'gazelle' | 'lizard' | 'scorpion' | 'jaguar' | 'capybara' | 'anteater' | 'tapir' | 'monkey' | 'toucan' | 'macaw' | 'snake' | 'frog' | 'dolphin' | 'caiman' | 'wolf';
  colors: { body: string; belly?: string; accent?: string };
}

export const SAHARA_ANIMALS: Species[] = [
  { id: 'camel', common: 'Dromedary Camel', latin: 'Camelus dromedarius', habitat: 'Open desert erg and stony hamada', diet: 'Herbivore — thorny scrub, dry grass, acacia leaves', behaviour: 'Travels in caravans; rests during midday heat, grazes at dawn and dusk.', adaptations: 'Stores fat in its single hump; can go weeks without water; closable nostrils and long lashes keep out sand.', status: 'Least Concern (domesticated; wild ancestor extinct)', kind: 'camel', colors: { body: '#c8a06a', belly: '#a8834f', accent: '#8a6a3f' } },
  { id: 'fennec', common: 'Fennec Fox', latin: 'Vulpes zerda', habitat: 'Sandy desert, dunes near scrub', diet: 'Omnivore — rodents, eggs, insects, seeds', behaviour: 'Nocturnal; digs burrows, hunting prey by sound with huge ears.', adaptations: 'Enormous ears radiate heat and hear prey underground; pale coat reflects sun; furry soles grip hot sand.', status: 'Least Concern', kind: 'fox', colors: { body: '#e8d0a0', belly: '#f5e8c8', accent: '#d8b880' } },
  { id: 'addax', common: 'Addax', latin: 'Addax nasomaculatus', habitat: 'Hyper-arid gravel plains and dunes', diet: 'Herbivore — desert grasses, ephemeral herbs', behaviour: 'Nomadic herds wander hundreds of kilometres tracking rare rain; mostly nocturnal.', adaptations: 'Can live its whole life without drinking — extracts water from food; pale coat reflects heat; broad hooves float on sand.', status: 'Critically Endangered', kind: 'antelope', colors: { body: '#e8ddc8', belly: '#f5efe0', accent: '#b8a888' } },
  { id: 'gazelle', common: 'Dorcas Gazelle', latin: 'Gazella dorcas', habitat: 'Desert margins, wadis and steppe', diet: 'Herbivore — leaves, shoots, desert grasses', behaviour: 'Small fast herds; freezes motionless when threatened, then bursts at 80 km/h.', adaptations: 'Can survive without free water; concentrates urine and stays cool by panting.', status: 'Vulnerable', kind: 'gazelle', colors: { body: '#d8b080', belly: '#f2e4c8', accent: '#8a6a48' } },
  { id: 'monitor', common: 'Desert Monitor', latin: 'Varanus griseus', habitat: 'Rocky desert, oases and riverbanks', diet: 'Carnivore — insects, eggs, rodents, other lizards', behaviour: 'Solitary active hunter by day; burrows to escape midday heat.', adaptations: 'Forked tongue tastes air for prey; tough skin limits water loss; powerful claws dig burrows.', status: 'Least Concern', kind: 'lizard', colors: { body: '#9a8a6a', belly: '#b8a888', accent: '#6a5f48' } },
  { id: 'scorpion', common: 'Desert Scorpion', latin: 'Leiurus / Androctonus spp.', habitat: 'Under stones and in sand burrows', diet: 'Insectivore — beetles, spiders, small lizards', behaviour: 'Nocturnal ambush hunter; glows under UV light from its cuticle.', adaptations: 'Waxy cuticle reduces water loss; can survive months without food and long droughts.', status: 'Least Concern', kind: 'scorpion', colors: { body: '#c8a858', belly: '#e0c880', accent: '#9a7a38' } },
  { id: 'wolf', common: 'African Wolf', latin: 'Canis lupaster', habitat: 'Arid desert margins, rocky plateaus and semi-arid scrub', diet: 'Carnivore — small mammals, birds, carrion, insects', behaviour: 'Solitary or pair hunter; active at dawn and dusk; howls to mark territory.', adaptations: 'Sparse coat for heat tolerance; efficient water retention; keen senses track prey across open terrain.', status: 'Least Concern', kind: 'wolf', colors: { body: '#b8a088', belly: '#d8c8b0', accent: '#8a7860' } },
];

export interface PlantInfo {
  id: string; common: string; latin: string; role: string; survival: string; structure: string;
}
export const SAHARA_PLANTS: PlantInfo[] = [
  { id: 'datepalm', common: 'Date Palm', latin: 'Phoenix dactylifera', role: 'Oasis staple — fruit, shade and building material for desert settlements.', survival: 'Roots chase groundwater metres below the surface; pinnate fronds shed heat and reduce transpiration.', structure: 'Tall unbranched trunk with a crown of feather-like fronds; fruits hang in heavy clusters.' },
  { id: 'acacia', common: 'Umbrella Thorn Acacia', latin: 'Vachellia tortilis', role: 'Keystone tree — browse, shade and nitrogen fixation in dry savanna.', survival: 'Two root systems: deep taproots to groundwater plus wide shallow roots for flash rain; tiny leaflets conserve water.', structure: 'Flat-topped umbrella canopy, paired thorns, and long roots visible in eroded banks.' },
  { id: 'tamarisk', common: 'Tamarisk (Salt Cedar)', latin: 'Tamarix aphylla', role: 'Windbreak and dune stabiliser around oases and wadis.', survival: 'Excretes salt through glands on scale-like leaves; tolerates saline groundwater unusable by most plants.', structure: 'Feathery gray-green branchlets that can grow 10 m from a persistent root crown.' },
  { id: 'grass', common: 'Desert Grasses & Shrubs', latin: 'Stipagrostis / Retama spp.', role: 'Sand binders; seeds feed gazelles, ants and birds.', survival: 'Short life cycles flush after rain; deep roots and rolled leaves cut water loss.', structure: 'Tufted wiry stems and drought-deciduous shrubs scattered between dunes.' },
];

export const AMAZON_ANIMALS: Species[] = [
  { id: 'jaguar', common: 'Jaguar', latin: 'Panthera onca', habitat: 'Rainforest, riverbanks and flooded forest (várzea)', diet: 'Carnivore — capybara, tapir, caiman, fish', behaviour: 'Solitary apex predator, swims strongly; active day and night, ambushes from riverbanks.', adaptations: 'Powerful jaws crush turtle shells and skulls; rosette coat camouflages in dappled light.', status: 'Near Threatened', kind: 'jaguar', colors: { body: '#d8a838', belly: '#f0d898', accent: '#40301a' } },
  { id: 'capybara', common: 'Capybara', latin: 'Hydrochoerus hydrochaeris', habitat: 'Riverbanks, wetlands and savanna edges', diet: 'Herbivore — grasses and aquatic plants', behaviour: 'Social herds graze at dawn/dusk, wallow to cool off; excellent swimmers.', adaptations: 'Webbed feet, eyes/ears atop head for semi-aquatic vigilance; ever-growing teeth.', status: 'Least Concern', kind: 'capybara', colors: { body: '#9a7a58', belly: '#b89878', accent: '#6a5238' } },
  { id: 'anteater', common: 'Giant Anteater', latin: 'Myrmecophaga tridactyla', habitat: 'Forest edge, savanna and grassland', diet: 'Insectivore — ants and termites (up to 30,000/day)', behaviour: 'Solitary forager with a 60 cm tongue flicking rapidly; walks on knuckles.', adaptations: 'No teeth; huge sticky tongue; bushy tail is blanket and camouflage.', status: 'Vulnerable', kind: 'anteater', colors: { body: '#a88868', belly: '#c8b098', accent: '#504038' } },
  { id: 'tapir', common: 'South American Tapir', latin: 'Tapirus terrestris', habitat: 'Lowland rainforest near water', diet: 'Herbivore — leaves, fruit, aquatic plants', behaviour: 'Nocturnal browser; swims rivers readily, snorkels with proboscis.', adaptations: 'Prehensile upper lip grabs foliage; tough hide deflects predators.', status: 'Vulnerable', kind: 'tapir', colors: { body: '#5a4a3e', belly: '#6e5c4e', accent: '#3e3229' } },
  { id: 'toucan', common: 'Toco Toucan', latin: 'Ramphastos toco', habitat: 'Forest canopy and edge', diet: 'Omnivore — fruit, eggs, insects', behaviour: 'Travels in pairs/small flocks; the huge bill is mostly hollow foam.', adaptations: 'Bill regulates body temperature by blood flow; feet grip branches securely.', status: 'Least Concern', kind: 'toucan', colors: { body: '#22201e', belly: '#f5f2e8', accent: '#f5a623' } },
  { id: 'macaw', common: 'Scarlet Macaw', latin: 'Ara macao', habitat: 'Lowland forest and riverine woodland', diet: 'Frugivore — palm nuts, seeds, clay licks for minerals', behaviour: 'Loud flock flights at dawn; mates for life, returns to same nest tree.', adaptations: 'Powerful bill cracks palm nuts; detoxifies seeds at clay licks.', status: 'Least Concern', kind: 'macaw', colors: { body: '#c81e28', belly: '#e83838', accent: '#f5c81e' } },
  { id: 'anaconda', common: 'Green Anaconda', latin: 'Eunectes murinus', habitat: 'Slow rivers, swamps and flooded forest', diet: 'Carnivore — fish, capybara, caiman, birds', behaviour: 'Ambush hunter lying submerged near banks; females exceed 5 m.', adaptations: 'Constrictor with heat-sensing pits; eyes/nostrils atop head while submerged.', status: 'Least Concern', kind: 'snake', colors: { body: '#4a6a30', belly: '#6a8a48', accent: '#2e4420' } },
  { id: 'frog', common: 'Poison Dart Frog', latin: 'Dendrobatidae (e.g. Dendrobates)', habitat: 'Leaf-litter forest floor near streams', diet: 'Insectivore — ants, mites, tiny beetles', behaviour: 'Diurnal and fearless; aposematic colours warn predators of toxins.', adaptations: 'Alkaloid skin toxins from diet; males carry tadpoles to nursery pools.', status: 'Many species Vulnerable/Endangered', kind: 'frog', colors: { body: '#e84818', belly: '#f5a623', accent: '#2838c8' } },
  { id: 'caiman', common: 'Spectacled Caiman', latin: 'Caiman crocodilus', habitat: 'Riverbanks, oxbow lakes and wetlands', diet: 'Carnivore — fish, snails, frogs, birds', behaviour: 'Nocturnal hunter; basking groups line muddy banks by day.', adaptations: 'Bony spectacle ridge between eyes; gripping teeth suited to fish.', status: 'Least Concern', kind: 'caiman', colors: { body: '#6a7a48', belly: '#8a9a68', accent: '#48542f' } },
];
export const AMAZON_ANIMALS_2: Species[] = [
  { id: 'toucan', common: 'Toco Toucan', latin: 'Ramphastos toco', habitat: 'Forest canopy and edge', diet: 'Omnivore — fruit, eggs, insects', behaviour: 'Travels in pairs/small flocks; the huge bill is mostly hollow foam.', adaptations: 'Bill regulates body temperature by blood flow; feet grip branches securely.', status: 'Least Concern', kind: 'toucan', colors: { body: '#22201e', belly: '#f5f2e8', accent: '#f5a623' } },
  { id: 'macaw', common: 'Scarlet Macaw', latin: 'Ara macao', habitat: 'Lowland forest and riverine woodland', diet: 'Frugivore — palm nuts, seeds, clay licks for minerals', behaviour: 'Loud flock flights at dawn; mates for life, returns to same nest tree.', adaptations: 'Powerful bill cracks palm nuts; detoxifies seeds at clay licks.', status: 'Least Concern', kind: 'macaw', colors: { body: '#c81e28', belly: '#e83838', accent: '#f5c81e' } },
  { id: 'anaconda', common: 'Green Anaconda', latin: 'Eunectes murinus', habitat: 'Slow rivers, swamps and flooded forest', diet: 'Carnivore — fish, capybara, caiman, birds', behaviour: 'Ambush hunter lying submerged near banks; females exceed 5 m.', adaptations: 'Constrictor with heat-sensing pits; eyes/nostrils atop head while submerged.', status: 'Least Concern', kind: 'snake', colors: { body: '#4a6a30', belly: '#6a8a48', accent: '#2e4420' } },
  { id: 'frog', common: 'Poison Dart Frog', latin: 'Dendrobatidae (e.g. Dendrobates)', habitat: 'Leaf-litter forest floor near streams', diet: 'Insectivore — ants, mites, tiny beetles', behaviour: 'Diurnal and fearless; aposematic colours warn predators of toxins.', adaptations: 'Alkaloid skin toxins from diet; males carry tadpoles to nursery pools.', status: 'Many species Vulnerable/Endangered', kind: 'frog', colors: { body: '#e84818', belly: '#f5a623', accent: '#2838c8' } },
  { id: 'caiman', common: 'Spectacled Caiman', latin: 'Caiman crocodilus', habitat: 'Riverbanks, oxbow lakes and wetlands', diet: 'Carnivore — fish, snails, frogs, birds', behaviour: 'Nocturnal hunter; basking groups line muddy banks by day.', adaptations: 'Bony spectacle ridge between eyes; gripping teeth suited to fish.', status: 'Least Concern', kind: 'caiman', colors: { body: '#6a7a48', belly: '#8a9a68', accent: '#48542f' } },
];
export const ALL_AMAZON_ANIMALS = [...AMAZON_ANIMALS, ...AMAZON_ANIMALS_2];
export const AMAZON_PLANTS: PlantInfo[] = [
  {
    id: 'kapok',
    common: 'Kapok Tree',
    latin: 'Ceiba pentandra',
    role: 'Emergent canopy giant — towers above rainforest, provides nectar, fibre and seed oil.',
    survival: 'Massive buttress roots anchor in thin rainforest soil; rapid growth bursts through canopy; deciduous in dry season.',
    structure: 'Massive straight trunk with massive buttress roots at base; umbrella-shaped crown of horizontal branches; palmate leaves; large pods with silky kapok fibre around seeds.',
  },
  {
    id: 'mahogany',
    common: 'Mahogany Tree',
    latin: 'Swietenia macrophylla',
    role: 'Canopy dominant — high-value timber, shade, and ecosystem keystone.',
    survival: 'Deep taproot with extensive lateral roots; wind-dispersed winged seeds; dense wood resists decay and termites.',
    structure: 'Straight cylindrical trunk with gray-brown flaking bark; pinnate compound leaves with even leaflets; woody capsules containing winged seeds.',
  },
];

// NOTE (2026-12-15 Amazon cleanup): the Amazon runtime environment is
// unmounted; AMAZON_ANIMALS / AMAZON_ANIMALS_2 / ALL_AMAZON_ANIMALS /
// AMAZON_PLANTS are PRESERVED metadata for the rebuilt forest environment.
// Nothing imports them at runtime until re-wired. Animal GLBs + registry
// entries (sketchfabAssets.ts) remain live. See docs/amazon-animal-audit.md.
