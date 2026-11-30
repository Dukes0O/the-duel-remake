// Existing offer gates, shared with the mission board. No save, view or clock imports.
export const canBorrowDrill = home => !!home?.builds?.some(row => row.kind === 'coop' && row.stage === 4);
export const canBorrowDigger = home => !!home?.builds?.some(row => row.kind === 'tank' && row.stage === 4) ||
  !!home?.piles?.some(pile => pile.building.kind === 'tank');
export const canRunTimber = home => !home?.apprentice && !!home?.builds?.some(row => row.kind === 'coop' && row.stage === 4);
export const canPlanHomeRaid = home => home.raids.won + home.raids.lost > 0;
export const apprenticeAway = home => !!home?.apprentice && !home.apprentice.outcome.returned;
