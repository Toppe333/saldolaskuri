// Saldolaskuri: pikatreenin liikkeet.
// Each move is a figure drawn from code (SVG): a few key poses or a custom renderer, interpolated in tempo.
// Needs the markup of the pikatreeni view in index.html (#wo with #svg, #world, #back, #live, #front, #scrub ...).
{
const R=Math.PI/180, L={shin:.45,thigh:.45,torso:.55};
const v=(x,y)=>({x,y}), add=(a,b)=>v(a.x+b.x,a.y+b.y), sub=(a,b)=>v(a.x-b.x,a.y-b.y), mul=(a,k)=>v(a.x*k,a.y*k);
const dirUp=deg=>v(Math.sin(deg*R),Math.cos(deg*R));          // 0° = straight up, + = forward
const lerp=(a,b,k)=>a+(b-a)*k, mix=(a,b,k)=>v(lerp(a.x,b.x,k),lerp(a.y,b.y,k));
const cw=(p,deg)=>{const c=Math.cos(deg*R),s=Math.sin(deg*R);return v(p.x*c+p.y*s,-p.x*s+p.y*c)}; // rotate clockwise
const P=pt=>[pt.x,-pt.y];                                      // world (y up) -> svg (y down)
const f3=n=>n.toFixed(3);
// two-bone IK: from root to target, middle joint on the side of perpendicular (u.y,-u.x)
function ik(root,target,a,b){
  let dx=target.x-root.x,dy=target.y-root.y,d=Math.hypot(dx,dy);
  const u=v(dx/d,dy/d);d=Math.min(d,a+b-1e-4);
  const c=Math.max(-1,Math.min(1,(a*a+d*d-b*b)/(2*a*d))),s=Math.sqrt(1-c*c);
  return add(root,add(mul(u,a*c),mul(v(u.y,-u.x),a*s)));
}
// --- 3D kit for the custom (non side view) renderers: x = sideways, y = up, z = away from the viewer
const V3=(x,y,z)=>({x,y,z}), a3=(a,b)=>V3(a.x+b.x,a.y+b.y,a.z+b.z), s3=(a,b)=>V3(a.x-b.x,a.y-b.y,a.z-b.z), m3=(a,k)=>V3(a.x*k,a.y*k,a.z*k);
const dot3=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z, n3=a=>m3(a,1/(Math.sqrt(dot3(a,a))||1)), mix3=(a,b,k)=>a3(a,m3(s3(b,a),k));
function ik3(root,target,a,b,pole){                       // two-bone IK, middle joint bent towards pole
  const d=s3(target,root),dist=Math.min(Math.sqrt(dot3(d,d)),a+b-1e-4),u=n3(d);
  const w=n3(s3(pole,m3(u,dot3(pole,u)))),c=Math.max(-1,Math.min(1,(a*a+dist*dist-b*b)/(2*a*dist)));
  return a3(root,a3(m3(u,a*c),m3(w,a*Math.sqrt(1-c*c))));
}
// perspective from a raised camera: far points get smaller (K) and higher (E); OX slants depth sideways
const persp=(K,E,OX=0)=>p=>{const f=1/(1+p.z*K);return v((p.x+p.z*OX)*f,(p.y+p.z*E)*f)};
// camera turned by yaw (deg) around the vertical axis before the perspective: a person facing +x is seen from the front-left
const camYaw=(yaw,K,E)=>{const c=Math.cos(yaw*R),s=Math.sin(yaw*R),pp=persp(K,E);return p=>pp(V3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c))};
const rotY=(p,deg)=>{const c=Math.cos(deg*R),s=Math.sin(deg*R);return V3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)};   // +deg turns +x towards -z
// svg helpers taking 2D world points
const segW=(e,a,b)=>{const A=P(a),B=P(b);e.setAttribute('x1',f3(A[0]));e.setAttribute('y1',f3(A[1]));e.setAttribute('x2',f3(B[0]));e.setAttribute('y2',f3(B[1]))};
const dotW=(e,p,r)=>{const A=P(p);e.setAttribute('cx',f3(A[0]));e.setAttribute('cy',f3(A[1]));if(r!=null)e.setAttribute('r',f3(r))};
const polyW=(e,pts)=>e.setAttribute('points',pts.map(p=>P(p).map(f3).join(',')).join(' '));
// a limb = surface-coloured halo under a body-coloured stroke, so crossing limbs stay readable
const limb=(g,w,c)=>({h:el('line',{'stroke-linecap':'round','stroke-width':w+.04,stroke:'var(--surface)'},g),l:el('line',{'stroke-linecap':'round','stroke-width':w,stroke:c||'var(--body)'},g)});
const limbW=(o,a,b)=>{segW(o.h,a,b);segW(o.l,a,b)};
const plain=(g,w,c)=>el('line',{'stroke-linecap':'round','stroke-width':w,stroke:c||'var(--body)'},g);
function smooth(pts){
  const q=pts.map(P);let d='';
  for(let i=1;i<q.length-1;i++){const m=[(q[i][0]+q[i+1][0])/2,(q[i][1]+q[i+1][1])/2];d+=' Q'+f3(q[i][0])+' '+f3(q[i][1])+' '+f3(m[0])+' '+f3(m[1])}
  const l=q[q.length-1];return d+' L'+f3(l[0])+' '+f3(l[1]);
}
function arrow(x1,y1,x2,y2){
  const a=P(v(x1,y1)),b=P(v(x2,y2)),ang=Math.atan2(b[1]-a[1],b[0]-a[0]),h=.035;
  const l=[b[0]-h*Math.cos(ang-.6),b[1]-h*Math.sin(ang-.6)],r=[b[0]-h*Math.cos(ang+.6),b[1]-h*Math.sin(ang+.6)];
  return 'M'+a.map(f3).join(' ')+' L'+b.map(f3).join(' ')+' M'+l.map(f3).join(' ')+' L'+b.map(f3).join(' ')+' L'+r.map(f3).join(' ');
}
const NS='http://www.w3.org/2000/svg';
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);parent.appendChild(e);return e}
const LEG=(cls,t,style)=>'<span><i class="sw '+cls+'"'+(style?' style="'+style+'"':'')+'></i>'+t+'</span>';

const MOVES={
  lantio:{
    // drawn facing +x, shown mirrored so the figure faces left like the reference photos.
    // Hands and the balls of the feet never move; arms are always straight (shoulder stays on a circle around the hand).
    name:'Lantion avaus',dose:'20 toistoa',mirror:true,view:[-.68,-1.02,1.36,1.12],floor:[-.66,.66],shadow:[-.05,.5],trail:'hip',work:['thigh'],ghost:true,
    phases:[['Lantio eteen',1.3,0,1],['Suora linja',.7,1,1],['Takaisin',1.2,1,0],['Kyykky',.4,0,0]],
    legend:LEG('','Reiden etuosa ja lonkan koukistajat venyvät')+LEG('ghost','Loppuasento')+LEG('dot','Lantion rata'),
    steps:['Mene syvään kyykkyyn selkä suorana niin, että pakarat ovat irti maasta ja lähellä käsivarsia.','Kämmenet maahan vartalon taakse, käsivarret suorina. Kyynärpäät pysyvät lukossa koko liikkeen ajan.','Työnnä lantio eteen ja laske polvet maahan. Kädet ja jalkaterät pysyvät paikallaan, vain kantapäät nousevat.','Loppuasennossa linja polvista napaan ja leukaan on suora.','Palaa kyykkyyn. Tee 20 toistoa.'],
    pose(s){
      const hand=v(-.5,.03), ARM=.69, T=.5, ball=v(.12,.025);
      const sh=add(hand,mul(dirUp(lerp(16.9,24.7,s)),ARM));
      const c=lerp(0,-51.2,s), hip=sub(sh,mul(dirUp(c),T));       // start: back upright; end: knee-hip-shoulder in one line
      const lift=lerp(0,50,s);                                       // heel lifts, ball of the foot stays put
      const ankle=add(ball,cw(v(-.12,.05),lift)), heel=add(ball,cw(v(-.18,0),lift));
      const knee=ik(ankle,hip,L.shin,L.thigh);
      const head=add(sh,mul(dirUp(lerp(4,-48,s)),.2));
      return {ankle,knee,hip,sh,head,el:mix(sh,hand,.5),hand,foot:[heel,ball,v(.2,.025)]};
    }
  },
  venytys:{
    name:'Takareisi­venytys',dose:'60 s',view:[-.5,-1.1,1.34,1.2],floor:[-.45,.8],shadow:[.06,.36],trail:null,work:['thigh','shin'],ghost:true,
    timed:true,countdown:true,
    phases:[['Venytä',60,0,1,'Pidä jalat suorina ja peppu takana. Nytkytä kevyesti ylös ja alas, ja anna vartalon painua joka kerta vähän syvemmälle.']],
    legend:LEG('','Takareidet venyvät')+LEG('ghost','Syvin asento lopussa'),
    steps:['Leveä haara-asento, jalkaterät hieman ulospäin.','Pidä jalat suorina. Vie peppu taakse ja taivu eteen lantiosta. Anna käsien ja pään roikkua.','Nytkytä kevyesti ylös ja alas ja painu pikkuhiljaa syvemmälle.','Jatka 60 sekuntia. Äänimerkki kertoo, kun aika on täynnä.'],
    pose(s,ctx){
      const b=.5-.5*Math.cos(2*Math.PI*(ctx.tt||0)/1.1)*(s<1?1:0);  // the bounce, about once a second
      const ankle=v(0,.07), hip=add(ankle,mul(dirUp(-(8+5*s+1.5*b)),.899)); // legs straight: hip stays a full leg length from the ankle
      const knee=ik(ankle,hip,L.shin,L.thigh);
      const c=100+28*s+9*b, sh=add(hip,mul(dirUp(c),L.torso));
      const head=add(sh,mul(dirUp(c+28),.19));
      const hand=v(sh.x-.04,Math.max(.12,sh.y-.56)), el=ik(sh,hand,.3,.28);
      return {ankle,knee,hip,sh,head,el,hand,foot:[v(-.05,.025),v(.2,.025)]};
    }
  },
  silta:{
    // drawn facing +x (towards the feet), shown mirrored like the photos. Hands and heels never move, arms stay straight.
    // End: heels, knees, shoulders and hands form a near-rectangle (shins and arms vertical, thighs level).
    name:'Siltaliike',dose:'20 toistoa',mirror:true,view:[-.38,-.97,1.5,1.07],floor:[-.32,1.08],shadow:[.42,.55],trail:'hip',work:['thigh','torso'],ghost:true,
    phases:[['Ylös',1.4,0,1],['Pito',1.0,1,1],['Alas',1.2,1,0],['Ala',.5,0,0]],
    legend:LEG('','Pakarat ja keskivartalo')+LEG('ghost','Loppuasento')+LEG('dot','Lantion rata'),
    steps:['Kämmenet maahan vartalon taakse ja kantapäät eteen. Peppu on ilmassa kämmenten kohdalla, käsivarret suorina.','Työnnä lantio eteen ja ylös. Kantapäät ja kämmenet pysyvät paikallaan.','Yläasennossa sääret ja käsivarret ovat pystysuorassa ja polvet 90° kulmassa: kantapäät, polvet, olkapäät ja kämmenet muodostavat suorakulmion.','Katse taakse ja leuka ylös.','Laske lantio rauhassa takaisin alas. Tee 20 toistoa.'],
    pose(s){
      const hand=v(0,.03), ARM=.6, T=.45, SHIN=.45, THIGH=.4, ankle=v(.836,.07);
      const sh=add(hand,mul(dirUp(lerp(-4,0,s)),ARM));
      const hip=sub(sh,mul(dirUp(lerp(-3.5,-75.9,s)),T));
      const knee=ik(ankle,hip,SHIN,THIGH);
      const head=add(sh,mul(dirUp(lerp(-4,-88,s)),.2));
      const F0=[v(.815,.02),v(.87,.22)], F1=[v(.79,.025),v(1.0,.025)];  // on the heels with toes up -> sole flat
      return {ankle,knee,hip,sh,head,el:mix(sh,hand,.5),hand,foot:F0.map((p,i)=>mix(p,F1[i],s))};
    }
  },
  kierto:{
    // FRONT view (a rotation reads only from the front). Custom renderer: two arms, two thighs, torso as a shape.
    // Phases 0-3 lift the figure's left elbow (viewer's left), phases 4-7 the other one. Knees, feet and the planted elbow never move.
    name:'Rintarangan kierto',dose:'20 toistoa / puoli',custom:true,view:[-.62,-1.06,1.24,1.14],floor:[-.58,.58],shadow:[0,.42],trail:null,work:[],ghost:false,
    phases:[['',1.6,0,1],['',.8,1,1],['',1.4,1,0],['',.5,0,0],['',1.6,0,1],['',.8,1,1],['',1.4,1,0],['',.5,0,0]],
    legend:LEG('','Rintaranka kiertyy')+LEG('dot','Kyynärpään rata')+LEG('breath','Katse'),
    steps:['Asetu polvillesi: polvet ja jalkaterät maassa.','Laske kyynärpäät maahan ja laita kädet ristiin niskan taakse.','Nosta toinen kyynärpää kohti kattoa kiertämällä rintarankaa. Katse seuraa kyynärpäätä.','Kaikki muu pysyy paikallaan: polvet, jalkaterät ja toinen kyynärpää.','Laske takaisin. Tee 20 toistoa per puoli vuorotellen.'],
    pose(){return null},
    elbow(side,s){                                   // raised elbow swings out and up towards the ceiling
      return v(lerp(side*.17,side*.24,s)+side*.14*Math.sin(Math.PI*s),lerp(.05,.92,s));
    },
    init(back,front){
      const line=(w,g)=>el('line',{'stroke-linecap':'round','stroke-width':w,stroke:'var(--body)'},g);
      const tr=el('path',{fill:'none',stroke:'var(--lift)','stroke-width':.014,'stroke-dasharray':'.001 .035','stroke-linecap':'round',opacity:.7},back);
      let d='';[-1,1].forEach(side=>{for(let i=0;i<=20;i++){const p=P(this.elbow(side,i/20));d+=(i?'L':'M')+f3(p[0])+' '+f3(p[1])}});
      tr.setAttribute('d',d);
      // depth by tone: thighs and feet furthest (faint), torso behind the arms (dimmer), arms and head in front
      const far=el('g',{opacity:.38},back), mid=el('g',{opacity:.62},back);
      this.thighs=[line(.13,far),line(.13,far)];
      this.feet=[line(.07,far),line(.07,far)];
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.08,'stroke-linejoin':'round'},mid);
      this.ub=el('ellipse',{fill:'var(--lift)'},back);
      this.gaze=el('line',{stroke:'var(--breath)','stroke-width':.014,'stroke-dasharray':'.001 .03','stroke-linecap':'round'},back);
      this.head=el('circle',{r:.1,fill:'var(--body)',stroke:'var(--surface)','stroke-width':.022},front);
      this.eye=el('circle',{r:.022,fill:'var(--surface)'},front);
      // a surface-coloured halo under each arm keeps it readable where it crosses the torso
      this.arms={};[-1,1].forEach(k=>{const h=el('g',{},front);
        this.arms[k]={hu:el('line',{'stroke-linecap':'round','stroke-width':.13,stroke:'var(--surface)'},h),hf:el('line',{'stroke-linecap':'round','stroke-width':.118,stroke:'var(--surface)'},h),
                      u:line(.09,h),f:line(.078,h)}});
      this.hands=el('circle',{r:.048,fill:'var(--body)'},front);
      front.appendChild(this.head);front.appendChild(this.eye);front.appendChild(this.gaze); // head in front: the hands are behind the neck
    },
    update(s,ctx){
      const seg=(e,a,b)=>{const A=P(a),B=P(b);e.setAttribute('x1',f3(A[0]));e.setAttribute('y1',f3(A[1]));e.setAttribute('x2',f3(B[0]));e.setAttribute('y2',f3(B[1]))};
      const side=ctx.phase<4?-1:1;                     // -1: viewer's left elbow rises
      const shUp=mix(v(side*.21,.36),v(side*.12,.52),s), shDown=mix(v(-side*.21,.36),v(-side*.22,.33),s);
      const elUp=this.elbow(side,s), elDown=v(-side*.17,.05);
      const head=mix(v(0,.25),v(-side*.05,.33),s), hands=add(head,mix(v(0,.09),v(side*.07,.1),s));
      const ga=lerp(-90,side<0?-233:53,s)*R, eye=add(head,v(.068*Math.cos(ga),.068*Math.sin(ga)));
      const hipL=v(-.14,.55),hipR=v(.14,.55),kneeL=v(-.17,.05),kneeR=v(.17,.05);
      seg(this.thighs[0],hipL,kneeL);seg(this.thighs[1],hipR,kneeR);
      seg(this.feet[0],v(-.2,.06),v(-.26,.12));seg(this.feet[1],v(.2,.06),v(.26,.12)); // toes peeking out behind the knees
      const sL=side<0?shUp:shDown, sR=side<0?shDown:shUp;
      this.torso.setAttribute('points',[hipL,hipR,sR,sL].map(p=>P(p).map(f3).join(',')).join(' '));
      const mid=mix(sL,sR,.5), ang=Math.atan2(sR.y-sL.y,sR.x-sL.x);
      const c=P(add(mid,v(0,.07)));
      this.ub.setAttribute('cx',f3(c[0]));this.ub.setAttribute('cy',f3(c[1]));this.ub.setAttribute('rx',.15);this.ub.setAttribute('ry',.065);
      this.ub.setAttribute('transform','rotate('+f3(-ang/R)+' '+f3(c[0])+' '+f3(c[1])+')');
      this.ub.setAttribute('opacity',(.12+.75*s).toFixed(2));
      const hp=P(head);this.head.setAttribute('cx',f3(hp[0]));this.head.setAttribute('cy',f3(hp[1]));
      const ep=P(eye);this.eye.setAttribute('cx',f3(ep[0]));this.eye.setAttribute('cy',f3(ep[1]));
      const A=(a,sh,e)=>{seg(a.hu,sh,e);seg(a.u,sh,e);seg(a.hf,e,hands);seg(a.f,e,hands)};
      A(this.arms[side],shUp,elUp);A(this.arms[-side],shDown,elDown);
      seg(this.gaze,add(head,mul(sub(elUp,head),.13/Math.hypot(elUp.x-head.x,elUp.y-head.y))),elUp);this.gaze.setAttribute('opacity',Math.max(0,(s-.15)/.85).toFixed(2));
      const hd=P(hands);this.hands.setAttribute('cx',f3(hd[0]));this.hands.setAttribute('cy',f3(hd[1]));
    }
  },
  olkapaa:{
    // FRONT view, custom renderer (same depth recipe as kierto). Hands and knees never move.
    // Phases 0-3 lower the figure's shoulder on the viewer's left, phases 4-7 the other one.
    // Geometry is written for side=-1 and mirrored in x for side=+1.
    name:'Olkapäät lattiaan',dose:'20 toistoa / puoli',custom:true,view:[-.98,-.8,1.96,.88],floor:[-.96,.96],shadow:[0,.7],trail:null,work:[],ghost:false,
    phases:[['',1.4,0,1],['',.6,1,1],['',1.2,1,0],['',.4,0,0],['',1.4,0,1],['',.6,1,1],['',1.2,1,0],['',.4,0,0]],
    legend:LEG('','Olkapää ja rintaranka avautuvat')+LEG('dot','Olkapään rata'),
    steps:['Asetu polvillesi: polvet maassa lantion levyisinä.','Vie kämmenet maahan erittäin leveälle, käsivarret suorina.','Laske toinen olkapää lattiaan. Sen puolen käsi pysyy suorana, ja olkapään ja kyljen välinen kulma on 90°.','Toinen käsi koukistuu niin, että kyynärvarsi on lähes pystysuorassa.','Kädet ja polvet pysyvät paikallaan. Nouse takaisin ja vaihda puolta.','Tee 20 toistoa per puoli vuorotellen.'],
    UP:.42,FORE:.42,HAND:.84,   // arm .84 = shoulder-to-hand distance at start and end, so the arm is straight there
    pose(){return null},
    joints(side,s){                                   // side=-1: viewer's left shoulder goes down
      const X=p=>v(-side*p.x,p.y);                     // written for side=-1, mirrored for +1
      // the lowering arm stays straight: its shoulder travels on a circle around the planted hand
      const aLow=lerp(40.7,3.6,s)*R, sLow=X(v(-this.HAND+.84*Math.cos(aLow),.03+.84*Math.sin(aLow))), sHigh=X(v(lerp(.2,.36,s),lerp(.58,.41,s)));
      const head=X(v(lerp(0,.14,s),lerp(.46,.13,s)));
      return {sLow,sHigh,head,hLow:X(v(-this.HAND,.03)),hHigh:X(v(this.HAND,.03))};
    },
    init(back,front){
      const line=(w,g)=>el('line',{'stroke-linecap':'round','stroke-width':w,stroke:'var(--body)'},g);
      const tr=el('path',{fill:'none',stroke:'var(--lift)','stroke-width':.014,'stroke-dasharray':'.001 .035','stroke-linecap':'round',opacity:.7},back);
      let d='';[-1,1].forEach(side=>{for(let i=0;i<=20;i++){const p=P(this.joints(side,i/20).sLow);d+=(i?'L':'M')+f3(p[0])+' '+f3(p[1])}});
      tr.setAttribute('d',d);
      const far=el('g',{opacity:.38},back), mid=el('g',{opacity:.62},back);
      this.thighs=[line(.13,far),line(.13,far)];
      this.feet=[line(.07,far),line(.07,far)];
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.08,'stroke-linejoin':'round'},mid);
      this.hl=el('ellipse',{fill:'var(--lift)'},back);
      this.arms=[0,1].map(()=>{const h=el('g',{},front);
        return {hu:el('line',{'stroke-linecap':'round','stroke-width':.13,stroke:'var(--surface)'},h),hf:el('line',{'stroke-linecap':'round','stroke-width':.118,stroke:'var(--surface)'},h),
                u:line(.09,h),f:line(.078,h),p:el('ellipse',{fill:'var(--body)',rx:.06,ry:.025},h)}});
      this.head=el('circle',{r:.1,fill:'var(--body)',stroke:'var(--surface)','stroke-width':.022},front);
    },
    update(s,ctx){
      const seg=(e,a,b)=>{const A=P(a),B=P(b);e.setAttribute('x1',f3(A[0]));e.setAttribute('y1',f3(A[1]));e.setAttribute('x2',f3(B[0]));e.setAttribute('y2',f3(B[1]))};
      const side=ctx.phase<4?-1:1, J=this.joints(side,s);
      const elbowUp=(sh,hand)=>{const a=ik(sh,hand,this.UP,this.FORE),b=ik(hand,sh,this.FORE,this.UP);return a.y>b.y?a:b};
      const hipL=v(-.15,.45),hipR=v(.15,.45);
      seg(this.thighs[0],hipL,v(-.16,.05));seg(this.thighs[1],hipR,v(.16,.05));
      seg(this.feet[0],v(-.19,.06),v(-.25,.12));seg(this.feet[1],v(.19,.06),v(.25,.12));
      const sL=side<0?J.sLow:J.sHigh, sR=side<0?J.sHigh:J.sLow;
      this.torso.setAttribute('points',[hipL,hipR,sR,sL].map(p=>P(p).map(f3).join(',')).join(' '));
      // highlight: the lowered shoulder and the upper chest next to it
      const c=P(mix(J.sLow,J.sHigh,.32)), ang=Math.atan2(J.sHigh.y-J.sLow.y,J.sHigh.x-J.sLow.x);
      this.hl.setAttribute('cx',f3(c[0]));this.hl.setAttribute('cy',f3(c[1]));this.hl.setAttribute('rx',.15);this.hl.setAttribute('ry',.07);
      this.hl.setAttribute('transform','rotate('+f3(-ang/R)+' '+f3(c[0])+' '+f3(c[1])+')');
      this.hl.setAttribute('opacity',(.1+.8*s).toFixed(2));
      [[J.sLow,J.hLow],[J.sHigh,J.hHigh]].forEach(([sh,hand],i)=>{const a=this.arms[i],e=elbowUp(sh,hand);
        seg(a.hu,sh,e);seg(a.u,sh,e);seg(a.hf,e,hand);seg(a.f,e,hand);
        const hp=P(hand);a.p.setAttribute('cx',f3(hp[0]));a.p.setAttribute('cy',f3(hp[1]))});
      const hp=P(J.head);this.head.setAttribute('cx',f3(hp[0]));this.head.setAttribute('cy',f3(hp[1]));
    }
  },
  kompassi:{
    // FRONT view with a slightly raised camera, so the four markers on the floor read as a diamond.
    // Simple 3D: x = sideways, y = up, z = away from the viewer; projection lifts far points a little.
    // Phases: 4 markers x 4 phases for one leg, then the same mirrored for the other leg.
    // Geometry is written for side=-1 (free leg on the viewer's left) and mirrored in x for side=+1.
    name:'Nilkka­kompassi',dose:'5 kierrosta / jalka',custom:true,view:[-.84,-1.86,1.68,2.16],floor:[0,0],shadow:[0,.001],trail:null,work:[],ghost:false,
    phases:Array.from({length:4},()=>[['',.7,0,1],['',.35,1,1],['',.6,1,0],['',.15,0,0]]).flat(),
    legend:LEG('','Tukijalan nilkka tekee työn')+'<span><i class="sw" style="background:var(--prop)"></i>Kosketettavat merkit</span>',
    steps:['Aseta neljä merkkiä ristiin lattialle: eteen, sivulle, taakse ja toiselle sivulle.','Seiso yhdellä jalalla merkkien keskellä.','Kosketa varpailla vuorotellen jokaista merkkiä: 1 eteen, 2 sivulle, 3 taakse ja 4 tukijalan yli toiselle sivulle.','Tukijalka pysyy maassa koko ajan, eikä vapaa jalka lepää välillä lattialla.','Tee 5 kierrosta ja vaihda jalkaa.'],
    cones(side){                                      // marker positions on the floor in touch order 1..4
      // like the photo: 1 in front slightly to the stance side, 3 behind slightly to the free side, so neither hides behind the stance leg
      return [[.1,-.5],[-.52,0],[-.13,.5],[.52,0]].map(([x,z])=>({x:-side*x,y:0,z}));
    },
    pj(p){return v(p.x,p.y+p.z*.4)},                // 3D -> 2D world, far points slightly higher
    pose(){return null},
    init(back,front){
      this.floorE=el('ellipse',{fill:'var(--body)',opacity:.05},back);
      const fp=P(this.pj({x:0,y:0,z:0}));this.floorE.setAttribute('cx',f3(fp[0]));this.floorE.setAttribute('cy',f3(fp[1]));this.floorE.setAttribute('rx',.8);this.floorE.setAttribute('ry',.8*.4);
      this.coneEls=[0,1,2,3].map(()=>({b:el('ellipse',{rx:.085,ry:.028},back),t:el('polygon',{},back),
        n:el('text',{'font-size':.1,'font-weight':800,'text-anchor':'middle','font-family':'var(--text)',fill:'var(--muted)'},back)}));
      this.legs=el('g',{},back);
      const halo=(w,g)=>el('line',{'stroke-linecap':'round','stroke-width':w+.04,stroke:'var(--surface)'},g);
      const line=(w,g,c)=>el('line',{'stroke-linecap':'round','stroke-width':w,stroke:c||'var(--body)'},g);
      const leg=(work)=>{const g=el('g',{},this.legs);return {g,ht:halo(.13,g),hs:halo(.105,g),hf:halo(.075,g),t:line(.13,g),s:line(.105,g,work?'var(--lift)':''),f:line(.075,g,work?'var(--lift)':'')}};
      this.free=leg(false);this.stance=leg(true);
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.08,'stroke-linejoin':'round'},front);
      this.arms=[0,1].map(()=>({hu:halo(.09,front),hf:halo(.078,front),u:line(.09,front),f:line(.078,front)}));
      this.neck=line(.07,front);
      this.head=el('circle',{r:.1,fill:'var(--body)',stroke:'var(--surface)','stroke-width':.022},front);
    },
    update(s,ctx){
      const V=(x,y,z)=>({x,y,z}), A=(a,b)=>V(a.x+b.x,a.y+b.y,a.z+b.z), S=(a,b)=>V(a.x-b.x,a.y-b.y,a.z-b.z), M=(a,k)=>V(a.x*k,a.y*k,a.z*k);
      const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z, len=a=>Math.sqrt(dot(a,a)), N=a=>M(a,1/(len(a)||1));
      const ik3=(root,target,a,b,pole)=>{const d=S(target,root),dist=Math.min(len(d),a+b-1e-4),u=N(d);
        const w=N(S(pole,M(u,dot(pole,u)))),c=Math.max(-1,Math.min(1,(a*a+dist*dist-b*b)/(2*a*dist)));
        return A(root,A(M(u,a*c),M(w,a*Math.sqrt(1-c*c))))};
      const pj=p=>this.pj(p), seg=(e,a,b)=>{const p=P(pj(a)),q=P(pj(b));e.setAttribute('x1',f3(p[0]));e.setAttribute('y1',f3(p[1]));e.setAttribute('x2',f3(q[0]));e.setAttribute('y2',f3(q[1]))};
      const side=ctx.phase<16?-1:1, ci=Math.floor(ctx.phase/4)%4, X=p=>V(-side*p.x,p.y,p.z);
      const C=this.cones(side);
      // markers: the one being touched lights up
      C.forEach((c,i)=>{const o=this.coneEls[i],b=P(pj(c)),on=i===ci&&s>.85;
        const col=on?'var(--lift)':'var(--prop)';o.b.setAttribute('cx',f3(b[0]));o.b.setAttribute('cy',f3(b[1]));o.b.setAttribute('fill',col);
        o.t.setAttribute('points',[[b[0]-.075,b[1]],[b[0]+.075,b[1]],[b[0]+.018,b[1]-.08],[b[0]-.018,b[1]-.08]].map(q=>q.map(f3).join(',')).join(' '));o.t.setAttribute('fill',col);
        o.n.setAttribute('x',f3(b[0]-side*[1,-1,-1,1][i]*.14));o.n.setAttribute('y',f3(b[1]+.01));o.n.textContent=i+1;
        o.n.setAttribute('fill',on?'var(--lift)':'var(--muted)')});
      // body: stance hip drops a little as the free leg reaches
      const hy=lerp(.93,.82,s), hipS=X(V(.04,hy,0)), hipF=X(V(-.14,hy,0)), ankS=V(0,.07,0);
      const kneeS=ik3(ankS,hipS,.45,.45,V(0,0,-1));
      const tgt=A(C[ci],V(0,.08,0)), rest=X(V(-.14,.16,-.06)), arc=Math.sin(Math.PI*s);
      let toe=V(lerp(rest.x,tgt.x,s),lerp(rest.y,tgt.y,s)+.1*arc,lerp(rest.z,tgt.z,s));
      if(ci===3)toe=A(toe,V(0,0,-.2*arc));            // crossing over: pass in front of the stance leg
      if(ci===2)toe=A(toe,X(V(-.1*arc,0,0)));          // going back: pass beside the stance leg
      const hd=N(V(toe.x-hipF.x,0,toe.z-hipF.z)), ankF=A(S(toe,M(hd,.11)),V(0,.07,0));
      const kneeF=ik3(hipF,ankF,.45,.45,N(A(V(0,0,-1),X(V(-.3,0,0)))));
      const L=(o,h,k,a,t)=>{seg(o.ht,h,k);seg(o.t,h,k);seg(o.hs,k,a);seg(o.s,k,a);seg(o.hf,a,t);seg(o.f,a,t)};
      L(this.stance,hipS,kneeS,ankS,V(0,.03,-.13));L(this.free,hipF,kneeF,ankF,toe);
      // free leg drawn behind the stance leg when it is behind it
      if((kneeF.z+ankF.z)/2>.04)this.legs.insertBefore(this.free.g,this.stance.g);else this.legs.appendChild(this.free.g);
      // torso leans a little away from the reaching foot
      const pc=M(A(hipS,hipF),.5), lean=M(V(toe.x-pc.x,0,toe.z-pc.z),-.12*s);
      const shc=A(A(pc,V(0,.55,0)),lean), shL=A(shc,V(-.19,0,0)), shR=A(shc,V(.19,0,0)), hL=A(pc,V(-.15,.04,0)), hR=A(pc,V(.15,.04,0));
      this.torso.setAttribute('points',[hL,hR,shR,shL].map(p=>P(pj(p)).map(f3).join(',')).join(' '));
      [[shL,A(pc,V(-.17,.07,-.02)),-1],[shR,A(pc,V(.17,.07,-.02)),1]].forEach(([sh,hand,k],i)=>{     // hands on hips, elbows out
        const e=ik3(sh,hand,.3,.28,V(k,0,.3)),a=this.arms[i];seg(a.hu,sh,e);seg(a.u,sh,e);seg(a.hf,e,hand);seg(a.f,e,hand)});
      const head=A(A(shc,V(0,.21,0)),M(lean,.4));seg(this.neck,shc,mix3(shc,head));
      function mix3(a,b){return V((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)}
      const hp=P(pj(head));this.head.setAttribute('cx',f3(hp[0]));this.head.setAttribute('cy',f3(hp[1]));
    }
  },
  kuula:{
    // side view, facing +x. Ball of the foot never moves; the heel rotates up around it. Free leg bent behind.
    name:'Nilkkakuula',dose:'10 / jalka × 2 sarjaa',view:[-.66,-2.06,1.34,2.14],floor:[-.6,.62],shadow:[.02,.24],trail:null,work:['shin'],ghost:true,
    phases:[['Ylös',.9,0,1],['Pito',2,1,1],['Alas',1.1,1,0],['',.5,0,0]],
    legend:LEG('','Pohje tekee työn')+LEG('ghost','Yläasento'),
    msg(ctx){return ctx.phase===1?'Pidä 2 s':''},
    steps:['Seiso yhdellä jalalla kahvakuula kädessä. Toinen jalka on koukussa irti maasta.','Nouse päkiälle niin korkealle kuin pystyt.','Pidä yläasennossa 2 sekuntia.','Laske kantapää hallitusti takaisin alas.','Tee 10 toistoa per jalka, 2 sarjaa.'],
    pose(s){
      const ball=v(.08,.025), lift=lerp(0,50,s);
      const heel=add(ball,cw(v(-.19,0),lift)), ankle=add(ball,cw(v(-.14,.08),lift)), toe=v(.16,.025);
      const knee=add(ankle,mul(dirUp(lerp(1,3,s)),.45)), hip=add(knee,mul(dirUp(lerp(-1,1,s)),.45));
      const sh=add(hip,mul(dirUp(4),.55)), head=add(sh,mul(dirUp(6),.2));
      const el=add(sh,mul(dirUp(170),.3)), hand=add(el,mul(dirUp(175),.27));   // arm hangs a touch forward so the bell clears the thigh
      return {ankle,knee,hip,sh,head,el,hand,foot:[heel,ball,toe]};
    },
    init(back,front){
      const g=el('g',{opacity:.45},back);
      this.ft=el('line',{'stroke-linecap':'round','stroke-width':.13,stroke:'var(--body)'},g);
      this.fs=el('line',{'stroke-linecap':'round','stroke-width':.105,stroke:'var(--body)'},g);
      this.ff=el('line',{'stroke-linecap':'round','stroke-width':.075,stroke:'var(--body)'},g);
      this.handleH=el('path',{fill:'none',stroke:'var(--surface)','stroke-width':.07,'stroke-linecap':'round'},front);
      this.handle=el('path',{fill:'none',stroke:'var(--prop)','stroke-width':.03,'stroke-linecap':'round'},front);
      this.bell=el('circle',{r:.09,fill:'var(--prop)',stroke:'var(--surface)','stroke-width':.025},front);
    },
    update(s){
      const J=this.pose(s), seg=(e,a,b)=>{const A=P(a),B=P(b);e.setAttribute('x1',f3(A[0]));e.setAttribute('y1',f3(A[1]));e.setAttribute('x2',f3(B[0]));e.setAttribute('y2',f3(B[1]))};
      const k2=add(J.hip,mul(dirUp(174),.45)), a2=add(k2,mul(dirUp(-98),.43)), t2=add(a2,mul(dirUp(-160),.12));
      seg(this.ft,J.hip,k2);seg(this.fs,k2,a2);seg(this.ff,a2,t2);
      const h=J.hand, l=P(v(h.x-.05,h.y-.07)), r=P(v(h.x+.05,h.y-.07)), top=P(v(h.x,h.y+.03));
      const hd='M'+l.map(f3).join(' ')+' Q'+f3(l[0])+' '+f3(top[1])+' '+f3(top[0])+' '+f3(top[1])+' Q'+f3(r[0])+' '+f3(top[1])+' '+r.map(f3).join(' ');this.handle.setAttribute('d',hd);this.handleH.setAttribute('d',hd);
      const b=P(v(h.x,h.y-.15));this.bell.setAttribute('cx',f3(b[0]));this.bell.setAttribute('cy',f3(b[1]));
    }
  },
  mahalonkka:{
    // Seen from the feet end, camera a little raised, with perspective: the body lies on a mat away from the viewer
    // and gets smaller with distance. Knees never move. Heels sit right on top of the shins, soles to the ceiling.
    name:'Maha-Lonkka',dose:'2 × 15 toistoa',custom:true,view:[-.6,-1.12,1.2,1.2],floor:[0,0],shadow:[0,.001],trail:null,work:[],ghost:false,
    phases:[['',1.2,0,1],['',2,1,1],['',1.2,1,0],['',.5,0,0]],
    msg(ctx){return ctx.phase===1?'Pidä 2 s':''},
    legend:LEG('','Lonkat tekevät työn')+'<span><i class="sw" style="background:var(--breath)"></i>Kuminauha nilkoissa</span>',
    steps:['Makaa mahallasi kyynärvarret pään alla.','Koukista polvet niin, että sääret osoittavat kattoon. Polvet ovat yhdessä maassa.','Ukkovarpaat yhdessä ja kantapäät niin kauas toisistaan kuin saat. Pieni kuminauha on nilkkojen ympärillä.','Vie nilkat ulospäin toisistaan kuminauhaa vastaan. Polvet pysyvät yhdessä, ja työ tehdään lonkista.','Pidä ulkoasennossa 2 sekuntia ja palauta nilkat hallitusti yhteen.','Tee 2 sarjaa, 15 toistoa.'],
    pj:persp(.55,1.15),
    pose(){return null},
    init(back,front){
      const pj=this.pj;
      this.mat=el('polygon',{fill:'var(--track)'},back);
      polyW(this.mat,[V3(-.42,0,-.03),V3(.42,0,-.03),V3(.42,0,1.5),V3(-.42,0,1.5)].map(pj));
      const far=el('g',{opacity:.4},back), mid=el('g',{opacity:.65},back);
      this.arms=[0,1].map(()=>({u:plain(far,.09),f:plain(far,.078)}));
      this.head=el('circle',{fill:'var(--body)'},far);
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.07,'stroke-linejoin':'round'},far);
      this.thighs=[plain(mid,.13),plain(mid,.13)];
      this.glutes=[0,1].map(()=>el('ellipse',{fill:'var(--lift)',rx:.085,ry:.05},back));
      this.shins=[0,1].map(()=>limb(front,.105));
      this.band=el('path',{fill:'none',stroke:'var(--breath)','stroke-width':.024,'stroke-linecap':'round'},front);
      this.feet=[0,1].map(()=>limb(front,.072));
      this.heels=[0,1].map(()=>el('circle',{r:.05,fill:'var(--body)',stroke:'var(--surface)','stroke-width':.02},front));
    },
    update(s){
      const pj=this.pj;
      const sh=k=>V3(k*.21,.12,1.0), hip=k=>V3(k*.1,.08,.45);
      polyW(this.torso,[V3(-.16,.13,.42),V3(.16,.13,.42),sh(1),sh(-1)].map(pj));
      [-1,1].forEach((k,i)=>{const e=V3(k*.34,.05,1.1),h=V3(k*.06,.07,1.25);segW(this.arms[i].u,pj(sh(k)),pj(e));segW(this.arms[i].f,pj(e),pj(h))});
      const hz=1.22;dotW(this.head,pj(V3(0,.16,hz)),.1/(1+hz*.55));
      const knee=k=>V3(k*.06,.06,0), tilt=lerp(4,36,s)*R;
      const ank=k=>V3(k*(.06+.45*Math.sin(tilt)),.06+.45*Math.cos(tilt),0);
      [-1,1].forEach((k,i)=>{
        segW(this.thighs[i],pj(hip(k)),pj(knee(k)));
        const g=P(pj(V3(k*.08,.16,.42)));this.glutes[i].setAttribute('cx',f3(g[0]));this.glutes[i].setAttribute('cy',f3(g[1]));this.glutes[i].setAttribute('opacity',(.12+.8*s).toFixed(2));
        const a=ank(k);limbW(this.shins[i],pj(knee(k)),pj(a));
        // foot: heel straight on top of the shin, toes pointing away and in (big toes meet at the start)
        const heel=V3(a.x,a.y+.02,a.z-.02), toe=V3(a.x-k*lerp(.075,.03,s),a.y+.03,a.z+.2);
        limbW(this.feet[i],pj(heel),pj(toe));dotW(this.heels[i],pj(heel));
      });
      // mini band just below the ankles: slack when close, straight when stretched
      const L=P(pj(V3(ank(-1).x,ank(-1).y-.035,0))), Rt=P(pj(V3(ank(1).x,ank(1).y-.035,0))), sag=(1-s)*.03, m=[(L[0]+Rt[0])/2,(L[1]+Rt[1])/2];
      this.band.setAttribute('d',[-.016,.016].map(o=>'M'+f3(L[0])+' '+f3(L[1]+o)+' Q'+f3(m[0])+' '+f3(m[1]+o+sag)+' '+f3(Rt[0])+' '+f3(Rt[1]+o)).join(' '));
    }
  },
  kuulakierros:{
    // Front view, raised camera. Heels ~15 cm apart, toes out, knees wide. Forearms rest on the inner thighs and the bell
    // hangs between the legs, so the whole package moves together. The pelvis draws a small circle, twice the same way per loop.
    name:'Kyykky­Nilkka-Kuula­Kierros',dose:'5 / suunta × 3',custom:true,view:[-.56,-1.12,1.12,1.22],floor:[0,0],shadow:[0,.001],trail:null,work:[],ghost:false,
    phases:[['',2.6,0,1],['',2.6,0,1]],
    legend:LEG('','Nilkat tekevät työn')+LEG('dot','Lantion kiertorata'),
    steps:['Mene syvään kyykkyyn kantapäät noin 15 cm päässä toisistaan ja varpaat hieman ulospäin.','Pidä kahvakuulaa sarvista jalkojen välissä. Käsivarret nojaavat reisien sisäsyrjiin.','Jalkaterät pysyvät paikallaan. Kierrä polvia ja lantiota ympyrää niin laajasti kuin pystyt, ja pidä koko paketti kasassa.','Tee 5 kierrosta yhteen suuntaan ja 5 toiseen. Se on yksi toisto.','Tee 3 toistoa.'],
    pj:persp(.25,.38),
    pose(){return null},
    BASE:V3(0,.3,.2),
    pelvis(th){return a3(this.BASE,V3(.075*Math.cos(th),.015*Math.sin(2*th),.06*Math.sin(th)))},
    init(back,front){
      const pj=this.pj;
      this.floorE=el('ellipse',{fill:'var(--body)',opacity:.05},back);
      const c=P(pj(V3(0,0,.0)));this.floorE.setAttribute('cx',f3(c[0]));this.floorE.setAttribute('cy',f3(c[1]));this.floorE.setAttribute('rx',.42);this.floorE.setAttribute('ry',.1);
      const tr=el('path',{fill:'none',stroke:'var(--lift)','stroke-width':.014,'stroke-dasharray':'.001 .03','stroke-linecap':'round',opacity:.8},back);
      let d='';for(let i=0;i<=40;i++){const p=P(pj(this.pelvis(i/40*2*Math.PI)));d+=(i?'L':'M')+f3(p[0])+' '+f3(p[1])}tr.setAttribute('d',d);
      this.trail=tr;
      const mid=el('g',{opacity:.62},back);
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.08,'stroke-linejoin':'round'},mid);
      this.head=el('circle',{fill:'var(--body)',stroke:'var(--surface)','stroke-width':.022},back);
      this.legs=[0,1].map(()=>({t:limb(back,.13),s:limb(back,.105,'var(--lift)'),f:limb(back,.075,'var(--lift)')}));
      this.handle=el('path',{fill:'none',stroke:'var(--prop)','stroke-width':.03,'stroke-linecap':'round'},front);
      this.bell=el('circle',{fill:'var(--prop)',stroke:'var(--surface)','stroke-width':.025},front);
      this.arms=[0,1].map(()=>({u:limb(front,.09),f:limb(front,.078)}));
      front.insertBefore(this.trail.cloneNode(),front.firstChild);this.trail.remove();   // keep the trail visible over the torso
    },
    update(s,ctx){
      const pj=this.pj, th=Math.PI/2+2*Math.PI*ctx.k;  // two circles the same way per loop; start with the pelvis at the back
      const pc=this.pelvis(th), off=s3(pc,this.BASE);
      const knees=[];
      [-1,1].forEach((k,i)=>{
        const hip=a3(pc,V3(k*.12,0,0)), ank=V3(k*.075,.08,0), toe=V3(k*.15,.03,-.14);
        const knee=ik3(ank,hip,.45,.45,V3(k*.4,.8,-1));knees.push([hip,knee]);
        const o=this.legs[i];limbW(o.t,pj(hip),pj(knee));limbW(o.s,pj(knee),pj(ank));limbW(o.f,pj(ank),pj(toe));
      });
      // the torso rides on the pelvis (package stays together), leaning forward a little
      const shc=a3(a3(this.BASE,V3(0,.45,-.2)),m3(off,.85)), shL=a3(shc,V3(-.19,0,0)), shR=a3(shc,V3(.19,0,0));
      polyW(this.torso,[a3(pc,V3(-.14,.04,0)),a3(pc,V3(.14,.04,0)),shR,shL].map(pj));
      const hd=a3(shc,V3(0,.2,-.07));dotW(this.head,pj(hd),.1/(1+hd.z*.25));
      // elbows rest on the inner thighs near the knees; hands hold the horns between the legs
      const grip=a3(m3(a3(knees[0][1],knees[1][1]),.5),V3(0,-.06,-.1));
      [[shL,-1],[shR,1]].forEach(([sh,k],i)=>{const [hip,knee]=knees[i];
        const elb=a3(mix3(hip,knee,.8),V3(-k*.05,.05,-.02)), hand=a3(grip,V3(k*.05,0,0));
        limbW(this.arms[i].u,pj(sh),pj(elb));limbW(this.arms[i].f,pj(elb),pj(hand))});
      const f=1/(1+grip.z*.25), hp=P(pj(a3(grip,V3(0,.03,0)))), l=P(pj(a3(grip,V3(-.06,-.05,0)))), r=P(pj(a3(grip,V3(.06,-.05,0))));
      this.handle.setAttribute('d','M'+l.map(f3).join(' ')+' Q'+f3(l[0])+' '+f3(hp[1])+' '+f3(hp[0])+' '+f3(hp[1])+' Q'+f3(r[0])+' '+f3(hp[1])+' '+r.map(f3).join(' '));
      dotW(this.bell,pj(a3(grip,V3(0,-.13,0))),.1*f);
    }
  },
  ojennus:{
    // Side view, drawn facing +x and mirrored to face left like the photo. Tabletop: hand under shoulder, knee under hip.
    // Phases 0-3 lift the near leg, 4-7 the far one (dimmer, behind the body). The knee stays at 90°.
    name:'Lonkka­Nilkka-Ojennus',dose:'15 / puoli × 2',custom:true,mirror:true,view:[-.7,-1.08,1.56,1.12],floor:[-.68,.84],shadow:[.08,.62],trail:null,work:[],ghost:false,
    phases:[['',1.1,0,1],['',.6,1,1],['',1.0,1,0],['',.35,0,0],['',1.1,0,1],['',.6,1,1],['',1.0,1,0],['',.35,0,0]],
    legend:LEG('','Lonkka ja pakara tekevät työn'),
    steps:['Asetu nelinkontin: kämmenet olkapäiden alla ja polvet lantion alla, niin että kämmen, olkapää, lantio ja polvi muodostavat suorakulmion.','Nosta toinen polvi ylös sivulle ja taakse ja käännä lantiota auki.','Polvi pysyy 90° kulmassa, ja kaikki muu pysyy paikallaan.','Laske polvi takaisin ja vaihda puolta.','Tee 15 toistoa per puoli, 2 kierrosta.'],
    pose(){return null},
    leg(s){                                            // returns knee/ankle/toe for a lift amount s (0 = on the floor)
      const a=Math.sin(Math.PI*s)*.06;
      return {knee:v(lerp(0,-.36,s)-a,lerp(.06,.68,s)),ankle:v(lerp(-.42,-.1,s)-a*.5,lerp(.06,.8,s)+a),toe:v(lerp(-.56,-.05,s),lerp(.035,.93,s)+a)};
    },
    init(back,front){
      const farG=el('g',{opacity:.42},back);
      this.far={arm:plain(farG,.085),t:plain(farG,.13),s:plain(farG,.105),f:plain(farG,.075),hl:el('ellipse',{fill:'var(--lift)',rx:.12,ry:.07},farG)};
      this.torso=plain(back,.17);
      this.neck=plain(back,.07);this.head=el('circle',{r:.1,fill:'var(--body)'},back);
      this.hl=el('ellipse',{fill:'var(--lift)',rx:.12,ry:.07},back);
      this.near={arm:limb(front,.09),t:limb(front,.13),s:limb(front,.105),f:limb(front,.075)};
    },
    update(s,ctx){
      const near=ctx.phase<4, hip=v(0,.51), sh=v(.56,.52), hand=v(.56,.03), head=v(.73,.53);
      segW(this.torso,hip,sh);segW(this.neck,sh,mix(sh,head,.5));dotW(this.head,head);
      const up=this.leg(s), down=this.leg(0), F=near?down:up, N=near?up:down, o=v(.035,.015); // far side drawn slightly offset
      const ad=p=>add(p,o);
      segW(this.far.arm,ad(sh),ad(hand));segW(this.far.t,ad(hip),ad(F.knee));segW(this.far.s,ad(F.knee),ad(F.ankle));segW(this.far.f,ad(F.ankle),ad(F.toe));
      this.far.t.setAttribute('stroke',near?'var(--body)':'var(--lift)');
      limbW(this.near.arm,sh,hand);limbW(this.near.t,hip,N.knee);limbW(this.near.s,N.knee,N.ankle);limbW(this.near.f,N.ankle,N.toe);
      this.near.t.l.setAttribute('stroke',near?'var(--lift)':'var(--body)');
      const g=P(v(-.02,.56));[this.hl,this.far.hl].forEach((e,i)=>{e.setAttribute('cx',f3(g[0]+(i?o.x:0)));e.setAttribute('cy',f3(g[1]-(i?o.y:0)));e.setAttribute('opacity',((i?!near:near)?.1+.8*s:0).toFixed(2))});
    }
  },
  rullutin:{
    // Side view, drawn facing +x and mirrored to face left. Knees hover; the roller lies between the thighs (its length
    // runs front to back, so it peeks out on both sides of the near thigh). Knees rise and drop in turn; the roller follows.
    name:'Rullutin reisien välissä',dose:'15 / puoli',custom:true,mirror:true,view:[-.6,-1.06,1.46,1.1],floor:[-.56,.8],shadow:[.1,.6],trail:null,work:[],ghost:false,
    phases:[['',1.1,0,1],['',.25,1,1],['',1.1,1,0],['',.25,0,0]],
    legend:LEG('','Reisien sisäosat puristavat')+'<span><i class="sw" style="background:var(--prop)"></i>Foam roller</span>',
    steps:['Asetu nelinkontin: kämmenet olkapäiden alla ja polvet lantion alla.','Nosta polvet irti maasta ja purista foam roller reisien väliin.','Kallista lantiota vuorotellen puolelta toiselle: toinen polvi nousee ja toinen laskee, ja roller rullaa reisien välissä ylös ja alas.','Selkä ja lantio pysyvät paikallaan.','Tee 15 toistoa per puoli.'],
    pose(){return null},
    init(back,front){
      const farG=el('g',{opacity:.42},back);
      this.far={arm:plain(farG,.085),t:plain(farG,.13,'var(--lift)'),s:plain(farG,.105),f:plain(farG,.075)};
      this.roller=el('rect',{width:.36,height:.15,rx:.075,fill:'var(--prop)',stroke:'var(--surface)','stroke-width':.02},back);
      this.torso=plain(back,.17);this.neck=plain(back,.07);this.head=el('circle',{r:.1,fill:'var(--body)'},back);
      this.near={arm:limb(front,.09),t:limb(front,.13,'var(--lift)'),s:limb(front,.105),f:limb(front,.075)};
      const ac={fill:'none',stroke:'var(--breath)','stroke-width':.022,'stroke-linecap':'round','stroke-linejoin':'round'};
      this.arUp=el('path',ac,front);this.arDn=el('path',ac,front);this.prev=0;this.dir=1;
    },
    update(s){
      if(Math.abs(s-this.prev)>1e-4)this.dir=s>this.prev?1:-1;this.prev=s;
      const u=2*s-1, hip=v(0,.58), sh=v(.56,.55), hand=v(.56,.03), head=v(.73,.56), o=v(.035,.015);
      segW(this.torso,hip,sh);segW(this.neck,sh,mix(sh,head,.5));dotW(this.head,head);
      // the pelvis rolls side to side: one hip (and its knee) rises while the other drops; thighs keep their angle
      const d=.075*u, leg=dy=>{const h=add(hip,v(0,dy)), knee=add(h,mul(v(Math.sin(10*R),-Math.cos(10*R)),.45)), ball=v(-.36,.025);
        return {h,knee,ankle:ik(knee,ball,.45,.14),ball}};
      const N=leg(d), F=leg(-d), ad=p=>add(p,o);
      segW(this.far.arm,ad(sh),ad(hand));segW(this.far.t,ad(F.h),ad(F.knee));segW(this.far.s,ad(F.knee),ad(F.ankle));segW(this.far.f,ad(F.ankle),ad(F.ball));
      // roller centre: halfway between the two thighs, a bit above the knees
      const c=mix(mix(hip,N.knee,.62),mix(hip,F.knee,.62),.5), p=P(c);
      this.roller.setAttribute('x',f3(p[0]-.18));this.roller.setAttribute('y',f3(p[1]-.075));
      // up/down arrows beside the near knee, the active one bright
      const kx=N.knee.x+.13, ky=N.knee.y;this.arUp.setAttribute('d',arrow(kx,ky+.02,kx,ky+.14));this.arDn.setAttribute('d',arrow(kx,ky-.02,kx,ky-.14));
      this.arUp.setAttribute('opacity',u<1&&this.dir>0?1:.25);this.arDn.setAttribute('opacity',this.dir<0?1:.25);
      limbW(this.near.arm,sh,hand);limbW(this.near.t,N.h,N.knee);limbW(this.near.s,N.knee,N.ankle);limbW(this.near.f,N.ankle,N.ball);
    }
  },
  splitkyykky:{
    // 3/4 view, mostly from the front: the person faces +x (towards the viewer), front leg is the right leg (z>0).
    // Part 1: side to the wall on the front-leg side; a roller between the outside of the front knee and the wall.
    // Part 2: bell at the chest; going down the pelvis and chest turn towards the front-leg side.
    // In both the pelvis drops straight down; the feet never move.
    name:'Yhden jalan kyykyt',dose:'10 / vaihe / jalka',custom:true,view:[-.66,-1.6,1.32,1.7],floor:[0,0],shadow:[0,.001],trail:null,work:[],ghost:false,
    parts:[{name:'Vaihe 1: seinä ja rulla',phases:[['',1.4,0,1],['',.3,1,1],['',1.2,1,0],['',.5,0,0]]},
           {name:'Vaihe 2: kuula ja kierto',phases:[['',1.4,0,1],['',.3,1,1],['',1.2,1,0],['',.5,0,0]]}],
    phases:null,
    legend:LEG('','Etureisi ja pakara tekevät työn'),
    steps:['<b>Asento:</b> toinen jalka edessä, toinen takana kantapää ilmassa (split squat). Lantio laskeutuu suoraan alas.','<b>Vaihe 1:</b> seiso kylki seinää kohti niin, että etujalka on seinän puolella. Foam roller on etujalan polven ulkosivun ja seinän välissä, ja olkapää on lähes kiinni seinässä.','Paina etujalan polvea sivulle rulla vasten ja kyykkää. Polvi pysyy rullaa vasten koko ajan.','<b>Vaihe 2:</b> sama asento, kahvakuula sylissä. Alas mennessä käännä lantio ja rintamasuunta etujalan puolelle, ylös tullessa takaisin eteen.','Tee 10 toistoa per vaihe per jalka. Valitse vaihe animaation yläpuolelta.'],
    pj:camYaw(58,.25,.22),
    pose(){return null},
    WALL:.32,
    init(back,front){
      const pj=this.pj, W=this.WALL;
      this.floorE=el('polygon',{fill:'var(--track)'},back);
      polyW(this.floorE,[V3(-.7,0,-.4),V3(.65,0,-.4),V3(.65,0,W),V3(-.7,0,W)].map(pj));
      this.wall=el('polygon',{fill:'var(--line)',opacity:.55},back);
      polyW(this.wall,[V3(-.7,0,W),V3(.65,0,W),V3(.65,1.45,W),V3(-.7,1.45,W)].map(pj));
      const farG=el('g',{opacity:.45},back);
      this.far={t:plain(farG,.13),s:plain(farG,.105),f:plain(farG,.075)};
      // the wall-side (front-leg) arm is the far one: behind the torso when hanging, in front when holding the bell
      this.armFg=el('g',{},back);this.armF={u:limb(this.armFg,.09),f:limb(this.armFg,.078)};this.backSlot=back;
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.08,'stroke-linejoin':'round'},back);
      this.cue=el('g',{},back);
      this.dropArrow=el('path',{fill:'none',stroke:'var(--breath)','stroke-width':.022,'stroke-linecap':'round','stroke-linejoin':'round'},this.cue);
      this.roller=el('circle',{fill:'var(--prop)',stroke:'var(--surface)','stroke-width':.02},back);
      this.near={t:limb(front,.13,'var(--lift)'),s:limb(front,.105),f:limb(front,.075)};
      this.frontSlot=el('g',{},front);
      this.armN={u:limb(front,.09),f:limb(front,.078)};
      this.handle=el('path',{fill:'none',stroke:'var(--prop)','stroke-width':.03,'stroke-linecap':'round'},front);
      this.bell=el('circle',{fill:'var(--prop)',stroke:'var(--surface)','stroke-width':.025},front);
      this.head=el('circle',{fill:'var(--body)',stroke:'var(--surface)','stroke-width':.022},front);
      this.press=el('path',{fill:'none',stroke:'var(--breath)','stroke-width':.024,'stroke-linecap':'round','stroke-linejoin':'round'},front);
      this.pressT=el('text',{'font-size':.072,'font-weight':800,'text-anchor':'middle','font-family':'var(--text)',fill:'var(--breath)'},front);
      ['Paina polvea','seinää kohti'].forEach((t,i)=>{const sp=el('tspan',{x:0,dy:i?'1.15em':0},this.pressT);sp.textContent=t});
      // straight-down cue next to the pelvis, from the top height to the bottom height
      const a=P(pj(V3(0,.9,-.42))), b=P(pj(V3(0,.5,-.42)));
      this.dropArrow.setAttribute('d',arrow(a[0],-a[1],b[0],-b[1]));
    },
    update(s,ctx){
      const pj=this.pj, part2=ctx.part===1;
      const pc=V3(0,lerp(.88,.5,s),0), turn=part2?lerp(0,-40,s):0;   // negative turns the chest towards +z (front leg)
      const fwd=rotY(V3(1,0,0),turn), side=rotY(V3(0,0,1),turn);
      const hipF=a3(pc,m3(side,.1)), hipB=a3(pc,m3(side,-.1));
      const fAnk=V3(.32,.08,.1), fToe=V3(.47,.03,.1), fKnee=ik3(fAnk,hipF,.45,.45,V3(1,0,0));
      const bAnk=V3(-.42,.13,-.1), bBall=V3(-.52,.02,-.1), bKnee=ik3(hipB,bAnk,.45,.45,V3(1,-.5,0));
      segW(this.far.t,pj(hipB),pj(bKnee));segW(this.far.s,pj(bKnee),pj(bAnk));segW(this.far.f,pj(bAnk),pj(bBall));
      const shc=a3(pc,a3(V3(0,.52,0),m3(fwd,.03))), shF=a3(shc,m3(side,.19)), shB=a3(shc,m3(side,-.19));
      polyW(this.torso,[hipB,hipF,shF,shB].map(pj));
      // roller between the outside of the front knee and the wall (part 1 only)
      this.wall.style.display=this.roller.style.display=part2?'none':'';
      dotW(this.roller,pj(a3(fKnee,V3(0,0,.135))),.07);
      limbW(this.near.t,pj(hipF),pj(fKnee));limbW(this.near.s,pj(fKnee),pj(fAnk));limbW(this.near.f,pj(fAnk),pj(fToe));
      // hands: part 1 arms hang at the sides, part 2 hold the bell at the chest
      const kb=a3(shc,a3(m3(fwd,.24),V3(0,-.16,0)));
      let hF,hB,eF,eB;
      if(part2){hF=a3(kb,a3(m3(side,.05),V3(0,.09,0)));hB=a3(kb,a3(m3(side,-.05),V3(0,.09,0)));
        eF=ik3(shF,hF,.3,.28,a3(V3(0,-1,0),m3(side,.6)));eB=ik3(shB,hB,.3,.28,a3(V3(0,-1,0),m3(side,-.6)))}
      else{hF=a3(shF,a3(V3(0,-.56,0),m3(side,.03)));hB=a3(shB,a3(V3(0,-.56,0),m3(side,-.05)));eF=mix3(shF,hF,.52);eB=mix3(shB,hB,.52)}
      const slot=part2?this.frontSlot:this.backSlot;if(this.armFg.parentNode!==slot)slot.appendChild(this.armFg);
      if(!part2)this.backSlot.insertBefore(this.armFg,this.torso);
      limbW(this.armF.u,pj(shF),pj(eF));limbW(this.armF.f,pj(eF),pj(hF));
      limbW(this.armN.u,pj(shB),pj(eB));limbW(this.armN.f,pj(eB),pj(hB));
      // part 1 cue: press the knee out towards the wall
      this.press.style.display=this.pressT.style.display=part2?'none':'';
      const p1=P(pj(a3(fKnee,V3(0,.15,.0)))), p2=P(pj(a3(fKnee,V3(0,.15,.24))));
      this.press.setAttribute('d',arrow(p1[0],-p1[1],p2[0],-p2[1]));
      const tp=P(pj(a3(fKnee,V3(0,.4,.16))));this.pressT.setAttribute('transform','translate('+f3(tp[0])+' '+f3(tp[1])+')');
      this.handle.style.display=this.bell.style.display=part2?'':'none';
      const l=P(pj(a3(kb,a3(m3(side,-.06),V3(0,.04,0))))),r=P(pj(a3(kb,a3(m3(side,.06),V3(0,.04,0))))),t=P(pj(a3(kb,V3(0,.12,0))));
      this.handle.setAttribute('d','M'+l.map(f3).join(' ')+' Q'+f3(l[0])+' '+f3(t[1])+' '+f3(t[0])+' '+f3(t[1])+' Q'+f3(r[0])+' '+f3(t[1])+' '+r.map(f3).join(' '));
      dotW(this.bell,pj(a3(kb,V3(0,-.04,0))),.095);
      const hd=a3(shc,a3(V3(0,.21,0),m3(fwd,.03)));dotW(this.head,pj(hd),.1);
    }
  },
  takareisi2:{
    // Mostly front view (camera turned 72°): the person faces +x towards the viewer; front leg on the z<0 side, bell in the other hand.
    // Both feet stay put. Hinge forward and rotate: the bell travels from beside the hip to the outside of the front foot.
    name:'KuulaTakareisi Venyy ja vahvistuu',dose:'8 / puoli × 3',custom:true,view:[-.62,-1.72,1.34,1.84],floor:[0,0],shadow:[0,.001],trail:null,work:[],ghost:false,
    phases:[['',1.6,0,1],['',.4,1,1],['',1.3,1,0],['',.5,0,0]],
    legend:LEG('','Etujalan takareisi venyy ja tekee työn')+LEG('dot','Kahvakuulan rata'),
    steps:['Toinen jalka edessä polvi hieman koukussa, toinen takana kantapää ilmassa. Ryhdikäs asento.','Pidä kahvakuulaa etujalan vastakkaisessa kädessä.','Jalat pysyvät paikallaan. Kumarru eteen lantiosta ja vie kuula kiertäen kohti etujalkaa.','Yläasennossa kuula on lantion vieressä, ala-asennossa etujalan toisella puolella.','Nouse takaisin ryhdikkääseen asentoon.','Tee 8 toistoa per puoli, 3 sarjaa.'],
    pj:camYaw(72,.25,.2),
    pose(){return null},
    joints(s){
      const pc=V3(lerp(0,-.17,s),lerp(.92,.78,s),0);
      const hinge=lerp(6,74,s), twist=lerp(0,42,s);
      // spine tilts forward (towards +x); the chest also turns so the bell-side shoulder drops towards the front foot
      const up=V3(Math.sin(hinge*R),Math.cos(hinge*R),0), shc=a3(pc,m3(up,.52));
      const side0=V3(0,0,1), k=up, c=Math.cos(twist*R), sn=Math.sin(twist*R);
      const cr=V3(k.y*side0.z-k.z*side0.y,k.z*side0.x-k.x*side0.z,k.x*side0.y-k.y*side0.x);
      const side=a3(a3(m3(side0,c),m3(cr,sn)),m3(k,dot3(k,side0)*(1-c)));
      const shB=a3(shc,m3(side,.19)), shN=a3(shc,m3(side,-.19));
      // bell hand: straight arm reaching from the hip to past the outside of the front foot
      const target=V3(lerp(.02,.34,s),lerp(.4,.12,s),lerp(.26,-.3,s)), dir=n3(s3(target,shB)), hand=a3(shB,m3(dir,.58));
      return {pc,shc,shB,shN,up,side,hand};
    },
    init(back,front){
      const pj=this.pj;
      this.floorE=el('polygon',{fill:'var(--track)'},back);
      polyW(this.floorE,[V3(-.55,0,-.45),V3(.6,0,-.45),V3(.6,0,.45),V3(-.55,0,.45)].map(pj));
      const tr=el('path',{fill:'none',stroke:'var(--lift)','stroke-width':.014,'stroke-dasharray':'.001 .035','stroke-linecap':'round',opacity:.75},back);
      let d='';for(let i=0;i<=24;i++){const J=this.joints(i/24),p=P(pj(a3(J.hand,V3(0,-.11,0))));d+=(i?'L':'M')+f3(p[0])+' '+f3(p[1])}tr.setAttribute('d',d);
      const farG=el('g',{opacity:.45},back);
      this.far={t:plain(farG,.13),s:plain(farG,.105),f:plain(farG,.075)};
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.08,'stroke-linejoin':'round',opacity:.7},back);
      this.near={t:limb(front,.13,'var(--lift)'),s:limb(front,.105,'var(--lift)'),f:limb(front,.075)};
      this.armN={u:limb(front,.09),f:limb(front,.078)};
      this.head=el('circle',{fill:'var(--body)',stroke:'var(--surface)','stroke-width':.022},front);
      this.armB={u:limb(front,.09),f:limb(front,.078)};
      this.handle=el('path',{fill:'none',stroke:'var(--prop)','stroke-width':.03,'stroke-linecap':'round'},front);
      this.bell=el('circle',{fill:'var(--prop)',stroke:'var(--surface)','stroke-width':.025},front);
    },
    update(s){
      const pj=this.pj, J=this.joints(s), sideH=V3(0,0,.1);
      const hipN=s3(J.pc,sideH), hipB=a3(J.pc,sideH);
      const fAnk=V3(.24,.08,-.1), fToe=V3(.39,.03,-.1), fKnee=ik3(fAnk,hipN,.45,.45,V3(1,0,0));
      const bAnk=V3(-.32,.13,.11), bBall=V3(-.42,.02,.11), bKnee=ik3(hipB,bAnk,.45,.45,V3(1,-.3,0));
      segW(this.far.t,pj(hipB),pj(bKnee));segW(this.far.s,pj(bKnee),pj(bAnk));segW(this.far.f,pj(bAnk),pj(bBall));
      polyW(this.torso,[hipN,hipB,J.shB,J.shN].map(pj));
      limbW(this.near.t,pj(hipN),pj(fKnee));limbW(this.near.s,pj(fKnee),pj(fAnk));limbW(this.near.f,pj(fAnk),pj(fToe));
      const hN=a3(hipN,V3(.02,.06,-.05)), eN=ik3(J.shN,hN,.3,.28,V3(-.2,0,-1));limbW(this.armN.u,pj(J.shN),pj(eN));limbW(this.armN.f,pj(eN),pj(hN));
      const hd=a3(J.shc,a3(m3(J.up,.2),V3(.04,0,0)));dotW(this.head,pj(hd),.1);
      const eB=mix3(J.shB,J.hand,.52);limbW(this.armB.u,pj(J.shB),pj(eB));limbW(this.armB.f,pj(eB),pj(J.hand));
      const kb=J.hand, l=P(pj(a3(kb,V3(0,-.05,-.055)))), r=P(pj(a3(kb,V3(0,-.05,.055)))), t=P(pj(a3(kb,V3(0,.02,0))));
      this.handle.setAttribute('d','M'+l.map(f3).join(' ')+' Q'+f3(l[0])+' '+f3(t[1])+' '+f3(t[0])+' '+f3(t[1])+' Q'+f3(r[0])+' '+f3(t[1])+' '+r.map(f3).join(' '));
      dotW(this.bell,pj(a3(kb,V3(0,-.13,0))),.09);
    }
  },
  joogablokki:{
    // Lying on the back, seen from the side and a little above (far side = higher and dimmer). Head on the left.
    // Far leg holds the block straight up and never moves. Near leg and the far (block side) arm lower to the floor
    // together: the leg towards the feet, the arm over the head. The near arm rests on the floor.
    name:'JoogaBlokki - tasapaino',dose:'10 / puoli × 3',custom:true,view:[-1.04,-1.4,2.12,1.5],floor:[0,0],shadow:[0,.001],trail:null,work:[],ghost:false,
    phases:[['',1.6,0,1],['',.4,1,1],['',1.4,1,0],['',.6,0,0]],
    legend:LEG('','Keskivartalo pitää tasapainon')+'<span><i class="sw" style="background:var(--breath)"></i>Joogablokki</span>',
    steps:['Makaa selällään. Nosta molemmat jalat suoriksi kohti kattoa.','Aseta joogablokki toisen jalkapohjan päälle.','Blokin puoleinen käsi osoittaa kattoon, toinen käsi lepää lattialla vartalon vieressä.','Laske ylhäällä oleva käsi pään yli ja vapaa jalka yhtä aikaa kohti lattiaa, ja nosta ne takaisin ylös.','Blokin jalka pysyy koko ajan paikallaan, eikä alaselkä irtoa lattiasta.','Tee 10 toistoa per puoli, 3 kierrosta.'],
    pj:persp(.25,.4,.6),
    pose(){return null},
    init(back,front){
      const pj=this.pj;
      this.mat=el('polygon',{fill:'var(--track)'},back);
      polyW(this.mat,[V3(-1.0,0,-.3),V3(1.0,0,-.3),V3(1.0,0,.32),V3(-1.0,0,.32)].map(pj));
      // motion paths: arm arc over the head, leg arc towards the feet
      this.paths=el('path',{fill:'none',stroke:'var(--breath)','stroke-width':.014,'stroke-dasharray':'.03 .03',opacity:.55},back);
      const farG=el('g',{opacity:.5},back);
      this.armF={u:plain(farG,.09),f:plain(farG,.078)};
      this.legB={t:plain(farG,.13),s:plain(farG,.105),f:plain(farG,.075)};
      this.block=[0,1].map(()=>el('polygon',{fill:'var(--breath)',stroke:'var(--surface)','stroke-width':.014,'stroke-linejoin':'round'},back));
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.1,'stroke-linejoin':'round'},back);
      this.core=el('ellipse',{fill:'var(--lift)',rx:.15,ry:.045},back);
      this.neck=plain(back,.08);this.head=el('circle',{r:.1,fill:'var(--body)'},back);
      this.armN={u:limb(front,.09),f:limb(front,.078)};
      this.legN={t:limb(front,.13),s:limb(front,.105),f:limb(front,.075)};
    },
    update(s){
      const pj=this.pj, W=p=>pj(p);
      const zN=-.11,zF=.11, Y=.1;
      const shN=V3(-.55,Y,zN-.06), shF=V3(-.55,Y,zF+.06), hipN=V3(0,Y,zN), hipF=V3(0,Y,zF);
      // arcs of the moving parts (drawn once per frame, cheap)
      const arc=(c,r,a0,a1,z)=>{let d='';for(let i=0;i<=16;i++){const a=lerp(a0,a1,i/16)*R,p=P(W(V3(c.x+Math.sin(a)*r,c.y+Math.cos(a)*r,z)));d+=(i?' L':'M')+f3(p[0])+' '+f3(p[1])}return d};
      this.paths.setAttribute('d',arc(shF,.58,0,-80,shF.z)+' '+arc(hipN,.95,0,78,zN));
      // far arm (block side): straight up -> over the head, hovering above the floor
      const aa=lerp(0,-80,s)*R, ad=V3(Math.sin(aa),Math.cos(aa),0), eF=a3(shF,m3(ad,.3)), hF=a3(shF,m3(ad,.58));
      segW(this.armF.u,W(shF),W(eF));segW(this.armF.f,W(eF),W(hF));
      // block leg: straight up, sole to the ceiling, block resting on the sole
      const kB=a3(hipF,V3(0,.45,0)), aB=a3(hipF,V3(0,.88,0));
      segW(this.legB.t,W(hipF),W(kB));segW(this.legB.s,W(kB),W(aB));segW(this.legB.f,W(V3(.04,.92,zF)),W(V3(-.1,.92,zF)));
      const bx0=-.07,bx1=.13,by0=.955,by1=1.06,bz0=zF-.07,bz1=zF+.07, q=(x,y,z)=>W(V3(x,y,z));
      polyW(this.block[0],[q(bx0,by0,bz0),q(bx1,by0,bz0),q(bx1,by1,bz0),q(bx0,by1,bz0)]);   // near face
      polyW(this.block[1],[q(bx0,by1,bz0),q(bx1,by1,bz0),q(bx1,by1,bz1),q(bx0,by1,bz1)]);   // top
      // torso, core, head
      polyW(this.torso,[hipN,hipF,shF,shN].map(p=>W(a3(p,V3(0,.02,0)))));
      const cc=P(W(V3(-.2,Y+.03,0)));this.core.setAttribute('cx',f3(cc[0]));this.core.setAttribute('cy',f3(cc[1]));
      segW(this.neck,W(V3(-.55,Y+.02,0)),W(V3(-.7,Y+.02,0)));dotW(this.head,W(V3(-.76,Y+.03,0)));
      // near arm rests on the floor along the body
      const eN=V3(-.3,.05,zN-.12), hN=V3(-.04,.04,zN-.14);
      limbW(this.armN.u,W(shN),W(eN));limbW(this.armN.f,W(eN),W(hN));
      // near (free) leg: straight up -> towards the feet, hovering just above the floor
      const la=lerp(0,78,s)*R, ld=V3(Math.sin(la),Math.cos(la),0), kN=a3(hipN,m3(ld,.45)), aN=a3(hipN,m3(ld,.88));
      const toe=a3(aN,m3(V3(Math.sin(la-1.35),Math.cos(la-1.35),0),.13));
      limbW(this.legN.t,W(hipN),W(kN));limbW(this.legN.s,W(kN),W(aN));limbW(this.legN.f,W(aN),W(toe));
    }
  },
  lantiorangan:{
    // Side view, drawn facing +x and mirrored to face left. Half kneeling: back knee and back foot on the floor, front foot flat.
    // Start: front heel, front knee, hip and back knee make a square. The floor contacts never move.
    // The pelvis pushes forward (hip swings around the planted back knee), arms sweep up overhead, gaze to the ceiling.
    name:'Lantiorangan avaus',dose:'20 / puoli × 2',custom:true,mirror:true,view:[-.66,-1.86,1.36,1.94],floor:[-.64,.7],shadow:[.02,.6],trail:null,work:[],ghost:false,
    phases:[['',1.2,0,1],['',.4,1,1],['',1.0,1,0],['',.4,0,0]],
    legend:LEG('','Takajalan lonkan koukistajat venyvät'),
    steps:['Asetu toispolviasentoon: etujalan kantapää maassa, takajalan polvi maassa.','Alkuasennossa etujalan kantapää, etupolvi, lantio ja takapolvi muodostavat neliön. Kädet roikkuvat suorina alas.','Työnnä lantio eteen, nosta kädet suorina ylös ja katso kattoon.','Maassa olevat kohdat pysyvät täysin paikallaan. Palaa alkuasentoon.','Tee 20 toistoa per puoli, 2 sarjaa.'],
    pose(){return null},
    init(back,front){
      const farG=el('g',{opacity:.45},back);
      this.far={t:plain(farG,.13),s:plain(farG,.105),f:plain(farG,.075),a:plain(farG,.085)};
      this.torso=plain(back,.17);this.neck=plain(back,.07);this.head=el('circle',{r:.1,fill:'var(--body)'},back);
      this.eye=el('circle',{r:.02,fill:'var(--surface)'},back);
      this.near={t:limb(front,.13,'var(--lift)'),s:limb(front,.105),f:limb(front,.075),u:limb(front,.09),fa:limb(front,.078)};
    },
    update(s){
      // near leg = back (kneeling) leg, far leg = front leg
      const bKnee=v(0,.06), bAnk=v(-.43,.07), bToe=v(-.56,.035);
      const hip=add(bKnee,mul(dirUp(lerp(0,26,s)),.45));
      const fAnk=v(.45,.08), fToe=v(.6,.03), fHeel=v(.4,.03), fKnee=ik(fAnk,hip,.45,.45);
      const sh=add(hip,mul(dirUp(lerp(0,-14,s)),.55)), head=add(sh,mul(dirUp(lerp(4,-40,s)),.2));
      segW(this.far.t,hip,fKnee);segW(this.far.s,fKnee,fAnk);segW(this.far.f,fHeel,fToe);
      const arm=dirUp(lerp(180,-12,s)), hand=add(sh,mul(arm,.58)), elb=add(sh,mul(arm,.3));
      segW(this.far.a,add(sh,v(.02,0)),add(hand,v(.02,0)));
      segW(this.torso,hip,sh);segW(this.neck,sh,mix(sh,head,.5));dotW(this.head,head);
      dotW(this.eye,add(head,mul(dirUp(lerp(90,20,s)),.065)));   // eye shows the gaze: forward -> ceiling
      limbW(this.near.t,hip,bKnee);limbW(this.near.s,bKnee,bAnk);limbW(this.near.f,bAnk,bToe);
      limbW(this.near.u,sh,elb);limbW(this.near.fa,elb,hand);
    }
  },
  siltapolvi:{
    // Side view, mirrored to face left. Kneeling, toes tucked, hands holding the heels with the shoulders turned out.
    // The hands and everything on the floor stay put; the pelvis pushes forward, the chest lifts and the gaze goes to the ceiling.
    name:'Silta polvillaan',dose:'2 × 10',custom:true,mirror:true,view:[-.84,-1.34,1.42,1.42],floor:[-.8,.4],shadow:[-.2,.5],trail:null,work:[],ghost:false,
    phases:[['',1.3,0,1],['',.5,1,1],['',1.1,1,0],['',.5,0,0]],
    msg(){return 'Hartiat ulospäin kierrettyinä'},
    legend:LEG('','Lonkan koukistajat ja etureidet venyvät')+'<span><i class="sw" style="background:var(--breath)"></i>Hartioiden ulkokierto</span>',
    steps:['Asetu polvillesi varpaat koukussa.','Ota käsillä kiinni kantapäistä. Käännä hartiat ulospäin.','Pidä kiinni ja työnnä lantio eteen. Rinta nousee ja katse menee kattoon.','Palaa hallitusti alkuasentoon.','Tee 2 sarjaa, 10 toistoa.'],
    pose(){return null},
    init(back,front){
      const farG=el('g',{opacity:.45},back);
      this.far={t:plain(farG,.13),s:plain(farG,.105),f:plain(farG,.075),a:plain(farG,.085)};
      this.torso=el('path',{fill:'none',stroke:'var(--body)','stroke-width':.17,'stroke-linecap':'round'},back);
      this.neck=plain(back,.07);this.head=el('circle',{r:.1,fill:'var(--body)'},back);
      this.eye=el('circle',{r:.02,fill:'var(--surface)'},back);
      this.near={t:limb(front,.13,'var(--lift)'),s:limb(front,.105),f:limb(front,.075),u:limb(front,.09),fa:limb(front,.078)};
      this.rot=el('path',{fill:'none',stroke:'var(--breath)','stroke-width':.02,'stroke-linecap':'round','stroke-linejoin':'round'},front);
    },
    update(s){
      const knee=v(0,.06), ank=v(-.4,.13), ball=v(-.5,.03), heel=v(-.43,.18);
      const hip=add(knee,mul(dirUp(lerp(-26,8,s)),.45));
      // shoulder kept within arm's reach (.64) of the heel; the chest lifts and the spine arches as the pelvis goes forward
      const sh=v(lerp(-.5,-.27,s),lerp(.8,.79,s)), A=.64, d=Math.hypot(sh.x-heel.x,sh.y-heel.y);
      const hand=heel, elb=ik(hand,sh,A/2,A/2);
      const chest=add(mix(hip,sh,.55),mul(dirUp(lerp(40,30,s)),lerp(.04,.12,s)));
      const head=add(sh,mul(dirUp(lerp(-30,-78,s)),.2));
      segW(this.far.t,add(hip,v(.03,.01)),add(knee,v(.03,0)));segW(this.far.s,add(knee,v(.03,0)),add(ank,v(.03,0)));segW(this.far.f,add(ank,v(.03,0)),add(ball,v(.03,0)));
      segW(this.far.a,add(sh,v(.03,0)),add(hand,v(.03,0)));
      const H=P(hip),C=P(chest),S=P(sh);this.torso.setAttribute('d','M'+H.map(f3).join(' ')+' Q'+C.map(f3).join(' ')+' '+S.map(f3).join(' '));
      segW(this.neck,sh,mix(sh,head,.5));dotW(this.head,head);dotW(this.eye,add(head,mul(dirUp(lerp(40,-10,s)),.065)));
      limbW(this.near.t,hip,knee);limbW(this.near.s,knee,ank);limbW(this.near.f,ank,ball);
      limbW(this.near.u,sh,elb);limbW(this.near.fa,elb,hand);
      // small curved arrow around the shoulder: turned out
      const r=.12, a0=200*R, a1=330*R, pt=a=>add(sh,v(r*Math.cos(a),r*Math.sin(a)));
      const p0=P(pt(a0)),p1=P(pt(a1)),e=P(pt(a1)),e2=P(pt(a1-.35*1));
      const ang=Math.atan2(e[1]-e2[1],e[0]-e2[0]),h=.035;
      this.rot.setAttribute('d','M'+p0.map(f3).join(' ')+' A'+r+' '+r+' 0 0 0 '+p1.map(f3).join(' ')+
        ' M'+f3(e[0]-h*Math.cos(ang-.6))+' '+f3(e[1]-h*Math.sin(ang-.6))+' L'+e.map(f3).join(' ')+' L'+f3(e[0]-h*Math.cos(ang+.6))+' '+f3(e[1]-h*Math.sin(ang+.6)));
    }
  },
  seinaenkeli:{
    // Front view, back against the wall. Elbows stay at 90° the whole time (corner marks). From elbows at the ribs
    // the arms slide up the wall until the fists meet above the head. The low back stays on the wall (orange cue).
    name:'Seinäenkeli',dose:'2 × 15',custom:true,view:[-.72,-1.94,1.44,1.34],floor:[0,0],shadow:[0,.001],trail:null,work:[],ghost:false,
    phases:[['',1.8,0,1],['',.3,1,1],['',1.8,1,0],['',.3,0,0]],
    msg(){return 'Alaselkä kiinni seinässä koko ajan'},
    legend:LEG('','Kyynärpäät 90° koko ajan')+'<span><i class="sw" style="background:var(--track)"></i>Seinä</span>',
    steps:['Seiso selkä seinää vasten. Paina myös alaselkä seinään, ja pidä se siinä koko liikkeen ajan.','Nosta kädet koukkuun: olkapäät ja kyynärpäät 90 asteen kulmassa, kädet seinää vasten.','Laske kyynärpäät alas niin, että ne osuvat kylkiin.','Liu\'uta kädet seinää pitkin ylös, kunnes nyrkit osuvat toisiinsa pään päällä.','Kyynärpäät pysyvät 90 asteen kulmassa koko ajan.','Tee 2 sarjaa, 15 toistoa.'],
    pose(){return null},
    init(back,front){
      el('rect',{x:-.7,y:-2,width:1.4,height:1.42,fill:'var(--track)',opacity:.6},back);
      this.legs=[-1,1].map(k=>{const l=plain(back,.14);segW(l,v(k*.1,.92),v(k*.1,.66));return l});
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.08,'stroke-linejoin':'round'},back);
      polyW(this.torso,[v(-.15,.95),v(.15,.95),v(.16,1.2),v(.2,1.42),v(-.2,1.42),v(-.16,1.2)]);
      const n=plain(back,.08);segW(n,v(0,1.44),v(0,1.54));
      el('circle',{r:.11,fill:'var(--body)',cx:0,cy:-1.64},back);
      this.arms=[-1,1].map(()=>({u:limb(front,.09),f:limb(front,.078),fist:el('circle',{r:.045,fill:'var(--body)',stroke:'var(--surface)','stroke-width':.02},front),
        mark:el('polyline',{fill:'none',stroke:'var(--breath)','stroke-width':.016,'stroke-linejoin':'round'},front)}));
    },
    update(s){
      const th=lerp(-78,72,s)*R;
      [-1,1].forEach((k,i)=>{
        const sh=v(k*.19,1.42), ud=v(k*Math.cos(th),Math.sin(th)), fd=v(-k*Math.sin(th),Math.cos(th));
        const elb=add(sh,mul(ud,.3)), hand=add(elb,mul(fd,.27)), A=this.arms[i];
        limbW(A.u,sh,elb);limbW(A.f,elb,hand);dotW(A.fist,hand);
        const m=.065, a=sub(elb,mul(ud,m)), b=add(elb,mul(fd,m)), c=add(a,mul(fd,m));
        polyW(A.mark,[a,c,b]);
      });
    }
  },
  sivuojennus:{
    // Back view, kneeling. Hands at the temples, elbows out. The torso bends to one side: the upper arm reaches up and over,
    // the lower arm reaches down towards the floor. Then the other side. Knees and feet never move.
    name:'Selkä käsiojennukset',dose:'15 / puoli × 3',custom:true,view:[-.82,-1.52,1.64,1.62],floor:[0,0],shadow:[0,.001],trail:null,work:[],ghost:false,
    phases:[['',1.4,0,1],['',.4,1,1],['',1.2,1,0],['',.3,0,0],['',1.4,0,-1],['',.4,-1,-1],['',1.2,-1,0],['',.3,0,0]],
    legend:LEG('','Kylki venyy')+'<span><i class="sw" style="background:var(--breath)"></i>Käsien suunta</span>',
    steps:['Asetu polvillesi, polvet lantion levyisesti.','Vie kädet ohimoille, kyynärpäät sivuille koukkuun.','Taivuta ylävartaloa sivulle: ylempi käsi ojentuu pään yli ja alempi käsi kohti lattiaa.','Palaa keskelle ja tee sama toiselle puolelle.','Lantio ja polvet pysyvät paikallaan.','Tee 15 toistoa per puoli, 3 kierrosta.'],
    pose(){return null},
    init(back,front){
      this.mat=el('polygon',{fill:'var(--track)'},back);polyW(this.mat,[v(-.62,-.12),v(.62,-.12),v(.5,.12),v(-.5,.12)]);
      // kneeling seen from behind: shins come towards the viewer, so they show short, with the soles at the bottom
      this.legs=[-1,1].map(k=>{const sn=plain(back,.12,'var(--prop)');segW(sn,v(k*.12,.1),v(k*.14,-.03));
        const t=plain(back,.15);segW(t,v(k*.1,.56),v(k*.12,.1));
        el('ellipse',{cx:k*.14,cy:.06,rx:.065,ry:.045,fill:'var(--body)',stroke:'var(--surface)','stroke-width':.02},back);return t});
      this.side=el('ellipse',{fill:'var(--lift)',rx:.06,ry:.17},back);
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.08,'stroke-linejoin':'round'},back);
      this.neck=plain(back,.08);this.head=el('circle',{r:.1,fill:'var(--body)'},back);
      this.arrows=[0,1].map(()=>el('path',{fill:'none',stroke:'var(--breath)','stroke-width':.02,'stroke-linecap':'round','stroke-linejoin':'round'},front));
      this.arms=[-1,1].map(()=>({u:limb(front,.09),f:limb(front,.078)}));
    },
    update(s){
      const e=Math.abs(s), b=s>=0?1:-1, beta=32*s, pel=v(0,.58), G=(p,deg)=>add(pel,cw(p,deg==null?beta:deg));
      // torso bends more towards the top: waist turns half as much as the shoulders
      polyW(this.torso,[v(-.15,0),v(.15,0)].map(p=>G(p,0)).concat([v(.15,.26),v(.2,.52),v(-.2,.52),v(-.15,.26)].map((p,j)=>G(p,j===0||j===3?beta/2:beta))));
      const nk=G(v(0,.54)), hd=add(nk,cw(v(0,.2),beta*1.1));segW(this.neck,nk,mix(nk,hd,.5));dotW(this.head,hd);
      // stretched side (away from the bend) glows as the bend deepens
      const sc=P(G(v(-b*.17,.3),beta*.7));this.side.setAttribute('cx',f3(sc[0]));this.side.setAttribute('cy',f3(sc[1]));this.side.setAttribute('opacity',(e*.9).toFixed(2));
      this.side.setAttribute('transform','rotate('+f3(beta*.7)+' '+f3(sc[0])+' '+f3(sc[1])+')');
      [-1,1].forEach((k,i)=>{
        const sh=v(k*.2,.5), H0=v(k*.17,.78);
        const top=k===-b, H1=add(sh,mul(dirUp(top?b*12:b*130),.555)), hand=mix(H0,H1,e);
        const elb=k>0?ik(sh,hand,.29,.27):ik(hand,sh,.27,.29);
        const A=this.arms[i];limbW(A.u,G(sh),G(elb));limbW(A.f,G(elb),G(hand));
        // arrow beside the reaching arm, in the reach direction
        const dir=dirUp(top?b*12:b*130), off=mul(v(dir.y,-dir.x),top?-b*.1:b*.1), a0=add(add(sh,mul(dir,.18)),off), a1=add(add(sh,mul(dir,.46)),off);
        const ga=G(a0),gb=G(a1);this.arrows[i].setAttribute('d',arrow(ga.x,ga.y,gb.x,gb.y));this.arrows[i].setAttribute('opacity',(e>.15?Math.min(1,(e-.15)*2):0).toFixed(2));
      });
    }
  },
  jousiampuja:{
    // Camera faces the wall; the person half-kneels side-on to it, facing +x, wall side = far side (z+), with perspective.
    // Phases 0-3: the outer (near) arm swings back level with the shoulder, the chest opens to the viewer, then returns.
    // Phases 4-7: the wall arm sweeps along the wall like a clock hand, up and then back; the chest turns to the wall.
    // Gaze follows the moving hand (dotted line). Legs and hips never move.
    name:'Jousiampuja',dose:'10 / puoli × 2',custom:true,view:[-.92,-1.86,1.86,1.96],floor:[0,0],shadow:[0,.001],trail:null,work:[],ghost:false,
    phases:[['',1.6,0,1],['',.5,1,1],['',1.3,1,0],['',.4,0,0],['',2.2,0,1],['',.5,1,1],['',1.8,1,0],['',.4,0,0]],
    msg(ctx){return ctx.phase===3||ctx.phase===7?'':'Katse seuraa kättä'},
    legend:LEG('','Rintaranka kiertyy')+'<span><i class="sw" style="background:var(--breath)"></i>Käden rata ja katse</span>',
    steps:['Asetu toispolviseisontaan kylki seinää vasten.','Ojenna molemmat kädet suoraan eteen olkapäiden korkeudelle.','Vie seinästä kauempana oleva käsi vaakatasossa taakse. Katse seuraa kättä, kaikki muu pysyy paikallaan.','Palauta käsi eteen toisen käden viereen.','Vie seinän puoleinen käsi seinää pitkin kuin kellon viisari: ensin ylös ja sitten taakse. Katse seuraa koko ajan.','Palauta käsi eteen. Tee 10 toistoa per puoli, 2 kierrosta.'],
    pj:persp(.25,.32,.22),
    zc:.14, zw:.42,
    pose(){return null},
    init(back,front){
      const pj=this.pj, zw=this.zw;
      this.wall=el('polygon',{fill:'var(--track)',opacity:.55},back);polyW(this.wall,[V3(-1,0,zw),V3(1,0,zw),V3(1,1.9,zw),V3(-1,1.9,zw)].map(pj));
      this.fl=el('polygon',{fill:'var(--track)'},back);polyW(this.fl,[V3(-1,0,-.35),V3(1,0,-.35),V3(1,0,zw),V3(-1,0,zw)].map(pj));
      
      const farLeg=el('g',{opacity:.5},back);
      this.legF={t:plain(farLeg,.13),s:plain(farLeg,.105),f:plain(farLeg,.075)};
      this.slotB=el('g',{},back);
      this.torso=el('polygon',{fill:'var(--body)',stroke:'var(--body)','stroke-width':.14,'stroke-linejoin':'round'},back);
      this.neck=plain(back,.08);this.head=el('circle',{r:.1,fill:'var(--body)'},back);
      this.eye=el('circle',{r:.022,fill:'var(--surface)'},back);
      this.gaze=el('line',{stroke:'var(--breath)','stroke-width':.012,'stroke-dasharray':'.012 .03','stroke-linecap':'round'},front);
      this.legN={t:limb(front,.13),s:limb(front,.105),f:limb(front,.075)};
      this.slotF=el('g',{},front);
      this.armO={g:el('g',{},front)};this.armO.l=limb(this.armO.g,.09);
      this.armW={g:el('g',{},front)};this.armW.l=limb(this.armW.g,.09);
    },
    update(s,ctx){
      const pj=this.pj, zc=this.zc, zw=this.zw, A=.6, outer=ctx.phase<4;
      // legs (static): front knee up on the wall side, back knee down near the viewer, toes tucked
      const hF=V3(0,.52,zc+.09), hN=V3(0,.52,zc-.09);
      segW(this.legF.t,pj(hF),pj(V3(.44,.47,zc+.1)));segW(this.legF.s,pj(V3(.44,.47,zc+.1)),pj(V3(.45,.06,zc+.1)));segW(this.legF.f,pj(V3(.45,.06,zc+.1)),pj(V3(.6,.03,zc+.1)));
      limbW(this.legN.t,pj(hN),pj(V3(0,.06,zc-.1)));limbW(this.legN.s,pj(V3(0,.06,zc-.1)),pj(V3(-.42,.1,zc-.1)));limbW(this.legN.f,pj(V3(-.42,.1,zc-.1)),pj(V3(-.52,.03,zc-.1)));
      // torso turns: open to the viewer with the outer arm, to the wall with the wall arm
      const phi=outer?72*s:-82*Math.min(1,Math.max(0,(s-.2)/.8));
      const C=V3(0,0,zc), at=(p,deg)=>a3(C,rotY(p,deg));
      const shO=at(V3(0,1.08,-.19),phi), shW=at(V3(0,1.08,.19),phi);
      polyW(this.torso,[at(V3(0,.56,-.13),phi*.15),at(V3(0,.56,.13),phi*.15),shW,shO].map(pj));
      // arms
      let hO,hW;
      const fwdO=a3(shO,V3(A,0,0)), fwdW=a3(shW,V3(A,0,0));
      if(outer){
        const al=180*s*R;hO=a3(shO,V3(A*Math.cos(al),0,-A*Math.sin(al)));hW=fwdW;
      }else{
        // wall hand slides on the wall: on a circle around the shoulder, arm kept straight
        const be=180*s*R, z=zw-.04, r=Math.sqrt(Math.max(.05,A*A-(z-shW.z)**2));
        hW=V3(shW.x+r*Math.cos(be),shW.y+r*Math.sin(be),z);hO=fwdO;
      }
      limbW(this.armO.l,pj(shO),pj(hO));limbW(this.armW.l,pj(shW),pj(hW));
      // depth order: an arm whose middle is farther than the chest goes behind the torso, dimmed
      [[this.armO,shO,hO],[this.armW,shW,hW]].forEach(([o,a,b])=>{const zm=(a.z+b.z)/2, behind=zm>zc+.02;
        (behind?this.slotB:this.slotF).appendChild(o.g);o.g.setAttribute('opacity',behind?.5:1)});
      // head and gaze towards the moving hand
      const nk=at(V3(0,1.12,0),phi), hd=a3(nk,V3(0,.14,0)), tgt=outer?hO:hW, g=n3(s3(tgt,hd));
      segW(this.neck,pj(at(V3(0,1.06,0),phi)),pj(nk));dotW(this.head,pj(hd));
      const ey=a3(hd,m3(g,.075));dotW(this.eye,pj(ey));this.eye.setAttribute('opacity',g.z<.2?1:0);
      segW(this.gaze,pj(ey),pj(tgt));this.gaze.setAttribute('opacity',ctx.phase===3||ctx.phase===7?0:.8);
    }
  },
  hengitys:{
    name:'90/90-hengitys',dose:'2 kierrosta',view:[-.9,-1.0,1.98,1.08],floor:[-.86,1.04],shadow:[.2,.6],trail:null,work:['thigh'],ghost:false,
    hide:['torso'],timed:true,rounds:2,
    // s: 0 = lungs full (chest open), 1 = fully exhaled (ribs down, sides braced)
    phases:[
      ['Hengitä ulos',10,0,1,'Paina kantapäät tuoliin ja pidä takareidet jännitettyinä. Puhalla hitaasti ulos ja vedä kylkiluita alas, kunnes kyljet jännittyvät.'],
      ['Hengitä sisään',10,1,0,'Pidä kantapäät painettuina. Hengitä rauhassa sisään ja anna rintakehän ja yläselän avautua.']
    ],
    legend:LEG('','Takareidet (koko ajan)')+LEG('','Sivuvatsalihakset (uloshengitys)','opacity:.6')+LEG('breath','Hengitys'),
    steps:['Makaa selällään lattialla, kantapäät tuolin istuimella.','Polvet ja lantio noin 90° kulmassa.','Kädet otsalla, kyynärpäät ilmassa sivuilla.','Paina kantapäät alas ja jännitä takareidet.','Hengitä ulos 10 s ja jännitä sivuvatsalihakset.','Hengitä sisään rauhassa 10 s ja avaa rintarankaa.','Toista kaksi kertaa (yhteensä 40 s).'],
    pose(s){
      const press=.006*s, open=1-s;
      const hip=v(0,.11), knee=v(-.015,.56), ankle=v(-.465,.575-press);
      const sh=v(.6,.17), head=v(.81,.115);
      const el=v(.69+.015*open,.4+.02*open), hand=v(.87,.19);
      return {ankle,knee,hip,sh,head,el,hand,foot:[v(-.47,.53-press),v(-.505,.71-press)],neck:false};
    },
    init(back,front){
      const g=el('g',{fill:'none',stroke:'var(--prop)','stroke-width':.03,'stroke-linecap':'round','stroke-linejoin':'round'},back);
      el('path',{d:'M-0.74 -0.5 L-0.4 -0.5 M-0.73 -0.5 L-0.73 0 M-0.42 -0.5 L-0.42 0 M-0.76 -0.5 L-0.79 -0.96'},g);
      el('rect',{x:-.76,y:-.53,width:.38,height:.045,rx:.02,fill:'var(--prop)',stroke:'none'},back);
      this.torso=el('path',{fill:'var(--body)'},back);
      this.obl=el('ellipse',{cx:.29,cy:-.125,rx:.14,ry:.05,fill:'var(--lift)'},back);
      this.heel=el('path',{fill:'none',stroke:'var(--lift)','stroke-width':.02,'stroke-linecap':'round','stroke-linejoin':'round'},front);
      this.chest=el('path',{fill:'none',stroke:'var(--breath)','stroke-width':.02,'stroke-linecap':'round','stroke-linejoin':'round'},front);
      this.dots=[...Array(6)].map(()=>el('circle',{r:.016,fill:'var(--breath)'},front));
    },
    update(s,ctx){
      const open=1-s, chest=.27+.085*open, ribs=.26+.06*open, belly=.22+.015*open-.015*s;
      this.torso.setAttribute('d','M-0.08 -0.03 L0.63 -0.03'+smooth([v(.63,.03),v(.71,.14),v(.57,chest),v(.38,ribs),v(.18,belly),v(-.01,.215),v(-.095,.11),v(-.08,.03)])+' Z');
      this.obl.setAttribute('opacity',(.12+.75*s).toFixed(3));
      this.obl.setAttribute('cy',f3(-(.13+.02*open)));
      const pulse=ctx.phase===0?.7+.3*Math.sin(ctx.time*5):.5;
      this.heel.setAttribute('d',arrow(-.39,.84,-.39,.7));this.heel.setAttribute('opacity',pulse.toFixed(2));
      // thoracic arrows shown the whole time: down while exhaling (ribs drop), up while inhaling (chest opens)
      this.chest.setAttribute('d',ctx.phase===0
        ?arrow(.44,chest+.16,.44,chest+.05)+' '+arrow(.56,chest+.17,.55,chest+.06)
        :arrow(.44,chest+.04,.44,chest+.15)+' '+arrow(.55,chest+.05,.57,chest+.16));
      this.chest.setAttribute('opacity',(.75+.2*Math.sin(Math.PI*ctx.k)).toFixed(2));
      const m=v(.87,.22), far=v(1.0,.52);
      this.dots.forEach((d,i)=>{
        let u=(ctx.time*.22+i/6)%1;if(ctx.phase===1)u=1-u;
        const p=P(v(lerp(m.x,far.x,u)+.03*Math.sin(u*9+i),lerp(m.y,far.y,u)));
        d.setAttribute('cx',f3(p[0]));d.setAttribute('cy',f3(p[1]));
        d.setAttribute('opacity',(Math.sin(Math.PI*u)*.75).toFixed(2));
        d.setAttribute('r',f3(.01+.012*(ctx.phase===0?u:1-u)));
      });
    }
  }
};

const SEG=[['torso','hip','sh',.17],['thigh','hip','knee',.13],['shin','knee','ankle',.105],['up','sh','el',.09],['fore','el','hand',.078]];
const $=id=>document.getElementById(id);
const svg=$('svg'), live=$('live'), ghost=$('ghost'), back=$('back'), front=$('front');
function makeFigure(g){
  g.innerHTML='';const parts={};
  parts.neck=el('line',{'stroke-linecap':'round','stroke-width':.07},g);
  parts.head=el('circle',{r:.1},g);
  parts.foot=el('polyline',{fill:'none','stroke-linecap':'round','stroke-linejoin':'round','stroke-width':.075},g);
  SEG.forEach(([n,,,w])=>{parts[n]=el('line',{'stroke-linecap':'round','stroke-width':w},g)});
  return parts;
}
function draw(parts,J,move,isGhost){
  const col=n=>!isGhost&&move.work.includes(n)?'var(--lift)':'var(--body)';
  parts.foot.setAttribute('points',J.foot.map(p=>P(p).map(f3).join(',')).join(' '));parts.foot.setAttribute('stroke','var(--body)');
  SEG.forEach(([n,a,b])=>{const e=parts[n];
    if(move.hide&&move.hide.includes(n)){e.setAttribute('display','none');return}
    e.removeAttribute('display');const A=P(J[a]),B=P(J[b]);
    e.setAttribute('x1',f3(A[0]));e.setAttribute('y1',f3(A[1]));e.setAttribute('x2',f3(B[0]));e.setAttribute('y2',f3(B[1]));e.setAttribute('stroke',col(n))});
  const H=P(J.head),S=P(J.sh);
  parts.neck.setAttribute('display',J.neck===false?'none':'inline');
  parts.neck.setAttribute('x1',S[0]);parts.neck.setAttribute('y1',S[1]);parts.neck.setAttribute('x2',(S[0]+H[0])/2);parts.neck.setAttribute('y2',(S[1]+H[1])/2);parts.neck.setAttribute('stroke','var(--body)');
  parts.head.setAttribute('cx',H[0]);parts.head.setAttribute('cy',H[1]);parts.head.setAttribute('fill','var(--body)');
}

/* finish beep (needs one tap on the page first, which every button press gives) */
let ac=null;
function unlockAudio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}}
function beep(){
  if(!ac)return;
  [0,.28,.56].forEach((d,i)=>{
    const o=ac.createOscillator(),g=ac.createGain(),t0=ac.currentTime+d;
    o.type='sine';o.frequency.value=i===2?1175:880;
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.3,t0+.02);g.gain.exponentialRampToValueAtTime(.001,t0+(i===2?.5:.2));
    o.connect(g).connect(ac.destination);o.start(t0);o.stop(t0+.55);
  });
}
$('wo').addEventListener('pointerdown',unlockAudio);

const liveParts=makeFigure(live), ghostParts=makeFigure(ghost);
let move,total=0,length=0,t=0,clock=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,last=0,done=false,active=false,rafOn=false;

let curKey=null, partIdx=0;
// moves with parts (e.g. two variants of one exercise): the chosen part is looped on its own
function setMove(key,keepPart){
  move=MOVES[key];if(key!==curKey||!keepPart)partIdx=0;curKey=key;
  const pr=$('parts');pr.hidden=!move.parts;
  if(move.parts){move.phases=move.parts[partIdx].phases;
    pr.innerHTML=move.parts.map((p,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(i===partIdx)+'">'+p.name+'</button>').join('')}
  total=move.phases.reduce((a,p)=>a+p[1],0);length=total*(move.rounds||1);t=0;done=false;
  const [vx,vy,vw,vh]=move.view;
  svg.setAttribute('viewBox',[move.mirror?-(vx+vw):vx,vy,vw,vh].join(' '));
  $('world').setAttribute('transform',move.mirror?'scale(-1,1)':'');
  const f=$('floor');f.setAttribute('x1',move.floor[0]);f.setAttribute('x2',move.floor[1]);f.setAttribute('y1',0);f.setAttribute('y2',0);
  const sh=$('shadow');sh.setAttribute('cx',move.shadow[0]);sh.setAttribute('rx',move.shadow[1]);sh.setAttribute('cy',.01);sh.setAttribute('ry',.025);
  ghost.style.display=move.ghost?'':'none';live.style.display=move.custom?'none':'';
  if(move.ghost)draw(ghostParts,move.pose(1,{phase:0,k:1,time:0,tt:0}),move,true);
  let d='';
  if(move.trail){for(let i=0;i<=24;i++){const p=P(move.pose(i/24,{phase:0,k:0,time:0,tt:0})[move.trail]);d+=(i?'L':'M')+f3(p[0])+' '+f3(p[1])}}
  $('trail').setAttribute('d',d);
  back.innerHTML='';front.innerHTML='';if(move.init)move.init(back,front);
  $('legend').innerHTML=move.legend;
  $('steps').innerHTML=move.steps.map(s=>'<li>'+s+'</li>').join('');
  $('stepsTitle').textContent='Näin teet: '+move.name.replace(/\u00ad/g,'').toLowerCase();
  $('stageMsg').textContent='';$('stageMsg').classList.remove('on');
  $('dose').textContent=move.dose||'';$('dose').hidden=!move.dose;
  $('phaseRow').hidden=!move.timed;$('cue').hidden=!move.timed;
  $('phase').classList.toggle('big',!!move.countdown);
  if(move.timed&&!playing)setPlaying(true);
  frame();
}
function frame(){
  if(move.timed&&t>=length){done=true;t=length}
  const tt=done?length-1e-6:t;
  let x=move.timed?tt%total:tt%total,i=0;while(x>move.phases[i][1]){x-=move.phases[i][1];i++}
  const [name,d,a,b,cue]=move.phases[i],k=x/d,e=move.countdown?k:.5-.5*Math.cos(Math.PI*k),s=a+(b-a)*e;
  const ctx={phase:i,k,time:clock,tt,part:partIdx};
  if(!move.custom)draw(liveParts,move.pose(s,ctx),move,false);
  if(move.update)move.update(s,ctx);
  const msg=move.msg?move.msg(ctx):'';if(msg){$('stageMsg').textContent=msg;$('stageMsg').classList.toggle('long',msg.length>14)}$('stageMsg').classList.toggle('on',!!msg);
  if(move.timed){
    $('phase').classList.toggle('in',!move.countdown&&i===1);
    if(done){
      $('phase').textContent=move.countdown?'0 s':'Valmis';$('tempo').textContent=move.countdown?'Valmis':'';
      $('cue').textContent='Paina toistoa, niin aloitat alusta.';
    }else if(move.countdown){
      $('phase').textContent=Math.ceil(length-tt)+' s';$('tempo').textContent='';$('cue').textContent=cue;
    }else{
      $('phase').textContent=name;$('tempo').innerHTML='<strong>'+Math.max(1,Math.ceil(d-x))+' s</strong>';$('cue').textContent=cue;
    }
  }
  $('scrub').value=Math.round((move.timed?tt/length:tt%total/total)*1000);
}
function loop(now){
  if(!active){rafOn=false;return}
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(playing&&!done){t+=dt;clock+=dt;frame();if(done){setPlaying(false);beep()}}
  requestAnimationFrame(loop);
}
const ICON={pause:'<svg viewBox="0 0 20 20"><rect x="4" y="3" width="4" height="14" rx="1" fill="currentColor"/><rect x="12" y="3" width="4" height="14" rx="1" fill="currentColor"/></svg>',
            play:'<svg viewBox="0 0 20 20"><path d="M5 3l12 7-12 7z" fill="currentColor"/></svg>'};
function setPlaying(p){playing=p;$('play').innerHTML=p?ICON.pause:ICON.play;$('play').setAttribute('aria-label',p?'Pysäytä':'Toista')}

$('parts').addEventListener('click',e=>{const b=e.target.closest('button');if(b){partIdx=+b.dataset.i;setMove(curKey,true)}});
$('play').addEventListener('click',()=>{const wasDone=done;if(done){t=0;done=false}setPlaying(wasDone||!playing);frame()});
$('scrub').addEventListener('input',e=>{setPlaying(false);done=false;const f=e.target.value/1000*.9999;t=move.timed?f*length:f*total;frame()});
setPlaying(playing);
// API for the app: the pikatreeni view shows one move at a time; the animation loop runs only while it is open
window.Liikkeet={
  keys:Object.keys(MOVES),
  name:k=>MOVES[k]?MOVES[k].name.replace(/\u00ad/g,''):k,
  dose:k=>MOVES[k]&&MOVES[k].dose||'',
  show(k){if(!MOVES[k])return;active=true;setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);setMove(k);
    if(!rafOn){rafOn=true;requestAnimationFrame(n=>{last=n;loop(n)})}},
  stop(){active=false}
};
}
