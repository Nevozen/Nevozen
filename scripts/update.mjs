import {execFileSync} from 'node:child_process';
import {writeFileSync, mkdirSync} from 'node:fs';

const out = process.argv[2] || 'dist';
const query = `query {
  user(login:"Nevozen") {
    repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER) {
      nodes {name stargazerCount primaryLanguage {name color}}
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
let streak=0;
for(const d of days) {
  if(d.contributionCount) streak++;
  else if(d.date!==latest) streak=0;
}
const night='#0b1529', white='#f0f6ff', aqua='#92d4ff';
const box=(x,y,w,h,fill,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
const txt=(x,y,size,color,s,bold=400,font='Arial,Helvetica,sans-serif')=>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="${font}" font-weight="${bold}">${s}</text>`;
mkdirSync(out,{recursive:true});
function svg(file,w,h,title,body) {
  writeFileSync(out+'/'+file+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${title}</title>\n${body}\n</svg>\n`);
}
const projects=[
 ['QuantCompile','Test trading strategies from','research papers locally.'],
 ['Stow','Collect links and download','in batches on Windows.'],
 ['AccStacks','Track game account listings,','sales and profit.'],
 ['WatchCommerce','Connect watch orders to','stock and billing services.']
];
const palette=`<style>
 .edge{stroke:#d5e0eb}.name{fill:#17598a}.copy{fill:#425368}.meta{fill:#566780}
 @media(max-width:275px){.name{font-size:37px}.copy{font-size:33px}.meta{font-size:28px}.arrow{display:none}}
 @media(prefers-color-scheme:dark){
 .edge{stroke:#28394b}.name{fill:#a5d7ff}.copy{fill:#c2cfe0}.meta{fill:#9eb0ca}
 }
</style>`;
for (const [name,line1,line2] of projects) {
 const r=repos.find(repo=>repo.name===name);
 if (!r) throw Error('Missing project: '+name);
 const lang=r.primaryLanguage;
 const card=palette+`<rect x="5" y="4" width="510" height="189" rx="12" stroke-width="1.5" class="edge" fill="none"/>
   <g font-family="Arial,Helvetica,sans-serif">
    <text x="29" y="47" font-size="31" class="name" font-weight="600">${name}</text>
    <path d="M459 49l18-18m-15 0h15v15" class="edge arrow" fill="none" stroke-width="3"/>
    <g class="copy" font-size="25"><text x="29" y="89">${line1}</text><text x="29" y="125">${line2}</text></g>
    ${box(30,151,14,14,lang.color,7)}<text x="55" y="166" font-size="22" class="meta">${lang.name}</text>
${r.stargazerCount?`<text x="487" y="166" font-size="22" text-anchor="end" class="meta">☆ ${r.stargazerCount}</text>`:''}
   </g>`;
 svg('work-'+name,520,198,name+' · '+line1+' '+line2,card);
}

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
 chart+=box(x,y,17,17,'#1b2e48',4);
 if(cell.l>0){
  const t=Math.round(10000*(cell.step+2)/cycle)/100;
  chart+=`<g class="cell" style="animation:e${cell.step} ${duration}s steps(1) infinite"><style>@keyframes e${cell.step}{0%,97.5%{opacity:1}${t}%{opacity:0}}</style>${box(x,y,17,17,['','#2b5379','#397da3','#55aecd','#9be1f6'][cell.l],4)}</g>`;
 }
}
const points=[[-2,3],[-1,3],...trail,...Array(13).fill([55,row]),[-2,3]].map(p=>pos(p).join(' ')).join(';');
for(let i=6;i>=0;i--){
 const square=box(0,0,17,17,i===0?white:aqua,4);
 chart+=`<g class="runner" transform="translate(-40 -40)" opacity="${1-i*.11}"><animateTransform attributeName="transform" type="translate" calcMode="discrete" values="${points}" dur="${duration}s" begin="${(i*rate).toFixed(2)}s" repeatCount="indefinite"/>${square}</g>`;
}
const width=cal.weeks.length*22+33;
const summary=txt(22,44,26,white,cal.totalContributions+' contributions in the past year',500)
  +txt(660,44,24,'#a5bedc',repos.length+' public repos')
  +txt(944,44,24,'#a5bedc',streak+'-day streak');
svg('tide',width,246,'GitHub activity through '+latest,box(0,0,width,246,night,12)+summary+`<g transform="translate(0 50)">${chart}</g>`);
console.log({latest,repos:repos.length,contributions:cal.totalContributions,streak});
