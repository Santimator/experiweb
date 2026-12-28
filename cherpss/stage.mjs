// Chooses how duels are drawn: in 3D, or with the original flat picture when 3D is not available.
// The 3D code only loads when a duel is coming, so the chessboard opens as fast as before.
import {drawArena as drawFlat} from './render.mjs';
let solid=null,loading=null,view='3d';
export function loadStage(){return loading??=import('./arena3d.mjs').then(m=>{solid=m;return true;}).catch(e=>{console.warn('3D arena unavailable',e);return false;});}
export function prepareStage(){try{solid?.prepare();}catch(e){console.warn('3D arena unavailable',e);solid=null;}}
// '3d': everything; 'cards': 3D courtyard with the painted champions; 'flat': the original picture.
export function setView(v){view=v;}
export function drawArena(c,world,support,clock){
 if(solid&&view!=='flat')try{solid.options.models=view!=='cards';return solid.drawArena(c,world,support,clock);}catch(e){console.warn('3D arena stopped',e);solid=null;}
 c.setTransform(c.canvas.width/800,0,0,c.canvas.height/736,0,0);drawFlat(c,world,support,clock);
}
