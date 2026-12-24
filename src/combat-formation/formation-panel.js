'use strict';
// CONQUER — regiment command bar (DOM only). A small icon bar, bottom left, shown while the
// combat selection contains regiment soldiers: four stance icons and six formation icons.
// No figures or text (decision 15/12/2026): the button tooltips name the command.
// Everything goes through ConquerFormationGame and its battle AI; this file keeps no state
// besides the DOM. Attack: with regiments selected, click an enemy regiment.
(function(){
  const W=window;
  const svg=body=>'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  const dots=pts=>pts.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1.7" fill="currentColor" stroke="none"/>').join('');
  const STANCE=[
    ['hold','Tieni: fermi sul posto',svg('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>')],
    ['defensive','Difesa: fermi, contro-caricano chi si avvicina',svg('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v7M9 12l3 3 3-3"/>')],
    ['aggressive','Assalto: cercano il nemico, caricano, inseguono',svg('<path d="M5 19L17 7M14 6h4v4M19 19L7 7M10 6H6v4"/>')],
    ['elusive','Elusiva: ripiegano se la mischia si avvicina',svg('<path d="M19 12H6M11 7l-5 5 5 5"/>')]
  ];
  const FORMS=[
    ['line','Linea: tirano tutti gli arcieri (solo le prime due file tirano); si sfonda facilmente',svg(dots([[3,12],[7.5,12],[12,12],[16.5,12],[21,12]]))],
    ['block','Blocco: il morale si logora meno',svg(dots([[6,7],[12,7],[18,7],[6,12],[12,12],[18,12],[6,17],[12,17],[18,17]]))],
    ['column','Colonna: marcia più veloce; debole sui fianchi',svg(dots([[9,4],[15,4],[9,9.3],[15,9.3],[9,14.6],[15,14.6],[9,20],[15,20]]))],
    ['wedge','Cuneo (cavalleria): carica più violenta e più profonda; debole sui fianchi',svg(dots([[12,5],[8.5,10],[15.5,10],[5,15],[12,15],[19,15],[3,20],[21,20]]))],
    ['square','Quadrato',svg(dots([[5,5],[12,5],[19,5],[5,12],[19,12],[5,19],[12,19],[19,19]]))],
    ['loose','Sciolta',svg(dots([[4,6],[13,4],[20,9],[8,12],[16,15],[5,19],[12,20],[20,20]]))]
  ];
  let root=null;

  function build(){
    root=document.createElement('div');
    root.id='regimentPanel';root.setAttribute('role','toolbar');root.setAttribute('aria-label','Comandi reggimento');
    root.innerHTML='<style>#regimentPanel{position:fixed;left:64px;bottom:12px;z-index:40;display:flex;flex-direction:column;gap:4px;align-items:flex-start;'+
      'background:rgba(28,24,20,.9);border:1px solid #6b5a43;border-radius:8px;padding:4px;box-shadow:0 3px 10px rgba(0,0,0,.4)}'+
      '#regimentPanel[hidden]{display:none}#regimentPanel .rp-group{display:flex;gap:2px}'+
      '#regimentPanel .rp-sep{height:1px;align-self:stretch;background:#4a3f31}'+
      '#regimentPanel button{width:30px;height:30px;display:grid;place-items:center;padding:0;background:#3b3228;color:#e8dcc6;'+
      'border:1px solid #6b5a43;border-radius:5px;cursor:pointer}#regimentPanel button:hover{background:#4a3f31}'+
      '#regimentPanel button.on{background:#8a6a33;border-color:#d0a75a;color:#fff}'+
      '#regimentPanel .rp-ground{font:11px/1.3 sans-serif;color:#e8dcc6;padding:1px 4px}#regimentPanel .rp-ground[hidden]{display:none}</style>';
    const group=(list,attr)=>{const g=document.createElement('div');g.className='rp-group';
      for(const [v,title,icon] of list){const b=document.createElement('button');b.type='button';b.dataset[attr]=v;b.title=title;b.setAttribute('aria-label',title);b.innerHTML=icon;g.append(b)}
      return g};
    const sep=document.createElement('div');sep.className='rp-sep';
    // Mud or snow slowing the march (settlement-weather.js), with the share it takes off.
    const ground=document.createElement('div');ground.className='rp-ground';ground.dataset.ground='';ground.hidden=true;
    root.append(group(STANCE,'stance'),sep,group(FORMS,'form'),ground);
    root.addEventListener('click',onClick);
    root.hidden=true;document.body.append(root);
  }
  function ctx(){
    const FG=W.ConquerFormationGame,C=W.ConquerCombat,ai=FG?.ai?.();
    if(!FG||!C||!ai||!FG.engine())return null;
    const sel=new Set(C.selectedUnitIds?.()||[]);if(!sel.size)return null;
    const units=(C.units?.()||[]).filter(u=>sel.has(u.id));
    const ids=FG.regimentIdsOf(units);if(!ids.length)return null;
    return{FG,ai,ids,E:FG.engine()};
  }
  function onClick(e){
    const b=e.target.closest('button');if(!b)return;
    const c=ctx();if(!c)return;
    if(b.dataset.stance)c.ai.setStance(c.ids,b.dataset.stance);
    else if(b.dataset.form)for(const id of c.ids)c.FG.setFormation(id,b.dataset.form);
    sync();
  }
  function sync(){
    const c=ctx();
    if(!c){if(root)root.hidden=true;return}
    if(!root)build();
    root.hidden=false;
    const {ai,ids,E}=c,infos=ids.map(ai.info);
    root.querySelectorAll('[data-stance]').forEach(b=>b.classList.toggle('on',infos.every(i=>i.stance===b.dataset.stance)));
    root.querySelectorAll('[data-form]').forEach(b=>b.classList.toggle('on',ids.every(id=>E.get(id).type===b.dataset.form)));
    const g=root.querySelector('[data-ground]');
    if(g){
      const label=typeof W.weatherGroundLabel==='function'?W.weatherGroundLabel():'';
      const cav=ids.some(id=>E.get(id)?.unitClass==='cavalry');
      const f=label&&typeof W.weatherGroundFactor==='function'?W.weatherGroundFactor(cav):1;
      g.hidden=!(f<1);
      if(f<1)g.textContent='Marcia rallentata '+(label==='neve'?'dalla neve':'dal fango')+': −'+Math.round((1-f)*100)+'%';
    }
  }
  W.ConquerFormationPanel={sync,hide(){if(root)root.hidden=true}};
})();
