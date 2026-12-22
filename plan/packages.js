// The Transformation plan: how each phase is built, split into projects that a group can take on. plan.js draws it; tools/plan/check.mjs tests it.
// Dates are Harry's (22 Dec 2026): prepare January to March 2027, run the Pop-up on four April weekends, build with the community over the
// summer, launch the first proper parts (Growth) in October 2027, then two to three years to the Vision.
//
// Costs are NOT here. A job with an `item` takes its cost from the row with that key in finance/items.js, and drops out when that item is
// switched off in the Features list. Every item in a phase needs exactly one job in that step: the check says which is missing.
// Hours are volunteer hours, all people added together, and are estimates. `h` counts what is left to do when the thing is already there from
// the phase before; `full` is the hours if it isn't. One work day is DAY useful hours a person, so 5 h x 10 people is a 50-hour day.
export const DAY = 5;

export const WHO = {young: 'Scouts and schools', all: 'Community volunteers', skilled: 'Skilled volunteers', trade: 'Paid trades', team: 'Organisers'};

// Months count from January 2027 (0). `days` is how many Saturdays there are for work days.
export const STEPS = {
  phase1: {name: 'Pop-up', from: 0, to: 4, days: 12, when: 'January to March 2027', title: 'From today’s site to the Pop-up',
    text: 'Three months to get ready, then four weekends open: 3, 10, 17 and 24 April. Everything stands on the ground, so nothing is dug and it can all be taken away.',
    marks: [[3.07], [3.3], [3.53], [3.77]], pace: 'one work day each weekend'},
  growth: {name: 'Growth', from: 3, to: 10, days: 22, when: 'May to September 2027', title: 'From the Pop-up to Growth',
    text: 'The community builds over the summer, using what has been given, borrowed or bought second hand. Everything stands on the ground and can be moved. It opens in October 2027 with one sauna of its own, and horse box saunas visiting at weekends.',
    marks: [[9]], pace: 'one work day each weekend'},
  phase2: {name: 'Vision', from: 10, to: 34, days: 50, when: 'November 2027 to autumn 2029', title: 'From Growth to the Vision',
    text: 'Two to three years, one part at a time, as money and permissions arrive. Most of it needs planning permission and an ecologist’s agreement first.',
    marks: [[33]], pace: 'one work day every other weekend'}
};

const job = (item, h, name, need = '', full) => ({item, h, name, need, full: full ?? h});
const task = (h, name, need = '') => ({h, name, need, full: h});

// `see` is a kind of object to look at, or a spot in site metres and where to look from.
// id, step, name, bar [start, end] in months, who, crew (people at once), what it achieves, jobs, first (what has to come before), care, see (what to look at on the map)
export const PROJECTS = [
  // ---------- Step 1: to the Pop-up ----------
  {id: 'p-permission', step: 'phase1', name: 'Permission, safety and money', bar: [0, 2.8], who: ['team'], desk: true, crew: '2 or 3', goal: 'Everyone who has to say yes has said yes, and the first grant is asked for.', jobs: [
    task(12, 'Agree dates, areas and limits with Avon Wildlife Trust', 'A short written agreement and a marked-up site plan. Ask it to check that its own lease allows a sauna, and whether its insurance could cover this'),
    task(4, 'Get free planning advice', 'Email Planning Aid England with the site plan and the dates'),
    job('permission', 14, 'Ask the council about planning, and apply if it says so', 'Ask in the first week of January. If permission is needed, apply by 22 January for one temporary permission that covers the Pop-up and Growth. Decisions usually take about 8 weeks. The fee is £732, and goes up 3.5% on 1 April. If none is needed, switch off “Council fees” in Features'),
    task(6, 'Walk the site with an ecologist, free', 'Ask the Trust for one of its own. Agree the paths, the lights and what must not be moved, and get a short note of it in writing for the council'),
    task(6, 'Test the water, power, toilet and kitchen in the shed', 'Someone qualified for the electrics'),
    task(20, 'Apply for a small grant and ask for donations', 'Ask for the free and second-hand things first. Quartet’s Express grant is up to £5,000 and takes 8 to 12 weeks. It can pay for insurance and training, but not for anything bought before the answer'),
    task(14, 'Write the risk assessment, the fire risk assessment and the sauna rules', 'Free to do ourselves. Cover burns, heat, cold water, stoves, slips, the steps, first aid and who is in charge. The insurer will ask for them'),
    job('training', 14, 'Train the person in charge', 'A one-day first aid course and an online fire marshal course'),
    job('insurance', 6, 'Get employers’ and public liability cover', 'Employers’ liability of at least £5 million is the law once anyone is paid. Quotes that name saunas, open fire and volunteers. Ask the hire company for its certificate'),
    job('firstaid', 4, 'Buy the first aid and fire kit', 'First aid kit, carbon monoxide alarms, fire blankets, extinguishers, sand bucket'),
    task(8, 'Book the saunas and the person who runs them', 'Written quotes, and a delivery plan for the field route'),
    job('contingency', 0, 'Keep a tenth back for surprises')],
    care: 'If the grant comes late, open with fewer extras. The switches in Features show what that saves.'},
  {id: 'p-tidy', step: 'phase1', name: 'Clear and clean the yard and shed', bar: [.3, 1.9], who: ['young', 'all'], crew: '8 to 15', goal: 'A safe, swept yard and an empty, dry shed.', see: ['changing_canvas'], jobs: [
    task(20, 'Pick litter and glass from the yard, path and car park', 'Gloves, litter pickers, sacks. Borrow from the Trust or the council'),
    task(8, 'Scrub and check the green steps from the car park', 'Stiff brooms, non-slip strips. Test every tread and both handrails'),
    task(24, 'Empty, sweep and wash the shed and veranda', 'Brooms, buckets, dust masks'),
    task(16, 'Trim growth that hangs over the paths', 'Loppers and hand saws. Finish by the end of February, before birds nest')],
    first: 'The walk with the ecologist', care: 'Leave log piles, rubble and leaf heaps where they are. Newts and slow worms shelter in them all winter. No bramble or scrub is cleared.'},
  {id: 'p-woodchip', step: 'phase1', name: 'Woodchip paths', bar: [2, 2.8], who: ['young', 'all'], crew: '10 to 15', goal: 'Dry, soft ground from the gate to the saunas.', see: ['firepit'], jobs: [
    job('woodchip', 40, 'Barrow and rake 17 m³ of woodchip', 'Six loads from tree surgeons, about 245 barrow loads. Six barrows, shovels and rakes'),
    job('mats', 6, 'Lay the ground mats for the trailers', 'Hired or borrowed track mats, laid the day before delivery')],
    first: 'Clearing the yard', care: 'Tip the loads on the hard yard. Keep chip 1 m from tree trunks.'},
  {id: 'p-change', step: 'phase1', name: 'Changing areas and bucket shower', bar: [1.3, 2.6], who: ['skilled', 'all'], crew: '3 to 5', goal: 'Somewhere private to change and somewhere cold to rinse.', see: ['bucket_shower', 'shower'], jobs: [
    job('changing', 24, 'Make two canvas changing areas', 'Four canvas sheets, 38 × 63 mm battens, hooks, two plank benches, flame-retardant spray'),
    job('showers', 10, 'Make the bucket shower', 'Two posts and a rail, wooden bucket, steel bar, rope, hose and float valve, a pallet, four paving blocks'),
    job('shower2', 8, 'Make a second bucket shower', 'The same again')],
    care: 'Have a second person check that the bucket frame can’t tip or drop before anyone stands under it.'},
  {id: 'p-fire', step: 'phase1', name: 'Fire circle and seats', bar: [2, 2.9], who: ['young', 'all'], crew: '4 to 8', goal: 'The place where people sit, warm up and talk.', see: ['firepit'], jobs: [
    job('logs', 10, 'Collect five log seats and name them', 'One large log from each of five reserves, a van for a day, a hot poker or paint'),
    job('fire', 4, 'Set out the fire bowl and stack the logs', 'Second-hand fire bowl, two poles, tarpaulin'),
    job('benches', 10, 'Make two benches', 'Scaffold boards or scrap timber, screws, sandpaper'),
    job('lowtable', 3, 'Make a low table', 'Offcuts from the benches'), job('chairs', 1, 'Find two garden chairs', 'Free or second hand'), job('tea', 2, 'Set up the tea table', 'Urn, mugs, jugs and a borrowed table')],
    care: 'Adults lift the logs with straps and light the fire. No old treated timber near it.'},
  {id: 'p-welcome', step: 'phase1', name: 'Signs, map and bikes', bar: [1.5, 2.8], who: ['young', 'all'], crew: '4 to 10', goal: 'People find their way in, and find out about the reserve.', see: ['reserve_board'], jobs: [
    job('map', 14, 'Paint the reserve map and sightings board', 'Reclaimed boards, two posts on weighted feet, outdoor paint, blackboard paint'),
    job('signs', 5, 'Paint the welcome sign', 'One board, two posts, outdoor paint'), job('signpost', 5, 'Paint a second sign for the tubs', 'One board and a post'),
    job('bikes', 6, 'Make a bike rack for six', 'Three pallets, screws'), job('desk', 6, 'Make a check-in desk', 'Scrap timber'),
    job('woven', 30, 'Weave the arch, screen and peg rail', 'Coppiced hazel or willow, cut by the end of February')],
    first: 'The Trust agreeing the map and wording'},
  {id: 'p-wild', step: 'phase1', name: 'Bug hotel', bar: [1.6, 2.7], who: ['young'], crew: 'One class or troop', goal: 'A first wildlife project that a class can finish in a morning.', see: ['bug_hotel'], jobs: [
    job('bughotel', 14, 'Build and fill the bug hotel', 'Pallets or boards, bamboo, straw, bricks, eight tiles painted at school'),
    job('wildlife', 14, 'Make dead hedges, a hedgehog home and a bird box', 'Cut branches, untreated boards')],
    care: 'Bring materials in. Don’t gather logs or leaves from the reserve.'},
  {id: 'p-canvas', step: 'phase1', name: 'Canvas over the graffiti', bar: [1.2, 2.3], who: ['young', 'all'], crew: '4 to 8', goal: 'A calm, clean back wall for the Pop-up, with no cleaning chemicals and nothing fixed to the shed.', see: {at: [1, -4.7], from: [-1.5, -15]}, jobs: [
    {...job('canvas', 14, 'Make and hang four canvas sheets', 'Four 3.7 × 2.7 m cotton sheets, eyelets, cord, eight long battens, two stepladders'), parts: ['Fold and stitch the hems, 5 h', 'Fit the eyelets, 2 h', 'Cut the battens and tie them on, 3 h', 'Hang the sheets, 4 h']}],
    first: 'A look behind the boards and gutter for bats and early nests', care: 'Leave gaps at the top and ends so bats and birds can get out. Check the ties after strong wind. Adults on the ladders.'},
  {id: 'p-lights', step: 'phase1', name: 'String lights', bar: [2.2, 2.8], who: ['all'], crew: '2 or 3', goal: 'A warm glow under the veranda that doesn’t light up the trees.', see: ['festoon_post'], jobs: [
    job('festoon', 6, 'Wind the string lights round the posts and rail', 'One 50 m low-voltage string, 2700 K or warmer, soft ties, a timer, an outdoor socket. No nails'),
    task(1, 'Put torches by the door', 'Four, for clearing up and for the steps and paths, which have no lights')],
    first: 'Checking the shed has a safe socket', care: 'Adults on the steps. Lights off when the last guest leaves. Bats use the dark edges, so nothing goes on the trees, bird box or bug hotel.'},
  {id: 'p-open', step: 'phase1', name: 'Open for four weekends', bar: [2.6, 3.9], who: ['team', 'all'], crew: '4 to 6', goal: 'A tested, tidy site for each April weekend. A paid person runs every session.', see: ['sauna_blue'], jobs: [
    job('posters', 10, 'Put up posters and invite the neighbours', 'Printed posters and flyers'),
    task(16, 'Guide the saunas in and out', 'Three people to walk each trailer along the field route'),
    task(20, 'Hold a practice evening before opening'),
    task(24, 'Tidy, rake and restack between weekends'),
    task(10, 'Ask guests what they would like to build next', 'A board and sticky notes. The answers shape the summer')],
    first: 'Insurance, fire plan and all the building work'},

  // ---------- Step 2: to Growth, the October launch ----------
  {id: 'g-permission', step: 'growth', name: 'Surveys, permission and money', bar: [3, 8.5], who: ['team', 'trade'], desk: true, crew: '2 or 3, with an ecologist', goal: 'The answers that decide what can be built this summer and what has to wait.', jobs: [
    job('advice', 6, 'Get the newt DNA test done', 'Between mid-April and the end of June, by a licensed surveyor. Ask the Trust first, because it may have one. The Vision’s application needs the result, and a missed spring means waiting a year'),
    task(16, 'Check the permission covers Growth', 'The sauna that stays needs permission even on wheels. If the Pop-up’s permission doesn’t cover it, apply by July'),
    task(10, 'Agree a licence or short lease with the Trust', 'Five years or more, because grants for building work ask for it'),
    task(16, 'Write the building safety plan and work-day risk assessments', 'Name who runs the work. Under 18s, tools, lifting, ladders, toilets and first aid'),
    job('training', 14, 'Train two volunteer leaders in first aid', 'A one-day course each'),
    job('firstaid', 4, 'Add safety kit for our own sauna', 'Extinguishers, a carbon monoxide alarm, a bigger first aid kit'),
    task(4, 'Ask the council which sauna stoves are allowed', 'Before buying. All of Bristol is a smoke control area'),
    task(24, 'Apply for the summer’s money', 'Awards for All is £300 to £20,000 and takes up to 16 weeks, so apply in January for May. Nothing can be bought before it decides'),
    task(10, 'Send the council’s local fund its forms', 'First form by 8 March 2027, full proposal by 6 September. It pays from the winter, so it is for the Vision'),
    task(16, 'Hold two design days with neighbours, Scouts and schools', 'In May, using this model'),
    job('contingency', 0, 'Keep a tenth back for surprises')],
    care: 'Only build things that stand on the ground, and clear no scrub. That is what keeps the paid surveys and the newt licence out of Growth.'},
  {id: 'g-tools', step: 'growth', name: 'Volunteers’ tool store', bar: [4, 5], who: ['skilled', 'all'], crew: '4 to 6', goal: 'Built first, so every other group has tools, a workbench and somewhere dry.', see: ['volunteer_base'], jobs: [
    job('toolstore', 60, 'Build the tool store and workbench', 'Pallets, posts, second-hand roof sheets, lock, donated hand tools')]},
  {id: 'g-trail', step: 'growth', name: 'Nature trail and viewing screen', bar: [4.5, 6.5], who: ['young', 'all'], crew: '6 to 12', goal: 'Things to find and watch on every visit, sauna or not.', see: ['viewing_screen', 'trail_post'], jobs: [
    job('viewing', 40, 'Make the viewing screen and trail posts', 'Old boards, five posts, paint, weighted feet', 40),
    job('map', 4, 'Refresh the map and sightings board', 'Paint', 14), job('bughotel', 4, 'Refill the bug hotel', 'Bamboo, straw, cones', 14),
    job('wildlife', 20, 'Build two dead hedges, a hedgehog home and a bird box', 'Cut branches, stakes, untreated boards')],
    first: 'The ecologist choosing the spots', care: 'Quiet work until nesting ends in August. Use branches that are already cut.'},
  {id: 'g-mural', step: 'growth', name: 'Wildlife mural', bar: [5, 7], who: ['young', 'all'], crew: '6 to 10', goal: 'The graffiti wall becomes the front page of the reserve.', see: {at: [1, -4.7], from: [-1.5, -15]}, jobs: [
    {...job('mural', 90, 'Paint the 39 m² wall', 'Primer, donated and leftover outdoor paint, sealer, brushes, a borrowed scaffold tower'),
      parts: ['Draw the design with schools, 16 h', 'Wash, scrape and prime, 16 h', 'Mark the outlines, 12 h', 'Paint, 40 h', 'Seal, 6 h']}],
    first: 'The Trust agreeing the design, and a check that no bats use the wall', care: 'Under 18s paint from the ground. Trained adults use the tower.'},
  {id: 'g-discover', step: 'growth', name: 'Discovery wall', bar: [6, 7.5], who: ['young', 'skilled'], crew: '4 to 8', goal: 'The Trust’s other reserves, the seasons and how to join in, all under the veranda.', see: ['discovery_wall'], jobs: [
    job('discovery', 40, 'Make the discovery wall', 'Old boards, printed panels, touch boxes')],
    first: 'Words and pictures from the Trust'},
  {id: 'g-willow', step: 'growth', name: 'Woven willow screens', bar: [6.5, 8.3], who: ['young', 'all'], crew: '6 to 10', goal: 'A first stretch of woven screen for shelter, on weighted feet and with no soil yet.', see: ['hurdle'], jobs: [
    job('willow', 60, 'Weave and stand 12.6 m of screens', 'Willow and hazel rods cut on the reserves by the end of February, stakes, timber feet, stones. A weaver to teach the first day')],
    care: 'This gives shelter and privacy. It does very little for road noise until soil is packed in for the Vision.'},
  {id: 'g-plants', step: 'growth', name: 'Wildflowers and plant stall', bar: [7.5, 9.2], who: ['young', 'all'], crew: '6 to 15', goal: 'Colour by the launch, and seed in the ground for spring.', see: ['plant_stall'], jobs: [
    job('planting', 24, 'Pot up wildflowers and sow meadow seed', 'Local seed, peat-free compost, reused pots. Sow in September'),
    job('plantstall', 16, 'Build the wildflower stall', 'Pallets')],
    care: 'Seed goes on ground that is already bare. The hedge waits for November, when bare-root plants can go in.'},
  {id: 'g-shed', step: 'growth', name: 'A warmer shed', bar: [6, 8.5], who: ['skilled', 'all'], crew: '4 to 6', goal: 'The Pop-up’s bare room becomes somewhere people want to stay.', see: ['armchair', 'changing_canvas'], jobs: [
    job('lockers', 10, 'Make shelves for books and games', 'Old crates, screws'), job('welcome', 12, 'Make the boot bench and welcome board', 'Scrap timber, paint'),
    job('softs', 14, 'Build a pallet sofa and collect second-hand chairs', 'Pallets, cushions, a van for a day. Check for fire labels'), job('benches', 4, 'Sand and oil the benches', 'Sandpaper, oil', 10),
    job('changing', 8, 'Wash and strengthen the changing areas', 'New canvas where it is worn', 24), job('desk', 6, 'Make a check-in desk', 'Scrap timber'), job('festoon', 3, 'Rehang the string lights on the veranda', '', 5), job('lamps', 9, 'Set up seven hooded lamps on the paths', 'Rechargeable motion lamps, 2700 K or warmer, posts on weighted feet')]},
  {id: 'g-yard', step: 'growth', name: 'Tea table and picnic tables', bar: [6, 8.7], who: ['skilled', 'all'], crew: '4 to 8', goal: 'A reason to stop for people who haven’t booked a sauna.', see: ['tea_table'], jobs: [
    job('stalls', 10, 'Set up the tea table', 'Trestle table, urn, mugs, second-hand parasol. Register for food hygiene, or ask a local trader who already is'),
    job('picnic', 16, 'Make two picnic tables', 'Scaffold boards, bolts'), job('signs', 10, 'Paint the sign and menu, and make a bin', 'Boards, paint'), job('bikes', 2, 'Mend the bike rack', '', 6)],
    care: 'Adults use the power tools. Under 18s sand, oil and paint.'},
  {id: 'g-sauna', step: 'growth', name: 'One sauna of its own, and visitors', bar: [7, 9], who: ['skilled', 'trade'], crew: '4 to 6', goal: 'One second-hand ten-seat barrel for every open day, and room for two horse box saunas to visit at weekends.', see: ['barrel_sauna'], jobs: [
    {...job('saunas', 48, 'Place and test the barrel sauna', 'Second-hand barrel, new stove and flue, paving pads, wood oil'), parts: ['Level the pads, 16 h', 'Help with delivery, 12 h', 'Clean and oil the wood, 12 h', 'Test firings, 8 h', 'A qualified stove fitter fits the stove and flue']},
    task(10, 'Find horse box sauna owners and agree terms', 'Dates, a share of tickets, their insurance and stove certificates. A trial weekend first'),
    job('visitors', 8, 'Make standing for two visiting horse boxes', 'Wheel boards, chocks, signs, lent ground mats. They come up the paved path from the field'),
    job('plunge', 8, 'Set up the plunge tubs', 'Metal tubs, steps, hoses'), job('showers', 10, 'Improve the showers', 'New rope, buckets and splash boards', 20),
    job('fire', 4, 'Repair the fire circle', '', 8), job('logs', 2, 'Turn and treat the log seats', '', 10)],
    first: 'The council and insurer agreeing to a sauna that stays'},
  {id: 'g-paths', step: 'growth', name: 'Paths after the Pop-up', bar: [8, 9], who: ['young', 'all'], crew: '8 to 12', goal: 'Safe, dry paths before the wet months.', see: ['firepit'], jobs: [
    job('woodchip', 24, 'Top up the woodchip', 'About five free loads for the whole area', 40),
    task(6, 'Scrub and check the green steps', 'Stiff brooms, non-slip strips')]},
  {id: 'g-launch', step: 'growth', name: 'October launch', bar: [8.6, 9.5], who: ['team', 'all'], crew: '10 to 20', goal: 'A free open day where the people who built it show it off.', see: ['firepit'], jobs: [
    task(30, 'Train the volunteers who look after the site'), task(24, 'Hold a practice day'), task(40, 'Run the open day', 'Guided walks, tea, taster sessions'), task(8, 'Invite neighbours, funders and the press')]},

  // ---------- Step 3: to the Vision ----------
  {id: 'v-permission', step: 'phase2', name: 'Planning, design and funding', bar: [10, 18], who: ['team', 'trade'], desk: true, crew: '2 or 3, with advisers', goal: 'Permission for the lasting parts, and the larger grants to pay for them.', jobs: [
    job('advice', 60, 'Work with the ecologist and designer', 'A survey and report by a qualified ecologist, a newt licence if one is needed, and drawings. Ask architects, engineers and planners to give their time'),
    job('permission', 24, 'Apply for planning permission and building control', 'The council’s fees can’t be donated, but a grant can pay them'),
    task(20, 'Set up the not-for-profit that will run it, with a longer lease', 'Ten years or more for the larger grants'),
    job('training', 48, 'Train the team', 'First aid, fire and site safety for six people'),
    job('firstaid', 10, 'Fit alarms, extinguishers, emergency lights and a defibrillator', 'Ask for a grant for the defibrillator'),
    task(60, 'Apply for the larger grants', 'Each fund wants the permission, the costs and proof that people use the site'),
    job('contingency', 0, 'Keep a tenth back for surprises')],
    care: 'Building work of this size falls under the CDM safety rules, so a principal designer and a principal contractor have to be named. Over 500 person-days, HSE has to be told.'},
  {id: 'v-hedge', step: 'phase2', name: 'Hedge, shrubs and meadow', bar: [10, 14], who: ['young', 'all'], crew: '10 to 20', goal: 'The wild edges start growing first, because they take longest.', see: ['wild_hazel'], jobs: [
    job('planting', 60, 'Plant native shrubs and sedges', 'Bare-root plants, November to March. Spades, guards, mulch'), job('woodchip', 20, 'Relay the woodchip, and edge the entrance path with logs', 'About three free loads, and 20 m of fallen trunks'),
    job('wildlife', 14, 'Add and mend the wildlife homes, and refill the bug hotel', 'Untreated boards, logs, bamboo, straw', 50)],
    first: 'The ecologist agreeing where holes can be dug', care: 'Come back in dry spells in the first two summers to water.'},
  {id: 'v-shed', step: 'phase2', name: 'Inside the shed', bar: [11, 16], who: ['skilled', 'all'], crew: '4 to 8', goal: 'Winter work under a roof: a warm floor, a long table and a tea bar.', see: ['long_table'], jobs: [
    job('floor', 90, 'Lay the boarded floor', '66 m² of boards, battens, damp membrane'), job('benches', 80, 'Build the bench seat, long table and tea bar', 'Reclaimed oak or larch, worktop, urn'),
    job('changing', 40, 'Build the curtained areas and three booths', 'Boards, rails, curtains'), job('lockers', 12, 'Finish the lockers and bookcase', 'Doors, locks', 42), job('desk', 10, 'Build the check-in desk', 'Boards'),
    job('welcome', 4, 'Finish the entrance', 'Welcome board', 12), job('decor', 16, 'Hang the shades, plants and prints', 'Shades, hooks, frames'), job('blinds', 8, 'Fit the roof window blinds', 'Blackout blinds'),
    job('softs', 4, 'Replace the worn chairs and rugs', '', 6), job('robes', 3, 'Set up the robes and towels', 'Robes, towels, rail')],
    first: 'Checking the shed’s structure and who owns repairs'},
  {id: 'v-services', step: 'phase2', name: 'Water, power and toilets', bar: [16, 20], who: ['trade', 'all'], crew: '2 to 4 volunteers with the trades', goal: 'Proper supplies, so the site can open all year.', see: ['compost_loo'], jobs: [
    job('water', 20, 'Put in water, power and drainage', 'A plumber and an electrician, about 4 weeks. Volunteers put the ground back'),
    job('toilets', 40, 'Build the composting toilets', 'A kit, delivered to the car park'), job('lamps', 12, 'Help wire in the lamps', 'An electrician makes the connections', 20)],
    first: 'Planning permission and the ecologist on site for any trench', care: 'Trenches only when the ecologist says so. Cover or ramp them every night so animals can get out.'},
  {id: 'v-path', step: 'phase2', name: 'Step-free path from the gate', bar: [18, 20], who: ['trade', 'all'], crew: '4 to 6', goal: 'Wheelchairs and pushchairs can reach the shed.', see: {at: [-34, 9]}, jobs: [
    job('gatepath', 16, 'Regrade and surface the path', 'A contractor with a small digger, about 2 weeks. Volunteers edge and seed the sides'), job('boardwalk', 16, 'Add the yard boardwalks', 'Two pieces, 2.4 m each')],
    first: 'The same permission as the water and power, so do both together'},
  {id: 'v-snug', step: 'phase2', name: 'The Snug', bar: [17, 22], who: ['skilled', 'trade'], crew: '4 to 8', goal: 'A warm cabin for quiet days, talks and school visits.', see: ['snug'], jobs: [
    {...job('snug', 320, 'Build the 6 × 3.6 m cabin', 'Timber frame, insulation, larch boards, second-hand windows, roof, stove'), parts: ['Pads and floor frame, 50 h', 'Wall and roof frames, 90 h', 'Boards, insulation and windows, 110 h', 'Roof and deck, 50 h', 'Lining and finish, 20 h', 'A qualified fitter fits the stove']},
    job('snugin', 40, 'Fit out the inside', 'Bench, chairs, rug, lamps, blankets')], first: 'Planning permission'},
  {id: 'v-saunas', step: 'phase2', name: 'Two more saunas and the hot tub', bar: [18, 22], who: ['skilled', 'trade'], crew: '4 to 6', goal: 'Room for 30 guests at once.', see: ['hottub_wood', 'barrel_sauna'], jobs: [
    job('saunas', 90, 'Place and test two more barrels', 'Two second-hand barrels, stoves, paving pads. A stove fitter', 138), job('hottub', 30, 'Set up the wood-fired hot tub', 'Tub, base, water treatment kit'),
    job('plunge', 6, 'Add the third plunge tub', 'Tub and step', 14), job('showers', 20, 'Build two screened showers', 'Boards, trays, pipework'), job('fire', 6, 'Rebuild the fire circle', 'Fire bowl, log store', 10), job('chairs', 4, 'Finish the veranda seats', 'Chairs, rug, low table'), job('festoon', 5, 'Hang the veranda lights', '30 m of festoon lights')],
    care: 'Every spot is more than 50 m from the newt pond. The ecologist still has to agree them.'},
  {id: 'v-willow', step: 'phase2', name: 'Living willow wall', bar: [20, 27], who: ['young', 'all', 'skilled'], crew: '8 to 15', goal: '46 m of soil-packed wall that takes the edge off the Portway.', see: ['earthcurve'], jobs: [
    {...job('willow', 260, 'Build the double willow wall', 'Willow panels, posts, liner, about 41 m³ of clean soil'), parts: ['Set the posts, 60 h', 'Fix the panels and liner, 80 h', 'Barrow and pack the soil, about 590 loads, 100 h', 'Plant it up, 20 h']}],
    first: 'Planning permission and the newt decision', care: 'The heaviest job on the site. Hire a small dumper if the ecologist agrees. Plant between November and March.'},
  {id: 'v-food', step: 'phase2', name: 'Food yard', bar: [22, 27], who: ['skilled', 'all'], crew: '4 to 8', goal: 'Two stalls that bring in money and visitors every open day.', see: ['eco_stall_taco'], jobs: [
    job('stalls', 220, 'Build both stalls and the solar roof', 'Reclaimed frames and boards, membrane, turf, panels. An electrician connects them'), job('picnic', 6, 'Mend and oil the tables', '', 24), job('signs', 12, 'Paint new signs, menu and bin, and the logo sign for the willow wall', 'Boards, paint'), job('bikes', 4, 'Fit a steel bike rack', 'A bolt-down rack')]},
  {id: 'v-learn', step: 'phase2', name: 'Nature and learning', bar: [24, 30], who: ['young', 'all'], crew: '6 to 12', goal: 'Refreshed each year with the groups who made it.', see: ['discovery_wall'], jobs: [
    job('discovery', 25, 'Refresh the panels and add a nest box camera and screen', 'Oak frame, new panels, camera, screen', 50), job('viewing', 8, 'Repaint the screen and trail', '', 40), job('map', 6, 'Repaint the map', '', 14), job('mural', 16, 'Touch up the mural', 'Paint', 90),
    job('plantstall', 6, 'Mend and restock the plant stall', '', 16), job('toolstore', 30, 'Rebuild the tool store in reclaimed timber', 'Boards, posts, roof sheet', 60)]},
  {id: 'v-open', step: 'phase2', name: 'Open the Vision', bar: [31, 33.5], who: ['team', 'all'], crew: '10 to 20', goal: 'The whole site working together.', see: ['firepit'], jobs: [
    task(30, 'Train the team'), task(24, 'Hold practice days'), task(40, 'Run the opening')]}
];

// Dates that can’t move, or that decide other dates
export const DATES = [
  ['Early January 2027', 'Apply to Quartet’s Express fund (up to £5,000) and Awards for All (up to £20,000).', 'phase1'],
  ['End of February', 'Finish trimming before birds nest, roughly March to August. Cut willow and hazel by now.', 'phase1'],
  ['8 March', 'First form for Bristol’s local infrastructure fund.', 'phase1'],
  ['22 January', 'Last sensible day for a planning application, if the council says the Pop-up needs one.', 'phase1'],
  ['Mid-April to end of June', 'The only time for the newt DNA test. Book it in January.', 'growth'],
  ['3, 10, 17 and 24 April', 'The Pop-up is open.', 'phase1'],
  ['May', 'Awards for All could have decided by now. Work days start.', 'growth'],
  ['By the end of June', 'The newt result is in. It shapes the Vision’s application, not this summer’s work.', 'growth'],
  ['6 September', 'Full proposal for the local infrastructure fund. It decides in the winter.', 'growth'],
  ['October', 'Launch.', 'growth'],
  ['November to March', 'The only time to plant bare-root hedges and shrubs.', 'phase2'],
  ['Winter 2027 to 2028', 'Planning application, with the ecologist’s report and the newt result.', 'phase2'],
  ['Spring 2028', 'First digging, if permission and any newt licence are in place.', 'phase2']
];
