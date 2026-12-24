// Normale Spielabschlüsse (Level 0–6), unabhängig vom Testmodus.
// localStorage ist nur eine Spielstandshilfe, keine manipulationssichere Anmeldung.
export const FINAL_REWARD = 7;
export function createRewardProgress(lastLevel=6, saved=[]) {
  const valid=n=>Number.isInteger(n)&&n>=0&&n<=lastLevel;
  const completed=new Set(Array.isArray(saved)?saved.filter(valid):[]);
  return {
    record(n,admin=false){if(!admin&&valid(n))completed.add(n);return this.ready;},
    get ready(){return completed.size===lastLevel+1;},
    get missing(){return Array.from({length:lastLevel+1},(_,n)=>n).filter(n=>!completed.has(n));},
    snapshot(){return [...completed].sort((a,b)=>a-b);}
  };
}
export function canEnterReward(progress,admin=false){return admin===true||progress.ready===true;}
export function nextRoom(level,lastLevel,progress,admin=false){
  if(admin)return Math.min(level+1,lastLevel+1);
  if(progress.ready)return lastLevel+1;
  return level<lastLevel?level+1:progress.missing[0];
}
