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
  kind: 'camel' | 'fox' | 'antelope' | 'gazelle' | 'lizard' | 'scorpion' | 'jaguar' | 'sloth' | 'capybara' | 'anteater' | 'tapir' | 'monkey' | 'toucan' | 'macaw' | 'snake' | 'frog' | 'dolphin' | 'caiman';
  colors: { body: string; belly?: string; accent?: string };
}

export const SAHARA_ANIMALS: Species[] = [
  { id: 'camel', common: 'Dromedary Camel', latin: 'Camelus dromedarius', habitat: 'Open desert erg and stony hamada', diet: 'Herbivore — thorny scrub, dry grass, acacia leaves', behaviour: 'Travels in caravans; rests during midday heat, grazes at dawn and dusk.', adaptations: 'Stores fat in its single hump; can go weeks without water; closable nostrils and long lashes keep out sand.', status: 'Least Concern (domesticated; wild ancestor extinct)', kind: 'camel', colors: { body: '#c8a06a', belly: '#a8834f', accent: '#8a6a3f' } },
  { id: 'fennec', common: 'Fennec Fox', latin: 'Vulpes zerda', habitat: 'Sandy desert, dunes near scrub', diet: 'Omnivore — rodents, eggs, insects, seeds', behaviour: 'Nocturnal; digs burrows, hunting prey by sound with huge ears.', adaptations: 'Enormous ears radiate heat and hear prey underground; pale coat reflects sun; furry soles grip hot sand.', status: 'Least Concern', kind: 'fox', colors: { body: '#e8d0a0', belly: '#f5e8c8', accent: '#d8b880' } },
  { id: 'addax', common: 'Addax', latin: 'Addax nasomaculatus', habitat: 'Hyper-arid gravel plains and dunes', diet: 'Herbivore — desert grasses, ephemeral herbs', behaviour: 'Nomadic herds wander hundreds of kilometres tracking rare rain; mostly nocturnal.', adaptations: 'Can live its whole life without drinking — extracts water from food; pale coat reflects heat.', status: 'Critically Endangered', kind: 'antelope', colors: { body: '#e8ddc8', belly: '#f5efe0', accent: '#b8a888' } },
  { id: 'gazelle', common: 'Dorcas Gazelle', latin: 'Gazella dorcas', habitat: 'Desert margins, wadis and steppe', diet: 'Herbivore — leaves, shoots, desert grasses', behaviour: 'Small fast herds; freezes motionless when threatened, then bursts at 80 km/h.', adaptations: 'Concentrates urine and stays cool by panting; can survive without free water.', status: 'Vulnerable', kind: 'gazelle', colors: { body: '#d8b080', belly: '#f2e4c8', accent: '#8a6a48' } },
  { id: 'monitor', common: 'Desert Monitor', latin: 'Varanus griseus', habitat: 'Rocky desert, oases and riverbanks', diet: 'Carnivore — insects, eggs, rodents, other lizards', behaviour: 'Solitary active hunter by day; burrows to escape midday heat.', adaptations: 'Forked tongue tastes air for prey; tough skin limits water loss; powerful claws dig burrows.', status: 'Least Concern', kind: 'lizard', colors: { body: '#9a8a6a', belly: '#b8a888', accent: '#6a5f48' } },
  { id: 'scorpion', common: 'Desert Scorpion', latin: 'Leiurus / Androctonus spp.', habitat: 'Under stones and in sand burrows', diet: 'Insectivore — beetles, spiders, small lizards', behaviour: 'Nocturnal ambush hunter; glows under UV light from its cuticle.', adaptations: 'Waxy cuticle reduces water loss; can survive months without food and long droughts.', status: 'Least Concern', kind: 'scorpion', colors: { body: '#c8a858', belly: '#e0c880', accent: '#9a7a38' } },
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
  { id: 'sloth', common: 'Brown-throated Sloth', latin: 'Bradypus variegatus', habitat: 'Canopy and mid-storey trees', diet: 'Herbivore — leaves, buds, fruit', behaviour: 'Moves slowly in the canopy; descends weekly to the forest floor.', adaptations: 'Low metabolic rate on a leaf diet; algae in fur tints coat green for camouflage.', status: 'Least Concern', kind: 'sloth', colors: { body: '#8a7a68', belly: '#a8977d', accent: '#c8b898' } },
  { id: 'capybara', common: 'Capybara', latin: 'Hydrochoerus hydrochaeris', habitat: 'Riverbanks, wetlands and savanna edges', diet: 'Herbivore — grasses and aquatic plants', behaviour: 'Social herds graze at dawn/dusk, wallow to cool off; excellent swimmers.', adaptations: 'Webbed feet, eyes/ears atop head for semi-aquatic vigilance; ever-growing teeth.', status: 'Least Concern', kind: 'capybara', colors: { body: '#9a7a58', belly: '#b89878', accent: '#6a5238' } },
  { id: 'anteater', common: 'Giant Anteater', latin: 'Myrmecophaga tridactyla', habitat: 'Forest edge, savanna and grassland', diet: 'Insectivore — ants and termites (up to 30,000/day)', behaviour: 'Solitary forager with a 60 cm tongue flicking rapidly; walks on knuckles.', adaptations: 'No teeth; huge sticky tongue; bushy tail is blanket and camouflage.', status: 'Vulnerable', kind: 'anteater', colors: { body: '#a88868', belly: '#c8b098', accent: '#504038' } },
  { id: 'tapir', common: 'South American Tapir', latin: 'Tapirus terrestris', habitat: 'Lowland rainforest near water', diet: 'Herbivore — leaves, fruit, aquatic plants', behaviour: 'Nocturnal browser; swims rivers readily, snorkels with proboscis.', adaptations: 'Prehensile upper lip grabs foliage; tough hide deflects predators.', status: 'Vulnerable', kind: 'tapir', colors: { body: '#5a4a3e', belly: '#6e5c4e', accent: '#3e3229' } },
  { id: 'howler', common: 'Howler Monkey', latin: 'Alouatta spp.', habitat: 'Canopy of terra firme and várzea forest', diet: 'Herbivore — leaves, fruit, flowers', behaviour: 'Groups roar at dawn — audible up to 5 km away.', adaptations: 'Enlarged hyoid bone resonates the call; prehensile tail is a fifth hand.', status: 'Least Concern (varies by species)', kind: 'monkey', colors: { body: '#6e4a32', belly: '#856046', accent: '#b88a5e' } },
];
export const AMAZON_ANIMALS_2: Species[] = [
  { id: 'toucan', common: 'Toco Toucan', latin: 'Ramphastos toco', habitat: 'Forest canopy and edge', diet: 'Omnivore — fruit, eggs, insects', behaviour: 'Travels in pairs/small flocks; the huge bill is mostly hollow foam.', adaptations: 'Bill regulates body temperature by blood flow; feet grip branches securely.', status: 'Least Concern', kind: 'toucan', colors: { body: '#22201e', belly: '#f5f2e8', accent: '#f5a623' } },
  { id: 'macaw', common: 'Scarlet Macaw', latin: 'Ara macao', habitat: 'Lowland forest and riverine woodland', diet: 'Frugivore — palm nuts, seeds, clay licks for minerals', behaviour: 'Loud flock flights at dawn; mates for life, returns to same nest tree.', adaptations: 'Powerful bill cracks palm nuts; detoxifies seeds at clay licks.', status: 'Least Concern', kind: 'macaw', colors: { body: '#c81e28', belly: '#e83838', accent: '#f5c81e' } },
  { id: 'anaconda', common: 'Green Anaconda', latin: 'Eunectes murinus', habitat: 'Slow rivers, swamps and flooded forest', diet: 'Carnivore — fish, capybara, caiman, birds', behaviour: 'Ambush hunter lying submerged near banks; females exceed 5 m.', adaptations: 'Constrictor with heat-sensing pits; eyes/nostrils atop head while submerged.', status: 'Least Concern', kind: 'snake', colors: { body: '#4a6a30', belly: '#6a8a48', accent: '#2e4420' } },
  { id: 'frog', common: 'Poison Dart Frog', latin: 'Dendrobatidae (e.g. Dendrobates)', habitat: 'Leaf-litter forest floor near streams', diet: 'Insectivore — ants, mites, tiny beetles', behaviour: 'Diurnal and fearless; aposematic colours warn predators of toxins.', adaptations: 'Alkaloid skin toxins from diet; males carry tadpoles to nursery pools.', status: 'Many species Vulnerable/Endangered', kind: 'frog', colors: { body: '#e84818', belly: '#f5a623', accent: '#2838c8' } },
  { id: 'dolphin', common: 'Pink River Dolphin (Boto)', latin: 'Inia geoffrensis', habitat: 'Amazon river, tributaries and flooded forest', diet: 'Piscivore — 50+ fish species, crabs, turtles', behaviour: 'Solitary hunter navigating flooded forest; pink deepens with age.', adaptations: 'Flexible neck manoeuvres between trees; echolocation works in murky water.', status: 'Endangered', kind: 'dolphin', colors: { body: '#e89ac0', belly: '#f5c8da', accent: '#c8709a' } },
  { id: 'caiman', common: 'Spectacled Caiman', latin: 'Caiman crocodilus', habitat: 'Riverbanks, oxbow lakes and wetlands', diet: 'Carnivore — fish, snails, frogs, birds', behaviour: 'Nocturnal hunter; basking groups line muddy banks by day.', adaptations: 'Bony spectacle ridge between eyes; gripping teeth suited to fish.', status: 'Least Concern', kind: 'caiman', colors: { body: '#6a7a48', belly: '#8a9a68', accent: '#48542f' } },
];
export const ALL_AMAZON_ANIMALS = [...AMAZON_ANIMALS, ...AMAZON_ANIMALS_2];
export const AMAZON_PLANTS: PlantInfo[] = [
  { id: 'kapok', common: 'Kapok (Ceiba)', latin: 'Ceiba pentandra', role: 'Emergent giant — its crown rises above the canopy, seeding the forest with light gaps.', survival: 'Buttress roots anchor the huge trunk in soft soil; deciduous flowering attracts bats.', structure: 'Trunk to 70 m with plank buttresses; umbrella crown visible kilometres away.' },
  { id: 'brazilnut', common: 'Brazil Nut Tree', latin: 'Bertholletia excelsa', role: 'Agoutis bury its nuts, planting the next generation (mutualism).', survival: 'Deep roots mine nutrients from poor Amazon soils; huge leaves shed downpours.', structure: 'Straight trunk to 50 m; cannonball pods hold 15–25 seeds.' },
  { id: 'rubber', common: 'Rubber Tree', latin: 'Hevea brasiliensis', role: 'Source of natural latex; basis of the Amazon rubber boom (1879–1912).', survival: 'Latex seals wounds against insects and fungi in the wet tropics.', structure: 'Pale trunk with whorled leaflets, tapped by diagonal cuts.' },
  { id: 'acai', common: 'Açaí Palm', latin: 'Euterpe oleracea', role: 'Fruit pulp feeds birds, monkeys and people across the estuary.', survival: 'Clumping stems; shallow fibrous roots suit seasonally flooded soils.', structure: 'Clustering palms 15–25 m with pinnate fronds, dark purple fruit.' },
  { id: 'heliconia', common: 'Heliconia', latin: 'Heliconia spp.', role: 'Hummingbird-pollinated understory flower of riverbanks and gaps.', survival: 'Rapid growth in sunlit gaps after treefall; rhizomes resprout.', structure: 'Lobster-claw bracts on tall stems above broad leaves.' },
  { id: 'lily', common: 'Giant Water Lily', latin: 'Victoria amazonica', role: 'Icon of Amazon wetlands; leaves host frogs, insects and fish nurseries.', survival: 'Air chambers in rimmed leaves keep them afloat; underside spines deter herbivores.', structure: 'Leaf up to 3 m across with distinctive upturned rim.' },
  { id: 'orchid', common: 'Orchids & Bromeliads', latin: 'Orchidaceae / Bromeliaceae', role: 'Epiphytes that farm water in the canopy, nursing frogs and insects.', survival: 'Roots and tank leaves harvest rain high above the forest floor.', structure: 'Perched on branches with aerial roots — signature canopy ecology.' },
  // Appended 2026-12-15 (handover): mahogany candidate verified + integrated.
  // NOTE: the removed Amazon scene markers referenced AMAZON_PLANTS by index
  // (0 kapok, 2 rubber, 3 acai, 4 heliconia, 5 lily, 6 orchid, 7 mahogany) —
  // do not reorder this array.
  { id: 'mahogany', common: 'Mahogany', latin: 'Swietenia macrophylla', role: 'Emergent hardwood of Amazonian terra firme; winged seeds helicopter down from the dry-season crown.', survival: 'Deep taproots and deciduous dry-season leaf flush time with the rains; bitter bark deters herbivores.', structure: 'Straight fluted trunk to 40 m with a dense umbrella crown of pinnate leaves.' },
];
