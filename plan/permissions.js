// What the law asks for in each phase, what is only sensible and what can wait, and the grants that could pay for it. plan.js and finance.js draw these.
// Checked against the linked pages on 22 December 2026. This is research, not legal advice: `ask` says who has the last word.
// Each row: what, why, who can do it free or what it costs, who confirms it, a source as [name, address].
export const LEVELS = {must: ['Must do', 'The law asks for these, or the site can’t open without them.'], wise: ['Sensible', 'No law asks for these here, but they prevent the likely problems.'], skip: ['Can skip', 'Not needed for this phase as it is drawn now.']};
const CLASSB = ['28-day rule', 'https://legislation.gov.uk/uksi/2015/596/schedule/2/part/4/crossheading/class-b-temporary-use-of-land?view=plain'];
const FEES = ['Fees from 8 December 2026', 'https://assets.publishing.service.gov.uk/media/6af1a985bdaa07fdf9470e18/Planning_fees_national_increases_from_8_December_2026.pdf'];
const SPECIES = ['Protected species advice', 'https://www.gov.uk/guidance/protected-species-and-development-advice-for-local-planning-authorities'];
const EL = ['Employers’ liability', 'https://www.gov.uk/employers-liability-insurance'];
const FIRE = ['Fire safety in small premises', 'https://www.gov.uk/government/publications/making-your-small-non-domestic-premises-safe-from-fire/a-guide-to-making-your-small-non-domestic-premises-safe-from-fire-accesible'];
const HSE = ['HSE on volunteers', 'https://www.hse.gov.uk/voluntary/employer/health-and-safety-law.htm'];
const CDM = ['HSE on clients’ duties', 'https://hse.gov.uk/construction/cdm/2015/commercial-clients.htm'];
const EXEMPT = ['Exempt buildings', 'https://www.legislation.gov.uk/uksi/2010/2214/schedule/2'];
const SMOKE = ['Bristol smoke control', 'https://www.bristol.gov.uk/residents/pests-pollution-noise-and-food/air-quality-and-pollution/smoke-control'];
const LEASE = ['News report, 2014', 'https://www.bristol-business.net/?p=17385'];
const LIGHT = ['Bats and planning', 'https://www.gov.uk/guidance/bats-advice-for-making-planning-decisions'];
const SAUNA = ['British Sauna Society', 'https://discuss.britishsaunasociety.org.uk/t/faq-where-to-start-setting-up-as-a-sauna-operator-in-the-uk/89'];
const need = (what, why, free, ask = '', source = null) => ({what, why, free, ask, source});

export const NEEDS = {
  phase1: {
    must: [
      need('The Trust’s written agreement', 'It reportedly holds the site on an 848-year lease, so its own lease has to allow a sauna too.', 'Free', 'The Trust', LEASE),
      need('The council’s answer on planning', 'The 28-day rule leaves out land within the grounds of a building, and the saunas stand in the shed’s yard. If it says permission is needed, a temporary one could cover Growth too.', 'Asking Planning Aid is free. An application is £732', 'The council', CLASSB),
      need('Employers’ liability cover of at least £5 million', 'It is compulsory as soon as one person is paid, unless the hire company employs them.', 'In the insurance line. It may cost less on the Trust’s policy', 'The insurer', EL),
      need('Risk assessment for guests, staff and volunteers', 'Volunteers doing the same work as staff need the same protection.', 'Free: we write it', 'The insurer', HSE),
      need('Written fire risk assessment', 'A small, simple site can do its own.', 'Free: we write it', 'The insurer', FIRE),
      need('No harm to newts, bats, slow worms or nests', 'This is the law whether or not planning is needed. Nothing is dug and no scrub is cleared.', 'Free: a walk round with one of the Trust’s ecologists', 'The Trust', SPECIES),
      need('First aid cover', 'An employer has to provide enough for the work and the risks.', 'About £190 for one course and fire training')],
    wise: [
      need('Public liability cover', 'No law asks for it, but the Trust and the hire company almost certainly will. £5 million is common.', 'In the insurance line', 'The insurer', SAUNA),
      need('Smoke check on the hired stoves', 'All of Bristol is a smoke control area. The rules are about chimneys on buildings, so ask how they treat a trailer. An open fire bowl is allowed.', 'Free', 'The council', SMOKE),
      need('Carbon monoxide alarms and a person always on duty', 'Wood stoves in small closed rooms.', 'About £40', 'The hire company', null)],
    skip: [
      need('Paid ecology surveys', 'Not needed if the ecologist agrees that nothing on hard ground can harm wildlife.', 'Saves £750 to £1,200 plus VAT'),
      need('A planning consultant', 'This model and a volunteer planner’s advice should be enough for four weekends.', 'Saves £1,000 or more'),
      need('Building regulations', 'Nothing is built to stay, and structures up for 28 days or less are exempt.', '', '', EXEMPT),
      need('Martyn’s Law', 'It starts at 200 people on site at once.', '', '', ['Home Office factsheet', 'https://gov.uk/government/publications/terrorism-protection-of-premises-act-2025-factsheets/terrorism-protection-of-premises-act-2025-overarching-factsheet'])]
  },
  growth: {
    must: [
      need('Planning permission for a sauna that stays', 'Wheels don’t exempt it. Ask for a temporary permission for up to five years that covers the Pop-up and Growth together, so there is one fee.', 'Paid once, in the Pop-up', 'The council', FEES),
      need('A written licence or short lease', 'The Trust has to take competent advice before it grants a lease. Grants for building work often want five years.', 'Free if the Trust’s own adviser does it', 'The Trust', ['Charity Commission', 'https://www.gov.uk/government/publications/sales-leases-transfers-or-mortgages-what-trustees-need-to-know-about-disposing-of-charity-land-cc28/selling-leasing-or-otherwise-disposing-of-charity-land-in-england-and-wales']),
      need('A plan for building work with volunteers', 'Construction safety rules cover small jobs too. Someone is named to run it, with a short written plan before work starts.', 'Free: we write it', '', CDM),
      need('Agreement before any soil is taken', 'The willow wall uses about 10 m³ from the site. Newts and slow worms are protected, and moving soil can count as waste work if it isn’t clean. Bomb rubble is reported under the reserve, so it is tested first.', 'Free to ask. Tests are in the willow wall line', 'The Trust and the council', ['Reusing soil', 'https://www.jbaconsulting.com/2022/05/24/duty-of-care-and-earthworks-projects/']),
      need('Employers’ liability, fire and risk assessments', 'The same as the Pop-up, updated for stoves of our own and the building days.', 'In the yearly running costs', 'The insurer', EL),
      need('A stove that meets the smoke rules', 'In a fixed sauna, wood may need a stove on Defra’s exempt list. Few sauna stoves are likely to be on it, so ask before buying.', 'Free to ask', 'The council', SMOKE),
      need('Evening opening in the planning application', 'Sessions end at 9 pm on six days a week, and staff leave about 10:15. The council will look at lamps, noise and traffic, so the hours have to be in it.', 'Free to include', 'The council', LIGHT),
      need('Food registration', 'For regular teas or a stall, 28 days before it opens.', 'Free', 'The council', ['Food business registration', 'https://gov.uk/guidance/food-business-registration'])],
    wise: [
      need('A bat check before evening sessions start', 'From October to March every evening session is in the dark, and horseshoe bats avoid light. The Trust’s ecologist can say which lamps to keep off, above all by the railway trees.', 'Free if the Trust’s ecologist does it', 'The Trust', LIGHT),
      need('A newt DNA test in spring 2027', 'The Vision’s application needs it, and it can only be done from mid-April to the end of June. A missed spring costs a year.', 'About £450, or free if the Trust has a licensed surveyor', 'The Trust', SPECIES),
      need('Certificates from the visiting sauna owners', 'They insure and run their own saunas. Ask each for its public liability certificate and risk assessment before it comes.', 'Free', 'The insurer'),
      need('A separate not-for-profit to run it', 'A charity’s tax-free side trading stops at £80,000 a year, and Growth’s sales come to more than that, and to more than the £90,000 where VAT starts. It would also be the group that applies for grants.', '', 'An accountant', ['Charities and trading', 'https://gov.uk/guidance/charities-and-trading']),
      need('Two trained first aiders and a work-day leader', 'So a volunteer day never depends on one person.', 'About £320')],
    skip: [
      need('A full ecology report', 'Everything stands on the ground, and the Trust’s ecologist can agree it, unless the council asks for more. Taking soil for the willow wall could change that, so ask about it first.', 'Saves £750 to £1,200 plus VAT', 'The council', SPECIES),
      need('Building regulations for the sauna', 'A single-storey building under 15 m² with nobody sleeping in it is normally exempt. A qualified fitter still fits the stove.', '', 'Building control', EXEMPT),
      need('Biodiversity net gain', 'Temporary permissions of up to five years are exempt if no priority habitat is affected.', '', 'The council', ['Planning Portal', 'https://blog.planningportal.co.uk/2026/07/24/changes-to-biodiversity-net-gain-exemptions-in-2026/'])]
  },
  phase2: {
    must: [
      need('Full planning permission', 'Lasting buildings, trenches and a soil wall. The council’s fee can’t be waived, but a grant can pay it.', 'About £760, then about £450 to sign off the conditions', 'The council', FEES),
      need('Evening opening in the planning application', 'Sessions end at 9 pm on six days a week. The bat survey has to cover lamps used that late, and the council can limit the hours.', 'Bat survey is in the ecology line', 'The council', LIGHT),
      need('Ecology surveys and report', 'The council normally can’t decide without them, near a pond with newt records. The surveyor has to be qualified and licensed.', 'Free only if the Trust has the right person. Otherwise about £3,300 with VAT', 'The council', SPECIES),
      need('A newt licence, if any work could harm them', 'Digging within 250 m of the pond is the risk. Keeping off that ground can avoid it.', 'Part of the ecology line', 'Natural England', ['Newt guidance', 'https://www.gov.uk/guidance/great-crested-newts-surveys-and-mitigation-for-development-projects']),
      need('Building control for drains, toilets and wiring', 'It is a fixed fee that can’t be donated. The Snug is 21.6 m², so it is probably exempt itself.', 'About £600, a guess', 'Building control', EXEMPT),
      need('An asbestos test of the shed’s roof', 'The sheets look like fibre cement, which often contains asbestos in buildings from before 2000. Test them before the solar panels go on. If they do contain it, the panels need another place or a new roof.', 'In the solar line', 'A surveyor', ['HSE on asbestos', 'https://www.hse.gov.uk/asbestos/']),
      need('Named site safety roles', 'With several trades, a principal designer and principal contractor are needed. Above 500 person-days HSE has to be told. The volunteers alone come to about 410, at four hours each.', 'A volunteer with the right skills can do it', '', CDM),
      need('Water safety for the hot tub', 'Legionella has to be assessed, and the water treated and tested.', 'In the yearly running costs', '', ['HSE on spa pools', 'https://hse.gov.uk/legionnaires/spa-pools.htm']),
      need('Stoves that meet the smoke rules', 'Three saunas, the Snug and the hot tub all burn wood in a smoke control area.', 'Free to ask', 'The council', SMOKE)],
    wise: [
      need('A separate not-for-profit to run it', 'A charity’s tax-free side trading stops at £80,000 a year, and the Vision sells more than that.', '', 'An accountant', ['Charities and trading', 'https://gov.uk/guidance/charities-and-trading']),
      need('Donated drawings and engineering', 'An architect, planner or engineer can give time. Their work still has to meet the same standard.', '£1,000 is allowed in case'),
      need('A defibrillator', 'Heat and cold water strain the heart.', 'Often grant funded')],
    skip: [
      need('Separate permission for the solar panels', 'Panels on a roof like this are normally allowed if they stay 1 m from its edges and within 20 cm of its surface, and these do. Put them in the main application anyway.', '', 'The council', ['Planning Portal', 'https://www.planningportal.co.uk/permission/common-projects/solar-panels-non-domestic/planning-permission-solar-panels-mounted-on-a-non-domestic-building']),
      need('Martyn’s Law', 'It starts at 200 people on site at once.', '')]
  }
};

// Grants are never counted in the sums: none has been applied for. [name, how much, what for, when, the catch, address, phases]
export const GRANTS = [
  ['Quartet Express', 'up to £5,000', 'Insurance, training, safety kit and materials', 'Any time. Allow 8 to 12 weeks', 'Favours people on low incomes, so it needs free or cheap places. It won’t fund raising money for others', 'https://quartetcf.org.uk/grants/express-grant-programme/', ['phase1', 'growth']],
  ['National Lottery Awards for All', '£300 to £20,000', 'Community build days, equipment, training and running costs', 'Any time. Allow 16 weeks', 'Not for profit-making or fundraising, or anything already bought. Needs a five-year lease or a letter from the owner for building work', 'https://tnlcommunityfund.org.uk/funding/programmes/national-lottery-awards-for-all-england', ['growth']],
  ['Sport England Movement Fund', '£300 to £15,000, or half of a crowdfunder', 'Walks, outdoor activity and small facilities', 'Any time', 'Saunas aren’t mentioned, so ring 0345 8508 508 first', 'https://www.sportengland.org/movementfund', ['growth']],
  ['Bristol’s local infrastructure fund', 'no fixed limit', 'Lasting things the public can use', 'First form by 8 March 2027', 'A councillor has to back it. Not for running costs. £50,000 or more needs a lease of ten years', 'https://www.bristol.gov.uk/residents/people-and-communities/area-committee-local-funding/funding-for-local-projects', ['phase2']],
  ['National Lottery Heritage Fund', '£10,000 to £250,000', 'Habitats, surveys as part of a project, learning and volunteering', 'No deadline. Allow 8 weeks once complete', 'For nature, not the saunas. Best led by the Trust', 'https://www.heritagefund.org.uk/node/143931', ['phase2']],
  ['Crowdfunding with a matched loan', 'Bristol Community Sauna has raised about £42,700', 'Saunas and tubs', 'Any time', 'The match was a loan, so it is paid back', 'https://www.crowdfunder.co.uk/p/bristol-community-sauna-expansion', ['growth', 'phase2']]
];
