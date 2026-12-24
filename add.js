// The Add list: everything in the library by section, with a search, and your own model from a file. index.html puts what is chosen on the map.
import {sidePanel, phone} from './panels.js?v=2';

// Every kind has its place here, in the order it is listed. One that is missing shows under Other
const SECTIONS = {
  'Sauna & bathing': 'trailer barrel barrel_sauna sauna_blue sauna_black plunge plunge_round hottub hottub_wood shower shower_hot bucket_shower steps firepit',
  'Decking & paths': 'deck boardwalk rug',
  'Seating': 'bench log_bench log_seat reserve_log chair cafe_set table lowtable beanbag parasol',
  'Indoors & cosy': 'pallet_sofa armchair floor_cushion banquette long_table stool shoe_bench tea_table tea_bar rug_kilim rug_berber floor_lamp pendant_lamp lantern_set plant_pot hanging_plant bookcase crate_shelf blanket_basket mirror_stand wall_art bunting welcome_board checkin_desk basic_desk lockers robe_rail changing_canvas changing_area',
  'Lighting & signs': 'lights festoon festoon_bay festoon_post festoon_rail hooded_light sign wall_sign signpost infoboard menu_board reserve_board discovery_wall trail_post',
  'Structures': 'changing changing3 snug eco_stall_taco plant_stall volunteer_base compost_loo woodstore log_stack willow_arch woven_screen wall_canvas peg_rail bin',
  'Noise screens': 'fence2 fence3 reclaimed logwall earthwall earthcurve willowchip willowwall gabion strawwall bund hurdle hedgerow trickle',
  'Vehicles': 'car van coffee_truck taco_trailer bikerack bike',
  'Nature': 'planter tree wild_meadow wild_sedge wild_dogwood wild_bush wild_hazel habitat_pile bug_hotel dead_hedge hedgehog_home bird_box bat_box slowworm_bank',
  'People & zones': 'person person_host person_seated person_lite person_seated_lite marker'
};
const LASTS = 'It stays until you close the page, but isn’t saved with the layout.';

// add(kind) and own(file) put something on the map. own throws if the file can't be read
export function initAdd({LIB, add, own}) {
  const $ = id => document.getElementById(id), sections = Object.entries(SECTIONS).map(([name, kinds]) => [name, kinds.split(' ').filter(k => LIB[k])]);
  const listed = new Set(sections.flatMap(([, kinds]) => kinds)), rest = Object.keys(LIB).filter(k => !listed.has(k)); if (rest.length) sections.push(['Other', rest]);
  const {el, toggle} = sidePanel({
    id: 'lib', title: 'Add an object', left: true, btn: $('libtoggle'),
    under: '<label class="search"><svg><use href="#i-search"/></svg><input id="libq" type="search" placeholder="Search" autocomplete="off" aria-label="Search objects"></label><p id="libnone" hidden>Nothing matches that.</p>',
    html: sections.map(([name, kinds]) => `<details class="cat" data-cat="${name}"><summary><span>${name}</span><i></i></summary>${kinds.map(k => `<button data-k="${k}">${LIB[k].n}<span>${LIB[k].s}</span></button>`).join('')}</details>`).join('')
      + `<label id="own">Your own model (.glb)<small>${LASTS}</small><input type="file" id="glb" accept=".glb,.gltf"></label>`,
    change: on => { if (on) { if (!phone.matches) q.focus(); } else { q.value = ''; search(); for (const c of cats) c.open = false; } }
  });

  const q = $('libq'), cats = [...el.querySelectorAll('.cat')]; let were = null;   // the sections that were open before the search
  function search() {
    const t = q.value.trim().toLowerCase(); let any = false; if (t) were ??= new Set(cats.filter(c => c.open));
    for (const c of cats) {
      const all = c.dataset.cat.toLowerCase().includes(t); let n = 0;   // a section's name finds all that is in it
      for (const b of c.querySelectorAll('button')) { b.hidden = !all && !b.textContent.toLowerCase().includes(t); if (!b.hidden) n++; }
      c.querySelector('i').textContent = n; c.hidden = !n; if (n) any = true;
      if (were) c.open = !!t || were.has(c);   // a search opens what matches, and clearing it folds that away again
    }
    if (!t) were = null; $('libnone').hidden = any;
  }
  q.addEventListener('input', search); search();

  // On a phone the list gets out of the way once something has been added
  const done = () => { if (phone.matches) toggle(false); };
  el.addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) { add(b.dataset.k); done(); } });
  $('glb').addEventListener('change', async e => {
    const box = e.target, says = box.previousElementSibling, file = box.files[0]; if (!file) return;
    says.className = ''; says.textContent = 'Opening it…';
    try { await own(file); says.textContent = LASTS; done(); }
    catch (err) { console.warn('Your own model did not open', err); says.className = 'bad'; says.textContent = 'That file didn’t open. It has to be a .glb, or a .gltf with everything in the one file.'; }
    box.value = '';   // so that the same file can be chosen again
  });

  // On a phone held upright it is a sheet: a tap beside it closes it, and so does pulling its heading down
  $('scrim').addEventListener('click', () => toggle(false));
  const head = el.querySelector('header'); let from = null;
  head.addEventListener('pointerdown', e => { from = phone.matches && !e.target.closest('input, button') ? e.clientY : null; });
  head.addEventListener('pointermove', e => { if (from !== null && e.clientY - from > 50) { from = null; toggle(false); } });
  addEventListener('pointerup', () => { from = null; });
}
