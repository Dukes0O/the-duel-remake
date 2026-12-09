import assert from 'node:assert/strict';
import {townReportsPanelModel, townReportsPanelMarkup, bindTownReportsPanel} from '../src/town/ui/town-reports-panel.js';
import {townCardModel, townCardMarkup, bindTownCard} from '../src/town/ui/town-card.js';
import {townLedgerModel, townLedgerMarkup} from '../src/town/ui/town-ledger.js';

let checks = 0;
function ok(value, message) { assert.ok(value, message); checks++; }
function equal(actual, expected, message) { assert.equal(actual, expected, message); checks++; }

const town = {
  name:'Rustwall <Camp>', tick:8640n, till:1450n,
  people:[{id:'ada',name:'Ada',age:12,family:'Quill family',job:'student',skills:{learning:4},history:['Ada came to town.']}],
  buildings:[{id:'well-1',buildingId:'hand-well',state:'finished',x:4,z:8,width:1,depth:1}],
  reports:[{id:'report-old',who:'Odessa',what:'A fire has started.',where:'Moss’s garage',priority:100,createdTick:7n,unanswered:true,x:4,z:8,
    answers:[{id:'go-yourself',label:'You leave for the fire.'}]},{id:'report-new',who:'Hollis',what:'A trader has offered a deal.',where:'Dot’s Diner',priority:40,createdTick:9n,unanswered:true,
    answers:[{id:'accept',label:'The town accepts the deal.'}]}],
  money:{loans:200n,entries:[{debit:'cash',credit:'grant-income',amount:1500n,kind:'founding-grant',year:1,month:1}],
    months:{'1-01':{income:1500n,expense:50n}},years:{'1':{income:1500n,expense:50n}},
    balances:{cash:{debit:1500n,credit:50n},'grant-income':{debit:0n,credit:1500n},'upkeep-expense':{debit:50n,credit:0n}}},
};
const before = JSON.stringify(town, (_key,value) => typeof value === 'bigint' ? `${value}n` : value);

const reports = townReportsPanelModel(town);
equal(reports[0].id,'report-old','urgent unanswered reports appear first');
const reportHtml = townReportsPanelMarkup(reports);
ok(reportHtml.includes('You leave for the fire.'),'a report shows its real answer');
ok(reportHtml.includes('data-town-focus-x="4" data-town-focus-z="8"'),'a report can light its map location');
ok(!reportHtml.includes('Moss’s garage</button>'),'report location is safely escaped text');
const callbacks = [];
const reportRoot = {addEventListener(_type,fn){this.click=fn;},removeEventListener(){}};
const reportControls = bindTownReportsPanel(reportRoot,{onCommand:value=>callbacks.push(value),onFocus:value=>callbacks.push(value)});
const answerButton = {dataset:{townReportId:'report-old',townReportAnswer:'go-yourself'},closest:selector=>selector.includes('data-town-report-answer')?answerButton:null};
reportRoot.click({target:answerButton});
equal(callbacks[0].type,'answerReport','report answers become town commands');
const focusButton = {dataset:{townFocusReport:'report-old',townFocusX:'4',townFocusZ:'8'},closest:selector=>selector.includes('data-town-focus-report')?focusButton:null};
reportRoot.click({target:focusButton});
equal(callbacks[1].x,4,'report focus sends the map coordinates');
reportControls();

const person = townCardModel(town,{kind:'person',id:'ada'});
ok(townCardMarkup(person).includes('Age: 12 years.'),'a person card shows age');
ok(townCardMarkup(person).includes('Quill family'),'a person card shows family');
ok(townCardMarkup(person).includes('Ada came to town.'),'a person card shows history');
const building = townCardModel(town,{kind:'building',id:'well-1',more:true,why:'The well is brown.'});
const buildingHtml = townCardMarkup(building);
ok(buildingHtml.includes('40 kilograms (kg) of timber'),'MORE shows real plan materials and explains the unit');
ok(buildingHtml.includes('8 metres wide'),'building measurements explain the map cell');
ok(buildingHtml.includes('The well is brown.'),'Why? gives the problem in a sentence');
equal(townCardModel(town,{kind:'site',id:'missing'}),null,'a missing site has no invented details');

const ledger = townLedgerModel(town,{period:'year',year:1});
equal(ledger.till,'1,450','the Ledger reads the actual town till');
equal(ledger.net,'1,250','the Ledger subtracts recorded loans from town cash');
equal(ledger.income,'1,500','the Ledger shows the saved yearly income');
ok(ledger.balanced,'the Ledger checks recorded debit and credit totals');
ok(townLedgerMarkup(ledger).includes('Founding grant'),'the Ledger explains the grant account');
ok(townLedgerMarkup(ledger).includes('The Ledger balances.'),'the Ledger explains its balance check');
const moneyControls=townLedgerMarkup(townLedgerModel(town,{profile:{wasteland:{scrap:750}},canTrade:true,shortfall:100}));
ok(moneyControls.includes('Your scrap: 750. Town till: 1,450.'),'the Ledger shows the player wallet beside the till');
ok(moneyControls.includes('data-town-till-in="100"')&&moneyControls.includes('data-town-till-in="1000"'),'the Ledger offers 100 and 1,000 scrap deposits');
ok(moneyControls.includes('data-town-till-in="100"')&&moneyControls.includes('clear the shortfall'),'the Ledger offers a deposit for the exact shortage');
ok(moneyControls.includes('Take out 100 scrap. You get 50.'),'a withdrawal button states the amount the player receives after the levy');
ok(!townLedgerMarkup(townLedgerModel(town,{profile:{wasteland:{scrap:750}},canTrade:false})).includes('data-town-till-in'),'a look-only visit has no wallet controls');

equal(JSON.stringify(town, (_key,value) => typeof value === 'bigint' ? `${value}n` : value),before,'all panels leave town state unchanged');
console.log(`TOWN-PANELS: ${checks} checks passed.`);
