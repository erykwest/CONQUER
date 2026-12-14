'use strict';
// CONQUER — regiment command panel (DOM only). Shown while the combat selection contains
// regiment soldiers: stance, charge mode, fire at will, formation, stop / retreat, the
// regiment's morale and current target, and who commands the player's army (you or the AI).
// Everything goes through ConquerFormationGame / its battle AI: this file holds no state of
// its own besides the DOM. Attack a target: with regiments selected, click an enemy regiment.
(function(){
  const W=window;
  const STANCE=[['hold','Tieni','Fermi sul posto, si girano verso il nemico'],['defensive','Difesa','Fermi; contro-carica un nemico entro 4 U'],
    ['aggressive','Assalto','Cercano il nemico più vicino, caricano entro il raggio, inseguono chi fugge'],['elusive','Elusiva','Ripiegano se la mischia si avvicina']];
  const CHARGE=[[null,'Auto','Carica entro il raggio'],[true,'Sempre','Corre fino al contatto'],[false,'Mai','Avanza al passo, senza carica']];
  const FORMS=[['line','Linea'],['block','Blocco'],['column','Colonna'],['wedge','Cuneo'],['square','Quadrato'],['loose','Sciolta']];
  const MORALE={steady:['saldo','#5fae5f'],shaken:['scosso','#d6b440'],wavering:['vacillante','#e07b39'],rout:['in rotta','#d0453a']};
  const PHASE={hold:'in posizione',approach:'avanza',charge:'carica',melee:'in mischia',shoot:'tira',fallback:'ripiega',flank:'aggira',pursuit:'insegue',manual:'in marcia (ordine)'};
  let root=null,timer=0;

  function el(tag,attrs,text){const e=document.createElement(tag);for(const k in attrs||{})e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;return e}
  function build(){
    root=el('div',{id:'regimentPanel',role:'region','aria-label':'Comandi reggimento'});
    root.innerHTML='<style>#regimentPanel{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:40;background:rgba(28,24,20,.92);color:#eee;'+
      'font:12px/1.3 system-ui,sans-serif;border:1px solid #6b5a43;border-radius:8px;padding:8px 10px;min-width:430px;max-width:min(640px,96vw);box-shadow:0 4px 14px rgba(0,0,0,.45)}'+
      '#regimentPanel[hidden]{display:none}#regimentPanel .rp-head{display:flex;justify-content:space-between;gap:10px;margin-bottom:6px}'+
      '#regimentPanel .rp-title{font-weight:700}#regimentPanel .rp-row{display:flex;align-items:center;gap:4px;margin:3px 0;flex-wrap:wrap}'+
      '#regimentPanel .rp-row>span{width:74px;color:#bba98e}#regimentPanel button{background:#3b3228;color:#eee;border:1px solid #6b5a43;border-radius:4px;padding:3px 7px;cursor:pointer;font:inherit}'+
      '#regimentPanel button.on{background:#8a6a33;border-color:#d0a75a}#regimentPanel button:disabled{opacity:.4;cursor:default}'+
      '#regimentPanel .rp-bar{display:inline-block;width:90px;height:7px;background:#222;border-radius:3px;overflow:hidden;vertical-align:middle;margin-right:6px}'+
      '#regimentPanel .rp-bar i{display:block;height:100%}#regimentPanel .rp-hint{color:#9a8c78;margin-top:4px}</style>'+
      '<div class="rp-head"><div class="rp-title"></div><div class="rp-morale"></div></div>'+
      '<div class="rp-status"></div>'+
      '<div class="rp-row" data-group="stance"><span>Attitudine</span></div>'+
      '<div class="rp-row" data-group="charge"><span>Carica</span></div>'+
      '<div class="rp-row" data-group="fire"><span>Arcieri</span></div>'+
      '<div class="rp-row" data-group="form"><span>Formazione</span></div>'+
      '<div class="rp-row" data-group="cmd"><span>Ordini</span></div>'+
      '<div class="rp-row" data-group="army"><span>Esercito</span></div>'+
      '<div class="rp-hint">Clic sul terreno: marcia · clic su un reggimento nemico: attacco (bersaglio fisso)</div>';
    const row=g=>root.querySelector('[data-group="'+g+'"]');
    for(const [v,l,t] of STANCE)row('stance').append(el('button',{'data-stance':v,title:t},l));
    CHARGE.forEach(([v,l,t],i)=>row('charge').append(el('button',{'data-charge':String(i),title:t},l)));
    row('fire').append(el('button',{'data-fire':'1',title:'Tirano da soli al nemico più vicino in gittata'},'Tiro a volontà'));
    for(const [v,l] of FORMS)row('form').append(el('button',{'data-form':v},l));
    row('cmd').append(el('button',{'data-cmd':'stop',title:'Fermi subito'},'Alt'),el('button',{'data-cmd':'retreat',title:'Indietreggiano di 10 U fronte al nemico'},'Ritirata'),
      el('button',{'data-cmd':'untarget',title:'Lascia il bersaglio fisso'},'Lascia bersaglio'));
    row('army').append(el('button',{'data-army':'',title:'Comandi tu i reggimenti'},'Giocatore'),el('button',{'data-army':'defend',title:'L’IA comanda il tuo esercito in difesa'},'IA difesa'),
      el('button',{'data-army':'attack',title:'L’IA comanda il tuo esercito all’attacco'},'IA attacco'),
      el('button',{'data-army':'commander',title:'Un generale IA comanda il tuo esercito: ali, centro, riserva, ritirata generale'},'IA comandante'));
    root.addEventListener('click',onClick);
    root.hidden=true;document.body.append(root);
  }
  function ctx(){
    const FG=W.ConquerFormationGame,C=W.ConquerCombat,ai=FG?.ai?.();
    if(!FG||!C||!ai||!FG.engine())return null;
    const sel=new Set(C.selectedUnitIds?.()||[]);if(!sel.size)return null;
    const units=(C.units?.()||[]).filter(u=>sel.has(u.id));
    const ids=FG.regimentIdsOf(units);if(!ids.length)return null;
    return{FG,ai,ids,E:FG.engine(),side:FG.engine().get(ids[0]).side};
  }
  function onClick(e){
    const b=e.target.closest('button');if(!b)return;
    const c=ctx();if(!c)return;
    const {FG,ai,ids,E}=c;
    if(b.dataset.stance)ai.setStance(ids,b.dataset.stance);
    else if(b.dataset.charge!=null)ai.setChargeMode(ids,CHARGE[+b.dataset.charge][0]);
    else if(b.dataset.fire){const on=!ids.every(id=>ai.info(id).fireAtWill);ai.setFireAtWill(ids,on)}
    else if(b.dataset.form)for(const id of ids)FG.setFormation(id,b.dataset.form);
    else if(b.dataset.cmd==='stop'){ai.manualMove(ids);for(const id of ids)FG.stop(id);ai.setStance(ids,'hold')}
    else if(b.dataset.cmd==='retreat'){
      ai.manualMove(ids);
      for(const id of ids){const r=E.get(id);FG.retreat(id,{x:r.ax-Math.cos(r.h)*10,y:r.ay-Math.sin(r.h)*10})}
    }else if(b.dataset.cmd==='untarget')ai.clearTarget(ids);
    else if(b.dataset.army!=null)ai.setDoctrine(c.side,b.dataset.army||null);
    sync();
  }
  function sync(){
    const c=ctx();
    if(!c){if(root)root.hidden=true;if(timer){clearInterval(timer);timer=0}return}
    if(!root)build();
    root.hidden=false;
    if(!timer)timer=setInterval(sync,500);
    const {ai,ids,E,side}=c,infos=ids.map(ai.info);
    const one=infos.length===1?infos[0]:null,men=infos.reduce((s,i)=>s+i.alive,0);
    root.querySelector('.rp-title').textContent=one?'Reggimento '+one.id+' · '+men+' uomini':infos.length+' reggimenti · '+men+' uomini';
    const worst=infos.reduce((w,i)=>i.morale<w.morale?i:w,infos[0]);
    const [label,col]=MORALE[worst.moraleState]||['?','#888'];
    const pct=Math.max(0,Math.min(1,worst.morale));
    root.querySelector('.rp-morale').innerHTML='<span class="rp-bar"><i style="width:'+(pct*100).toFixed(0)+'%;background:'+col+'"></i></span>'+
      'Morale '+label+(worst.panic>.01?' · panico '+(worst.panic*100).toFixed(0)+'%':'');
    const st=one?(PHASE[one.phase]||one.state)+(one.lockId?' · bersaglio fisso '+one.lockId:one.targetId?' · contro '+one.targetId:'')+(one.pursuing?' · insegue '+one.pursuing:''):
      infos.filter(i=>i.phase==='melee').length+' in mischia, '+infos.filter(i=>i.routed).length+' in rotta';
    root.querySelector('.rp-status').textContent=st;
    const all=(k,v)=>infos.every(i=>i[k]===v);
    root.querySelectorAll('[data-stance]').forEach(b=>b.classList.toggle('on',all('stance',b.dataset.stance)));
    root.querySelectorAll('[data-charge]').forEach(b=>b.classList.toggle('on',all('chargeMode',CHARGE[+b.dataset.charge][0])));
    const archers=infos.filter(i=>i.unitClass==='archer');
    const fire=root.querySelector('[data-fire]');fire.disabled=!archers.length;fire.classList.toggle('on',archers.length>0&&archers.every(i=>i.fireAtWill));
    root.querySelectorAll('[data-form]').forEach(b=>b.classList.toggle('on',ids.every(id=>E.get(id).type===b.dataset.form)));
    const doc=ai.doctrine()[side]||'';
    root.querySelectorAll('[data-army]').forEach(b=>b.classList.toggle('on',b.dataset.army===doc));
    const K=c.FG.commander?.();
    if(K&&doc==='commander'){const g=K.info(side),grp=g.groups[ids[0]];
      root.querySelector('.rp-status').textContent+=' · generale: '+(g.plan||'…')+(grp?' · '+(K.LABEL[grp]||grp):'')+' · nemici noti '+g.known}
  }
  W.ConquerFormationPanel={sync,hide(){if(root)root.hidden=true}};
})();
