// Persistencia local. Mantiene la clave histórica para conservar los datos existentes.
import { KEY } from './state.js';
import { normalizeData, blankList } from './utils.js';

export function loadState(){
 try {
  const stored = localStorage.getItem(KEY);
  if (stored) return normalizeData(JSON.parse(stored));
 } catch (error) {
  console.warn('No se pudo leer o validar el almacenamiento local', error);
 }
 return {lists:Array.from({length:5},(_,i)=>blankList(i+1))};
}

export function saveState(state, toast){
 try{
  // Normaliza nombres antes de persistir para evitar que una lista quede sin título.
  state.lists.forEach((list,i)=>{if(typeof list.name!=='string'||!list.name.trim())list.name='Lista '+(i+1);if(!Array.isArray(list.items))list.items=[];if(!Array.isArray(list.optionalItems))list.optionalItems=[];list.optionalEnabled=!!list.optionalEnabled});
  localStorage.setItem(KEY,JSON.stringify(state));
 }catch(e){toast('No se pudo guardar en este navegador')}
}
