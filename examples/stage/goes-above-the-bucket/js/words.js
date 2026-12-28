// Everything the next ad changes. `at` is when a message arrives, `dots` how long its writer types before, `open` and `close` when the thing is on.
const AD={clock:'21:14',who:'Martin (landlord)',caption:'asked my landlord to fix the sink',label:'acted, invented people',open:2.6,close:12.6,taps:[[2.6,430,1300]],
chat:[{at:-1,you:true,say:'Hi Martin, the kitchen sink is leaking again'},{at:-1,say:'Leave it with me'},
{at:1.1,dots:1,card:'<div style="height:560px;background:radial-gradient(#26384a,#000 70%);display:grid;place-items:center"><div style="width:150px;height:150px;border-radius:99px;background:#fffd;display:grid;place-items:center;font-size:70px;padding-left:14px">▶</div></div>'},
{at:13.3,dots:.5,say:'Took me all day. Presently helped with the video'},
{at:15.2,you:true,say:'and the sink?'},{at:16.9,dots:1.1,say:'Goes above the bucket'}],
thing(el){el.style.background='#000';const c=document.createElement('canvas');c.width=1080;c.height=1920;el.append(c);const g=c.getContext('2d'),E=x=>1-(1-Math.min(1,Math.max(0,x)))**3;
 const say=(s,z,y,a=1,col='#fff',w=700)=>{g.globalAlpha=a;g.fillStyle=col;g.font=`${w} ${z}px Fig`;g.textAlign='center';g.fillText(s,540,y);g.globalAlpha=1};
 function bucket(x,y,k,turn,light=1,fill=0){g.save();g.translate(x,y);g.scale(k,k);g.globalAlpha=light;const T=150,B=105,H=250,e=.24;
  g.lineWidth=7;g.strokeStyle='#99a2a8';g.beginPath();g.ellipse(0,-H/2-4,T-4,150,0,Math.PI,2*Math.PI);g.stroke();g.fillStyle='#e4e4e2';g.beginPath();g.roundRect(-34,-H/2-167,68,20,10);g.fill();
  const m=g.createLinearGradient(-T,0,T,0);for(let i=0;i<=24;i++){const u=i/24,a=Math.asin(u*2-1)+turn,v=.34+.3*Math.cos(a*2)+.33*Math.max(0,Math.cos(a-.5))**14+.2*Math.max(0,Math.cos(a+1.1))**30,L=Math.min(255,v*250);m.addColorStop(u,`rgb(${L*.93|0},${L*.98|0},${Math.min(255,L*1.04)|0})`)}
  g.fillStyle=m;g.beginPath();g.moveTo(-T,-H/2);g.lineTo(-B,H/2);g.ellipse(0,H/2,B,B*e,0,Math.PI,0,true);g.lineTo(T,-H/2);g.ellipse(0,-H/2,T,T*e,0,0,Math.PI);g.fill();
  g.lineWidth=3;for(const f of[.22,.3,.8]){const r=T+(B-T)*f;g.strokeStyle='#0005';g.beginPath();g.ellipse(0,-H/2+H*f,r,r*e,0,.02,Math.PI-.02);g.stroke();g.strokeStyle='#fff6';g.beginPath();g.ellipse(0,-H/2+H*f+3,r,r*e,0,.02,Math.PI-.02);g.stroke()}
  const d=g.createLinearGradient(0,-H/2-36,0,-H/2+36);d.addColorStop(0,'#1a1d20');d.addColorStop(1,'#6a7176');g.fillStyle=d;g.beginPath();g.ellipse(0,-H/2,T,T*e,0,0,7);g.fill();
  if(fill){g.fillStyle='#3f8fd8';g.beginPath();g.ellipse(0,-H/2+8,T*.93*fill,T*e*.8*fill,0,0,7);g.fill();g.fillStyle='#bfe2ff88';g.beginPath();g.ellipse(-30,-H/2+4,60*fill,8*fill,0,0,7);g.fill()}
  g.strokeStyle='#dfe5e8';g.lineWidth=7;g.beginPath();g.ellipse(0,-H/2,T,T*e,0,0,7);g.stroke();g.restore()}
 const drop=(x,y,s=1)=>{g.fillStyle='#bfe2ff';g.beginPath();g.moveTo(x,y-26*s);g.bezierCurveTo(x+20*s,y+4*s,x+12*s,y+18*s,x,y+18*s);g.bezierCurveTo(x-12*s,y+18*s,x-20*s,y+4*s,x,y-26*s);g.fill()};
 const pool=(y,r,a)=>{const q=g.createRadialGradient(540,y,0,540,y,r);q.addColorStop(0,`rgba(110,165,215,${a})`);q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(0,0,1080,1920)};
 return t=>{g.globalAlpha=1;g.fillStyle='#000';g.fillRect(0,0,1080,1920);const p=a=>E((t-a)/.25);
  if(t<.5)drop(540,300+t*t*5200,3);
  else if(t<1.5){say('You have',170,900,p(.5));say('a leak.',170,1080,p(.5))}
  else if(t<2.5){say('I listened.',190,990,p(1.5))}
  else if(t<4.5){const u=t-2.5;pool(980,900,.4*E(u));bucket(540,1060,2.6+.25*E(u/2),u*1.7-1.4,E(u*2));if(t>=3.5){g.fillStyle='#000a';g.fillRect(0,0,1080,1920);say('Bucket.',290,1040)}}
  else if(t<5.5){const u=t-4.5;pool(1200,800,.4);bucket(540,1330,2.2,.4+u*.6,1,E(u*1.6));drop(540,540+((u*2)%1)**2*420,2);say('9 litres.',210,420)}
  else if(t<6.5){say('Lighter',220,900,p(5.5));say('when empty.',150,1080,p(5.8),'#9fb4c4')}
  else if(t<7.5){say('Rent is still',150,900,p(6.5));say('due the 1st.',150,1070,p(6.5))}
  else{const u=t-7.5;pool(1200,900,.45);bucket(540,1300,2.4+.06*u,1.2+u*.5,1,1);drop(540,500+((u*1)%1)**2*400,2);say('Bucket.',240,380);say('Under your sink now.',74,1740,p(8),'#cfe0ee',500)}
 }}};
