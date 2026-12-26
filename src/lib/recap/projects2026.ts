/** `image` names a picture in public/recap-2026: `<image>.webp` (960 wide) and `<image>-480.webp`. */
export type RecapProject = { name: string; url: string; description: string; image: string }

/** Sites people shared in the showcase channel of Payload's Discord in 2026, opened, checked and photographed in December 2026. */
export const PROJECT_GROUPS: { title: string; projects: RecapProject[] }[] = [
  {
    title: "Sport and travel",
    projects: [
      { name: "Audi Revolut F1 Team", url: "https://www.audif1.com/", description: "Official team site: drivers, car, news and shop", image: "audi-revolut-f1-team" },
      { name: "Tunisia Cars", url: "https://www.tunisiacars.com/", description: "Car rental across Tunisia (French)", image: "tunisia-cars" },
      { name: "Discover Moreton Bay", url: "https://discovermoreton.com/", description: "Local events, businesses and suburbs in Queensland, Australia", image: "discover-moreton-bay" },
      { name: "Wily Assurances", url: "https://wily-assurances.com/", description: "Loan insurance quotes (French)", image: "wily-assurances" },
    ],
  },
  {
    title: "SaaS and apps",
    projects: [
      { name: "Orcamenus", url: "https://orcamenus.com/en", description: "QR menus, promotions and bookings for restaurants in Georgia, in three languages", image: "orcamenus" },
      { name: "Rezervos", url: "https://rezervosapp.cz/en", description: "Websites with built-in booking for restaurants, salons, clinics and hotels (Czech)", image: "rezervos" },
      { name: "Threetwo", url: "https://getthreetwo.com/", description: "Booking, memberships, workouts and AI coaching for gyms", image: "threetwo" },
      { name: "Trenago", url: "https://trenago.pl/", description: "Training plans, data and AI analysis for triathletes (Polish)", image: "trenago" },
      { name: "Kawlya", url: "https://kawlya.com/", description: "AI phone assistant that books appointments for French garages", image: "kawlya" },
      { name: "Falcon", url: "https://falconplatform.onlineresults.nl/en", description: "Job-ad campaigns and budgets for staffing agencies", image: "falcon" },
      { name: "Finly", url: "https://finly.ch/", description: "Leads, clients and workflows for Swiss financial advisers", image: "finly" },
      { name: "Ybil", url: "https://ybil.io/", description: "Digital waybills and transport management for European road freight", image: "ybil" },
      { name: "Onedash", url: "https://onedash.au/", description: "One workspace for apps, notes, tasks and team chat", image: "onedash" },
      { name: "ThreadPocket", url: "https://threadpocket.com/", description: "Turns Figma comments into a project plan for design teams", image: "threadpocket" },
      { name: "Riverbed", url: "https://riverbedfeed.com/", description: "RSS reader that saves what you keep as markdown", image: "riverbed" },
      { name: "Emocia", url: "https://emocia.net/", description: "Animated digital greeting cards and love letters", image: "emocia" },
      { name: "Area Signal", url: "https://areasignal.co/", description: "Scores London neighbourhoods on safety, transport, value and more", image: "area-signal" },
      { name: "OpenModels", url: "https://www.openmodels.run/", description: "Compares AI models, providers and MCP servers", image: "openmodels" },
      { name: "Angel OS", url: "https://www.spacesangels.com/", description: "Storefronts, memberships and communities for creators", image: "angel-os" },
    ],
  },
  {
    title: "Shops",
    projects: [
      { name: "ALLOUT", url: "https://allout.pl/", description: "Triathlon and running clothing, with the shop's ERP also in Payload (Polish)", image: "allout" },
      { name: "Electrofit", url: "https://electrofit.ae/", description: "Protein and supplements in the UAE", image: "electrofit" },
      { name: "Erson", url: "https://erson.de/", description: "Acrylic tubes, rods and sheets; moved from WooCommerce, about 25 languages (German)", image: "erson" },
    ],
  },
  {
    title: "Art and culture",
    projects: [
      { name: "Aldo Castillo Gallery", url: "https://www.aldocastillogallery.com/", description: "Contemporary and Latin American art in Naples, Florida, with its own sales system", image: "aldo-castillo-gallery" },
      { name: "Geary Gallery", url: "https://gearygallery.com/", description: "Art gallery, framing and restoration in Darien, Connecticut", image: "geary-gallery" },
      { name: "Sensenhammer", url: "https://www.sensenhammer.de/", description: "Industrial museum and event venue in Leverkusen, Germany", image: "sensenhammer" },
      { name: "Florencia Yunis", url: "https://www.florenciayunis.com/de", description: "Singer and songwriter in Switzerland", image: "florencia-yunis" },
      { name: "UD Promotion", url: "https://udpromo.de/", description: "Artist and event agency in Essen, Germany", image: "ud-promotion" },
    ],
  },
  {
    title: "Building and industry",
    projects: [
      { name: "Varmora", url: "https://varmora.com/", description: "Large Indian maker of tiles and bathware", image: "varmora" },
      { name: "Flexi Surfaces", url: "https://flexisurfaces.com/", description: "Flexible, lightweight tiles", image: "flexi-surfaces" },
      { name: "Marvell Tile & Stone", url: "https://www.marvellco.com.au/", description: "Tiling and natural stone in Perth, Australia", image: "marvell-tile-stone" },
      { name: "Aerobel", url: "https://www.aerobel.tech/", description: "Ecological insulation materials", image: "aerobel" },
      { name: "MAKO", url: "https://mako.aero/", description: "Film that reduces drag on aircraft", image: "mako" },
      { name: "Thermacon", url: "https://thermacon.nl/en", description: "Heat pumps and ventilation (Netherlands)", image: "thermacon" },
      { name: "raumschaft", url: "https://www.raumschaft.ch/", description: "Architecture and construction management (Switzerland)", image: "raumschaft" },
    ],
  },
  {
    title: "Health",
    projects: [
      { name: "Pharmacy 777", url: "https://www.pharmacy777.com.au/", description: "Australian pharmacy group with 87 locations", image: "pharmacy-777" },
      { name: "Uma Health", url: "https://www.umahealth.care/", description: "Online menopause care with certified providers (Belgium)", image: "uma-health" },
    ],
  },
  {
    title: "Education and public",
    projects: [
      { name: "Uni-FACEF", url: "https://www.unifacef.com.br/", description: "Public university centre in Franca, Brazil; strong accessibility work", image: "uni-facef" },
      { name: "Informatics Club UZH", url: "https://icuzh.ch/", description: "Computer science students at the University of Zurich", image: "informatics-club-uzh" },
      { name: "CoSTAR Network", url: "https://costarnetwork.co.uk/", description: "UK research network for creative technology", image: "costar-network" },
      { name: "U.S. Soy", url: "https://www.ussoy.org/", description: "Promotes U.S. soybeans for food, feed, fuel and industry", image: "u-s-soy" },
      { name: "NLV Codes", url: "https://nlvcodes.com/courses", description: "Payload and Next.js courses, sold and hosted through Payload", image: "nlv-codes" },
    ],
  },
  {
    title: "News and communities",
    projects: [
      { name: "kinewsletter.ch", url: "https://www.kinewsletter.ch/", description: "Daily AI news and a weekly newsletter for Switzerland (German)", image: "kinewsletter-ch" },
      { name: "Fruity Rumpus Asshole Factory", url: "https://fruityrumpus.com/forums", description: "Forum and publishing label for Homestuck fans", image: "fruity-rumpus-asshole-factory" },
      { name: "impondesk", url: "https://impondesk.com/", description: "Articles and guides on software architecture", image: "impondesk" },
    ],
  },
  {
    title: "Agencies and studios",
    projects: [
      { name: "Instance", url: "https://instance.studio/", description: "UX, design and development studio", image: "instance" },
      { name: "Beease", url: "https://beease.fr/", description: "Web and mobile agency (France)", image: "beease" },
      { name: "Inoo", url: "https://inoo.ch/", description: "Web and AI agency (Switzerland)", image: "inoo" },
      { name: "Sunlime", url: "https://www.sunlime.at/", description: "Web agency in Styria, Austria", image: "sunlime" },
      { name: "Lost Pixels", url: "https://lostpixels.com/", description: "Software and design studio (Romania)", image: "lost-pixels" },
      { name: "Hoofs", url: "https://hoofs.studio/en", description: "Web and creative studio (Netherlands)", image: "hoofs" },
      { name: "Boiling Brains", url: "https://www.boilingbrains.io/", description: "UX/UI design studio", image: "boiling-brains" },
      { name: "MvD-Visuals", url: "https://mvdvisuals.com/", description: "Motion design studio", image: "mvd-visuals" },
      { name: "Rubix Studios", url: "https://rubixstudios.com.au/", description: "Branding and web agency (Australia)", image: "rubix-studios" },
      { name: "Conti Digital", url: "https://www.petertconti.com/", description: "AWS and commerce platforms (Florida)", image: "conti-digital" },
      { name: "Cool Cat Ideas", url: "https://coolcatideas.com/", description: "Small software house for shops and plugins (Poland)", image: "cool-cat-ideas" },
      { name: "One Payload", url: "https://onepayload.com/", description: "Shops and business websites (India)", image: "one-payload" },
      { name: "Bunyaan", url: "https://bunyaan.io/", description: "AI and software company behind Asaas", image: "bunyaan" },
      { name: "OD LABS", url: "https://odtechlab.com/", description: "Developer portfolio (India)", image: "od-labs" },
      { name: "Wynn Nguyen", url: "https://wynn-nguyen-dev.vercel.app/", description: "Developer portfolio on Payload 4 and TanStack Start (Vietnam)", image: "wynn-nguyen" },
    ],
  },
  {
    title: "Made for Payload users",
    projects: [
      { name: "Asaas", url: "https://asaas.foundation/", description: "Open-source site and shop builder on Payload", image: "asaas" },
      { name: "Payload Stack", url: "https://payloadstack.com/", description: "Open-source SaaS starter: organisations, Stripe, dashboard", image: "payload-stack" },
      { name: "Payload Solutions", url: "https://payload.solutions/", description: "Plugins and products for Payload", image: "payload-solutions" },
      { name: "OffPress", url: "https://offpress.ai/", description: "Moves an existing website to Payload with AI", image: "offpress" },
      { name: "payload-agent", url: "https://agent.aamdmn.com/", description: "Manage Payload content from Slack, Telegram or WhatsApp", image: "payload-agent" },
      { name: "Atomic Payload", url: "https://www.atomicpayload.com/", description: "Open-source website builder inside the Payload dashboard", image: "atomic-payload" },
      { name: "payloadtwist", url: "https://payloadtwist.com/", description: "Visual theme editor for the Payload 4 admin", image: "payloadtwist" },
      { name: "payload reserve", url: "https://payloadreserve.com/", description: "Booking and reservation plugin, with live demos", image: "payload-reserve" },
      { name: "Payload Directory", url: "https://payloaddirectory.dev/", description: "This directory", image: "payload-directory" },
    ],
  },
]

/** The most colourful pictures, in three rows, for the wall at the top of the page. */
export const WALL: string[][] = [
  ['kawlya', 'costar-network', 'raumschaft', 'sunlime', 'audi-revolut-f1-team', 'uma-health', 'finly'],
  ['varmora', 'trenago', 'florencia-yunis', 'mako', 'u-s-soy', 'electrofit', 'instance'],
  ['wily-assurances', 'hoofs', 'pharmacy-777', 'ud-promotion', 'flexi-surfaces', 'sensenhammer', 'aerobel'],
]
