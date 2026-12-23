import type { Service } from "./types";

// Same five steps for every service unless a service overrides them
const processSteps = [
  { t: "Visit our studio", d: "Walk-ins are welcome. See finishes, colour combinations and hardware, and share details of your home." },
  { t: "Design & quote", d: "A scaled layout and 3D views, with storage mapped to what you actually own. Then an itemised, fixed quote from real samples." },
  { t: "Advance, then site visit", d: "Once the quote is finalised and an advance is paid, we visit the site and study it: measurements, plumbing and electrical points, and how the room is used." },
  { t: "Production", d: "Every module is cut, edge-banded and assembled in our contracted factories in Pune and Mumbai, on German machinery, for a precise, durable finish." },
  { t: "Installation & handover", d: "Our own team installs and aligns every module, then walks you through care and the 15-year hardware warranty. Delivery from design sign-off to handover is 45 days." },
];

// Process photos in public/process/: sample-room-hd.jpg was supplied by the client, layout-hd.jpg is from the Titanium Marquina project; the rest are free-licence Unsplash images. All sharpened for the process page (unsplash.com/license). Swap for own photos when available.
// The /process page: the same five steps, with what happens at each and what you leave with
export const processDetail = processSteps.map((st, i) => ({ ...st, ...[
  { i: "/process/sample-room-hd.jpg", tags: ["Walk-ins welcome", "Finishes & colours", "Hardware"], out: "A clear studio brief for your home" },
  { i: "/process/layout-hd.jpg", tags: ["Scaled layout", "3D views", "Itemised quote"], out: "A layout, 3D views and an itemised, fixed quote" },
  { i: "/process/site-visit-hd.jpg", tags: ["Measurements", "Plumbing & electrical points", "How you use the room"], out: "Exact site measurements, taken after the advance" },
  { i: "/process/production-hd.jpg", tags: ["Contracted factories", "Pune and Mumbai", "German machinery"], out: "Modules made to measure in our contracted factories in Pune and Mumbai" },
  { i: "/process/installation-hd.jpg", tags: ["Installation", "Alignment", "Care walkthrough"], out: "Handover with the 15-year hardware warranty, 45 days from design sign-off" },
][i] }));

export const services: Service[] = [
  {
    slug: "modular-kitchens",
    faqs: [
      { q: "How much does a modular kitchen cost in Surat?", a: "It depends mainly on the size and layout of the kitchen, the shutter finish (laminate, acrylic, PU or veneer), the countertop and the hardware. After you visit the studio and share your details, we give you an itemised, fixed quote, so you see the cost of every module before production starts. We measure the site after the quote is finalised and an advance is paid." },
      { q: "How long does it take to make and install a modular kitchen?", a: "Most kitchens take 45 days from design sign-off to handover. Modules are made in our contracted factories in Pune and Mumbai, on German machinery, while the site is prepared, then our own team installs them." },
      { q: "Which kitchen layout is right for my home?", a: "An L-shape suits most medium kitchens and keeps movement easy. A U-shape gives the most counter and storage for people who cook a lot. A parallel kitchen makes the best use of long, narrow apartment kitchens. An island works in open-plan homes with enough clear floor space around it. We recommend a layout after you share your floor plan in the studio, and confirm it when we measure the site." },
      { q: "What materials and hardware do you use?", a: "Carcasses are BWP plywood, with moisture-resistant boards near the sink. Shutters come in acrylic, PU, laminate or veneer, and tops in quartz or granite. Soft-close hinges and branded channels from makers such as Hettich and Blum are standard, not upgrades, and every module is cut and edge-banded in our contracted factories in Pune and Mumbai, on German machinery." },
      { q: "Is there a warranty on the kitchen?", a: "Yes. Hardware carries a 15-year warranty, and our own team installs, aligns and hands over every kitchen with a care walkthrough." },
      { q: "Can I see the design before you build it?", a: "Yes. You get a scaled 2D layout and 3D views of your kitchen, and you choose shutters, finishes and hardware from real samples before signing off. Nothing is cut until you approve the design." },
    ],
    seo: { title: "Modular Kitchens in Surat: L, U, Parallel, Island", description: "Modular kitchens in Surat, designed and executed by one team. Made in contracted factories in Pune and Mumbai on German machinery. Visit our studio." },
    t: "Modular kitchens",
    short: "Parallel, L-shape, island and U-shape kitchens built around how you cook.",
    i: "/works/gokuldham/01.jpg",
    tags: ["Layout", "Shutters", "Hardware"],
    intro: [
      "A kitchen is the hardest-working room in the house. We design it around your cooking style, your appliances and the way your family moves through the space, so every drawer lands exactly where your hand reaches for it.",
      "From compact apartment kitchens to open island layouts, each module is cut, edge-banded and assembled in our contracted factories in Pune and Mumbai, on German machinery, and finished to the millimetre.",
    ],
    sections: [
      { h: "Planned around the way you cook", p: ["We map the work triangle between hob, sink and fridge, then plan tall units, corner solutions and appliance garages so nothing is wasted.", "Heights are set to you, not to a catalogue, so the counter, wall units and chimney all sit at a comfortable reach."] },
      { h: "Materials that handle daily life", p: ["BWP plywood carcasses, moisture-resistant boards near the sink, and shutters in acrylic, PU, laminate or veneer that stay true for years.", "Quartz and granite tops, soft-close hinges and branded channels come standard, not as upgrades."] },
    ],
    deliverables: ["Studio brief and appliance plan", "2D layout and 3D kitchen views", "Shutter, finish and hardware selection", "Countertop, sink and backsplash coordination", "Modules made in our contracted factories in Pune and Mumbai", "Installation, alignment and cleanup", "15-year warranty on hardware"],
    options: [
      { t: "L-shape", d: "Two connected walls with an open end, ideal for medium kitchens and easy movement.", i: "1556912173-3bb406ef7e77" },
      { t: "U-shape", d: "Three walls of storage and counter for serious cooks who want everything within reach.", i: "1556909114-f6e7ad7d3136" },
      { t: "Parallel", d: "Two facing counters that make the most of long, narrow apartment kitchens.", i: "1556911220-bff31c812dba" },
      { t: "Island", d: "A central island for prep, breakfast and conversation in open-plan homes.", i: "1565538810643-b5bdb714032a" },
    ],
    process: processSteps,
  },
  {
    slug: "wardrobes",
    faqs: [
      { q: "How much does a custom wardrobe cost?", a: "The price depends on the wardrobe's width and height, the shutter type (sliding, hinged or walk-in), the finish, lofts and the internal fittings you choose. After you visit the studio and share your room sizes, we give an itemised, fixed quote, so you know the exact cost before production. We measure the room after the quote and advance." },
      { q: "Sliding or hinged wardrobe: which should I choose?", a: "Sliding shutters save floor space, so they suit compact bedrooms or rooms where a door swing would hit the bed. Hinged doors open fully and give complete access to every shelf, which works well in larger rooms. We suggest the best fit after seeing the room." },
      { q: "How do you plan the inside of the wardrobe?", a: "We start with a storage audit of what you own: long and short hanging, folded clothes, trousers, shoes, jewellery and accessories. Then we plan pull-out trays, drawers and racks around it, and use lofts above for luggage and seasonal items." },
      { q: "What finishes are available for wardrobe shutters?", a: "Laminate, acrylic, fluted glass, mirror and veneer, with profile or concealed handles. You choose from real samples, and we show the options in 3D before production." },
      { q: "How long does a wardrobe take to make and install?", a: "Modules are made in our contracted factories in Pune and Mumbai, on German machinery, after you approve the design, then installed and aligned by our own team. Delivery is 45 days from design sign-off to handover." },
      { q: "Is there a warranty on wardrobes?", a: "Yes. Wardrobe hardware, including soft-close hinges and channels, carries a 15-year warranty." },
    ],
    seo: { title: "Wardrobes in Surat: Sliding, Hinged & Walk-in", description: "Custom wardrobes in Surat: sliding, hinged and walk-in. Designed and executed by one team, BWP plywood carcasses. Visit our studio to see more." },
    t: "Wardrobes",
    short: "Sliding, hinged and walk-in storage with fittings sized to your wardrobe.",
    i: "/works/serene-wardrobe/01.jpg",
    tags: ["Sliding", "Walk-in", "Lofts"],
    intro: [
      "A good wardrobe starts with what goes inside it. We count your hanging, folding and accessory needs first, then design the shutters around them.",
      "Floor-to-ceiling units, lofts and smart internals mean more storage in the same wall.",
    ],
    sections: [
      { h: "Inside first, outside second", p: ["Long and short hanging, pull-out trays, trouser racks, jewellery drawers and shoe pull-outs are planned to your actual collection.", "Lofts above take seasonal items, so everyday clothes stay at eye level."] },
      { h: "Shutters that suit the room", p: ["Sliding shutters save floor space in compact bedrooms; hinged doors give full access in larger rooms.", "Choose from laminate, acrylic, fluted glass, mirror or veneer, with profile or concealed handles."] },
    ],
    deliverables: ["Storage audit of your clothes and accessories", "Internal layout with hanging, drawers and trays", "3D views with shutter options", "Loft and overhead storage planning", "Soft-close hardware and lighting", "Installation and alignment", "15-year warranty on hardware"],
    options: [
      { t: "Sliding", d: "Space-saving shutters on smooth tracks, perfect where door swing is tight.", i: "1558997519-83ea9252edf8" },
      { t: "Hinged", d: "Classic doors that open fully for complete access to every shelf.", i: "1595428774223-ef52624120d2" },
      { t: "Walk-in", d: "An open dressing room with lit shelves, islands and full-length mirrors.", i: "1616486338812-3dadae4b4ace" },
      { t: "Lofts", d: "Overhead storage to the ceiling for luggage, bedding and seasonal items.", i: "1595428774223-ef52624120d2" },
    ],
    process: processSteps,
  },
  {
    slug: "living-tv-units",
    faqs: [
      { q: "How much does a custom TV unit cost?", a: "It depends on the size of the wall, the panelling or stone finish, the console and storage, and the display lighting. After you visit the studio and share the wall size, we give an itemised, fixed quote before anything is made. We measure the wall after the quote and advance." },
      { q: "How do you hide the TV wires?", a: "Wiring is planned from day one. We design concealed channels inside the panelling and ventilated cabinets for set-top boxes, routers and speakers, so the finished wall looks clean and the electronics stay cool." },
      { q: "How big should the TV unit be?", a: "We size the unit to your sofa position and viewing distance, and to the full wall rather than just the TV. You see the proportions in a 3D design before production." },
      { q: "What finishes can I choose for a TV wall?", a: "Fluted, slatted or upholstered panels, stone finishes, veneer and laminate, with floating consoles, open niches and lit display shelves. You choose from real samples." },
      { q: "Is there a warranty on living room furniture?", a: "Yes. Hardware carries a 15-year warranty, and our own team installs every unit." },
    ],
    seo: { title: "TV Units & Living Room Furniture in Surat", description: "Custom TV units, wall panelling, consoles and display units for living rooms in Surat. Designed and executed to measure and installed by our own team. Visit our studio to see more." },
    t: "Living and TV units",
    short: "Panelling, consoles and display units that anchor the room.",
    i: "/works/avadh-ayuska/10.jpg",
    tags: ["Panelling", "Consoles", "Display"],
    intro: [
      "The living room is where your home is seen. We design TV walls, consoles and display units that hide clutter and show off what matters.",
      "Wires, set-top boxes and speakers are planned in from day one, so the finished wall looks clean.",
    ],
    sections: [
      { h: "A feature wall, not just a TV stand", p: ["Fluted panels, stone finishes and floating consoles turn the TV wall into the centrepiece of the room.", "Concealed wiring channels and ventilated cabinets keep electronics tidy and cool."] },
      { h: "Storage that doesn't look like storage", p: ["Closed drawers for everyday clutter, open niches for books and art, and lit display shelves for collectibles.", "Every unit is sized to your sofa and viewing distance."] },
    ],
    deliverables: ["Wall measurement and viewing-distance plan", "3D feature wall design", "Concealed wiring and point planning", "Panelling, stone and finish selection", "Display lighting layout", "Installation and cleanup", "15-year warranty on hardware"],
    options: [
      { t: "TV wall", d: "Full-height panelled walls with a floating console and hidden wiring.", i: "1600607687939-ce8a6c25118c" },
      { t: "Panelling", d: "Fluted, slatted or upholstered panels that add warmth and texture.", i: "1586023492125-27b2c045efd7" },
      { t: "Display units", d: "Lit shelves and glass cabinets for books, art and collectibles.", i: "1600121848594-d8644e57abab" },
      { t: "Consoles", d: "Low, wide consoles that ground the room and hold everyday essentials.", i: "1493809842364-78817add7ffb" },
    ],
    process: processSteps,
  },
  {
    slug: "bedroom-furniture",
    faqs: [
      { q: "How much does bedroom furniture cost?", a: "It depends on what the room needs (bed, headboard, dresser, study unit, side tables), the sizes and the finishes. After you visit the studio and share the room sizes, we give an itemised, fixed quote. We measure the room after the quote and advance." },
      { q: "Do you make storage beds?", a: "Yes. We make hydraulic-lift beds and drawer-storage beds that keep bedding and luggage out of sight, with upholstered or panelled headboards." },
      { q: "Can you fit a study unit into a bedroom?", a: "Yes. We design compact desks with shelves and cable management, often wall-mounted to save floor space, alongside bedside tables with charging points and dressers with mirrors and lighting." },
      { q: "Do you design kids' rooms?", a: "Yes. Kids' rooms use durable, modular desks, bunks and storage that can change as the child grows." },
      { q: "Is there a warranty on bedroom furniture?", a: "Yes. Hardware carries a 15-year warranty, and every piece is installed by our own team." },
    ],
    seo: { title: "Bedroom Furniture in Surat: Beds & Dressers", description: "Beds, dressers and study units made to measure in Surat. Designed and executed by one team. Visit our studio in Pal Gam to see more." },
    t: "Bedroom furniture",
    short: "Storage beds, side tables, dressers and study units for restful rooms.",
    i: "/service-photos/bedroom.jpg",
    tags: ["Beds", "Dressers", "Study"],
    intro: [
      "A bedroom should feel calm, not crowded. We design beds, dressers and study corners that fit together as one quiet, well-organised room.",
      "Hydraulic storage beds and wall-mounted units free up floor space without giving up storage.",
    ],
    sections: [
      { h: "Rest and storage in one", p: ["Hydraulic and drawer-storage beds hold bedding and luggage out of sight.", "Upholstered or panelled headboards add comfort and character."] },
      { h: "Room for every routine", p: ["Dressers with mirrors and lighting, compact study units and bedside tables with charging points.", "Kids' rooms grow with the child, with modular desks, bunks and storage."] },
    ],
    deliverables: ["Room layout and furniture plan", "3D bedroom design", "Bed, headboard and storage selection", "Dresser and study unit design", "Lighting and charging point planning", "Installation and cleanup", "15-year warranty on hardware"],
    options: [
      { t: "Storage beds", d: "Hydraulic and drawer beds that hide bedding, luggage and more.", i: "1505693416388-ac5ce068fe85" },
      { t: "Dressers", d: "Lit mirrors and drawers sized for your daily essentials.", i: "1513694203232-719a280e022f" },
      { t: "Study units", d: "Compact desks with shelves and cable management for work at home.", i: "1524758631624-e2822e304c36" },
      { t: "Kids' rooms", d: "Playful, durable furniture that adapts as children grow.", i: "1571508601891-ca5e7a713859" },
    ],
    process: processSteps,
  },
  {
    slug: "office-furniture",
    faqs: [
      { q: "How much does office furniture cost?", a: "It depends on the number of seats, the desk sizes, the storage, the finishes and the hardware. After you visit the studio and share your floor plan and team size, we give an itemised, fixed quote before production. We measure the office after the quote and advance." },
      { q: "What office furniture do you make?", a: "Workstations and desks, cabin and director tables, meeting and conference tables, reception counters, and storage such as file cabinets, overhead units and lockers. Everything is made to measure for your office." },
      { q: "How do you plan wiring at the desks?", a: "Power, data and charging points are planned with the desk layout. Cable trays and wire managers are built into the furniture, so cables stay off the floor and out of sight." },
      { q: "How long does office furniture take?", a: "Delivery is 45 days from design sign-off to handover. Modules are made in our contracted factories in Pune and Mumbai, on German machinery, and installed by our own team." },
      { q: "Is there a warranty on office furniture?", a: "Yes. Hardware carries a 15-year warranty, and our own team installs every unit." },
    ],
    seo: { title: "Office Furniture in Surat: Desks & Workstations", description: "Modular office furniture in Surat: workstations, cabin desks, meeting tables, reception counters and storage, made to measure. Visit our studio to see more." },
    t: "Office furniture",
    short: "Workstations, cabins, meeting tables, reception counters and storage made to measure.",
    // Own office projects. The reception photo is cropped to leave out the client's logo.
    i: "/service-photos/office-workstations.jpg",
    tags: ["Workstations", "Cabins", "Storage"],
    accent: "how you work",
    intro: [
      "A good office helps people focus. We plan desks, cabins, meeting rooms and storage around your team, your floor plan and the way you work each day.",
      "Every piece is made to measure in one consistent set of finishes, from the reception counter to the last workstation.",
    ],
    sections: [
      { h: "Desks planned around your team", p: ["Workstations are sized to your floor, with clear walkways and enough desk space and storage for each person.", "Power, data and charging points are planned with the layout, and cable trays keep wires out of sight."] },
      { h: "Cabins, meetings and reception", p: ["Cabin tables with side units and closed storage, and meeting tables sized to your room and your team.", "Reception counters and back panels finished to match the rest of the office."] },
    ],
    deliverables: ["Seating and layout plan", "3D office design", "Workstation, cabin and meeting table design", "Storage and filing plan", "Power, data and cable planning", "Installation and cleanup", "15-year warranty on hardware"],
    options: [
      { t: "Workstations", d: "Linear, L-shape and shared desks with built-in cable management and storage.", i: "/service-photos/office-workstations.jpg" },
      { t: "Cabins", d: "Director and manager tables with side units and closed storage behind.", i: "/service-photos/office-cabin.jpg" },
      { t: "Meeting rooms", d: "Conference tables with power points, and wall units for screens and storage.", i: "/service-photos/office-meeting.jpg" },
      { t: "Reception & storage", d: "Front counters, file cabinets, lockers and overhead units in matching finishes.", i: "/service-photos/office-reception.jpg" },
    ],
    process: [{ ...processSteps[0], d: "Walk-ins are welcome. See finishes, colour combinations and hardware, and share your office floor plan and team size." }, ...processSteps.slice(1)],
  },
  {
    slug: "whole-home",
    faqs: [
      { q: "How much does whole-home modular furniture cost?", a: "It depends on the size of the home (2BHK, 3BHK or villa), how many rooms you furnish, and the materials and finishes you choose. We plan the whole home, then give one itemised, fixed quote covering every room." },
      { q: "How long does whole-home modular furniture take?", a: "Timelines depend on the size of the home and any civil, electrical or plumbing work. We work to a 45-day delivery from design sign-off to handover, schedule everything together to avoid rework, and confirm a schedule with your quote. You get weekly site updates." },
      { q: "What is included in whole-home modular furniture?", a: "A whole-home layout and mood board, 3D views of every room, a material and finish palette, electrical, ceiling and lighting plans, all modular furniture and wardrobes, project management with site updates, and a handover with a care guide and warranty." },
      { q: "Do I deal with one team for everything?", a: "Yes. You get a single point of contact, a single timeline and a single warranty. We design, have modules made in our contracted factories in Pune and Mumbai on German machinery, and install with our own team." },
      { q: "Which cities do you work in?", a: "Our studio is in Pal Gam, Surat, and our own teams have delivered homes in Surat, Mumbai, Navi Mumbai, Ahmedabad, Hyderabad and Pune." },
    ],
    seo: { title: "Whole-Home Modular Furniture in Surat", description: "Whole-home modular furniture in Surat: kitchens, wardrobes, TV units and bedrooms, designed and executed by one team on one itemised, fixed quote." },
    t: "Whole-home modular furniture",
    short: "End-to-end modular furniture for your home: selection, sourcing, design, execution and installation.",
    i: "/works/avadh-ayuska/02.jpg",
    tags: ["Selection", "Sourcing", "Execution", "Installation"],
    intro: [
      "One team for the whole home. We plan every room together, so the kitchen, wardrobes, living and bedrooms share one consistent material palette.",
      "You get a single point of contact, a single timeline and a single warranty.",
    ],
    sections: [
      { h: "Every room, one design language", p: ["We start with a whole-home mood board, then carry finishes, colours and details through every space.", "Furniture, lighting, false ceilings and paint are coordinated so nothing clashes."] },
      { h: "Turnkey, on schedule", p: ["Civil work, electrical, plumbing and furniture are scheduled together to avoid rework.", "Weekly site updates keep you informed without having to chase anyone."] },
    ],
    deliverables: ["Whole-home layout and mood board", "3D views for every room", "Material and finish palette", "Electrical, ceiling and lighting plans", "All modular furniture and wardrobes", "Project management and site updates", "Handover with care guide and warranty"],
    options: [
      { t: "2BHK homes", d: "Smart, space-saving furniture for compact apartments.", i: "1522708323590-d24dbb6b0267" },
      { t: "3BHK homes", d: "Family homes with storage planned for every member.", i: "1560448204-e02f11c3d0e2" },
      { t: "Villas", d: "Spacious, made-to-measure furniture across multiple floors.", i: "1600566753190-17f0baa2a6c3" },
    ],
    process: processSteps,
  },
];

export const getService = (slug: string) => services.find((s) => s.slug === slug);
