const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
/* ---------- course data: edit here ---------- */
const S=[
{t:"Clocks and waveforms",l:["Clocks and","waveforms"],d:1,y:1,can:"read any timing diagram in the three PDFs.",
 L:["What happens at a rising clock edge","How to read a timing diagram","Install Verilator, run your first module"],
 B:[["reset_polarity_flipped","HRESETn is active low; this block resets when it is high"],["register_misses_the_edge","the register looks one edge too late"]],
 R:[["C","10–11","how the diagrams are drawn"],["C","72","clock and reset rules"]]},
{t:"Why a chip needs a bus",l:["Why a chip","needs a bus"],d:1,y:1.45,can:"draw the block diagram of a small chip from memory.",
 L:["One processor, many blocks, shared wires","AHB for speed, APB for simple parts","Manager, subordinate, decoder, mux"],
 B:[["two_blocks_same_address","two subordinates answer one address"]],
 R:[["A","14–25","the three buses and where each fits"],["C","14–18","the same picture, 2021 words"]]},
{t:"APB: the easy bus",l:["APB: the","easy bus"],d:2,y:2,can:"build a block of registers that a bus can read and write.",
 L:["IDLE, SETUP, ENABLE","One write, one read","Build an APB register block"],
 B:[["penable_high_in_setup","the enable arrives one cycle early",0],["write_lands_twice","the register updates in SETUP as well as ENABLE"],["paddr_drops_in_enable","the address changes before the transfer ends"]],
 R:[["A","166–170","the whole protocol in five pages"]]},
{t:"AHB: two phases at once",l:["AHB: two","phases at once"],d:3,y:2.65,can:"explain why the address of one transfer overlaps the data of the last.",
 L:["Address now, data next","HREADY: everyone waits","IDLE, BUSY, NONSEQ, SEQ"],
 B:[["data_phase_uses_live_address","the write goes to the next transfer's address"],["samples_without_hready","a subordinate grabs an address while the bus is waiting"],["idle_taken_as_a_transfer","an IDLE cycle writes to memory"]],
 R:[["C","28–31","basic transfers and transfer types"]]},
{t:"Bursts and sizes",l:["Bursts","and sizes"],d:3,y:3.15,can:"work out every address in a wrapping burst by hand.",
 L:["HSIZE and byte lanes","Bursts that count up, bursts that wrap","The 1KB rule","Write strobes"],
 B:[["wrap4_forgets_to_wrap","the third address walks out of the block",1],["burst_walks_over_1kb","a burst crosses into another subordinate",2],["halfword_on_the_wrong_lane","the right data on the wrong eight wires"],["strobe_ignored","bytes that should survive get overwritten"]],
 R:[["C","33–39","size, strobes, bursts"],["C","64","which byte travels on which wires"],["C","69–70","narrow and wide parts together"]]},
{t:"Waits and errors",l:["Waits","and errors"],d:4,y:3.75,can:"say what may and may not change while HREADY is low.",
 L:["What may change during a wait","Why ERROR takes two cycles","Cancel the burst, or carry on"],
 B:[["address_moves_while_waiting","the address changes twice in one wait",3],["busy_ends_a_fixed_burst","an INCR4 stops before its last beat",4],["one_cycle_error","ERROR is over too fast to react to",5]],
 R:[["C","40–44","the rules during wait states"],["C","60–61","responses and the two-cycle ERROR"]]},
{t:"Build the interconnect",l:["Build the","interconnect"],d:4,y:4.1,can:"connect one manager to several subordinates, and AHB to APB.",
 L:["The decoder and the default subordinate","The return mux, one phase behind","The AHB to APB bridge"],
 B:[["mux_follows_the_address_phase","read data comes back from the wrong block"],["hole_in_the_map","nobody answers an unused address"],["bridge_drops_back_to_back","the second of two writes disappears"]],
 R:[["C","54–57","decoding and the mux"],["A","172–174","what the bridge does"],["A","178–182","AHB and APB side by side"]]},
{t:"Sharing the bus",l:["Sharing","the bus"],d:5,y:4.6,can:"let two managers use one memory without corrupting it.",
 L:["Request, grant, lock","SPLIT and RETRY, from the 1999 spec","Exclusive access in AHB5"],
 B:[["grant_switches_mid_wait","the address bus changes hands too early"],["split_forgets_who_asked","the subordinate never releases the right manager"],["exclusive_write_always_wins","the write succeeds even after someone else wrote"]],
 R:[["A","57–58","SPLIT and RETRY in short"],["A","62–73","arbitration and split transfers"],["C","32","locked transfers"],["C","82–85","exclusive transfers"]]},
{t:"Prove it works",l:["Prove","it works"],d:5,y:5,can:"catch all the bugs above automatically.",
 L:["Protocol rules as assertions","Random traffic that stays legal","A UVM agent for AHB","Scoreboard and coverage"],
 B:[["checker_only_sees_zero_wait","passes until the first wait state"],["random_burst_breaks_1kb","the constraint allows an illegal start address"],["monitor_pairs_the_wrong_phase","each address is logged with the wrong data"]],
 R:[["C","74–75","when each signal must be valid"]],
 X:"Before this stage, do brokenBench itself: learn (14 exercises), then sv (16), uvm (8) and csr (6). It teaches the language this stage relies on."}];
const TONE=i=>`var(--t${i+1})`, BOOK={A:"AMBA 2 (1999)",L:"AHB-Lite (2006)",C:"AHB Issue C (2021)"};

/* ---------- progress ---------- */
let P={};try{P=JSON.parse(localStorage.getItem("amba-lab")||"{}")}catch(e){}
const save=()=>{try{localStorage.setItem("amba-lab",JSON.stringify(P))}catch(e){}};
const items=S.flatMap((s,i)=>[...s.L.map((t,j)=>({id:`L${i}-${j}`,i,t,k:"Lesson"})),...s.B.map((b,j)=>({id:`B-${b[0]}`,i,t:b[0]+".sv",k:"Fix"}))]);
const nL=S.reduce((n,s)=>n+s.L.length,0),nB=S.reduce((n,s)=>n+s.B.length,0);
$("#sum").textContent=`${S.length} stages, ${nL} visual lessons, ${nB} broken files to fix. One idea, one bug, one checker that says PASS. Stage 1 is ready.`;

/* ---------- curve ---------- */
let sel=0;
const X0=72,SW=108,px=i=>X0+i*SW,py=y=>470-(y-1)*96;
const ys=[...S.map(s=>s.y),5.22];
function bz(i,t){const a=[px(i),py(ys[i])],b=[px(i+1),py(ys[i+1])],m=(a[0]+b[0])/2,u=1-t;
 return[u*u*u*a[0]+3*u*u*t*m+3*u*t*t*m+t*t*t*b[0],u*u*u*a[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t*t*t*b[1]]}
const segD=i=>{const m=(px(i)+px(i+1))/2;return`M${px(i)} ${py(ys[i])}C${m} ${py(ys[i])} ${m} ${py(ys[i+1])} ${px(i+1)} ${py(ys[i+1])}`};
function drawCurve(first){
 let h="";
 ["","new","easy","medium","hard","expert"].forEach((w,d)=>{if(d)h+=`<path class="grid" d="M62 ${py(d)}H1076"/><text class="ax" x="6" y="${py(d)+4}">${w}</text>`});
 S.forEach((s,i)=>h+=`<path class="area ${i==sel?"on":""}" fill="${TONE(i)}" d="${segD(i)}V548H${px(i)}Z"/>`);
 S.forEach((s,i)=>{h+=`<path class="seg ${first?"draw":""}" ${first?`style="animation-duration:.22s;animation-delay:${i*.17}s"`:""} pathLength="1" stroke-dasharray="1" d="${segD(i)}"/>`;
  const its=items.filter(x=>x.i==i),f=its.filter(x=>P[x.id]).length/its.length;
  if(f)h+=`<path class="segd" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-f}" d="${segD(i)}"/>`;
  its.forEach((x,j)=>{const[a,b]=bz(i,.25+.6*j/(its.length-1)),c=`class="mk ${P[x.id]?"done":""}"`;
   h+=x.k=="Lesson"?`<circle ${c} cx="${a}" cy="${b}" r="4.6"/>`:`<rect ${c} x="${a-4.4}" y="${b-4.4}" width="8.800" height="8.800" rx="1.500"/>`})});
 S.forEach((s,i)=>{const x=px(i),y=py(s.y);
  h+=`<g class="node ${i==sel?"on":""}" data-i="${i}" tabindex="0" role="button" aria-label="Stage ${i+1}: ${s.t}"><g class="${first?"pop":""}" style="animation-delay:${i*.17}s">
  <rect class="box" x="${x-19}" y="${y-19}" width="38" height="38" rx="10" fill="${TONE(i)}"/><text class="n" x="${x}" y="${y+6}">${i+1}</text>
  <text class="lab" x="${x}" y="${y+46}">${s.l[0]}</text><text class="lab" x="${x}" y="${y+62}">${s.l[1]}</text></g></g>`});
 const ex=px(9),ey=py(ys[9]);
 h+=`<g class="${first?"pop":""}" style="animation-delay:1.6s"><path d="M${ex} ${ey}v-44h-34l8 11-8 11h34" fill="var(--hot)" stroke="var(--edge)" stroke-width="2" stroke-linejoin="round" transform="translate(0 0)"/><text class="ax" x="${ex+32}" y="${ey-56}" text-anchor="end" style="fill:var(--ink);font-weight:700">Final project: your own bus</text></g>`;
 $("#curve").innerHTML=h;
 $("#slist").innerHTML=S.map((s,i)=>`<button data-i="${i}" aria-pressed="${i==sel}" style="--tone:${TONE(i)}"><b>${i+1}</b>${s.t}${bars(s.d)}</button>`).join("");
}
const bars=d=>`<span class="bars" role="img" aria-label="difficulty ${d} of 5">${[1,2,3,4,5].map(n=>`<i class="${n<=d?"f":""}"></i>`).join("")}</span>`;
function info(){const s=S[sel],i=sel,c=(id,a,b,cl,btn)=>`<label class="it ${cl}"><input type="checkbox" data-id="${id}" ${P[id]?"checked":""}><span>${a}${b?`<small>${b}</small>`:""}</span>${btn||""}</label>`;
 $("#info").innerHTML=`<div class="sub">Stage ${i+1} of ${S.length} · difficulty ${bars(s.d)}</div><h2>${s.t}</h2>
 <div class="can" style="--tone:${TONE(i)}"><b>After this you can</b> ${s.can}</div>
 ${s.X?`<p class="sub" style="margin-top:12px;color:var(--ink)">${s.X}</p>`:""}
 <h3>Lessons <small>${LS[i+"-0"]?"ready":"outlined, not written yet"}</small></h3>${s.L.map((t,j)=>c(`L${i}-${j}`,t,"","",LS[i+"-"+j]?`<button data-les="${i}-${j}">open</button>`:"")).join("")}
 <h3>Broken files <small>${s.B.some(b=>SV[b[0]])?"real files, tested":s.B.some(b=>PZ.some(p=>p.id==b[0]))?"try the trace here, file comes later":"planned"}</small></h3>${s.B.map(b=>c(`B-${b[0]}`,b[0],b[1],"b",PZ.some(p=>p.id==b[0])?`<button data-pz="${PZ.findIndex(p=>p.id==b[0])}">try it</button>`:"")).join("")}
 <h3>Read in your PDFs</h3>${s.R.map(r=>`<div class="rd"><b>p ${r[1]}</b><span>${r[2]}<br><small class="sub">${BOOK[r[0]]}</small></span></div>`).join("")}
 <h3>Also use</h3>${extra(i).map(([r,n])=>`<button class="also" data-res="${n}">${r[8]?'<b class="st">★</b>':""}${r[1]}<small>${r[4][i+1]}</small></button>`).join("")}`;
}
function pick(i){sel=i;drawCurve();info()}
const onNode=e=>{const n=e.target.closest("[data-i]");if(n)pick(+n.dataset.i)};
$("#curve").addEventListener("click",onNode);$("#slist").addEventListener("click",onNode);
$("#curve").addEventListener("keydown",e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();onNode(e);$(`#curve [data-i="${sel}"]`).focus()}});
$("#info").addEventListener("change",e=>{const id=e.target.dataset.id;if(id){e.target.checked?P[id]=1:delete P[id];save();drawCurve();meter()}});
$("#info").addEventListener("click",e=>{const b=e.target.closest("[data-pz]");if(b){e.preventDefault();pz=+b.dataset.pz;go("break")}const l=e.target.closest("[data-les]");if(l){e.preventDefault();openLesson(l.dataset.les)}const r=e.target.closest("[data-res]");if(r){rs=+r.dataset.res;rcol=0;shelf();go("shelf")}});
let nextI=0,nextL="";
function meter(){const d=items.filter(x=>P[x.id]).length,n=items.find(x=>!P[x.id]);
 $("#mt").textContent=`${d} of ${items.length} done`;$("#mb").style.width=100*d/items.length+"%";
 $("#nt").textContent=n?`Stage ${n.i+1} · ${n.t}`:"Final project: build and verify your own bus";nextI=n?n.i:8;nextL=n&&LS[n.id.slice(1)]?n.id.slice(1):"";$("#ng").textContent=nextL?"Start":"Show me"}
$("#ng").onclick=()=>{if(nextL)return openLesson(nextL);go("curve");pick(nextI)};

/* ---------- waveform drawing ---------- */
const COL=["hot","blue","green","amber"];
function wave(rows,n,o={}){const L=104,W=Math.max(74,Math.min(128,820/n)),H=37,T=24,R=rows.length+1,w=L+n*W+8,h=T+R*H+6;
 let s=`<svg class="wave" preserveAspectRatio="xMinYMin meet" viewBox="0 0 ${w} ${h}" style="max-width:${w*1.35}px" role="img" aria-label="${o.label||"Waveform"}">`;
 if(o.cur!=null)s+=`<rect class="cur" x="${L+o.cur*W}" y="${T-4}" width="${W*(o.cw||1)}" height="${h-T}"/>`;
 for(let t=0;t<=n;t++)s+=`<path class="cl" d="M${L+t*W} ${T-4}V${h-4}"/>`+(t<n?`<text class="tk" x="${L+t*W+W/2}" y="13" text-anchor="middle">${o.ticks?o.ticks[t]:"T"+t}</text>`:"");
 let d="";for(let t=0;t<n;t++){const x=L+t*W,a=T+6,b=T+H-9;d+=(t?`L${x} ${b}`:`M${x} ${b}`)+`V${a}H${x+W/2}V${b}H${x+W}`}
 if(!o.ticks)s+=`<text class="nm" x="4" y="${T+H/2+3}">${o.clk||"HCLK"}</text><path class="ln" d="${d}"/>`;
 rows.forEach((r,ri)=>{const y=T+(ri+1)*H,a=y+6,b=y+H-9,m=(a+b)/2;s+=`<text class="nm" x="4" y="${m+4}">${r.n}</text>`;
  if(r.ck){let p=`M${L} ${b}`;for(let t=0;t<n;t+=r.ck){const x=L+t*W,e=L+n*W;p+=`V${a}H${Math.min(e,x+r.ck*W/2)}`;if(x+r.ck*W/2<e)p+=`V${b}H${Math.min(e,x+r.ck*W)}`}s+=`<path class="ln" style="stroke:var(--blue)" d="${p}"/>`}
  else if(r.bit){let p="";r.v.forEach((v,t)=>{const yy=v?a:b,x=L+t*W;p+=t?(v!=r.v[t-1]?`L${x+5} ${yy}`:""):`M${x} ${yy}`;p+=`H${x+W}`});s+=`<path class="ln" d="${p}"/>`}
  else for(let t=0;t<n;){let c=r.v[t],e=t+1;const k=q=>q?(q.k??q.t):null;while(e<n&&k(r.v[e])===k(c))e++;const x=L+t*W,z=L+e*W;
   if(!c)s+=`<path class="hd" d="M${x+4} ${m}H${z-4}"/>`;
   else s+=`<path class="ln" style="fill:var(--${c.c==null?"paper":COL[c.c%4]+"-soft"})" d="M${x+1} ${m}L${x+7} ${a}H${z-7}L${z-1} ${m}L${z-7} ${b}H${x+7}Z"/><text x="${(x+z)/2}" y="${m+4.5}" text-anchor="middle">${c.t}</text>`;t=e}});
 if(o.flag!=null)s+=`<rect class="flag" stroke="var(--${o.ok?"green":"bad"})" x="${L+o.flag*W+1}" y="${T-5}" width="${W-2}" height="${h-T+1}" rx="7"/>`;
 if(o.hit)for(let t=0;t<n;t++)s+=`<rect class="hit" data-t="${t}" tabindex="0" role="button" aria-label="Cycle T${t}" x="${L+t*W}" y="0" width="${W}" height="${h}"/>`;
 return s+"</svg>"}

/* ---------- bus model: one manager, pipelined, one clock at a time ---------- */
function ahb(list,cancel){const q=[...list],out=[];let d=null,c=0,ref=null;
 while(q.length||d){let a=q[0]||null,rdy=1,rsp=0,drop=0;
  if(d){c++;const tot=d.w+(d.err?2:1);rdy=+(c==tot);rsp=+(!!d.err&&c>=tot-1);if(rsp&&rdy&&cancel&&a){q.length=0;drop=a;a=null}}
  out.push({a,d,rdy,rsp,c,drop,nw:a&&a!==ref});ref=a;
  if(rdy){d=a;c=0;if(a){q.shift();ref=null}}}
 return out}
const hx=n=>"0x"+n.toString(16).toUpperCase().padStart(2,"0");
function burst(ty,st,sz=4){const n=+ty.replace(/\D/g,""),by=n*sz,base=Math.floor(st/by)*by;return Array.from({length:n},(_,i)=>ty[0]=="W"?base+(st-base+i*sz)%by:st+i*sz)}
let O={sc:0,wr:0,wait:1,bt:"WRAP4",st:0x38,cancel:1},cur=0,sim,timer;
const SC=[["APB: one at a time","Setup, enable, done. Two cycles each.","1999 file, p 168–170"],["AHB: overlap","Address of B travels with the data of A.","2021 file, p 28–29"],["AHB: wait states","B is slow, so C is held too.","2021 file, p 29, figure 3-5"],["AHB: bursts","One start address, several beats.","2021 file, p 35–39"],["AHB: an error","Two cycles, so the manager can react.","2021 file, p 61, figure 5-1"]];
function build(){const T=(n,a,s,w=0,x={})=>({n,a,s,w,c:"ABCD".indexOf(n),...x});let L;
 if(O.sc==0){const tr=[T("A",0x10,0),T("B",0x24,1)],cy=[];tr.forEach((d,i)=>{cy.push({apb:1,a:d,d:null,ph:"SETUP"},{apb:1,a:null,d,ph:"ENABLE"})});cy.unshift({apb:1,ph:"IDLE"});cy.push({apb:1,ph:"IDLE"});
  sim={tr,cy,clk:"PCLK",rows:[{n:"state",v:cy.map(c=>({t:c.ph,k:c.ph+(c.a||c.d||{n:0}).n}))},{n:"PADDR",v:cy.map(c=>{const x=c.a||c.d;return x?{t:hx(x.a),c:x.c}:null})},{n:"PWRITE",bit:1,v:cy.map(c=>+(O.wr&&!!(c.a||c.d)))},{n:"PSEL",bit:1,v:cy.map(c=>+!!(c.a||c.d))},{n:"PENABLE",bit:1,v:cy.map(c=>+!!c.d)},{n:O.wr?"PWDATA":"PRDATA",v:cy.map(c=>{const x=O.wr?c.a||c.d:c.d;return x?{t:"data "+x.n,c:x.c}:null})}]};return}
 if(O.sc==1)L=[T("A",0x20,0),T("B",0x84,1),T("C",0xC0,2)];
 if(O.sc==2)L=[T("A",0x20,0),T("B",0x84,1,O.wait),T("C",0xC0,2)];
 if(O.sc==3)L=burst(O.bt,O.st).map((a,i)=>({n:hx(a),a,s:0,w:i?0:Math.min(O.wait,1),c:i,seq:i>0}));
 if(O.sc==4)L=[T("A",0x20,0,1,{err:1}),T("B",0x84,1)];
 const cy=ahb(L,O.sc==4&&O.cancel);cy.push({a:null,d:null,rdy:1,rsp:0});
 const nm=x=>O.sc==3?x.n:"data "+x.n;
 const rows=[{n:"HTRANS",v:cy.map(c=>({t:c.a?(c.a.seq?"SEQ":"NONSEQ"):"IDLE",k:c.a?c.a.seq?"SEQ"+c.a.n:"N"+c.a.n:"I",c:c.a?c.a.c:null}))},{n:"HADDR",v:cy.map(c=>c.a?{t:hx(c.a.a)+(O.sc==3?"":" "+c.a.n),c:c.a.c,k:c.a.n}:null)}];
 if(O.sc==3)rows.push({n:"HBURST",v:cy.map(c=>c.a?{t:O.bt}:null)});
 rows.push({n:"HWRITE",bit:1,v:cy.map(c=>+(O.wr&&!!c.a))},{n:O.wr?"HWDATA":"HRDATA",v:cy.map(c=>c.d&&(O.wr||c.rdy&&!c.rsp)?{t:O.sc==3?"D "+c.d.n:nm(c.d),c:c.d.c,k:"d"+c.d.n}:null)},{n:"HREADY",bit:1,v:cy.map(c=>c.rdy)});
 if(O.sc==4)rows.push({n:"HRESP",bit:1,v:cy.map(c=>c.rsp)});
 sim={tr:L,cy,rows,clk:"HCLK"}}
function words(c){const b=x=>`<b style="color:var(--${COL[x.c%4]})">${x.n}</b>`,who=O.sc==3?"beat ":"";
 if(c.apb)return c.ph=="IDLE"?"The bus is idle. PSEL and PENABLE are both low.":c.ph=="SETUP"?`SETUP for ${b(c.a)}. PSEL goes high and the address is set. PENABLE stays low.`:`ENABLE for ${b(c.d)}. PENABLE goes high, and the data is taken at the end of this cycle.`;
 const o=[];
 if(c.d){if(c.rsp&&!c.rdy)o.push(`ERROR, first cycle: HRESP is high and HREADY is low. The manager now knows ${b(c.d)} failed.`);
  else if(c.rsp)o.push(`ERROR, second cycle: HREADY is high, so ${b(c.d)} ends.`);
  else if(!c.rdy)o.push(`The subordinate is not ready with ${who}${b(c.d)}, so HREADY is low.`);
  else o.push(`Data for ${who}${b(c.d)} moves. HREADY is high, so it is done.`)}
 if(c.drop)o.push(`The manager switches to IDLE, and ${b(c.drop)} never happens.`);
 if(c.a)o.push(c.nw?`The address of ${who}${b(c.a)} goes out${c.d&&c.rdy?" in the same cycle":""}.`:`The address of ${who}${b(c.a)} is held${c.rdy?", and is accepted at the end of this cycle":" while the bus waits"}.`);
 return o.join(" ")||"The bus is idle. Everything has finished."}
function sysDraw(){const apb=O.sc==0,y=[16,76,136];let h=`<svg viewBox="0 0 860 196" role="img" aria-label="Transfers moving between the manager and three subordinates">
 <path class="lane" d="M172 62H560"/><path class="lane" d="M172 138H560"/><text class="lt" x="176" y="44">address phase${apb?" (SETUP)":""}</text><text class="lt" x="176" y="172">data phase${apb?" (ENABLE)":""}</text>
 <rect class="bx" x="14" y="40" width="140" height="120" rx="14"/><text x="84" y="96" text-anchor="middle" style="font-weight:800">${apb?"APB bridge":"Manager"}</text><text class="lt" x="84" y="116" text-anchor="middle">${apb?"drives the bus":"CPU or DMA"}</text>
 <rect class="bx" x="570" y="48" width="86" height="104" rx="12" style="fill:var(--panel2)"/><text x="613" y="96" text-anchor="middle">decoder</text><text x="613" y="114" text-anchor="middle">and mux</text>`;
 (apb?["Timer","UART","GPIO"]:["SRAM","Flash","APB bridge"]).forEach((n,i)=>{h+=`<path d="M656 100L706 ${y[i]+24}" stroke="var(--line)" stroke-width="3" id="wr${i}"/><rect class="bx" id="sb${i}" x="706" y="${y[i]}" width="142" height="48" rx="11"/><text x="777" y="${y[i]+29}" text-anchor="middle" style="font-weight:700">${n}</text>`});
 sim.tr.forEach((t,i)=>{h+=`<g class="chip" id="ch${i}"><rect x="-37" y="-15" width="74" height="30" rx="9" fill="var(--${COL[t.c%4]}-soft)" stroke="var(--${COL[t.c%4]})" stroke-width="2.5"/><text y="5" text-anchor="middle" style="font-weight:800">${t.n}</text></g>`});
 $("#sys").innerHTML=h+`<text id="lamp" x="366" y="105" text-anchor="middle" style="font-weight:800"></text></svg>`}
function step(n){cur=Math.max(0,Math.min(sim.cy.length-1,n));const c=sim.cy[cur];
 $("#tt").textContent="T"+cur;$("#say").innerHTML=words(c);
 $("#wv").innerHTML=wave(sim.rows,sim.cy.length,{cur,clk:sim.clk});
 sim.tr.forEach((t,i)=>{const e=$("#ch"+i);const was=sim.cy.slice(0,cur).some(q=>q.d===t),dr=sim.cy.slice(0,cur+1).some(q=>q.drop===t);let x=110,y=62,o=0;
  if(c.a===t){x=366;o=1}else if(c.d===t){x=c.rdy===0?440:520;y=138;o=1}else if(was){x=777;y=[40,100,160][t.s];o=0}else if(dr){x=366;y=20;o=0}
  e.style.transform=`translate(${x}px,${y}px)`;e.style.opacity=o});
 [0,1,2].forEach(i=>{const a=c.a&&c.a.s==i,d=c.d&&c.d.s==i,t=d?c.d:a?c.a:null;$("#sb"+i).style.fill=t?`var(--${COL[t.c%4]}-soft)`:"";$("#wr"+i).style.stroke=t?`var(--${COL[t.c%4]})`:""});
 const l=$("#lamp");if(c.apb)l.textContent="";else{l.textContent=c.rsp?"ERROR":c.rdy?"HREADY high: go":"HREADY low: wait";l.style.fill=c.rsp||!c.rdy?"var(--bad)":"var(--green)"}
 $("#bk").disabled=!cur;$("#nx").disabled=cur==sim.cy.length-1}
const seg=(k,o)=>`<span class="seg2">${o.map(([v,t])=>`<button data-k="${k}" data-val="${v}" aria-pressed="${O[k]==v}">${t}</button>`).join("")}</span>`;
function runUI(){$("#scs").innerHTML=SC.map((s,i)=>`<button data-sc="${i}" aria-pressed="${i==O.sc}">${s[0]}<small>${s[1]}</small></button>`).join("");
 let h="";if(O.sc==2)h+=`<div class="l">Wait states on B ${seg("wait",[[0,0],[1,1],[2,2],[3,3]])}</div>`;
 if(O.sc==3)h+=`<div class="l">Burst ${seg("bt",[["INCR4","INCR4"],["WRAP4","WRAP4"]])}</div><div class="l">&nbsp;${seg("bt",[["INCR8","INCR8"],["WRAP8","WRAP8"]])}</div><div class="l">Start ${seg("st",[[0x30,"0x30"],[0x34,"0x34"],[0x38,"0x38"]])}</div><p class="sub">${O.bt[0]=="W"?`${O.bt.slice(4)} beats of 4 bytes, so it wraps inside a ${4*O.bt.slice(4)}-byte block.`:"Counts up by 4 bytes and never turns back."}</p>`;
 if(O.sc==4)h+=`<div class="l">After the error ${seg("cancel",[[1,"cancel B"],[0,"carry on"]])}</div><p class="sub">The spec allows both.</p>`;
 h+=`<div class="l">Direction ${seg("wr",[[0,"read"],[1,"write"]])}</div>`;$("#opts").innerHTML=h;$("#ref").textContent="Source: "+SC[O.sc][2]+"."}
function reload(){build();runUI();sysDraw();step(0)}
function stop(){clearInterval(timer);timer=0;$("#pl").textContent="Play"}
function play(){if(timer)return stop();if(cur==sim.cy.length-1)step(0);$("#pl").textContent="Pause";timer=setInterval(()=>{step(cur+1);if(cur==sim.cy.length-1)stop()},1900)}
$("#scs").onclick=e=>{const b=e.target.closest("[data-sc]");if(b){stop();O.sc=+b.dataset.sc;if(O.sc==2&&!O.wait)O.wait=1;reload();play()}};
$("#opts").onclick=e=>{const b=e.target.closest("[data-k]");if(b){stop();const v=b.dataset.val;O[b.dataset.k]=isNaN(v)?v:+v;reload()}};
$("#pl").onclick=play;$("#nx").onclick=()=>{stop();step(cur+1)};$("#bk").onclick=()=>{stop();step(cur-1)};

/* ---------- follow the data: one byte across a fast and a slow clock ---------- */
const J={to:"uart",wr:1,n:4};let jc=0,jtimer=0,jm;
/* T1 is the AHB address phase. The data phase starts at T2. APB can only move on a PCLK edge, every N HCLK cycles. */
function trip(to,N){if(to=="ram")return{done:2};const su=Math.ceil(2/N)*N,en=su+N;return{su,en,done:en+N-1}}
function jbuild(){const u=J.to=="uart",N=J.n,w=J.wr,t=trip(J.to,N),n=t.done+2,rd=w?"W":"R",c=(f)=>Array.from({length:n},(_,i)=>f(i));
 const ad=u?"0x40001000":"0x20000002",vx=w||!u?"0x41":"0x4B",ch=w||!u?"A":"K",who=u?"UART":"RAM",slow=100/N;
 const D={t:vx,c:0,k:"d"},A={t:ad,c:1,k:"a"};
 const rows=[{n:"HADDR",v:c(i=>i==1?{...A,t:ad.replace("0x","")}:null)},{n:`H${rd}DATA`,v:c(i=>(w?i>=2&&i<=t.done:i==t.done)?D:null)},{n:"HREADY",bit:1,v:c(i=>+!(i>=2&&i<t.done))},{n:"PCLK",ck:N},{n:"PSEL",bit:1,v:c(i=>+(u&&i>=t.su&&i<=t.done))},{n:"PENABLE",bit:1,v:c(i=>+(u&&i>=t.en&&i<=t.done))},{n:`P${rd}DATA`,v:c(i=>u&&i>=(w?t.su:t.en)&&i<=t.done?D:null)}];
 const q=`'${ch}'`,gap=u&&t.su>2,S0=[];
 /* h title, w words, r cycles shown, a/d position of address and data, k how many facts are known, rdy, lit */
 S0.push({h:"The program",w:w?(u?`The program runs <b>UART_DATA = ${q}</b>. For the CPU that is an address, ${ad}, and a byte, ${vx}.`:`The program stores ${q} in memory. For the CPU that is an address, ${ad}, and a byte, ${vx}.`):(u?`The program runs <b>c = UART_DATA</b>. The UART has received ${q} and is holding it. The CPU only knows the address, ${ad}.`:`The program reads one byte from memory. The CPU only knows the address, ${ad}.`),r:[0,0],a:w?"cpuA":"cpu",d:w?"cpuD":u?"dev":"ram",k:0,lit:["cpu"]});
 S0.push({h:"Address first",w:`One HCLK cycle carries the question, not the data: a real transfer, this address, ${w?"write":"read"}, one byte.`,r:[1,1],a:"w1",d:w?"cpuD":u?"dev":"ram",k:4,lit:["cpu"],on:["p1"]});
 S0.push({h:"The decoder picks one block",w:`It looks only at the top part of the address. ${u?"0x4000… is the slow side, so it selects the bridge. The bridge then picks the UART.":"0x2000… is the RAM, so it selects the RAM. Every other block stays quiet."}`,r:[1,1],a:"dec",d:w?"cpuD":u?"dev":"ram",k:4,lit:["dec",u?"br":"ram"],on:["p1"]});
 if(!u)S0.push({h:"Data follows, one cycle later",w:`${w?"The byte crosses to the RAM":"The RAM puts the byte on HRDATA"}. HREADY stays high, so this takes a single cycle. Nothing waited, because both sides use the fast clock.`,r:[2,2],a:"ram",d:w?"w3":"w3",k:6,rdy:1,lit:["ram"],on:["p1","p2"]});
 else{
  if(gap)S0.push({h:"The fast side has to wait",w:`The bridge has the address${w?" and the CPU is holding the byte":""}. But the slow side can only start on a rising edge of PCLK, so HREADY goes low. Low means wait.`,r:[2,t.su-1],a:"br",d:w?"brD":"dev",k:w?6:4,rdy:0,lit:["br"],on:w?["p1","p3"]:[]});
  S0.push({h:"Slow side: SETUP",w:`A PCLK edge arrives. PSEL picks the UART and ${w?"the address and byte are":"the address is"} set up for one slow cycle. ${N>1?`That is ${N} fast cycles.`:"Here both clocks are equal, so that is one cycle."} HREADY is low.`,r:[t.su,t.en-1],a:"w5",d:w?"w5D":"dev",k:w?6:4,rdy:0,lit:["br","dev"],on:["p4"]});
  S0.push({h:"Slow side: ENABLE",w:`PENABLE goes high. ${w?"The UART takes the byte at the end of this slow cycle.":"The UART puts the byte on PRDATA and the bridge passes it back."} In its last fast cycle HREADY goes high, so both sides finish on the same edge.`,r:[t.en,t.done],a:"dev",d:w?"devIn":"brR",k:6,rdy:1,late:1,lit:["br","dev"],on:["p4"]})}
 S0.push({h:w?"The byte has landed":"The CPU has the byte",w:`${w?`The ${who} now holds ${vx}`:`The program's variable is now ${vx}, which it treats as ${q}`}. The trip took ${t.done} fast cycles, or ${t.done*10} ns at 100 MHz. ${u?(w?"A bridge can also store a write and let the CPU go at once (1999 file, p 180).":"A read cannot be rushed: the CPU needs the answer."):"The same byte to the UART takes longer. Try it."}`,r:[t.done+1,t.done+1],a:"gone",d:w?(u?"dev":"ram"):"cpuD",k:6,rdy:1,lit:[w?(u?"dev":"ram"):"cpu"]});
 if(u&&w)S0.push({h:"Out of the chip, one bit at a time",w:"The UART sends the byte on a single wire, lowest bit first. At 115200 bits per second, one bit lasts about 868 fast cycles. That gap in speed is why slow parts sit behind a bridge.",tx:1,a:"gone",d:"pin",k:6,rdy:1,lit:["dev"],on:["p5"]});
 jm={u,w,N,t,n,rows,ad,vx,ch,slow,st:S0}}
const JP={cpu:[75,100],cpuA:[75,84],cpuD:[75,122],w1:[180,100],dec:[275,100],ram:[445,58],w3:[362,72],br:[525,126],brD:[525,152],brR:[440,140],w5:[640,122],w5D:[640,152],dev:[740,139],devIn:[740,139],pin:[817,139],gone:[740,40]};
function jdraw(){const m=jm;$("#js").innerHTML=`<svg viewBox="0 0 860 196" role="img" aria-label="CPU, decoder and RAM on the fast clock. UART on the slow clock. A bridge joins them.">
 <rect class="zone" x="4" y="2" width="521" height="190" rx="14" fill="var(--t4)"/><rect class="zone" x="525" y="2" width="331" height="190" rx="14" fill="var(--t6)"/>
 <circle class="tick" cx="20" cy="17" r="5" fill="var(--ink)" style="animation-duration:.5s"/><text x="32" y="21">fast side: HCLK, 100 MHz</text><circle class="tick" cx="619" cy="17" r="5" fill="var(--blue)" style="animation-duration:${.5*m.N}s"/><text x="631" y="21">slow side: PCLK, ${m.slow} MHz</text>
 <path class="wire" id="p1" d="M130 100H230"/><path class="wire" id="p2" d="M320 92L390 62"/><path class="wire" id="p3" d="M320 108L455 139"/><path class="wire" id="p4" d="M595 139H690"/><path class="wire" id="p5" d="M790 139H852"/><path class="wire" d="M595 128L690 62"/>
 ${[["cpu",20,60,110,80,"CPU"],["dec",230,68,90,64,"decoder"],["ram",390,36,110,46,"RAM"],["br",455,110,140,58,"bridge"],["tm",690,36,100,46,"timer"],["dev",690,110,100,58,"UART"]].map(([i,x,y,w,h,t])=>`<rect class="bx" id="j-${i}" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/><text x="${x+w/2}" y="${i=="cpu"?y-7:i=="dev"||i=="br"?y+h+15:y+h/2+5}" text-anchor="middle" style="font-weight:700">${t}</text>`).join("")}
 <g class="chip" id="jA"><rect x="-47" y="-13" width="94" height="26" rx="8" fill="var(--blue-soft)" stroke="var(--blue)" stroke-width="2.5"/><text y="5" text-anchor="middle" style="font-weight:700">${m.ad}</text></g>
 <g class="chip" id="jD"><rect x="-37" y="-13" width="74" height="26" rx="8" fill="var(--hot-soft)" stroke="var(--hot)" stroke-width="2.5"/><text y="5" text-anchor="middle" style="font-weight:800">'${m.ch}' ${m.vx.slice(2)}</text></g></svg>`}
function jstep(x){const m=jm,L=m.st.length;jc=Math.max(0,Math.min(L-1,x));const s=m.st[jc],pv=jc?m.st[jc-1]:{k:0};
 $("#jh").innerHTML=`<span style="color:var(--muted)">${jc+1}/${L}</span> ${s.h}`;$("#jw").innerHTML=s.w;
 [["#jA",s.a],["#jD",s.d]].forEach(([e,p])=>{const q=JP[p];$(e).style.transform=`translate(${q[0]}px,${q[1]}px)`;$(e).style.opacity=+!(p=="gone"||e=="#jA"&&["dev","ram"].includes(p))});
 ["cpu","dec","ram","br","dev"].forEach(i=>$("#j-"+i).style.fill=s.lit.includes(i)?"var(--t2)":"");
 $$("#js .wire").forEach(e=>e.classList.toggle("on",!!(s.on&&s.on.includes(e.id))));
 const rw=m.w?"HWDATA":"HRDATA",F=[["Is it real?","HTRANS = NONSEQ","yes, a new transfer"],["Where to?","HADDR = "+m.ad,m.u?"UART, via the bridge":"RAM, byte 2 of a word"],["Which way?","HWRITE = "+(m.w?1:0),m.w?"write, CPU sends":"read, CPU receives"],["How big?","HSIZE = 000","one byte"],["What is it?",`${rw} has ${m.vx}`,`8 bits that mean '${m.ch}'`],["Finished?","HREADY = "+(s.rdy===0?0:1),s.rdy===0?"no, wait":s.late?"yes, in the last cycle":"yes"]];
 $("#jk").innerHTML=F.map((f,i)=>{const on=i==5?s.rdy!=null:i<s.k,nw=on&&(i==5?s.rdy!==pv.rdy:i>=pv.k);return`<div class="${on?nw?"new":"":"off"}"><span>${f[0]}</span><b>${f[1]}<small>${f[2]}</small></b></div>`}).join("");
 const ln=m.u?0:2;$("#jl").innerHTML=[3,2,1,0].map(i=>`<i class="${i==ln&&s.k>=5?"f":""}">${i==ln&&s.k>=5?m.vx.slice(2):""}</i>`).join("")+["31–24","23–16","15–8","7–0"].map(t=>`<small>${t}</small>`).join("");
 if(s.tx){const by=parseInt(m.vx,16),bits=Array.from({length:8},(_,i)=>by>>i&1);$("#jv").innerHTML=wave([{n:"TX wire",bit:1,v:[1,0,...bits,1,1]},{n:"meaning",v:[null,{t:"start"},...bits.map((b,i)=>({t:b,c:0,k:"b"+i})),{t:"stop"},null]}],12,{ticks:["idle","","bit 0","bit 1","bit 2","bit 3","bit 4","bit 5","bit 6","bit 7","","idle"],label:"The byte leaving on one wire, lowest bit first"})}
 else $("#jv").innerHTML=wave(m.rows,m.n,{cur:s.r[0],cw:s.r[1]-s.r[0]+1,label:"Fast AHB signals above, slow APB signals below"});
 {const z=JP[s.a=="gone"||s.k>4?s.d:s.a][0];$("#js").scrollLeft=z/860*600-innerWidth/2+30}
 $("#jb").disabled=!jc;$("#jn").disabled=jc==L-1}
function jui(){const g=(k,o)=>`<span class="seg2">${o.map(([v,t])=>`<button data-k="${k}" data-val="${v}" aria-pressed="${J[k]==v}">${t}</button>`).join("")}</span>`;
 $("#jo").innerHTML=`<div class="l">Talk to ${g("to",[["uart","UART"],["ram","RAM"]])}</div><div class="l">Direction ${g("wr",[[1,"write"],[0,"read"]])}</div><div class="l">PCLK ${g("n",[[1,"same"],[2,"half"],[4,"quarter"]])}</div>`;
 const T=[["RAM","ram",0],["UART, same","uart",1],["UART, half","uart",2],["UART, ¼","uart",4]];
 $("#jt").innerHTML=T.map(([t,to,n])=>{const d=trip(to,n).done,me=J.to==to&&(to=="ram"||J.n==n)?"me":"";return`<span class="${me}">${t}</span><i class="${me}" style="width:${d/11*100}%"></i><span class="${me}">${d} cycles</span>`}).join("")}
function jload(){jbuild();jui();jdraw();jstep(0)}
function jstop(){clearInterval(jtimer);jtimer=0;$("#jp").textContent="Play"}
function jplay(){if(jtimer)return jstop();if(jc==jm.st.length-1)jstep(0);$("#jp").textContent="Pause";jtimer=setInterval(()=>{jstep(jc+1);if(jc==jm.st.length-1)jstop()},4500)}
$("#jo").onclick=e=>{const b=e.target.closest("[data-k]");if(b){jstop();const v=b.dataset.val;J[b.dataset.k]=isNaN(v)?v:+v;jload()}};
$("#jp").onclick=jplay;$("#jn").onclick=()=>{jstop();jstep(jc+1)};$("#jb").onclick=()=>{jstop();jstep(jc-1)};

/* ---------- light and dark ---------- */
const th=$("#theme"),thUI=()=>{const d=document.documentElement.dataset.theme=="dark";th.textContent=d?"☀ Light":"☾ Dark";th.setAttribute("aria-label",d?"Switch to light":"Switch to dark")};
th.hidden=!!window.__previewShell; /* the preview library brings its own switch */
th.onclick=()=>{const r=document.documentElement,t=r.dataset.theme=="dark"?"light":"dark";r.dataset.theme=t;try{localStorage.setItem("amba-theme",t)}catch(e){}thUI()};thUI();

/* ---------- puzzles: hand-written traces, each breaks one rule ---------- */
const v=(s,c)=>s.split(" ").map((t,i)=>t=="-"?null:{t,c:c&&t!="IDLE"?+c[i]:null,k:t+(c?c[i]:"")}),b=s=>[...s].map(Number);
const PZ=[
{id:"reset_polarity_flipped",st:0,sv:1,t:"Reset works backwards",q:"The counter should sit at 0 during reset, then count 1, 2, 3. Click the broken line.",near:{5:"This line is right: it listens for the clock edge, and for reset going low.",7:"This line is right: it is the counting part. Ask when it runs."},
 why:"HRESETn is active low, so the chip is in reset when it is 0. This line resets when it is 1. So it counts during reset, and sits at 0 afterwards.",p:"2021 file, p 72"},
{id:"register_misses_the_edge",st:0,sv:1,t:"One edge too late",q:"When take is 1 at an edge, q should copy data at that same edge. It always ends up with ee, the junk that comes after. Click the broken line.",near:{7:"This line does what it says: it remembers the old value of take. Who uses it?"},
 why:"It looks at take_last, which is take from one edge earlier. By the time that is 1, the data has gone. It should look at take itself.",p:"2021 file, p 72"},
{id:"penable_high_in_setup",st:2,t:"The enable comes too soon",q:"An APB write to one register. Two cycles were expected.",clk:"PCLK",bad:[1],
 r:[["PADDR",v("- 0x10 0x10 -","0000")],["PSEL",b("0110")],["PENABLE",b("0110")],["PWDATA",v("- 0x5A 0x5A -","0000")]],f:[["PADDR",v("- 0x10 0x10 -","0000")],["PSEL",b("0110")],["PENABLE",b("0010")],["PWDATA",v("- 0x5A 0x5A -","0000")]],
 why:"The first cycle with PSEL high is SETUP, and PENABLE must be low in it. Only the next cycle is ENABLE.",p:"1999 file, p 168–169"},
{id:"wrap4_forgets_to_wrap",st:4,t:"A burst that should turn back",q:"A WRAP4 burst of 4-byte words, starting at 0x38. Check each address.",bad:[2],
 r:[["HTRANS",v("NONSEQ SEQ SEQ SEQ IDLE")],["HBURST",v("WRAP4 WRAP4 WRAP4 WRAP4 -")],["HADDR",v("0x38 0x3C 0x40 0x44 -","01230")],["HREADY",b("11111")]],f:[["HTRANS",v("NONSEQ SEQ SEQ SEQ IDLE")],["HBURST",v("WRAP4 WRAP4 WRAP4 WRAP4 -")],["HADDR",v("0x38 0x3C 0x30 0x34 -","01230")],["HREADY",b("11111")]],
 why:"4 beats of 4 bytes make a 16-byte block, 0x30 to 0x3F. After 0x3C the address must wrap to 0x30.",p:"2021 file, p 35 and 37"},
{id:"burst_walks_over_1kb",st:4,t:"One burst, two neighbours",q:"An INCR4 burst of words, starting at 0x3F8. Every address is 4 more than the last, so what is wrong?",bad:[2,0],
 r:[["HTRANS",v("NONSEQ SEQ SEQ SEQ IDLE")],["HBURST",v("INCR4 INCR4 INCR4 INCR4 -")],["HADDR",v("0x3F8 0x3FC 0x400 0x404 -","01230")],["HREADY",b("11111")]],f:[["HTRANS",v("NONSEQ SEQ NONSEQ SEQ IDLE")],["HBURST",v("INCR INCR INCR INCR -")],["HADDR",v("0x3F8 0x3FC 0x400 0x404 -","01230")],["HREADY",b("11111")]],
 why:"0x400 is a 1KB boundary, and another subordinate may live there. The manager must split this into two bursts, with a new NONSEQ at 0x400.",p:"2021 file, p 35 and 55"},
{id:"address_moves_while_waiting",st:5,t:"Changing its mind",q:"A is slow. The manager puts the next address on the bus while it waits.",bad:[2],
 r:[["HTRANS",v("NONSEQ NONSEQ NONSEQ NONSEQ IDLE","01220")],["HADDR",v("0x20 0x40 0x80 0x80 -","01220")],["HREADY",b("10011")],["HRDATA",v("- - - data_A data_C","00002")]],f:[["HTRANS",v("NONSEQ NONSEQ NONSEQ NONSEQ IDLE","01110")],["HADDR",v("0x20 0x40 0x40 0x40 -","01110")],["HREADY",b("10011")],["HRDATA",v("- - - data_A data_B","00001")]],
 why:"HREADY is low and a NONSEQ to 0x40 is already on the bus. The manager must hold it until HREADY goes high.",p:"2021 file, p 40 and 43"},
{id:"busy_ends_a_fixed_burst",st:5,t:"The missing beat",q:"An INCR4 read. The manager needs a pause, so it uses BUSY.",bad:[4],near:{3:"BUSY between beats is legal here. What comes after it decides."},
 r:[["HTRANS",v("NONSEQ SEQ SEQ BUSY IDLE IDLE")],["HBURST",v("INCR4 INCR4 INCR4 INCR4 - -")],["HADDR",v("0x40 0x44 0x48 0x4C - -","012300")],["HREADY",b("111111")]],f:[["HTRANS",v("NONSEQ SEQ SEQ BUSY SEQ IDLE")],["HBURST",v("INCR4 INCR4 INCR4 INCR4 INCR4 -")],["HADDR",v("0x40 0x44 0x48 0x4C 0x4C -","012330")],["HREADY",b("111111")]],
 why:"INCR4 promises four beats, and only three were made. A fixed-length burst must finish with a SEQ. Only an INCR burst of undefined length may stop after BUSY.",p:"2021 file, p 35–36"},
{id:"one_cycle_error",st:5,t:"Too fast to react",q:"The access to A fails. The manager wants to cancel B, but B goes ahead anyway.",bad:[2],near:{1:"This is a normal wait state: HREADY low with OKAY. That is legal before an error."},
 r:[["HTRANS",v("NONSEQ NONSEQ NONSEQ IDLE","0110")],["HADDR",v("0x20 0x84 0x84 -","0110")],["HREADY",b("1011")],["HRESP",b("0010")]],f:[["HTRANS",v("NONSEQ NONSEQ NONSEQ IDLE IDLE","01100")],["HADDR",v("0x20 0x84 0x84 - -","01100")],["HREADY",b("10011")],["HRESP",b("00110")]],
 why:"ERROR needs two cycles: HRESP high with HREADY low, then HRESP high with HREADY high. The first gives the manager time to change B to IDLE.",p:"2021 file, p 61"}];
let pz=0;
const svBad=p=>{const a=design(SV[p.id].src),b=design(SV[p.id].fix);return a.findIndex((l,i)=>l!=b[i])};
function pzUI(msg){const p=PZ[pz],done=P["B-"+p.id];
 $("#pzs").innerHTML=PZ.map((q,i)=>`<button data-p="${i}" aria-pressed="${i==pz}" class="${P["B-"+q.id]?"ok":""}"><b aria-hidden="true"></b><span>${q.t}<small>${q.id}.sv${P["B-"+q.id]?" · solved":""}</small></span></button>`).join("");
 $("#pt").textContent=p.t;$("#pa").textContent=p.q;
 $("#pw").classList.toggle("iscode",!!p.sv);if(p.sv){const a=design(SV[p.id].src),B=design(SV[p.id].fix),k=svBad(p),fx=msg&&msg.fix;
  $("#pw").innerHTML=code(fx?B:a,fx?"big":"big pick",i=>fx?(i==k?"good":""):(a[i].trim()?"has ":"")+(msg&&msg.t==i?(msg.hit?"good":"nope"):""));
  if(!fx)$$("#pw .has").forEach(x=>{x.tabIndex=0;x.setAttribute("role","button");x.dataset.t=x.dataset.l});
  $("#term").innerHTML=`<span class="d">$ verilator --binary --top-module tb ${p.id}.sv && obj_dir/Vtb</span>\n`+(fx?`<span class="g">PASS</span>\n<span class="d">${p.p}</span>\n<button data-go="next">Next bug</button><button data-go="again">See the broken one</button>`:!msg?esc(SV[p.id].out).replace(/FAIL.*/,'<span class="r">$&</span>')+(done?'\n<span class="d">You have solved this one before.</span>':""):msg.hit?`<span class="g">FOUND IT</span> on line ${k+1}. ${p.why}\n<button data-go="fix">Show the fix</button>`:`<span class="r">Not line ${msg.t+1}.</span> ${p.near&&p.near[msg.t]||"That line is fine. Look for the one that decides."}`)+(msg&&(msg.fix||msg.hit)?"":"\n")+`<button data-copy="${p.id}">Copy the file</button><button data-down="${p.id}">Download it</button>`;return}
 const mk=(r)=>r.map(([n,x])=>({n,v:x,bit:typeof x[0]=="number"}));
 const good=msg&&msg.fix,rows=mk(good?p.f:p.r),n=rows[0].v.length;
 $("#pw").innerHTML=wave(rows,n,{clk:p.clk,hit:!good,flag:msg&&msg.t,ok:good,label:good?"Corrected trace":"Broken trace"});
 const cmd=`<span class="d">$ make run EX=${p.id}</span>\n`;
 $("#term").innerHTML=cmd+(!msg?`<span class="r">FAIL</span>: the checker found one illegal cycle. Which one?${done?"\n<span class=\"d\">You have solved this one before.</span>":""}`:
  good?`<span class="g">PASS</span>: fixed. This is what the trace should look like.\n<span class="d">${p.p}</span>\n${pz<PZ.length-1?'<button data-go="next">Next bug</button>':'<button data-go="curve">Back to the curve</button>'}<button data-go="again">See the broken one</button>`:
  msg.hit?`<span class="g">FOUND IT</span> at T${msg.t}. ${p.why}\n<span class="d">${p.p}</span>\n<button data-go="fix">Show the fix</button>`:
  `<span class="r">FAIL</span>: T${msg.t} is legal. ${p.near&&p.near[msg.t]||"Look at another cycle."}`)}
let found=0;
$("#pzs").onclick=e=>{const q=e.target.closest("[data-p]");if(q){pz=+q.dataset.p;pzUI()}};
function guess(e){const h=e.target.closest("[data-t]");if(!h)return;const t=+h.dataset.t,p=PZ[pz],hit=p.sv?t==svBad(p):p.bad.includes(t);if(hit){found=t;P["B-"+p.id]=1;save();meter();drawCurve();info()}pzUI({t,hit})}
$("#pw").onclick=guess;$("#pw").onkeydown=e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();guess(e)}};
$("#term").onclick=e=>{const g=e.target.dataset.go;if(g=="fix")pzUI({fix:1,t:found});if(g=="next"){pz++;pzUI()}if(g=="again")pzUI();if(g=="curve"){go("curve");pick(PZ[pz].st)}};

/* ---------- reading map, page numbers are PDF pages ---------- */
const BK=[["C","AHB Issue C, 2021","IHI0033C_amba_ahb_protocol_spec.pdf","Your main book.",104,[[1,9,"front matter"],[10,12,"conventions"],[13,18,"introduction"],[19,26,"signal tables"],[27,27,"chapter title"],[28,31,"basic transfers and transfer types"],[32,32,"locked transfers"],[33,39,"size, strobes, bursts"],[40,44,"waited transfers"],[45,45,"protection control"],[46,52,"memory types and secure transfers"],[53,58,"bus interconnection"],[59,62,"subordinate responses"],[63,64,"data buses"],[65,68,"endianness"],[69,71,"data bus width"],[72,72,"clock and reset"],[73,76,"signal validity"],[77,80,"atomicity"],[81,86,"exclusive transfers"],[87,90,"user signals"],[91,96,"parity protection"],[97,100,"signal matrix"],[101,104,"revisions and glossary"]],[[19,26],[45,51],[65,68],[78,79],[92,96],[98,100],[103,104]]],
["A","AMBA 2, 1999","amba_architecture_spec.pdf","Only for APB, the bridge, and sharing the bus.",226,[[1,12,"front matter"],[13,26,"introduction to the buses"],[27,34,"signal lists"],[35,56,"AHB, older wording"],[57,58,"SPLIT and RETRY"],[59,61,"AHB data buses"],[62,68,"arbitration"],[69,73,"split transfers"],[74,92,"AHB reset and component timing"],[93,164,"ASB, the bus you can skip"],[165,171,"APB protocol"],[172,174,"APB bridge"],[175,177,"APB slave timing"],[178,183,"APB to AHB"],[184,186,"APB to ASB and older parts"],[187,222,"test methodology"],[223,226,"index"]],[[27,34],[175,177]]],
["L","AHB-Lite, 2006","ARM_IHI0033A_AMBA_AHB-Lite_SPEC.pdf","You can close this one. It is Issue A of the 2021 book.",72,[[1,16,"front matter"],[17,22,"introduction"],[23,30,"signals"],[31,52,"transfers"],[53,56,"interconnection"],[57,60,"responses"],[61,66,"data buses"],[67,68,"clock and reset"],[69,72,"glossary"]],[]]];
const span=r=>{const[a,z]=r.split("–").map(Number);return[a,z||a]};
let readN=0;
function books(){readN=0;$("#books").innerHTML=BK.map(([k,t,f,why,n,sec,look])=>{let h="",m=0;for(let p=1;p<=n;p++){const st=S.findIndex(s=>s.R.some(r=>r[0]==k&&p>=span(r[1])[0]&&p<=span(r[1])[1])),lk=look.some(([a,z])=>p>=a&&p<=z);if(st>=0)m++;h+=`<i class="${st>=0?"read":lk?"look":""}" data-p="${p}" data-b="${k}" data-s="${st}"></i>`}readN+=m;
 return`<div class="book"><h3>${t} <small>${m?`read ${m} of ${n} pages`:`0 of ${n} pages`}</small></h3><p>${why} <span class="sub">${f}</span></p><div class="pages">${h}</div></div>`}).join("");
 $("#rh").textContent=`Read ${readN} pages, not ${BK.reduce((a,b)=>a+b[4],0)}`}
const peek=e=>{const c=e.target.closest("[data-b]");if(!c)return;const p=+c.dataset.p,B=BK.find(x=>x[0]==c.dataset.b),s=B[5].find(x=>p>=x[0]&&p<=x[1]),st=+c.dataset.s;
 $("#peek").innerHTML=`<b>${B[1]}, PDF page ${p}</b>: ${s?s[2]:""}.<br>${st>=0?`Read it in stage ${st+1}, ${S[st].t}.`:c.classList.contains("look")?"Look it up when you need it.":"Skip it."}`;
 $$("#books i.hl").forEach(x=>x.classList.remove("hl"));if(st>=0)$$(`#books i[data-s="${st}"]`).forEach(x=>x.classList.add("hl"))};
$("#books").addEventListener("pointerover",peek);$("#books").addEventListener("click",peek);

/* ---------- views ---------- */
function go(n){if(!$("#v-"+n))n="curve";$$(".view").forEach(x=>x.classList.toggle("on",x.id=="v-"+n));$$(".tabs button").forEach(x=>x.setAttribute("aria-selected",x.dataset.v==(n=="lesson"?"curve":n)));
 if(location.hash.slice(1)!=n)history.replaceState(null,"","#"+n);if(n=="break")pzUI();if(n!="run")stop();if(n!="data")jstop();if(n!="lesson")lesStop();else if(!$("#lp").firstChild)lesStep(0);if(innerWidth<=900){scrollTo(0,0);const t=$(`.tabs [data-v="${n=="lesson"?"curve":n}"]`);$(".tabs").scrollLeft=t.offsetLeft-20}}
$(".tabs").onclick=e=>{const t=e.target.dataset.v;if(t)go(t)};
addEventListener("hashchange",()=>go(location.hash.slice(1)));
addEventListener("keydown",e=>{if(!$("#v-data").classList.contains("on")||e.target.closest("input,select"))return;if(e.key=="ArrowRight"){jstop();jstep(jc+1)}if(e.key=="ArrowLeft"){jstop();jstep(jc-1)}if(e.key==" "&&!e.target.closest("button")){e.preventDefault();jplay()}});
addEventListener("keydown",e=>{if(!$("#v-run").classList.contains("on")||e.target.closest("input,select"))return;if(e.key=="ArrowRight"){stop();step(cur+1)}if(e.key=="ArrowLeft"){stop();step(cur-1)}if(e.key==" "&&!e.target.closest("button")){e.preventDefault();play()}});
/* ---------- resources: every link opened and checked on 1 Jan 2027 ---------- */
const GH="https://github.com/";
/* [group, title, by, url, {stage: exact part}, why, use, kind of use, star] */
const RS=[
["Read","APB spec, 2023 issue","Arm, IHI 0024E, 48 pages","https://documentation-service.arm.com/static/63fe2c1356ea36189d4e79f3",{3:"Pages 20–26: writes, strobes, reads, errors. Page 34: the state diagram.",7:"PREADY and PSLVERR, which the bridge has to pass back to AHB."},"The newer APB spec that was missing from your folder. It adds PREADY, PSLVERR and write strobes to what the 1999 file has.","Free to read. Link to it, do not copy it.","link",1],
["Read","SoC Design with Arm Cortex-M","Joseph Yiu, free PDF book",GH+"arm-education/System-on-Chip-Design-with-Arm-Cortex-M-Processors",{3:"Chapter 8: simple peripherals.",4:"Chapter 3: AMBA, AHB and APB.",7:"Chapter 4: simple bus systems. Chapter 7: bus infrastructure parts."},"The best single book for this course. It explains the bus, then builds the decoder, mux, bridge and peripherals.","Free for personal use. Link to it.","link",1],
["Read","Fundamentals of SoC Design","Arm Education, free PDF book",GH+"arm-education/Fundamentals-of-System-on-Chip-Design-on-Arm-Cortex-M-Microcontrollers",{1:"Chapter 2: basics of chip design.",2:"Chapter 4: interconnects. Chapter 5: AMBA."},"A gentler start than the spec. Good when you want the why before the rules.","Free for personal use. Link to it.","link"],
["Read","AMBA lecture slides","Ando Ki, 26 PDFs with Verilog",GH+"adki/AMBA_AXI_AHB_APB/tree/master/slides",{3:"Slides 05 (APB) and 06 (drive it from a testbench).",4:"Slides 08 (AHB).",7:"Slides 11 (AHB design) and 12 (AHB to APB).",8:"Slides 04 (arbiter project) and 09 (AHB5).",9:"Slides 03 and 10 (bus models for testing)."},"The closest match to your curve: slides and working code for APB, AHB, the bridge and arbitration. Written 2013 to 2017, so it says master and slave.","The readme says 2-clause BSD. Code can be adapted with credit.","reuse",1],
["Read","AHB pages with waveforms","VLSI Verify","https://vlsiverify.com/protocols/ahb/waits-and-responses/",{4:"The AHB introduction pages.",6:"Waited transfers, with a checklist at the end."},"Short web pages that follow the 2021 wording. The waits page covers the same rules as stage 6.","Website. Link to it.","link"],
["Read","AHB-Lite lecture, Michigan","EECS 373, slides 4–24","https://web.eecs.umich.edu/~prabal/teaching/eecs373-f14/slides/lec6.pdf",{4:"Slides 11–16: pipeline and wait states.",5:"Slides 17–23: sizes and bursts."},"One waveform per slide. A fast second look at stages 4 and 5.","University slides. Link to them.","link"],
["Read","Multi-layer AHB overview","Arm, DVI 0045B, 12 pages","https://documentation-service.arm.com/static/5f9136e7f86e16515cdc271f",{8:"All of it: several managers working at the same time."},"The 2021 spec skips multi-manager design and sends you here.","Free to read. Link to it.","link"],
["Watch","AMBA AHB playlist","All About VLSI, 12 lessons","https://www.youtube.com/playlist?list=PLqPfWwayuBvNX_IQPBHGJn8YFkvI86lr9",{4:"Start with lesson 1, a 41 minute introduction."},"The fullest video series the search turned up. I checked that it exists, but I have not watched it.","Video. Link to it.","link"],
["Read","Crossing between clocks","ZipCPU article","https://zipcpu.com/blog/2017/10/20/cdc.html",{7:"All of it: two flip-flops for one signal, a FIFO for a stream."},"What to do when the fast and slow clocks are unrelated. A bridge between such clocks needs this.","Website. Link to it.","link"],
["Practise","HDLBits","Verilog puzzles in the browser","https://hdlbits.01xz.net/wiki/Main_Page",{1:"Getting started, then flip-flops and state machines."},"Nothing to install, and it checks your answer. Do this if Verilog is new to you.","Website. Link to it.","link",1],
["Practise","Beginner's tutorial","ZipCPU","https://zipcpu.com/tutorial/",{1:"The first lessons: wires, then registers.",9:"The formal verification parts."},"Teaches Verilog, Verilator and formal checking together, which are the tools this course uses.","Website. Link to it.","link"],
["Practise","brokenBench","Aditya Shevade",GH+"adibis/brokenBench",{9:"The learn track first, then sv, uvm and csr."},"The model for your broken files. Its Makefile and checker scripts are worth reusing.","MIT. Code can be reused with credit.","reuse",1],
["Practise","Verify This!","Leandro Tozzi, free UVM course","https://leandrotozzi.github.io/verifythis/en/",{9:"All 8 units. 38 examples and 19 exercises."},"A full UVM course that runs on Verilator, so you need no paid simulator. New and little known, but it is the best fit for stage 9.","Slides CC BY 4.0, code Apache-2.0. Reusable with credit.","reuse",1],
["Practise","chipdv.io","Companion to brokenBench","https://chipdv.io",{9:"The register (CSR) verification articles."},"Real verification problems worked through in writing.","Website. Link to it.","link"],
["Code","Wally RISC-V SoC","Harvey Mudd and Oklahoma State",GH+"openhwfoundation/cvw/tree/main/src/uncore",{3:"gpio_apb.sv, 153 lines.",4:"ram_ahb.sv, 99 lines.",7:"ahbapbbridge.sv, 97 lines."},"Real chip code that is short enough to read in one sitting. Perfect raw material for broken files.","Apache-2.0 style licence. Code can be adapted with credit.","reuse",1],
["Code","AHB-Lite interconnect","Roa Logic",GH+"RoaLogic/ahb3lite_interconnect",{7:"How one address picks one subordinate.",8:"Priority and round-robin arbitration."},"A complete multi-layer switch with a testbench. Read it after you have tried your own.","Non-commercial licence. Read it, do not copy it in.","link"],
["Code","AHB-Lite to APB4 bridge","Roa Logic",GH+"RoaLogic/ahb3lite_apb_bridge",{7:"Compare it with Wally's 97-line bridge."},"Shows what changes when each bus has its own clock.","Non-commercial licence. Read it, do not copy it in.","link"],
["Code","AHB2APB formal checks","ECE 560 course project",GH+"Ghonimo/Formal-Verification-of-an-AHB2APB-Bridge",{9:"The sva folder, and the final report PDF."},"Bus rules written as assertions, with a report on what they found.","GPL-3.0. Link to it rather than copying.","link"],
["Code","AHB-Lite UVM agent","seabeam, yuu_ahb",GH+"seabeam/yuu_ahb",{9:"The manager and subordinate agents."},"A finished agent to compare yours with. It has no protocol checker yet, so that part is yours to write.","MIT. Code can be reused with credit.","reuse"],
["Code","UVM register model on APB","JoseIuri, UVM-APB_RAL",GH+"JoseIuri/UVM-APB_RAL",{9:"reg2apb_adapter.sv and the reg_lib folder."},"A small, complete register model example. Pairs with brokenBench's csr track.","MIT. Code can be reused with credit.","reuse"],
["Tools","Verilator","Free simulator","https://verilator.org/guide/latest/example_binary.html",{1:"Install it, then run this first example."},"Runs every exercise. Homebrew has 5.054. Verify This! needs 5.050 or newer, so that fits.","Free, open source.","reuse",1],
["Tools","WaveDrom","Draws waveforms from text","https://wavedrom.com/tutorial.html",{1:"The tutorial: write a clock and a bus.",4:"Draw a transfer before you code it."},"Type a few characters, get a timing diagram. Good for drawing what you expect before you run it.","MIT. Can be built into the course site.","reuse"],
["Tools","VaporView","Waveforms inside VS Code",GH+"Lramseyer/vaporview",{1:"Open the trace from your first simulation."},"See your own bus signals next to your code.","GPL-3.0. Use it as a tool.","link"],
["Tools","SBY","Formal checker","https://yosyshq.readthedocs.io/projects/sby/en/latest/",{9:"The getting started page."},"Tries every possible bus sequence, not just random ones. Free partner to the ZipCPU tutorial.","Free, open source.","link"],
["Next: AXI","Introduction to AMBA AXI","Arm, 63 pages","https://documentation-service.arm.com/static/6560cd802c8b3557fee70a89",{10:"Pages 11–40: the channels, transfers and signals. Then the quiz on page 61."},"Start here for AXI, before the spec. AXI has separate channels for addresses, data and responses, each with its own VALID and READY.","Free to read. Link to it.","link",1],
["Next: AXI","AXI protocol spec","Arm, IHI 0022 Issue L, 2025, 320 pages","https://documentation-service.arm.com/static/68b03beb01ae952d9559f9eb",{10:"Part A2, from page 26: how AXI moves data. Part A3, from page 42: transactions. Look up the rest."},"The AXI spec that was missing from your folder. This is the newest issue I found, dated August 2025.","Free to read. Link to it, do not copy it.","link"],
["Next: AXI","AXI lecture slides","Ando Ki, slides 16 and 17",GH+"adki/AMBA_AXI_AHB_APB/tree/master/slides",{10:"Slides 16 (introduction) and 17 (details)."},"Same author and style as the AHB and APB slides above, so it is an easy next step.","The readme says 2-clause BSD. Code can be adapted with credit.","reuse"]];
let rs=0,rcol=0;
const sid=k=>k-1;
function shelf(){let g="",h=`<div class="rr hd"><span></span>${S.map((s,i)=>`<button data-c="${i+1}" aria-pressed="${rcol==i+1}" title="${s.t}" style="--tone:${TONE(i)}">${i+1}</button>`).join("")}</div>`;
 RS.forEach((r,i)=>{if(r[0]!=g){g=r[0];h+=`<h3>${g}</h3>`}
  h+=`<div class="rr row ${i==rs?"on":""} ${rcol&&!r[4][rcol]?"dim":""}" data-r="${i}" role="button" tabindex="0" aria-pressed="${i==rs}"><span class="nm">${r[8]?'<b class="st" role="img" aria-label="top pick">★</b>':""}${r[1]}<small>${r[2]}</small></span>${r[4][10]?`<span class="after">after stage 9</span>`:S.map((s,c)=>`<i class="${r[4][c+1]?"f":""}" style="--tone:${TONE(c)}"></i>`).join("")}</div>`});
 $("#shelf").innerHTML=h;const r=RS[rs];
 $("#rinfo").innerHTML=`<div class="sub">${r[0]}${r[8]?" · ★ top pick":""}</div><h2>${r[1]}</h2><p class="sub">${r[2]}</p><p style="margin-top:10px">${r[5]}</p>
 <p style="margin-top:14px"><a class="btn go" href="${r[3]}" target="_blank" rel="noopener">Open it ↗</a></p>
 <h3>What to use, by stage</h3>${Object.entries(r[4]).map(([k,t])=>k>9?`<div class="use" style="--tone:var(--panel2)"><span>After stage 9<small>${t}</small></span></div>`:`<button class="use" data-st="${k-1}" style="--tone:${TONE(k-1)}"><b>${k}</b><span>${S[k-1].t}<small>${t}</small></span></button>`).join("")}
 <h3>Can it go in your course?</h3><div class="lic ${r[7]}"><b>${r[7]=="reuse"?"Yes, reuse":"Link only"}</b> ${r[6]}</div>`}
$("#shelf").onclick=e=>{const c=e.target.closest("[data-c]"),r=e.target.closest("[data-r]");if(c){rcol=rcol==+c.dataset.c?0:+c.dataset.c;if(rcol&&!RS[rs][4][rcol])rs=RS.findIndex(x=>x[4][rcol]);shelf()}else if(r){rs=+r.dataset.r;shelf();if(innerWidth<=900)$("#rinfo").scrollIntoView({block:"start"})}};
$("#shelf").onkeydown=e=>{const r=e.target.closest("[data-r]");if(r&&(e.key=="Enter"||e.key==" ")){e.preventDefault();rs=+r.dataset.r;shelf();$(`#shelf [data-r="${rs}"]`).focus()}};
$("#rinfo").onclick=e=>{const b=e.target.closest("[data-st]");if(b){go("curve");pick(+b.dataset.st)}};
const extra=i=>RS.map((r,n)=>[r,n]).filter(([r])=>r[4][i+1]).sort((a,b)=>(b[0][8]||0)-(a[0][8]||0));


