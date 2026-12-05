import {townClearLine} from './foot-reach.js';
import {TOWN_ASK_WORDS} from './content/wall-town-asks.js';
import {applyTownAsk, nearbyTownAsk, townAskWords} from './wall-town-asks-rule.js';
import {armedTradeRefusal} from './town-armed-rule.js';
import {TOWN_SHOPS, TOWN_TRADE_CUES, TOWN_HEARD} from './content/wall-town-trade.js';
import {TOWN_GOODS, TOWN_FOODS, PACK_GOODS, homeBasketCount, packTownBasket, returnTownBasket} from './wall-town-trade-record.js';
import {townAction, townPriceMultiplier, readableTown, townSpeaker} from './wall-town-notice-rule.js';
import {gateOf, pieceInLand, upgradeHome} from './home-rule.js';
import {HOME_BUILDS, layInterval} from './content/home-ground.js';
import {WALL_TOWN_SAVE_VERSION} from './wall-town-kept-record.js';
import {DARK_START} from './day-rule.js';
import {amountPrice} from '../../story/talk.js';
import {applyChoice} from '../../story/ledger.js';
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
  let home = world.open.home, basket = {...(record?.version >= 2 ? record.trade.basket : previous.basket ?? {})};
  if (inside && !previous.inside && previous.basket && !Object.values(basket).some(n => n > 0)) basket = {...previous.basket};
  // Before the first visit, packing reserves goods; entering commits it once.
  const firstBasket = !world.open.wallTown?.trade;
  if (firstBasket && home) for (const [id, n] of Object.entries(previous.basket ?? {})) if (n > 0 && PACK_GOODS.includes(id)) {
    const amount = Math.min(n, homeBasketCount(home, id));
    const packed = packTownBasket(upgradeHome(home), {}, id, amount);
    home = packed.home;
    if (amount < n) basket[id] = amount;
  }
  if (visit.tagBought) { basket.scrap -= 2; delete visit.tagBought; }
  if (visit.returnedOwnedTag) { basket.tag = Math.max(0, (basket.tag ?? 0) - 1); delete visit.returnedOwnedTag; }
  const choices = [], events = [], requests = [];
  let refused = false;
  const refuse = person => {
    refused = true;
    armedTradeRefusal('ratchet', person, requests, events);
  };
  const cue = key => events.push({type: 'homeCue', cue: TOWN_TRADE_CUES[key]});
  const say = (person, text, id) => requests.push({type: 'say', speaker: townSpeaker(person), text, lineId: 'wall/' + id});
  const talk = (kind, person, words, options, amounts) => {
    const speaker = townSpeaker(person);
    state.menu = {kind, person, scene: 'ratchet/trade/' + kind};
    requests.push({type: 'talk', id: state.menu.scene, person, speaker, scene: {
      lines: words ? [{speaker, words}] : [], choices: options,
      ...(amounts ? {walking: false, amounts, amountSummary: 'Your basket: ' + townBasketWords(basket) + '.'} : {})}});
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
  const askInteraction = person => nearbyTownAsk(next, visit, context, person, home);
  const askPeople = ['desk', 'finch', 'dunk', 'spanner', 'bonnet-bill', 'tappet', 'lug', 'magpie', 'nan-sprocket', 'ma-clutch', 'sump'];
  const openNewAsk = (only = null) => {
    for (const person of only ? [only] : askPeople) {
      const offer = askInteraction(person);
      if (!offer) continue;
      if (offer.ask && !asks.progress[person]) { asks.progress[person] = 'offered'; cue('offered'); }
      if (offer.line && !['dunk-day', 'bill-greet'].includes(offer.line) && !asks.said.includes(offer.line)) asks.said.push(offer.line);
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
  let ledger = world.ledger;
  const refusesWeapon = shop => view.weaponDrawn && ledger.words[shop.group] !== 'Sworn';
  const tradeChoice = choice => {
    choices.push(choice);
    if (choice.effects.some(effect => effect.type === 'word')) ledger = applyChoice(ledger, choice).ledger;
  };
  const market = 'ratchet-market';
  const maClutchWord = {id: 'wall/ma-clutch/word', effects: [{type: 'word', person: market, by: 1}]};
  const fairTrade = (record, person, words) => townAction(record, {kind: 'fair-trade', person}, words);
  const fairWord = (trades, effects) => ({id: 'wall/word/' + trades, effects});
  const fair = (person, memory, words = ledger.words) => {
    const {version, trades, memories} = next;
    const out = fairTrade({version, trades, memories}, person, words);
    next.trades = out.record.trades; next.memories = out.record.memories;
    if (out.wordEffects.length) tradeChoice(fairWord(next.trades, out.wordEffects));
    // Preserve a friendship when somebody buys another pie.
    if (memory?.word === 'A friend') next.memories[person] = memory;
  };
  const mark = id => choices.push({id: 'wall/' + id, effects: [{type: 'mark', id: 'wall/' + id}]});
  const done = id => {
    t.asks[id] = 'done'; next.memories[id] = {word: 'A friend'}; cue('done'); mark('ask/' + id);
    if (id === 'ma-clutch') tradeChoice(maClutchWord);
    if (id === 'jinx') sayAsk('jinx', 'jinx-done');
  };
  if (t && home?.rats) t.magpie.eggs = home.rats.eggs;
  if (t && t.stockVisit !== next.visits) { t.stockVisit = next.visits; t.stock = {}; }
  const shopOpen = shop => usable && (part === 'day' || part === 'dawn' || part === 'dusk' && shop.id !== 'outside') &&
    !(next.lamps >= 3 && shop.id === 'outside') && !(next.lamps >= 2 && (view.daySeconds ?? 0) >= 780 && ['parts', 'dough'].includes(shop.id)) &&
    (!shop.friendly || friendly(world.ledger.words[shop.group])) && townPriceMultiplier(world.ledger.words[shop.group], next.lamps) !== null &&
    (visit.tag || visit.notice?.worn === 'jacket' || visit.notice?.worn === 'apron' || friendly(world.ledger.words['ratchet-market']));
  const speaksTo = person => townClearLine(view, feet, person.position ?? person.target, person.id, true);
  const shopAt = shop => near(feet, point(town, shop.at)) <= 3 && townClearLine(view, feet, point(town, shop.at), shop.person, true) && Math.abs(feet.y - town.floor) < 2.5;
  const helpShop = (shop, person) => shop.person === person && townPeople.some(row => row.id === person &&
    near(feet, row.position ?? row.target) <= 3 && speaksTo(row));
  const equipped = id => id === 'tag' ? !!visit.tag?.owned : id === (state.dress ?? visit.notice?.worn);
  const stockAt = shop => townShopStock(shop, {...next, marketWord: ledger.words['ratchet-market']}, home, world.seed);
  const sellLimit = (shop, goods) => goods !== 'scrap' && Object.hasOwn(TOWN_GOODS, goods) &&
    (shop.buys === 'anything' || Object.hasOwn(shop.buys, goods)) ? Math.max(0, (basket[goods] ?? 0) - Number(equipped(goods))) : 0;
  const buyStock = (shop, goods) => {
    if (!stockAt(shop).includes(goods)) return 0;
    if (goods === 'ownEggs') return home.rats.eggs;
    if (goods === 'panels') return t.magpie.panels;
    // Each purchase puts one ride in the yard for the player to take.
    if (['bike', 'buggy', 'timber'].includes(goods)) return 1;
    if (goods !== 'hens') return Infinity;
    const room = (home?.builds.filter(row => row.kind === 'coop' && row.stage === 4).length ?? 0) * HOME_BUILDS.coop.hens;
    return home ? Math.max(0, Math.min(basket.pie ?? 0, Math.floor((room - home.hens.length) / 2))) : 0;
  };
  const sellingBase = (shop, id) => shop.buys !== 'anything' ? shop.buys[id] :
    TOWN_FOODS.includes(id) ? 10 : worth(id) / (asks.magpieAlly && ['panels', 'ownEggs'].includes(id) ? 1 : 2);
  const isEggDelivery = (shop, goods) => shop.id === 'flat-tyre' && ['eggs', 'darkEggs'].includes(goods);

  // Quote only the intervals where a price can change. Confirmation uses these same prices.
  function tradeQuote(shop, goods, selling) {
    const prices = [];
    const stock = selling ? sellLimit(shop, goods) : buyStock(shop, goods);
    if (!stock) return {max: 0, prices};
    const base = selling ? sellingBase(shop, goods) : shop.sells[goods];
    let quotedLedger = ledger, max = 0, scrap = basket.scrap ?? 0;
    let shortage = t.shortages[goods] ?? 0;
    let untilDozen = selling && isEggDelivery(shop, goods) && t.asks['ma-clutch'] === 'accepted'
      ? Math.max(1, 12 - (t.eggVisit === next.visits ? t.eggDelivered : 0)) : Infinity;
    while (max < stock) {
      const words = quotedLedger.words;
      const price = goods === 'song' && !selling ? 2 : townTradePrice(base, words[shop.group], next.lamps, shortage > 0, selling);
      if (price === null) break;
      const untilFair = shop.group === market && !friendly(words[market]) ? 5 - (next.trades + max) % 5 : Infinity;
      const count = Math.min(stock - max, selling ? Infinity : Math.floor(scrap / price),
        selling && shortage > 0 ? shortage : Infinity, untilFair, untilDozen);
      if (!count) break;
      prices.push({count, price});
      max += count;
      if (selling) shortage = Math.max(0, shortage - count);
      else scrap -= count * price;
      if (count === untilDozen) {
        quotedLedger = applyChoice(quotedLedger, maClutchWord).ledger;
        untilDozen = Infinity;
      } else untilDozen -= count;
      if (count === untilFair) {
        const trades = next.trades + max;
        const {wordEffects} = fairTrade({trades: trades - 1, memories: {}}, shop.person, words);
        if (wordEffects.length) quotedLedger = applyChoice(quotedLedger, fairWord(trades, wordEffects)).ledger;
      }
    }
    return {max, prices};
  }
  const menuShop = (shop, refresh = false, fromHelp = false) => {
    const options = [], amounts = [];
    for (const id of stockAt(shop)) {
      const quote = tradeQuote(shop, id, false);
      if (quote.max) amounts.push({id: 'buy/' + id, ...quote, words: 'Buy ' + TOWN_GOODS[id], pies: id === 'hens'});
    }
    for (const id of Object.keys(basket)) {
      const quote = tradeQuote(shop, id, true);
      if (quote.max) amounts.push({id: 'sell/' + id, ...quote, words: 'Sell ' + TOWN_GOODS[id]});
    }
    if (askInteraction(shop.person)) options.push({id: 'chat', words: 'Talk to ' + ({'ma-clutch': 'Ma Clutch', tappet: 'Tappet', magpie: 'Magpie'}[shop.person] ?? 'the seller') + '.'});
    if (shop.id === 'flat-tyre' && townAskReady('ma-clutch', next)) options.push({id: 'ask', words: 'Listen to Ma Clutch.'});
    if (shop.id === 'flat-tyre' && t.asks['ma-clutch'] === 'accepted' && (basket.eggs ?? 0) + (basket.darkEggs ?? 0) >= 12)
      options.push({id: 'dozen', stay: true, words: 'Hand over a dozen eggs.'});
    if (shop.id === 'flat-tyre' && (t.secondTag && visit.tag || t.asks['ma-clutch'] === 'done')) options.push({id: 'loft', words: "Stay the night in the bar's loft."});
    options.push({id: 'leave', words: 'Leave.'});
    const words = refresh ? '' : shop.id === 'flat-tyre' && (basket.eggs || basket.darkEggs) ? freshWords('ma-eggs') :
      !next.memories[shop.person] ? TOWN_ASK_WORDS[shop.id === 'flat-tyre' ? 'ma-greet' : shop.id === 'magpie' ? 'magpie-greet' : ''] : '';
    talk('shop/' + shop.id, shop.person, words, options, amounts);
    state.menu.fromHelp = fromHelp;
  };
  const packMenu = () => talk('pack', 'you', '', [
    ...(homeBasketCount(home, 'eggs') >= 12 ? [{id: 'pack/dozen', stay: true, words: 'Pack a dozen eggs'}] : []),
    ...(homeBasketCount(home, 'eggs') > 0 ? [{id: 'pack/eggs', stay: true, words: 'Pack one egg'}] : []),
    ...(Object.values(basket).some(n => n > 0) ? [{id: 'unpack', stay: true, words: 'Carry the basket back into store.'}] : []),
    ...['bike', 'buggy'].filter(id => rides?.[id] > 0).map(id => ({id: 'ride/' + id, words: 'Take your ' + TOWN_GOODS[id] + '.'})),
    {id: 'leave', words: 'Take the basket and go.'},
  ], PACK_GOODS.filter(id => id !== 'eggs' && homeBasketCount(home, id) > 0).map(id => ({
    id: 'pack/' + id, max: homeBasketCount(home, id), words: 'Pack ' + TOWN_GOODS[id],
  })));
  const askMenu = id => {
    if (!t.asks[id]) { t.asks[id] = 'offered'; cue('offered'); }
    const line = {'ma-clutch': 'ma-ask', jinx: 'jinx-ask', chain: 'chain-second'}[id];
    if (!asks.said.includes(line)) asks.said.push(line);
    talk('ask/' + id, id, townAskWords(line), [
      {id: 'accept', words: id === 'chain' ? 'Buy the second tag for five scrap.' : "I'll help."},
      {id: 'refuse', words: 'No, thank you.'}, {id: 'leave', words: 'Think about it.'},
    ]);
  };
  if (state.menu) {
    const selected = (view.jobEvents ?? []).find(e => e.type === 'talkChoice' && e.scene === state.menu.scene);
    const closed = (view.jobEvents ?? []).some(e => ['openTalkClosed', 'openTalkSkipped'].includes(e.type) && e.scene === state.menu.scene);
    if (selected) {
      const menu = state.menu, id = selected.id, amount = selected.amount ?? 1;
      const validAmount = Number.isSafeInteger(amount) && amount > 0;
      const shop = TOWN_SHOPS.find(row => 'shop/' + row.id === menu.kind);
      state.menu = null;
      if (shop && refusesWeapon(shop)) refuse(menu.person);
      else if (menu.kind.startsWith('people-ask/')) {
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
          if (validAmount) {
            const dozen = id === 'pack/dozen';
            const packed = packTownBasket(upgradeHome(home), basket, dozen ? 'eggs' : id.slice(5), dozen ? 12 : amount);
            if (packed.basket !== basket) {
              home = packed.home; basket = packed.basket;
              homeBasketAction = true; cue('pack');
            }
          }
          packMenu();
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
      } else if (t && shop) {
        if ((shopAt(shop) || menu.fromHelp && helpShop(shop, shop.person)) && shopOpen(shop)) {
          const [verb, goods] = id.split('/');
          const quote = ['buy', 'sell'].includes(verb) && validAmount ? tradeQuote(shop, goods, verb === 'sell') : null;
          if (quote && amount <= quote.max && verb === 'buy') {
            basket.scrap -= amountPrice(quote.prices, amount);
            for (let unit = 0; unit < amount; unit++) {
              const memory = next.memories[shop.person];
              if (goods === 'hens') {
                basket.pie--;
                home = {...home, hens: [...home.hens, ...['Neck', 'Nettle'].map(name =>
                  ({name, breed: 'naked-neck', due: layInterval('naked-neck')}))]};
              } else if (goods === 'song') {
                visit.extraSong = (visit.extraSong ?? 0) + 180; asks.songs++;
              } else if (goods === 'bike' || goods === 'buggy') {
                t.rides[goods]++;
                state.ride = {id: next.trades + '/' + goods, kind: goods, at: point(town, [-50, 29])};
              } else basket[goods] = (basket[goods] ?? 0) + 1;
              if (goods === 'ownEggs') {
                if (home.rats.darkEggs > 0) {
                  basket.ownEggs--; basket.darkEggs = (basket.darkEggs ?? 0) + 1;
                }
                home = {...home, rats: {...home.rats, eggs: home.rats.eggs - 1, darkEggs: Math.max(0, home.rats.darkEggs - 1)}};
              }
              if (goods === 'panels') t.magpie.panels--;
              if (goods === 'tag' && t.asks.chain && t.asks.chain !== 'refused') { t.secondTag = true; done('chain'); }
              t.stock[goods] = (t.stock[goods] ?? 0) + 1;
              fair(shop.person, memory);
            }
            cue('purchase');
          } else if (quote && amount <= quote.max && verb === 'sell') {
            basket.scrap = (basket.scrap ?? 0) + amountPrice(quote.prices, amount);
            for (let unit = 0; unit < amount; unit++) {
              const memory = next.memories[shop.person], words = ledger.words;
              basket[goods]--;
              if (t.shortages[goods]) t.shortages[goods]--;
              if (shop.id === 'magpie') {
                asks.magpieSales++;
                if (TOWN_FOODS.includes(goods)) t.foods.push(goods);
              }
              if (isEggDelivery(shop, goods)) {
                t.eggSales++;
                if (t.eggVisit !== next.visits) { t.eggVisit = next.visits; t.eggDelivered = 0; }
                t.eggDelivered++;
                if (!t.heard.includes('pies/' + next.visits)) t.heard.push('pies/' + next.visits);
                if (t.asks['ma-clutch'] === 'accepted' && t.eggDelivered >= 12) done('ma-clutch');
              }
              fair(shop.person, memory, words);
            }
            cue('sale');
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
          if (!state.menu && !state.loft && id !== 'leave') menuShop(shop, selected.stay === true || menu.fromHelp, menu.fromHelp);
        }
      } else if (t && menu.kind === 'child') {
        if (id === 'dough' && basket.dough > 0 || id === 'ride') {
          if (id === 'dough') basket.dough--;
          if (!t.heard.includes('kind-child')) { t.heard.push('kind-child'); choices.push({id: 'wall/kind-child', effects: [{type: 'word', person: 'ratchet-rows', by: 1}]}); }
          next.memories.jinx = {word: 'A friend'};
          if (!['done', 'refused'].includes(t.asks.jinx)) askMenu('jinx');
        } else if (id === 'kite' && t.kite && t.asks.jinx === 'accepted') done('jinx');
        else if (id === 'belt' && basket.fanBelt > 0 && t.asks.jinx === 'accepted') { basket.fanBelt--; t.kite = true; done('jinx'); }
      } else if (t && menu.kind === 'yard' && townCanUseYard(next) && near(feet, point(town, [163, -7])) < 3 && townClearLine(view, feet, point(town, [163, -7]))) {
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
  const requestedShop = context.helpShop && TOWN_SHOPS.find(shop => helpShop(shop, context.helpShop) && shopOpen(shop));
  if (requestedShop && !state.menu) {
    if (refusesWeapon(requestedShop)) refuse(requestedShop.person);
    else menuShop(requestedShop, true, true);
  }
  const keptTalk = view.jobEvents?.find(event => event.type === 'wallTownTalk');
  if (keptTalk && !state.menu && !visit.notice?.challenge && !visit.notice?.help) openNewAsk(keptTalk.person);
  if (t && inside) {
    if (asks.magpieAlly && next.lamps > (previous.lamps ?? next.lamps))
      say('magpie', 'The lamps are going up. You should go.', 'magpie/lamps/' + next.visits);
    state.lamps = next.lamps;
    if (tap && !visit.notice?.challenge && !visit.notice?.help) {
      const people = townPeople.filter(person => person.task !== 'sleep' && near(feet, person.position ?? person.target) < 3 && speaksTo(person));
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
    if (visit.notice?.inside === false && previous.inside && previous.borrowedTag && !visit.notice?.caught) t.tagMissed = true;
    if (part === 'dusk' && t.heard.includes('pies/' + next.visits) && !t.heard.includes('pies-said/' + next.visits) && near(feet, point(town, [160, -18])) < 8) {
      t.heard.push('pies-said/' + next.visits); say('ma-clutch', 'Those eggs you sold me are in the pies this evening.', 'pies/' + next.visits); cue('heard');
    }
    const listens = TOWN_HEARD;
    let spoken = false;
    for (const line of listens) {
      const applies = !visit.notice?.bell?.remaining && !visit.notice?.search && !next.bell.pen && !t.heard.includes(line.id) && near(feet, point(town, line.at)) <= 5 && Math.abs(feet.y - town.floor) < 2 &&
        (line.needs !== 'won' || home?.raids.won > 0) && (line.needs !== 'day' || ['day', 'dawn'].includes(part)) &&
        (line.person !== 'sump' || (view.daySeconds ?? 0) < 9 * 60);
      state.timers[line.id] = applies ? (state.timers[line.id] ?? 0) + dt : 0;
      if (!spoken && state.timers[line.id] >= 3 && !view.homeTalking && !state.menu && !visit.talk && !visit.notice?.challenge && !visit.notice?.help) {
        t.heard.push(line.id); spoken = true; say(line.person, line.words, 'heard/' + line.id); cue('heard'); mark('heard/' + line.id.replaceAll(' ', '-').replaceAll("'", ''));
        if (line.id === 'ride') t.earlyRaid = true;
      }
    }
    if (t.asks.jinx === 'accepted' && feet && near(feet, point(town, [54, 47])) < 6 && feet.y >= town.floor + 3.5 && townClearLine(view, feet, point(town, [54, 47], 3.6), 'ratchet/armoury/jinx-kite') && !t.kite) { t.kite = true; cue('kite'); say('you', 'You have the kite. Bring it back.', 'kite/found'); }
    if (t.asks.jinx === 'done') {
      const guard = townPeople.find(p => (p.id === 'sump' || p.id.includes('guard')) && near(p.position ?? p.target, feet) < 12);
      if (guard && state.warned !== guard.id) { state.warned = guard.id; cue('whistle'); if (guard.id === 'sump') cue('whistle'); say('jinx', guard.id === 'sump' ? 'Two whistles.' : 'One whistle.', 'whistle/' + guard.id); }
      if (!guard) state.warned = null;
    }
  }
  const atShop = usable && feet && TOWN_SHOPS.find(shop => shopAt(shop) && shopOpen(shop));
  if (tap && !context.keptOwnsUse && !state.menu && !visit.talk && !visit.notice?.challenge && !visit.notice?.help) {
    const gift = offeredGift();
    if (atShop && refusesWeapon(atShop)) refuse(atShop.person);
    else if (gift) talk('gift', gift.person, '', [{id: gift.id, words: gift.words}, {id: 'leave', words: 'Leave.'}]);
    else if (atHome) packMenu();
    else if (!atShop && openNewAsk()) { /* The named person owns this interaction. */ }
    else if (usable) {
      const chain = near(feet, town.spots['guard-gate']) < 3 && townClearLine(view, feet, town.spots['guard-gate'], 'chain', true);
      const child = townPeople.find(p => p.id === 'jinx' && near(p.position ?? p.target, feet) < 3 && speaksTo(p));
      const shop = atShop;
      if (townCanUseYard(next) && near(feet, point(town, [163, -7])) < 3 && townClearLine(view, feet, point(town, [163, -7])))
        talk('yard', 'ma-clutch', '', [{id: 'yard', words: "Use Ma Clutch's yard door."}, {id: 'leave', words: 'Leave.'}]);
      else if (chain && townAskReady('chain', next)) askMenu('chain');
      else if (child) {
        if (townAskReady('jinx', next) || t.asks.jinx === 'offered') askMenu('jinx');
        else talk('child', 'jinx', '', [
          ...(basket.dough > 0 ? [{id: 'dough', words: 'Give a fried dough.'}] : []), {id: 'ride', words: 'Give a ride on your shoulders.'},
          ...(t.kite && t.asks.jinx === 'accepted' ? [{id: 'kite', words: 'Give back the kite.'}] : []),
          {id: 'leave', words: 'Leave.'},
        ]);
      } else if (t.asks.jinx === 'accepted' && basket.fanBelt > 0 && near(feet, point(town, [54, 39])) < 4 && townClearLine(view, feet, point(town, [54, 39])))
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
  if (home && (atHome && !previous.atHome && !state.menu || view.leaving || context.leave)) {
    const returned = returnTownBasket(home, basket); home = returned.home; basket = returned.basket;
    homeBasketAction ||= home !== world.open.home;
  }
  if (t && previous.borrowedTag && !inside && previous.inside && !visit.notice?.caught) t.tagMissed = true;
  state.basket = basket; state.tag = !!visit.tag; state.borrowedTag = !!visit.tag && !visit.tag.owned; state.inside = !!inside; state.atHome = !!atHome;
  if (next) {
    next.trade.basket = basket;
    if (next.departure) next.departure = {...next.departure, tag: !!visit.tag && !visit.tag.owned};
    record = next;
  } else if (homeBasketAction && record?.version >= 2 && record.version < WALL_TOWN_SAVE_VERSION && readableTown(record)) {
    record = {...record, trade: {...record.trade, basket}};
  }
  if (home && home !== world.open.home && (!firstBasket || inside)) choices.push({id: 'wall/home-transfer', effects: [{type: 'home', record: home}]});
  if (state.menu) events.push({type: 'wallTownUse'});
  const waitSeconds = state.waitSeconds ?? 0; delete state.waitSeconds;
  return {state, record, choices, events, requests, waitSeconds, ownsUse: !!state.menu || refused};
}
