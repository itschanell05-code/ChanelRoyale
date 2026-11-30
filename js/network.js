// La identidad de cada invitado procede del canal WebRTC que abrió el anfitrión.
const $ = id => document.getElementById(id);
const roster = {
 Artemis:['Usa botiquines y come hongos más rápido.','#ba83ca','#e7b69a','M62 125V72Q58 32 100 33Q150 35 141 91L137 134L127 108V79L111 62Q90 83 71 82Z'],
 Apola:['Corre más rápido.','#eaa45f','#aa7459','M67 85Q52 54 77 43Q81 16 106 28Q134 15 139 48Q154 57 136 89L124 71L99 62L73 83Z'],
 Polux:['Empieza con 20 HP adicionales.','#75b8bc','#c39279','M65 86L67 54L82 40L120 37L137 49L137 85L126 68L76 70Z'],
 Castor:['Reanima a sus compañeros más rápido.','#92a4e4','#dfaf93','M64 83L62 58L79 42L73 36L108 31L138 46L142 68L131 85L123 64L94 73L77 68Z']
};
const names=Object.keys(roster), maps=['Bosa','Chapinero','Usme'];
const limit=50, prefix='chanelroyale-v1-', protocol=1;
let peer=null, uplink=null, state=null, host=false, busy=false, character=names[0], deadline;
const guests=new Map();
const note=text=>{$('status').textContent=text;};
const profile=()=>({name:$('nick').value.trim().slice(0,22),character,extra:$('extra').value});
function valid(p){return p && typeof p.name==='string' && p.name.trim().length>0 && p.name.length<=22 && names.includes(p.character) && (p.extra===''||names.includes(p.extra)&&p.extra!==p.character);}
function choose(n){
 const last=$('extra').value;character=n;
 $('extra').replaceChildren(new Option('Ninguna',''),...names.filter(x=>x!==n).map(x=>new Option(x+' · '+roster[x][0],x)));
 if(last!==n)$('extra').value=last;
 $('hero').textContent=n;$('ability').textContent=roster[n][0];
 $('portrait').style.setProperty('--suit',roster[n][1]);$('portrait').style.setProperty('--skin',roster[n][2]);dispatchEvent(new CustomEvent('hero',{detail:n}));
 for(const b of $('choices').children)b.setAttribute('aria-pressed',String(b.textContent===n));
}
for(const n of names){const b=document.createElement('button');b.textContent=n;b.onclick=()=>choose(n);$('choices').append(b);}choose(character);
function counts(){return ['red','blue'].map(t=>state.players.filter(p=>p.team===t).length);}
function restriction(){
 const [a,b]=counts();if(state.bots)return '';
 if(state.players.length<2)return 'Se necesitan dos participantes o relleno con bots.';
 return state.mode==='teams'&&a!==b?'Iguala los equipos o activa el relleno con bots.':'';
}
export const connectedRoom=()=>Boolean(state);
function draw(){
 const locked=busy||!!state;
 for(const el of [...$('choices').children,$('nick'),$('extra'),$('create'),$('invite'),$('join').querySelector('button')])el.disabled=locked;
 $('practice').disabled=locked;$('room').hidden=!state;$('link').textContent=state?(host?'Anfitrión':'Invitado'):busy?'Conectando…':'Fuera de sala';
 if(!state)return;
 $('code').textContent=state.code;$('count').textContent=state.players.length+' / '+limit;
 $('map').value=state.map;$('mode').value=state.mode;$('bots').checked=state.bots;
 for(const id of ['map','mode','bots'])$(id).disabled=!host||state.started;
 $('swap').hidden=state.mode==='solo';$('swap').disabled=state.started;
 $('start').hidden=!host;$('start').disabled=state.started||!!restriction();
 $('rule').textContent=state.started?'Alineación confirmada.':restriction();
 $('teams').replaceChildren();
 for(const team of state.mode==='solo'?['solo']:['red','blue']){
  const section=document.createElement('section'),title=document.createElement('b'),list=document.createElement('ul');
  section.className=team;title.textContent={solo:'Participantes',red:'Equipo rojo',blue:'Equipo azul'}[team];
  for(const p of state.players.filter(p=>team==='solo'||p.team===team)){const li=document.createElement('li');li.textContent=p.name+' · '+p.character;list.append(li);}
  section.append(title,list);$('teams').append(section);
 }
}
function broadcast(){draw();for(const c of guests.values())if(c.open)c.send({kind:'room',state});}
function reset(message){
 clearTimeout(deadline);const old=peer;peer=null;uplink=null;guests.clear();state=null;busy=false;host=false;old?.destroy();draw();note(message);
}
function add(id,p,isBot=false){
 const [a,b]=counts();state.players.push({id,name:p.name.trim(),character:p.character,extra:p.extra,team:a<=b?'red':'blue',bot:isBot});
}
function swap(id){
 const p=state.players.find(x=>x.id===id);if(!p||state.started||state.mode!=='teams')return;
 const other=p.team==='red'?'blue':'red';
 if(state.players.filter(x=>x.team===other).length>=25){const msg='El otro equipo está lleno.';if(id===peer.id)note(msg);else guests.get(id)?.send({kind:'notice',msg});return;}
 p.team=other;broadcast();
}
function accept(c){
 if(!host||!state||state.started||state.players.length+pending()>=limit||guests.has(c.peer)){c.on('open',()=>{c.send({kind:'notice',msg:'Sala completa o cerrada.'});setTimeout(()=>c.close(),250);});return;}
 guests.set(c.peer,c);const timer=setTimeout(()=>c.close(),10000);
 c.on('data',m=>{
  if(!state||guests.get(c.peer)!==c||!m)return;
  const admitted=state.players.some(p=>p.id===c.peer);
  if(!admitted){
   if(state.started||m.kind!=='join'||m.version!==protocol||!valid(m.profile)){c.close();return;}
   clearTimeout(timer);add(c.peer,m.profile);broadcast();return;
  }
  if(m.kind==='swap')swap(c.peer);
  if(m.kind==='input'&&state.started&&m.bytes instanceof ArrayBuffer&&m.bytes.byteLength<=256)
   dispatchEvent(new CustomEvent('royale-input',{detail:{id:c.peer,bytes:m.bytes}}));
 });
 const drop=()=>{clearTimeout(timer);if(guests.get(c.peer)!==c)return;guests.delete(c.peer);
  if(state){state.players=state.players.filter(p=>p.id!==c.peer);broadcast();}};
 c.on('close',drop);c.on('error',drop);
}
function pending(){return [...guests.keys()].filter(id=>!state.players.some(p=>p.id===id)).length;}
function connect(create){
 const p=profile(),code=create?Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join(''):$('invite').value.trim().toUpperCase();
 if(!valid(p)){note('Escribe tu apodo.');$('nick').focus();return;}
 if(!/^[A-Z2-9]{6}$/.test(code)){note('Escribe las seis letras o números del código.');return;}
 if(!window.Peer){note('Falta cargar PeerJS. Revisa la conexión y recarga la página.');return;}
 busy=true;host=create;draw();note('');
 let current;
 try{current=new Peer(create?prefix+code:undefined,{secure:true});}catch{reset('No se pudo abrir WebRTC.');return;}
 peer=current;deadline=setTimeout(()=>reset('Tiempo agotado. Comprueba el código y la red.'),18000);
 current.on('connection',c=>{if(peer===current&&host)accept(c);else c.close();});
 current.on('error',e=>{if(peer!==current)return;if(host&&state){note(e.message);return;}reset(e.message);});
 current.on('open',()=>{
  if(peer!==current)return;
  if(create){clearTimeout(deadline);busy=false;state={code,map:'Bosa',mode:'solo',bots:false,started:false,players:[]};add(peer.id,p);broadcast();return;}
  const c=current.connect(prefix+code,{reliable:true});uplink=c;
  c.on('open',()=>c.send({kind:'join',version:protocol,profile:p}));
  let reason='Se cerró la sala del anfitrión.';
  c.on('data',m=>{if(peer!==current||!m)return;
   if(m.kind==='notice'){reason=m.msg;note(reason);}
   if(m.kind==='room'){const first=m.state.started&&!state?.started;clearTimeout(deadline);busy=false;state=m.state;draw();if(first)started();}
   if(m.kind==='snapshot'&&state?.started)dispatchEvent(new CustomEvent('royale-snapshot',{detail:m.bytes}));
  });
  c.on('close',()=>{if(peer===current)reset(reason);});c.on('error',()=>{if(peer===current)reset('Se perdió la conexión con la sala.');});
 });
}
function started(){dispatchEvent(new CustomEvent('royale-start',{detail:structuredClone(state)}));}
$('create').onclick=()=>connect(true);$('join').onsubmit=e=>{e.preventDefault();connect(false);};
$('leave').onclick=()=>reset('Saliste de la sala.');
$('swap').onclick=()=>host?swap(peer.id):uplink?.send({kind:'swap'});
for(const id of ['map','mode','bots'])$(id).onchange=()=>{
 if(!host||state.started)return;state.map=maps.includes($('map').value)?$('map').value:'Bosa';state.mode=$('mode').value;state.bots=$('bots').checked;broadcast();};
$('start').onclick=()=>{
 if(!host||state.started||restriction())return;
 if(state.bots)while(state.players.length<limit){const i=state.players.length;add('bot:'+i,{name:'Bot '+(i+1),character:names[i%4],extra:''},true);}
 state.started=true;broadcast();started();
};
export function sendInput(bytes){if(!state?.started||!(bytes instanceof ArrayBuffer)||bytes.byteLength>256)return;
 if(host)dispatchEvent(new CustomEvent('royale-input',{detail:{id:peer?.id??"local",bytes}}));else uplink?.send({kind:'input',bytes});}
export function publishSnapshot(bytes){if(host&&state?.started&&bytes instanceof ArrayBuffer)for(const c of guests.values())if(c.open&&c.dataChannel.bufferedAmount<65536)c.send({kind:'snapshot',bytes});}
export function session(){return {id:peer?.id??"local",host,room:structuredClone(state)};}
draw();

$('practice').onclick=()=>{if(state||busy)return;host=true;state={code:'LOCAL',map:$('practice-map').value,mode:$('practice-mode').value,bots:true,started:false,players:[]};const p=profile();add('local',{...p,name:p.name||'Chanel'});$('start').onclick();};
export function leaveMatch(){reset('Saliste de la partida.');}
