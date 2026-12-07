// Mi Checklist Musical — lógica de la aplicación (refactor inicial v11.2).
const KEY='miChecklistMusical_v1', icons=['🎸','🎹','🎤','🎧','🥁','🎛️','🎷','🎺','🎼','🔊','🎻','🎚️'];
let state=load(), editingLists=new Set(), dialogAction=null;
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
function load(){
 try {
  const stored = localStorage.getItem(KEY);
  if (stored) return normalizeData(JSON.parse(stored));
 } catch (error) {
  console.warn('No se pudo leer o validar el almacenamiento local', error);
 }
 return {lists:Array.from({length:5},(_,i)=>blankList(i+1))};
}
function save(){
 try{
  // Normaliza nombres antes de persistir para evitar que una lista quede sin título.
  state.lists.forEach((list,i)=>{if(typeof list.name!=='string'||!list.name.trim())list.name='Lista '+(i+1);if(!Array.isArray(list.items))list.items=[];if(!Array.isArray(list.optionalItems))list.optionalItems=[];list.optionalEnabled=!!list.optionalEnabled});
  localStorage.setItem(KEY,JSON.stringify(state));
 }catch(e){toast('No se pudo guardar en este navegador')}
}
function toast(t){let n=document.querySelector('#notice');n.textContent=t;n.style.display='block';setTimeout(()=>n.style.display='none',2200)}
function walk(items,fn){items.forEach((x,i)=>{fn(x,i,items);walk(x.children||[],fn)})}
function counts(items){let a=0,b=0;walk(items,x=>{a++;if(x.done)b++});return [a,b]}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function locate(items,id,parent=null){for(let i=0;i<items.length;i++){if(items[i].id===id)return {arr:items,index:i,parent,item:items[i]};let r=locate(items[i].children||[],id,items[i]);if(r)return r}return null}
let activeListId=null, deleteMode=false, dragState=null;
function clearDropMarks(){document.querySelectorAll('.item').forEach(el=>el.classList.remove('dropbefore','dropafter'))}
function clearDragMarks(){document.querySelectorAll('.item').forEach(el=>el.classList.remove('dragging','dropbefore','dropafter'))}
function render(){
 const home=document.querySelector('#homeView'), detail=document.querySelector('#listView');
 if(activeListId){
  home.classList.add('hidden');detail.classList.remove('hidden');
  const list=state.lists.find(x=>x.id===activeListId);
  if(!list){activeListId=null;render();return}
  const host=document.querySelector('#activeList');host.innerHTML='';
  const isEdit=editingLists.has(list.id),allItems=[...(list.items||[]),...(list.optionalEnabled?(list.optionalItems||[]):[])],[total,done]=counts(allItems),card=document.createElement('section');
  const editButton=document.querySelector('#toggleEdit');
  editButton.textContent=isEdit?'✓ Terminar edición':'✏️ Editar';
  editButton.onclick=()=>{if(editingLists.has(list.id))editingLists.delete(list.id);else editingLists.add(list.id);render()};
  card.className='card'+(isEdit?' editing':'');
  card.innerHTML=`<div class="listhead"><span class="ico">${esc(list.icon)}</span><h2>${esc(list.name)}</h2><span class="small">${done}/${total}</span></div>
  <div class="progress"><div class="bar" style="width:${total?done/total*100:0}%"></div></div><div class="small">${total?Math.round(done/total*100)+'% completado':'Lista vacía'}</div>
  <div class="listactions ${isEdit?'':'hidden'}" style="margin:14px 0 12px;padding:12px;background:#202b3d;border:1px solid #315b88;border-radius:13px">
  <button data-act="paste">＋ Pegar varios</button><button data-act="add">＋ Añadir ítem</button><button data-act="rename">✏️ Nombre e icono</button><button data-act="optional">${list.optionalEnabled?'✓ Opcionales activados':'＋ Agregar sección Opcionales'}</button><button data-act="remove">Eliminar lista</button></div>
  <div class="listactions"><button data-act="all">${total&&done===total?'☐ Desmarcar todo':'☑ Marcar todo'}</button></div>
  <div class="items"></div><div class="optional-section ${list.optionalEnabled?'':'hidden'}"><div class="optional-title">Opcionales</div><div class="optional-items"></div><div class="optional-actions ${isEdit?'':'hidden'}"><button data-act="addoptional">＋ Añadir opcional</button><button data-act="pasteoptional">＋ Pegar varios</button></div></div>`;
  renderItems(list.items,card.querySelector('.items'),0,list.id,isEdit,'items');
  if(list.optionalEnabled)renderItems(list.optionalItems||[],card.querySelector('.optional-items'),0,list.id,isEdit,'optionalItems');
  card.querySelectorAll('button[data-act]').forEach(b=>b.addEventListener('click',()=>act(list,b.dataset.act)));
  host.appendChild(card);return;
 }
 detail.classList.add('hidden');home.classList.remove('hidden');
 const root=document.querySelector('#lists');root.innerHTML='';
 document.querySelector('#deleteLists').textContent=deleteMode?'✓ Terminar eliminación':'－ Eliminar listas';
 state.lists.forEach(list=>{
  const [total,done]=counts([...(list.items||[]),...(list.optionalEnabled?(list.optionalItems||[]):[])]),row=document.createElement('div');
  row.className='home-list';
  row.innerHTML=`<span class="ico">${esc(list.icon)}</span><span class="name">${esc(list.name)}</span><span class="meta">${done}/${total}</span>${deleteMode?'<button class="delete-one" aria-label="Eliminar lista">×</button>':'<button class="duplicate-one" aria-label="Duplicar lista" title="Duplicar lista">⧉</button><span aria-hidden="true">›</span>'}`;
  if(deleteMode){
   row.querySelector('.delete-one').addEventListener('click',e=>{e.stopPropagation();openDialog('Eliminar lista',`<p>¿Eliminar «${esc(list.name)}» y todos sus elementos?</p>`,()=>{state.lists=state.lists.filter(x=>x.id!==list.id);editingLists.delete(list.id)})});
  }else {
   row.querySelector('.duplicate-one').addEventListener('click',e=>{e.stopPropagation();duplicateList(list.id)});
   row.addEventListener('click',()=>{activeListId=list.id;render()});
  }
  root.appendChild(row);
 });
 if(!state.lists.length)root.innerHTML='<div class="empty">Todavía no tienes listas. Pulsa «Nueva lista» para crear la primera.</div>';
}
function cloneItemsWithNewIds(items){return (items||[]).map(item=>({id:uid(),text:String(item.text??''),done:!!item.done,children:cloneItemsWithNewIds(item.children||[])}))}
function duplicateList(id){
 const source=state.lists.find(x=>x.id===id);if(!source)return;
 const copy={id:uid(),name:(source.name||'Lista')+' (copia)',icon:source.icon||icons[0],items:cloneItemsWithNewIds(source.items||[]),optionalEnabled:!!source.optionalEnabled,optionalItems:cloneItemsWithNewIds(source.optionalItems||[])};
 const index=state.lists.findIndex(x=>x.id===id);state.lists.splice(index+1,0,copy);save();render();toast('Lista duplicada. Puedes cambiarle el nombre desde Editar.');
}
function renderItems(items,host,depth,listId,isEdit,sectionKey='items'){
 if(!items.length&&depth===0){host.innerHTML=`<div class="empty">${isEdit?'Pega o añade elementos a esta lista.':'Lista vacía. Activa la edición para añadir elementos.'}</div>`;return}
 items.forEach(item=>{
  const row=document.createElement('div');row.className='item'+(item.done?' done':'')+(depth?' indent':'');row.dataset.itemId=item.id;row.dataset.section=sectionKey;
  // Indent proportionally to the actual hierarchy depth: each nested level
  // moves farther right, instead of giving every child the same 22px offset.
  row.style.marginLeft=(depth*22)+'px';
  row.innerHTML=`${isEdit?'<span class="draghandle" draggable="true" title="Arrastrar para cambiar de lugar" aria-label="Arrastrar para reordenar">⠿</span>':''}<input type="checkbox" ${item.done?'checked':''} aria-label="Marcar elemento"><span class="label">${esc(item.text)}</span><input class="edittext" value="${esc(item.text)}" aria-label="Texto del elemento">
  <div class="itemtools ${isEdit?'':'hidden'}"><button data-dir="addchild" title="Añadir subítem dentro de este elemento" ${depth>=4?'disabled':''}>＋</button><button data-dir="raise" title="Subir un puesto">↑</button><button data-dir="lower" title="Bajar un puesto">↓</button><button data-dir="child" title="Anidar bajo el elemento inmediatamente anterior en pantalla">↳</button><button data-dir="up" title="Desanidar">↰</button><button data-dir="del" title="Eliminar">×</button></div>`;
  row.querySelector('input[type=checkbox]').addEventListener('change',e=>{item.done=e.target.checked;save();render()});
  const inp=row.querySelector('.edittext');inp.addEventListener('change',()=>{item.text=inp.value.trim()||item.text;save();render()});
  row.querySelectorAll('.itemtools button').forEach(b=>b.addEventListener('click',()=>moveItem(listId,item.id,b.dataset.dir,sectionKey)));
  host.appendChild(row);
  if(isEdit){
   const handle=row.querySelector('.draghandle');
   handle.addEventListener('pointerdown',e=>{
    if(e.button!==undefined&&e.button!==0)return;
    e.preventDefault();
    clearDragMarks();
    dragState={listId,fromId:item.id,pointerId:e.pointerId};
    row.classList.add('dragging');
    handle.setPointerCapture?.(e.pointerId);
   });
   handle.addEventListener('pointermove',e=>{
    if(!dragState||dragState.fromId!==item.id||dragState.pointerId!==e.pointerId)return;
    e.preventDefault();
    clearDropMarks();
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.item');
    if(target&&!target.classList.contains('dragging')){
     const box=target.getBoundingClientRect();
     target.classList.toggle('dropbefore',e.clientY<box.top+box.height/2);
     target.classList.toggle('dropafter',e.clientY>=box.top+box.height/2);
    }
   });
   const finishDrag=e=>{
    if(!dragState||dragState.fromId!==item.id||dragState.pointerId!==e.pointerId)return;
    const current=dragState;dragState=null;
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.item');
    if(target){
     const targetId=target.dataset.itemId;
     if(targetId&&targetId!==current.fromId){
      const box=target.getBoundingClientRect();
      reorderItem(current.listId,current.fromId,targetId,e.clientY>=box.top+box.height/2,sectionKey);
     }
    }
    clearDragMarks();
   };
   handle.addEventListener('pointerup',finishDrag);
   handle.addEventListener('pointercancel',()=>{dragState=null;clearDragMarks()});
  }
  if(item.children?.length)renderItems(item.children,host,depth+1,listId,isEdit,sectionKey);
 });
}
function pasteInto(target,raw){let stack=[{level:-1,children:target}];raw.split(/\r?\n/).filter(x=>x.trim()).forEach(line=>{let lead=(line.match(/^[\t ]*/)||[''])[0],level=Math.min(4,lead.includes('\t')?lead.length:Math.floor(lead.length/2));while(stack.length>1&&stack[stack.length-1].level>=level)stack.pop();let node={id:uid(),text:line.trim(),done:false,children:[]};stack[stack.length-1].children.push(node);stack.push({level,children:node.children})})}
function act(list,action){
 if(action==='mode'){if(editingLists.has(list.id))editingLists.delete(list.id);else editingLists.add(list.id);render();return}
 if(action==='all'){const roots=[...(list.items||[]),...(list.optionalEnabled?(list.optionalItems||[]):[])];let [t,d]=counts(roots),v=!(t>0&&t===d);roots.forEach(root=>walk([root],x=>x.done=v));save();render();return}
 if(action==='optional'){list.optionalEnabled=!list.optionalEnabled;list.optionalItems=list.optionalItems||[];save();render();toast(list.optionalEnabled?'Sección Opcionales agregada':'Sección Opcionales oculta');return}
 if(action==='addoptional')openDialog('Añadir opcional','<input id="newtext" placeholder="Nombre del opcional">',()=>{let t=document.querySelector('#newtext').value.trim();if(t){list.optionalItems=list.optionalItems||[];list.optionalItems.unshift({id:uid(),text:t,done:false,children:[]})}});
 if(action==='pasteoptional')openDialog('Pegar opcionales','<p class="small">Pega tus elementos, uno por línea. Puedes usar dos espacios o tabulación al inicio para crear subelementos.</p><textarea id="pastebox" placeholder="Adaptador&#10;Cable extra&#10;  Cable corto"></textarea>',()=>{let raw=document.querySelector('#pastebox').value;if(!raw.trim())return;list.optionalItems=list.optionalItems||[];pasteInto(list.optionalItems,raw)});
 if(action==='add')openDialog('Añadir ítem','<input id="newtext" placeholder="Nombre del elemento">',()=>{let t=document.querySelector('#newtext').value.trim();if(t)list.items.unshift({id:uid(),text:t,done:false,children:[]})});
 if(action==='paste')openDialog('Pegar lista','<p class="small">Pega tus elementos, uno por línea. Puedes usar dos espacios o tabulación al inicio para crear subelementos.</p><textarea id="pastebox" placeholder="Cables&#10;  Cable de bajo&#10;  Cable XLR&#10;Afinador"></textarea>',()=>{let raw=document.querySelector('#pastebox').value;if(raw.trim())pasteInto(list.items,raw)});
 if(action==='rename')openDialog('Editar lista',`<input id="listname" value="${esc(list.name)}" placeholder="Nombre"><p class="small">Elige un icono musical</p><select id="listicon">${icons.map(x=>`<option ${x===list.icon?'selected':''}>${x}</option>`).join('')}</select>`,()=>{list.name=document.querySelector('#listname').value.trim()||list.name;list.icon=document.querySelector('#listicon').value});
 if(action==='remove')openDialog('Eliminar lista',`<p>¿Eliminar «${esc(list.name)}» y todos sus elementos?</p>`,()=>{state.lists=state.lists.filter(x=>x.id!==list.id);editingLists.delete(list.id)});
}
function openDialog(title,body,fn){document.querySelector('#dtitle').textContent=title;document.querySelector('#dbody').innerHTML=body;document.querySelector('#dok').textContent=title.toLowerCase().includes('eliminar')?'Eliminar':title.toLowerCase().includes('restaurar')?'Continuar':'Guardar';dialogAction=fn;document.querySelector('#dialog').classList.remove('hidden')}
document.querySelector('#dcancel').onclick=()=>document.querySelector('#dialog').classList.add('hidden');
document.querySelector('#dok').onclick=()=>{dialogAction?.();save();document.querySelector('#dialog').classList.add('hidden');render()};
function reorderItem(listId,fromId,toId,after,sectionKey='items'){
 const list=state.lists.find(x=>x.id===listId);if(!list)return;
 const roots=sectionKey==='optionalItems'?(list.optionalItems||[]):list.items;
 const from=locate(roots,fromId),to=locate(roots,toId);if(!from||!to)return;
 // Reorder within the same parent level only; this avoids accidentally changing nesting.
 if(from.arr!==to.arr){toast('Arrastra dentro del mismo nivel. Para anidar usa ↳.');render();return}
 const moved=from.item;from.arr.splice(from.index,1);
 const targetIndex=from.arr.findIndex(x=>x.id===toId);if(targetIndex<0){from.arr.splice(from.index,0,moved);render();return}
 from.arr.splice(targetIndex+(after?1:0),0,moved);save();render();
}
function flattenItems(items,depth=0,out=[]){
 for(const node of items){
  out.push({item:node,depth});
  flattenItems(node.children||[],depth+1,out);
 }
 return out;
}
function subtreeHeight(node){
 const kids=node.children||[];
 if(!kids.length)return 0;
 return 1+Math.max(...kids.map(subtreeHeight));
}
function moveItem(listId,id,dir,sectionKey='items'){
 const list=state.lists.find(x=>x.id===listId);if(!list)return;
 const roots=sectionKey==='optionalItems'?(list.optionalItems=list.optionalItems||[]):list.items;
 let r=locate(roots,id);if(!r)return;
 if(dir==='addchild'){
  const depth=flattenItems(roots).find(x=>x.item.id===id)?.depth??0;
  if(depth>=4){toast('Máximo 5 niveles: no puedes añadir más subniveles aquí.');return}
  openDialog('Añadir subítem',`<p class="small">Se añadirá dentro de «${esc(r.item.text)}».</p><input id="newtext" placeholder="Nombre del subítem">`,()=>{
   const t=document.querySelector('#newtext').value.trim();
   if(t){r.item.children=r.item.children||[];r.item.children.push({id:uid(),text:t,done:false,children:[]})}
  });
  return;
 }
 if(dir==='raise'||dir==='lower'){
  const nextIndex=r.index+(dir==='raise'?-1:1);
  if(nextIndex<0||nextIndex>=r.arr.length){toast(dir==='raise'?'Este elemento ya está primero en su nivel.':'Este elemento ya está último en su nivel.');return}
  const swap=r.arr[nextIndex];r.arr[nextIndex]=r.item;r.arr[r.index]=swap;
  save();render();return;
 }
 if(dir==='child'){
  // Read the previous row from the rendered list, so the rule matches
  // exactly what the user sees on screen (not merely the current array).
  const rows=[...document.querySelectorAll('#activeList .item')].filter(row=>row.dataset.section===sectionKey);
  const currentIndex=rows.findIndex(row=>row.dataset.itemId===id);
  if(currentIndex<=0){
   toast('No hay un elemento visual anterior al cual anidar este ítem.');
   return;
  }
  const previousId=rows[currentIndex-1].dataset.itemId;
  const targetRef=locate(roots,previousId);
  if(!targetRef){
   toast('No pude identificar el elemento anterior. Actualiza la lista e inténtalo de nuevo.');
   return;
  }
  const parent=targetRef.item;
  // Prevent cycles: the target cannot be this item or one of its descendants.
  if(parent.id===id){
   toast('No puedes anidar un elemento dentro de sí mismo.');
   return;
  }
  let ancestor=r.parent, isAncestor=false;
  while(ancestor){
   if(ancestor.id===parent.id){isAncestor=true;break}
   const ancestorRef=locate(roots,ancestor.id);
   ancestor=ancestorRef?ancestorRef.parent:null;
  }
  if(isAncestor){
   toast('No puedes anidar un elemento dentro de uno de sus propios antecesores.');
   return;
  }
  const targetDepth=flattenItems(roots).find(x=>x.item.id===previousId)?.depth??0;
  const resultingDeepestLevel=targetDepth+1+subtreeHeight(r.item);
  if(resultingDeepestLevel>4){
   toast('Máximo 5 niveles: no se puede anidar más este elemento.');
   return;
  }
  // Keep a reference to the target object, remove the moving item,
  // then append it as a child of the immediately previous visible row.
  r.arr.splice(r.index,1);
  parent.children=parent.children||[];
  parent.children.push(r.item);
  save();render();
  toast('Anidado dentro de «'+parent.text+'».');
  return;
 }
 if(dir==='up'){
  if(!r.parent){toast('Este elemento ya está en el nivel principal.');return}
  const parentRef=locate(roots,r.parent.id);
  if(!parentRef)return;
  r.arr.splice(r.index,1);
  parentRef.arr.splice(parentRef.index+1,0,r.item);
  save();render();return;
 }
 if(dir==='del'){
  openDialog('Eliminar elemento',`<p>¿Eliminar «${esc(r.item.text)}»${r.item.children?.length?' y todos sus subelementos':''}?</p>`,()=>{
   const current=locate(roots,id);
   if(current)current.arr.splice(current.index,1);
  });
  return;
 }
}
document.querySelector('#addList').onclick=()=>{let l=blankList(state.lists.length+1);state.lists.push(l);save();editingLists.add(l.id);activeListId=l.id;render();toast('¡Nueva lista creada! Ya puedes añadir elementos.')};
document.querySelector('#deleteLists').onclick=()=>{deleteMode=!deleteMode;render()};
document.querySelector('#backHome').onclick=()=>{activeListId=null;deleteMode=false;render()};
document.querySelector('#export').onclick=()=>{let blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='mi-checklist-respaldo.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Copia de seguridad preparada')};
document.querySelector('#import').onclick=()=>openDialog('Restaurar copia', '<p>La restauración reemplazará todas las listas actuales. ¿Quieres continuar?</p>', ()=>{document.querySelector('#file').click()});
document.querySelector('#file').onchange = async event => {
 const file = event.target.files?.[0];
 if (!file) return;
 try {
  const parsed = JSON.parse(await file.text());
  const restoredState = normalizeData(parsed); // Validate completely before replacing current data.
  state = restoredState;
  save();
  editingLists.clear();
  activeListId = null;
  render();
  toast('Copia restaurada');
 } catch (error) {
  console.warn('No se pudo restaurar la copia', error);
  toast(error instanceof SyntaxError ? 'El archivo no contiene JSON válido' : (error.message || 'El archivo no parece una copia válida'));
 } finally {
  event.target.value = '';
 }
};
render();
// Refuerza la persistencia antes de suspensiones/cierres del navegador o de iOS.
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
window.addEventListener('beforeunload', save);

// PWA: detección de versiones nuevas y actualización bajo decisión del usuario.
if ('serviceWorker' in navigator) {
 let swRegistration = null;
 let updateDismissed = false;
 let updateInProgress = false;
 let reloadingForUpdate = false;
 const prompt = document.querySelector('#updatePrompt');
 const message = document.querySelector('#updateMessage');
 const showUpdatePrompt = () => {
  if (!swRegistration?.waiting || updateDismissed || updateInProgress) return;
  message.textContent = 'Mi Checklist Musical tiene una actualización disponible. Tus listas se conservarán.';
  prompt.classList.remove('hidden');
 };
 const checkForUpdate = async () => {
  if (!swRegistration || !navigator.onLine) return;
  try { await swRegistration.update(); } catch (error) { console.warn('No se pudo comprobar si hay actualizaciones', error); }
  if (swRegistration.waiting) showUpdatePrompt();
 };
 window.addEventListener('load', async () => {
  try {
   swRegistration = await navigator.serviceWorker.register('./sw.js?v=24', {updateViaCache:'none'});
   if (swRegistration.waiting && navigator.serviceWorker.controller) showUpdatePrompt();
   swRegistration.addEventListener('updatefound', () => {
    const worker = swRegistration.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
     if (worker.state === 'installed' && navigator.serviceWorker.controller) setTimeout(showUpdatePrompt, 250);
    });
   });
   checkForUpdate();
   window.addEventListener('pageshow', () => { if (document.visibilityState === 'visible') { updateDismissed = false; checkForUpdate(); } });
   document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { updateDismissed = false; checkForUpdate(); }
   });
   window.addEventListener('focus', () => { updateDismissed = false; checkForUpdate(); });
   setInterval(checkForUpdate, 5 * 60 * 1000);
   navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadingForUpdate) return;
    reloadingForUpdate = true;
    window.location.reload();
   });
  } catch (error) {
   console.warn('No se pudo comprobar la actualización de la app', error);
  }
 });
 document.querySelector('#updateNow').addEventListener('click', () => {
  save();
  if (!swRegistration?.waiting) { prompt.classList.add('hidden'); checkForUpdate(); return; }
  updateInProgress = true;
  document.querySelector('#updateNow').disabled = true;
  document.querySelector('#updateNow').textContent = 'ACTUALIZANDO…';
  swRegistration.waiting.postMessage({type:'SKIP_WAITING'});
 });
 document.querySelector('#updateLater').addEventListener('click', () => {
  updateDismissed = true;
  prompt.classList.add('hidden');
 });
}
