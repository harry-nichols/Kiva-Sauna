// The Transformation plan: how each phase is built, split into projects that a group can take on. plan.js draws it; tools/plan/check.mjs tests it.
// Dates are Harry's (22 Dec 2026): prepare January to March 2027, run the Pop-up on four April weekends, build with the community over the
// summer, launch the first proper parts (Growth) in October 2027, then two to three years to the Vision.
//
// Costs are NOT here. A job with an `item` takes its cost from the row with that key in finance/items.js, and drops out when that item is
// switched off in the Features list. Every item in a phase needs exactly one job in that step: the check says which is missing.
// Hours are hands-on volunteer hours, all people added together, and are estimates: the time the job itself takes a steady beginner, with a small margin
// and no padding (Harry, 22 Dec 2026: "conservative but also reasonable"). ASSUMED in plan.js says what they were checked against. `h` counts
// what is left to do when the thing is already there from the phase before; `full` is the hours if it isn't.
//
// The list is in working order. `stage` is where a project belongs: 1 first, 2 then, 3 last. Projects in the same stage can overlap.
export const WHO = {young: 'Scouts and schools', all: 'Community volunteers', skilled: 'Skilled volunteers', trade: 'Paid trades', team: 'Organisers'};
export const STAGES = {1: 'First', 2: 'Then', 3: 'Last, before opening'};

// Months count from January 2027 (0)
export const STEPS = {
  phase1: {name: 'Pop-up', from: 0, to: 3, when: 'January to March 2027', title: 'From today’s site to the Pop-up',
    text: 'Ready for four weekends in April: 3, 10, 17 and 24. Everything stands on the ground, so nothing is dug and it can all be taken away.'},
  growth: {name: 'Growth', from: 3, to: 9, when: 'April to September 2027', title: 'From the Pop-up to Growth',
    text: 'The community builds over the summer, using what has been given, borrowed or bought second hand. It opens in October 2027.'},
  phase2: {name: 'Vision', from: 10, to: 34, when: 'November 2027 to autumn 2029', title: 'From Growth to the Vision',
    text: 'One part at a time over two to three years, as money and permissions arrive.'}
};

const job = (item, h, name, need = '', full) => ({item, h, name, need, full: full ?? h});
const task = (h, name, need = '') => ({h, name, need, full: h});

// `see` is a kind of object to look at, or a spot in site metres and where to look from.
// id, step, stage, name, bar [start, end] in months, who, what it achieves, jobs, first (what has to come before), care, see (what to look at on the map)
export const PROJECTS = [
  // ---------- Step 1: to the Pop-up ----------
  {id: 'p-permission', step: 'phase1', stage: 1, name: 'Permission, safety and money', bar: [0, 2.8], who: ['team'], goal: 'Everyone who has to say yes has said yes, and the first grants are asked for.', jobs: [
    task(5, 'Agree dates, areas and limits with Avon Wildlife Trust', 'A short written agreement and a marked-up site plan. Ask it to check that its own lease allows a sauna, and whether its insurance could cover this'),
    task(1, 'Get free planning advice', 'Email Planning Aid England with the site plan and the dates'),
    job('permission', 10, 'Ask the council about planning, and apply if it says so', 'Mostly the form, a site plan and a short statement. Ask in the first week of January. If permission is needed, apply by 22 January for one temporary permission that covers the Pop-up and Growth. Decisions usually take about 8 weeks. The fee is £732, and goes up 3.5% on 1 April. If none is needed, switch off “Council fees” in Features'),
    task(3, 'Walk the site with an ecologist, free', 'Ask the Trust for one of its own. Agree the paths, the lights and what must not be moved, and get a short note of it in writing for the council'),
    task(3, 'Test the water, power, toilet and kitchen in the shed', 'Someone qualified for the electrics'),
    task(8, 'Apply for a small grant and ask for donations', 'Ask for the free and second-hand things first. Quartet’s Express grant is up to £5,000 and takes 8 to 12 weeks. It can pay for insurance and training, but not for anything bought before the answer'),
    task(12, 'Apply for the summer’s money, for Growth', 'Awards for All is £300 to £20,000 and takes up to 16 weeks, so apply in January for May. Nothing can be bought before it decides'),
    task(8, 'Send the council’s local fund its forms, for the Vision', 'First form by 8 March 2027, full proposal by 6 September. It pays from the winter'),
    task(6, 'Write the risk assessment, the fire risk assessment and the sauna rules', 'Free to do ourselves. Cover burns, heat, cold water, stoves, slips, the steps, first aid and who is in charge. The insurer will ask for them'),
    job('training', 8, 'Train the person in charge', 'A one-day first aid course and two hours online for fire marshals'),
    job('insurance', 3, 'Get employers’ and public liability cover', 'Employers’ liability of at least £5 million is the law once anyone is paid. Quotes that name saunas, open fire and volunteers. Ask the hire company for its certificate'),
    job('firstaid', 1, 'Buy the first aid and fire kit', 'First aid kit, carbon monoxide alarms, fire blankets, extinguishers, sand bucket'),
    task(3, 'Book the saunas and the person who runs them', 'Written quotes, and a delivery plan for the field route'),
    job('contingency', 0, 'Keep a tenth back for surprises')],
    care: 'If the grant comes late, open with fewer extras. The switches in Features show what that saves.'},
  {id: 'p-tidy', step: 'phase1', stage: 1, name: 'Clear and clean the yard and shed', bar: [.3, 1.9], who: ['young', 'all'], goal: 'A safe, swept yard and an empty, dry shed.', see: ['changing_canvas'], jobs: [
    task(6, 'Pick litter and glass from the yard, path and car park', 'Gloves, litter pickers, sacks. Borrow from the Trust or the council'),
    task(2, 'Scrub and check the green steps from the car park', 'Stiff brooms, non-slip strips. Test every tread and both handrails'),
    task(8, 'Empty, sweep and wash the shed and veranda', 'Brooms, buckets, dust masks'),
    task(6, 'Trim growth that hangs over the paths', 'Loppers and hand saws. Finish by the end of February, before birds nest')],
    first: 'The walk with the ecologist', care: 'Leave log piles, rubble and leaf heaps where they are. Newts and slow worms shelter in them all winter. No bramble or scrub is cleared.'},
  {id: 'p-canvas', step: 'phase1', stage: 2, name: 'Canvas over the graffiti', bar: [1.2, 2.3], who: ['young', 'all'], goal: 'A calm, clean back wall for the Pop-up, with no cleaning chemicals and nothing fixed to the shed.', see: {at: [1, -4.7], from: [-1.5, -15]}, jobs: [
    {...job('canvas', 10, 'Make and hang four canvas sheets', 'Four 3.7 × 2.7 m cotton sheets, eyelets, cord, eight long battens, two stepladders'), parts: ['Stitch 51 m of hems, 4 h', 'Fit about 100 eyelets, 2 h', 'Cut the battens and tie them on, 2 h', 'Hang the sheets, two people for an hour, 2 h']}],
    first: 'A look behind the boards and gutter for bats and early nests', care: 'Leave gaps at the top and ends so bats and birds can get out. Check the ties after strong wind. Adults on the ladders.'},
  {id: 'p-change', step: 'phase1', stage: 2, name: 'Changing areas and bucket shower', bar: [1.3, 2.6], who: ['skilled', 'all'], goal: 'Somewhere private to change and somewhere cold to rinse.', see: ['bucket_shower'], jobs: [
    job('changing', 12, 'Make two canvas changing areas', 'Four canvas sheets, 38 × 63 mm battens, hooks, two plank benches, flame-retardant spray'),
    job('showers', 5, 'Make the bucket shower', 'Two posts and a rail, wooden bucket, steel bar, rope, hose and float valve, a pallet, four paving blocks, a barrow of stones to stand it on'),
    task(1, 'Test how fast the ground soaks up water at the shower', 'Pour ten buckets on the spot, one after another, and watch where it goes. If it runs toward the paved path, move the shower or bank up the stones on that side')],
    care: 'Rinse water only, with no soap or shampoo, because it goes straight into the ground. Have a second person check that the bucket frame can’t tip or drop before anyone stands under it.'},
  {id: 'p-welcome', step: 'phase1', stage: 2, name: 'Signs, map and bikes', bar: [1.5, 2.8], who: ['young', 'all'], goal: 'People find their way in, and find out about the reserve.', see: ['reserve_board'], jobs: [
    job('map', 6, 'Paint the reserve map and sightings board', 'Reclaimed boards, two posts on weighted feet, outdoor paint, blackboard paint'),
    job('signs', 2, 'Paint the welcome sign', 'One board, two posts, outdoor paint'), job('signpost', 2, 'Paint a second sign for the tubs', 'One board and a post'),
    job('bikes', 2, 'Make a bike rack for six', 'Three pallets, screws'), job('desk', 2, 'Make a plain check-in desk', 'Scrap timber: four legs, rails and a plank top'),
    job('woven', 14, 'Weave the arch, screen and peg rail', 'Coppiced hazel or willow, cut by the end of February')],
    first: 'The Trust agreeing the map and wording'},
  {id: 'p-wild', step: 'phase1', stage: 2, name: 'Bug hotel', bar: [1.6, 2.7], who: ['young'], goal: 'A first wildlife project that a class can finish in a morning.', see: ['bug_hotel'], jobs: [
    job('bughotel', 5, 'Build and fill the bug hotel', 'Pallets or boards, bamboo, straw, bricks, eight tiles painted at school'),
    job('wildlife', 8, 'Make dead hedges, a hedgehog home and a bird box', 'Cut branches, untreated boards')],
    care: 'Bring materials in. Don’t gather logs or leaves from the reserve.'},
  {id: 'p-woodchip', step: 'phase1', stage: 2, name: 'Woodchip paths', bar: [2, 2.8], who: ['young', 'all'], goal: 'Dry, soft ground from the gate and the car park steps to the saunas.', see: ['firepit'], jobs: [
    job('woodchip', 31, 'Barrow and rake 21 m³ of woodchip', 'Seven loads from tree surgeons, about 300 barrow loads at ten an hour, and 7 m of trunks from them to edge the path by the steps. Six barrows, shovels and rakes'),
    job('mats', 2, 'Lay the ground mats for the trailers', 'Hired or borrowed track mats, laid the day before delivery')],
    first: 'Clearing the yard', care: 'Tip the loads on the hard yard. Keep chip 1 m from tree trunks.'},
  {id: 'p-fire', step: 'phase1', stage: 2, name: 'Fire circle and seats', bar: [2, 2.9], who: ['young', 'all'], goal: 'The place where people sit, warm up and talk.', see: ['firepit'], jobs: [
    job('logs', 5, 'Collect five log seats and name them', 'Mostly driving: one large log from each of five reserves. A van for a day, a hot poker or paint'),
    job('fire', 1, 'Set out the fire bowl and stack the logs', 'Second-hand fire bowl, two poles, tarpaulin'),
    job('benches', 4, 'Make two benches', 'Scaffold boards or scrap timber, screws, sandpaper'),
    job('lowtable', 1, 'Make a low table', 'Offcuts from the benches'), job('chairs', 1, 'Find two garden chairs', 'Free or second hand'), job('tea', 1, 'Set up the tea table', 'Urn, mugs, jugs and a borrowed table')],
    care: 'Adults lift the logs with straps and light the fire. No old treated timber near it.'},
  {id: 'p-lights', step: 'phase1', stage: 3, name: 'String lights', bar: [2.2, 2.8], who: ['all'], goal: 'A warm glow under the veranda that doesn’t light up the trees.', see: ['festoon_post'], jobs: [
    job('festoon', 1, 'Wind the string lights round the posts and rail', 'One 50 m low-voltage string, 2700 K or warmer, soft ties, a timer, an outdoor socket. No nails')],
    first: 'Checking the shed has a safe socket', care: 'Adults on the steps. Lights off when the last guest leaves. Bats use the dark edges, so nothing goes on the trees, bird box or bug hotel.'},
  {id: 'p-open', step: 'phase1', stage: 3, name: 'Saunas in and final checks', bar: [2.6, 3], who: ['team', 'all'], goal: 'Everything in place and tried out before the first guests on 3 April.', see: ['sauna_blue'], jobs: [
    job('posters', 3, 'Put up posters and invite the neighbours', 'Printed posters and flyers'),
    task(4, 'Guide the saunas in', 'Two people for about two hours, walking each trailer along the field route'),
    task(9, 'Hold a practice evening', 'Three people for three hours'),
    task(4, 'Fix what the practice shows, tidy the yard and leave four torches by the door')],
    first: 'Insurance, the fire plan and all the building work'},

  // ---------- Step 2: to Growth, the October launch ----------
  {id: 'g-permission', step: 'growth', stage: 1, name: 'Surveys, permission and money', bar: [3, 8.5], who: ['team', 'trade'], goal: 'The answers that decide what can be built this summer and what has to wait.', jobs: [
    job('advice', 2, 'Get the newt DNA test done', 'Between mid-April and the end of June, by a licensed surveyor. Ask the Trust first, because it may have one. The Vision’s application needs the result, and a missed spring means waiting a year'),
    task(6, 'Check the permission covers Growth', 'The sauna that stays needs permission even on wheels. If the Pop-up’s permission doesn’t cover it, apply by mid-June to hear by mid-August'),
    task(8, 'Agree a licence or short lease with the Trust', 'Five years or more, because grants for building work ask for it'),
    task(6, 'Write the building safety plan and work-day risk assessments', 'Name who runs the work. Under 18s, tools, lifting, ladders, toilets and first aid'),
    job('training', 12, 'Train two volunteer leaders in first aid', 'A one-day course for two people'),
    job('firstaid', 1, 'Add safety kit for our own sauna', 'Extinguishers, a carbon monoxide alarm, a bigger first aid kit'),
    task(1, 'Ask the council which sauna stoves are allowed', 'Before buying. All of Bristol is a smoke control area'),
    task(12, 'Hold two design days with neighbours, Scouts and schools', 'In May, using this model. Two people for three hours each day, with getting ready'),
    job('contingency', 0, 'Keep a tenth back for surprises')],
    care: 'Only build things that stand on the ground, and clear no scrub. That is what keeps the paid surveys and the newt licence out of Growth. Soil for the willow wall is the one exception, so ask the ecologist about it first.'},
  {id: 'g-tools', step: 'growth', stage: 1, name: 'Volunteers’ tool store', bar: [4, 5], who: ['skilled', 'all'], goal: 'Built first, so every other group has tools, a workbench and somewhere dry.', see: ['volunteer_base'], jobs: [
    job('toolstore', 24, 'Build the tool store and workbench', 'Three people for a day. Pallets, posts, second-hand roof sheets, lock, donated hand tools')]},
  {id: 'g-trail', step: 'growth', stage: 2, name: 'Nature trail', bar: [4.5, 6.5], who: ['young', 'all'], goal: 'Things to find and watch on every visit, sauna or not.', see: ['trail_post'], jobs: [
    job('viewing', 6, 'Make the trail posts', 'Old boards, five posts, paint, weighted feet'),
    job('map', 2, 'Refresh the map and sightings board', 'Paint', 6), job('bughotel', 1, 'Refill the bug hotel', 'Bamboo, straw, cones', 5),
    job('wildlife', 2, 'Build two dead hedges, a hedgehog home and a bird box', 'Cut branches, stakes, untreated boards', 8)],
    first: 'The ecologist choosing the spots', care: 'Quiet work until nesting ends in August. Use branches that are already cut.'},
  {id: 'g-mural', step: 'growth', stage: 2, name: 'Wildlife mural', bar: [5, 7], who: ['young', 'all'], goal: 'The graffiti wall becomes the front page of the reserve.', see: {at: [1, -4.7], from: [-1.5, -15]}, jobs: [
    {...job('mural', 60, 'Paint the 39 m² wall', 'Primer, donated and leftover outdoor paint, sealer, brushes, a borrowed scaffold tower'),
      parts: ['Draw the design with schools, 8 h', 'Put up and take down the tower, 3 h', 'Wash, scrape and prime, 10 h', 'Mark the outlines, 6 h', 'Paint detailed pictures in two coats, 30 h', 'Seal, 3 h']}],
    first: 'The Trust agreeing the design, and a check that no bats use the wall', care: 'Under 18s paint from the ground. Trained adults use the tower.'},
  {id: 'g-horsebox', step: 'growth', stage: 2, name: 'Horse box into sauna', bar: [5, 8.5], who: ['skilled', 'trade'], goal: 'A ten-seat sauna on wheels that volunteers have made themselves, for every open day.', see: ['sauna_blue'], jobs: [
    {...job('saunas', 128, 'Convert a horse box into the sauna', 'Used double horse trailer, insulation, foil, timber lining, benches, glass, new stove and flue, blue paint'), parts: ['Find, check and collect the trailer, 8 h', 'Strip it, clean it and mend the floor, 20 h', 'Frame, insulate and foil the walls and roof, 30 h', 'Line it and build the benches, 40 h', 'Make the door, window and ramp, 16 h', 'Paint the outside, 8 h', 'Park it, level it and test the stove, 6 h', 'A qualified stove fitter fits the stove and flue']}],
    first: 'The council and insurer agreeing to a sauna that stays', care: 'Adults use the power tools. Only a qualified fitter works on the stove and flue.'},
  {id: 'g-discover', step: 'growth', stage: 2, name: 'Discovery wall', bar: [6, 7.5], who: ['young', 'skilled'], goal: 'The Trust’s other reserves, the seasons and how to join in, all under the veranda.', see: ['discovery_wall'], jobs: [
    job('discovery', 16, 'Make the discovery wall', 'Old boards, printed panels, touch boxes')],
    first: 'Words and pictures from the Trust'},
  {id: 'g-shed', step: 'growth', stage: 2, name: 'A warmer shed', bar: [6, 8.5], who: ['skilled', 'all'], goal: 'The Pop-up’s bare room becomes somewhere people want to stay.', see: ['armchair', 'changing_canvas'], jobs: [
    job('lockers', 3, 'Make shelves for books and games', 'Old crates, screws'), job('welcome', 5, 'Make the boot bench and welcome board', 'Scrap timber, paint'),
    job('softs', 7, 'Build a pallet sofa and collect second-hand chairs', 'Pallets, cushions, a van for a day. Check for fire labels'), job('benches', 2, 'Sand and oil the benches', 'Sandpaper, oil', 4),
    job('changing', 3, 'Wash and strengthen the changing areas', 'New canvas where it is worn', 12), job('desk', 2, 'Board in the front of the Pop-up’s check-in desk', 'Scrap timber', 3), job('festoon', 1, 'Rehang the string lights on the veranda', '', 1), job('lamps', 3, 'Set up seven hooded lamps on the paths', 'Rechargeable motion lamps, 2700 K or warmer, posts on weighted feet')]},
  {id: 'g-yard', step: 'growth', stage: 2, name: 'Tea table and picnic tables', bar: [6, 8.7], who: ['skilled', 'all'], goal: 'A reason to stop for people who haven’t booked a sauna.', see: ['tea_table'], jobs: [
    job('stalls', 3, 'Set up the tea table', 'Trestle table, urn, mugs, second-hand parasol. Register for food hygiene, or ask a local trader who already is'),
    job('picnic', 8, 'Make two picnic tables', 'Scaffold boards, bolts'), job('signs', 4, 'Paint the sign and menu, and make a bin', 'Boards, paint'), job('bikes', 1, 'Mend the bike rack', '', 2)],
    care: 'Adults use the power tools. Under 18s sand, oil and paint.'},
  {id: 'g-willow', step: 'growth', stage: 2, name: 'First stretch of the willow wall', bar: [6.5, 8.3], who: ['young', 'all', 'skilled'], goal: 'The first 12 m of the Vision’s soil-packed wall, where it will stay.', see: ['earthcurve'], jobs: [
    {...job('willow', 146, 'Build 12 m of double willow wall', 'From the site: willow and hazel rods and posts, cut by the end of February, and about 10 m³ of soil. To buy: soil tests, one roll of liner, screws and wire, and a weaver to teach the first day'), parts: ['Cut and sort the rods and posts, 12 h', 'Take soil samples for the laboratory, 2 h', 'Weave 14 panels at about 4 hours each, 56 h', 'Stand and tie about 13 posts, 8 h', 'Fix the panels and the liner, 12 h', 'Scrape up and sieve about 10 m³ of soil, 30 h', 'Barrow, lift and pack about 140 loads, 19 h', 'Sow the scraped ground with wildflowers, 4 h', 'Plant up the wall, 3 h']}],
    first: 'The ecologist agreeing where soil can be taken, clean soil tests, the council’s view on moving soil, and someone qualified checking the wall can’t tip', care: 'Take the soil as a thin scrape, about 10 cm deep over 100 m² of open, already disturbed grass. Bare, poor ground suits wildflowers. Keep off tree roots, scrub and the pond side, where newts and slow worms shelter. Bomb rubble is reported under the reserve, and two unexploded bombs at its edges, so ask the Trust what it knows and never dig deeper. Stop if anything odd turns up. No soil is moved before the tests are back, and only adults dig. The wall itself stands on tarmac.'},
  {id: 'g-plants', step: 'growth', stage: 3, name: 'Wildflowers and plant stall', bar: [7.5, 9], who: ['young', 'all'], goal: 'Colour by the launch, and seed in the ground for spring.', see: ['plant_stall'], jobs: [
    job('planting', 10, 'Pot up wildflowers and sow meadow seed', 'Local seed, peat-free compost, reused pots. Sow in September'),
    job('plantstall', 7, 'Build the wildflower stall', 'Pallets')],
    care: 'Seed goes on ground that is already bare. The hedge waits for November, when bare-root plants can go in.'},
  {id: 'g-sauna', step: 'growth', stage: 3, name: 'Bathing area and visiting saunas', bar: [7.5, 9], who: ['skilled', 'trade'], goal: 'Tubs, showers and fire in good order, and room for two more saunas to visit at weekends.', see: ['sauna_black'], jobs: [
    task(4, 'Find sauna owners and agree terms', 'Dates, a share of tickets, their insurance and stove certificates. A trial weekend first'),
    job('visitors', 3, 'Make standing for the two visiting saunas', 'Wheel boards, chocks, signs, lent ground mats. They come up the paved path from the field'),
    job('plunge', 3, 'Set up the plunge tubs', 'Metal tubs, steps, hoses'), job('showers', 1, 'Set up the bucket shower again beside the new one', 'New rope and stones', 5),
    job('shower_cold', 8, 'Build a screened cold shower', 'Old boards, four posts, a pallet floor, hose, tap and shower head, stones. It stands on the ground and nothing is dug'),
    job('fire', 1, 'Repair the fire circle', '', 2), job('logs', 1, 'Turn and treat the log seats', '', 5)],
    first: 'The insurer agreeing how visiting saunas are covered'},
  {id: 'g-paths', step: 'growth', stage: 3, name: 'Paths after the Pop-up', bar: [8, 9], who: ['young', 'all'], goal: 'Safe, dry paths before the wet months.', see: ['firepit'], jobs: [
    job('woodchip', 35, 'Top up the woodchip, and lay it round the picnic tables', 'About seven free loads, or 310 barrow loads at ten an hour, and 19 m of trunks to edge the yard path'),
    task(2, 'Scrub and check the green steps', 'Stiff brooms, non-slip strips')]},
  {id: 'g-launch', step: 'growth', stage: 3, name: 'Ready for the October launch', bar: [8.2, 9], who: ['team', 'all'], goal: 'A trained team and a tested site, ready for a free open day where the people who built it show it off.', see: ['firepit'], jobs: [
    task(12, 'Train the volunteers who look after the site', 'Six people for two hours'), task(12, 'Hold a practice day', 'Four people for three hours'), task(5, 'Plan the open day', 'Guided walks, tea, taster sessions'), task(3, 'Invite neighbours, funders and the press')]},

  // ---------- Step 3: to the Vision ----------
  {id: 'v-permission', step: 'phase2', stage: 1, name: 'Planning, design and funding', bar: [10, 17], who: ['team', 'trade'], goal: 'Permission for the lasting parts, and the larger grants to pay for them.', jobs: [
    job('advice', 24, 'Work with the ecologist and designer', 'A survey and report by a qualified ecologist, a newt licence if one is needed, and drawings. Ask architects, engineers and planners to give their time'),
    job('permission', 30, 'Apply for planning permission and building control', 'The council’s fees can’t be donated, but a grant can pay them'),
    task(16, 'Set up the not-for-profit that will run it, with a longer lease', 'Ten years or more for the larger grants'),
    job('training', 42, 'Train the team', 'A day each of first aid, fire and site safety for six people'),
    job('firstaid', 5, 'Fit alarms, extinguishers, emergency lights and a defibrillator', 'Ask for a grant for the defibrillator'),
    task(60, 'Apply for the larger grants', 'Two or three bids at 20 to 30 hours each. Each fund wants the permission, the costs and proof that people use the site'),
    job('contingency', 0, 'Keep a tenth back for surprises')],
    care: 'Building work of this size falls under the CDM safety rules, so a principal designer and a principal contractor have to be named. Over 500 person-days, HSE has to be told.'},
  {id: 'v-hedge', step: 'phase2', stage: 1, name: 'Hedge, shrubs and meadow', bar: [10, 14], who: ['young', 'all'], goal: 'The wild edges start growing first, because they take longest.', see: ['wild_hazel'], jobs: [
    job('planting', 24, 'Plant native shrubs and sedges', 'Bare-root plants, November to March. Spades, guards, mulch'),
    job('wildlife', 7, 'Add and mend the wildlife homes, and refill the bug hotel', 'Untreated boards, logs, bamboo, straw', 16)],
    first: 'The ecologist agreeing where holes can be dug', care: 'Come back in dry spells in the first two summers to water.'},
  {id: 'v-shed', step: 'phase2', stage: 1, name: 'Inside the shed', bar: [11, 16], who: ['skilled', 'all'], goal: 'Winter work under a roof: a warm floor, a long table and a tea bar.', see: ['long_table'], jobs: [
    job('floor', 44, 'Lay the boarded floor', '66 m² at about 40 minutes each. Boards, battens, damp membrane'), job('benches', 60, 'Build the bench seat, long table and tea bar', 'Reclaimed oak or larch, worktop, urn'),
    job('changing', 30, 'Build the curtained areas and three booths', 'Boards, rails, curtains'), job('lockers', 20, 'Build the lockers and bookcase', 'Boards, doors, locks'), job('desk', 6, 'Build the check-in desk', 'Boards'),
    job('welcome', 2, 'Finish the entrance', 'Welcome board', 5), job('decor', 7, 'Hang the shades, plants and prints', 'Shades, hooks, frames'), job('blinds', 4, 'Fit the roof window blinds', 'Blackout blinds'),
    job('softs', 2, 'Replace the worn chairs and rugs', '', 3), job('robes', 1, 'Set up the robes and towels', 'Robes, towels, rail')],
    first: 'Checking the shed’s structure and who owns repairs'},
  {id: 'v-services', step: 'phase2', stage: 2, name: 'Water, power, solar and toilets', bar: [17, 20], who: ['trade', 'all'], goal: 'Proper supplies, so the site can open all year.', see: ['compost_loo'], jobs: [
    job('water', 10, 'Put in water, power and drainage', 'A plumber and an electrician, about 4 weeks. The showers’ waste pipe runs about 22 m, across the paved path and along the front of the veranda, to the toilet’s drain, falling at least 1 in 40, so have that drain found and its depth measured first. Volunteers put the ground back'),
    job('toilets', 32, 'Build the composting toilets', 'A kit, delivered to the car park. The maker of a similar one says two days for two people'), job('lamps', 6, 'Help wire in the lamps', 'An electrician makes the connections', 8),
    job('solar', 0, 'Fit ten solar panels to the shed’s sunny roof slope', 'A certified installer, about two days. First have the roof sheets tested for asbestos, before anyone drills or walks on them, and an engineer check the frame can carry about 270 kg more')],
    first: 'Planning permission and the ecologist on site for any trench', care: 'Trenches only when the ecologist says so. Cover or ramp them every night so animals can get out.'},
  {id: 'v-path', step: 'phase2', stage: 2, name: 'Step-free path from the gate', bar: [18, 20], who: ['trade', 'all'], goal: 'Wheelchairs and pushchairs can reach the shed.', see: {at: [-34, 9]}, jobs: [
    job('gatepath', 8, 'Regrade and surface the path', 'A contractor with a small digger, about 2 weeks. Volunteers edge and seed the sides. Finish with fine woodchip rolled firm: loose chip is hard going for wheelchairs'), job('boardwalk', 7, 'Add the yard boardwalks', 'Two pieces, 2.4 m each')],
    first: 'The same permission as the water and power, so do both together'},
  {id: 'v-snug', step: 'phase2', stage: 2, name: 'The Snug', bar: [18, 23], who: ['skilled', 'trade'], goal: 'A warm cabin for quiet days, talks and school visits.', see: ['snug'], jobs: [
    {...job('snug', 260, 'Build the 6 × 3.6 m cabin', 'Timber frame, insulation, larch boards, second-hand windows, roof, stove'), parts: ['About three weeks’ work for two people', 'Pads and floor frame, 30 h', 'Wall and roof frames, 65 h', 'Boards, insulation and windows, 100 h', 'Roof and deck, 45 h', 'Lining and finish, 20 h', 'A qualified fitter fits the stove']},
    job('snugin', 16, 'Fit out the inside', 'Bench, chairs, rug, lamps, blankets')], first: 'Planning permission'},
  {id: 'v-saunas', step: 'phase2', stage: 2, name: 'Three barrel saunas and the hot tub', bar: [19, 23], who: ['skilled', 'trade'], goal: 'Room for 30 guests at once.', see: ['hottub_wood', 'barrel_sauna'], jobs: [
    job('saunas', 72, 'Place and test three barrels', 'Three second-hand barrels, stoves, paving pads. A stove fitter'), job('hottub', 10, 'Set up the wood-fired hot tub', 'Tub, base, water treatment kit'),
    job('plunge', 2, 'Add the third plunge tub', 'Tub and step', 5), job('showers', 1, 'Mend the bucket shower', 'Rope, bucket', 5), job('shower_cold', 6, 'Build the cold shower’s new screen and tray', 'Boards, tray', 7), job('shower_hot', 7, 'Build the hot shower', 'Boards, tray, water heater. A plumber and an electrician connect it'), job('fire', 3, 'Rebuild the fire circle', 'Fire bowl, log store', 4), job('chairs', 2, 'Finish the veranda seats', 'Chairs, rug, low table'), job('festoon', 2, 'Hang the veranda lights', '30 m of festoon lights')],
    care: 'Every spot is more than 50 m from the newt pond. The ecologist still has to agree them.'},
  {id: 'v-willow', step: 'phase2', stage: 3, name: 'Living willow wall', bar: [20, 27], who: ['young', 'all', 'skilled'], goal: 'Growth’s first 12 m carried on to 64 m of soil-packed wall, round to the meadow side, to take the edge off the Portway.', see: ['earthcurve'], jobs: [
    {...job('willow', 596, 'Carry on the double willow wall', 'From the site: willow and hazel rods and posts, cut by the end of February, and about 41 m³ more soil. To buy: soil tests, liner, fixings and a weaver’s day. The amounts above are for all 64 m. Growth’s 12 m takes about a fifth off them', 740), parts: ['Cut and sort the rods and posts, 60 h', 'Take soil samples for the laboratory, 5 h', 'Weave about 71 panels, 284 h', 'Set about 70 posts, 42 h', 'Fix the panels and the liner, 63 h', 'Scrape up and sieve 51 m³ of soil by hand, 153 h', 'Barrow, lift and pack about 730 loads, 100 h', 'Sow the scraped ground with wildflowers, 18 h', 'Plant up the wall, 15 h']}],
    first: 'Planning permission, the newt decision and clean soil tests', care: 'The heaviest job on the site. Use the soil dug out for the drain and the gate path first, if it tests clean. The rest is a scrape about 10 cm deep over up to 400 m² of open grass, where the ecologist agrees, and off tree roots, scrub and the pond side. The digger that is here for the path could do much of it. Build the meadow end last, once the saunas are in: nothing on wheels fits round that entrance. Plant between November and March.'},
  {id: 'v-food', step: 'phase2', stage: 3, name: 'Food yard', bar: [22, 27], who: ['skilled', 'all'], goal: 'One stand for coffee and tacos that brings in money and visitors every open day.', see: ['eco_stall_taco'], jobs: [
    job('stalls', 95, 'Build the coffee and taco stand', 'One small cabin with two hatches and a turf roof. Reclaimed frame and boards, membrane, turf. An electrician connects it'), job('picnic', 5, 'Put together and oil three picnic tables', 'Bought as kits'), job('signs', 6, 'Paint a new sign, menu and bin, and the logo sign for the willow wall', 'Boards, paint'), job('bikes', 1, 'Fit a steel bike rack', 'A bolt-down rack')]},
  {id: 'v-learn', step: 'phase2', stage: 3, name: 'Nature and learning', bar: [24, 30], who: ['young', 'all'], goal: 'Refreshed each year with the groups who made it.', see: ['discovery_wall'], jobs: [
    job('discovery', 12, 'Refresh the panels and add a nest box camera and screen', 'Oak frame, new panels, camera, screen', 26), job('viewing', 1, 'Repaint the trail posts', '', 6), job('map', 2, 'Repaint the map', '', 6), job('mural', 7, 'Touch up the mural', 'Paint', 60),
    job('plantstall', 2, 'Mend and restock the plant stall', '', 7), job('toolstore', 24, 'Rebuild the tool store in reclaimed timber', 'Boards, posts, roof sheet', 28)]},
  {id: 'v-open', step: 'phase2', stage: 3, name: 'Ready to open the Vision', bar: [31, 33.5], who: ['team', 'all'], goal: 'The whole site working together.', see: ['firepit'], jobs: [
    task(12, 'Train the team', 'Six people for two hours'), task(16, 'Hold two practice days', 'Four people for two hours each'), job('woodchip', 38, 'Relay the woodchip, and edge the paths with logs', 'About seven free loads, or 290 barrow loads at ten an hour, and 56 m of fallen trunks'), task(5, 'Plan the opening')]}
];

// Dates that can’t move, or that decide other dates
export const DATES = [
  ['Early January 2027', 'Apply to Quartet’s Express fund (up to £5,000) and Awards for All (up to £20,000).', 'phase1'],
  ['22 January', 'Last sensible day for a planning application, if the council says the Pop-up needs one.', 'phase1'],
  ['End of February', 'Finish trimming before birds nest, roughly March to August. Cut willow and hazel by now.', 'phase1'],
  ['8 March', 'First form for Bristol’s local infrastructure fund.', 'phase1'],
  ['Mid-April to end of June', 'The only time for the newt DNA test. Book it in January.', 'growth'],
  ['3 April', 'The Pop-up opens.', 'phase1'],
  ['May', 'Awards for All could have decided by now. Work days start.', 'growth'],
  ['May', 'Send the willow wall’s soil samples off, and agree with the ecologist where soil can be taken.', 'growth'],
  ['Mid-June', 'Last sensible day to apply for the sauna that stays, if the Pop-up’s permission doesn’t cover it.', 'growth'],
  ['By the end of June', 'The newt result is in. It shapes the Vision’s application, not this summer’s work.', 'growth'],
  ['6 September', 'Full proposal for the local infrastructure fund. It decides in the winter.', 'growth'],
  ['October', 'Launch.', 'growth'],
  ['November to March', 'The only time to plant bare-root hedges and shrubs.', 'phase2'],
  ['Winter 2027 to 2028', 'Planning application, with the ecologist’s report and the newt result.', 'phase2'],
  ['Summer 2028', 'First digging for the Vision, if permission and any newt licence are in place.', 'phase2']
];
