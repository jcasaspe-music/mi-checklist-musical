// Funciones puras y auxiliares compartidas por los módulos de la aplicación.
import { icons } from './state.js';
function uid(){return (globalThis.crypto&&crypto.randomUUID)?crypto.randomUUID():'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
function blankList(n){return {id:uid(),name:'Lista '+n,icon:icons[(n-1)%icons.length],items:[]}}
function normalizeData(data) {
 if (!data || typeof data !== 'object' || !Array.isArray(data.lists)) {
  throw new Error('La estructura de la copia no contiene una lista válida.');
 }
 if (data.lists.length > 500) throw new Error('La copia contiene demasiadas listas.');
 const seenIds = new Set();
 let nodeCount = 0;
 const makeId = () => {
  let id;
  do { id = uid(); } while (seenIds.has(id));
  seenIds.add(id);
  return id;
 };
 const normalizeItems = (items, depth = 0) => {
  if (!Array.isArray(items)) throw new Error('La estructura de elementos no es válida.');
  return items.map(item => {
   if (depth > 4) throw new Error('La copia supera el máximo de 5 niveles.');
   if (!item || typeof item !== 'object' || Array.isArray(item) || typeof item.text !== 'string') {
    throw new Error('Se encontró un elemento con formato inválido.');
   }
   nodeCount++;
   if (nodeCount > 20000) throw new Error('La copia contiene demasiados elementos.');
   const id = typeof item.id === 'string' && item.id.trim() && !seenIds.has(item.id) ? item.id : makeId();
   seenIds.add(id);
   return { id, text: item.text, done: !!item.done, children: normalizeItems(item.children === undefined ? [] : item.children, depth + 1) };
  });
 };
 const lists = data.lists.map((list, index) => {
  if (!list || typeof list !== 'object' || Array.isArray(list)) throw new Error('Se encontró una lista con formato inválido.');
  const id = typeof list.id === 'string' && list.id.trim() && !seenIds.has(list.id) ? list.id : makeId();
  seenIds.add(id);
  return {
   id,
   name: typeof list.name === 'string' && list.name.trim() ? list.name : `Lista ${index + 1}`,
   icon: typeof list.icon === 'string' && list.icon ? list.icon : icons[index % icons.length],
   items: normalizeItems(list.items === undefined ? [] : list.items),
   optionalEnabled: !!list.optionalEnabled,
   optionalItems: normalizeItems(list.optionalItems === undefined ? [] : list.optionalItems)
  };
 });
 return { lists };
}
function walk(items,fn){items.forEach((x,i)=>{fn(x,i,items);walk(x.children||[],fn)})}
function counts(items){let a=0,b=0;walk(items,x=>{a++;if(x.done)b++});return [a,b]}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function locate(items,id,parent=null){for(let i=0;i<items.length;i++){if(items[i].id===id)return {arr:items,index:i,parent,item:items[i]};let r=locate(items[i].children||[],id,items[i]);if(r)return r}return null}
let activeListId=null, deleteMode=false, dragState=null;

export { uid, blankList, normalizeData, walk, counts, esc, locate };
