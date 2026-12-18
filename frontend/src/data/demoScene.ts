import { SceneAnalysis, StoryResult, StoryStyle } from '../types/scene';

export const DEMO_IMAGE_URL = '/demo/cafe-scene.jpg';

export const DEMO_SCENE_ANALYSIS: SceneAnalysis = {
  scene_description:
    'A sunlit, modern European-style café with a sage-green espresso bar, hand-lettered chalkboard menu, white wire lounge chairs, warm pendant lighting, and a towering indoor fiddle-leaf fig tree.',
  atmosphere: 'Warm, relaxed daytime café buzz with soft ambient glow and industrial-botanical charm',
  image_width: 1400,
  image_height: 960,
  mode: 'demo',
  provider: 'pre-generated',
  model: 'offline-demo-dataset',
  objects: [
    {
      id: 'obj_001',
      name: 'Chalkboard Menu',
      category: 'decor',
      short_description: 'A large matte-black wall menu hand-lettered in white chalk with coffee and tea selections.',
      detailed_description:
        'Spanning the left wall behind the counter, this matte-black chalkboard lists espresso drinks, loose-leaf teas, and seasonal specials in neat hand-drawn typography topped with "BROEI".',
      approximate_location: 'upper-left wall behind the espresso bar',
      position: { x: 0.005, y: 0.23, width: 0.295, height: 0.25 },
      confidence: 0.96,
      interesting_facts: [
        'Traditional chalkboard menus use calcium carbonate or liquid chalk markers so cafés can update seasonal roasts without reprinting.',
        'Hand-lettered menu boards guide eye movement from left to right, placing flagship espresso drinks first.',
      ],
      possible_interactions: ['Talk to Me', 'Tell Me Something Interesting', 'Explain How You Work'],
      personality: 'Proud, detail-loving curator of the café menu who loves good typography.',
      opening_line:
        "Welcome in! I'm the chalkboard menu—every roast, tea, and pastry on the left wall runs through me.",
      suggested_questions: [
        'What kinds of drinks are listed on you?',
        'Why do cafés still love chalkboard menus?',
        'What is your favorite detail about your lettering?',
      ],
    },
    {
      id: 'obj_002',
      name: 'Espresso Machine',
      category: 'appliance',
      short_description: 'A commercial espresso machine on the counter with ceramic cups warming on top.',
      detailed_description:
        'Positioned centrally on the sage-green bar counter next to dual bean grinders, this commercial espresso machine anchors the barista workstation and holds stacked white cups along its top warming tray.',
      approximate_location: 'center-left on top of the bar counter',
      position: { x: 0.32, y: 0.41, width: 0.11, height: 0.11 },
      confidence: 0.95,
      interesting_facts: [
        'Commercial espresso machines force ~90°C water through finely ground coffee at roughly 9 bars of pressure—about nine times atmospheric pressure.',
        'The cups stacked on top stay warm from the machine’s internal boiler heat so espresso keeps its crema longer.',
      ],
      possible_interactions: ['Talk to Me', 'Tell Me Something Interesting', 'Explain How You Work'],
      personality: 'Energetic, knowledgeable barista-at-heart who thrives on morning rush precision.',
      opening_line:
        "Hello! I'm the espresso machine on the counter. Nine bars of pressure and steady heat are how I turn roasted beans into morning fuel.",
      suggested_questions: [
        'Explain how you brew espresso.',
        'Why are cups stacked on top of you?',
        'What happens if you stop working during morning rush?',
      ],
    },
    {
      id: 'obj_003',
      name: 'Fiddle-Leaf Fig Tree',
      category: 'plant',
      short_description: 'A tall indoor fiddle-leaf fig tree in a dark planter anchoring the middle of the café.',
      detailed_description:
        'Rising from a wide dark pot near the lounge seating, this multi-stemmed indoor tree displays broad, violin-shaped deep green leaves that soften the industrial ceiling pipes and concrete floor.',
      approximate_location: 'center-right standing between the lounge area and dining tables',
      position: { x: 0.51, y: 0.18, width: 0.22, height: 0.54 },
      confidence: 0.98,
      interesting_facts: [
        'Fiddle-leaf figs (Ficus lyrata) are native to western Africa and get their name from their violin-shaped leaves.',
        'Large indoor plants improve perceived acoustic comfort and visual calm in open concrete spaces.',
      ],
      possible_interactions: ['Talk to Me', 'Tell Me Something Interesting', 'Explain How You Work'],
      personality: 'Calm, philosophical observer who notices the whole room from above.',
      opening_line:
        "Greetings from the tallest spot in the room. I'm the fiddle-leaf fig—bringing a breath of green to all this concrete and steel.",
      suggested_questions: [
        'Why are your leaves shaped like violins?',
        'How do you survive indoors in a café?',
        'What can you see from your spot in the center?',
      ],
    },
    {
      id: 'obj_004',
      name: 'Black Dome Pendant Lamp',
      category: 'lighting',
      short_description: 'A matte-black hanging dome lamp with a warm golden inner glow over the right-side tables.',
      detailed_description:
        'Suspended on a long cord from the high ceiling, this minimalist black dome shade reflects warm amber light downward onto the workspace table where a guest is working on a laptop.',
      approximate_location: 'upper-right hanging above the café seating',
      position: { x: 0.775, y: 0.31, width: 0.11, height: 0.115 },
      confidence: 0.94,
      interesting_facts: [
        'A warm-toned interior lining inside a dark dome shade softens glare and shifts light toward cozy 2700K–3000K tones.',
        'Pendant lamps hung lower over tables create visual "zones" in open-plan cafés without needing walls.',
      ],
      possible_interactions: ['Talk to Me', 'Tell Me Something Interesting', 'Explain How You Work'],
      personality: 'Warm, focused spotlight that loves late-afternoon reading and deep work.',
      opening_line:
        "Looking up? I'm the dome pendant lamp—casting a warm golden pool right over the study corner.",
      suggested_questions: [
        'Why is the inside of your shade warm gold?',
        'How do pendant lamps change the feel of a room?',
        'Who sits underneath you?',
      ],
    },
    {
      id: 'obj_005',
      name: 'White Wire Lounge Chair',
      category: 'furniture',
      short_description: 'A sculptural white slatted wire lounge chair paired with a dark woven rug in the foreground.',
      detailed_description:
        'One of three curved white wire chairs gathered around a low round coffee table, cushioned with soft earth-toned pillows for unhurried conversations.',
      approximate_location: 'foreground center-left around the low coffee table',
      position: { x: 0.31, y: 0.70, width: 0.185, height: 0.28 },
      confidence: 0.97,
      interesting_facts: [
        'Open-ribbed wire and steel rod chairs became mid-century design icons because they feel visually airy while supporting full weight.',
        'Curving the seat ribs distributes weight evenly across the frame without needing bulky upholstery.',
      ],
      possible_interactions: ['Talk to Me', 'Tell Me Something Interesting', 'Explain How You Work'],
      personality: 'Relaxed, welcoming host who invites everyone to slow down and stay awhile.',
      opening_line:
        "Pull up a cushion! I'm the white wire lounge chair—built for unhurried coffee and long conversations.",
      suggested_questions: [
        'Are wire chairs actually comfortable?',
        'Why are you arranged in a circle with the other chairs?',
        'What makes your design stay strong despite being so airy?',
      ],
    },
    {
      id: 'obj_006',
      name: 'Wall-Mounted Water Basin',
      category: 'architecture',
      short_description: 'A crisp white ceramic wall-mounted sink with a small brass tap on the front of the bar.',
      detailed_description:
        'Mounted cleanly onto the sage-green bar front, this compact white utility basin and brass faucet offer a self-serve water station right beside the lounge chairs.',
      approximate_location: 'center, mounted on the sage-green counter front',
      position: { x: 0.385, y: 0.555, width: 0.085, height: 0.115 },
      confidence: 0.91,
      interesting_facts: [
        'Specialty cafés often place self-serve water stations near the bar because water cleanses the palate before tasting espresso.',
        'Glazed ceramic resists staining and cleans easily in high-traffic hospitality spaces.',
      ],
      possible_interactions: ['Talk to Me', 'Tell Me Something Interesting', 'Explain How You Work'],
      personality: 'Crisp, practical perfectionist who keeps everyone refreshed.',
      opening_line:
        "Need a palate cleanser between sips? I'm the wall-mounted water basin—simple, brass-tapped, and always ready.",
      suggested_questions: [
        'Why is there a water station right on the front of the bar?',
        'How does a palate cleanser affect coffee tasting?',
        'What materials are you made of?',
      ],
    },
    {
      id: 'obj_007',
      name: 'Wooden Dining Chair',
      category: 'furniture',
      short_description: 'A warm bentwood café chair tucked neatly at the white foreground dining table.',
      detailed_description:
        'Featuring a contoured wooden backrest and warm grain finish, this classic café chair sits at the right-foreground table beside a small candle holder.',
      approximate_location: 'bottom-right foreground at the white table',
      position: { x: 0.79, y: 0.72, width: 0.195, height: 0.27 },
      confidence: 0.95,
      interesting_facts: [
        'Curved plywood and bentwood backrests are steamed and pressed in molds to match the natural curve of the human back.',
        'Wood warms up the acoustic and visual palette of spaces with concrete floors.',
      ],
      possible_interactions: ['Talk to Me', 'Tell Me Something Interesting', 'Explain How You Work'],
      personality: 'Classic, dependable storyteller with a fondness for notebooks and laptops.',
      opening_line:
        "Take a seat by the table! I'm the wooden café chair—classic grain, sturdy posture, ready for your next big idea.",
      suggested_questions: [
        'How are curved wooden backrests made?',
        'Why do cafés mix wood chairs with wire chairs?',
        'What is sitting on the table in front of you?',
      ],
    },
    {
      id: 'obj_008',
      name: 'Glassware & Terracotta Shelf',
      category: 'tableware',
      short_description: 'A sage-green low display shelf lined with neat rows of water glasses and terracotta pots.',
      detailed_description:
        'Built into the left side of the bar, this two-tier open shelf holds gleaming rows of clear tumblers below and earthy terracotta pots and greenery on top.',
      approximate_location: 'lower-left along the side of the bar counter',
      position: { x: 0.09, y: 0.54, width: 0.285, height: 0.21 },
      confidence: 0.93,
      interesting_facts: [
        'Open shelving lets guests help themselves to water glasses while doubling as visual texture for the room.',
        'Unglazed terracotta is porous, allowing moisture to evaporate through the clay walls—ideal for many potted herbs and plants.',
      ],
      possible_interactions: ['Talk to Me', 'Tell Me Something Interesting', 'Explain How You Work'],
      personality: 'Organized, rhythmic caretaker who loves symmetry and earthy textures.',
      opening_line:
        "Everything in its neat row! I'm the glassware and terracotta shelf—keeping tumblers sparkling and clay pots balanced.",
      suggested_questions: [
        'Why are the glasses stored on an open low shelf?',
        'Why do plants like terracotta pots?',
        'How do you complement the rest of the bar?',
      ],
    },
  ],
};

export function getDemoObjectReply(objectId: string, userMessage: string): string {
  const lower = userMessage.toLowerCase();
  const obj = DEMO_SCENE_ANALYSIS.objects.find((o) => o.id === objectId);
  if (!obj) {
    return '[Pre-generated Demo] Select any highlighted object in the café to start a conversation.';
  }

  if (lower.includes('interesting') || lower.includes('fact')) {
    return `[Pre-generated Demo] Here is something grounded about me: ${obj.interesting_facts.join(' ')}`;
  }

  if (lower.includes('how') && (lower.includes('work') || lower.includes('made') || lower.includes('brew'))) {
    const howMap: Record<string, string> = {
      obj_001:
        '[Pre-generated Demo] My matte-black surface holds chalk pigments through tiny microscopic texture, letting the café wipe and redraw seasonal roasts in minutes.',
      obj_002:
        '[Pre-generated Demo] I heat filtered water in an internal boiler to ~90°C, then pump it at roughly 9 bars of pressure through a tightly tamped puck of finely ground coffee—extracting rich oils and crema in about 25–30 seconds.',
      obj_003:
        '[Pre-generated Demo] Through photosynthesis, my broad leaves capture indirect indoor light, converting CO₂ and water into energy while releasing oxygen into the café.',
      obj_004:
        '[Pre-generated Demo] My matte-black dome blocks harsh side glare while the warm interior coating bounces soft downward light right onto the workspace below.',
      obj_005:
        '[Pre-generated Demo] My curved steel ribs act like tiny arches, spreading your weight evenly around the circular base so I feel light yet stay rock-solid.',
      obj_006:
        '[Pre-generated Demo] A compact supply line feeds fresh tap water through my brass faucet while my glazed ceramic basin catches splashes cleanly.',
      obj_007:
        '[Pre-generated Demo] My backrest was shaped by steaming and molding thin layers of wood into a gentle curve that supports your shoulders without extra bulk.',
      obj_008:
        '[Pre-generated Demo] My two-tier open frame separates heavy terracotta planters on top from easy-reach drinking glasses below—combining storage with café display.',
    };
    return howMap[objectId] || `[Pre-generated Demo] ${obj.detailed_description}`;
  }

  if (lower.includes('stop working') || lower.includes('break')) {
    if (objectId === 'obj_002') {
      return "[Pre-generated Demo] If I stopped working during the morning rush, the whole café would suddenly have to pivot to loose-leaf tea—and the chalkboard menu would be doing overtime!";
    }
    return `[Pre-generated Demo] If I went missing, this corner of the café (${obj.approximate_location}) would definitely feel less complete! ${obj.short_description}`;
  }

  return `[Pre-generated Demo] As the ${obj.name} (${obj.approximate_location}), ${obj.detailed_description} Ask me "Explain how you work" or "Tell me something interesting"—or add an API key in backend/.env for live AI replies!`;
}

export function getDemoSceneReply(userMessage: string): string {
  const lower = userMessage.toLowerCase();
  if (lower.includes('story')) {
    return '[Pre-generated Demo] Want a full multi-object tale? Click "Bring the Scene to Life" in the top bar to generate an interactive story where you can click every object mentioned!';
  }
  if (lower.includes('important') || lower.includes('objects')) {
    return '[Pre-generated Demo] The room is anchored by 8 key elements: the Espresso Machine and Chalkboard Menu run the service bar, the Fiddle-Leaf Fig Tree bridges the space, the White Wire Lounge Chairs and Wooden Dining Chair invite lingering, while the Black Dome Pendant Lamp, Water Basin, and Glassware Shelf complete the café’s rhythm.';
  }
  if (lower.includes('missed') || lower.includes('detail')) {
    return '[Pre-generated Demo] Notice the compact white ceramic water basin mounted directly onto the front of the sage-green bar, the acoustic panels suspended on the industrial ceiling, and the subtle warmth inside the black dome pendant lamp over the laptop corner.';
  }
  return `[Pre-generated Demo] ${DEMO_SCENE_ANALYSIS.scene_description} Atmosphere: ${DEMO_SCENE_ANALYSIS.atmosphere}. You can click any of the 8 highlighted objects to talk to them individually, or configure an AI API key in backend/.env for live conversational answers.`;
}

export const DEMO_STORIES: Record<StoryStyle, StoryResult> = {
  funny: {
    title: 'The Great Morning Rush Debate',
    style: 'funny',
    mode: 'demo',
    referenced_object_ids: ['obj_002', 'obj_001', 'obj_003', 'obj_005'],
    story:
      'In an imaginative moment before the café doors unlocked, [[obj_002|Espresso Machine]] let out a dramatic hiss of steam. "Everyone comes here for me," it boasted, rattling the warm cups on its roof.\n\n"Bold claim," replied [[obj_001|Chalkboard Menu]] from the left wall. "Without my hand-lettered spells, half the customers wouldn’t even know how to pronounce macchiato."\n\nFrom the center of the floor, [[obj_003|Fiddle-Leaf Fig Tree]] rustled a single leaf. "Please. I’m the reason every photo of this room looks like a design magazine."\n\nDown below, [[obj_005|White Wire Lounge Chair]] just chuckled. "Argue all you want—once they grab their cups, they spend the next two hours sitting with me."',
  },
  mystery: {
    title: 'The Case of the Untouched Candle',
    style: 'mystery',
    mode: 'demo',
    referenced_object_ids: ['obj_004', 'obj_007', 'obj_003', 'obj_006'],
    story:
      'As afternoon shadows lengthened across the concrete floor, [[obj_004|Black Dome Pendant Lamp]] flickered its warm golden beam onto the corner table. "Something curious happened here," it whispered.\n\n[[obj_007|Wooden Dining Chair]] creaked softly. "A guest sketched a map on a napkin, left a folded note beside the candle, and vanished before the rain started."\n\nTall enough to see across the entire café, [[obj_003|Fiddle-Leaf Fig Tree]] pointed a broad leaf toward the bar. "They stopped briefly at [[obj_006|Wall-Mounted Water Basin]]—and smiled at something written on the menu." The room fell quiet, holding its gentle secret until the next curious visitor sat down.',
  },
  adventure: {
    title: 'Expedition Across the Concrete Sea',
    style: 'adventure',
    mode: 'demo',
    referenced_object_ids: ['obj_008', 'obj_005', 'obj_003', 'obj_002'],
    story:
      'If this café were a miniature archipelago, the journey would begin at [[obj_008|Glassware & Terracotta Shelf]], where gleaming tumblers stand like crystal towers along the western harbor.\n\nCrossing the open floor leads straight through the curved canyon of [[obj_005|White Wire Lounge Chair]], orbiting a woven island rug beneath the towering canopy of [[obj_003|Fiddle-Leaf Fig Tree]].\n\nAt the heart of the expedition rises [[obj_002|Espresso Machine]]—a volcanic forge of steam and aroma powering every traveler bold enough to start a new project at the tables beyond.',
  },
  emotional: {
    title: 'Quiet Hours Between Sips',
    style: 'emotional',
    mode: 'demo',
    referenced_object_ids: ['obj_004', 'obj_007', 'obj_005', 'obj_002'],
    story:
      'Not every story in a café is loud. Beneath the soft amber circle of [[obj_004|Black Dome Pendant Lamp]], a tired writer exhaled and finally typed the sentence they had been searching for all week.\n\n[[obj_007|Wooden Dining Chair]] held steady through every draft, while across the aisle [[obj_005|White Wire Lounge Chair]] hosted two old friends catching up after years apart.\n\nBehind the bar, [[obj_002|Espresso Machine]] hummed its comforting rhythm—a quiet reminder that ordinary rooms become sanctuaries simply by welcoming people in.',
  },
  educational: {
    title: 'The Hidden Engineering of a Cozy Café',
    style: 'educational',
    mode: 'demo',
    referenced_object_ids: ['obj_002', 'obj_003', 'obj_004', 'obj_008'],
    story:
      'Look closely at this room and you will find clever science everywhere. On the counter, [[obj_002|Espresso Machine]] uses thermodynamics and ~9 bars of water pressure to extract aromatic coffee oils in under thirty seconds.\n\nJust a few steps away, [[obj_003|Fiddle-Leaf Fig Tree]] converts ambient daylight into chemical energy via photosynthesis while softening sound reflections across the concrete floor.\n\nOverhead, [[obj_004|Black Dome Pendant Lamp]] uses warm inner reflection to lower eye strain, while [[obj_008|Glassware & Terracotta Shelf]] pairs breathable porous clay pots with easy-access tempered glassware—proving great design blends physics, biology, and craft.',
  },
};
