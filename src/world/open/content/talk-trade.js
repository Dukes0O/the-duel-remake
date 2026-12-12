import {TRADE_GOODS} from './trade-goods.js';
export const TRADE_TALK = Object.freeze({
  read: 'Tap {key} to read the price list.',
  deal: 'Tap {key} to make the deal. Walk away to leave it.',
  errand: 'Tap {key} to make the deal. Hold {key} to ask about an errand.',
  car: 'Bring the car close to trade.',
  mend: 'Hold {key} with the wrench to mend the pump. Bring a box of parts.',
  mended: 'The well is running again. Thirty scrap, and I owe you one.',
  broken: 'You gave your word, and the load never came. I was counting on you.',
  parrot: 'Parrot here. I hope somebody is writing all this down.',
});
export function errandScene(place, errand) {
  return {id: errand.id, lines: [{speaker: place.person,
    words: `Could you bring ${TRADE_GOODS[errand.good].words} within two nights? I'll give you ${errand.price} scrap, whatever the board says by then, and I'll owe you one.`}],
  choices: [{id: errand.id + '/accept', words: "I'll bring it."}, {id: errand.id + '/refuse', words: "No, I can't do that today."}]};
}
export function dealLine(place, deal) {
  const value = deal.kept ? `That is ${deal.price} scrap, as I promised` : deal.partialEggs !== undefined ?
    `That is ${deal.price} scrap for the ${deal.partialEggs} whole eggs` : `That is ${deal.price} scrap, as the board says`;
  return `${place.keeper}: ${value}${deal.gift ? ', and here is ' + deal.gift + ' for the road' : ''}.`;
}
export const priceLine = (place, row) => `At ${place.name.replace(/^The /, 'the ')}, ${row.good} ${['eggs', 'parts'].includes(row.good) ? 'are' : 'is'} dear on the board. ${row.reason}`;
