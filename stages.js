// Die internen IDs der bestehenden Labore bleiben stabil (alte Zugangscodes).
// Die sichtbare Nummerierung folgt der neuen didaktischen Reihenfolge.
export const STAGE_ORDER=Object.freeze([0,1,2,3,8,5,9,4,6,10,7]);
const stages=Object.freeze({
 0:{label:'0',title:'Tutorial',type:'tutorial'},
 1:{label:'1',title:'Lichtquellen & Helligkeit',type:'lab'},
 2:{label:'2',title:'Schatten & Strahlensätze',type:'lab'},
 3:{label:'3',title:'Planetarium',type:'lab'},
 8:{label:'3A',title:'Strahlenmodell',type:'model'},
 5:{label:'4',title:'Geometrische Optik',type:'lab'},
 9:{label:'4A',title:'Wellenmodell',type:'model'},
 4:{label:'5',title:'Additive RGB-Farbmischung',type:'lab'},
 6:{label:'6',title:'Camera obscura',type:'lab'},
 10:{label:'6A',title:'Lichtquanten',type:'model'},
 7:{label:'7',title:'Bio- & Physiklabor',type:'lab'}
});
export const LAB_COUNT=7;
export const LAST_STAGE=STAGE_ORDER.at(-1);
export const stageInfo=n=>stages[n];
export const stageLabel=n=>stages[n]?.label??String(n);
export const isModelStage=n=>stages[n]?.type==='model';
export function stageName(n){const s=stages[n];if(!s)return 'Unbekannter Raum';return s.type==='tutorial'?'Tutorial':(s.type==='model'?'Modellraum ':'Labor ')+s.label;}
export function nextStage(n){const i=STAGE_ORDER.indexOf(n);return i<0||i===STAGE_ORDER.length-1?null:STAGE_ORDER[i+1];}
