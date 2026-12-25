export const STUDIO_LEGAL_NAME = '.Nupura Design Studio Private Limited';
export const STUDIO_ADDRESS_LINES = [
  '3100/2013/61, Manikath Road,',
  'Ravipuram, M.G. Road,',
  'Ernakulam, Kochi – 682016,',
  'Kerala, India.',
];
export const STUDIO_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=Manikath+Road+Ravipuram+M.G.+Road+Ernakulam+Kochi+682016+Kerala+India';
export const STUDIO_EMAIL = 'studionupura@gmail.com';
export const STUDIO_EMAIL_HREF = 'mailto:studionupura@gmail.com';
export const STUDIO_PHONE_DISPLAY = '+91 9847 111 414';
export const STUDIO_PHONE_HREF = 'tel:+919847111414';
export const STUDIO_WHATSAPP_URL = 'https://wa.me/919847111414';
export const STUDIO_WEBSITE_DISPLAY = 'www.nupura.in';
export const STUDIO_WEBSITE_URL = 'https://www.nupura.in';
export const INSTAGRAM_URL = 'https://www.instagram.com/studio_nupura/';
export const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61590026544889';
export const PINTEREST_URL = 'https://in.pinterest.com/studionupura/';

export interface NavItem {
  label: string;
  to: string;
  external?: boolean;
}

export const PRIMARY_NAV: NavItem[] = [
  { label: 'Studio', to: '/studio' },
  { label: 'Projects', to: '/projects' },
  { label: 'Experience', to: '/experience' },
  { label: 'ArchPro tools', to: '/tools' },
  { label: 'Contact', to: '/contact' },
];

export interface Chapter {
  number: string;
  title: string;
  label: string;
  description: string;
}

export const FILM_CHAPTERS: Chapter[] = [
  {
    number: '01',
    title: 'Exterior reveal',
    label: 'Arrival',
    description:
      'One long roof, held low over the land. The house is read first as a quiet horizon among coconut palms.',
  },
  {
    number: '02',
    title: 'Approach & reflecting pool',
    label: 'Landscape',
    description:
      'Still water runs parallel to the stone approach, cooling the breeze before it enters and mirroring the sky.',
  },
  {
    number: '03',
    title: 'Entering the hall',
    label: 'Threshold',
    description:
      'Cross straight through the open teak portal into deep shade — where the garden gives way to calm stone and timber.',
  },
  {
    number: '04',
    title: 'Double-height living hall',
    label: 'Release',
    description:
      'The ceiling opens above you — low linen seating, a travertine table, woven jute and warm brass pendants anchor the hall.',
  },
  {
    number: '05',
    title: 'Dining & concrete wall',
    label: 'Material',
    description:
      'Sweeping past the teak dining table toward the towering board-formed concrete wall and rising stair.',
  },
  {
    number: '06',
    title: 'Staircase to top floor',
    label: 'Vertical',
    description:
      'Follow the floating cantilevered teak treads and slender brass handrail straight up to the upper mezzanine gallery.',
  },
  {
    number: '07',
    title: 'Top floor suite & balcony',
    label: 'Upper level',
    description:
      'Through the master suite and brass window seat, then out onto the glass balcony overlooking the lawn and pool.',
  },
  {
    number: '08',
    title: 'Outdoor pool court & dusk',
    label: 'Inquiry',
    description:
      'Gliding back outdoors along the lit laterite wall and lap pool pavilion. If this is the kind of home you have in mind, let us talk.',
  },
];

export type ProjectCategory = 'Residence' | 'Interiors' | 'Landscape';

export interface ProjectStudy {
  id: string;
  title: string;
  category: ProjectCategory;
  subtitle: string;
  summary: string;
  description: string;
  image: string;
  imageAlt: string;
  materials: string[];
  featured?: boolean;
}

export const PROJECTS: ProjectStudy[] = [
  {
    id: 'nadumuttam-house',
    title: 'Nadumuttam House',
    category: 'Residence',
    subtitle: 'Courtyard study · lowland plot',
    summary:
      'A home gathered around an open-to-sky court and a single frangipani.',
    description:
      'A study in the traditional Kerala courtyard plan, pared back. Rooms open onto a central court that draws air through the house and brings rain to the middle of daily life. Tile-edged eaves meet a thin concrete slab on slender steel columns.',
    image: './images/project-courtyard.jpg',
    imageAlt:
      'Concept study of Nadumuttam House, a minimalist Kerala courtyard with Kota stone, clay tile eaves, and a single frangipani tree.',
    materials: ['Kota stone', 'Clay tile', 'Teak screens', 'Blackened steel'],
    featured: true,
  },
  {
    id: 'kayal-pavilion',
    title: 'Kayal Pavilion',
    category: 'Residence',
    subtitle: 'Waterside study · backwater edge',
    summary: 'A thin roof and a long deck, held just above still water.',
    description:
      'A single-storey pavilion set parallel to the water. A floating slab shades full-height glazing, and a timber deck steps down to meet the tide line, so the house reads as a horizon line rather than a volume.',
    image: './images/project-backwater.jpg',
    imageAlt:
      'Concept study of Kayal Pavilion, a glass-and-concrete single-storey pavilion overlooking calm Kerala backwaters.',
    materials: ['Fair-faced concrete', 'Structural glass', 'Charred timber deck'],
    featured: true,
  },
  {
    id: 'the-tall-room',
    title: 'The Tall Room',
    category: 'Interiors',
    subtitle: 'Interior study · double-height living',
    summary: 'Board-formed concrete, a floating stair and afternoon light.',
    description:
      'An interior study for a double-height living space. A floating teak stair with a brass rail climbs a board-formed wall; low linen seating and a travertine table keep the eye level calm while the glazing does the talking.',
    image: './images/project-living.jpg',
    imageAlt:
      'Concept study of The Tall Room, a double-height living space with board-formed concrete and floating teak stair.',
    materials: [
      'Board-formed concrete',
      'Teak',
      'Brushed brass',
      'Travertine',
      'Linen',
    ],
    featured: true,
  },
  {
    id: 'laterite-verandah',
    title: 'Laterite Verandah',
    category: 'Residence',
    subtitle: 'Hillside study · high-range slope',
    summary: 'One sloping roof and a deep verandah, built from the ground it stands on.',
    description:
      'A compact hillside house in exposed laterite block. A single mono-pitch roof sheds the monsoon to one side and extends into a deep verandah that works as the main living room for most of the year.',
    image: './images/project-hillside.jpg',
    imageAlt:
      'Concept study of Laterite Verandah, a hillside residence in exposed laterite stone with a deep shaded verandah.',
    materials: ['Exposed laterite', 'Standing-seam roof', 'Rough-cut stone steps'],
  },
  {
    id: 'window-seat-suite',
    title: 'Window Seat Suite',
    category: 'Interiors',
    subtitle: 'Interior study · primary suite',
    summary: 'Lime plaster, teak battens and a brass-framed seat in the garden.',
    description:
      'A bedroom planned around one generous opening. A brass-lined window seat projects into the planting, turning the view into a place to sit; lime plaster and terrazzo keep the room cool and matte.',
    image: './images/project-suite.jpg',
    imageAlt:
      'Concept study of Window Seat Suite, a lime plaster bedroom with a brass-lined projecting window seat.',
    materials: ['Lime plaster', 'Teak battens', 'Brushed brass', 'Terrazzo'],
  },
  {
    id: 'lap-pool-court',
    title: 'Lap Pool Court',
    category: 'Landscape',
    subtitle: 'Landscape study · garden pavilion',
    summary: 'A narrow dark pool beside a laterite wall, lit from below the planting.',
    description:
      'A long lap pool tucked against a boundary wall, with a slatted timber pavilion at its head. Dark tile deepens the reflection, and low concealed lighting lets the wall texture carry the evening.',
    image: './images/project-pool.jpg',
    imageAlt:
      'Concept study of Lap Pool Court, a dark lap pool beside a lit exposed laterite wall and slatted teak pavilion.',
    materials: [
      'Dark pool tile',
      'Laterite wall',
      'Timber slats',
      'Concealed lighting',
    ],
  },
];

export interface MaterialSwatch {
  number: string;
  name: string;
  note: string;
  background: string;
}

export const MATERIAL_SWATCHES: MaterialSwatch[] = [
  {
    number: '01',
    name: 'Board-formed concrete',
    note: 'Cast against timber boards so the grain stays in the wall.',
    background:
      'repeating-linear-gradient(0deg, transparent 0 7px, rgba(0,0,0,0.09) 7px 8px), oklch(0.62 0.006 80)',
  },
  {
    number: '02',
    name: 'Honed grey stone',
    note: 'Cool underfoot, matte in strong light.',
    background: 'oklch(0.47 0.008 240)',
  },
  {
    number: '03',
    name: 'Laterite',
    note: 'The red stone of the region, left exposed.',
    background: 'oklch(0.47 0.1 38)',
  },
  {
    number: '04',
    name: 'Oiled teak',
    note: 'Screens, stairs and doors that darken gently with age.',
    background:
      'repeating-linear-gradient(0deg, transparent 0 7px, rgba(0,0,0,0.09) 7px 8px), oklch(0.44 0.07 55)',
  },
  {
    number: '05',
    name: 'Brushed brass',
    note: 'Used sparingly where the hand meets the house.',
    background:
      'linear-gradient(115deg, rgba(255,255,255,0.28), transparent 38%, rgba(0,0,0,0.22)), oklch(0.74 0.075 78)',
  },
  {
    number: '06',
    name: 'Lime plaster',
    note: 'Breathable walls with a soft, hand-trowelled depth.',
    background: 'oklch(0.89 0.018 85)',
  },
  {
    number: '07',
    name: 'Clear glass',
    note: 'Large, well-shaded openings rather than many small ones.',
    background:
      'linear-gradient(160deg, rgba(255,255,255,0.22), transparent 45%), oklch(0.36 0.03 215)',
  },
  {
    number: '08',
    name: 'Still water',
    note: 'Reflecting pools that cool the air and double the sky.',
    background:
      'linear-gradient(160deg, rgba(255,255,255,0.22), transparent 45%), oklch(0.26 0.03 220)',
  },
];

export const DISCIPLINES = [
  { number: '01', name: 'Architecture' },
  { number: '02', name: 'Construction' },
  { number: '03', name: 'Interiors' },
  { number: '04', name: 'Renovation' },
  { number: '05', name: 'Engineering' },
];

export const PHILOSOPHY_PRINCIPLES = [
  {
    number: '01',
    title: 'Climate first',
    body: 'Deep eaves, cross-ventilation and shaded thresholds do the work before any machine does. A house in Kerala should be comfortable with the windows open.',
  },
  {
    number: '02',
    title: 'Fewer, better materials',
    body: 'A short palette, used honestly and detailed carefully, ages better than a long one. We let stone be stone and timber be timber.',
  },
  {
    number: '03',
    title: 'Light as a material',
    body: 'We plan rooms around where the sun is at the hours you use them — soft from the east in the morning, screened from the west in the afternoon.',
  },
  {
    number: '04',
    title: 'Drawn and built together',
    body: 'Because design and construction sit in one studio, the detail on the drawing is the detail on site.',
  },
];

export const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Listen',
    body: 'We start with how you live — routines, family, land and budget — before a single line is drawn.',
  },
  {
    number: '02',
    title: 'Design',
    body: 'Plans, models and visualisations until the house feels inevitable on its plot.',
  },
  {
    number: '03',
    title: 'Build',
    body: 'Construction managed by the same team that designed it, with materials chosen in person.',
  },
  {
    number: '04',
    title: 'Finish',
    body: 'Interiors, joinery, lighting and planting completed as one piece of work.',
  },
];

export const PROJECT_TYPES = [
  'New residence',
  'Renovation',
  'Interiors',
  'Construction only',
  'Something else',
];
