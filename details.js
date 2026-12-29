// EDIT THIS FILE to change the shop's details. Keep the quotes and commas.
// Anything left as "" is shown as "coming soon" or hidden on the website.
const SHOP = {
  name: "Sood Hardware Store & Timbers",
  phone: "+91 94590 79343",
  whatsapp: "919459079343",   // country code + number, digits only
  email: "",
  address: "VPO Panchrukhi, Andretta Road, Tehsil Palampur, District Kangra, Himachal Pradesh",    // full address with city and PIN code
  hours: "9 am to 6 pm",      // e.g. "Monday to Saturday, 9 am to 8 pm"
  map: "https://www.google.com/maps/search/?api=1&query=Andretta+Road%2C+Panchrukhi%2C+Palampur%2C+Himachal+Pradesh",        // Google Maps link to the shop
  instagram: "",  // full link, e.g. "https://instagram.com/yourpage"
  facebook: "",   // full link
  gst: ""         // GST number, if you want it shown at the bottom
};

// Product catalogue. Each group is its own section on the page. "group" starts a new row with that heading.
// To remove a design, delete its line. To rename it, change "name". "id" picks the 3D model, so leave it as it is.
const METAL_FINISHES = ["Brass", "Antique brass", "Rose gold", "Chrome", "Steel", "Black"];
const inches = a => a.map(n => n + " in"), mm = a => a.map(n => n + " mm"), feet = a => a.map(n => n + " ft");
// "design" opens that tab of the 3D designer. "views" renames the picture buttons. "flat" means there is no turning model.
const CATALOG = [
  { id: "doors", name: "Doors", unit: "pieces", flat: true, design: "door", text: "Teak panel doors, flush doors and doors with glass, made ready for your frame.", sizeName: "Size", size: ["2.5 × 6.5 ft", "3 × 7 ft", "3.5 × 7 ft", "4 × 7 ft"], thick: mm([30, 32, 35, 38]), startThick: "32 mm",
    items: [
      { id: "panels", name: "Teak panel door", group: "Panel doors", note: "Solid wood frame with raised panels. A classic choice for the main door." }, { id: "walnutp", name: "Walnut panel door" }, { id: "maroon", name: "Maroon panel door" },
      { id: "flushteak", name: "Teak flush door", group: "Flush doors", note: "Flat on both sides and easy to clean. Good for bedrooms." }, { id: "flushwhite", name: "White flush door" }, { id: "flushwalnut", name: "Walnut flush door" },
      { id: "lines", name: "Walnut with brass lines", group: "Designer doors" }, { id: "charcoal", name: "Charcoal with steel lines" }, { id: "glassgreen", name: "Green with glass strip" }, { id: "glassteak", name: "Teak with glass strip" } ] },
  { id: "windows", name: "Windows", unit: "pieces", flat: true, design: "window", text: "Timber windows with clear, frosted or tinted glass, with or without mesh.", sizeName: "Size", size: ["3 × 4 ft", "4 × 4 ft", "5 × 4 ft", "6 × 4 ft"], extra: ["Mesh (jali)", ["Without mesh", "With mesh"]],
    items: [
      { id: "teak", name: "Teak, clear glass" }, { id: "white", name: "White grid" }, { id: "tinted", name: "Walnut, tinted glass" }, { id: "green", name: "Green, frosted glass" },
      { id: "teakgrid", name: "Teak grid" }, { id: "charcoal", name: "Charcoal frame" }, { id: "meshteak", name: "Teak with mesh" }, { id: "pine", name: "Pine grid" } ] },
  { id: "wardrobes", name: "Wardrobes", unit: "pieces", flat: true, views: { use: "Open" }, text: "Plywood wardrobes finished in sunmica, with shelves and hanging space.", sizeName: "Width", size: feet([4, 5, 6, 8, 10]), extra: ["Shutters", ["Hinged", "Sliding"]],
    items: [
      { id: "green", name: "Bottle green, brass bars" }, { id: "teak", name: "Teak, black bars" }, { id: "ivory", name: "Ivory, brass knobs" },
      { id: "navy", name: "Navy, brass bars" }, { id: "walnut", name: "Walnut, steel handles" }, { id: "maroon", name: "Maroon, brass handles" } ] },
  { id: "kitchens", name: "Fancy kitchens", unit: "pieces", flat: true, design: "kitchen", views: { use: "Open" }, text: "Modular kitchens with drawers, baskets, wall cabinets and stone counters.", sizeName: "Width", size: feet([8, 10, 12, 14]), extra: ["Layout", ["Straight", "L-shape"]],
    items: [
      { id: "green", name: "Green and teak" }, { id: "maroon", name: "Maroon classic" }, { id: "walnut", name: "Walnut and white" },
      { id: "navy", name: "Navy and ivory" }, { id: "white", name: "White and teak" }, { id: "mustard", name: "Mustard and white" } ] },
  { id: "baskets", name: "Kitchen baskets", unit: "pieces", flat: true, text: "Steel baskets and trays that slide out of your kitchen cabinets.", sizeName: "Width", size: inches([15, 17, 19, 21]),
    items: [
      { id: "plain", name: "Plain basket", note: "For pots, pans and bowls." }, { id: "plates", name: "Plate basket (thali)", note: "Holds plates upright so they dry well." }, { id: "cups", name: "Cup and saucer basket", note: "Low sides, so cups are easy to pick up." },
      { id: "cutlery", name: "Cutlery tray", note: "Keeps spoons, forks and knives apart." }, { id: "bottles", name: "Bottle pull-out", note: "A narrow two-shelf unit for oil and sauce bottles.", one: true }, { id: "vegetables", name: "Vegetable basket", note: "Deep and open, so air reaches onions and potatoes." } ] },
  { id: "timber", name: "Timber", unit: "pieces", flat: true, text: "Planks and frame timber cut for doors, windows and furniture.", sizeName: "Length", size: feet([4, 6, 7, 8, 10, 12]), extra: ["Cut", ["Plank", "Door frame (chaukhat)", "Batten"]],
    items: [
      { id: "teak", name: "Teak (sagwan)", note: "Resists water and termites. Best for main doors, windows and good furniture." }, { id: "sal", name: "Sal", note: "Very hard and strong. Best for door frames and beams." }, { id: "deodar", name: "Deodar", note: "Straight, light and scented. Good for windows and wall panels." },
      { id: "sheesham", name: "Sheesham", note: "Dark, rich grain. Best for beds, tables and carved work." }, { id: "pine", name: "Pine (chir)", note: "Easy on the budget. Best kept indoors." } ] },
  { id: "mesh", name: "Mesh (jali)", unit: "metres", flat: true, text: "Mesh for windows, doors, cupboards and fences.", sizeName: "Width", size: feet([2, 3, 4]),
    items: [
      { id: "steel", name: "Stainless steel mesh", note: "Strong and does not rust easily. For windows and kitchen doors." }, { id: "alu", name: "Aluminium mesh", note: "Light and easy to fit on window frames." }, { id: "fibre", name: "Fibreglass mosquito mesh", note: "Soft, dark and hard to notice from inside." },
      { id: "weld", name: "Welded square mesh", note: "Stiff wire squares for guards, cages and fences." }, { id: "diamond", name: "Diamond mesh", note: "For grills, cupboards and safety screens." } ] },
  { id: "handles", name: "Handles", unit: "pieces", start: "Brass", text: "Everyday handles and knobs for doors, drawers and cupboards.", finish: METAL_FINISHES, size: inches([4, 6, 8, 10, 12]),
    items: [
      { id: "round", name: "Round bar" }, { id: "square", name: "Square bar" }, { id: "bow", name: "Bow" }, { id: "dee", name: "D handle" },
      { id: "strap", name: "Flat arch" }, { id: "cup", name: "Cup pull", one: true }, { id: "edge", name: "Edge profile" }, { id: "roundknob", name: "Round knob", one: true },
      { id: "squareknob", name: "Square knob", one: true }, { id: "tee", name: "T knob", one: true }, { id: "lever", name: "Door lever on plate", one: true }, { id: "recess", name: "Sliding door pull", one: true } ] },
  { id: "fancy", name: "Fancy handles", unit: "pieces", start: "Brass", text: "Decorative handles for main doors, wardrobes and kitchens.", finish: METAL_FINISHES, size: inches([4, 6, 8, 10, 12]),
    items: [
      { id: "rope", name: "Twisted rope" }, { id: "leaf", name: "Leaf" }, { id: "crystalbar", name: "Crystal bar" }, { id: "twotone", name: "Two-tone bar" },
      { id: "ring", name: "Antique ring", one: true }, { id: "carved", name: "Carved bar" }, { id: "wave", name: "Wave" }, { id: "long", name: "Long main door pull", one: true },
      { id: "moon", name: "Half moon pair", one: true }, { id: "flower", name: "Flower knob", one: true }, { id: "crystalknob", name: "Crystal knob", one: true }, { id: "knurled", name: "Diamond grip bar" } ] },
  { id: "bolts", name: "Tower bolts (kundi)", unit: "pieces", start: "Steel", text: "Slide bolts that lock doors and windows from inside.", finish: METAL_FINISHES, size: inches([4, 6, 8, 10, 12]),
    items: [
      { id: "round", name: "Round tower bolt" }, { id: "flat", name: "Square tower bolt" }, { id: "heavy", name: "Heavy tower bolt" },
      { id: "open", name: "Open tower bolt" }, { id: "fancy", name: "Fancy tower bolt" }, { id: "flush", name: "Flush bolt" } ] },
  { id: "aldrops", name: "Aldrops (kunda)", unit: "pieces", start: "Steel", text: "Strong door bolts that also take a padlock.", finish: METAL_FINISHES, size: inches([6, 8, 10, 12]),
    items: [
      { id: "round", name: "Round aldrop" }, { id: "square", name: "Square aldrop" }, { id: "heavy", name: "Heavy main door aldrop" }, { id: "light", name: "Light cupboard aldrop" }, { id: "fancy", name: "Fancy aldrop" } ] },
  { id: "hinges", name: "Hinges (kabza)", unit: "pieces", start: "Brass", text: "Hinges for doors, windows and cupboard shutters.", finish: METAL_FINISHES, size: inches([3, 4, 5, 6]),
    items: [
      { id: "butt", name: "Butt hinge" }, { id: "soft", name: "Cupboard hinge", one: true }, { id: "tee", name: "T hinge" }, { id: "parliament", name: "Parliament hinge" }, { id: "piano", name: "Piano hinge", one: true } ] },
  { id: "brackets", name: "Brackets", unit: "pieces", start: "Black", text: "Supports for wooden and glass shelves.", finish: METAL_FINISHES, size: inches([6, 8, 10, 12]),
    items: [
      { id: "ell", name: "Plain L bracket" }, { id: "rib", name: "Heavy L bracket" }, { id: "scroll", name: "Scroll bracket" }, { id: "decor", name: "Carved bracket" },
      { id: "fold", name: "Folding bracket" }, { id: "clamp", name: "Glass shelf bracket", one: true }, { id: "hidden", name: "Hidden shelf bracket", one: true } ] },
  { id: "pipes", name: "Curtain pipes", unit: "pieces", start: "Brass", text: "Curtain rods with rings, in plain and fancy patterns.", finish: METAL_FINISHES, sizeName: "Length", size: feet([3, 4, 5, 6, 8, 10, 12]),
    items: [
      { id: "plain", name: "Plain pipe" }, { id: "fluted", name: "Fluted pipe" }, { id: "twisted", name: "Twisted pipe" }, { id: "beaded", name: "Beaded pipe" },
      { id: "square", name: "Square pipe" }, { id: "wood", name: "Wooden pipe" }, { id: "double", name: "Double pipe" } ] },
  { id: "holders", name: "Curtain holders", unit: "pieces", start: "Antique brass", text: "Brackets that hold the curtain pipe on the wall or ceiling.", finish: METAL_FINISHES,
    items: [
      { id: "single", name: "Single holder" }, { id: "double", name: "Double holder" }, { id: "ceiling", name: "Ceiling holder" }, { id: "socket", name: "Side wall socket" }, { id: "adjust", name: "Adjustable holder" }, { id: "tie", name: "Curtain tie hook" } ] },
  { id: "ends", name: "End knobs", unit: "pieces", start: "Brass", text: "Decorative ends that finish a curtain pipe.", finish: METAL_FINISHES,
    items: [
      { id: "ball", name: "Ball" }, { id: "crystal", name: "Crystal ball" }, { id: "bud", name: "Lotus bud" }, { id: "ribbed", name: "Ribbed ball" }, { id: "spear", name: "Spear" },
      { id: "trumpet", name: "Trumpet" }, { id: "cube", name: "Cube" }, { id: "ring", name: "Ring" }, { id: "leaf", name: "Three leaf" }, { id: "cap", name: "Flat cap" } ] },
  { id: "ply", name: "Plywood", unit: "sheets", text: "Three quality grades and special boards, in every common thickness.", sizeName: "Sheet size", size: ["8 × 4 ft", "7 × 4 ft", "6 × 4 ft", "7 × 3 ft", "6 × 3 ft"], thick: mm([4, 6, 9, 12, 18, 25]), startThick: "18 mm",
    notes: { "4 mm": "For backs and panelling.", "6 mm": "For cupboard backs and drawer bottoms.", "9 mm": "For panelling and light partitions.", "12 mm": "For shutters and shelves.", "18 mm": "For cabinets, wardrobes and beds.", "25 mm": "For heavy tops and shelves." },
    items: [
      { id: "best", name: "Waterproof plywood (BWP)", badge: "Best quality", note: "Resists water the most. Choose it for kitchens, sink units and bathrooms. Look for the IS 710 mark." },
      { id: "medium", name: "Water resistant plywood (BWR)", badge: "Medium quality", note: "Handles damp air and small spills. Good for general furniture and dry kitchen parts." },
      { id: "basic", name: "Moisture resistant plywood (MR)", badge: "Budget quality", note: "For dry rooms only, such as bedroom wardrobes and shelves. Look for the IS 303 mark." },
      { id: "teak", name: "Teak-faced plywood", badge: "Best looks", note: "A thin layer of real teak on top, ready to polish." },
      { id: "block", name: "Block board", badge: "For long shelves", note: "Solid wood strips inside, so long shutters and shelves stay straight.", thick: mm([18, 25]) } ] },
  { id: "glass", name: "Glass", unit: "pieces", text: "Clear, coloured and patterned glass for windows, doors, shelves and mirrors.", thick: mm([3.5, 4, 5, 6, 8, 10, 12]), startThick: "5 mm", extra: ["Type", ["Plain", "Toughened"]],
    notes: { "3.5 mm": "For photo frames and small panes.", "4 mm": "For small windows and cupboard shutters.", "5 mm": "For most house windows.", "6 mm": "For larger windows and shelves.", "8 mm": "For partitions and table tops.", "10 mm": "For large table tops and shower screens.", "12 mm": "For frameless glass doors. Use toughened glass." },
    items: [
      { id: "blue", name: "Blue", group: "Coloured glass" }, { id: "black", name: "Black" }, { id: "golden", name: "Golden" }, { id: "brown", name: "Brown" }, { id: "navy", name: "Dark blue" }, { id: "sky", name: "Light blue" }, { id: "green", name: "Green" }, { id: "forest", name: "Dark green" }, { id: "sea", name: "Sea green" }, { id: "bronze", name: "Bronze" }, { id: "grey", name: "Grey" }, { id: "amber", name: "Amber" }, { id: "yellow", name: "Yellow" }, { id: "orange", name: "Orange" }, { id: "red", name: "Red" }, { id: "rose", name: "Rose pink" }, { id: "purple", name: "Purple" },
      { id: "mirror", name: "Plain mirror", group: "Coloured mirrors" }, { id: "goldmirror", name: "Golden mirror" }, { id: "bronzemirror", name: "Bronze mirror" }, { id: "blackmirror", name: "Black mirror" }, { id: "bluemirror", name: "Blue mirror" },
      { id: "clear", name: "Clear", group: "Clear and patterned glass" }, { id: "extra", name: "Extra clear" }, { id: "milky", name: "Milky white" }, { id: "frosted", name: "Frosted" }, { id: "reeded", name: "Reeded" }, { id: "etched", name: "Flower etched" } ] },
  { id: "sunmica", name: "Sunmica", unit: "sheets", text: "Laminate sheets in plain colours, wood, stone, fabric and metal looks.", sheen: ["Matt", "Glossy"], sizeName: "Sheet size", size: ["8 × 4 ft"], thick: mm([0.8, 1]), startThick: "1 mm",
    items: [
      ["Ivory", "plain", "#efe6d2"], ["Snow white", "plain", "#f4f4f1"], ["Bottle green", "plain", "#114a3c"], ["Navy", "plain", "#1d2f4f"], ["Maroon", "plain", "#7d1f1a"], ["Mustard", "plain", "#d59a2b"], ["Dusty rose", "plain", "#c98b8b"], ["Sage", "plain", "#93a68c"], ["Charcoal", "plain", "#34373a"], ["Sky blue", "plain", "#8fb6cc"],
      ["Golden teak", "wood", "teak"], ["Dark walnut", "wood", "walnut"], ["Sheesham wood", "wood", "sheesham"], ["Natural pine", "wood", "pine"], ["Red mahogany", "wood", "sal", "#d98a78"], ["Ash grey wood", "wood", "ash"],
      ["White marble", "marble", "#f1efec", "#8d9296"], ["Black marble", "marble", "#1b1b1d", "#cfc3a6"], ["Green marble", "marble", "#1f4a3d", "#a9cbb9"], ["Grey concrete", "stone", "#9b9a96"],
      ["Linen beige", "linen", "#cdbb9f"], ["Denim blue", "linen", "#4e6a86"], ["Brushed gold", "metal", "#c79a4e"], ["Brushed copper", "metal", "#b9714e"]
    ].map(([name, ...shade]) => ({ id: name, name, shade, group: { "Ivory": "Plain colours", "Golden teak": "Wood look", "White marble": "Stone look", "Linen beige": "Fabric and metal look" }[name] })) }
];

// One-tap kits: [item, quantity, unit]. "model" picks which 3D picture is shown.
const KITS = [
  { name: "A new door", model: "door", items: [["Flush doors", 1, "pieces"], ["Teak (sagwan)", 3, "pieces"], ["Hinges (kabza)", 3, "pieces"], ["Tower bolts (kundi)", 1, "pieces"], ["Fancy handles", 1, "pieces"]] },
  { name: "A new window", model: "window", items: [["Teak (sagwan)", 4, "pieces"], ["Window glass", 2, "pieces"], ["Mesh (jali)", 1, "pieces"], ["Hinges (kabza)", 4, "pieces"], ["Tower bolts (kundi)", 2, "pieces"]] },
  { name: "A kitchen", model: "kitchen", items: [["Plywood", 8, "sheets"], ["Sunmica (laminate)", 8, "sheets"], ["Kitchen baskets", 4, "pieces"], ["Hinges (kabza)", 16, "pieces"], ["Fancy handles", 14, "pieces"]] }
];

// Timber quality guide. "grade" is the natural durability class of the heartwood in IS 401:2001
// (Class I = average life of 120 months or more in open ground tests, Class III = under 60 months).
// Edit the notes here and remove any wood the shop does not sell.
const TIMBERS = [
  { id: "teak", name: "Teak (sagwan)", grade: "Class I", years: "10 years or more", bar: 100, weight: "Medium to heavy", use: "Main doors, windows, good furniture", note: "Natural oils help it resist water and termites, and it stays in shape through the seasons." },
  { id: "sal", name: "Sal", grade: "Class I", years: "10 years or more", bar: 100, weight: "Very heavy", use: "Door frames (chaukhat), beams, rafters", note: "Very hard and strong. It must be well dried first, or it can crack and twist." },
  { id: "deodar", name: "Deodar", grade: "Class I", years: "10 years or more", bar: 100, weight: "Light to medium", use: "Windows, doors, wall panels", note: "Straight, easy to work and naturally scented. Its oil can show through some polishes." },
  { id: "sheesham", name: "Sheesham", grade: "Class I", years: "10 years or more", bar: 100, weight: "Heavy", use: "Beds, tables, carved work", note: "Dark, rich grain and good strength. Choose boards with little pale sapwood." },
  { id: "pine", name: "Pine (chir)", grade: "Class III", years: "Under 5 years, untreated", bar: 45, weight: "Light to medium", use: "Indoor panels, shelves, light frames", note: "Easy on the budget. Keep it indoors, or use it only after preservative treatment." }
];

// Common questions, shown near the end of the page. Change or add lines as you like: [question, answer].
const QUESTIONS = [
  ["What should I send to get a price?", "Send the item, size, thickness, finish and quantity. Your list on this page puts it all in one WhatsApp message."],
  ["Which plywood is right for a kitchen?", "Use waterproof (BWP) plywood near the sink and for lower cabinets. Water resistant (BWR) is fine for the dry upper cabinets."],
  ["Which glass thickness do I need for a window?", "5 mm suits most house windows and 6 mm suits larger ones. Tell the shop the window size and they will confirm."],
  ["What is toughened glass?", "It is heated to make it stronger, and it breaks into small blunt pieces. It cannot be cut later, so the size must be exact."],
  ["What is the difference between a flush door and a panel door?", "A flush door is flat on both sides. A panel door has a solid frame with raised or sunk panels inside it."],
  ["How many hinges does a door need?", "Three hinges are usual for a normal door. A heavy main door often needs four."],
  ["Which wood lasts longest outside?", "Teak, sal, deodar and sheesham heartwood last well. Pine needs preservative treatment before outdoor use."],
  ["Are these photos of real stock?", "They are computer-made pictures that show each design. Please see the real piece and colour at the shop before you buy."]
];
