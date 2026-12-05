// The drawn stage being hammered grows from the floor. A finished stage stays
// at full height. Both the drawing and the measured parts read this pose.
export const homeHammerScale = (progress,building) => Math.max(building ? .01 : .04,progress);
export function homeStageScale(row, index, outline) {
  if (index < row.stage) return 1;
  const piece = outline?.piece;
  return index === row.stage && piece?.kind === row.kind && piece.i === row.i && piece.j === row.j && outline.progress > 0
    ? homeHammerScale(outline.progress,true) : 0;
}

export const HOME_PIPE_RADIUS = .045;
export function homeTankPipe(well, tank, ground) {
  return [{...well,y:ground(well.x,well.z)+.12},{...tank,y:ground(tank.x,tank.z)+.9}];
}

export const homeGateAngle = swing => swing * Math.PI * .45;
export const filterStageVisible = (home,row,index) => index < row.stage &&
  !(index === 1 && home.collection?.target === 'filter' && home.collection.where !== 'home');
