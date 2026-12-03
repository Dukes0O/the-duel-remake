import {TOWN_ASK_WORDS} from './content/wall-town-asks.js';
import {applyTownAsk, townAskInteraction, townAskWords} from './wall-town-asks-rule.js';
import {TOWN_SHOPS, TOWN_TRADE_CUES, TOWN_HEARD} from './content/wall-town-trade.js';
import {TOWN_GOODS, TOWN_FOODS, PACK_GOODS, homeBasketCount, packTownBasket, returnTownBasket} from './wall-town-trade-record.js';
import {townAction, townPriceMultiplier, readableTown} from './wall-town-notice-rule.js';
import {buildInLand, gateOf, pieceInLand, upgradeHome} from './home-rule.js';
import {HOME_BUILDS, layInterval} from './content/home-ground.js';
import {WALL_TOWN_SAVE_VERSION} from './wall-town-kept-record.js';
import {DARK_START} from './day-rule.js';
import {makeRng} from '../../rng.js';

const near = (a, b) => a && b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity;
const point = (town, at, rise = 0) => ({x: town.origin.x + at[0], z: town.origin.z + at[1], y: town.floor + rise});
const friendly = word => ['Friendly', 'Sworn'].includes(word);
export const townBasketWords = basket => Object.entries(basket).filter(([, n]) => n > 0)
  .map(([id, n]) => `${n} ${TOWN_GOODS[id]}`).join(', ') || 'empty';
export function townTradePrice(base, word, lamps, want = false, selling = false) {
  const multiplier = townPriceMultiplier(word, lamps);
  if (multiplier === null) return null;
  const value = base * multiplier * (want ? 2 : 1);
  return selling ? Math.floor(value) : Math.ceil(value);
}
export function townShopStock(shop, record, home, seed) {
  const t = record.trade, word = record.visits;
  return Object.keys(shop.sells).filter(id => {
    if (id === 'armband' && !friendly(record.marketWord)) return false;
    if (id === 'ownEggs') return (home?.rats?.eggs ?? 0) > 0;
    if (id === 'panels') return t.magpie.panels > 0;
    if (id === 'timber') return !t.stock.timber && makeRng((seed ^ Math.imul(word, 0x74696d)) >>> 0).int(0, 1) === 1;
    return true;
  });
}
const worth = id => TOWN_FOODS.includes(id) ? 20 :
  ({eggs: 3, darkEggs: 4, spinach: 2, carrots: 2, beans: 2, metal: 2, tyres: 2, timber: 12,
    ...Object.assign({}, ...TOWN_SHOPS.map(shop => shop.sells))})[id] ?? 1;
export const townCanUseYard = record => record?.trade?.asks['ma-clutch'] === 'done';
export function townAskReady(id, record) {
  const t = record.trade;
  if (t.asks[id] === 'offered') return true;
  if (t.asks[id]) return false;
  return id === 'ma-clutch' ? t.eggSales >= 2 : id === 'jinx' ? t.heard.includes('kind-child') :
    id === 'chain' && t.tagReturns >= 3 && !t.tagMissed;
}
export function townFirecrackerTargets(people, at) {
  return people.filter(p => near(p.position ?? p.target, at) <= 30).map(p => p.id);
}
export function stepTownFirecrackers(previous, people, dt) {
  if (!previous) return null;
  const left = previous.left - Math.max(0, dt);
  return left > 0 ? {...previous, left} : null;
}

// One visit's trade UI and rules. Produces choices; never mutates its world or view.
export function stepWallTownTrade(previous = {}, visit, context, dt, record) {
  const {world, view, townPeople = []} = context, town = view.wallTown;
  const state = {...previous, dress: null, held: !!view.interact, timers: {...previous.timers},
    draw: stepTownFirecrackers(previous.draw, townPeople, dt)};
  const feet = view.onFoot && view.fighter?.position, part = view.partOfDay ?? 'day';
  const inside = visit.notice?.inside;
  const waitingForV4 = world.open.wallTown?.version === 3;
  let home = world.open.home, basket = {...(record?.version >= 2 ? record.trade.basket : previous.basket ?? {})};
  if (!waitingForV4 && inside && !previous.inside && previous.basket && !Object.values(basket).some(n => n > 0)) basket = {...previous.basket};
  // Before the first visit, packing reserves goods; entering commits it once.
  const firstBasket = !world.open.wallTown?.trade || waitingForV4;
  if (waitingForV4 && previous.basket && home) {
    // Treat packing as a reservation until this old record is migrated on entry.
    for (const id of PACK_GOODS) {
      const saved = basket[id] ?? 0;
      const delta = Math.min((previous.basket[id] ?? saved) - saved, homeBasketCount(home, id));
      if (!delta) continue;
      const packed = packTownBasket(upgradeHome(home), basket, id, delta);
      home = packed.home;
      basket = packed.basket;
    }
  }
  if (firstBasket && !waitingForV4 && home) for (const [id, n] of Object.entries(previous.basket ?? {})) if (n > 0 && PACK_GOODS.includes(id)) {
    const amount = Math.min(n, homeBasketCount(home, id));
    const packed = packTownBasket(upgradeHome(home), {}, id, amount);
    home = packed.home;
    if (amount < n) basket[id] = amount;
  }
  if (visit.tagBought) { basket.scrap -= 2; delete visit.tagBought; }
  if (visit.returnedOwnedTag) { basket.tag = Math.max(0, (basket.tag ?? 0) - 1); delete visit.returnedOwnedTag; }
  const choices = [], events = [], requests = [];
  const cue = key => events.push({type: 'homeCue', cue: TOWN_TRADE_CUES[key]});
  const say = (person, text, id) => requests.push({type: 'say', speaker: person, text, lineId: 'wall/' + id});
  const talk = (kind, person, words, options) => {
    state.menu = {kind, person, scene: 'ratchet/trade/' + kind};
    requests.push({type: 'talk', id: state.menu.scene, person, speaker: person, scene: {
      lines: words ? [{speaker: person, words}] : [], thoughts: kind.startsWith('shop/') ? ['Your basket: ' + townBasketWords(basket) + '.'] : [], choices: options}});
  };
  const gate = home && gateOf(home), atHome = feet && gate && near(feet, pieceInLand(gate)) <= 3;
  const offeredGift = () => {
    const unclaimed = id => !t?.heard.includes('gift/' + id) && !pendingGifts.includes(id) && !basket[id] &&
      !next?.kept?.dresses.includes(id);
    const wreck = home?.loot?.find(row => row.kind === 'bike' && near(feet, row.position) <= 2);
    if (wreck && unclaimed('jacket')) return {id: 'jacket', person: 'you', words: 'Take the jacket from the wrecked bike.'};
    const tally = [...townPeople, ...(view.people ?? [])].find(person => person.id === 'tally');
    if (unclaimed('tag') && friendly(world.ledger.words.tally ?? world.ledger.words.traders) &&
        near(feet, tally?.position) <= 3) return {id: 'tag', person: 'tally', words: 'Accept Tally’s trader tag.'};
    return null;
  };
  const tap = feet && view.interact && !previous.held && !view.homeTalking && !visit.escort;
  const next = record?.version === WALL_TOWN_SAVE_VERSION && readableTown(record) ? structuredClone(record) : null;
  let homeBasketAction = false;
  // An old record that waits for his next visit still knows which rides he owns: reading them writes nothing.
  const rides = (next ?? (record?.version >= 2 && readableTown(record) ? record : null))?.trade.rides;
  const t = next?.trade;
  if (t) t.basket = basket;
  const asks = next?.asks;
  const freshWords = id => {
    if (!id || asks.said.includes(id)) return '';
    asks.said.push(id);
    return townAskWords(id);
  };
  const sayAsk = (person, id) => {
    const words = freshWords(id);
    if (words) say(person, words, 'asks/' + id);
  };
  const nearPerson = person => {
    if (!feet) return false;
    if (person === 'desk') {
      const room = inside && town.roomAt(feet);
      return room?.id === 'ratchet/sump-shack' && near(feet, point(town, [room.at[0], room.at[1] - 1.55])) < 2.2;
    }
    const actor = [...townPeople, ...(view.people ?? [])].find(row => row.id === person && row.task !== 'sleep');
    const at = actor?.position ?? actor?.target;
    if (!at || Math.abs(feet.y - at.y) >= 2 || near(feet, at) >= 3) return false;
    return person === 'finch' ? !inside && home?.folk?.some(row => row.id === 'finch' && row.arrived) &&
      home.builds.some(row => row.kind === 'tower' && row.stage === 4 && near(feet, buildInLand(row)) <= 5) : inside;
  };
  const askInteraction = person => asks && nearPerson(person) ? townAskInteraction(next, visit, context, person, home) : null;
  const askPeople = ['desk', 'finch', 'dunk', 'spanner', 'bonnet-bill', 'tappet', 'lug', 'magpie', 'nan-sprocket', 'ma-clutch', 'sump'];
  const openNewAsk = (only = null) => {
    for (const person of only ? [only] : askPeople) {
      const offer = askInteraction(person);
      if (!offer) continue;
      if (offer.ask && !asks.progress[person]) { asks.progress[person] = 'offered'; cue('offered'); }
      if (offer.line && !['dunk-day', 'bill-greet'].includes(offer.line)) asks.said.push(offer.line);
      talk('people-ask/' + person, person === 'desk' ? 'you' : person, townAskWords(offer.line), offer.options);
      return true;
    }
    return false;
  };
  const usable = inside && !!next;
  const pendingGifts = [...(previous.pendingGifts ?? [])];
  state.pendingGifts = pendingGifts;
  if (t && pendingGifts.length) {
    for (const id of pendingGifts.splice(0)) if (!t.heard.includes('gift/' + id)) {
      t.heard.push('gift/' + id);
      basket[id] = Math.max(1, basket[id] ?? 0);
    }
  }
  if (t) for (const e of view.jobEvents ?? []) {
    if (e.type === 'wallTownWant' && Object.hasOwn(TOWN_GOODS, e.goods) && Number.isSafeInteger(e.amount) && e.amount >= 0)
      t.shortages[e.goods] = e.amount;
    if (e.type === 'wallTownOwnGoods' && ['eggs', 'panels'].includes(e.goods) && Number.isSafeInteger(e.amount) && e.amount >= 0)
      t.magpie[e.goods] = e.amount;
  }
  const fair = person => {
    const out = townAction(next, {kind: 'fair-trade', person}, world.ledger.words);
    next.trades = out.record.trades; next.memories = out.record.memories;
    choices.push(...(out.wordEffects.length ? [{id: 'wall/word/' + next.trades, effects: out.wordEffects}] : []));
    // Preserve a friendship when somebody buys another pie.
    if (record.memories[person]?.word === 'A friend') next.memories[person] = record.memories[person];
  };
  const mark = id => choices.push({id: 'wall/' + id, effects: [{type: 'mark', id: 'wall/' + id}]});
  const done = id => {
    t.asks[id] = 'done'; next.memories[id] = {word: 'A friend'}; cue('done'); mark('ask/' + id);
    if (id === 'ma-clutch') choices.push({id: 'wall/ma-clutch/word', effects: [{type: 'word', person: 'ratchet-market', by: 1}]});
    if (id === 'jinx') sayAsk('jinx', 'jinx-done');
  };
  if (t && home?.rats) t.magpie.eggs = home.rats.eggs;
  if (t && t.stockVisit !== next.visits) { t.stockVisit = next.visits; t.stock = {}; }
  const shopOpen = shop => usable && (part === 'day' || part === 'dawn' || part === 'dusk' && shop.id !== 'outside') &&
    !(next.lamps >= 3 && shop.id === 'outside') && !(next.lamps >= 2 && (view.daySeconds ?? 0) >= 780 && ['parts', 'dough'].includes(shop.id)) &&
    (!shop.friendly || friendly(world.ledger.words[shop.group])) && townPriceMultiplier(world.ledger.words[shop.group], next.lamps) !== null &&
    (visit.tag || visit.notice?.worn === 'jacket' || visit.notice?.worn === 'apron' || friendly(world.ledger.words['ratchet-market']));
  const shopAt = shop => near(feet, point(town, shop.at)) <= 3 && Math.abs(feet.y - town.floor) < 2.5;
  const equipped = id => (id === 'tag' ? visit.tag?.owned : id === (state.dress ?? visit.notice?.worn)) && (basket[id] ?? 0) <= 1;
  const sellingBase = (shop, id) => shop.buys !== 'anything' ? shop.buys[id] :
    TOWN_FOODS.includes(id) ? 10 : worth(id) / (asks.magpieAlly && ['panels', 'ownEggs'].includes(id) ? 1 : 2);
  const menuShop = shop => {
    const word = world.ledger.words[shop.group];
    const options = [];
    const stock = townShopStock(shop, {...next, marketWord: world.ledger.words['ratchet-market']}, home, world.seed);
    for (const id of stock) {
      const price = id === 'song' ? 2 : townTradePrice(shop.sells[id], word, next.lamps, !!t.shortages[id]);
      if (basket.scrap >= price && (id !== 'hens' || basket.pie >= 1)) options.push({id: 'buy/' + id,
        words: `Buy ${TOWN_GOODS[id]}: ${price} scrap${id === 'hens' ? ' and a pie' : ''}.`});
    }
    for (const [id, n] of Object.entries(basket)) if (n > 0 && id !== 'scrap' && !equipped(id) &&
        (shop.buys === 'anything' || Object.hasOwn(shop.buys, id))) {
      const base = sellingBase(shop, id);
      const price = townTradePrice(base, word, next.lamps, !!t.shortages[id], true);
      options.push({id: 'sell/' + id, words: `Sell one ${TOWN_GOODS[id]}: ${price} scrap.`});
    }
    if (askInteraction(shop.person)) options.push({id: 'chat', words: 'Talk to ' + ({'ma-clutch': 'Ma Clutch', tappet: 'Tappet', magpie: 'Magpie'}[shop.person] ?? 'the seller') + '.'});
    if (shop.id === 'flat-tyre' && townAskReady('ma-clutch', next)) options.push({id: 'ask', words: 'Listen to Ma Clutch.'});
    if (shop.id === 'flat-tyre' && t.asks['ma-clutch'] === 'accepted' && (basket.eggs ?? 0) + (basket.darkEggs ?? 0) >= 12)
      options.push({id: 'dozen', words: 'Hand over a dozen eggs.'});
    if (shop.id === 'flat-tyre' && (t.secondTag && visit.tag || t.asks['ma-clutch'] === 'done')) options.push({id: 'loft', words: "Stay the night in the bar's loft."});
    options.push({id: 'leave', words: 'Leave.'});
    const words = shop.id === 'flat-tyre' && (basket.eggs || basket.darkEggs) ? freshWords('ma-eggs') :
      !next.memories[shop.person] ? TOWN_ASK_WORDS[shop.id === 'flat-tyre' ? 'ma-greet' : shop.id === 'magpie' ? 'magpie-greet' : ''] : '';
    talk('shop/' + shop.id, shop.person, words || 'Your basket: ' + townBasketWords(basket) + '.', options);
  };
  const packMenu = () => talk('pack', 'you', 'Your basket: ' + townBasketWords(basket) + '.', [
    ...PACK_GOODS.filter(id => homeBasketCount(home, id) > 0).map(id => ({id: 'pack/' + id,
      words: `Pack one ${TOWN_GOODS[id]} (${homeBasketCount(home, id)} in store).`})),
    ...(Object.values(basket).some(n => n > 0) ? [{id: 'unpack', words: 'Carry the basket back into store.'}] : []),
    ...['bike', 'buggy'].filter(id => rides?.[id] > 0).map(id => ({id: 'ride/' + id, words: 'Take your ' + TOWN_GOODS[id] + '.'})),
    {id: 'leave', words: 'Take the basket and go.'},
  ]);
  const askMenu = id => {
    if (!t.asks[id]) { t.asks[id] = 'offered'; cue('offered'); }
    const line = {'ma-clutch': 'ma-ask', jinx: 'jinx-ask', chain: 'chain-second'}[id];
    talk('ask/' + id, id, freshWords(line), [
      {id: 'accept', words: id === 'chain' ? 'Buy the second tag for five scrap.' : "I'll help."},
      {id: 'refuse', words: 'No, thank you.'}, {id: 'leave', words: 'Think about it.'},
    ]);
  };
  if (state.menu) {
    const selected = (view.jobEvents ?? []).find(e => e.type === 'talkChoice' && e.scene === state.menu.scene);
    const closed = (view.jobEvents ?? []).some(e => ['openTalkClosed', 'openTalkSkipped'].includes(e.type) && e.scene === state.menu.scene);
    if (selected) {
      const menu = state.menu, id = selected.id; state.menu = null;
      if (menu.kind.startsWith('people-ask/')) {
        const person = menu.kind.slice('people-ask/'.length);
        if (askInteraction(person)?.options.some(option => option.id === id)) {
          const result = applyTownAsk(next, person, id, context, home);
          home = result.home;
          sayAsk(person, result.line);
          if (id === 'refuse') cue('refused');
          if (result.done) cue('done');
          if (result.cue) events.push({type: 'homeCue', cue: result.cue});
          if (result.word) choices.push({id: 'wall/nan/reply', effects: [{type: 'word', person: 'ratchet-rows', by: result.word}]});
        }
      } else if (menu.kind === 'gift') {
        const gift = offeredGift();
        if (gift?.id === id) {
          if (t) t.heard.push('gift/' + id);
          else pendingGifts.push(id);
          basket[id] = 1;
          cue('pack');
        }
      } else if (menu.kind === 'pack' && atHome) {
        if (id.startsWith('pack/')) {
          const packed = packTownBasket(upgradeHome(home), basket, id.slice(5)); home = packed.home; basket = packed.basket; cue('pack'); packMenu();
          homeBasketAction = true;
        } else if (id.startsWith('ride/') && rides?.[id.slice(5)] > 0) {
          state.rideCount = (state.rideCount ?? 0) + 1; state.ride = {id: 'home/' + state.rideCount, kind: id.slice(5), at: {...feet}}; cue('purchase');
        } else if (id === 'unpack') { const out = returnTownBasket(home, basket); home = out.home; basket = out.basket; homeBasketAction = true; cue('returned'); packMenu(); }
      } else if (t && menu.kind.startsWith('ask/')) {
        const person = menu.person;
        if (id === 'refuse') { t.asks[person] = 'refused'; cue('refused'); mark('refused/' + person); }
        if (id === 'accept' && ['offered', 'accepted'].includes(t.asks[person])) {
          if (person === 'chain' && near(feet, point(town, [-39, 29])) < 8 && basket.scrap >= 5) {
            basket.scrap -= 5; t.secondTag = true; done('chain');
          } else if (person !== 'chain') t.asks[person] = 'accepted';
        }
      } else if (t && menu.kind.startsWith('shop/')) {
        const shop = TOWN_SHOPS.find(s => 'shop/' + s.id === menu.kind);
        if (shop && shopAt(shop) && shopOpen(shop)) {
          const [verb, goods] = id.split('/'), word = world.ledger.words[shop.group];
          if (verb === 'buy' && Object.hasOwn(shop.sells, goods) &&
              townShopStock(shop, {...next, marketWord: world.ledger.words['ratchet-market']}, home, world.seed).includes(goods)) {
            const price = goods === 'song' ? 2 : townTradePrice(shop.sells[goods], word, next.lamps, !!t.shortages[goods]);
            const room = goods !== 'hens' || home && home.hens.length + 2 <= home.builds.filter(b => b.kind === 'coop' && b.stage === 4).length * HOME_BUILDS.coop.hens;
            if (basket.scrap >= price && room && (goods !== 'hens' || basket.pie >= 1)) {
              basket.scrap -= price;
              if (goods === 'hens') {
                basket.pie--; home = {...home, hens: [...home.hens, ...['Neck', 'Nettle'].map(name => ({name, breed: 'naked-neck', due: layInterval('naked-neck')}))]};
              } else if (goods === 'song') { visit.extraSong = (visit.extraSong ?? 0) + 180; asks.songs++; }
              else if (goods === 'bike' || goods === 'buggy') { t.rides[goods]++; state.ride = {id: next.trades + '/' + goods, kind: goods, at: point(town, [-50, 29])}; }
              else basket[goods] = (basket[goods] ?? 0) + 1;
              if (goods === 'ownEggs') { if (home.rats.darkEggs > 0) { basket.ownEggs--; basket.darkEggs = (basket.darkEggs ?? 0) + 1; } home = {...home, rats: {...home.rats, eggs: home.rats.eggs - 1, darkEggs: Math.max(0, home.rats.darkEggs - 1)}}; }
              if (goods === 'panels') t.magpie.panels--;
              if (goods === 'tag' && t.asks.chain && t.asks.chain !== 'refused') { t.secondTag = true; done('chain'); }
              t.stock[goods] = (t.stock[goods] ?? 0) + 1; fair(shop.person); cue('purchase');
            }
          } else if (verb === 'sell' && goods !== 'scrap' && !equipped(goods) && basket[goods] > 0 && (shop.buys === 'anything' || Object.hasOwn(shop.buys, goods))) {
            const base = sellingBase(shop, goods);
            basket[goods]--; basket.scrap = (basket.scrap ?? 0) + townTradePrice(base, word, next.lamps, !!t.shortages[goods], true);
            if (t.shortages[goods]) t.shortages[goods]--;
            if (shop.id === 'magpie') {
              asks.magpieSales++;
              if (TOWN_FOODS.includes(goods)) t.foods.push(goods);
            }
            if (shop.id === 'flat-tyre' && ['eggs', 'darkEggs'].includes(goods)) {
              t.eggSales++;
              if (t.eggVisit !== next.visits) { t.eggVisit = next.visits; t.eggDelivered = 0; }
              t.eggDelivered++;
              if (!t.heard.includes('pies/' + next.visits)) t.heard.push('pies/' + next.visits);
              if (t.asks['ma-clutch'] === 'accepted' && t.eggDelivered >= 12) done('ma-clutch');
            }
            fair(shop.person); cue('sale');
          } else if (id === 'chat') openNewAsk(shop.person);
          else if (id === 'ask' && townAskReady('ma-clutch', next)) askMenu('ma-clutch');
          else if (id === 'dozen' && t.asks['ma-clutch'] === 'accepted' && (basket.eggs ?? 0) + (basket.darkEggs ?? 0) >= 12) {
            const ordinary = Math.min(12, basket.eggs ?? 0); basket.eggs = (basket.eggs ?? 0) - ordinary;
            basket.darkEggs = (basket.darkEggs ?? 0) - (12 - ordinary); done('ma-clutch');
          } else if (id === 'loft' && (t.secondTag && visit.tag || t.asks['ma-clutch'] === 'done')) {
            if (t.secondTag) { visit.tag = null; visit.admitted = false; }
            state.loft = true;
            state.waitSeconds = Math.max(0, DARK_START - (view.daySeconds ?? view.clockSec ?? DARK_START));
            requests.push({type: 'threadFootPosition', place: point(town, [160, -18], 4)});
            say('you', 'The loft is yours. The night passes at your own hearth.', 'loft'); cue('loft');
          }
          if (!state.menu && !state.loft && id !== 'leave') menuShop(shop);
        }
      } else if (t && menu.kind === 'child') {
        if (id === 'dough' && basket.dough > 0 || id === 'ride') {
          if (id === 'dough') basket.dough--;
          if (!t.heard.includes('kind-child')) { t.heard.push('kind-child'); choices.push({id: 'wall/kind-child', effects: [{type: 'word', person: 'ratchet-rows', by: 1}]}); }
          next.memories.jinx = {word: 'A friend'};
          if (!['done', 'refused'].includes(t.asks.jinx)) askMenu('jinx');
        } else if (id === 'kite' && t.kite && t.asks.jinx === 'accepted') done('jinx');
        else if (id === 'belt' && basket.fanBelt > 0 && t.asks.jinx === 'accepted') { basket.fanBelt--; t.kite = true; done('jinx'); }
      } else if (t && menu.kind === 'yard' && townCanUseYard(next) && near(feet, point(town, [163, -7])) < 3) {
        if (id === 'yard') { requests.push({type: 'threadFootPosition', place: point(town, [163, feet.z > town.origin.z - 7 ? -8.5 : -5.5])}); cue('loft'); }
      } else if (t && menu.kind === 'basket') {
        if (id === 'throw' && basket.firecrackers > 0) {
          basket.firecrackers--; const yaw = view.fighter.yaw ?? 0, at = {...feet, x: feet.x + Math.sin(yaw) * 8, z: feet.z + Math.cos(yaw) * 8};
          const roster = (context.scheduledPeople ?? townPeople).map(p => ({...p, ...(townPeople.find(live => live.id === p.id) ?? {})}));
          const ids = townFirecrackerTargets(roster, at);
          state.draw = {at, ids, people: roster.filter(p => ids.includes(p.id)), left: 20}; cue('firecrackers');
        } else if (id === 'pie' && basket.pie > 0) { basket.pie--; state.meals = (state.meals ?? 0) + 1; events.push({type: 'homeCue', cue: 'home.eat'}); }
        else if (id.startsWith('wear/') && (basket[id.slice(5)] > 0 || next.kept?.dresses.includes(id.slice(5)) || id === 'wear/own')) {
          state.dress = id.slice(5);
        }
      }
    } else if (closed) state.menu = null;
  }
  if (t && inside) {
    if (asks.magpieAlly && next.lamps > (previous.lamps ?? next.lamps))
      say('magpie', 'The lamps are going up. You should go.', 'magpie/lamps/' + next.visits);
    state.lamps = next.lamps;
    if (tap && !visit.notice?.challenge) {
      const people = townPeople.filter(person => person.task !== 'sleep' && near(feet, person.position ?? person.target) < 3);
      if (!visit.tag && !['jacket', 'apron'].includes(visit.notice?.worn)) {
        const seller = people.find(person => person.id.includes('stallholder'));
        if (seller) sayAsk(seller.id, 'stallholder');
      }
      const mother = people.find(person => person.id.includes('mother'));
      if (mother && visit.notice?.worn === 'jacket' && next.kept.taken.includes('jacket')) sayAsk(mother.id, 'mother');
      const child = people.find(person => person.id === 'jinx');
      if (child && visit.notice?.people?.jinx?.step > 0) sayAsk(child.id, 'jinx-turn');
    }
    if (visit.returnedBorrowedTag && t.lastTagReturn !== next.visits) { t.tagReturns++; t.lastTagReturn = next.visits; }
    delete visit.returnedBorrowedTag;
    if (visit.notice?.inside === false && previous.inside && previous.borrowedTag) t.tagMissed = true;
    if (part === 'dusk' && t.heard.includes('pies/' + next.visits) && !t.heard.includes('pies-said/' + next.visits) && near(feet, point(town, [160, -18])) < 8) {
      t.heard.push('pies-said/' + next.visits); say('ma-clutch', 'Those eggs you sold me are in the pies this evening.', 'pies/' + next.visits); cue('heard');
    }
    const listens = TOWN_HEARD;
    let spoken = false;
    for (const line of listens) {
      const applies = !t.heard.includes(line.id) && near(feet, point(town, line.at)) <= 5 && Math.abs(feet.y - town.floor) < 2 &&
        (line.needs !== 'won' || home?.raids.won > 0) && (line.needs !== 'day' || ['day', 'dawn'].includes(part)) &&
        (line.person !== 'sump' || (view.daySeconds ?? 0) < 9 * 60);
      state.timers[line.id] = applies ? (state.timers[line.id] ?? 0) + dt : 0;
      if (!spoken && state.timers[line.id] >= 3 && !view.homeTalking && !state.menu && !visit.talk && !visit.notice?.challenge) {
        t.heard.push(line.id); spoken = true; say(line.person, line.words, 'heard/' + line.id); cue('heard'); mark('heard/' + line.id.replaceAll(' ', '-').replaceAll("'", ''));
        if (line.id === 'ride') t.earlyRaid = true;
      }
    }
    if (t.asks.jinx === 'accepted' && feet && near(feet, point(town, [54, 47])) < 6 && feet.y >= town.floor + 3.5 && !t.kite) { t.kite = true; cue('kite'); say('you', 'You have the kite. Bring it back.', 'kite/found'); }
    if (t.asks.jinx === 'done') {
      const guard = townPeople.find(p => (p.id === 'sump' || p.id.includes('guard')) && near(p.position ?? p.target, feet) < 12);
      if (guard && state.warned !== guard.id) { state.warned = guard.id; cue('whistle'); if (guard.id === 'sump') cue('whistle'); say('jinx', guard.id === 'sump' ? 'Two whistles.' : 'One whistle.', 'whistle/' + guard.id); }
      if (!guard) state.warned = null;
    }
  }
  const atShop = usable && feet && TOWN_SHOPS.find(shop => shopAt(shop) && shopOpen(shop));
  if (tap && !context.keptOwnsUse && !state.menu && !visit.talk && !visit.notice?.challenge) {
    const gift = offeredGift();
    if (gift) talk('gift', gift.person, '', [{id: gift.id, words: gift.words}, {id: 'leave', words: 'Leave.'}]);
    else if (atHome) packMenu();
    else if (!atShop && openNewAsk()) { /* The named person owns this interaction. */ }
    else if (usable) {
      const chain = near(feet, town.spots['guard-gate']) < 3;
      const child = townPeople.find(p => p.id === 'jinx' && near(p.position ?? p.target, feet) < 3);
      const shop = atShop;
      if (townCanUseYard(next) && near(feet, point(town, [163, -7])) < 3)
        talk('yard', 'ma-clutch', '', [{id: 'yard', words: "Use Ma Clutch's yard door."}, {id: 'leave', words: 'Leave.'}]);
      else if (chain && townAskReady('chain', next)) askMenu('chain');
      else if (child) {
        if (townAskReady('jinx', next) || t.asks.jinx === 'offered') askMenu('jinx');
        else talk('child', 'jinx', '', [
          ...(basket.dough > 0 ? [{id: 'dough', words: 'Give a fried dough.'}] : []), {id: 'ride', words: 'Give a ride on your shoulders.'},
          ...(t.kite && t.asks.jinx === 'accepted' ? [{id: 'kite', words: 'Give back the kite.'}] : []),
          {id: 'leave', words: 'Leave.'},
        ]);
      } else if (t.asks.jinx === 'accepted' && basket.fanBelt > 0 && near(feet, point(town, [54, 39])) < 4)
        talk('child', 'jinx', '', [{id: 'belt', words: 'Lift the kite down with the fan belt.'}, {id: 'leave', words: 'Leave.'}]);
      else if (shop) menuShop(shop);
      else if (context.dressSheltered || !townPeople.some(p => near(p.position ?? p.target, feet) < 3)) talk('basket', 'you', 'Your basket: ' + townBasketWords(basket) + '.', [
        ...(basket.firecrackers > 0 ? [{id: 'throw', words: 'Throw a string of firecrackers.'}] : []),
        ...(basket.pie > 0 ? [{id: 'pie', words: 'Eat a pie.'}] : []),
        ...['jacket', 'apron', 'armband', 'tag'].filter(id => (basket[id] > 0 || next.kept?.dresses.includes(id)) && context.dressSheltered).map(id => ({id: 'wear/' + id, words: 'Put on the ' + TOWN_GOODS[id] + '.'})),
        ...(context.dressSheltered && visit.notice?.worn !== 'own' ? [{id: 'wear/own', words: 'Put on your own clothes.'}] : []),
        {id: 'leave', words: 'Leave.'},
      ]);
    }
  }
  if (home && !waitingForV4 && (record?.version !== 2 || !readableTown(record)) && (atHome && !previous.atHome && !state.menu || view.leaving || context.leave)) {
    const returned = returnTownBasket(home, basket); home = returned.home; basket = returned.basket;
  }
  if (t && previous.borrowedTag && !inside && previous.inside) t.tagMissed = true;
  state.basket = basket; state.tag = !!visit.tag; state.borrowedTag = !!visit.tag && !visit.tag.owned; state.inside = !!inside; state.atHome = !!atHome;
  if (next) {
    next.trade.basket = basket;
    if (next.departure) next.departure = {...next.departure, tag: !!visit.tag && !visit.tag.owned};
    record = next;
  } else if (homeBasketAction && record?.version === 2 && readableTown(record)) {
    record = {...record, trade: {...record.trade, basket}};
  }
  if (home && home !== world.open.home && (!firstBasket || inside)) choices.push({id: 'wall/home-transfer', effects: [{type: 'home', record: home}]});
  if (state.menu) events.push({type: 'wallTownUse'});
  const waitSeconds = state.waitSeconds ?? 0; delete state.waitSeconds;
  return {state, record, choices, events, requests, waitSeconds, ownsUse: !!state.menu};
}
