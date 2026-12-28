// The phone: messages, the caption, and the thing that opens over them. AD in words.js says what and when.
const $=i=>document.getElementById(i),out=x=>1-(1-Math.min(1,Math.max(0,x)))**3;
$('clock').textContent=AD.clock;$('who').innerHTML=`<b>${AD.who[0]}</b>${AD.who}`;$('cap').innerHTML=`<span>${AD.caption}</span>`;$('label').textContent=AD.label;
const rows=AD.chat.map(m=>{const e=document.createElement('div');e.className='m '+(m.you?'you':'')+(m.card?' card':'');e.innerHTML=m.card||m.say;$('list').append(e);return[m,e]});
const dots=document.createElement('div');dots.className='m dots';dots.innerHTML='<i></i><i></i><i></i>';
const draw=AD.thing($('open'));
stage.draw(t=>{
 let typing=null;
 for(const[m,e]of rows){const on=t>=m.at;e.style.display=on?'':'none';if(on){const p=out((t-m.at)/.22);e.style.transform=`scale(${.7+.3*p})`;e.style.opacity=p}if(!m.you&&m.dots&&t<m.at&&t>=m.at-m.dots)typing=m}
 if(typing){$('list').append(dots);dots.style.display='';[...dots.children].forEach((d,i)=>d.style.opacity=.35+.65*Math.max(0,Math.sin(t*7-i*.9)))}else dots.style.display='none';
 $('cap').style.display=t<AD.open?'':'none';
 const[a,b]=[AD.open,AD.close],on=t>=a&&t<b+.25;$('open').style.display=on?'':'none';
 if(on){const p=t<b?out((t-a)/.28):1-out((t-b)/.25);$('open').style.transform=t<b?`scale(${.35+.65*p})`:`translateY(${(1-p)*1920}px)`;$('open').style.borderRadius=(1-p)*90+'px';$('open').style.opacity=Math.min(1,p*3);draw(Math.min(t,b)-a)}
 const k=AD.taps.find(([s])=>t>=s-.25&&t<s+.18);$('tap').style.display=k?'':'none';if(k){const u=(t-k[0]);$('tap').style.left=k[1]+'px';$('tap').style.top=k[2]+'px';$('tap').style.opacity=u<0?1+u*4:1-u*5;$('tap').style.transform=`scale(${u<0?1.15:.85})`}
});
