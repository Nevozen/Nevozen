import {execFileSync} from 'node:child_process';
import {writeFileSync, readFileSync, mkdirSync} from 'node:fs';

const out = process.argv[2] || 'dist';
const owner = 'Nevozen';
const query = `query {
  user(login:"Nevozen") {
    repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER) {
      nodes {name stargazerCount forkCount primaryLanguage {name color}
        languages(first:12,orderBy:{field:SIZE,direction:DESC}) {edges {size node{name color}}}
      }
    }
    contributionsCollection {
      contributionCalendar { totalContributions weeks { contributionDays {date contributionCount contributionLevel} } }
    }
  }
}`;
const {data,errors}=JSON.parse(execFileSync('gh',['api','graphql','-f','query='+query],{encoding:'utf8'}));
if(errors || !data?.user) throw Error('Unable to read public profile');
const repos=data.user.repositories.nodes;
const cal=data.user.contributionsCollection.contributionCalendar;
const days=cal.weeks.flatMap(w=>w.contributionDays);
const latest=days.at(-1).date;
const stars=repos.reduce((a,r)=>a+r.stargazerCount,0);
let longest=0, streak=0;
for(const d of days) {
  if(d.contributionCount) streak++;
  else if(d.date!==latest) streak=0;
  longest=Math.max(streak,longest);
}
const night='#10142e', coral='#ff6576', gold='#ffbf67', white='#fff1db', muted='#bbc2eb', aqua='#65e2d1';
const box=(x,y,w,h,fill,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const txt=(x,y,size,color,s,bold=400,font='Arial,Helvetica,sans-serif',extra='')=>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="${font}" font-weight="${bold}" ${extra}>${s}</text>`;
const mono=(x,y,size,color,s)=>txt(x,y,size,color,s,700,'Consolas,monospace');
mkdirSync(out,{recursive:true});
function svg(file,w,h,title,body) {
  writeFileSync(out+'/'+file+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${title}</title>\n${body}\n</svg>\n`);
}
const projects=[
 ['QuantCompile','QuantCompile','Turn research papers into local backtests','and trace each rule to the source.','M2 3v22h26M7 19l6-8 5 3 9-11M21 3h6v6'],
 ['Stow','Stow','Group links into batches. Download them','on Windows whenever you’re ready.','M2 4h26v6H2zM4 10v16h22V10M12 16h6'],
 ['AccStacks','AccStacks','Track game account inventory, listings','and profit across marketplaces.','M1 8L15 1l14 7-14 7zM2 15l13 7 13-7M2 22l13 7 13-7'],
 ['NetLP','NetLP / LPStacks','Compare a liquidity pool with holding','the same assets after fees and costs.','M13 2a13 13 0 1 0 14 14H13ZM19 2v8h8Q25 4 19 2Z'],
 ['WatchCommerce','WatchCommerce','Connect orders, stock, invoices and CRM','with RabbitMQ and an API gateway.','M1 3h4l4 16h16l3-12H7M10 25h2M22 25h2'],
 ['simulasi-investasi-app','Investment simulator','Explore how regular deposits and','reinvested dividends affect growth.','M3 26v-8h4v8zM13 26V12h4v14zM23 26V4h4v22z'],
 ['menteri-app','menteri-app','A Laravel directory for Indonesian','ministers and their cabinet positions.','M4 3h22v24H4zM10 3v24M16 10h5M16 16h5'],
 ['Portofolio','Portfolio','A closer look at my design work,','web projects and student experience.','M1 3h28v22H1Z M1 10h28M6 6h1M12 6h1']
];
for(const [repo,name,a,b,path] of projects){
 const r=repos.find(v=>v.name===repo);
 if(!r) throw Error('Public repository missing: '+repo);
 const lang=r.primaryLanguage;
 const icon=`<path transform="translate(24 20)" d="${path}" fill="none" stroke="${gold}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
 const star=`<path d="M0-12L3-4L12-4L5 2L7 11L0 6L-7 11L-5 2L-12-4L-3-4Z" fill="${gold}" transform="translate(345 158)"/>`;
 const fork=`<g transform="translate(431 147)" stroke="${muted}" stroke-width="2.5" fill="none"><circle r="3"/><circle cx="16" r="3"/><circle cx="8" cy="20" r="3"/><path d="M0 3v4l8 4 8-4V3M8 11v6"/></g>`;
 svg(repo,520,193,name,box(2,2,516,188,'#363963',13)+box(4,4,512,184,night,11)+icon
   +txt(68,46,31,coral,name,700)+txt(25,88,24,muted,a)+txt(25,119,24,muted,b)
   +box(26,149,18,18,lang.color,5)+mono(56,166,22,white,lang.name)+star+mono(368,166,22,white,r.stargazerCount)+fork+mono(463,166,22,white,r.forkCount)
   +`<path d="M470 42l19-19m-15 0h15v15" stroke="#8389bd" stroke-width="3" fill="none"/>`);
}
const langMap=new Map();
for(const r of repos) if(r.name!==owner) for(const {size,node} of r.languages.edges){
 langMap.set(node.name,(langMap.get(node.name)||0)+size);
}
const langs=[...langMap.entries()].sort((a,b)=>b[1]-a[1]);
const total=langs.reduce((a,p)=>a+p[1],0);
const portrait=readFileSync(new URL('../assets/welcome.svg',import.meta.url),'utf8').match(/data:image\/webp;base64,[A-Za-z0-9+/=]+/)[0];
let panel=box(0,0,1200,352,night,16)+box(18,18,1164,316,coral,3)+box(22,22,1156,308,night)
 +box(20,20,282,47,'#de405c')+mono(41,53,25,white,'OPERATOR  /  01')
 +txt(47,149,68,white,owner,400,'Georgia,serif')+txt(49,194,27,gold,'Zhafir Wardana',500)
 +mono(50,238,21,muted,'FULL-STACK DEVELOPER')
 +`<image x="929" y="78" width="229" height="250" xlink:href="${portrait}"/>`;
const rows=[['PUBLIC REPOS',repos.length,20],['TOTAL STARS',stars,10],['CONTRIBUTIONS',cal.totalContributions,500],['STREAK',streak,14],['BEST STREAK',longest,30]];
for(const [i,[title,value,max]] of rows.entries()){
 const y=62+i*44;
 panel+=mono(414,y,23,muted,title);
 for(let j=0;j<10;j++)panel+=box(625+j*22,y-19,18,20,j<Math.min(10,Math.ceil(value*10/max))?(j>6?gold:coral):'#303457',1);
 panel+=mono(855,y,25,white,String(value)+(i>=3?'d':''));
}
panel+=box(48,266,854,2,'#343861');
let x=49;
for(const [i,[name,size]] of langs.slice(0,3).entries()){
 let label=name+' '+Math.round(size/total*100)+'%';
 panel+=box(x,290,16,16,[aqua,gold,coral][i])+mono(x+28,307,22,white,label);
 x+=label.length*13.6+60;
}
svg('operator',1200,352,'Nevozen · Public activity over the last year through '+latest,panel);
console.log({latest,rows,languages:langs.slice(0,3)});

// Visit each active calendar square, switching direction between columns.
const trail=[], cells=[], levels=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'];
let row=3;
function visit(x,y) { trail.push([x,y]); }
visit(0,row);
cal.weeks.forEach((week,x)=>{
 const active=[];
 week.contributionDays.forEach(day=>{
  const y=new Date(day.date+'T00:00:00Z').getUTCDay();
  const cell={x,y,l:levels.indexOf(day.contributionLevel)};
  cells.push(cell);
  if(cell.l>0)active.push(cell);
 });
 if(x%2) active.reverse();
 for(const cell of active){
  while(row!==cell.y) {row+=Math.sign(cell.y-row);visit(x,row);}
  cell.step=trail.length-1;
 }
 visit(x+1,row);
});
const cycle=trail.length+16, rate=.13, duration=+(cycle*rate).toFixed(2);
const pos=([x,y])=>[19+x*22,22+y*22];
let chart=`<style>@media(prefers-reduced-motion:reduce){.runner{display:none}.cell{opacity:1!important}}</style>`;
for(const cell of cells){
 const [x,y]=pos([cell.x,cell.y]);
 chart+=box(x,y,17,17,'#303453',4);
 if(cell.l>0){
  const t=Math.round(10000*(cell.step+2)/cycle)/100;
  chart+=`<g class="cell" style="animation:e${cell.step} ${duration}s steps(1) infinite"><style>@keyframes e${cell.step}{0%,97.5%{opacity:1}${t}%{opacity:0}}</style>${box(x,y,17,17,['','#674577','#af436c','#fb576a','#ffb052'][cell.l],4)}</g>`;
 }
}
const points=[[-2,3],[-1,3],...trail,...Array(13).fill([55,row]),[-2,3]].map(p=>pos(p).join(' ')).join(';');
for(let i=6;i>=0;i--){
 const square=box(0,0,18,18,i===0?white:aqua,4)+(i?'':box(5,4,4,5,night)+box(12,4,4,5,night)+box(1,-4,5,6,white)+box(13,-4,5,6,white));
 chart+=`<g class="runner" transform="translate(-40 -40)" opacity="${1-i*.11}"><animateTransform attributeName="transform" type="translate" calcMode="discrete" values="${points}" dur="${duration}s" begin="${(i*rate).toFixed(2)}s" repeatCount="indefinite"/>${square}</g>`;
}
const width=cal.weeks.length*22+33;
svg('snake',width,194,'Neko follows the last year of GitHub contributions',box(0,0,width,194,night,14)+chart);
