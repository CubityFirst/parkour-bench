(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=Math.PI*2,t=Math.PI/180;function n(e,t,n){return e<t?t:e>n?n:e}function r(e){return n(e,0,1)}function i(e,t,n){return e+(t-e)*n}function a(e,t,n){return r((e-t)/(n-t))}function o(e,t=0,n=1){let r=a(e,t,n);return r*r*(3-2*r)}function s(e,t,n,r){return t+(e-t)*Math.exp(-n*r)}function c(e,t,n){let r=t-e;return Math.abs(r)<=n?t:e+Math.sign(r)*n}function l(t){let n=t%e;return n>Math.PI&&(n-=e),n<=-Math.PI&&(n+=e),n}function u(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}var d=293.66,f=1174.66,p=48e3;function m(){let e=new OfflineAudioContext(1,1,p),t=u(7);return{white:h(e,1,2.5,.2,e=>function(e,t){for(let n=0;n<e.length;n++)e[n]=t()*2-1}(e,t)),grit:h(e,1,3,.12,n=>_(n,e.sampleRate,t)),air:h(e,2,6,.2,e=>g(e,t)),rumble:h(e,2,6,.2,e=>function(e,t){let n=0;for(let r=0;r<e.length;r++)n=n*.997+(t()*2-1)*.05,e[r]=n}(e,t)),deck:v(5,t,(t,n)=>y(e,.6,b({lowest:118,aspect:1.72,x:t,y:n,brightness:900,sustain:.078,damping:.55}))),pane:v(4,t,(t,n)=>y(e,.3,b({lowest:342,aspect:1.31,x:t,y:n,brightness:2600,sustain:.042,damping:.3}))),clank:v(4,t,(t,n)=>y(e,.5,[...function(e,t,n){return[1,2.756,5.404,8.933].map((r,i)=>({frequency:e*r,gain:n/(1+i*.7),decay:t/(1+i*.8)}))}(1420+260*t,.085,1),...b({lowest:610,aspect:1.45,x:t,y:n,brightness:3400,sustain:.05,damping:.35})])),cable:y(e,1.4,x(58,.3)),bell:y(e,6,S()),chime:y(e,2.2,C()),space:w(e,t)}}function h(e,t,n,r,i){let a=Math.floor(n*e.sampleRate),o=Math.floor(.05*e.sampleRate),s=e.createBuffer(t,a,e.sampleRate),c=new Float32Array(a+o);for(let e=0;e<t;e++){c.fill(0),i(c);let t=s.getChannelData(e);t.set(c.subarray(0,a));for(let e=0;e<o;e++){let n=e/o;t[e]=c[e]*Math.sqrt(n)+c[a+e]*Math.sqrt(1-n)}let n=0;for(let e=0;e<a;e++)n+=t[e];n/=a;let l=0;for(let e=0;e<a;e++)t[e]-=n,l+=t[e]*t[e];let u=r/Math.sqrt(l/a);for(let e=0;e<a;e++)t[e]*=u}return s}function g(e,t){let n=0,r=0,i=0,a=0,o=0,s=0;for(let c=0;c<e.length;c++){let l=t()*2-1;n=.99886*n+l*.0555179,r=.99332*r+l*.0750759,i=.969*i+l*.153852,a=.8665*a+l*.3104856,o=.55*o+l*.5329522,s=-.7616*s-l*.016898,e[c]=n+r+i+a+o+s+l*.5362}}function _(e,t,n){let r=Math.floor(e.length/t*2600);for(let a=0;a<r;a++){let r=Math.floor(n()*e.length),a=n()**3*.8,o=Math.exp(-1/(i(2e-4,.0011,n())*t)),s=.14+a;for(let t=r;t<e.length&&s>.004;t++)e[t]+=(n()*2-1)*s,s*=o}}function v(e,t,n){return Array.from({length:e},()=>n(i(.14,.5,t()),i(.14,.5,t())))}function y(t,r,i){let a=t.sampleRate,o=Math.ceil(r*a),s=t.createBuffer(1,o,a),c=s.getChannelData(0);for(let{frequency:t,gain:n,decay:r}of i){if(t>a*.42)continue;let i=e*t/a,s=Math.exp(-1/(r*a)),l=2*s*Math.cos(i),u=s*s,d=Math.min(o,Math.ceil(r*9*a)),f=-n*Math.sin(i)/s,p=0;for(let e=0;e<d;e++){c[e]+=p;let t=l*p-u*f;f=p,p=t}}let l=1e-9;for(let e=0;e<o;e++)l=Math.max(l,Math.abs(c[e]));let u=Math.floor(o*.15);for(let e=0;e<o;e++)c[e]*=n((o-1-e)/u,0,1)/l;return s}function b(e){let{lowest:t,aspect:n,x:r,y:i,brightness:a,sustain:o,damping:s}=e,c=[];for(let e=1;e<=7;e++)for(let l=1;l<=6;l++){let u=t*(e*e+(l*n)**2)/(1+n*n);c.push({frequency:u,gain:Math.sin(e*Math.PI*r)*Math.sin(l*Math.PI*i)/(1+(u/a)**2),decay:o*(t/u)**+s})}return c}function x(e,t){return Array.from({length:30},(n,r)=>{let i=r+1;return{frequency:e*i*Math.sqrt(1+.0011*i*i),gain:Math.sin(i*Math.PI*.09)/i,decay:t/(1+.16*i)}})}function S(){return[[.5,.5,1.9,.0011],[1,.62,1.25,9e-4],[1.25,.34,.9,.0012],[1.5,.16,.6,0],[2,.6,.72,7e-4],[2.51,.17,.4,0],[3.01,.24,.36,.001],[4.12,.14,.2,0],[5.38,.08,.12,0],[6.75,.05,.07,0]].flatMap(([e,t,n,r])=>{let i=d*e;return r===0?[{frequency:i,gain:t,decay:n}]:[{frequency:i*(1-r),gain:t*.58,decay:n},{frequency:i*(1+r),gain:t*.42,decay:n*.9}]})}function C(){return[[.5,.2,.32],[1,1,.3],[2.003,.24,.17],[3.01,.09,.1],[4.17,.06,.07],[5.43,.035,.045]].map(([e,t,n])=>({frequency:f*e,gain:t,decay:n}))}function w(t,r){let a=t.sampleRate,o=Math.floor(1.9*a),s=t.createBuffer(2,o,a);for(let t=0;t<2;t++){let c=s.getChannelData(t);for(let e=0;e<9;e++){let t=i(.028,.23,(e+r()*.8)/9),n=Math.floor(i(.0015,.007,e/9)*a),o=.85*Math.exp(-t/.13),s=Math.floor(t*a);for(let e=0;e<n;e++)c[s+e]+=(r()*2-1)*o*(1-e/n)}let l=Math.floor(.045*a);for(let e=l;e<o;e++){let t=(e-l)/a,n=Math.min(1,t/.06);c[e]+=(r()*2-1)*.16*n*Math.exp(-t/.29)}let u=0;for(let t=0;t<o;t++){let r=i(4200,700,Math.min(1,t/a/.9));u+=(c[t]-u)*(1-Math.exp(-e*r/a)),c[t]=u*n((o-1-t)/(.2*o),0,1)}}return s}var T=10,E=(e,t,n,r)=>({type:`bandpass`,frequency:e,q:t,to:n,glide:r}),D=(e,t,n)=>({type:`lowpass`,frequency:e,q:.6,to:t,glide:n}),O=e=>({type:`highpass`,frequency:e,q:.6}),k=class{kit;start;input;end;keep;released=!1;outputs=[];sources=[];constructor(e,t,n,{level:r=1,pan:i=0,echo:a=0,keep:o=!1}={}){this.kit=e,this.start=n;let{context:s}=e;this.keep=o,this.end=n,this.input=s.createGain(),this.input.gain.value=r;let c=this.input;if(i!==0){let e=s.createStereoPanner();e.pan.value=i,e.channelCount=2,e.channelCountMode=`explicit`,c=c.connect(e)}if(c.connect(t.dry),this.outputs.push(c),t.echo&&a>0){let e=s.createGain();e.gain.value=a,c.connect(e).connect(t.echo),this.outputs.push(e)}}noise(e){let t=this.bufferSource(e.buffer,e.rate);t.loop=!0;let n=this.start+(e.at??0);return this.through(t,e.filters,n).connect(this.envelope(e)).connect(this.input),t.start(n,this.kit.random()*e.buffer.duration),this.stopAt(t,n+e.attack+(e.hold??0)+e.decay*T),this}tone(e){let{context:t}=this.kit,n=t.createOscillator();e.wave&&n.setPeriodicWave(e.wave),e.detune&&(n.detune.value=e.detune);let r=this.start+(e.at??0);n.frequency.setValueAtTime(e.frequency,r),e.to!==void 0&&n.frequency.setTargetAtTime(e.to,r,e.glide??.02);let i=n.connect(this.envelope(e));if(e.pan){let n=t.createStereoPanner();n.pan.value=e.pan,i=i.connect(n)}return i.connect(this.input),n.start(r),this.stopAt(n,r+e.attack+(e.hold??0)+e.decay*T),this}hit(e){let t=this.bufferSource(e.buffer,e.rate),n=this.start+(e.at??0),r=this.kit.context.createGain();return r.gain.value=e.level,this.through(t,e.filters,n).connect(r).connect(this.input),t.start(n),this.stopAt(t,n+e.buffer.duration/(e.rate??1)),this}loop(e,t=1){let n=this.bufferSource(e,t);return n.loop=!0,n.start(this.start,this.kit.random()*e.duration),this.sources.push(n),this.end=1/0,n}drone(e,t){let n=this.kit.context.createOscillator();return n.setPeriodicWave(e),n.frequency.value=t,n.start(this.start),this.sources.push(n),this.end=1/0,n}release(e,t=.01){let n=e+t*T;if(this.released=!0,!(n>=this.end)){this.input.gain.setTargetAtTime(0,e,t);for(let e of this.sources)e.stop(n);this.end=n}}disconnect(){for(let e of this.outputs)e.disconnect()}bufferSource(e,t=1){let n=this.kit.context.createBufferSource();return n.buffer=e,n.playbackRate.value=t,n}through(e,t=[],n){let r=e;for(let e of t){let t=this.kit.context.createBiquadFilter();t.type=e.type,t.Q.value=e.q,t.frequency.setValueAtTime(e.frequency,n),e.to!==void 0&&t.frequency.setTargetAtTime(e.to,n,e.glide??.05),r=r.connect(t)}return r}envelope({at:e=0,attack:t,hold:n=0,decay:r,level:i}){let a=this.kit.context.createGain(),o=this.start+e;return a.gain.value=0,a.gain.setValueAtTime(0,o),a.gain.linearRampToValueAtTime(i,o+t),a.gain.setTargetAtTime(0,o+t+n,r),a}stopAt(e,t){e.stop(t),this.sources.push(e),this.end=Math.max(this.end,t)}};function A(e,t,n,r){let o=a(r.speed,1.5,10),s=r.foot===0?-1:1,c=e.voice(t,n,{level:i(.51,1.02,o)*e.vary(.16),pan:r.wall===0?s*.13+e.between(-.04,.04):r.wall*.34+s*.05,echo:r.wall===0?.16:.05}),l={at:0,level:1,pitch:(r.foot===0?.965:1.03)*e.vary(.065),effort:o};r.wall===0?(j(e,c,r.surface,l),ee(e,c,r.surface,{...l,at:i(.034,.016,o)*e.vary(.3),level:e.between(.65,1.15)}),c.noise({buffer:e.buffers.white,at:i(.13,.082,o)*e.vary(.12),attack:.006,decay:.011,level:.16*e.between(.5,1.2),filters:[E(1250*l.pitch,.9)]})):M(e,c,l)}function j(e,t,n,r){let{white:a}=e.buffers,{at:o,level:s,pitch:c,effort:l}=r,u=n===`metal`,d=n===`glass`;t.tone({at:o,frequency:178*c,to:82*c,glide:.016,attack:.002,decay:.019,level:(d?.1:u?.13:.17)*s}),t.noise({buffer:a,at:o,attack:.0012,decay:u?.009:.0125,level:(u||d?.76:1.3)*s,filters:[E((d?640:500)*c,.85),D(2600)]}),t.noise({buffer:a,at:o,attack:8e-4,decay:d?.0028:.0042,level:i(.2,d?.8:.62,l)*s,filters:[E((d?3500:u?2600:1900)*c*e.vary(.12),.8)]}),u&&t.hit({buffer:e.pick(e.buffers.deck),at:o+.001,rate:c*e.between(.95,1.06),level:i(.17,.26,l)*s,filters:[D(i(1300,2700,l))]}),d&&t.hit({buffer:e.pick(e.buffers.pane),at:o+.001,rate:c*e.between(.94,1.07),level:i(.18,.28,l)*s,filters:[D(5200)]})}function ee(e,t,n,{at:r,level:a,pitch:o,effort:s}){let c=n===`concrete`;t.noise({buffer:e.buffers.grit,at:r,attack:.01,decay:i(.034,.021,s)*(c?1:.7),level:(c?.95:.5)*a,rate:e.between(.85,1.2),filters:[E((c?2700:3500)*o,.65)]}),t.noise({buffer:e.buffers.white,at:r,attack:.012,decay:i(.026,.016,s),level:(c?.15:.09)*a,filters:[E(3900*o,.7,2500*o,.03)]})}function M(e,t,{pitch:n,effort:r}){let{white:a,grit:o}=e.buffers;t.tone({frequency:215*n,to:120*n,glide:.012,attack:.002,decay:.013,level:.24}).noise({buffer:a,attack:.001,decay:.0085,level:1.05,filters:[E(690*n,1),D(3e3)]}).noise({buffer:a,attack:8e-4,decay:.0035,level:i(.2,.42,r),filters:[E(2400*n,.9)]}).noise({buffer:o,at:.014*e.vary(.3),attack:.007,decay:.017,level:.75*e.between(.6,1.2),filters:[E(3100*n,.7),O(900)]})}var te=class{param;smoothing;target;constructor(e,t,n){this.param=e,this.smoothing=n,this.target=t,e.value=t}set(e,t,n=this.smoothing){Math.abs(e-this.target)<=Math.abs(this.target)*.012+1e-5||(this.target=e,this.param.setTargetAtTime(e,t,n))}};function ne(e,t,n,r,{pan:i=0,smoothing:a=.09}={}){let{context:o}=e,s=n,c;for(let e of r){let t=o.createBiquadFilter();t.type=e.type,t.Q.value=e.q,t.frequency.value=e.frequency,c??=new te(t.frequency,e.frequency,a),s=s.connect(t)}let l=o.createGain();if(s=s.connect(l),i!==0){let e=o.createStereoPanner();e.pan.value=i,s=s.connect(e)}return s.connect(t.input),{gain:new te(l.gain,0,a),frequency:c}}var re=class{body;rush;edge;howlLeft;howlRight;time=0;airspeed=0;sinking=0;constructor(e,t,n){let{air:r,rumble:i,white:a}=e.buffers,o=e.voice(t,n,{keep:!0});this.body=ne(e,o,o.loop(i,.93),[D(190),O(45)]),this.rush=ne(e,o,o.loop(r),[E(480,.55)]),this.edge=ne(e,o,o.loop(r,1.17),[E(1700,.5),D(5200)]);let s=o.loop(a,.9);this.howlLeft=ne(e,o,s,[E(520,11)],{pan:-.45,smoothing:.16}),this.howlRight=ne(e,o,s,[E(610,13)],{pan:.45,smoothing:.16})}update(e,t,n,r,o){this.time+=e;let c=n?Math.hypot(r,o<0?o:o*.4):0;this.airspeed=s(this.airspeed,c,n?14:3.5,e),this.sinking=s(this.sinking,n?Math.max(0,-o):0,n?14:5,e);let l=a(this.airspeed,4,30),u=.5+.3*Math.sin(this.time*.83)+.2*Math.sin(this.time*2.17+1.3),d=.52*l**1.1*i(.75,1.15,u);this.body.gain.set(d*.6,t),this.rush.gain.set(d*1.2,t),this.rush.frequency.set(i(340,860,l)*i(.9,1.12,u),t),this.edge.gain.set(d*i(.35,.95,l),t),this.edge.frequency.set(i(1300,2500,l),t);let f=Math.max(a(this.sinking,13,32),.22*a(this.airspeed,12,18));this.howlLeft.gain.set(f*i(.7,1.3,u)*4.2,t),this.howlRight.gain.set(f*i(1.3,.7,u)*3.6,t),this.howlLeft.frequency.set(i(400,720,f)*i(.94,1.06,u),t),this.howlRight.frequency.set(i(520,930,f)*i(1.05,.95,u),t)}},ie=class{kit;bus;friction=null;constructor(e,t){this.kit=e,this.bus=t}update(e,t,n,a){if(!t){this.friction?.voice.release(e,.045),this.friction=null;return}this.friction??=this.start(e,a);let{drag:o,hiss:s,grain:c}=this.friction,l=r(n/11),u=.42*l**1.1;o.gain.set(u*.8,e),o.frequency.set(i(190,420,l),e),s.gain.set(u*.42,e),s.frequency.set(i(700,1500,l),e),c.gain.set(u*.85,e),c.frequency.set(i(1500,3e3,l),e)}start(e,t){let{kit:n}=this,{air:r,rumble:i,grit:a}=n.buffers,o=n.voice(this.bus,e,{echo:.08,keep:!0}),s=t===`metal`?2.6:.6;return{voice:o,drag:ne(n,o,o.loop(i,1.3),[E(320,.7)]),hiss:ne(n,o,o.loop(r,n.between(.95,1.1)),[E(1100,s),D(4200)]),grain:ne(n,o,o.loop(a,n.between(.8,1)),[E(2400,.7),D(5600)])}}},ae=class{kit;bus;trolley=null;constructor(e,t){this.kit=e,this.bus=t}update(e,t,n){if(!t){this.trolley?.voice.release(e,.04),this.trolley=null;return}this.trolley??=this.start(e);let{whine:r,overtone:o,rattle:s,humPitch:c,humGain:l}=this.trolley,u=Math.max(5,n)*41,d=a(n,3,18);r.frequency.set(u,e),r.gain.set(i(1.3,2.4,d),e),o.frequency.set(u*2.63,e),o.gain.set(i(.34,.9,d),e),s.gain.set(i(.34,.6,d),e),s.frequency.set(i(1700,2700,d),e),c.set(u*.5,e),l.set(i(.004,.009,d),e)}start(e){let{kit:t}=this,{white:n,grit:r}=t.buffers,i=t.voice(this.bus,e,{level:.72,echo:.14,pan:.04,keep:!0}),a=i.loop(n),o=i.drone(t.warmWave,200),s=t.context.createGain();o.connect(s).connect(i.input);let c=t.context.createBiquadFilter();c.type=`lowpass`,c.frequency.value=24;let l=t.context.createGain();return l.gain.value=3200,a.connect(c).connect(l).connect(o.detune),{voice:i,whine:ne(t,i,a,[E(360,9)]),overtone:ne(t,i,a,[E(950,14)]),rattle:ne(t,i,i.loop(r,.72),[E(2100,1.6)]),humPitch:new te(o.frequency,200,.06),humGain:new te(s.gain,0,.12)}}},oe=class{kit;bus;haze;traffic;tyres;time=0;nextEvent=9;constructor(e,t,n){this.kit=e,this.bus=t;let{air:r,rumble:i}=e.buffers,a=e.voice(t,n,{keep:!0}),o={smoothing:1.1};this.haze=ne(e,a,a.loop(i,.8),[D(300),O(60)],o),this.traffic=ne(e,a,a.loop(r,.85),[E(260,.7)],o),this.tyres=ne(e,a,a.loop(r,1.08),[E(950,.6),D(2600)],o)}update(e,t,n){this.time+=e;let r=n?1:.6,a=.5+.5*Math.sin(this.time*.19),o=.5+.5*Math.sin(this.time*.31+2);this.haze.gain.set(r*.024,t),this.traffic.gain.set(r*i(.015,.028,a),t),this.tyres.gain.set(r*i(.005,.012,o),t),this.time<this.nextEvent||(this.nextEvent=this.time+this.kit.between(16,38),this.kit.random()<.55?this.swifts(t):this.horn(t))}horn(e){let{kit:t}=this,n=t.voice(this.bus,e,{level:.006,pan:t.between(-.8,.8),echo:1.4}),r=t.between(.86,1.08),i=t.random()<.5?1:2;for(let e=0;e<i;e++)for(let i of[349,440]){let a=e*.42;n.tone({at:a,frequency:i*r,attack:.05,hold:.16,decay:.07,level:1,wave:t.warmWave})}}swifts(e){let{kit:t}=this,n=t.between(-.7,.7),r=2+Math.floor(t.random()*3),i=t.voice(this.bus,e,{level:.036,pan:n,echo:1.2}),a=0;for(let e=0;e<r;e++){let n=t.between(4300,5e3);i.noise({buffer:t.buffers.white,at:a,attack:.05,hold:.06,decay:.05,level:1-e*.2,filters:[E(n,26,n*.8,.16)]}),a+=t.between(.17,.34)}}},se=[{low:[50,57,64,66],high:[69,76],next:[1,2]},{low:[47,54,57,62],high:[69,73],next:[2,3]},{low:[43,50,57,59],high:[66,74],next:[0,3]},{low:[45,52,59,62],high:[69,76],next:[0,1]}],ce=e=>440*2**((e-69)/12),le=class{kit;lowBus;highBus;tone;level;highLevel;flow=0;time=0;chord=0;nextChord=.6;current=null;currentHigh=null;constructor(e,t){this.kit=e;let{context:n}=e,r=n.createBiquadFilter();r.type=`lowpass`,r.Q.value=.3;let i=n.createGain(),a=n.createGain();if(a.connect(r),r.connect(i).connect(t.dry),t.echo){let e=n.createGain();e.gain.value=.5,i.connect(e).connect(t.echo)}this.lowBus={dry:r,echo:null},this.highBus={dry:a,echo:null},this.tone=new te(r.frequency,500,.6),this.level=new te(i.gain,0,.9),this.highLevel=new te(a.gain,0,.9)}update(e,t,n,r){this.time+=e;let c=n?a(r,4,10.5):0;this.flow=s(this.flow,c,c>this.flow?.16:.45,e);let l=o(this.flow);this.level.set(n?i(.003,.0056,l):.003,t),this.tone.set(i(420,1500,l),t),this.highLevel.set(l*.6,t),this.time>=this.nextChord&&this.changeChord(t)}yieldToBells(e){this.current?.release(e,.35),this.currentHigh?.release(e,.35),this.current=this.currentHigh=null,this.chord=0,this.nextChord=this.time+6}changeChord(e){let{kit:t}=this,{low:n,high:r,next:i}=se[this.chord],a=t.between(9,12.5);this.current?.release(e,1.1),this.currentHigh?.release(e,.9),this.current=this.hold(this.lowBus,e,n,a),this.currentHigh=this.hold(this.highBus,e,r,a),this.chord=t.pick(i),this.nextChord=this.time+a}hold(e,t,n,r){let{kit:i}=this,a=i.voice(e,t,{keep:!0});for(let[e,t]of n.entries()){let n=e*i.between(.15,.5);for(let o of[-1,1])a.tone({at:n,frequency:ce(t),detune:o*i.between(1.5,3.5),pan:o*(.1+e*.13)*(e%2==0?1:-1),attack:i.between(1.8,3),hold:r+4,decay:1,level:(o<0?1.3:.5)/(1+e*.1),wave:i.warmWave})}return a}},ue=.6,de=class{moves;beds;signals;ui;volume;constructor(e,t,n){let r=e.createGain();r.gain.value=1.25;let i=e.createConvolver();i.buffer=t;let a=e.createGain();a.gain.value=.9;let o=e.createBiquadFilter();o.type=`highpass`,o.frequency.value=260,o.Q.value=.6,o.connect(i).connect(a).connect(r);let s=e.createBiquadFilter();s.type=`highpass`,s.frequency.value=32,s.Q.value=.7;let c=fe(e,{threshold:-16,knee:12,ratio:2.2,attack:.006,release:.16,makeUp:3.2}),l=fe(e,{threshold:-4,knee:1,ratio:20,attack:.001,release:.09,makeUp:2.1});this.volume=e.createGain(),this.volume.gain.value=0,r.connect(s).connect(c.input).connect(c.output).connect(l.input).connect(l.output).connect(this.volume).connect(n);let u=(t,n)=>{let i=e.createGain();if(i.gain.value=t,i.connect(r),!n)return{dry:i,echo:null};let a=e.createGain();return a.gain.value=t,a.connect(o),{dry:i,echo:a}};this.moves=u(1,!0),this.beds=u(1,!0),this.signals=u(1,!0),this.ui=u(1,!1)}setVolume(e,t,n=.03){this.volume.gain.setTargetAtTime(e**(1/ue),t,n)}};function fe(e,t){let n=e.createDynamicsCompressor();n.threshold.value=t.threshold,n.knee.value=t.knee,n.ratio.value=t.ratio,n.attack.value=t.attack,n.release.value=t.release;let r=e.createGain();return r.gain.value=10**(-t.makeUp/20),{input:n,output:r}}function pe(e,t,n,r,i){let a=Math.max(2,Math.round(r/.045));for(let o=0;o<a;o++)t.noise({buffer:e.buffers.air,at:n+r*(o+e.random()*.6)/a,attack:e.between(.012,.024),decay:e.between(.013,.026),level:i*e.between(.45,1)*(1-.5*o/a),filters:[E(e.between(1100,2300),.6),O(500)]})}function me(e,t,n){t.noise({buffer:e.buffers.air,at:n.at,attack:n.attack,decay:n.decay,level:n.level,filters:[E(n.from,.75,n.to,n.attack+n.decay)]})}function he(e,t,n,r,i){let a=e.vary(.09),o={at:n,attack:r*.24,decay:r*.24};t.noise({buffer:e.buffers.white,...o,level:i,filters:[E(980*a,2.6,760*a,r)]}).noise({buffer:e.buffers.white,...o,level:i*.5,filters:[E(2350*a,2.8)]})}function ge(e,t,n,r){t.tone({at:n,frequency:i(136,118,r)*e.vary(.05),to:i(70,50,r),glide:.026,attack:.004,decay:i(.024,.05,r),level:i(.14,.44,r)}).noise({buffer:e.buffers.rumble,at:n,attack:.004,decay:i(.02,.045,r),level:i(.2,.7,r),filters:[D(i(380,260,r))]})}function _e(e,t,n,r,i){let a=e.voice(t,n,{level:1.2*e.vary(.1),pan:e.between(-.07,.07),echo:.1}),o=e.vary(.07);j(e,a,r,{at:0,level:.6,pitch:o,effort:.55}),ee(e,a,r,{at:.008,level:i?1.25:.85,pitch:o,effort:.3}),me(e,a,{at:.015,attack:.055,decay:.055,from:520,to:1250,level:.42}),pe(e,a,.02,.13,.42),e.random()<.5&&he(e,a,.03*e.vary(.4),e.between(.11,.16),e.between(.12,.2))}function ve(e,t,n,r,o){let s=a(o,4,19),c=e.voice(t,n,{level:i(.78,1.5,s)*e.vary(.07),pan:e.between(-.08,.08),echo:i(.14,.26,s)}),l=e.between(.017,.036);j(e,c,r,{at:0,level:.95,pitch:.92*e.vary(.05),effort:i(.4,1,s)}),j(e,c,r,{at:l,level:.7,pitch:1.02*e.vary(.05),effort:.5}),ee(e,c,r,{at:l+.012,level:i(.7,1.2,s),pitch:.95,effort:i(.4,0,s)}),ge(e,c,.001,s),pe(e,c,.03,i(.08,.16,s),i(.25,.6,s)),r===`metal`&&c.hit({buffer:e.pick(e.buffers.deck),at:.003,rate:i(.86,.7,s),level:i(.22,.5,s),filters:[D(1100)]}),s>.6&&he(e,c,.05,.2,i(.1,.24,s))}function ye(e,t,n,r){let i=e.voice(t,n,{level:.85*e.vary(.1),pan:e.between(-.08,.08),echo:.12});j(e,i,r,{at:0,level:.55,pitch:.85,effort:.3}),i.noise({buffer:e.buffers.grit,attack:.018,hold:.03,decay:.055,level:1.15,filters:[E(2900,.6,1700,.09)]}).noise({buffer:e.buffers.white,attack:.022,decay:.05,level:.2,filters:[E(1900,.6,1150,.08)]}),pe(e,i,.01,.12,.45)}function be(e,t,n){let r=e.voice(t,n,{level:e.vary(.12),echo:.1});r.noise({buffer:e.buffers.grit,attack:.02,decay:.045,level:.85,filters:[E(2300,.7,1300,.06)]}),pe(e,r,.03,.12,.3)}function xe(e,t,n,r){let i=e.voice(t,n,{level:.7*e.vary(.1),pan:r*.4,echo:.05});i.noise({buffer:e.buffers.white,attack:.002,decay:.011,level:.6,filters:[E(820,.9)]}).noise({buffer:e.buffers.grit,at:.01,attack:.03,hold:.05,decay:.08,level:.6,filters:[E(3300,.8,2300,.15)]}),pe(e,i,0,.1,.25)}function Se(e,t,n,r){let i=e.voice(t,n,{level:e.vary(.08),pan:r*.28,echo:.12}),a=1.1*e.vary(.05);j(e,i,`concrete`,{at:0,level:.95,pitch:a,effort:.95}),ee(e,i,`concrete`,{at:.01,level:1.3,pitch:a,effort:.2}),me(e,i,{at:.02,attack:.06,decay:.07,from:480,to:1350,level:.55}),pe(e,i,.02,.15,.5),he(e,i,.02,e.between(.12,.17),e.between(.16,.22))}function Ce(e,t,n,r){let{white:i,deck:a}=e.buffers,o=e.vary(.08);t.noise({buffer:i,at:n,attack:.001,decay:.0085,level:.95*r,filters:[E(1050*o,.9)]}).noise({buffer:i,at:n,attack:8e-4,decay:.004,level:.3*r,filters:[E(2900*o,.8)]}).tone({at:n,frequency:205*o,to:120,glide:.015,attack:.002,decay:.018,level:.22*r}).hit({buffer:e.pick(a),at:n+.001,rate:1.12*o,level:.24*r,filters:[D(1500)]})}function we(e,t,n,r){let i=e.voice(t,n,{level:e.vary(.08),pan:e.between(-.16,.16),echo:.14});ee(e,i,`concrete`,{at:0,level:.7,pitch:1,effort:.4});let a=Math.min(.09,r*.22);Ce(e,i,a,1),me(e,i,{at:a,attack:r*.3,decay:r*.2,from:480,to:1050,level:.42}),pe(e,i,a+.03,r*.6,.5),e.random()<.6&&he(e,i,a+.02,.13,.14)}function Te(e,t,n,r,i){let a=e.voice(t,n,{level:e.vary(.08),echo:.12});Ce(e,a,0,.62),Ce(e,a,e.between(.022,.04),.48),a.noise({buffer:e.buffers.grit,at:.03,attack:.04,hold:r*.3,decay:r*.16,level:i?.45:.75,filters:[E(1900,.7,2600,r*.6)]}),pe(e,a,.03,r*.8,i?.4:.6),i||he(e,a,.05,.24,.2),j(e,a,`concrete`,{at:r*.88,level:.5,pitch:.95,effort:.3})}function N(e,t,n){let{clank:r,cable:i,white:a}=e.buffers,o=e.voice(t,n,{level:e.vary(.06),pan:.05,echo:.2});o.hit({buffer:e.pick(r),rate:.92,level:.26,filters:[D(5200)]}).hit({buffer:e.pick(r),at:.041*e.vary(.15),rate:1.16,level:.2,filters:[D(6e3)]}).noise({buffer:a,attack:8e-4,decay:.005,level:.5,filters:[E(2300,.8)]}).hit({buffer:i,at:.03,rate:1.25,level:.13,filters:[D(900),O(120)]}),ge(e,o,.03,.12),pe(e,o,.02,.14,.45)}function Ee(e,t,n){let{clank:r,cable:i}=e.buffers,a=e.voice(t,n,{level:e.vary(.06),echo:.24});a.hit({buffer:e.pick(r),rate:1.08,level:.2,filters:[D(5e3)]}).hit({buffer:i,at:.012,rate:.95,level:.2,filters:[D(1100,380,.2),O(110)]}),me(e,a,{at:.01,attack:.05,decay:.08,from:900,to:480,level:.4}),pe(e,a,.02,.14,.45)}var et=d/2,tt=9/8,P=5/4,nt=1.5,rt=5/3;function it(e,t,n,r,i){t.hit({buffer:e.buffers.chime,at:n,rate:r/f,level:i,filters:[D(6500)]}).noise({buffer:e.buffers.white,at:n,attack:.001,decay:.005,level:i*.35,filters:[E(r*2,1)]})}function at(e,t,n){let r=e.voice(t,n,{echo:.4});it(e,r,0,f/2,.082),it(e,r,.13,f/2*nt,.095),r.hit({buffer:e.buffers.bell,at:.13,rate:1,level:.04,filters:[D(900)]})}var ot=1.55;function st(e,t,n,r){let{bell:i,white:a}=e.buffers,o=e.voice(t,n,{echo:.32,keep:!0});for(let[e,t]of[.36,.27,.22].entries()){let n=e*ot;o.hit({buffer:i,at:n,rate:1,level:t,filters:[D(4800,1700,.9)]}).hit({buffer:i,at:n+.004,rate:.5,level:t*.42,filters:[D(700)]}).noise({buffer:a,at:n,attack:.001,decay:.012,level:t*.5,filters:[E(1500,.8)]})}let s=e.voice(t,n,{level:.75,pan:.22,echo:.8,keep:!0});for(let e=3;e<12;e++)s.hit({buffer:i,at:e*ot,rate:1,level:.1*.8**(e-3),filters:[D(1500-e*70)]});let c=e.voice(t,n,{level:.052,echo:.35,keep:!0}),l=[[et,0],[et*nt,-.35],[et*2,.35],[et*2*P,-.2],[et*2*nt,.25],[et*4*tt,0]];for(let[t,[n,r]]of l.entries()){let i={at:.05+t*.045,attack:.5,hold:1.1,decay:.95,wave:e.warmWave,frequency:n};c.tone({...i,pan:r,level:1.3-t*.13}),c.tone({...i,detune:6,pan:-r,level:.5-t*.05})}let u=[o,s,c];return r&&u.push(ct(e,t,n+.3)),u}function ct(e,t,n){let r=e.voice(t,n,{level:.75,echo:.6,keep:!0}),i=[1,P,nt,rt,2,2*tt,2*P];for(let[t,n]of i.entries())it(e,r,t*.085+e.random()*.012,f*n,.085+.012*t);for(let[t,n]of[2*nt,2*tt,2*P,2].entries())it(e,r,.95+t*.21+e.random()*.06,f*n,.055-t*.008);return r}function lt(e,t,n){let{air:r,rumble:i}=e.buffers;e.voice(t,n,{level:.72,echo:.3}).noise({buffer:r,attack:.16,hold:.06,decay:.12,level:1.15,filters:[E(1500,.6,330,.26)]}).noise({buffer:r,attack:.22,decay:.09,level:.3,filters:[E(3400,.8,1500,.2)]}).noise({buffer:i,at:.08,attack:.2,decay:.13,level:.75,filters:[D(180)]}).tone({frequency:et,to:et/2,glide:.3,attack:.18,decay:.12,level:.09})}function ut(e,t,n){let{air:r}=e.buffers,i=e.voice(t,n,{echo:.45}),a={attack:.3,decay:.035};return i.noise({buffer:r,...a,level:.42,filters:[E(600,.7,2600,.3),O(250)]}).tone({...a,frequency:et*2,wave:e.warmWave,level:.06,pan:-.3}).tone({...a,frequency:et*3,wave:e.warmWave,level:.05,pan:.3}).tone({...a,frequency:et*4*tt,wave:e.warmWave,level:.022}),it(e,i,.3,f/2,.045),i}function dt(e,t,n){e.voice(t,n).noise({buffer:e.buffers.white,attack:6e-4,decay:.0024,level:.42,filters:[E(2500*e.vary(.04),1)]}).tone({frequency:1180,to:760,glide:.006,attack:.001,decay:.007,level:.1}).tone({frequency:250,attack:.002,decay:.008,level:.07})}function ft(e,t,n){e.voice(t,n).noise({buffer:e.buffers.white,attack:.001,decay:.0026,level:.42,filters:[E(3300*e.vary(.05),1.2)]})}var pt=20,mt=class{context;buffers;warmWave;random;voices=[];lastPick=new Map;constructor(e,t,n=12){this.context=e,this.buffers=t,this.random=u(n);let r=[0,1,.34,.2,.075,.05,.02,.012];this.warmWave=e.createPeriodicWave(new Float32Array(r.length),new Float32Array(r))}voice(e,t,n){let r=new k(this,e,t,n);return r.keep||this.makeRoom(t),this.voices.push(r),r}sweep(){let e=this.context.currentTime,t=0;for(let n of this.voices)n.end<e?n.disconnect():this.voices[t++]=n;this.voices.length=t}vary(e){return 1+(this.random()*2-1)*e}between(e,t){return e+(t-e)*this.random()}pick(e){let t=this.lastPick.get(e),n=Math.floor(this.random()*(t===void 0?e.length:e.length-1));return t!==void 0&&n>=t&&n++,this.lastPick.set(e,n),e[n]}makeRoom(e){let t=0,n;for(let r of this.voices)r.keep||r.released||r.end<=e||(n??=r,t++);t>=pt&&n?.release(e,.004)}},ht=.1,gt=class{mixer;kit;wind;slide;trolley;city;music;surface=`concrete`;wallSide=1;lastLanding=-1;playing=!1;finale=[];respawnSwell=null;constructor(e,t,n=e.destination){let r=e.currentTime;this.kit=new mt(e,t),this.mixer=new de(e,t.space,n);let{beds:i}=this.mixer;this.wind=new re(this.kit,i,r),this.slide=new ie(this.kit,i),this.trolley=new ae(this.kit,i),this.city=new oe(this.kit,i,r),this.music=new le(this.kit,i)}update(e,t,n){let{playing:r,state:i,speed:a,verticalSpeed:o}=n;r&&!this.playing&&this.endFinale(t),this.playing=r,this.wind.update(e,t,r,a,o),this.slide.update(t,r&&i===`slide`,a,this.surface),this.trolley.update(t,r&&i===`zip`,Math.hypot(a,o)),this.city.update(e,t,r),this.music.update(e,t,r,a),this.kit.sweep()}handleEvent(e,t){let{kit:n}=this,{moves:r}=this.mixer;switch(e.type){case`footstep`:if(e.wall||(this.surface=e.surface),t-this.lastLanding<ht)break;A(n,r,t,{...e,wall:e.wall?this.wallSide:0});break;case`jump`:_e(n,r,t,this.surface,e.fromSlide);break;case`land`:this.surface=e.surface,this.lastLanding=t,ve(n,r,t,e.surface,e.impact);break;case`slideStart`:ye(n,r,t,this.surface);break;case`slideEnd`:be(n,r,t);break;case`wallRunStart`:this.wallSide=e.side,xe(n,r,t,e.side);break;case`wallJump`:Se(n,r,t,e.side);break;case`vault`:we(n,r,t,e.duration);break;case`mantle`:Te(n,r,t,e.duration,e.quick);break;case`zipStart`:N(n,r,t);break;case`zipEnd`:Ee(n,r,t)}}checkpoint(e){at(this.kit,this.mixer.signals,e)}finish(e,t){this.endFinale(e),this.music.yieldToBells(e),this.finale=st(this.kit,this.mixer.signals,e,t)}fall(e){lt(this.kit,this.mixer.signals,e)}respawn(e){this.respawnSwell?.release(e,.02),this.respawnSwell=ut(this.kit,this.mixer.signals,e)}uiClick(e){dt(this.kit,this.mixer.ui,e)}uiHover(e){ft(this.kit,this.mixer.ui,e)}endFinale(e){for(let t of this.finale)t.release(e,.16);this.finale.length=0}},_t=.004,vt=.6,yt=class{context=null;soundscape=null;buffers=null;unavailable=!1;volume=.7;startDeadline=0;hideTimer=0;prepare(){if(!(this.unavailable||this.buffers))try{this.buffers=m()}catch(e){this.fail(e)}}unlock(){if(!this.unavailable)try{this.context||this.open(),this.wake()}catch(e){this.fail(e)}}setVolume(e){this.volume=e,this.play((t,n)=>t.mixer.setVolume(e,n))}handleEvent(e){this.play((t,n)=>t.handleEvent(e,n))}update(e,t){let{context:n,soundscape:r}=this;if(n&&r&&n.state===`running`)try{r.update(e,n.currentTime,t)}catch(e){this.fail(e)}}checkpoint(){this.play((e,t)=>e.checkpoint(t))}finish(e){this.play((t,n)=>t.finish(n,e))}fall(){this.play((e,t)=>e.fall(t))}respawn(){this.play((e,t)=>e.respawn(t))}uiClick(){this.play((e,t)=>e.uiClick(t))}uiHover(){this.play((e,t)=>e.uiHover(t))}dispose(){this.unavailable=!0,this.close()}open(){this.prepare(),this.buffers&&(this.context=new AudioContext({latencyHint:`interactive`,sampleRate:p}),this.soundscape=new gt(this.context,this.buffers),this.soundscape.mixer.setVolume(this.volume,this.context.currentTime,.25),document.addEventListener(`visibilitychange`,this.onVisibilityChange))}wake(){let{context:e}=this;e&&e.state!==`running`&&!document.hidden&&(this.startDeadline=performance.now()+vt*1e3,e.resume().catch(()=>{}))}play(e){let{context:t,soundscape:n}=this;if(t&&n&&!(t.state!==`running`&&performance.now()>this.startDeadline))try{e(n,t.currentTime+_t)}catch(e){this.fail(e)}}onVisibilityChange=()=>{let{context:e,soundscape:t}=this;e&&t&&(window.clearTimeout(this.hideTimer),document.hidden?(t.mixer.setVolume(0,e.currentTime),this.hideTimer=window.setTimeout(()=>void e.suspend().catch(()=>{}),200)):(this.wake(),t.mixer.setVolume(this.volume,e.currentTime,.25)))};fail(e){console.warn(`Sound is switched off:`,e),this.unavailable=!0,this.close()}close(){window.clearTimeout(this.hideTimer),document.removeEventListener(`visibilitychange`,this.onVisibilityChange),this.context?.close().catch(()=>{}),this.context=null,this.soundscape=null}};function bt(){return{forward:0,strafe:0,sprint:!1,jumpHeld:!1,jumpPressed:!1,crouchHeld:!1,crouchPressed:!1,interactHeld:!1,interactPressed:!1,yaw:0,pitch:0}}var xt=.0021,St=Math.PI/2*.985,Ct=500,wt=10,Tt=new Set([`KeyW`,`KeyA`,`KeyS`,`KeyD`,`KeyC`,`KeyE`,`KeyR`,`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`ShiftLeft`,`ShiftRight`,`ControlLeft`,`ControlRight`,`Space`]),Et=e=>/^(F\d+|Escape)$/.test(e),en=class{element;yaw=0;pitch=0;sensitivity=1;invertY=!1;active=!1;onLockChange=()=>{};onRestart=()=>{};held=new Set;pressed=new Set;move=bt();skipMoves=0;lastMoveSize=0;constructor(e){this.element=e,window.addEventListener(`keydown`,this.onKeyDown),window.addEventListener(`keyup`,this.onKeyUp),window.addEventListener(`blur`,this.clear),window.addEventListener(`wheel`,this.swallow,{passive:!1}),window.addEventListener(`contextmenu`,this.swallow),window.addEventListener(`mousedown`,this.onMouseButton),window.addEventListener(`mouseup`,this.onMouseButton),document.addEventListener(`mousemove`,this.onMouseMove),document.addEventListener(`pointerlockchange`,this.onPointerLockChange)}get locked(){return document.pointerLockElement===this.element}async lock(){return this.locked||await this.requestLock({unadjustedMovement:!0})||await this.requestLock()}requestLock(e){return new Promise(t=>{let n=()=>{document.removeEventListener(`pointerlockchange`,n),document.removeEventListener(`pointerlockerror`,n),t(this.locked)};document.addEventListener(`pointerlockchange`,n),document.addEventListener(`pointerlockerror`,n);try{this.element.requestPointerLock(e)?.then(n,n)}catch{n()}})}unlock(){this.locked&&document.exitPointerLock()}setLook(e,t=0){this.yaw=e,this.pitch=t}clear=()=>{this.held.clear(),this.pressed.clear()};clearPresses(){this.pressed.clear()}sample(){let e=this.move,t=(...e)=>e.some(e=>this.held.has(e)),n=(...e)=>e.some(e=>this.pressed.has(e));return e.forward=+!!t(`KeyW`,`ArrowUp`)-!!t(`KeyS`,`ArrowDown`),e.strafe=+!!t(`KeyD`,`ArrowRight`)-!!t(`KeyA`,`ArrowLeft`),e.sprint=t(`ShiftLeft`,`ShiftRight`),e.jumpHeld=t(`Space`),e.jumpPressed=n(`Space`),e.crouchHeld=t(`ControlLeft`,`ControlRight`,`KeyC`),e.crouchPressed=n(`ControlLeft`,`ControlRight`,`KeyC`),e.interactHeld=t(`KeyE`),e.interactPressed=n(`KeyE`),e.yaw=this.yaw,e.pitch=this.pitch,this.pressed.clear(),e}onKeyDown=e=>{!this.active||e.metaKey||Et(e.code)||(e.preventDefault(),this.dropStaleModifiers(e),Tt.has(e.code)&&(this.held.add(e.code),e.repeat||(this.pressed.add(e.code),e.code===`KeyR`&&this.onRestart())))};onKeyUp=e=>{e.code.startsWith(`Meta`)&&this.clear(),this.held.delete(e.code),this.dropStaleModifiers(e),this.active&&this.swallow(e)};dropStaleModifiers(e){e.shiftKey||(this.held.delete(`ShiftLeft`),this.held.delete(`ShiftRight`)),e.ctrlKey||(this.held.delete(`ControlLeft`),this.held.delete(`ControlRight`))}swallow=e=>{this.active&&e.preventDefault()};onMouseButton=e=>{e.button>=3&&this.swallow(e)};onMouseMove=e=>{if(!this.active||!this.locked)return;if(this.skipMoves>0){this.skipMoves--;return}let t=Math.hypot(e.movementX,e.movementY),r=t>Ct&&t>wt*(this.lastMoveSize+20);if(this.lastMoveSize=t,r)return;let i=xt*this.sensitivity;this.yaw-=e.movementX*i,this.pitch-=e.movementY*i*(this.invertY?-1:1),this.pitch=n(this.pitch,-St,St)};onPointerLockChange=()=>{this.skipMoves=1,this.lastMoveSize=0,this.locked||this.clear(),this.onLockChange(this.locked)};dispose(){window.removeEventListener(`keydown`,this.onKeyDown),window.removeEventListener(`keyup`,this.onKeyUp),window.removeEventListener(`blur`,this.clear),window.removeEventListener(`wheel`,this.swallow),window.removeEventListener(`contextmenu`,this.swallow),window.removeEventListener(`mousedown`,this.onMouseButton),window.removeEventListener(`mouseup`,this.onMouseButton),document.removeEventListener(`mousemove`,this.onMouseMove),document.removeEventListener(`pointerlockchange`,this.onPointerLockChange)}},tn=class{frequency;damping;value=0;velocity=0;constructor(e,t=1){this.frequency=e,this.damping=t}update(e,t=0,n=this.frequency){let r=this.value-t,i=Math.exp(-this.damping*n*e);if(this.damping>=1){let a=this.velocity+n*r;return this.value=t+(r+a*e)*i,this.velocity=(this.velocity-n*a*e)*i,this.value}let a=this.damping*n,o=n*Math.sqrt(1-this.damping*this.damping),s=Math.cos(o*e),c=Math.sin(o*e)/o,l=this.velocity;return this.value=t+(r*s+(l+a*r)*c)*i,this.velocity=(l*s-(a*l+n*n*r)*c)*i,this.value}kick(e){this.velocity+=e*this.frequency*Math.E}reset(e=0){this.value=e,this.velocity=0}},F={fixedStep:1/120,body:{radius:.35,standHeight:1.8,slideHeight:.95,eyeStand:1.66,eyeSlide:.72,stepHeight:.42,airStepHeight:.34},slip:{minSpeed:3,maxShift:.3,speed:3.6,lookAhead:.1},ground:{runSpeed:5.6,sprintSpeed:9.4,crouchSpeed:3,strafeFactor:.82,backFactor:.62,accelLow:46,accelHigh:6.5,accelKnee:6.2,brake:42,stopFriction:34,overspeedFriction:3.2,turnRateLow:22,turnRateHigh:7.5,scrapeFree:.72},air:{gravityUp:23,gravityDown:28,jumpCutGravity:62,terminalSpeed:48,steerAccel:15,steerSpeedCap:6.2},jump:{speed:8.1,coyoteTime:.13,bufferTime:.16,rampCarry:.85},land:{softImpact:11.5,hardImpact:21,maxScrub:.45},slide:{minEntrySpeed:4.6,boost:1.3,boostCap:11.6,boostCooldown:1.1,frictionStart:1.6,frictionEnd:8.5,frictionRamp:1.1,endSpeed:3.6,tunnelSpeed:5.2,minDuration:.32,steerRate:2.1,bufferTime:.22},wallRun:{minSpeed:4.8,minAirTime:.06,reachToward:1.45,reachParallel:1.3,guideReach:2.7,guideSpeed:5,guideAccel:40,guideSlope:.6,minWallAbove:1.5,maxApproach:.77,minLookAlong:.6,speed:9.6,accel:9,entryLift:2.7,caughtFall:6,maxFall:13,gravity:5.4,maxDuration:1.65,chainDurationFactor:.86,chainLiftFactor:.8,maxChain:4,jumpUp:7.7,chainJumpFactor:.6,jumpAway:4.6,jumpLookBlend:.55,coyoteTime:.2,regrabDelay:.22},vault:{minHeight:.43,maxHeight:1.4,maxDepth:2.4,lookAhead:.13,minFacing:.5,baseReach:.75,bufferTime:.42,minSpeed:6.6,exitBoost:.5,clearHeight:1.05,riseTimeBase:.07,riseTimePerMetre:.09,maxDrop:7,shifts:[0,.25,-.25,.5,-.5]},stumble:{maxHeight:.62,keep:.55,minSpeed:3.2,maxDrop:1},mantle:{minRise:.34,maxRise:2.2,maxRiseUnjumped:1.1,reach:.42,inset:.2,quickRise:1.05,quickDuration:.2,fullDuration:.42,quickKeep:.92,fullKeep:.7,minExitSpeed:4.6,minAirTime:.02,maxFall:24,minDriftSpeed:1.5},zip:{grabSideways:2.6,grabHeight:1.3,hang:2.12,accel:7.5,minSpeed:7,maxSpeed:17.5,regrabDelay:.6,exitKeep:.72,holdTime:.4,maxDrop:14}},nn=F.body.radius,rn=F.wallRun.reachToward+.3,an=.3,on=1.4,sn=20,cn=10,ln=class{world;ziplines;constructor(e,t){this.world=e,this.ziplines=t}findSlip(e,t,n,r,i){let{radius:a,standHeight:o}=F.body,s=e.y+i,c=Math.max(.2,o-i),l=i=>{for(let o=1;o<=3;o++){let l=r*o/3;if(this.world.overlaps(e.x+t*l-n*i,s,e.z+n*l+t*i,a,c))return!1}return!0};if(l(0))return 0;for(let e=.06;e<=F.slip.maxShift;e+=.06){if(l(e))return e;if(l(-e))return-e}return 0}findWall(e,t,n){let{reachToward:r,guideReach:i}=F.wallRun,a=null;for(let o of[1,-1]){let s=-n*o,c=t*o;for(let o of[0,.7,1.6]){let l=Math.hypot(1,o),u=(s+t*o)/l,d=(c+n*o)/l,f=this.world.raycast(e.x,e.y+1.1,e.z,u,0,d,i*l);if(!f||f.ny!==0||!f.collider.wallRun)continue;let p=f.collider;if(p.y1<e.y+F.wallRun.minWallAbove||p.y0>e.y+.5)continue;let m=f.nx,h=f.nz,g=Math.abs((e.x-f.x)*m+(e.z-f.z)*h);g>(p.guide?i:r)||a&&g>=a.distance||t*m+n*h>.35||this.followWall(e,m,h,g+.3)&&(a={collider:p,nx:m,nz:h,distance:g})}}return a}followWall(e,t,n,r=rn){let i=this.world.raycast(e.x,e.y+.9,e.z,-t,0,-n,r);return!i||i.ny!==0||!i.collider.wallRun||i.nx*t+i.nz*n<.94||i.collider.y1<e.y+1?null:{collider:i.collider,nx:i.nx,nz:i.nz,distance:i.distance}}obstacleAhead(e,t,n){let r=nn+.5,i=this.world.raycast(e.x,e.y+an,e.z,t,0,n,r);if(i){let r=i.collider.y1-e.y;return!i.collider.climb||i.collider.shape!==`box`?null:r<=F.vault.maxHeight?this.findVault(e,t,n,0,F.vault.minSpeed)?r<=F.stumble.maxHeight?`hop`:`vault`:null:r<=F.mantle.maxRise+1?`climb`:null}let a=this.world.raycast(e.x,e.y+on,e.z,t,0,n,r);return a&&a.collider.y0>e.y+F.body.slideHeight?`slide`:null}findVault(e,t,n,r,i){let a=nn+F.vault.baseReach+r*F.vault.lookAhead,o=this.world.raycast(e.x,e.y+.3,e.z,t,0,n,a)!==null;for(let a of F.vault.shifts){if(!o&&Math.abs(a)>nn)break;let s=this.planVault(e,t,n,r,i,a);if(s)return s}return null}planVault(e,t,n,r,i,a){let o=F.vault,s=e.x-n*a,c=e.z+t*a,l=nn+o.baseReach+r*o.lookAhead,u=1/0,d=1,f=null;for(let r of[.3,.7,1.15]){let i=this.world.raycast(s,e.y+r,c,t,0,n,l);if(!i||i.distance>=u)continue;let a=-(t*i.nx+n*i.nz);i.ny!==0||a<o.minFacing||(u=i.distance,d=a,f=i.collider)}if(!f||!f.climb||f.shape!==`box`)return null;let p=f.y1,m=p-e.y;if(m<o.minHeight||m>o.maxHeight)return null;let h=-1;for(let r=u;r<=u+o.maxDepth+.6;r+=.1)if(!this.world.supportBelow(s+t*r,c+n*r,.12,p+.3,e.y+F.body.stepHeight)&&r>u+.15){h=r;break}let g=h<0;g&&(h=u+nn+.55);let _=g?h:h+(nn+.12)/d,v=Math.max(.1,u-.1/d),y=Math.max(v/i,o.riseTimeBase+o.riseTimePerMetre*m),b={start:{x:e.x,y:e.y,z:e.z},dirX:t,dirZ:n,farEdge:h,length:_,topY:p,endY:g?p:p-.04,shift:a,entrySpeed:r,speed:i,riseEnd:v,riseTime:y,duration:y+(_-v)/i,onto:g};for(let r=0;r<=sn;r++){let i=dn(b,b.duration*r/sn),a=e.x+t*i.distance-n*i.side,s=e.z+n*i.distance+t*i.side,c=r===sn?.01:.06;if(this.world.overlaps(a,i.y+.06,s,nn-c,o.clearHeight))return null}let x={x:s+t*_,y:b.endY,z:c+n*_};return g||this.hasLanding(x,o.maxDrop)?b:null}hasLanding(e,t){return this.world.supportBelow(e.x,e.z,nn,e.y,e.y-t)!==null}findLedge(e,t,r,i,a){let o=F.mantle,s=nn+o.reach,c=null,l=[...this.world.near(e.x,e.z,s)];for(let u of l){if(!u.climb||u.shape!==`box`)continue;let l=u.y1-e.y;if(l<o.minRise||l>a||u.y0>e.y+i)continue;let d=e.x-u.x,f=e.z-u.z,p=d*u.cos-f*u.sin,m=d*u.sin+f*u.cos,h=n(p,-u.hw,u.hw),g=n(m,-u.hd,u.hd),_=h-p,v=g-m,y=Math.hypot(_,v);if(y>s||y<1e-4)continue;let b=(_*u.cos+v*u.sin)/y,x=(-_*u.sin+v*u.cos)/y;if(b*t+x*r<.55||c&&u.y1>=c.end.y)continue;let S=y+o.inset,C=Math.max(0,y-nn),w={start:{x:e.x,y:e.y,z:e.z},end:{x:e.x+b*S,y:u.y1,z:e.z+x*S},rise:l,dirX:b,dirZ:x,gap:C,reach:S,approach:C};!this.isMantleFree(w)&&(w.approach=0,!this.isMantleFree(w))||(c=w)}return c}isMantleFree(e){for(let t=0;t<=cn;t++){let n=mn(e,t/cn,0),r=e.start.x+e.dirX*n.distance,i=e.start.z+e.dirZ*n.distance;if(this.world.overlaps(r,e.start.y+n.height+.05,i,nn-.05,F.body.slideHeight))return!1}return!0}findZipline(e){let t=e.x,n=e.y+F.zip.hang,r=e.z;for(let e of this.ziplines){let i=e.to.x-e.from.x,a=e.to.y-e.from.y,o=e.to.z-e.from.z,s=Math.hypot(i,a,o),c=((t-e.from.x)*i+(n-e.from.y)*a+(r-e.from.z)*o)/s;if(c<.2||c>s*.85)continue;let l=c/s,u=t-(e.from.x+i*l),d=n-(e.from.y+a*l),f=r-(e.from.z+o*l);if(Math.hypot(Math.hypot(u,f)/F.zip.grabSideways,d/F.zip.grabHeight)<=1)return{line:e,along:c,length:s}}return null}},un={distance:0,side:0,y:0};function dn(e,t){let n=un,i=e.topY+.04;if(t<e.riseTime){let r=t/e.riseTime,a=Math.min(3,e.entrySpeed*e.riseTime/e.riseEnd),s=e.speed*e.riseTime/e.riseEnd;return n.distance=e.riseEnd*(s<=3?r*r*(3-2*r)+a*r*(1-r)*(1-r)-s*r*r*(1-r):r**+s),n.side=e.shift*o(r),n.y=e.start.y+(i-e.start.y)*Math.sin(r*Math.PI/2),n}n.distance=Math.min(e.length,e.riseEnd+(t-e.riseTime)*e.speed),n.side=e.shift;let a=r((n.distance-e.farEdge)/Math.max(1e-6,e.length-e.farEdge));return n.y=i+(e.endY-i)*a*a,n}var fn={distance:0,height:0},pn=.68;function mn(e,t,n){let i=fn,o=r(t/pn),s=Math.min(n*pn,e.rise*1.5);return i.height=e.rise*o*o*(3-2*o)+s*o*(1-o)*(1-o),i.distance=e.approach*Math.sin(r(t/.45)*(Math.PI/2))+(e.reach-e.approach)*a(t,.5,1)**1.5,i}var hn=8,gn=4096;function _n(e,t){if(e.shape===`box`)return e.y1;let n=(e.hd-t)/(2*e.hd);return e.yLow+(e.y1-e.yLow)*(n<0?0:n>1?1:n)}var vn=class{colliders;cells=new Map;stamps;stamp=0;found=[];rayHit={};supportHit={};constructor(e){this.colliders=e,this.stamps=new Int32Array(e.length),e.forEach((e,t)=>{if(e.id!==t)throw Error(`Collider id ${e.id} does not match its index ${t}`);let n=Math.abs(e.cos)*e.hw+Math.abs(e.sin)*e.hd,r=Math.abs(e.sin)*e.hw+Math.abs(e.cos)*e.hd;this.forEachCell(e.x-n,e.x+n,e.z-r,e.z+r,t=>{let n=this.cells.get(t);n?n.push(e):this.cells.set(t,[e])})})}forEachCell(e,t,n,r,i){let a=Math.floor(e/hn),o=Math.floor(t/hn),s=Math.floor(n/hn),c=Math.floor(r/hn);for(let e=a;e<=o;e++)for(let t=s;t<=c;t++)i((e+gn)*gn*2+(t+gn))}gather(e,t,n,r){let i=this.found;i.length=0;let a=++this.stamp,o=Math.floor(e/hn),s=Math.floor(t/hn),c=Math.floor(n/hn),l=Math.floor(r/hn);for(let e=o;e<=s;e++)for(let t=c;t<=l;t++){let n=this.cells.get((e+gn)*gn*2+(t+gn));if(n)for(let e of n)this.stamps[e.id]!==a&&(this.stamps[e.id]=a,i.push(e))}return i}near(e,t,n){return this.gather(e-n,e+n,t-n,t+n)}overlaps(e,t,n,r,i){let a=.01,o=r-a;for(let s of this.near(e,n,r)){if(t+i-a<=s.y0||t+a>=s.y1)continue;let r=e-s.x,c=n-s.z,l=r*s.cos-c*s.sin,u=r*s.sin+c*s.cos,d=l<-s.hw?-s.hw:l>s.hw?s.hw:l,f=u<-s.hd?-s.hd:u>s.hd?s.hd:u,p=l-d,m=u-f;if(!(p*p+m*m>=o*o)&&!(s.shape===`ramp`&&t+a>=_n(s,f)))return!0}return!1}supportBelow(e,t,n,r,i,a=0){let o=null,s=-1/0;for(let c of this.near(e,t,n)){let l=e-c.x,u=t-c.z,d=l*c.cos-u*c.sin,f=l*c.sin+u*c.cos,p=d<-c.hw?-c.hw:d>c.hw?c.hw:d,m=f<-c.hd?-c.hd:f>c.hd?c.hd:f,h=d-p,g=f-m;if(h*h+g*g>=n*n)continue;let _=_n(c,m);_>(c.shape===`ramp`?r+a:r)||_<i||_<=s||(o=c,s=_)}if(!o)return null;let c=this.supportHit;if(c.y=s,c.collider=o,c.slopeX=0,c.slopeZ=0,o.shape===`ramp`){let e=(o.y1-o.yLow)/(2*o.hd);c.slopeX=-o.sin*e,c.slopeZ=-o.cos*e}return c}ceilingAbove(e,t,n,r,i){let a=1/0;for(let o of this.near(e,t,n)){if(o.y0<r||o.y0>i||o.y0>=a)continue;let s=e-o.x,c=t-o.z,l=s*o.cos-c*o.sin,u=s*o.sin+c*o.cos,d=l<-o.hw?l+o.hw:l>o.hw?l-o.hw:0,f=u<-o.hd?u+o.hd:u>o.hd?u-o.hd:0;d*d+f*f>=n*n||(a=o.y0)}return a}raycast(e,t,n,r,i,a,o){let s=e+r*o,c=n+a*o,l=this.gather(Math.min(e,s),Math.max(e,s),Math.min(n,c),Math.max(n,c)),u=o,d=-1,f=0,p=null;for(let o of l){let s=e-o.x,c=n-o.z,l=s*o.cos-c*o.sin,m=s*o.sin+c*o.cos,h=r*o.cos-a*o.sin,g=r*o.sin+a*o.cos,_=0,v=u,y=-1,b=0;for(let e=0;e<3;e++){let n=e===0?l:e===1?t:m,r=e===0?h:e===1?i:g,a=e===0?-o.hw:e===1?o.y0:-o.hd,s=e===0?o.hw:e===1?o.y1:o.hd;if(Math.abs(r)<1e-9){if(n<a||n>s){_=1/0;break}continue}let c=1/r,u=((r>0?a:s)-n)*c,d=((r>0?s:a)-n)*c;if(u>_&&(_=u,y=e,b=r>0?-1:1),d<v&&(v=d),_>v)break}y===-1||_>v||_>=u||(u=_,d=y,f=b,p=o)}if(!p)return null;let m=this.rayHit;return m.distance=u,m.x=e+r*u,m.y=t+i*u,m.z=n+a*u,m.nx=d===0?p.cos*f:d===2?p.sin*f:0,m.ny=d===1?f:0,m.nz=d===0?-p.sin*f:d===2?p.cos*f:0,m.collider=p,m}},{radius:yn}=F.body,bn=yn-.03,xn=.12,Sn=.001,Cn=.06,wn=class{world;position={x:0,y:0,z:0};velocity={x:0,y:0,z:0};height=F.body.standHeight;grounded=!1;groundSurface=`concrete`;groundRise=0;groundSlopeX=0;groundSlopeZ=0;hitWall=!1;wallNormalX=0;wallNormalZ=0;landingSpeed=0;stepOffset=0;nearby=[];constructor(e){this.world=e}get horizontalSpeed(){return Math.hypot(this.velocity.x,this.velocity.z)}teleport(e,t,n){this.position.x=e,this.position.y=t,this.position.z=n,this.velocity.x=this.velocity.y=this.velocity.z=0,this.height=F.body.standHeight,this.grounded=!1,this.groundRise=this.groundSlopeX=this.groundSlopeZ=0,this.hitWall=!1,this.landingSpeed=this.stepOffset=0}hasHeadroom(e=F.body.standHeight){let t=this.position;return!this.world.overlaps(t.x,t.y+.02,t.z,yn-.02,e-.02)}move(e,t){this.hitWall=!1,this.landingSpeed=0,this.stepOffset=0;let n=this.velocity,r=Math.max(Math.hypot(n.x,n.z),Math.abs(n.y))*e,i=Math.max(1,Math.ceil(r/xn)),a=e/i;for(let e=0;e<i;e++)this.moveHorizontal(a),this.moveVertical(a,t)}moveHorizontal(e){let t=this.position,n=this.velocity;t.x+=n.x*e,t.z+=n.z*e;let r=this.grounded?F.body.stepHeight:F.body.airStepHeight,{nearby:i}=this;for(let e=0;e<4;e++){let e=!1;i.length=0,i.push(...this.world.near(t.x,t.z,yn));for(let a of i){if(t.y+this.height<=a.y0+Sn||t.y>=a.y1-Sn)continue;let i=t.x-a.x,o=t.z-a.z,s=i*a.cos-o*a.sin,c=i*a.sin+o*a.cos,l=s<-a.hw?-a.hw:s>a.hw?a.hw:s,u=c<-a.hd?-a.hd:c>a.hd?a.hd:c,d=s-l,f=c-u,p=d*d+f*f;if(p>=yn*yn)continue;let m=_n(a,u),h=m-t.y,g,_,v;if(h<=Sn)continue;if(h<=r&&this.canStepTo(m)){p<bn*bn&&((a.shape===`box`||h>Cn)&&(this.stepOffset+=h),t.y=m);continue}if(p>1e-10){let e=Math.sqrt(p);g=d/e,_=f/e,v=yn-e}else{let e=a.hw-Math.abs(s),t=a.hd-Math.abs(c);e<t?(g=s<0?-1:1,_=0,v=e+yn):(g=0,_=c<0?-1:1,v=t+yn)}let y=g*a.cos+_*a.sin,b=-g*a.sin+_*a.cos;t.x+=y*(v+1e-4),t.z+=b*(v+1e-4);let x=n.x*y+n.z*b;x<0&&(n.x-=y*x,n.z-=b*x),this.hitWall=!0,this.wallNormalX=y,this.wallNormalZ=b,e=!0}if(!e)break}}canStepTo(e){let t=this.position;return!this.world.overlaps(t.x,e+.02,t.z,yn-.02,this.height-.03)}moveVertical(e,t){let n=this.position,r=this.velocity,i=this.grounded;if(r.y>0){let t=n.y+this.height,i=this.world.ceilingAbove(n.x,n.z,bn,t-.05,t+r.y*e);i<1/0?(n.y=i-this.height,r.y=0):n.y+=r.y*e,this.leaveGround();return}let a=n.y+r.y*e,o=i&&t,s=this.world.supportBelow(n.x,n.z,bn,n.y+.12,o?n.y-F.body.stepHeight:a,.3);if(s){if(o&&s.collider.shape===`box`){let t=s.y-(n.y+this.groundRise*e);t<-.01&&(this.stepOffset+=t)}n.y=s.y,this.touchDown(s.collider,s.slopeX,s.slopeZ)}else n.y=a,this.leaveGround()}touchDown(e,t,n){let r=this.velocity;this.grounded||(this.landingSpeed=Math.max(this.landingSpeed,-r.y)),r.y=0,this.grounded=!0,this.groundSurface=e.surface,this.groundSlopeX=t,this.groundSlopeZ=n,this.groundRise=r.x*t+r.z*n}leaveGround(){this.grounded=!1}},Tn=F.body;function En(e){return .75+e*.19}var er=class{physics;parkour;state=`ground`;stateTime=0;previousPosition={x:0,y:0,z:0};wallSide=0;wallNormalX=0;wallNormalZ=0;moveProgress=0;headingX=0;headingZ=-1;stridePhase=0;sprinting=!1;crouched=!1;strafeInput=0;onEvent=()=>{};coyote=0;jumpBuffer=0;crouchBuffer=0;interactBuffer=0;jumpCuttable=!1;jumpCut=!1;airTime=0;reaching=!1;wantsLanding=!1;slideCooldown=0;recentSpeed=0;wallChain=0;wallTimeLimit=0;wallGravity=0;wallCoyote=0;lastWallX=0;lastWallZ=0;lastWallOffset=0;hasLastWall=!1;wallRegrab=0;vaultPlan=null;ledgePlan=null;mantleLift=0;guidedSpeed=0;guidedDuration=0;zip=null;zipOffset={x:0,y:0,z:0};zipSettle=0;zipCooldown=0;constructor(e,t){this.physics=new wn(e),this.parkour=new ln(e,t)}get position(){return this.physics.position}get velocity(){return this.physics.velocity}get speed(){return this.physics.horizontalSpeed}get grounded(){return this.state===`ground`||this.state===`slide`}respawn(e,t){this.physics.teleport(e.x,e.y,e.z),Object.assign(this.previousPosition,this.physics.position),this.setState(`ground`),this.physics.grounded=!0,this.wallSide=0,this.moveProgress=0,this.headingX=-Math.sin(t),this.headingZ=-Math.cos(t),this.stridePhase=0,this.sprinting=this.crouched=!1,this.strafeInput=0,this.coyote=this.jumpBuffer=this.crouchBuffer=this.interactBuffer=0,this.clearJumpCut(),this.airTime=this.slideCooldown=this.recentSpeed=0,this.wantsLanding=this.reaching=!1,this.wallChain=0,this.wallCoyote=this.wallRegrab=0,this.hasLastWall=!1,this.vaultPlan=null,this.ledgePlan=null,this.zip=null,this.zipCooldown=0}obstacleAhead(){return this.physics.grounded?this.parkour.obstacleAhead(this.position,this.headingX,this.headingZ):null}step(e,t){switch(Object.assign(this.previousPosition,this.physics.position),this.stateTime+=e,this.updateTimers(e,t),this.strafeInput=t.strafe,this.state){case`ground`:this.stepGround(e,t);break;case`air`:this.stepAir(e,t);break;case`slide`:this.stepSlide(e,t);break;case`wallRun`:this.stepWallRun(e,t);break;case`vault`:this.stepVault(e);break;case`mantle`:this.stepMantle(e,t);break;case`zip`:this.stepZip(e)}Math.abs(this.physics.stepOffset)>.01&&(this.onEvent({type:`step`,height:this.physics.stepOffset}),this.physics.stepOffset=0);let n=this.speed;this.recentSpeed=Math.max(n,this.recentSpeed-26*e),n>.6&&(this.headingX=this.velocity.x/n,this.headingZ=this.velocity.z/n)}updateTimers(e,t){this.coyote=Math.max(0,this.coyote-e),this.wallCoyote=Math.max(0,this.wallCoyote-e),this.wallRegrab=Math.max(0,this.wallRegrab-e),this.slideCooldown=Math.max(0,this.slideCooldown-e),this.zipCooldown=Math.max(0,this.zipCooldown-e);let n=this.state===`vault`||this.state===`mantle`;t.jumpPressed?this.jumpBuffer=F.jump.bufferTime:n||(this.jumpBuffer=Math.max(0,this.jumpBuffer-e)),this.crouchBuffer=t.crouchPressed?F.slide.bufferTime:Math.max(0,this.crouchBuffer-e),this.interactBuffer=t.interactPressed?F.vault.bufferTime:Math.max(0,this.interactBuffer-e)}setState(e){let t=this.state;this.state=e,this.stateTime=0,t!==e&&(t===`slide`?this.onEvent({type:`slideEnd`}):t===`wallRun`?this.onEvent({type:`wallRunEnd`}):t===`zip`&&this.onEvent({type:`zipEnd`}))}stepGround(e,t){let n=this.physics;if(this.tryZip(t)||this.tryVault(t))return;let r=this.crouchBuffer>0||t.crouchHeld&&this.stateTime<.06;!this.crouched&&r&&this.speed>=F.slide.minEntrySpeed?(this.startSlide(),this.stepSlide(e,t)):(this.updateCrouch(t.crouchHeld),this.accelerateOnGround(e,t),this.slipPastCorners(e,t,Tn.stepHeight),this.tryGroundJump()?(n.move(e,!1),this.setState(`air`)):(n.move(e,!0),this.advanceStride(e),n.grounded?n.hitWall&&this.tryStumble(t):this.walkOffEdge()))}updateCrouch(e){let t=this.physics;e?this.crouched=!0:this.crouched&&t.hasHeadroom()&&(this.crouched=!1),t.height=this.crouched?Tn.slideHeight:Tn.standHeight}accelerateOnGround(e,t){let r=F.ground,s=this.physics,c=this.velocity,u=this.speed,d=nr(t);if(this.sprinting=t.sprint&&t.forward>0&&!this.crouched,d.length===0){let t=Math.max(0,u-r.stopFriction*e),n=u>0?t/u:0;c.x*=n,c.z*=n;return}let f=this.crouched?r.crouchSpeed:this.sprinting?r.sprintSpeed:r.runSpeed;t.forward<0?f*=r.backFactor:t.forward===0&&(f*=r.strafeFactor);let p=s.hitWall?-(d.x*s.wallNormalX+d.z*s.wallNormalZ):0,m=p>r.scrapeFree,h;if(p>0){let e=Math.sqrt(Math.max(0,1-p*p));m&&(f*=i(1,e,o(p,r.scrapeFree,1))),e>.01&&(d.x=(d.x+s.wallNormalX*p)/e,d.z=(d.z+s.wallNormalZ*p)/e)}if((u>.01?(c.x*d.x+c.z*d.z)/u:1)<-.15){let t=Math.max(0,u-r.brake*e)/u;c.x=c.x*t+d.x*r.accelLow*.5*e,c.z=c.z*t+d.z*r.accelLow*.5*e;return}if(u<f){let t=i(r.accelLow,r.accelHigh,o(u,r.accelKnee-1.6,r.accelKnee));h=Math.min(f,u+t*e)}else{let t=this.sprinting&&!m?r.overspeedFriction:r.overspeedFriction*4;h=Math.max(f,u-t*e)}let g=u>.3?Math.atan2(c.x,c.z):Math.atan2(d.x,d.z),_=l(Math.atan2(d.x,d.z)-g),v=i(r.turnRateLow,r.turnRateHigh,a(u,3,r.sprintSpeed)),y=g+n(_,-v*e,v*e);u>r.accelKnee&&(h-=Math.max(0,Math.abs(_)-.5)*9*e),c.x=Math.sin(y)*h,c.z=Math.cos(y)*h,p>0&&(c.x-=s.wallNormalX*.3,c.z-=s.wallNormalZ*.3)}slipPastCorners(e,t,r){let i=F.slip,{hitWall:a,wallNormalX:o,wallNormalZ:s}=this.physics,{x:c,z:l}=this.velocity;if(a){let e=Math.min(0,c*o+l*s);c-=o*e,l-=s*e}let u=Math.hypot(c,l);if(u<i.minSpeed||t.forward<=0)return;let d=c/u,f=l/u,p=this.parkour.findSlip(this.position,d,f,u*i.lookAhead,r);if(p===0)return;let m=n(p,-i.speed*e,i.speed*e);this.position.x-=f*m,this.position.z+=d*m}tryGroundJump(e=!1){return this.jumpBuffer<=0?!1:this.physics.hasHeadroom()?(this.launch(e),!0):(this.jumpBuffer=Math.max(this.jumpBuffer,.05),!1)}launch(e){let t=this.physics;this.jumpBuffer=0,this.coyote=0,this.jumpCut=!1,this.jumpCuttable=!0,this.airTime=0,this.wantsLanding=!1,this.reaching=!0,this.crouched=!1,t.height=Tn.standHeight,t.velocity.y=F.jump.speed+Math.max(0,t.groundRise)*F.jump.rampCarry,this.onEvent({type:`jump`,fromSlide:e})}clearJumpCut(){this.jumpCut=this.jumpCuttable=!1}walkOffEdge(){let e=this.physics;this.coyote=F.jump.coyoteTime,this.airTime=0,this.wantsLanding=this.reaching=!1,this.clearJumpCut(),e.groundRise>0&&(e.velocity.y=Math.max(e.velocity.y,e.groundRise)),this.setState(`air`)}advanceStride(e,t=!1){let n=this.speed;if(n<.5)return;let r=Math.floor(this.stridePhase);this.stridePhase+=n*e/En(n);let i=Math.floor(this.stridePhase);i!==r&&!this.crouched&&this.onEvent({type:`footstep`,foot:i&1,speed:n,surface:t?`concrete`:this.physics.groundSurface,wall:t})}stepAir(e,t){let n=this.physics,r=this.velocity;if(this.airTime+=e,t.crouchPressed?this.wantsLanding=!0:t.crouchHeld||(this.wantsLanding=!1),t.jumpPressed&&(this.reaching=!0),this.crouched&&n.hasHeadroom()&&(this.crouched=!1),n.height=this.crouched?Tn.slideHeight:Tn.standHeight,this.jumpBuffer>0&&(this.coyote>0&&n.hasHeadroom()?this.launch(!1):this.wallCoyote>0&&this.wallJump(t,this.lastWallX,this.lastWallZ,this.wallSideMemory)),this.tryZip(t)||this.tryVault(t)||this.tryMantle(t)||this.tryWallRun(e,t))return;this.steerInAir(e,t),this.slipPastCorners(e,t,this.ledgeLimit),this.jumpCuttable&&!t.jumpHeld&&(this.jumpCut=!0);let i=F.air.gravityDown;r.y>0&&(i=this.jumpCut?F.air.jumpCutGravity:F.air.gravityUp),r.y=Math.max(-F.air.terminalSpeed,r.y-i*e),n.move(e,!1),n.grounded&&this.land(t)}steerInAir(e,t){let n=F.air,r=this.velocity,i=nr(t);if(i.length===0)return;let a=this.speed;r.x+=i.x*n.steerAccel*e,r.z+=i.z*n.steerAccel*e;let o=Math.max(a,n.steerSpeedCap),s=this.speed;s>o&&(r.x*=o/s,r.z*=o/s)}land(e){let t=this.physics,n=t.landingSpeed;if(this.onEvent({type:`land`,impact:n,surface:t.groundSurface}),this.refreshAirMoves(),(e.crouchHeld||this.crouchBuffer>0)&&this.speed>=F.slide.minEntrySpeed){this.startSlide();return}let r=a(n,F.land.softImpact,F.land.hardImpact)*F.land.maxScrub;t.velocity.x*=1-r,t.velocity.z*=1-r,this.setState(`ground`)}refreshAirMoves(){this.wallChain=0,this.hasLastWall=!1,this.wallCoyote=0}startSlide(){let e=F.slide,t=this.velocity,n=this.speed;if(this.slideCooldown<=0&&n>0){let r=Math.max(n,Math.min(n+e.boost,e.boostCap));t.x*=r/n,t.z*=r/n}this.slideCooldown=e.boostCooldown,this.crouchBuffer=0,this.crouched=!0,this.sprinting=!1,this.physics.height=Tn.slideHeight,this.setState(`slide`),this.onEvent({type:`slideStart`})}stepSlide(e,t){let a=F.slide,o=this.physics,s=this.velocity;if(this.tryGroundJump(!0)){o.move(e,!1),this.setState(`air`);return}let c=o.hasHeadroom();if(c&&this.tryVault(t))return;let u=this.speed,d=i(a.frictionStart,a.frictionEnd,r(this.stateTime/a.frictionRamp)),f=u>.1?-(o.groundSlopeX*s.x+o.groundSlopeZ*s.z)/u*16:0,p=Math.max(0,u-(d-f)*e);c||(p=Math.max(p,Math.min(a.tunnelSpeed,u+20*e)));let m=nr(t),h=u>.1?Math.atan2(s.x,s.z):Math.atan2(this.headingX,this.headingZ);if(m.length>0){let t=l(Math.atan2(m.x,m.z)-h);Math.abs(t)<2.2&&(h+=n(t,-a.steerRate*e,a.steerRate*e))}if(s.x=Math.sin(h)*p,s.z=Math.cos(h)*p,o.move(e,!0),!o.grounded){this.walkOffEdge();return}let g=!t.crouchHeld&&this.stateTime>=a.minDuration,_=this.speed<a.endSpeed,v=o.hitWall&&this.speed<1.2;(g&&c&&o.hasHeadroom()||_&&o.hasHeadroom()||v)&&(this.setState(`ground`),this.stateTime=1,this.updateCrouch(t.crouchHeld))}wallSideMemory=1;tryWallRun(e,t){let n=F.wallRun,r=this.velocity,i=this.speed,a=nr(t);if(this.airTime<n.minAirTime||t.forward<0||a.length===0||this.wantsLanding||i<n.minSpeed||this.wallRegrab>0||this.wallChain>=n.maxChain||r.y<-n.maxFall)return!1;let o=this.parkour.findWall(this.position,r.x/i,r.z/i);if(!o)return!1;let s=-(r.x*o.nx+r.z*o.nz)/i;if(s>n.maxApproach)return!1;let c=-(a.x*o.nx+a.z*o.nz),{guide:l}=o.collider;if(!l&&s<.03&&c<.03&&o.distance>n.reachParallel||this.isLastWall(o.nx,o.nz))return!1;let u=-o.nz,d=o.nx;u*r.x+d*r.z<0&&(u=-u,d=-d);let f=-Math.sin(t.yaw),p=-Math.cos(t.yaw);if(f*u+p*d<n.minLookAlong)return!1;if(o.distance>n.reachToward)return c>-.2&&this.driftTowards(o.nx,o.nz,e),!1;this.wallNormalX=o.nx,this.wallNormalZ=o.nz,this.wallSide=-d*o.nx+u*o.nz<0?1:-1,this.wallSideMemory=this.wallSide;let m=this.wallChain++;this.wallTimeLimit=n.maxDuration*n.chainDurationFactor**+m;let h=n.entryLift*n.chainLiftFactor**+m;r.y=r.y>h?h+(r.y-h)*.35:h+Math.min(0,r.y+n.caughtFall)*.55,this.wallGravity=n.gravity;let g=Math.max(u*r.x+d*r.z,i*.94);return r.x=u*g,r.z=d*g,this.crouched=!1,this.reaching=!0,this.clearJumpCut(),this.setState(`wallRun`),this.onEvent({type:`wallRunStart`,side:this.wallSide}),!0}driftTowards(e,t,n){let{guideSpeed:r,guideAccel:i,guideSlope:a}=F.wallRun,o=this.velocity,{speed:s}=this,c=-(o.x*e+o.z*t),l=Math.min(i*n,Math.min(r,a*s)-c);if(l<=0)return;let u=o.x-e*l,d=o.z-t*l,f=s/Math.hypot(u,d);o.x=u*f,o.z=d*f}isLastWall(e,t){if(!this.hasLastWall||e*this.lastWallX+t*this.lastWallZ<.97)return!1;let n=this.position.x*e+this.position.z*t;return Math.abs(n-this.lastWallOffset)<2.5}rememberWall(){this.hasLastWall=!0,this.lastWallX=this.wallNormalX,this.lastWallZ=this.wallNormalZ,this.lastWallOffset=this.position.x*this.wallNormalX+this.position.z*this.wallNormalZ}stepWallRun(e,t){let r=F.wallRun,i=this.physics,a=this.velocity;if(this.airTime+=e,this.jumpBuffer>0){this.rememberWall(),this.wallJump(t,this.wallNormalX,this.wallNormalZ,this.wallSide),this.endWallRun(),i.move(e,!1);return}let s=this.parkour.followWall(this.position,this.wallNormalX,this.wallNormalZ),l=this.stateTime>=this.wallTimeLimit,u=t.crouchPressed||t.forward<0;if(!s||l||u){this.rememberWall(),this.wallCoyote=u?0:r.coyoteTime,u&&(a.x+=this.wallNormalX*1.2,a.z+=this.wallNormalZ*1.2),this.endWallRun();return}s.nx*this.wallNormalX+s.nz*this.wallNormalZ<.9999&&(this.wallNormalX=s.nx,this.wallNormalZ=s.nz);let d=-this.wallNormalZ,f=this.wallNormalX;d*a.x+f*a.z<0&&(d=-d,f=-f);let p=c(d*a.x+f*a.z,r.speed,(this.speed>r.speed?1.5:r.accel)*e),m=n((s.distance-(Tn.radius+.06))*14,-3,5);a.x=d*p-this.wallNormalX*m,a.z=f*p-this.wallNormalZ*m;let h=o(this.stateTime/this.wallTimeLimit,.6,1);a.y-=this.wallGravity*(1+h*1.6)*e,i.move(e,!1),this.advanceStride(e,!0),i.grounded?(this.endWallRun(),this.land(t)):i.hitWall&&this.speed<r.minSpeed*.7&&(this.rememberWall(),this.wallCoyote=r.coyoteTime,this.endWallRun())}endWallRun(){this.wallSide=0,this.wallRegrab=F.wallRun.regrabDelay,this.clearJumpCut(),this.setState(`air`)}wallJump(e,t,n,r){let a=F.wallRun,s=this.velocity;this.jumpBuffer=0,this.wallCoyote=0,this.reaching=!0,this.clearJumpCut();let c=Math.min(0,s.x*t+s.z*n),l=s.x-t*c+t*a.jumpAway,u=s.z-n*c+n*a.jumpAway,d=Math.min(Math.hypot(l,u),Math.max(this.speed,F.ground.sprintSpeed+1.2)),f=-Math.sin(e.yaw),p=-Math.cos(e.yaw),m=f*t+p*n,h=a.jumpLookBlend*o(m,0,.45),g=1/Math.hypot(l,u);l=i(l*g,f,h),u=i(u*g,p,h);let _=Math.hypot(l,u)||1;s.x=l/_*d,s.z=u/_*d,s.y=a.jumpUp*a.chainJumpFactor**+Math.max(0,this.wallChain-2),this.onEvent({type:`wallJump`,side:r})}tryVault(e){if(this.interactBuffer<=0&&!e.interactHeld||e.forward<=0)return!1;let t=nr(e),n=this.speed,r=n>2.5&&(this.velocity.x*t.x+this.velocity.z*t.z)/n>.6,i=r?this.velocity.x/n:t.x,a=r?this.velocity.z/n:t.z,o=Math.max(n,this.recentSpeed*.95,F.vault.minSpeed),s=this.parkour.findVault(this.position,i,a,n,o);return s?(this.startVault(s),!0):!1}tryStumble(e){if(e.forward<=0||this.crouched)return;let{maxHeight:t,maxDrop:n,keep:r,minSpeed:i}=F.stumble,{position:a}=this,o=-this.physics.wallNormalX,s=-this.physics.wallNormalZ,c=nr(e);if(c.x*o+c.z*s<F.vault.minFacing)return;let l=Math.max(i,this.recentSpeed*r),u=this.parkour.findVault(a,o,s,0,l);if(!u||u.topY-a.y>t)return;let d={x:a.x+o*u.length,y:u.endY,z:a.z+s*u.length};this.parkour.hasLanding(d,n)&&this.startVault(u)}startVault(e){this.interactBuffer=0,this.vaultPlan=e,this.crouched=!1,this.moveProgress=0,this.physics.height=Tn.slideHeight,this.setState(`vault`),this.refreshAirMoves(),this.onEvent({type:`vault`,duration:e.duration})}stepVault(e){let t=this.vaultPlan,n=dn(t,this.stateTime);if(this.moveBodyTo(e,t.start.x+t.dirX*n.distance-t.dirZ*n.side,n.y,t.start.z+t.dirZ*n.distance+t.dirX*n.side),this.moveProgress=n.distance/t.length,this.stateTime<t.duration)return;let r=t.speed>=F.vault.minSpeed?F.vault.exitBoost:0,i=Math.max(t.speed,Math.min(t.speed+r,F.ground.sprintSpeed+.8)),{velocity:a}=this;a.x=t.dirX*i,a.z=t.dirZ*i,a.y=t.onto?0:-2.8,this.vaultPlan=null,this.finishGuidedMove(t.onto)}moveBodyTo(e,t,n,r){let{position:i,velocity:a}=this;a.x=(t-i.x)/e,a.y=(n-i.y)/e,a.z=(r-i.z)/e,i.x=t,i.y=n,i.z=r}finishGuidedMove(e){let t=this.physics;this.crouched=!t.hasHeadroom(),t.height=this.crouched?Tn.slideHeight:Tn.standHeight,t.grounded=e,t.groundRise=0,this.airTime=0,this.wantsLanding=this.reaching=!1,this.clearJumpCut(),this.coyote=F.jump.coyoteTime,this.setState(e?`ground`:`air`),e&&(this.stateTime=1)}get ledgeLimit(){return this.reaching?F.mantle.maxRise:F.mantle.maxRiseUnjumped}tryMantle(e){let t=F.mantle,n=this.velocity;if(e.forward<0||this.airTime<t.minAirTime||n.y<-t.maxFall)return!1;let r=nr(e),o=this.speed,s=r.x,c=r.z;if(r.length===0){if(o<t.minDriftSpeed)return!1;s=n.x/o,c=n.z/o}let l=this.parkour.findLedge(this.position,s,c,this.physics.height,this.ledgeLimit);if(!l||this.jumpClears(l))return!1;let u=l.rise<=t.quickRise;return this.ledgePlan=l,this.guidedSpeed=this.recentSpeed,this.guidedDuration=u?t.quickDuration:i(t.quickDuration,t.fullDuration,a(l.rise,t.quickRise,t.maxRise)),this.mantleLift=Math.max(0,n.y),this.moveProgress=0,this.crouched=!1,this.jumpBuffer=0,this.physics.height=Tn.slideHeight,this.setState(`mantle`),this.refreshAirMoves(),this.onEvent({type:`mantle`,duration:this.guidedDuration,quick:u}),!0}jumpClears(e){let t=this.velocity;if(t.y<=0)return!1;let n=this.jumpCut?F.air.jumpCutGravity:F.air.gravityUp,r=e.rise-Tn.airStepHeight*.8;if(t.y*t.y/(2*n)<r)return!1;let i=Math.max(1,t.x*e.dirX+t.z*e.dirZ),a=e.gap/i;return t.y*a-.5*n*a*a>=r}stepMantle(e,t){let n=this.ledgePlan,{start:i,dirX:a,dirZ:o}=n,s=r(this.stateTime/this.guidedDuration);this.moveProgress=s;let c=mn(n,s,this.mantleLift*this.guidedDuration);if(this.moveBodyTo(e,i.x+a*c.distance,i.y+c.height,i.z+o*c.distance),s<1)return;let l=F.mantle,u=n.rise<=l.quickRise?l.quickKeep:l.fullKeep,d=nr(t),f=t.forward>0?Math.max(l.minExitSpeed,this.guidedSpeed*u):1,{velocity:p}=this;p.x=(d.length>0?d.x:a)*f,p.y=0,p.z=(d.length>0?d.z:o)*f,this.ledgePlan=null,this.finishGuidedMove(!0)}tryZip(e){if(this.zipCooldown>0||this.physics.grounded&&this.interactBuffer<=0)return!1;let t=this.parkour.findZipline(this.position);if(!t)return!1;let{line:n,length:r,along:i}=t,a=(n.to.x-n.from.x)/r,o=(n.to.y-n.from.y)/r,s=(n.to.z-n.from.z)/r,c=this.velocity;return-Math.sin(e.yaw)*a-Math.cos(e.yaw)*s<0?!1:(this.zip=t,this.guidedSpeed=Math.max(F.zip.minSpeed,Math.max(this.recentSpeed*.9,c.x*a+c.z*s)),this.zipOffset.x=this.position.x-(n.from.x+a*i),this.zipOffset.y=this.position.y+F.zip.hang-(n.from.y+o*i),this.zipOffset.z=this.position.z-(n.from.z+s*i),this.zipSettle=.24+.07*Math.hypot(this.zipOffset.x,this.zipOffset.y,this.zipOffset.z),this.interactBuffer=0,this.crouched=!1,this.physics.height=Tn.standHeight,this.physics.grounded=!1,this.moveProgress=i/r,this.setState(`zip`),this.refreshAirMoves(),this.onEvent({type:`zipStart`}),!0)}stepZip(e){let t=this.zip,{line:n,length:r}=t,i=(n.to.x-n.from.x)/r,a=(n.to.y-n.from.y)/r,s=(n.to.z-n.from.z)/r,c=F.zip,{position:l,velocity:u}=this;this.guidedSpeed=Math.min(c.maxSpeed,this.guidedSpeed+c.accel*e),t.along+=this.guidedSpeed*e;let d=1-o(this.stateTime,0,this.zipSettle),f=Math.min(t.along,r);l.x=n.from.x+i*f+this.zipOffset.x*d,l.y=n.from.y+a*f+this.zipOffset.y*d-c.hang,l.z=n.from.z+s*f+this.zipOffset.z*d,u.x=i*this.guidedSpeed,u.y=a*this.guidedSpeed,u.z=s*this.guidedSpeed,this.moveProgress=f/r;let p=this.jumpBuffer>0&&this.stateTime>c.holdTime&&this.parkour.hasLanding(l,c.maxDrop);!p&&t.along<r-1.4||(u.x*=c.exitKeep,u.z*=c.exitKeep,u.y=p?4.5:-1,this.jumpBuffer=0,this.zip=null,this.zipCooldown=F.zip.regrabDelay,this.airTime=0,this.wantsLanding=!1,this.reaching=!0,this.clearJumpCut(),this.coyote=0,this.setState(`air`))}},tr={x:0,z:0,length:0};function nr(e){let t=Math.sin(e.yaw),n=Math.cos(e.yaw),r=e.strafe*n-e.forward*t,i=-e.strafe*t-e.forward*n,a=Math.hypot(r,i);return tr.x=a>0?r/a:0,tr.z=a>0?i/a:0,tr.length=a,tr}function rr(e,t){return e.state!==`ground`&&e.state!==`wallRun`||e.speed<.5?e.stridePhase:e.stridePhase-(1-t)*F.fixedStep*e.speed/En(e.speed)}var ir=.085,ar=.115,or=.025;function sr(e){let t=Math.sin(e),n=Math.cos(e);return Math.max(or+.060000000000000005*n-ar*t,ir*n+.055*t)}var cr=[{speed:2,strike:.32,leave:-.28,swing:[[.2,-.36,.2,-45],[.4,-.18,.22,-30],[.6,.06,.17,-10],[.78,.22,.13,6],[.9,.27,.11,12]]},{speed:5.6,strike:.38,leave:-.36,swing:[[.18,-.54,.33,-80],[.38,-.38,.47,-78],[.58,.04,.4,-32],[.76,.3,.26,-2],[.9,.37,.14,10]]},{speed:9.4,strike:.42,leave:-.42,swing:[[.17,-.6,.38,-95],[.36,-.42,.62,-100],[.56,.06,.56,-45],[.75,.42,.42,-6],[.9,.46,.2,12]]}],lr=52*t;function ur(e,n,r,a){let s=7*t*(1-o(e,0,.18)),c=lr*o(e,.42,1.08),l=s-c,u=i(n,r,e),d=.060000000000000005;a.forward=u-ar*Math.cos(l)-d*Math.sin(l),a.height=or+d*Math.cos(l)-ar*Math.sin(l),a.pitch=l,a.toeBend=c,a.contact=1}var dr={forward:0,height:0,pitch:0,toeBend:0,contact:0},fr={forward:0,height:0,pitch:0,toeBend:0,contact:0};function pr(e,t,n,r,i){let a=1;for(;a<e.length-1&&n>e[a];)a++;let o=n=>n===0?r:n===e.length-1?i:(t[n+1]-t[n-1])/(e[n+1]-e[n-1]),s=e[a]-e[a-1],c=(n-e[a-1])/s,l=c*c,u=l*c;return t[a-1]*(2*u-3*l+1)+o(a-1)*s*(u-2*l+c)+t[a]*(3*l-2*u)+o(a)*s*(u-l)}function mr(e,n,r){let s=n<cr[1].speed?1:2,c=cr[s-1],l=cr[s],u=a(n,c.speed,l.speed),d=i(c.strike,l.strike,u),f=i(c.leave,l.leave,u),p=2*En(Math.max(n,1)),m=(d-f)/p;if(e<m)return ur(e/m,d,f,r),r;let h=(e-m)/(1-m);ur(1,d,f,dr),ur(0,d,f,fr);let g=[0],_=[dr.forward],v=[dr.height],y=[dr.pitch];c.swing.forEach((e,n)=>{let r=l.swing[n];g.push(i(e[0],r[0],u)),_.push(i(e[1],r[1],u)),v.push(i(e[2],r[2],u)),y.push(i(e[3],r[3],u)*t)}),g.push(1),_.push(fr.forward),v.push(fr.height),y.push(fr.pitch);let b=-p*(1-m)*.6;return r.forward=pr(g,_,h,b,b),r.height=pr(g,v,h,1.2,-.6),r.pitch=pr(g,y,h,-3,0),r.toeBend=dr.toeBend*(1-o(h,0,.16))-.16*o(h,.7,.95)*(1-o(h,.95,1)),r.contact=0,r}var hr={bob:{vertical:.03,lateral:.01,roll:.3,wallShare:.6},strafeRoll:1.5,turnRoll:.75,maxTurnRoll:2.2,wallRoll:8,wallOffset:.08,slideRoll:2.6,slideNod:-2.6,vault:{eye:.86,roll:4.5,pitch:-4},mantle:{eye:1.02,quickEye:1.3,roll:1.8,lookUp:1.6,pitch:-3},zip:{eye:1.71,roll:1.7,lateral:.045},sprintFov:8.5,rushFov:3.5,reducedFov:2,sprintLean:.035,maxDip:.62},gr=.5,_r=89.5*t,vr=class{camera;speedEffect=0;eye=new tn(12);step=new tn(15);freshStep=0;knees=new tn(12.5,.82);tilt=new tn(9.5);nod=new tn(10);gesturePitch=new tn(18);gestureRoll=new tn(18);wallShift=new tn(9);sway=new tn(6);wallNormalX=0;wallNormalZ=0;bobWeight=0;turnRate=0;lastYaw=null;fovKick=0;leanSide=1;quickMantle=!1;constructor(e){this.camera=e,this.reset()}reset(){this.speedEffect=this.fovKick=this.bobWeight=this.turnRate=this.freshStep=0,this.lastYaw=null,this.eye.reset(F.body.eyeStand);for(let e of[this.step,this.knees,this.tilt,this.nod,this.wallShift,this.sway])e.reset();this.gesturePitch.reset(),this.gestureRoll.reset()}handleEvent(e){switch(e.type){case`land`:{let t=e.impact*e.impact;this.knees.velocity-=Math.min(11,.55+t*.026),this.nod.kick(-Math.min(3.6,.35+t*.0085));break}case`jump`:this.knees.velocity+=.95,this.nod.kick(.7);break;case`wallJump`:this.knees.velocity+=.7,this.tilt.velocity-=e.side*22;break;case`step`:this.step.value-=this.freshStep,this.freshStep=e.height;break;case`slideStart`:this.nod.kick(hr.slideNod),this.leanSide=this.leanSide===1?-1:1;break;case`mantle`:this.leanSide=this.leanSide===1?-1:1,this.quickMantle=e.quick,this.knees.velocity-=e.quick?.4:1.5;break;case`zipStart`:this.knees.velocity-=1.3,this.nod.kick(.9);break;case`zipEnd`:this.knees.velocity-=.5}}update(e,r,a,c,l,u){let d=+!u.reducedMotion,{camera:f}=this,{state:p,speed:m}=a,h=a.position,g=a.previousPosition,_=this.updateEyeHeight(e,a),v=this.updateStep(e,r,h.y-g.y),y=this.knees.update(e)*(d?1:.3),b=p===`ground`&&!a.crouched||p===`wallRun`,x=b?o(m,.8,10)*(p===`wallRun`?hr.bob.wallShare:1):0;this.bobWeight=s(this.bobWeight,x*d,b?7:11,e);let S=rr(a,r),C=(S-.13)*Math.PI*2,w=Math.cos(S*Math.PI),T=(-Math.cos(C)-.18*Math.cos(2*C))*(1+.12*w)*hr.bob.vertical*this.bobWeight,E=-w*hr.bob.lateral*this.bobWeight,D=w*hr.bob.roll*this.bobWeight,O=p===`zip`,k=this.sway.update(e,O?d:0),A=a.stateTime*1.9,j=k*Math.sin(A)*hr.zip.lateral,ee=k*Math.sin(A+.5)*hr.zip.roll;p===`wallRun`&&(this.wallNormalX=a.wallNormalX,this.wallNormalZ=a.wallNormalZ);let M=this.wallShift.update(e,p===`wallRun`?hr.wallOffset*d:0),te=E+j;f.position.set(i(g.x,h.x,r)+Math.cos(c)*te+this.wallNormalX*M,i(g.y,h.y,r)+v+Math.max(gr,_+T+n(y,-hr.maxDip,.2)),i(g.z,h.z,r)-Math.sin(c)*te+this.wallNormalZ*M);let ne=this.tilt.update(e,this.targetTilt(e,a,c))*d;this.updateGesture(e,a,d);let re=this.nod.update(e)*d+this.gesturePitch.value,ie=ne+this.gestureRoll.value+D+ee;f.rotation.set(n(l+re*t,-_r,_r),c,ie*t,`YXZ`),this.updateSpeed(e,a,u)}updateEyeHeight(e,t){let{state:n,moveProgress:r}=t,{eyeStand:a,eyeSlide:s}=F.body,c=a-(n===`ground`?o(t.speed,4,F.ground.sprintSpeed)*hr.sprintLean:0),l=this.eye.frequency;if(n===`slide`||t.crouched)c=s,l=this.eye.value>s+.15&&!t.physics.hasHeadroom(this.eye.value+.12)?42:16;else if(n===`vault`)c=r<.7?hr.vault.eye:i(hr.vault.eye,a,.45),l=17;else if(n===`mantle`){let e=this.quickMantle?hr.mantle.quickEye:hr.mantle.eye;c=r<.72?e:a,l=r<.72?19:14}else n===`zip`&&(c=hr.zip.eye);return this.eye.update(e,c,l)}updateStep(e,t,n){let r=this.step.update(e);return this.freshStep===0?r:n/this.freshStep>.5?r-this.freshStep*t:(this.step.value-=this.freshStep,this.freshStep=0,this.step.value)}targetTilt(e,t,r){if(this.lastYaw!==null&&e>0){let t=l(r-this.lastYaw)/e;this.turnRate=s(this.turnRate,t,12,e)}this.lastYaw=r;let{state:i}=t;if(i===`wallRun`)return t.wallSide*hr.wallRoll;if(i===`vault`||i===`mantle`||i===`zip`)return 0;let a=o(t.speed,1,F.ground.sprintSpeed),c=i===`air`?.5:1,u=n(this.turnRate*hr.turnRoll,-hr.maxTurnRoll,hr.maxTurnRoll)*a,d=i===`slide`?this.leanSide*hr.slideRoll:0;return(u-t.strafeInput*hr.strafeRoll)*c+d}updateGesture(e,t,n){let{state:r,moveProgress:i}=t,a=0,o=0;if(r===`vault`){let e=Math.sin(Math.PI*Math.min(1,i*1.1));a=e*hr.vault.pitch,o=e*hr.vault.roll}else if(r===`mantle`){let e=this.quickMantle?.5:1;a=e*(i<.35?hr.mantle.lookUp:hr.mantle.pitch*Math.sin(Math.PI*Math.min(1,(i-.35)/.65))),o=e*Math.sin(Math.PI*i)*hr.mantle.roll*this.leanSide}this.gesturePitch.update(e,a*n),this.gestureRoll.update(e,o*n)}updateSpeed(e,n,r){let i=Math.max(0,-n.velocity.y-10)*.8,a=Math.hypot(n.speed,i),{sprintSpeed:c}=F.ground,l=o(a,5.4,c),u=o(a,c,16),d=r.reducedMotion?l*hr.reducedFov:l*hr.sprintFov+u*hr.rushFov;this.fovKick=s(this.fovKick,d,d>this.fovKick?3.6:2.8,e),this.speedEffect=s(this.speedEffect,r.reducedMotion?0:l*.45+u*.55,4,e);let f=2*Math.atan(Math.tan((r.fov+this.fovKick)*t/2)/(16/9));this.camera.fov=f/t,this.camera.updateProjectionMatrix()}},yr=`attached`,br=`detached`,xr=1e3,Sr=1001,Cr=1002,wr=1003,Tr=1004,Er=1005,ei=1006,ti=1007,ni=1008,ri=1009,ii=1010,ai=1011,oi=1012,si=1013,ci=1014,li=1015,ui=1016,di=1017,fi=1018,pi=1020,mi=35902,hi=35899,gi=1021,_i=1022,vi=1023,yi=1026,bi=1027,xi=1028,Si=1029,Ci=1030,wi=1031,Ti=1033,Ei=33776,ea=33777,ta=33778,na=33779,ra=35840,ia=35841,aa=35842,oa=35843,sa=36196,ca=37492,la=37496,ua=37488,da=37489,fa=37490,pa=37491,ma=37808,ha=37809,ga=37810,_a=37811,va=37812,ya=37813,ba=37814,xa=37815,Sa=37816,Ca=37817,wa=37818,Ta=37819,Ea=37820,eo=37821,to=36492,no=36494,ro=36495,io=36283,ao=36284,oo=36285,so=36286,co=2300,lo=2301,uo=2302,fo=2303,po=2400,mo=2401,ho=2402,go=3200,_o=`srgb`,vo=`srgb-linear`,yo=`linear`,bo=`srgb`,xo=7680,So=35044,Co=35048,wo=2e3;function To(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function Eo(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function es(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function ts(){let e=es(`canvas`);return e.style.display=`block`,e}var ns={};function rs(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function is(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function I(...e){e=is(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function L(...e){e=is(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function as(...e){let t=e.join(` `);t in ns||(ns[t]=!0,I(...e))}function os(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var ss={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},cs=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},ls=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),us=1234567,ds=Math.PI/180,fs=180/Math.PI;function ps(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(ls[e&255]+ls[e>>8&255]+ls[e>>16&255]+ls[e>>24&255]+`-`+ls[t&255]+ls[t>>8&255]+`-`+ls[t>>16&15|64]+ls[t>>24&255]+`-`+ls[n&63|128]+ls[n>>8&255]+`-`+ls[n>>16&255]+ls[n>>24&255]+ls[r&255]+ls[r>>8&255]+ls[r>>16&255]+ls[r>>24&255]).toLowerCase()}function ms(e,t,n){return Math.max(t,Math.min(n,e))}function hs(e,t){return(e%t+t)%t}function gs(e,t,n){return(1-n)*e+n*t}function _s(e){return 2**Math.floor(Math.log2(e))}function vs(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function ys(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=vs(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function bs(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=vs(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var xs={DEG2RAD:ds,RAD2DEG:fs,generateUUID:ps,clamp:ms,euclideanModulo:hs,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:gs,damp:function(e,t,n,r){return gs(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(hs(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(us=e);let t=us+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*ds},radToDeg:function(e){return e*fs},isPowerOfTwo:function(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log2(e))},floorPowerOfTwo:_s,setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:I(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:bs,denormalize:ys},R=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ms(this.x,e.x,t.x),this.y=ms(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ms(this.x,e,t),this.y=ms(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ms(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ms(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Ss=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:I(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ms(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},z=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(ws.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(ws.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ms(this.x,e.x,t.x),this.y=ms(this.y,e.y,t.y),this.z=ms(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ms(this.x,e,t),this.y=ms(this.y,e,t),this.z=ms(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ms(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Cs.copy(this).projectOnVector(e),this.sub(Cs)}reflect(e){return this.sub(Cs.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ms(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Cs=new z,ws=new Ss,Ts=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return as(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(Es.makeScale(e,t)),this}rotate(e){return as(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(Es.makeRotation(-e)),this}translate(e,t){return as(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(Es.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Es=new Ts,ec=new Ts().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),tc=new Ts().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),nc=function(){let e={enabled:!0,workingColorSpace:vo,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=rc(e.r),e.g=rc(e.g),e.b=rc(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=ic(e.r),e.g=ic(e.g),e.b=ic(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?yo:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[vo]:{primaries:t,whitePoint:r,transfer:yo,toXYZ:ec,fromXYZ:tc,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:_o},outputColorSpaceConfig:{drawingBufferColorSpace:_o}},[_o]:{primaries:t,whitePoint:r,transfer:bo,toXYZ:ec,fromXYZ:tc,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:_o}}}),e}();function rc(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function ic(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var ac,oc=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{ac===void 0&&(ac=es(`canvas`)),ac.width=e.width,ac.height=e.height;let t=ac.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=ac}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=es(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=rc(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(rc(t[e]/255)*255):t[e]=rc(t[e]);return{data:t,width:e.width,height:e.height}}return I(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},sc=0,cc=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:sc++}),this.uuid=ps(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(lc(r[t].image)):e.push(lc(r[t]))}else e=lc(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function lc(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?oc.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(I(`Texture: Unable to serialize Texture.`),{})}var uc=0,dc=new z,fc=class e extends cs{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=Sr,i=Sr,a=ei,o=ni,s=vi,c=ri,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:uc++}),this.uuid=ps(),this.name=``,this.source=new cc(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new R(0,0),this.repeat=new R(1,1),this.center=new R(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ts,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(dc).x}get height(){return this.source.getSize(dc).y}get depth(){return this.source.getSize(dc).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){I(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?I(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case xr:e.x-=Math.floor(e.x);break;case Sr:e.x=e.x<0?0:1;break;case Cr:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case xr:e.y-=Math.floor(e.y);break;case Sr:e.y=e.y<0?0:1;break;case Cr:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};fc.DEFAULT_IMAGE=null,fc.DEFAULT_MAPPING=300,fc.DEFAULT_ANISOTROPY=1;var pc=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=ms(e.w,-1,1);this.w=2*Math.acos(t);let n=Math.sqrt(1-t*t);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ms(this.x,e.x,t.x),this.y=ms(this.y,e.y,t.y),this.z=ms(this.z,e.z,t.z),this.w=ms(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ms(this.x,e,t),this.y=ms(this.y,e,t),this.z=ms(this.z,e,t),this.w=ms(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ms(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},mc=class extends cs{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:ei,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new pc(0,0,e,t),this.scissorTest=!1,this.viewport=new pc(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new fc({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:ei,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++){let i=this.textures[r],a=i.images?i.images[0]:i.image;a.width=e,a.height=t,a.depth=n,i.isData3DTexture!==!0&&(i.isArrayTexture=a.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=n),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new cc(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},hc=class extends mc{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},gc=class extends fc{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=wr,this.minFilter=wr,this.wrapR=Sr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},_c=class extends fc{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=wr,this.minFilter=wr,this.wrapR=Sr,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},vc=class extends hc{constructor(e=1,t=1,n=1,r={}){super(e,t,r),this.isWebGL3DRenderTarget=!0,this.depth=n,this.texture=new _c(null,e,t,n),this._setTextureOptions(r),this.texture.isRenderTargetTexture=!0}},B=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/yc.setFromMatrixColumn(e,0).length(),i=1/yc.setFromMatrixColumn(e,1).length(),a=1/yc.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(xc,e,Sc)}lookAt(e,t,n){let r=this.elements;return Tc.subVectors(e,t),Tc.lengthSq()===0&&(Tc.z=1),Tc.normalize(),Cc.crossVectors(n,Tc),Cc.lengthSq()===0&&(Math.abs(n.z)===1?Tc.x+=1e-4:Tc.z+=1e-4,Tc.normalize(),Cc.crossVectors(n,Tc)),Cc.normalize(),wc.crossVectors(Tc,Cc),r[0]=Cc.x,r[4]=wc.x,r[8]=Tc.x,r[1]=Cc.y,r[5]=wc.y,r[9]=Tc.y,r[2]=Cc.z,r[6]=wc.z,r[10]=Tc.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],ee=r[14],M=r[3],te=r[7],ne=r[11],re=r[15];return i[0]=a*x+o*T+s*k+c*M,i[4]=a*S+o*E+s*A+c*te,i[8]=a*C+o*D+s*j+c*ne,i[12]=a*w+o*O+s*ee+c*re,i[1]=l*x+u*T+d*k+f*M,i[5]=l*S+u*E+d*A+f*te,i[9]=l*C+u*D+d*j+f*ne,i[13]=l*w+u*O+d*ee+f*re,i[2]=p*x+m*T+h*k+g*M,i[6]=p*S+m*E+h*A+g*te,i[10]=p*C+m*D+h*j+g*ne,i[14]=p*w+m*O+h*ee+g*re,i[3]=_*x+v*T+y*k+b*M,i[7]=_*S+v*E+y*A+b*te,i[11]=_*C+v*D+y*j+b*ne,i[15]=_*w+v*O+y*ee+b*re,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=yc.set(r[0],r[1],r[2]).length(),o=yc.set(r[4],r[5],r[6]).length(),s=yc.set(r[8],r[9],r[10]).length();i<0&&(a=-a),bc.copy(this);let c=1/a,l=1/o,u=1/s;return bc.elements[0]*=c,bc.elements[1]*=c,bc.elements[2]*=c,bc.elements[4]*=l,bc.elements[5]*=l,bc.elements[6]*=l,bc.elements[8]*=u,bc.elements[9]*=u,bc.elements[10]*=u,t.setFromRotationMatrix(bc),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=wo,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=wo,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},yc=new z,bc=new B,xc=new z(0,0,0),Sc=new z(1,1,1),Cc=new z,wc=new z,Tc=new z,Ec=new B,el=new Ss,tl=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(ms(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-ms(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(ms(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-ms(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(ms(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-ms(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:I(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Ec.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Ec,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return el.setFromEuler(this),this.setFromQuaternion(el,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};tl.DEFAULT_ORDER=`XYZ`;var nl=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},rl=0,il=new z,al=new Ss,ol=new B,sl=new z,cl=new z,ll=new z,ul=new Ss,dl=new z(1,0,0),fl=new z(0,1,0),pl=new z(0,0,1),ml={type:`added`},hl={type:`removed`},gl={type:`childadded`,child:null},_l={type:`childremoved`,child:null},vl=!0,yl=!0,bl=class e extends cs{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:rl++}),this.uuid=ps(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new z,n=new tl,r=new Ss,i=new z(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new B},normalMatrix:{value:new Ts}}),this.matrix=new B,this.matrixWorld=new B,this.matrixAutoUpdate=vl,this.matrixWorldAutoUpdate=yl,this.matrixWorldNeedsUpdate=!1,this.layers=new nl,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return al.setFromAxisAngle(e,t),this.quaternion.multiply(al),this}rotateOnWorldAxis(e,t){return al.setFromAxisAngle(e,t),this.quaternion.premultiply(al),this}rotateX(e){return this.rotateOnAxis(dl,e)}rotateY(e){return this.rotateOnAxis(fl,e)}rotateZ(e){return this.rotateOnAxis(pl,e)}translateOnAxis(e,t){return il.copy(e).applyQuaternion(this.quaternion),this.position.add(il.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(dl,e)}translateY(e){return this.translateOnAxis(fl,e)}translateZ(e){return this.translateOnAxis(pl,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ol.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?sl.copy(e):sl.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),cl.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ol.lookAt(cl,sl,this.up):ol.lookAt(sl,cl,this.up),this.quaternion.setFromRotationMatrix(ol),r&&(ol.extractRotation(r.matrixWorld),al.setFromRotationMatrix(ol),this.quaternion.premultiply(al.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(L(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(ml),gl.child=e,this.dispatchEvent(gl),gl.child=null):L(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(hl),_l.child=e,this.dispatchEvent(_l),_l.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ol.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ol.multiply(e.parent.matrixWorld)),e.applyMatrix4(ol),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(ml),gl.child=e,this.dispatchEvent(gl),gl.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(cl,e,ll),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(cl,ul,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}return n}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return as(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),vl}static set DEFAULT_MATRIX_AUTO_UPDATE(e){as(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),vl=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return as(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),yl}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){as(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),yl=e}};bl.DEFAULT_UP=new z(0,1,0);var xl=class extends bl{constructor(){super(),this.isGroup=!0,this.type=`Group`}},Sl={type:`move`},Cl=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new xl,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new xl,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new z,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new z),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new xl,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new z,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new z,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Sl)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new xl;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},wl={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},Tl={h:0,s:0,l:0},El={h:0,s:0,l:0};function eu(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var V=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=_o){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,nc.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=nc.workingColorSpace){return this.r=e,this.g=t,this.b=n,nc.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=nc.workingColorSpace){if(e=hs(e,1),t=ms(t,0,1),n=ms(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=eu(i,r,e+1/3),this.g=eu(i,r,e),this.b=eu(i,r,e-1/3)}return nc.colorSpaceToWorking(this,r),this}setStyle(e,t=_o){function n(t){t!==void 0&&parseFloat(t)<1&&I(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:I(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);I(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=_o){let n=wl[e.toLowerCase()];return n===void 0?I(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=rc(e.r),this.g=rc(e.g),this.b=rc(e.b),this}copyLinearToSRGB(e){return this.r=ic(e.r),this.g=ic(e.g),this.b=ic(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=_o){return nc.workingToColorSpace(tu.copy(this),e),Math.round(ms(tu.r*255,0,255))*65536+Math.round(ms(tu.g*255,0,255))*256+Math.round(ms(tu.b*255,0,255))}getHexString(e=_o){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=nc.workingColorSpace){nc.workingToColorSpace(tu.copy(this),t);let n=tu.r,r=tu.g,i=tu.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=nc.workingColorSpace){return nc.workingToColorSpace(tu.copy(this),t),e.r=tu.r,e.g=tu.g,e.b=tu.b,e}getStyle(e=_o){nc.workingToColorSpace(tu.copy(this),e);let t=tu.r,n=tu.g,r=tu.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(Tl),this.setHSL(Tl.h+e,Tl.s+t,Tl.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Tl),e.getHSL(El),Tl.s===0&&(Tl.h=El.h),El.s===0&&(El.h=Tl.h);let n=gs(Tl.h,El.h,t),r=gs(Tl.s,El.s,t),i=gs(Tl.l,El.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},tu=new V;V.NAMES=wl;var nu=class e{constructor(e,t=25e-5){this.isFogExp2=!0,this.name=``,this.color=new V(e),this.density=t}clone(){return new e(this.color,this.density)}toJSON(){return{type:`FogExp2`,name:this.name,color:this.color.getHex(),density:this.density}}},ru=class extends bl{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new tl,this.environmentIntensity=1,this.environmentRotation=new tl,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},iu=new z,au=new z,ou=new z,su=new z,cu=new z,lu=new z,uu=new z,du=new z,fu=new z,pu=new z,mu=new pc,hu=new pc,gu=new pc,_u=class e{constructor(e=new z,t=new z,n=new z){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),iu.subVectors(e,t),r.cross(iu);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){iu.subVectors(r,t),au.subVectors(n,t),ou.subVectors(e,t);let a=iu.dot(iu),o=iu.dot(au),s=iu.dot(ou),c=au.dot(au),l=au.dot(ou),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,su)!==null&&su.x>=0&&su.y>=0&&su.x+su.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,su)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,su.x),s.addScaledVector(a,su.y),s.addScaledVector(o,su.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return mu.setScalar(0),hu.setScalar(0),gu.setScalar(0),mu.fromBufferAttribute(e,t),hu.fromBufferAttribute(e,n),gu.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(mu,i.x),a.addScaledVector(hu,i.y),a.addScaledVector(gu,i.z),a}static isFrontFacing(e,t,n,r){return iu.subVectors(n,t),au.subVectors(e,t),iu.cross(au).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return iu.subVectors(this.c,this.b),au.subVectors(this.a,this.b),iu.cross(au).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;cu.subVectors(r,n),lu.subVectors(i,n),du.subVectors(e,n);let s=cu.dot(du),c=lu.dot(du);if(s<=0&&c<=0)return t.copy(n);fu.subVectors(e,r);let l=cu.dot(fu),u=lu.dot(fu);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(cu,a);pu.subVectors(e,i);let f=cu.dot(pu),p=lu.dot(pu);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(lu,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return uu.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(uu,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(cu,a).addScaledVector(lu,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},vu=class{constructor(e=new z(1/0,1/0,1/0),t=new z(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(bu.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(bu.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=bu.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,bu):bu.fromBufferAttribute(r,t),bu.applyMatrix4(e.matrixWorld),this.expandByPoint(bu);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),xu.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),xu.copy(e.boundingBox)),xu.applyMatrix4(e.matrixWorld),this.union(xu)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return!e.isEmpty()&&(this.clampPoint(e.center,bu),bu.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(td),nd.subVectors(this.max,td),Su.subVectors(e.a,td),Cu.subVectors(e.b,td),wu.subVectors(e.c,td),!od(ad,Su,Cu,wu,nd)))return!1;Tu.subVectors(Cu,Su),Eu.subVectors(wu,Cu),ed.subVectors(Su,wu);let t=[0,-Tu.z,Tu.y,0,-Eu.z,Eu.y,0,-ed.z,ed.y,Tu.z,0,-Tu.x,Eu.z,0,-Eu.x,ed.z,0,-ed.x,-Tu.y,Tu.x,0,-Eu.y,Eu.x,0,-ed.y,ed.x,0];return od(t,Su,Cu,wu,nd)?(rd.crossVectors(Tu,Eu),t=[rd.x,rd.y,rd.z],od(t,Su,Cu,wu,nd)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,bu).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(bu).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(yu[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),yu[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),yu[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),yu[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),yu[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),yu[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),yu[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),yu[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(yu)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},yu=[new z,new z,new z,new z,new z,new z,new z,new z],bu=new z,xu=new vu,Su=new z,Cu=new z,wu=new z,Tu=new z,Eu=new z,ed=new z,td=new z,nd=new z,rd=new z,id=new z,ad=[1,0,0,0,1,0,0,0,1];function od(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){id.fromArray(e,a);let o=i.x*Math.abs(id.x)+i.y*Math.abs(id.y)+i.z*Math.abs(id.z),s=t.dot(id),c=n.dot(id),l=r.dot(id);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var sd=new z,cd=new R,ld=0,ud=class extends cs{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:ld++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=So,this.updateRanges=[],this.gpuType=li,this.version=0,this._normalizationScale=e===void 0?void 0:vs(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)cd.fromBufferAttribute(this,t),cd.applyMatrix3(e),this.setXY(t,cd.x,cd.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)sd.fromBufferAttribute(this,t),sd.applyMatrix3(e),this.setXYZ(t,sd.x,sd.y,sd.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)sd.fromBufferAttribute(this,t),sd.applyMatrix4(e),this.setXYZ(t,sd.x,sd.y,sd.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)sd.fromBufferAttribute(this,t),sd.applyNormalMatrix(e),this.setXYZ(t,sd.x,sd.y,sd.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)sd.fromBufferAttribute(this,t),sd.transformDirection(e),this.setXYZ(t,sd.x,sd.y,sd.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?ys(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?bs(e,this.array):Math.round(e*t)}},dd=class extends ud{constructor(e,t,n){super(new Uint16Array(e),t,n)}},fd=class extends ud{constructor(e,t,n){super(new Uint32Array(e),t,n)}},H=class extends ud{constructor(e,t,n){super(new Float32Array(e),t,n)}},pd=new vu,md=new z,hd=new z,gd=class{constructor(e=new z,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?pd.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;md.subVectors(e,this.center);let t=md.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(md,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(hd.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(md.copy(e.center).add(hd)),this.expandByPoint(md.copy(e.center).sub(hd))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},_d=0,vd=new B,yd=new bl,bd=new z,xd=new vu,Sd=new vu,Cd=new z,wd=new z,Td=new z,Ed=class e extends cs{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:_d++}),this.uuid=ps(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(To(e)?fd:dd)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new Ts().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return vd.makeRotationFromQuaternion(e),this.applyMatrix4(vd),this}rotateX(e){return vd.makeRotationX(e),this.applyMatrix4(vd),this}rotateY(e){return vd.makeRotationY(e),this.applyMatrix4(vd),this}rotateZ(e){return vd.makeRotationZ(e),this.applyMatrix4(vd),this}translate(e,t,n){return vd.makeTranslation(e,t,n),this.applyMatrix4(vd),this}scale(e,t,n){return vd.makeScale(e,t,n),this.applyMatrix4(vd),this}lookAt(e){return yd.lookAt(e),yd.updateMatrix(),this.applyMatrix4(yd.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(bd).negate(),this.translate(bd.x,bd.y,bd.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new H(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&I(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new vu);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)L(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new z(-1/0,-1/0,-1/0),new z(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];xd.setFromBufferAttribute(n),this.morphTargetsRelative?(wd.addVectors(this.boundingBox.min,xd.min),Td.addVectors(this.boundingBox.max,xd.max),this.boundingBox.expandByPoint(wd),this.boundingBox.expandByPoint(Td)):(this.boundingBox.expandByPoint(xd.min),this.boundingBox.expandByPoint(xd.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&L(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new gd);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)L(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new z,1/0);else if(e){let n=this.boundingSphere.center;if(xd.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];Sd.setFromBufferAttribute(n),this.morphTargetsRelative?(wd.addVectors(xd.min,Sd.min),Td.addVectors(xd.max,Sd.max),xd.expandByPoint(wd),xd.expandByPoint(Td)):(xd.expandByPoint(Sd.min),xd.expandByPoint(Sd.max))}xd.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)Cd.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(Cd));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)Cd.fromBufferAttribute(a,t),o&&(bd.fromBufferAttribute(e,t),Cd.add(bd)),r=Math.max(r,n.distanceToSquared(Cd))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&L(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){L(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new ud(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new z,s[e]=new z;let l=new z,u=new z,d=new z,f=new R,p=new R,m=new R,h=new z,g=new z;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=Math.min(e.count,r+i);t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new z,b=new z,x=new z,S=new z;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),y.lengthSq()===0&&(Math.abs(S.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(S,y).normalize()),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new ud(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new z,i=new z,a=new z,o=new z,s=new z,c=new z,l=new z,u=new z;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Cd.fromBufferAttribute(e,t),Cd.normalize(),e.setXYZ(t,Cd.x,Cd.y,Cd.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new ud(a,r,i)}if(this.index===null)return I(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},ef=new z,tf=new z,nf=new Ts,rf=class{constructor(e=new z(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=ef.subVectors(n,t).cross(tf.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(ef),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||nf.getNormalMatrix(e),r=this.coplanarPoint(ef).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},af=0,of=class extends cs{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:af++}),this.uuid=ps(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new V(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=xo,this.stencilZFail=xo,this.stencilZPass=xo,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){I(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?I(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new V().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new rf().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new R().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new R().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},sf=new z,cf=new z,lf=new z,uf=new z,df=class{constructor(e=new z,t=new z(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,sf)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=sf.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(sf.copy(this.origin).addScaledVector(this.direction,t),sf.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){cf.copy(e).add(t).multiplyScalar(.5),lf.copy(t).sub(e).normalize(),uf.copy(this.origin).sub(cf);let i=e.distanceTo(t)*.5,a=-this.direction.dot(lf),o=uf.dot(this.direction),s=-uf.dot(lf),c=uf.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(cf).addScaledVector(lf,d),f}intersectSphere(e,t){if(e.radius<0)return null;sf.subVectors(e.center,this.origin);let n=sf.dot(this.direction),r=sf.dot(sf)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,sf)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,ee,M;if(y>=b&&y>=x?(w=s,D=u,A=p,M=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,ee=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,ee=_)):b>=x?(w=c,D=d,A=m,M=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,ee=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,ee=v)):(w=l,D=f,A=h,M=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,ee=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,ee=g)),w===0)return null;let te=S/w,ne=C/w,re=1/w,ie=T-te*D,ae=E-ne*D,oe=O-te*A,se=k-ne*A,ce=j-te*M,le=ee-ne*M,ue=ce*se-le*oe,de=ie*le-ae*ce,fe=oe*ae-se*ie;if(r){if(ue<0||de<0||fe<0)return null}else if((ue<0||de<0||fe<0)&&(ue>0||de>0||fe>0))return null;let pe=ue+de+fe;if(pe===0)return null;let me=re*(ue*D+de*A+fe*M);return(pe>0?me<0:me>0)?null:this.at(me/pe,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ff=class extends of{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new V(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new tl,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},pf=new B,mf=new df,hf=new gd,gf=new z,_f=new z,vf=new z,yf=new z,bf=new z,xf=new z,Sf=new z,Cf=new R,wf=new R,Tf=new R,Ef=new pc,ep=new pc,tp=new z,np=new z,rp=class extends bl{constructor(e=new Ed,t=new ff){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){return this.getVertexAttribute(`position`,e,t)}getVertexAttribute(e,t,n){let r=this.geometry,i=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;n.fromBufferAttribute(i,t);let s=this.morphTargetInfluences;if(a&&s){ep.setScalar(0);for(let e=0,r=a.length;e<r;e++){let r=s[e];r!==0&&(Ef.fromBufferAttribute(a[e],t),o?ep.addScaledVector(Ef,r):ep.addScaledVector(Ef.sub(n),r))}n.add(ep)}return n}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),hf.copy(n.boundingSphere),hf.applyMatrix4(i),mf.copy(e.ray).recast(e.near),hf.containsPoint(mf.origin)===!1&&(mf.intersectSphere(hf,gf)===null||mf.origin.distanceToSquared(gf)>(e.far-e.near)**2)||(pf.copy(i).invert(),mf.copy(e.ray).applyMatrix4(pf),(n.boundingBox===null||mf.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,mf)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=ap(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=ap(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=ap(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=ap(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function ip(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;np.copy(s),np.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(np);return c<n.near||c>n.far?null:{distance:c,point:np.clone(),object:e}}function ap(e,t,n,r,i,a,o,s,c,l){e.getVertexAttribute(`position`,s,_f),e.getVertexAttribute(`position`,c,vf),e.getVertexAttribute(`position`,l,yf);let u=ip(e,t,n,r,_f,vf,yf,tp);if(u){let t=new z;_u.getBarycoord(tp,_f,vf,yf,t),i&&(e.getVertexAttribute(`uv`,s,Cf),e.getVertexAttribute(`uv`,c,wf),e.getVertexAttribute(`uv`,l,Tf),u.uv=new R().addScaledVector(Cf,t.x).addScaledVector(wf,t.y).addScaledVector(Tf,t.z)),a&&(e.getVertexAttribute(`uv1`,s,Cf),e.getVertexAttribute(`uv1`,c,wf),e.getVertexAttribute(`uv1`,l,Tf),u.uv1=new R().addScaledVector(Cf,t.x).addScaledVector(wf,t.y).addScaledVector(Tf,t.z)),o&&(e.getVertexAttribute(`normal`,s,bf),e.getVertexAttribute(`normal`,c,xf),e.getVertexAttribute(`normal`,l,Sf),u.normal=new z().addScaledVector(bf,t.x).addScaledVector(xf,t.y).addScaledVector(Sf,t.z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let n={a:s,b:c,c:l,normal:new z,materialIndex:0};_u.getNormal(_f,vf,yf,n.normal),u.face=n,u.barycoord=t}return u}var op=new pc,sp=new pc,cp=new pc,lp=new pc,up=new pc,dp=new z,fp=new gd,pp=new B,mp=new df,hp=class extends rp{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type=`SkinnedMesh`,this.bindMode=yr,this.bindMatrix=new B,this.bindMatrixInverse=new B,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new vu),this.boundingBox.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,dp),this.boundingBox.expandByPoint(dp)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new gd),this.boundingSphere.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,dp),this.boundingSphere.expandByPoint(dp)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}raycast(e,t){let n=this.material,r=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),fp.copy(this.boundingSphere),fp.applyMatrix4(r),e.ray.intersectsSphere(fp)!==!1&&(pp.copy(r).invert(),mp.copy(e.ray).applyMatrix4(pp),this.boundingBox===null||mp.intersectsBox(this.boundingBox)!==!1)&&this._computeIntersections(e,t,mp))}getVertexAttribute(e,t,n){return super.getVertexAttribute(e,t,n),e===`position`?this.applyBoneTransform(t,n):(e===`normal`||e===`tangent`)&&(up.set(n.x,n.y,n.z,0),this.applyBoneTransform(t,up),n.x=up.x,n.y=up.y,n.z=up.z),n}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new pc,t=this.geometry.attributes.skinWeight;for(let n=0,r=t.count;n<r;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r===1/0?e.set(1,0,0,0):e.multiplyScalar(r),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===`attached`?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===`detached`?this.bindMatrixInverse.copy(this.bindMatrix).invert():I(`SkinnedMesh: Unrecognized bindMode: `+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,r=this.geometry;sp.fromBufferAttribute(r.attributes.skinIndex,e),cp.fromBufferAttribute(r.attributes.skinWeight,e),t.isVector4?(op.copy(t),t.set(0,0,0,0)):(op.set(t.x,t.y,t.z,1),t.set(0,0,0)),op.applyMatrix4(this.bindMatrix);for(let e=0;e<4;e++){let r=cp.getComponent(e);if(r!==0){let i=sp.getComponent(e);lp.copy(op).applyMatrix4(n.boneInverses[i]).applyMatrix4(n.bones[i].matrixWorld),t.addScaledVector(lp,r)}}return t.isVector4&&(t.w=op.w),t.applyMatrix4(this.bindMatrixInverse)}},gp=class extends bl{constructor(){super(),this.isBone=!0,this.type=`Bone`}},_p=class extends fc{constructor(e=null,t=1,n=1,r,i,a,o,s,c=wr,l=wr,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},vp=new B,yp=new B,bp=class e{constructor(e=[],t=[]){this.uuid=ps(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){I(`Skeleton: Number of inverse bone matrices does not match amount of bones.`),this.boneInverses=[];for(let e=0,t=this.bones.length;e<t;e++)this.boneInverses.push(new B)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let t=new B;this.bones[e]&&t.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(t)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&t.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&(t.parent&&t.parent.isBone?(t.matrix.copy(t.parent.matrixWorld).invert(),t.matrix.multiply(t.matrixWorld)):t.matrix.copy(t.matrixWorld),t.matrix.decompose(t.position,t.quaternion,t.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,r=this.boneTexture;for(let r=0,i=e.length;r<i;r++){let i=e[r]?e[r].matrixWorld:yp;vp.multiplyMatrices(i,t[r]),vp.toArray(n,r*16)}r!==null&&(r.needsUpdate=!0)}clone(){return new e(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new _p(t,e,e,vi,li);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let n=this.bones[t];if(n.name===e)return n}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,r=e.bones.length;n<r;n++){let r=e.bones[n],i=t[r];i===void 0&&(I(`Skeleton: No bone found with UUID:`,r),i=new gp),this.bones.push(i),this.boneInverses.push(new B().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:`Skeleton`,generator:`Skeleton.toJSON`},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let r=0,i=t.length;r<i;r++){let i=t[r];e.bones.push(i.uuid);let a=n[r];e.boneInverses.push(a.toArray())}return e}},xp=class extends ud{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Sp=new B,Cp=new B,wp=[],Tp=new vu,Ep=new B,em=new rp,tm=new gd,nm=class extends rp{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new xp(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,Ep)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new vu),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Sp),Tp.copy(e.boundingBox).applyMatrix4(Sp),this.boundingBox.union(Tp)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new gd),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Sp),tm.copy(e.boundingSphere).applyMatrix4(Sp),this.boundingSphere.union(tm)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(em.geometry=this.geometry,em.material=this.material,em.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),tm.copy(this.boundingSphere),tm.applyMatrix4(n),e.ray.intersectsSphere(tm)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,Sp),Cp.multiplyMatrices(n,Sp),em.matrixWorld=Cp,em.raycast(e,wp);for(let e=0,n=wp.length;e<n;e++){let n=wp[e];n.instanceId=i,n.object=this,t.push(n)}wp.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new xp(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new _p(new Float32Array(r*this.count),r,this.count,xi,li));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},rm=new gd,im=new R(.5,.5),am=new z,om=class{constructor(e=new rf,t=new rf,n=new rf,r=new rf,i=new rf,a=new rf){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=wo,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),rm.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),rm.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(rm)}intersectsSprite(e){return rm.center.set(0,0,0),rm.radius=.7071067811865476+im.distanceTo(e.center),rm.applyMatrix4(e.matrixWorld),this.intersectsSphere(rm)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(am.x=r.normal.x>0?e.max.x:e.min.x,am.y=r.normal.y>0?e.max.y:e.min.y,am.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(am)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},sm=new B,cm=class e{constructor(){this.coordinateSystem=wo,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];sm.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new om),n[e].setFromProjectionMatrix(sm,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new om),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},lm=class extends fc{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},um=class extends fc{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},dm=class extends fc{constructor(e,t,n=ci,r,i,a,o=wr,s=wr,c,l=yi,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new cc(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},fm=class extends dm{constructor(e,t=ci,n=301,r,i,a=wr,o=wr,s,c=yi){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},pm=class extends fc{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},mm=class e extends Ed{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new H(c,3)),this.setAttribute(`normal`,new H(l,3)),this.setAttribute(`uv`,new H(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new z;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},hm=class e extends Ed{constructor(e=1,t=32,n=0,r=Math.PI*2){super(),this.type=`CircleGeometry`,this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:r},t=Math.max(3,t);let i=[],a=[],o=[],s=[],c=new z,l=new R;a.push(0,0,0),o.push(0,0,1),s.push(.5,.5);for(let i=0,u=3;i<=t;i++,u+=3){let d=n+i/t*r;c.x=e*Math.cos(d),c.y=e*Math.sin(d),a.push(c.x,c.y,c.z),o.push(0,0,1),l.x=(a[u]/e+1)/2,l.y=(a[u+1]/e+1)/2,s.push(l.x,l.y)}for(let e=1;e<=t;e++)i.push(e,e+1,0);this.setIndex(i),this.setAttribute(`position`,new H(a,3)),this.setAttribute(`normal`,new H(o,3)),this.setAttribute(`uv`,new H(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.segments,t.thetaStart,t.thetaLength)}},gm=class e extends Ed{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new z,_=new z,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new H(u,3)),this.setAttribute(`normal`,new H(d,3)),this.setAttribute(`uv`,new H(f,2));function _(n){let i=p,a=new R,m=new z,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},_m=class e extends Ed{constructor(e=[],t=[],n=1,r=0){super(),this.type=`PolyhedronGeometry`,this.parameters={vertices:e,indices:t,radius:n,detail:r};let i=[],a=[];(function(e){let n=new z,r=new z,i=new z;for(let a=0;a<t.length;a+=3)l(t[a+0],n),l(t[a+1],r),l(t[a+2],i),o(n,r,i,e)})(r),function(e){let t=new z;for(let n=0;n<i.length;n+=3)t.x=i[n+0],t.y=i[n+1],t.z=i[n+2],t.normalize().multiplyScalar(e),i[n+0]=t.x,i[n+1]=t.y,i[n+2]=t.z}(n),function(){let e=new z;for(let t=0;t<i.length;t+=3){e.x=i[t+0],e.y=i[t+1],e.z=i[t+2];let n=f(e)/2/Math.PI+.5,r=p(e)/Math.PI+.5;a.push(n,1-r)}u(),s()}(),this.setAttribute(`position`,new H(i,3)),this.setAttribute(`normal`,new H(i.slice(),3)),this.setAttribute(`uv`,new H(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function o(e,t,n,r){let i=r+1,a=[];for(let r=0;r<=i;r++){a[r]=[];let o=e.clone().lerp(n,r/i),s=t.clone().lerp(n,r/i),c=i-r;for(let e=0;e<=c;e++)e===0&&r===i?a[r][e]=o:a[r][e]=o.clone().lerp(s,e/c)}for(let e=0;e<i;e++)for(let t=0;t<2*(i-e)-1;t++){let n=Math.floor(t/2);t%2==0?(c(a[e][n+1]),c(a[e+1][n]),c(a[e][n])):(c(a[e][n+1]),c(a[e+1][n+1]),c(a[e+1][n]))}}function s(){for(let e=0;e<a.length;e+=6){let t=a[e+0],n=a[e+2],r=a[e+4];Math.max(t,n,r)>.9&&Math.min(t,n,r)<.1&&(t<.2&&(a[e+0]+=1),n<.2&&(a[e+2]+=1),r<.2&&(a[e+4]+=1))}}function c(e){i.push(e.x,e.y,e.z)}function l(t,n){let r=t*3;n.x=e[r+0],n.y=e[r+1],n.z=e[r+2]}function u(){let e=new z,t=new z,n=new z,r=new z,o=new R,s=new R,c=new R;for(let l=0,u=0;l<i.length;l+=9,u+=6){e.set(i[l+0],i[l+1],i[l+2]),t.set(i[l+3],i[l+4],i[l+5]),n.set(i[l+6],i[l+7],i[l+8]),o.set(a[u+0],a[u+1]),s.set(a[u+2],a[u+3]),c.set(a[u+4],a[u+5]),r.copy(e).add(t).add(n).divideScalar(3);let p=f(r);d(o,u+0,e,p),d(s,u+2,t,p),d(c,u+4,n,p)}}function d(e,t,n,r){r<0&&e.x===1&&(a[t]=e.x-1),n.x===0&&n.z===0&&(a[t]=r/2/Math.PI+.5)}function f(e){return Math.atan2(e.z,-e.x)}function p(e){return Math.atan2(-e.y,Math.sqrt(e.x*e.x+e.z*e.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.vertices,t.indices,t.radius,t.detail)}},vm=class{constructor(){this.type=`Curve`,this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){I(`Curve: .getPoint() not implemented.`)}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,r=this.getPoint(0),i=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),i+=n.distanceTo(r),t.push(i),r=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),r=0,i=n.length,a;a=t||e*n[i-1];let o=0,s=i-1,c;for(;o<=s;)if(r=Math.floor(o+(s-o)/2),(c=n[r]-a)<0)o=r+1;else if(c>0)s=r-1;else{s=r;break}if(r=s,n[r]===a)return r/(i-1);let l=n[r],u=n[r+1]-l,d=(a-l)/u;return(r+d)/(i-1)}getTangent(e,t){let n=1e-4,r=e-n,i=e+n;r<0&&(r=0),i>1&&(i=1);let a=this.getPoint(r),o=this.getPoint(i),s=t||(a.isVector2?new R:new z);return s.copy(o).sub(a).normalize(),s}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new z,r=[],i=[],a=[],o=new z,s=new B;for(let t=0;t<=e;t++){let n=t/e;r[t]=this.getTangentAt(n,new z)}i[0]=new z,a[0]=new z;let c=Number.MAX_VALUE,l=Math.abs(r[0].x),u=Math.abs(r[0].y),d=Math.abs(r[0].z);l<=c&&(c=l,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(r[0],n).normalize(),i[0].crossVectors(r[0],o),a[0].crossVectors(r[0],i[0]);for(let t=1;t<=e;t++){if(i[t]=i[t-1].clone(),a[t]=a[t-1].clone(),o.crossVectors(r[t-1],r[t]),o.length()>2**-52){o.normalize();let e=Math.acos(ms(r[t-1].dot(r[t]),-1,1));i[t].applyMatrix4(s.makeRotationAxis(o,e))}a[t].crossVectors(r[t],i[t])}if(t===!0){let t=Math.acos(ms(i[0].dot(i[e]),-1,1));t/=e,r[0].dot(o.crossVectors(i[0],i[e]))>0&&(t=-t);for(let n=1;n<=e;n++)i[n].applyMatrix4(s.makeRotationAxis(r[n],t*n)),a[n].crossVectors(r[n],i[n])}return{tangents:r,normals:i,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:`Curve`,generator:`Curve.toJSON`}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},ym=class extends vm{constructor(e=0,t=0,n=1,r=1,i=0,a=Math.PI*2,o=!1,s=0){super(),this.isEllipseCurve=!0,this.type=`EllipseCurve`,this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=r,this.aStartAngle=i,this.aEndAngle=a,this.aClockwise=o,this.aRotation=s}getPoint(e,t=new R){let n=t,r=Math.PI*2,i=this.aEndAngle-this.aStartAngle,a=Math.abs(i)<2**-52;for(;i<0;)i+=r;for(;i>r;)i-=r;i<2**-52&&(i=a?0:r),this.aClockwise===!0&&!a&&(i===r?i=-r:i-=r);let o=this.aStartAngle+e*i,s=this.aX+this.xRadius*Math.cos(o),c=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let e=Math.cos(this.aRotation),t=Math.sin(this.aRotation),n=s-this.aX,r=c-this.aY;s=n*e-r*t+this.aX,c=n*t+r*e+this.aY}return n.set(s,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},bm=class extends ym{constructor(e,t,n,r,i,a){super(e,t,n,n,r,i,a),this.isArcCurve=!0,this.type=`ArcCurve`}};function xm(){let e=0,t=0,n=0,r=0;function i(i,a,o,s){e=i,t=o,n=-3*i+3*a-2*o-s,r=2*i-2*a+o+s}return{initCatmullRom:function(e,t,n,r,a){i(t,n,a*(n-e),a*(r-t))},initNonuniformCatmullRom:function(e,t,n,r,a,o,s){let c=(t-e)/a-(n-e)/(a+o)+(n-t)/o,l=(n-t)/o-(r-t)/(o+s)+(r-n)/s;c*=o,l*=o,i(t,n,c,l)},calc:function(i){let a=i*i,o=a*i;return e+t*i+n*a+r*o}}}var Sm=new z,Cm=new z,wm=new xm,Tm=new xm,Em=new xm,eh=class extends vm{constructor(e=[],t=!1,n=`centripetal`,r=.5){super(),this.isCatmullRomCurve3=!0,this.type=`CatmullRomCurve3`,this.points=e,this.closed=t,this.curveType=n,this.tension=r}getPoint(e,t=new z){let n=t,r=this.points,i=r.length,a=(i-+!this.closed)*e,o=Math.floor(a),s=a-o,c,l;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/i)+1)*i:s===0&&o===i-1&&(o=i-2,s=1),this.closed||o>0?c=r[(o-1)%i]:(Cm.subVectors(r[0],r[1]).add(r[0]),c=Cm);let u=r[o%i],d=r[(o+1)%i];if(this.closed||o+2<i?l=r[(o+2)%i]:(Sm.subVectors(r[i-1],r[i-2]).add(r[i-1]),l=Sm),this.curveType===`centripetal`||this.curveType===`chordal`){let e=this.curveType===`chordal`?.5:.25,t=c.distanceToSquared(u)**+e,n=u.distanceToSquared(d)**+e,r=d.distanceToSquared(l)**+e;n<1e-4&&(n=1),t<1e-4&&(t=n),r<1e-4&&(r=n),wm.initNonuniformCatmullRom(c.x,u.x,d.x,l.x,t,n,r),Tm.initNonuniformCatmullRom(c.y,u.y,d.y,l.y,t,n,r),Em.initNonuniformCatmullRom(c.z,u.z,d.z,l.z,t,n,r)}else this.curveType===`catmullrom`&&(wm.initCatmullRom(c.x,u.x,d.x,l.x,this.tension),Tm.initCatmullRom(c.y,u.y,d.y,l.y,this.tension),Em.initCatmullRom(c.z,u.z,d.z,l.z,this.tension));return n.set(wm.calc(s),Tm.calc(s),Em.calc(s)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new z().fromArray(n))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function th(e,t,n,r,i){let a=(r-t)*.5,o=(i-n)*.5,s=e*e,c=e*s;return(2*n-2*r+a+o)*c+(-3*n+3*r-2*a-o)*s+a*e+n}function nh(e,t,n,r){return function(e,t){let n=1-e;return n*n*t}(e,t)+function(e,t){return 2*(1-e)*e*t}(e,n)+function(e,t){return e*e*t}(e,r)}function rh(e,t,n,r,i){return function(e,t){let n=1-e;return n*n*n*t}(e,t)+function(e,t){let n=1-e;return 3*n*n*e*t}(e,n)+function(e,t){return 3*(1-e)*e*e*t}(e,r)+function(e,t){return e*e*e*t}(e,i)}var ih=class extends vm{constructor(e=new R,t=new R,n=new R,r=new R){super(),this.isCubicBezierCurve=!0,this.type=`CubicBezierCurve`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new R){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(rh(e,r.x,i.x,a.x,o.x),rh(e,r.y,i.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},ah=class extends vm{constructor(e=new z,t=new z,n=new z,r=new z){super(),this.isCubicBezierCurve3=!0,this.type=`CubicBezierCurve3`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new z){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(rh(e,r.x,i.x,a.x,o.x),rh(e,r.y,i.y,a.y,o.y),rh(e,r.z,i.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},oh=class extends vm{constructor(e=new R,t=new R){super(),this.isLineCurve=!0,this.type=`LineCurve`,this.v1=e,this.v2=t}getPoint(e,t=new R){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new R){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},sh=class extends vm{constructor(e=new z,t=new z){super(),this.isLineCurve3=!0,this.type=`LineCurve3`,this.v1=e,this.v2=t}getPoint(e,t=new z){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new z){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ch=class extends vm{constructor(e=new R,t=new R,n=new R){super(),this.isQuadraticBezierCurve=!0,this.type=`QuadraticBezierCurve`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new R){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(nh(e,r.x,i.x,a.x),nh(e,r.y,i.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},lh=class extends vm{constructor(e=new z,t=new z,n=new z){super(),this.isQuadraticBezierCurve3=!0,this.type=`QuadraticBezierCurve3`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new z){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(nh(e,r.x,i.x,a.x),nh(e,r.y,i.y,a.y),nh(e,r.z,i.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},uh=class extends vm{constructor(e=[]){super(),this.isSplineCurve=!0,this.type=`SplineCurve`,this.points=e}getPoint(e,t=new R){let n=t,r=this.points,i=(r.length-1)*e,a=Math.floor(i),o=i-a,s=r[a===0?a:a-1],c=r[a],l=r[a>r.length-2?r.length-1:a+1],u=r[a>r.length-3?r.length-1:a+2];return n.set(th(o,s.x,c.x,l.x,u.x),th(o,s.y,c.y,l.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new R().fromArray(n))}return this}},dh=Object.freeze({__proto__:null,ArcCurve:bm,CatmullRomCurve3:eh,CubicBezierCurve:ih,CubicBezierCurve3:ah,EllipseCurve:ym,LineCurve:oh,LineCurve3:sh,QuadraticBezierCurve:ch,QuadraticBezierCurve3:lh,SplineCurve:uh}),fh=class extends vm{constructor(){super(),this.type=`CurvePath`,this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?`LineCurve`:`LineCurve3`;this.curves.push(new dh[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),r=this.getCurveLengths(),i=0;for(;i<r.length;){if(r[i]>=n){let e=r[i]-n,a=this.curves[i],o=a.getLength(),s=o===0?0:1-e/o;return a.getPointAt(s,t)}i++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,r=this.curves.length;n<r;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let r=0,i=this.curves;r<i.length;r++){let a=i[r],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,s=a.getPoints(o);for(let e=0;e<s.length;e++){let r=s[e];n&&n.equals(r)||(t.push(r),n=r)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(n.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let n=this.curves[t];e.curves.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(new dh[n.type]().fromJSON(n))}return this.cacheLengths=null,this}},ph=class extends fh{constructor(e){super(),this.type=`Path`,this.currentPoint=new R,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new oh(this.currentPoint.clone(),new R(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,r){let i=new ch(this.currentPoint.clone(),new R(e,t),new R(n,r));return this.curves.push(i),this.currentPoint.set(n,r),this}bezierCurveTo(e,t,n,r,i,a){let o=new ih(this.currentPoint.clone(),new R(e,t),new R(n,r),new R(i,a));return this.curves.push(o),this.currentPoint.set(i,a),this}splineThru(e){let t=new uh([this.currentPoint.clone()].concat(e));return this.curves.push(t),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,r,i,a){let o=this.currentPoint.x,s=this.currentPoint.y;return this.absarc(e+o,t+s,n,r,i,a),this}absarc(e,t,n,r,i,a){return this.absellipse(e,t,n,n,r,i,a),this}ellipse(e,t,n,r,i,a,o,s){let c=this.currentPoint.x,l=this.currentPoint.y;return this.absellipse(e+c,t+l,n,r,i,a,o,s),this}absellipse(e,t,n,r,i,a,o,s){let c=new ym(e,t,n,r,i,a,o,s);if(this.curves.length>0){let e=c.getPoint(0);e.equals(this.currentPoint)||this.lineTo(e.x,e.y)}this.curves.push(c);let l=c.getPoint(1);return this.currentPoint.copy(l),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},mh=class extends ph{constructor(e){super(e),this.uuid=ps(),this.type=`Shape`,this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,r=this.holes.length;n<r;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let n=this.holes[t];e.holes.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(new ph().fromJSON(n))}return this}};function hh(e,t,n=2){let r=t&&t.length,i=r?t[0]*n:e.length,a=gh(e,0,i,n,!0),o=[],s,c,l;if(!a||a.next===a.prev)return o;if(r&&(a=Ch(e,t,a,n)),e.length>80*n){s=e[0],c=e[1];let t=s,r=c;for(let a=n;a<i;a+=n){let n=e[a],i=e[a+1];n<s&&(s=n),i<c&&(c=i),n>t&&(t=n),i>r&&(r=i)}l=Math.max(t-s,r-c),l=l===0?0:32767/l}return vh(a,o,n,s,c,l,0),o}function gh(e,t,n,r,i){let a;if(i===bg(e,t,n,r)>0)for(let i=t;i<n;i+=r)a=_g(i/r|0,e[i],e[i+1],a);else for(let i=n-r;i>=t;i-=r)a=_g(i/r|0,e[i],e[i+1],a);return a&&lg(a,a.next)&&(vg(a),a=a.next),a}function _h(e,t){if(!e)return e;t||=e;let n=e,r;do if(r=!1,!n.steiner&&(lg(n,n.next)||cg(n.prev,n,n.next)===0)){if(vg(n),(n=t=n.prev)===n.next)break;r=!0}else n=n.next;while(r||n!==t);return t}function vh(e,t,n,r,i,a,o){if(!e)return;!o&&a&&tg(e,r,i,a);let s=e;for(;e.prev!==e.next;){let c=e.prev,l=e.next;if(a?bh(e,r,i,a):yh(e))t.push(c.i,e.i,l.i),vg(e),e=l.next,s=l.next;else if((e=l)===s){o?o===1?(e=xh(_h(e),t),vh(e,t,n,r,i,a,2)):o===2&&Sh(e,t,n,r,i,a):vh(_h(e),t,n,r,i,a,1);break}}}function yh(e){let t=e.prev,n=e,r=e.next;if(cg(t,n,r)>=0)return!1;let i=t.x,a=n.x,o=r.x,s=t.y,c=n.y,l=r.y,u=Math.min(i,a,o),d=Math.min(s,c,l),f=Math.max(i,a,o),p=Math.max(s,c,l),m=r.next;for(;m!==t;){if(m.x>=u&&m.x<=f&&m.y>=d&&m.y<=p&&og(i,s,a,c,o,l,m.x,m.y)&&cg(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function bh(e,t,n,r){let i=e.prev,a=e,o=e.next;if(cg(i,a,o)>=0)return!1;let s=i.x,c=a.x,l=o.x,u=i.y,d=a.y,f=o.y,p=Math.min(s,c,l),m=Math.min(u,d,f),h=Math.max(s,c,l),g=Math.max(u,d,f),_=rg(p,m,t,n,r),v=rg(h,g,t,n,r),y=e.prevZ,b=e.nextZ;for(;y&&y.z>=_&&b&&b.z<=v;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&og(s,u,c,d,l,f,y.x,y.y)&&cg(y.prev,y,y.next)>=0||(y=y.prevZ,b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&og(s,u,c,d,l,f,b.x,b.y)&&cg(b.prev,b,b.next)>=0))return!1;b=b.nextZ}for(;y&&y.z>=_;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&og(s,u,c,d,l,f,y.x,y.y)&&cg(y.prev,y,y.next)>=0)return!1;y=y.prevZ}for(;b&&b.z<=v;){if(b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&og(s,u,c,d,l,f,b.x,b.y)&&cg(b.prev,b,b.next)>=0)return!1;b=b.nextZ}return!0}function xh(e,t){let n=e;do{let r=n.prev,i=n.next.next;!lg(r,i)&&ug(r,n,n.next,i)&&mg(r,i)&&mg(i,r)&&(t.push(r.i,n.i,i.i),vg(n),vg(n.next),n=e=i),n=n.next}while(n!==e);return _h(n)}function Sh(e,t,n,r,i,a){let o=e;do{let e=o.next.next;for(;e!==o.prev;){if(o.i!==e.i&&sg(o,e)){let s=gg(o,e);o=_h(o,o.next),s=_h(s,s.next),vh(o,t,n,r,i,a,0),vh(s,t,n,r,i,a,0);return}e=e.next}o=o.next}while(o!==e)}function Ch(e,t,n,r){let i=[];for(let n=0,a=t.length;n<a;n++){let o=gh(e,t[n]*r,n<a-1?t[n+1]*r:e.length,r,!1);o===o.next&&(o.steiner=!0),i.push(ig(o))}i.sort(wh);for(let e=0;e<i.length;e++)n=Th(i[e],n);return n}function wh(e,t){let n=e.x-t.x;return n===0&&(n=e.y-t.y)===0&&(n=(e.next.y-e.y)/(e.next.x-e.x)-(t.next.y-t.y)/(t.next.x-t.x)),n}function Th(e,t){let n=Eh(e,t);if(!n)return t;let r=gg(n,e);return _h(r,r.next),_h(n,n.next)}function Eh(e,t){let n=t,r=e.x,i=e.y,a=-1/0,o;if(lg(e,n))return n;do{if(lg(e,n.next))return n.next;if(i<=n.y&&i>=n.next.y&&n.next.y!==n.y){let e=n.x+(i-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(e<=r&&e>a&&(a=e,o=n.x<n.next.x?n:n.next,e===r))return o}n=n.next}while(n!==t);if(!o)return null;let s=o,c=o.x,l=o.y,u=1/0;n=o;do{if(r>=n.x&&n.x>=c&&r!==n.x&&ag(i<l?r:a,i,c,l,i<l?a:r,i,n.x,n.y)){let t=Math.abs(i-n.y)/(r-n.x);mg(n,e)&&(t<u||t===u&&(n.x>o.x||n.x===o.x&&eg(o,n)))&&(o=n,u=t)}n=n.next}while(n!==s);return o}function eg(e,t){return cg(e.prev,e,t.prev)<0&&cg(t.next,e,e.next)<0}function tg(e,t,n,r){let i=e;do i.z===0&&(i.z=rg(i.x,i.y,t,n,r)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==e);i.prevZ.nextZ=null,i.prevZ=null,ng(i)}function ng(e){let t,n=1;do{let r=e,i;e=null;let a=null;for(t=0;r;){t++;let o=r,s=0;for(let e=0;e<n&&(s++,o=o.nextZ);e++);let c=n;for(;s>0||c>0&&o;)s!==0&&(c===0||!o||r.z<=o.z)?(i=r,r=r.nextZ,s--):(i=o,o=o.nextZ,c--),a?a.nextZ=i:e=i,i.prevZ=a,a=i;r=o}a.nextZ=null,n*=2}while(t>1);return e}function rg(e,t,n,r,i){return e=(e-n)*i|0,t=(t-r)*i|0,e=(e|e<<8)&0xff00ff,e=(e|e<<4)&0xf0f0f0f,e=(e|e<<2)&858993459,e=(e|e<<1)&0x55555555,t=(t|t<<8)&0xff00ff,t=(t|t<<4)&0xf0f0f0f,t=(t|t<<2)&858993459,t=(t|t<<1)&0x55555555,e|t<<1}function ig(e){let t=e,n=e;do(t.x<n.x||t.x===n.x&&t.y<n.y)&&(n=t),t=t.next;while(t!==e);return n}function ag(e,t,n,r,i,a,o,s){return(i-o)*(t-s)>=(e-o)*(a-s)&&(e-o)*(r-s)>=(n-o)*(t-s)&&(n-o)*(a-s)>=(i-o)*(r-s)}function og(e,t,n,r,i,a,o,s){return(e!==o||t!==s)&&ag(e,t,n,r,i,a,o,s)}function sg(e,t){return e.next.i!==t.i&&e.prev.i!==t.i&&!pg(e,t)&&(mg(e,t)&&mg(t,e)&&hg(e,t)&&(cg(e.prev,e,t.prev)||cg(e,t.prev,t))||lg(e,t)&&cg(e.prev,e,e.next)>0&&cg(t.prev,t,t.next)>0)}function cg(e,t,n){return(t.y-e.y)*(n.x-t.x)-(t.x-e.x)*(n.y-t.y)}function lg(e,t){return e.x===t.x&&e.y===t.y}function ug(e,t,n,r){let i=fg(cg(e,t,n)),a=fg(cg(e,t,r)),o=fg(cg(n,r,e)),s=fg(cg(n,r,t));return!!(i!==a&&o!==s||i===0&&dg(e,n,t)||a===0&&dg(e,r,t)||o===0&&dg(n,e,r)||s===0&&dg(n,t,r))}function dg(e,t,n){return t.x<=Math.max(e.x,n.x)&&t.x>=Math.min(e.x,n.x)&&t.y<=Math.max(e.y,n.y)&&t.y>=Math.min(e.y,n.y)}function fg(e){return e>0?1:e<0?-1:0}function pg(e,t){let n=e;do{if(n.i!==e.i&&n.next.i!==e.i&&n.i!==t.i&&n.next.i!==t.i&&ug(n,n.next,e,t))return!0;n=n.next}while(n!==e);return!1}function mg(e,t){return cg(e.prev,e,e.next)<0?cg(e,t,e.next)>=0&&cg(e,e.prev,t)>=0:cg(e,t,e.prev)<0||cg(e,e.next,t)<0}function hg(e,t){let n=e,r=!1,i=(e.x+t.x)/2,a=(e.y+t.y)/2;do n.y>a!=n.next.y>a&&n.next.y!==n.y&&i<(n.next.x-n.x)*(a-n.y)/(n.next.y-n.y)+n.x&&(r=!r),n=n.next;while(n!==e);return r}function gg(e,t){let n=yg(e.i,e.x,e.y),r=yg(t.i,t.x,t.y),i=e.next,a=t.prev;return e.next=t,t.prev=e,n.next=i,i.prev=n,r.next=n,n.prev=r,a.next=r,r.prev=a,r}function _g(e,t,n,r){let i=yg(e,t,n);return r?(i.next=r.next,i.prev=r,r.next.prev=i,r.next=i):(i.prev=i,i.next=i),i}function vg(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function yg(e,t,n){return{i:e,x:t,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function bg(e,t,n,r){let i=0;for(let a=t,o=n-r;a<n;a+=r)i+=(e[o]-e[a])*(e[a+1]+e[o+1]),o=a;return i}var xg=class{static triangulate(e,t,n=2){return hh(e,t,n)}},Sg=class e{static area(e){let t=e.length,n=0;for(let r=t-1,i=0;i<t;r=i++)n+=e[r].x*e[i].y-e[i].x*e[r].y;return n*.5}static isClockWise(t){return e.area(t)<0}static triangulateShape(e,t){let n=[],r=[],i=[];Cg(e),wg(n,e);let a=e.length;t.forEach(Cg);for(let e=0;e<t.length;e++)r.push(a),a+=t[e].length,wg(n,t[e]);let o=xg.triangulate(n,r);for(let e=0;e<o.length;e+=3)i.push(o.slice(e,e+3));return i}};function Cg(e){let t=e.length;t>2&&e[t-1].equals(e[0])&&e.pop()}function wg(e,t){for(let n=0;n<t.length;n++)e.push(t[n].x),e.push(t[n].y)}var Tg=class e extends Ed{constructor(e=new mh([new R(.5,.5),new R(-.5,.5),new R(-.5,-.5),new R(.5,-.5)]),t={}){super(),this.type=`ExtrudeGeometry`,this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,r=[],i=[];for(let t=0,n=e.length;t<n;t++)a(e[t]);this.setAttribute(`position`,new H(r,3)),this.setAttribute(`uv`,new H(i,2)),this.computeVertexNormals();function a(e){let a=[],o=t.curveSegments===void 0?12:t.curveSegments,s=t.steps===void 0?1:t.steps,c=t.depth===void 0?1:t.depth,l=t.bevelEnabled===void 0||t.bevelEnabled,u=t.bevelThickness===void 0?.2:t.bevelThickness,d=t.bevelSize===void 0?u-.1:t.bevelSize,f=t.bevelOffset===void 0?0:t.bevelOffset,p=t.bevelSegments===void 0?3:t.bevelSegments,m=t.extrudePath,h=t.UVGenerator===void 0?Eg:t.UVGenerator,g,_=!1,v,y,b,x;if(m){g=m.getSpacedPoints(s),_=!0,l=!1;let e=m.isCatmullRomCurve3?m.closed:!1;v=m.computeFrenetFrames(s,e),y=new z,b=new z,x=new z}l||(f=d=u=p=0);let S=e.extractPoints(o),C=S.shape,w=S.holes;Sg.isClockWise(C)||(C=C.reverse());for(let e=0,t=w.length;e<t;e++){let t=w[e];Sg.isClockWise(t)&&(w[e]=t.reverse())}function T(e){let t=e[0];for(let n=1;n<=e.length;n++){let r=n%e.length,i=e[r],a=i.x-t.x,o=i.y-t.y,s=a*a+o*o,c=Math.max(Math.abs(i.x),Math.abs(i.y),Math.abs(t.x),Math.abs(t.y));s<=10000000000000001e-36*c*c?(e.splice(r,1),n--):t=i}}T(C),w.forEach(T);let E=w.length,D=C;for(let e=0;e<E;e++){let t=w[e];C=C.concat(t)}function O(e,t,n){return t||L(`ExtrudeGeometry: vec does not exist`),e.clone().addScaledVector(t,n)}let k=C.length;function A(e,t,n){let r,i,a,o=e.x-t.x,s=e.y-t.y,c=n.x-e.x,l=n.y-e.y,u=o*o+s*s,d=o*l-s*c;if(Math.abs(d)>2**-52){let d=Math.sqrt(u),f=Math.sqrt(c*c+l*l),p=t.x-s/d,m=t.y+o/d,h=n.x-l/f,g=n.y+c/f,_=((h-p)*l-(g-m)*c)/(o*l-s*c);r=p+o*_-e.x,i=m+s*_-e.y;let v=r*r+i*i;if(v<=2)return new R(r,i);a=Math.sqrt(v/2)}else{let e=!1;o>2**-52?c>2**-52&&(e=!0):o<-(2**-52)?c<-(2**-52)&&(e=!0):Math.sign(s)===Math.sign(l)&&(e=!0),e?(r=-s,i=o,a=Math.sqrt(u)):(r=o,i=s,a=Math.sqrt(u/2))}return new R(r/a,i/a)}let j=[];for(let e=0,t=D.length,n=t-1,r=e+1;e<t;e++,n++,r++)n===t&&(n=0),r===t&&(r=0),j[e]=A(D[e],D[n],D[r]);let ee=[],M,te=j.concat();for(let e=0,t=E;e<t;e++){let t=w[e];M=[];for(let e=0,n=t.length,r=n-1,i=e+1;e<n;e++,r++,i++)r===n&&(r=0),i===n&&(i=0),M[e]=A(t[e],t[r],t[i]);ee.push(M),te=te.concat(M)}let ne;if(p===0)ne=Sg.triangulateShape(D,w);else{let e=[],t=[];for(let n=0;n<p;n++){let r=n/p,i=u*Math.cos(r*Math.PI/2),a=d*Math.sin(r*Math.PI/2)+f;for(let t=0,n=D.length;t<n;t++){let n=O(D[t],j[t],a);oe(n.x,n.y,-i),r===0&&e.push(n)}for(let e=0,n=E;e<n;e++){let n=w[e];M=ee[e];let o=[];for(let e=0,t=n.length;e<t;e++){let t=O(n[e],M[e],a);oe(t.x,t.y,-i),r===0&&o.push(t)}r===0&&t.push(o)}}ne=Sg.triangulateShape(e,t)}let re=ne.length,ie=d+f;for(let e=0;e<k;e++){let t=l?O(C[e],te[e],ie):C[e];_?(b.copy(v.normals[0]).multiplyScalar(t.x),y.copy(v.binormals[0]).multiplyScalar(t.y),x.copy(g[0]).add(b).add(y),oe(x.x,x.y,x.z)):oe(t.x,t.y,0)}for(let e=1;e<=s;e++)for(let t=0;t<k;t++){let n=l?O(C[t],te[t],ie):C[t];_?(b.copy(v.normals[e]).multiplyScalar(n.x),y.copy(v.binormals[e]).multiplyScalar(n.y),x.copy(g[e]).add(b).add(y),oe(x.x,x.y,x.z)):oe(n.x,n.y,c/s*e)}for(let e=p-1;e>=0;e--){let t=e/p,n=u*Math.cos(t*Math.PI/2),r=d*Math.sin(t*Math.PI/2)+f;for(let e=0,t=D.length;e<t;e++){let t=O(D[e],j[e],r);oe(t.x,t.y,c+n)}for(let e=0,t=w.length;e<t;e++){let t=w[e];M=ee[e];for(let e=0,i=t.length;e<i;e++){let i=O(t[e],M[e],r);_?oe(i.x,i.y+g[s-1].y,g[s-1].x+n):oe(i.x,i.y,c+n)}}}(function(){let e=r.length/3;if(l){let e=0,t=k*e;for(let e=0;e<re;e++){let n=ne[e];se(n[2]+t,n[1]+t,n[0]+t)}e=s+p*2,t=k*e;for(let e=0;e<re;e++){let n=ne[e];se(n[0]+t,n[1]+t,n[2]+t)}}else{for(let e=0;e<re;e++){let t=ne[e];se(t[2],t[1],t[0])}for(let e=0;e<re;e++){let t=ne[e];se(t[0]+k*s,t[1]+k*s,t[2]+k*s)}}n.addGroup(e,r.length/3-e,0)})(),function(){let e=r.length/3,t=0;ae(D,t),t+=D.length;for(let e=0,n=w.length;e<n;e++){let n=w[e];ae(n,t),t+=n.length}n.addGroup(e,r.length/3-e,1)}();function ae(e,t){let n=e.length;for(;--n>=0;){let r=n,i=n-1;i<0&&(i=e.length-1);for(let e=0,n=s+p*2;e<n;e++){let n=k*e,a=k*(e+1);ce(t+r+n,t+i+n,t+i+a,t+r+a)}}}function oe(e,t,n){a.push(e),a.push(t),a.push(n)}function se(e,t,i){le(e),le(t),le(i);let a=r.length/3,o=h.generateTopUV(n,r,a-3,a-2,a-1);ue(o[0]),ue(o[1]),ue(o[2])}function ce(e,t,i,a){le(e),le(t),le(a),le(t),le(i),le(a);let o=r.length/3,s=h.generateSideWallUV(n,r,o-6,o-3,o-2,o-1);ue(s[0]),ue(s[1]),ue(s[3]),ue(s[1]),ue(s[2]),ue(s[3])}function le(e){r.push(a[e*3+0]),r.push(a[e*3+1]),r.push(a[e*3+2])}function ue(e){i.push(e.x),i.push(e.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e_(this.parameters.shapes,this.parameters.options,e)}static fromJSON(t,n){let r=[];for(let e=0,i=t.shapes.length;e<i;e++){let i=n[t.shapes[e]];r.push(i)}let i=t.options.extrudePath;return i!==void 0&&(t.options.extrudePath=new dh[i.type]().fromJSON(i)),new e(r,t.options)}},Eg={generateTopUV:function(e,t,n,r,i){let a=t[n*3],o=t[n*3+1],s=t[r*3],c=t[r*3+1],l=t[i*3],u=t[i*3+1];return[new R(a,o),new R(s,c),new R(l,u)]},generateSideWallUV:function(e,t,n,r,i,a){let o=t[n*3],s=t[n*3+1],c=t[n*3+2],l=t[r*3],u=t[r*3+1],d=t[r*3+2],f=t[i*3],p=t[i*3+1],m=t[i*3+2],h=t[a*3],g=t[a*3+1],_=t[a*3+2];return Math.abs(s-u)<Math.abs(o-l)?[new R(o,1-c),new R(l,1-d),new R(f,1-m),new R(h,1-_)]:[new R(s,1-c),new R(u,1-d),new R(p,1-m),new R(g,1-_)]}};function e_(e,t,n){if(n.shapes=[],Array.isArray(e))for(let t=0,r=e.length;t<r;t++){let r=e[t];n.shapes.push(r.uuid)}else n.shapes.push(e.uuid);return n.options=Object.assign({},t),t.extrudePath!==void 0&&(n.options.extrudePath=t.extrudePath.toJSON()),n}var t_=class e extends _m{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,r=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1];super(r,[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type=`IcosahedronGeometry`,this.parameters={radius:e,detail:t}}static fromJSON(t){return new e(t.radius,t.detail)}},n_=class e extends Ed{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new H(p,3)),this.setAttribute(`normal`,new H(m,3)),this.setAttribute(`uv`,new H(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},r_=class e extends Ed{constructor(e=new mh([new R(0,.5),new R(-.5,-.5),new R(.5,-.5)]),t=12){super(),this.type=`ShapeGeometry`,this.parameters={shapes:e,curveSegments:t};let n=[],r=[],i=[],a=[],o=0,s=0;if(Array.isArray(e)===!1)c(e);else for(let t=0;t<e.length;t++)c(e[t]),this.addGroup(o,s,t),o+=s,s=0;this.setIndex(n),this.setAttribute(`position`,new H(r,3)),this.setAttribute(`normal`,new H(i,3)),this.setAttribute(`uv`,new H(a,2));function c(e){let o=r.length/3,c=e.extractPoints(t),l=c.shape,u=c.holes;Sg.isClockWise(l)===!1&&(l=l.reverse());for(let e=0,t=u.length;e<t;e++){let t=u[e];Sg.isClockWise(t)===!0&&(u[e]=t.reverse())}let d=Sg.triangulateShape(l,u);for(let e=0,t=u.length;e<t;e++){let t=u[e];l=l.concat(t)}for(let e=0,t=l.length;e<t;e++){let t=l[e];r.push(t.x,t.y,0),i.push(0,0,1),a.push(t.x,t.y)}for(let e=0,t=d.length;e<t;e++){let t=d[e],r=t[0]+o,i=t[1]+o,a=t[2]+o;n.push(r,i,a),s+=3}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return i_(this.parameters.shapes,e)}static fromJSON(t,n){let r=[];for(let e=0,i=t.shapes.length;e<i;e++){let i=n[t.shapes[e]];r.push(i)}return new e(r,t.curveSegments)}};function i_(e,t){if(t.shapes=[],Array.isArray(e))for(let n=0,r=e.length;n<r;n++){let r=e[n];t.shapes.push(r.uuid)}else t.shapes.push(e.uuid);return t}var a_=class e extends Ed{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new z,d=new z,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new H(p,3)),this.setAttribute(`normal`,new H(m,3)),this.setAttribute(`uv`,new H(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},o_=class e extends Ed{constructor(e=new lh(new z(-1,-1,0),new z(-1,1,0),new z(1,1,0)),t=64,n=1,r=8,i=!1){super(),this.type=`TubeGeometry`,this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:r,closed:i};let a=e.computeFrenetFrames(t,i);this.tangents=a.tangents,this.normals=a.normals,this.binormals=a.binormals;let o=new z,s=new z,c=new R,l=new z,u=[],d=[],f=[],p=[];(function(){for(let e=0;e<t;e++)m(e);m(i===!1?t:0),function(){for(let e=0;e<=t;e++)for(let n=0;n<=r;n++)c.x=e/t,c.y=n/r,f.push(c.x,c.y)}(),h()})(),this.setIndex(p),this.setAttribute(`position`,new H(u,3)),this.setAttribute(`normal`,new H(d,3)),this.setAttribute(`uv`,new H(f,2));function m(i){l=e.getPointAt(i/t,l);let c=a.normals[i],f=a.binormals[i];for(let e=0;e<=r;e++){let t=e/r*Math.PI*2,i=Math.sin(t),a=-Math.cos(t);s.x=a*c.x+i*f.x,s.y=a*c.y+i*f.y,s.z=a*c.z+i*f.z,s.normalize(),d.push(s.x,s.y,s.z),o.x=l.x+n*s.x,o.y=l.y+n*s.y,o.z=l.z+n*s.z,u.push(o.x,o.y,o.z)}}function h(){for(let e=1;e<=t;e++)for(let t=1;t<=r;t++){let n=(r+1)*(e-1)+(t-1),i=(r+1)*e+(t-1),a=(r+1)*e+t,o=(r+1)*(e-1)+t;p.push(n,i,o),p.push(i,a,o)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this.tangents=e.tangents,this.normals=e.normals,this.binormals=e.binormals,this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(t){return new e(new dh[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};function s_(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(l_(i))i.isRenderTargetTexture?(I(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(l_(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function c_(e){let t={};for(let n=0;n<e.length;n++){let r=s_(e[n]);for(let e in r)t[e]=r[e]}return t}function l_(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function u_(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function d_(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:nc.workingColorSpace}var f_={clone:s_,merge:c_},p_=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,m_=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,h_=class extends of{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=p_,this.fragmentShader=m_,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=s_(e.uniforms),this.uniformsGroups=u_(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new V().setHex(r.value);break;case`v2`:this.uniforms[n].value=new R().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new z().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new pc().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new Ts().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new B().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},g_=class extends h_{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},__=class extends of{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new V(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new V(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new R(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new tl,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},v_=class extends of{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=go,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},y_=class extends of{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function b_(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function x_(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var S_=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},C_=class extends S_{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:po,endingEnd:po}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case mo:i=e,o=2*t-n;break;case ho:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case mo:a=e,s=2*n-t;break;case ho:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},w_=class extends S_{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},T_=class extends S_{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},E_=class extends S_{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=n1(n,t,g,y,r);i[p]=e1(x,o,_,b,m)}return i}};function e1(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function t1(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function n1(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=e1(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=t1(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var r1=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=b_(t,this.TimeBufferType),this.values=b_(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:b_(e.times,Array),values:b_(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),x_(e.settings)&&(n.settings={inTangents:b_(e.settings.inTangents,Array),outTangents:b_(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new T_(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new w_(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new C_(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new E_(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case co:t=this.InterpolantFactoryMethodDiscrete;break;case lo:t=this.InterpolantFactoryMethodLinear;break;case uo:t=this.InterpolantFactoryMethodSmooth;break;case fo:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return I(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return co;case this.InterpolantFactoryMethodLinear:return lo;case this.InterpolantFactoryMethodSmooth:return uo;case this.InterpolantFactoryMethodBezier:return fo}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;x_(this.settings)&&(i1(this.settings.inTangents,e),i1(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;x_(this.settings)&&(a1(this.settings.inTangents,e),a1(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(L(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(L(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){L(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){L(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&Eo(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){L(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===uo,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,x_(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function i1(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function a1(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}r1.prototype.ValueTypeName=``,r1.prototype.TimeBufferType=Float32Array,r1.prototype.ValueBufferType=Float32Array,r1.prototype.DefaultInterpolation=lo;var o1=class extends r1{constructor(e,t,n){super(e,t,n)}};o1.prototype.ValueTypeName=`bool`,o1.prototype.ValueBufferType=Array,o1.prototype.DefaultInterpolation=co,o1.prototype.InterpolantFactoryMethodLinear=void 0,o1.prototype.InterpolantFactoryMethodSmooth=void 0;var s1=class extends r1{constructor(e,t,n,r){super(e,t,n,r)}};s1.prototype.ValueTypeName=`color`;var c1=class extends r1{constructor(e,t,n,r){super(e,t,n,r)}};c1.prototype.ValueTypeName=`number`;var l1=class extends S_{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)Ss.slerpFlat(i,0,a,c-o,a,c,s);return i}},u1=class extends r1{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new l1(this.times,this.values,this.getValueSize(),e)}};u1.prototype.ValueTypeName=`quaternion`,u1.prototype.InterpolantFactoryMethodSmooth=void 0;var d1=class extends r1{constructor(e,t,n){super(e,t,n)}};d1.prototype.ValueTypeName=`string`,d1.prototype.ValueBufferType=Array,d1.prototype.DefaultInterpolation=co,d1.prototype.InterpolantFactoryMethodLinear=void 0,d1.prototype.InterpolantFactoryMethodSmooth=void 0;var f1=class extends r1{constructor(e,t,n,r){super(e,t,n,r)}};f1.prototype.ValueTypeName=`vector`;var p1=class extends bl{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new V(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},m1=class extends p1{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(bl.DEFAULT_UP),this.updateMatrix(),this.groundColor=new V(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},h1=new B,g1=new z,_1=new z,v1=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new R(512,512),this.mapType=ri,this.map=null,this.mapPass=null,this.matrix=new B,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new om,this._frameExtents=new R(1,1),this._viewportCount=1,this._viewports=[new pc(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;g1.setFromMatrixPosition(e.matrixWorld),t.position.copy(g1),_1.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(_1),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){h1.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(h1,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(h1)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},y1=new z,b1=new Ss,x1=new z,S1=class extends bl{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new B,this.projectionMatrix=new B,this.projectionMatrixInverse=new B,this.coordinateSystem=wo,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(y1,b1,x1),x1.x===1&&x1.y===1&&x1.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(y1,b1,x1.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){let r=super.updateWorldMatrix(e,t,n);return this.matrixWorld.decompose(y1,b1,x1),x1.x===1&&x1.y===1&&x1.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(y1,b1,x1.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},C1=new z,w1=new R,T1=new R,E1=class extends S1{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=fs*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(ds*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return fs*2*Math.atan(Math.tan(ds*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){C1.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(C1.x,C1.y).multiplyScalar(-e/C1.z),C1.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(C1.x,C1.y).multiplyScalar(-e/C1.z)}getViewSize(e,t){return this.getViewBounds(e,w1,T1),t.subVectors(T1,w1)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(ds*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},e0=class extends S1{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},t0=-90,n0=1,r0=class extends bl{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new E1(t0,n0,e,t);r.layers=this.layers,this.add(r);let i=new E1(t0,n0,e,t);i.layers=this.layers,this.add(i);let a=new E1(t0,n0,e,t);a.layers=this.layers,this.add(a);let o=new E1(t0,n0,e,t);o.layers=this.layers,this.add(o);let s=new E1(t0,n0,e,t);s.layers=this.layers,this.add(s);let c=new E1(t0,n0,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},i0=class extends E1{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},a0=RegExp(`[\\[\\]\\.:\\/]`,`g`),o0=`[^\\[\\]\\.:\\/]`,s0=`((?:WC+[\\/:])*)`.replace(`WC`,o0),c0=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,o0),l0=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,o0),u0=RegExp(`^`+s0+`([^\\[\\]:\\/]+)?`+c0+l0+`$`),d0=[`material`,`materials`,`bones`,`map`],f0=[`__proto__`,`constructor`,`prototype`],p0=class{constructor(e,t,n){let r=n||m0.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},m0=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(a0,``)}static parseTrackName(e){let t=u0.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);d0.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){I(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(f0.includes(r)||f0.includes(n.objectIndex)||f0.includes(i)||f0.includes(a)){L(`PropertyBinding: Can not bind to unsafe property for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){L(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){L(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){L(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){L(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){L(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){L(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){L(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){L(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){L(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){L(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(o[a]===void 0){L(`PropertyBinding: Trying to update property index for track: `+this.path+` but it wasn't found.`,t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};m0.Composite=p0,m0.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},m0.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},m0.prototype.GetterByBindingType=[m0.prototype._getValue_direct,m0.prototype._getValue_array,m0.prototype._getValue_arrayElement,m0.prototype._getValue_toArray],m0.prototype.SetterByBindingTypeAndVersioning=[[m0.prototype._setValue_direct,m0.prototype._setValue_direct_setNeedsUpdate,m0.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[m0.prototype._setValue_array,m0.prototype._setValue_array_setNeedsUpdate,m0.prototype._setValue_array_setMatrixWorldNeedsUpdate],[m0.prototype._setValue_arrayElement,m0.prototype._setValue_arrayElement_setNeedsUpdate,m0.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[m0.prototype._setValue_fromArray,m0.prototype._setValue_fromArray_setNeedsUpdate,m0.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}};function h0(e,t,n,r){let i=g0(r);switch(n){case gi:return e*t;case xi:case Si:return e*t/i.components*i.byteLength;case Ci:case wi:return e*t*2/i.components*i.byteLength;case _i:return e*t*3/i.components*i.byteLength;case vi:case Ti:return e*t*4/i.components*i.byteLength;case Ei:case ea:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case ta:case na:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case ia:case oa:return Math.max(e,16)*Math.max(t,8)/4;case ra:case aa:return Math.max(e,8)*Math.max(t,8)/2;case sa:case ca:case ua:case da:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case la:case fa:case pa:case ma:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case ha:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case ga:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case _a:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case va:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case ya:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case ba:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case xa:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case Sa:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Ca:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case wa:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case Ta:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Ea:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case eo:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case to:case no:case ro:return Math.ceil(e/4)*Math.ceil(t/4)*16;case io:case ao:return Math.ceil(e/4)*Math.ceil(t/4)*8;case oo:case so:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function g0(e){switch(e){case ri:case ii:return{byteLength:1,components:1};case oi:case ai:case ui:return{byteLength:2,components:1};case di:case fi:return{byteLength:2,components:4};case ci:case si:case li:return{byteLength:4,components:1};case mi:case hi:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`188`}})),typeof window<`u`&&(window.__THREE__?I(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`188`);function _0(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function v0(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let a=n.array,o=n.updateRanges;if(e.bindBuffer(r,t),o.length===0)e.bufferSubData(r,0,a);else{o.sort(i);let t=0;for(let e=1;e<o.length;e++){let n=o[t],r=o[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,o[t]=r)}o.length=t+1;for(let t=0,n=o.length;t<n;t++){let n=o[t];e.bufferSubData(r,n.start*a.BYTES_PER_ELEMENT,a,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e,t){return e.start-t.start}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}}}var y0={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},b0=class extends hc{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new lm(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new mm(5,5,5),i=new h_({name:`CubemapFromEquirect`,uniforms:s_(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new rp(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=ei),new r0(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},x0=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new r0(1,10,null),this._boxMesh=new rp(new mm(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let n;return e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=T0(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=w0(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=e,this.render(t,0,n),t}render(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=T0(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=w0(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function S0(e,t,n){return new b0(e,{minFilter:ni,generateMipmaps:t,type:ui,colorSpace:vo,depthBuffer:n})}function C0(e,t,n){return new h_({name:e,uniforms:t,vertexShader:y0.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function w0(e){return C0(e+`EquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function T0(e){return C0(e+`CubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var E0=256,ev=256,tv=512,nv=class{constructor(e){this._cubeMapGenerator=new x0(e,`BackgroundBlur`),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,n=null){let r=t*9-1,i=(r<0?Math.max(r+1,0):2**r)/64,a=Math.min(Math.max(_s(6/i),16),E0),o=Math.min(2*a,ev),s=2/o,c=2/a,l=Math.max(Math.sqrt(Math.max(i*i-c*c/3-s*s/6,0)),.25*c);n!==null&&n.width!==a&&(n.dispose(),n=null),n===null&&(n=S0(a,!1,!1),n.texture.minFilter=ei);let u=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=rv());let d=this._blurMaterial.uniforms;return d.envMap.value=u.texture,d.falloff.value=-.5/(l*l),d.level.value=Math.log2(u.width/o),d.sourceSize.value=o,d.radius.value=a>16?Math.ceil(4*l/s):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,n=e.mapping===301||e.mapping===302?t[0].width||t[0].image.width:t.width/8,r=Math.min(Math.max(_s(n),ev),tv);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=S0(r,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}};function rv(){return C0(`BackgroundBlur`,{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`)}var U={common:{diffuse:{value:new V(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ts},alphaMap:{value:null},alphaMapTransform:{value:new Ts},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ts}},envmap:{envMap:{value:null},envMapRotation:{value:new Ts},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ts}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ts}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ts},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ts},normalScale:{value:new R(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ts},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ts}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ts}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ts}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new V(0xffffff)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new V(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ts},alphaTest:{value:0},uvTransform:{value:new Ts}},sprite:{diffuse:{value:new V(0xffffff)},opacity:{value:1},center:{value:new R(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ts},alphaMap:{value:null},alphaMapTransform:{value:new Ts},alphaTest:{value:0}}},iv={basic:{uniforms:c_([U.common,U.specularmap,U.envmap,U.aomap,U.lightmap,U.fog]),vertexShader:y0.meshbasic_vert,fragmentShader:y0.meshbasic_frag},lambert:{uniforms:c_([U.common,U.specularmap,U.envmap,U.aomap,U.lightmap,U.emissivemap,U.bumpmap,U.normalmap,U.displacementmap,U.fog,U.lights,{emissive:{value:new V(0)},envMapIntensity:{value:1}}]),vertexShader:y0.meshlambert_vert,fragmentShader:y0.meshlambert_frag},phong:{uniforms:c_([U.common,U.specularmap,U.envmap,U.aomap,U.lightmap,U.emissivemap,U.bumpmap,U.normalmap,U.displacementmap,U.fog,U.lights,{emissive:{value:new V(0)},specular:{value:new V(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:y0.meshphong_vert,fragmentShader:y0.meshphong_frag},standard:{uniforms:c_([U.common,U.envmap,U.aomap,U.lightmap,U.emissivemap,U.bumpmap,U.normalmap,U.displacementmap,U.roughnessmap,U.metalnessmap,U.fog,U.lights,{emissive:{value:new V(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:y0.meshphysical_vert,fragmentShader:y0.meshphysical_frag},toon:{uniforms:c_([U.common,U.aomap,U.lightmap,U.emissivemap,U.bumpmap,U.normalmap,U.displacementmap,U.gradientmap,U.fog,U.lights,{emissive:{value:new V(0)}}]),vertexShader:y0.meshtoon_vert,fragmentShader:y0.meshtoon_frag},matcap:{uniforms:c_([U.common,U.bumpmap,U.normalmap,U.displacementmap,U.fog,{matcap:{value:null}}]),vertexShader:y0.meshmatcap_vert,fragmentShader:y0.meshmatcap_frag},points:{uniforms:c_([U.points,U.fog]),vertexShader:y0.points_vert,fragmentShader:y0.points_frag},dashed:{uniforms:c_([U.common,U.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:y0.linedashed_vert,fragmentShader:y0.linedashed_frag},depth:{uniforms:c_([U.common,U.displacementmap]),vertexShader:y0.depth_vert,fragmentShader:y0.depth_frag},normal:{uniforms:c_([U.common,U.bumpmap,U.normalmap,U.displacementmap,{opacity:{value:1}}]),vertexShader:y0.meshnormal_vert,fragmentShader:y0.meshnormal_frag},sprite:{uniforms:c_([U.sprite,U.fog]),vertexShader:y0.sprite_vert,fragmentShader:y0.sprite_frag},background:{uniforms:{uvTransform:{value:new Ts},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:y0.background_vert,fragmentShader:y0.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ts}},vertexShader:y0.backgroundCube_vert,fragmentShader:y0.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:y0.cube_vert,fragmentShader:y0.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:y0.equirect_vert,fragmentShader:y0.equirect_frag},distance:{uniforms:c_([U.common,U.displacementmap,{referencePosition:{value:new z},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:y0.distance_vert,fragmentShader:y0.distance_frag},shadow:{uniforms:c_([U.lights,U.fog,{color:{value:new V(0)},opacity:{value:1}}]),vertexShader:y0.shadow_vert,fragmentShader:y0.shadow_frag}};iv.physical={uniforms:c_([iv.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ts},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ts},clearcoatNormalScale:{value:new R(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ts},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Ts},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ts},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ts},sheen:{value:0},sheenColor:{value:new V(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ts},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ts},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ts},transmissionSamplerSize:{value:new R},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ts},attenuationDistance:{value:0},attenuationColor:{value:new V(0)},specularColor:{value:new V(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ts},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ts},anisotropyVector:{value:new R},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ts}}]),vertexShader:y0.meshphysical_vert,fragmentShader:y0.meshphysical_frag};var av={r:0,b:0,g:0},ov=new B,sv=new Ts;sv.set(-1,0,0,0,1,0,0,0,1);function cv(e,t,n,r,i,a){let o=new V(0),s=i===!0?0:1,c,l,u=null,d=0,f=null,p=new WeakMap,m=null;function h(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=n.mapping;n=(r===301||r===302||r===303||r===304)&&e.backgroundBlurriness>0&&n.isPMREMTexture===!1?g(e):t.get(n)}return n}function g(t){let n=t.background,r=p.get(t);r===void 0&&(r={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){r.texture.removeEventListener(`dispose`,r.onTextureDispose),r.texture=null,r.renderTarget.dispose(),r.renderTarget=null}},p.set(t,r));let i=t.backgroundBlurriness;if(r.texture!==n||r.version!==n.pmremVersion||r.blurriness!==i){let t=n.image;if(!(t&&(n.isCubeTexture===!0?t.length===6&&t.includes(void 0)===!1:t.height>0)))return null;m===null&&(m=new nv(e)),r.renderTarget=m.fromTexture(n,i,r.renderTarget),r.texture!==n&&(r.texture!==null&&r.texture.removeEventListener(`dispose`,r.onTextureDispose),n.addEventListener(`dispose`,r.onTextureDispose),r.texture=n),r.version=n.pmremVersion,r.blurriness=i}return r.renderTarget.texture}function _(t,r){t.getRGB(av,d_(e)),n.buffers.color.setClear(av.r,av.g,av.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,_(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,_(o,s)},render:function(t){let r=!1,i=h(t);i===null?_(o,s):i&&i.isColor&&(_(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=h(n);i&&i.isCubeTexture?(l===void 0&&(l=new rp(new mm(1,1,1),new h_({name:`BackgroundCubeMaterial`,uniforms:s_(iv.backgroundCube.uniforms),vertexShader:iv.backgroundCube.vertexShader,fragmentShader:iv.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(ov.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(sv),l.material.toneMapped=nc.getTransfer(i.colorSpace)!==bo,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new rp(new n_(2,2),new h_({name:`BackgroundMaterial`,uniforms:s_(iv.background.uniforms),vertexShader:iv.background.vertexShader,fragmentShader:iv.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=nc.getTransfer(i.colorSpace)!==bo,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),p=new WeakMap,m!==null&&(m.dispose(),m=null)}}}function lv(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=u(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,l=s[c];l===void 0&&(l={},s[c]=l);let d=l[i.id];d===void 0&&(d={},l[i.id]=d);let f=d[o];return f===void 0&&(f=u(e.createVertexArray()),d[o]=f),f}function u(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function d(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function f(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function p(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function m(e){h(e,0)}function h(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function g(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function _(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function v(n,r,i,a){p();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}g()}function y(){b(),o=!0,a!==i&&(a=i,s(a.object))}function b(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,r,i,c,u){let p=!1,m=l(n,c,i,r);a!==m&&(a=m,s(a.object)),(p=d(n,c,i,u))&&f(n,c,i,u),u!==null&&t.update(u,e.ELEMENT_ARRAY_BUFFER),(p||o)&&(o=!1,v(n,r,i,c),u!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(u).buffer))},reset:y,resetDefaultState:b,dispose:function(){y();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:p,enableAttribute:m,disableUnusedAttributes:g}}function uv(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function dv(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(I(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&I(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&I(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function fv(e){let t=this,n=null,r=0,i=!1,a=!1,o=new rf,s=new Ts,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var pv=256,mv=3,hv=20,gv=256,_v=16,vv=3,yv=new z,bv=new V,xv=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new x0(e,`PMREM`),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=yv}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(bv));let h=new r0(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(pv,_s(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?pv:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=S0(e,!1,!1),n=Math.log2(e)-mv;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=S0(t,!0,e)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=Sv(),this._integrationMaterial=Cv());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/_v);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-vv)a.roughness.value=s,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(gv*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=wv());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._cubeMapGenerator.render(e,0,n),r.envMap.value=e.texture,this._cubeMapGenerator.render(i,0,n)}};function Sv(){return C0(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${gv}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Cv(){return C0(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:_v}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function wv(){return C0(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${hv}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function Tv(e){let t=new WeakMap,n=new WeakMap,r=null;function i(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return o(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new b0(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,c),o(i.texture,n.mapping)}return null}}}return n}function a(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new xv(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||o&&c&&s(c)?(r===null&&(r=new xv(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,l),i.texture):null}}}return t}function o(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function s(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function c(e){let n=e.target;n.removeEventListener(`dispose`,c);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function l(e){let t=e.target;t.removeEventListener(`dispose`,l);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(e,t=!1){return e==null?null:t?a(e):i(e)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function Ev(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&as(`WebGLRenderer: `+e+` extension not supported.`),t}}}function ey(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.count-1:n.count,s=new(r.count>=65535?fd:dd)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function ty(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function ny(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:L(`WebGLInfo: Unknown draw mode:`,r)}}}}function ry(e,t,n){let r=new WeakMap,i=new pc;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new gc(h,p,m,u);g.type=li,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new R(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function iy(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var ay={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function oy(e,t,n,r,i,a){let o=new hc(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new Ed;u.setAttribute(`position`,new H([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new H([0,2,0,0,2,0],2));let d=new g_({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new rp(u,d),p=new e0(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1,x=performance.now();this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new hc(t,n,{type:ui,depthBuffer:!1,stencilBuffer:!1}),c=new hc(t,n,{type:ui,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new dm(t,n),a===!0&&(l.format=bi,l.type=pi)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e){e.toneMapping=_,g=!0;let t=performance.now(),n=(t-x)/1e3;x=t;let r=o,i=s;for(let t=0;t<y.length;t++){let a=y[t];a.enabled!==!1&&(a.render(e,i,r,n),a.needsSwap!==!1&&(r=i,i=i===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},nc.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=ay[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var sy=new fc,cy=new dm(1,1),ly=new fm(1),uy=new gc,dy=new _c,fy=new lm,py=[],my=[],hy=new Float32Array(16),gy=new Float32Array(9),_y=new Float32Array(4);function vy(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=py[i];if(a===void 0&&(a=new Float32Array(i),py[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function yy(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function by(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function xy(e,t){let n=my[t];n===void 0&&(n=new Int32Array(t),my[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function Sy(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function Cy(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(yy(n,t))return;e.uniform2fv(this.addr,t),by(n,t)}}function wy(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(yy(n,t))return;e.uniform3fv(this.addr,t),by(n,t)}}function Ty(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(yy(n,t))return;e.uniform4fv(this.addr,t),by(n,t)}}function Ey(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(yy(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),by(n,t)}else{if(yy(n,r))return;_y.set(r),e.uniformMatrix2fv(this.addr,!1,_y),by(n,r)}}function e2(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(yy(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),by(n,t)}else{if(yy(n,r))return;gy.set(r),e.uniformMatrix3fv(this.addr,!1,gy),by(n,r)}}function t2(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(yy(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),by(n,t)}else{if(yy(n,r))return;hy.set(r),e.uniformMatrix4fv(this.addr,!1,hy),by(n,r)}}function n2(e,t){let n=this.cache;t=Number(t),n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function r2(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(yy(n,t))return;e.uniform2iv(this.addr,t),by(n,t)}}function i2(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(yy(n,t))return;e.uniform3iv(this.addr,t),by(n,t)}}function a2(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(yy(n,t))return;e.uniform4iv(this.addr,t),by(n,t)}}function o2(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function s2(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(yy(n,t))return;e.uniform2uiv(this.addr,t),by(n,t)}}function c2(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(yy(n,t))return;e.uniform3uiv(this.addr,t),by(n,t)}}function l2(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(yy(n,t))return;e.uniform4uiv(this.addr,t),by(n,t)}}function u2(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function d2(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?u2(cy):sy,n.setTexture2D(t||a,i)}function f2(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||dy,i)}function p2(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?u2(ly):fy,n.setTextureCube(t||a,i)}function m2(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||uy,i)}function h2(e){switch(e){case 5126:return Sy;case 35664:return Cy;case 35665:return wy;case 35666:return Ty;case 35674:return Ey;case 35675:return e2;case 35676:return t2;case 5124:case 35670:return n2;case 35667:case 35671:return r2;case 35668:case 35672:return i2;case 35669:case 35673:return a2;case 5125:return o2;case 36294:return s2;case 36295:return c2;case 36296:return l2;case 35678:case 36198:case 36298:case 36306:case 35682:return d2;case 35679:case 36299:case 36307:return f2;case 35680:case 36300:case 36308:case 36293:return p2;case 36289:case 36303:case 36311:case 36292:return m2}}function g2(e,t){e.uniform1fv(this.addr,t)}function _2(e,t){let n=vy(t,this.size,2);e.uniform2fv(this.addr,n)}function v2(e,t){let n=vy(t,this.size,3);e.uniform3fv(this.addr,n)}function y2(e,t){let n=vy(t,this.size,4);e.uniform4fv(this.addr,n)}function b2(e,t){let n=vy(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function x2(e,t){let n=vy(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function S2(e,t){let n=vy(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function C2(e,t){e.uniform1iv(this.addr,t)}function w2(e,t){e.uniform2iv(this.addr,t)}function T2(e,t){e.uniform3iv(this.addr,t)}function E2(e,t){e.uniform4iv(this.addr,t)}function e4(e,t){e.uniform1uiv(this.addr,t)}function t4(e,t){e.uniform2uiv(this.addr,t)}function n4(e,t){e.uniform3uiv(this.addr,t)}function r4(e,t){e.uniform4uiv(this.addr,t)}function i4(e,t,n){let r=this.cache,i=t.length,a=xy(n,i),o;yy(r,a)||(e.uniform1iv(this.addr,a),by(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?u2(cy):sy;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function a4(e,t,n){let r=this.cache,i=t.length,a=xy(n,i);yy(r,a)||(e.uniform1iv(this.addr,a),by(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||dy,a[e])}function o4(e,t,n){let r=this.cache,i=t.length,a=xy(n,i),o;yy(r,a)||(e.uniform1iv(this.addr,a),by(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?u2(ly):fy;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function s4(e,t,n){let r=this.cache,i=t.length,a=xy(n,i);yy(r,a)||(e.uniform1iv(this.addr,a),by(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||uy,a[e])}function c4(e){switch(e){case 5126:return g2;case 35664:return _2;case 35665:return v2;case 35666:return y2;case 35674:return b2;case 35675:return x2;case 35676:return S2;case 5124:case 35670:return C2;case 35667:case 35671:return w2;case 35668:case 35672:return T2;case 35669:case 35673:return E2;case 5125:return e4;case 36294:return t4;case 36295:return n4;case 36296:return r4;case 35678:case 36198:case 36298:case 36306:case 35682:return i4;case 35679:case 36299:case 36307:return a4;case 35680:case 36300:case 36308:case 36293:return o4;case 36289:case 36303:case 36311:case 36292:return s4}}var l4=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=h2(t.type)}},u4=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=c4(t.type)}},d4=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},f4=/(\w+)(\])?(\[|\.)?/g;function p4(e,t){e.seq.push(t),e.map[t.id]=t}function m4(e,t,n){let r=e.name,i=r.length;for(f4.lastIndex=0;;){let a=f4.exec(r),o=f4.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){p4(n,l===void 0?new l4(s,e,t):new u4(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new d4(s),p4(n,e)),n=e}}}var h4=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);m4(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function g4(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var _4=37297,v4=0;function y4(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var b4=new Ts;function x4(e){nc._getMatrix(b4,nc.workingColorSpace,e);let t=`mat3( ${b4.elements.map(e=>e.toFixed(4))} )`;switch(nc.getTransfer(e)){case yo:return[t,`LinearTransferOETF`];case bo:return[t,`sRGBTransferOETF`];default:return I(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function S4(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+y4(e.getShaderSource(t),r)}return i}var C4={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},w4=new z;function T4(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function E4(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function e3(e){return e!==``}function t3(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function n3(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var r3=/^[ \t]*#include +<([\w\d./]+)>/gm;function i3(e){return e.replace(r3,a3)}function a3(e,t){let n=y0[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return i3(n)}var o3=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function s3(e){return e.replace(o3,c3)}function c3(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function l3(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var u3={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},d3={302:`ENVMAP_MODE_REFRACTION`},f3={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function p3(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return u3[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:d3[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:f3[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(e3).join(`
`),p=T4(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(e3).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(e3).join(`
`)).length>0&&(g+=`
`)):(h=[l3(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(e3).join(`
`),g=[l3(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:y0.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=C4[t];return n===void 0?(I(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,y0.colorspace_pars_fragment,function(e,t){let n=x4(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(nc.getLuminanceCoefficients(w4),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${w4.x.toFixed(4)}, ${w4.y.toFixed(4)}, ${w4.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(e3).join(`
`)),o=i3(o),o=t3(o,n),o=n3(o,n),s=i3(s),s=t3(s,n),s=n3(s,n),o=s3(o),s=s3(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=g4(i,i.VERTEX_SHADER,v),x=g4(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=S4(i,b,`vertex`),n=S4(i,x,`fragment`);L(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):I(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new h4(i,m),w=E4(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,_4)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=v4++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var m3=0,h3=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new g3(e),t.set(e,n)),n}},g3=class{constructor(e){this.id=m3++,this.code=e,this.usedTimes=0}};function _3(e,t,n,r,i,a){let o=new nl,s=new h3,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function h(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&I(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=iv[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),ee=e.state.buffers.depth.getReversed(),M=m.isInstancedMesh===!0,te=m.isBatchedMesh===!0,ne=!!i.map,re=!!i.matcap,ie=!!x,ae=ie&&x.isPMREMTexture===!0,oe=!!i.aoMap,se=!!i.lightMap,ce=!!i.bumpMap&&i.wireframe===!1,le=!!i.normalMap,ue=!!i.displacementMap,de=!!i.emissiveMap,fe=!!i.metalnessMap,pe=!!i.roughnessMap,me=i.anisotropy>0,he=i.clearcoat>0,ge=i.diffuseRoughness>0,_e=i.dispersion>0,ve=i.retroreflectivity>0,ye=i.iridescence>0,be=i.sheen>0,xe=i.transmission>0,Se=me&&!!i.anisotropyMap,Ce=he&&!!i.clearcoatMap,we=he&&!!i.clearcoatNormalMap,Te=he&&!!i.clearcoatRoughnessMap,N=ge&&!!i.diffuseRoughnessMap,Ee=ye&&!!i.iridescenceMap,et=ye&&!!i.iridescenceThicknessMap,tt=be&&!!i.sheenColorMap,P=be&&!!i.sheenRoughnessMap,nt=!!i.specularMap,rt=!!i.specularColorMap,it=!!i.specularIntensityMap,at=xe&&!!i.transmissionMap,ot=xe&&!!i.thicknessMap,st=!!i.gradientMap,ct=!!i.alphaMap,lt=i.alphaTest>0,ut=!!i.alphaHash,dt=!!i.extensions,ft=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(ft=e.toneMapping);let pt=ae?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,mt={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:te,batchingColor:te&&m._colorsTexture!==null,instancing:M,instancingColor:M&&m.instanceColor!==null,instancingMorph:M&&m.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:nc.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ne,matcap:re,envMap:ie,envMapMode:ie&&x.mapping,envMapPMREM:ae,envMapMaxLod:ae?pt.length-1:null,envMapSize:ae?pt[0].width:null,aoMap:oe,lightMap:se,bumpMap:ce,normalMap:le,displacementMap:ue,emissiveMap:de,normalMapObjectSpace:le&&i.normalMapType===1,normalMapTangentSpace:le&&i.normalMapType===0,packedNormalMap:le&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:fe,roughnessMap:pe,anisotropy:me,anisotropyMap:Se,clearcoat:he,clearcoatMap:Ce,clearcoatNormalMap:we,clearcoatRoughnessMap:Te,diffuseRoughness:ge,diffuseRoughnessMap:N,dispersion:_e,retroreflection:ve,iridescence:ye,iridescenceMap:Ee,iridescenceThicknessMap:et,sheen:be,sheenColorMap:tt,sheenRoughnessMap:P,specularMap:nt,specularColorMap:rt,specularIntensityMap:it,transmission:xe,transmissionMap:at,thicknessMap:ot,gradientMap:st,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:ct,alphaTest:lt,alphaHash:ut,combine:i.combine,mapUv:ne&&p(i.map.channel),aoMapUv:oe&&p(i.aoMap.channel),lightMapUv:se&&p(i.lightMap.channel),bumpMapUv:ce&&p(i.bumpMap.channel),normalMapUv:le&&p(i.normalMap.channel),displacementMapUv:ue&&p(i.displacementMap.channel),emissiveMapUv:de&&p(i.emissiveMap.channel),metalnessMapUv:fe&&p(i.metalnessMap.channel),roughnessMapUv:pe&&p(i.roughnessMap.channel),anisotropyMapUv:Se&&p(i.anisotropyMap.channel),clearcoatMapUv:Ce&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:we&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Te&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:N&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Ee&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:et&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:tt&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:P&&p(i.sheenRoughnessMap.channel),specularMapUv:nt&&p(i.specularMap.channel),specularColorMapUv:rt&&p(i.specularColorMap.channel),specularIntensityMapUv:it&&p(i.specularIntensityMap.channel),transmissionMapUv:at&&p(i.transmissionMap.channel),thicknessMapUv:ot&&p(i.thicknessMap.channel),alphaMapUv:ct&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(le||me),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(ne||ct),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&le===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ee,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:ft,decodeVideoTexture:ne&&i.map.isVideoTexture===!0&&nc.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:de&&i.emissiveMap.isVideoTexture===!0&&nc.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:dt&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(dt&&i.extensions.multiDraw===!0||te)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return mt.vertexUv1s=c.has(1),mt.vertexUv2s=c.has(2),mt.vertexUv3s=c.has(3),c.clear(),mt},getProgramCacheKey:function(e){let t=[];if(e.shaderID?t.push(e.shaderID):(t.push(e.customVertexShaderID),t.push(e.customFragmentShaderID)),e.defines!==void 0)for(let n in e.defines)t.push(n),t.push(e.defines[n]);return e.isRawShaderMaterial===!1&&(m(t,e),h(t,e)),t.push(e.customProgramCacheKey),t.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=iv[t];n=f_.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new p3(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function v3(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function y3(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function b3(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function x3(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||y3),r.length>1&&r.sort(t||b3),i.length>1&&i.sort(t||b3)}}}function S3(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new x3,e.set(t,[i])):n>=r.length?(i=new x3,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function C3(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new z,color:new V};break;case`SpotLight`:n={position:new z,direction:new z,color:new V,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new z,color:new V,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new z,skyColor:new V,groundColor:new V};break;case`RectAreaLight`:n={color:new V,position:new z,halfWidth:new z,halfHeight:new z}}return e[t.id]=n,n}}}function w3(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new R};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new R,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var T3=0;function E3(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function e6(e){let t=new C3,n=w3(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new z,a=new B,o=new B;return{setup:function(i){let a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0;i.sort(E3);for(let e=0,x=i.length;e<x;e++){let x=i[e],S=x.color,C=x.intensity,w=x.distance,T=null;if(x.shadow&&x.shadow.map&&(T=x.shadow.map.texture.format===1030?x.shadow.map.texture:x.shadow.map.depthTexture||x.shadow.map.texture),x.isAmbientLight)a+=S.r*C,o+=S.g*C,s+=S.b*C;else if(x.isSunLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(x.isDirectionalLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=x.shadow.matrix,g++}r.directional[d]=e,d++}else if(x.isSpotLight){let e=t.get(x);e.position.setFromMatrixPosition(x.matrixWorld),e.color.copy(S).multiplyScalar(C),e.distance=w,e.coneCos=Math.cos(x.angle),e.penumbraCos=Math.cos(x.angle*(1-x.penumbra)),e.decay=x.decay,r.spot[p]=e;let i=x.shadow;if(x.map&&(r.spotLightMap[y]=x.map,y++,i.updateMatrices(x),x.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,x.castShadow){let e=n.get(x);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(x.isRectAreaLight){let e=t.get(x);e.color.copy(S).multiplyScalar(C),e.halfWidth.set(x.width*.5,0,0),e.halfHeight.set(0,x.height*.5,0),r.rectArea[m]=e,m++}else if(x.isPointLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),e.distance=x.distance,e.decay=x.decay,x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=x.shadow.matrix,_++}r.point[f]=e,f++}else if(x.isHemisphereLight){let e=t.get(x);e.skyColor.copy(x.color).multiplyScalar(C),e.groundColor.copy(x.groundColor).multiplyScalar(C),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=U.LTC_FLOAT_1,r.rectAreaLTC2=U.LTC_FLOAT_2):(r.rectAreaLTC1=U.LTC_HALF_1,r.rectAreaLTC2=U.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let x=r.hash;(x.sunLength!==c||x.directionalLength!==d||x.pointLength!==f||x.spotLength!==p||x.rectAreaLength!==m||x.hemiLength!==h||x.numSunShadows!==l||x.numDirectionalShadows!==g||x.numPointShadows!==_||x.numSpotShadows!==v||x.numSpotMaps!==y)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,x.sunLength=c,x.directionalLength=d,x.pointLength=f,x.spotLength=p,x.rectAreaLength=m,x.hemiLength=h,x.numSunShadows=l,x.numDirectionalShadows=g,x.numPointShadows=_,x.numSpotShadows=v,x.numSpotMaps=y,r.version=T3++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function t6(e){let t=new e6(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function n6(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new t6(e),t.set(n,[a])):r>=i.length?(a=new t6(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var r6=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,i6=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,a6=[new z(1,0,0),new z(-1,0,0),new z(0,1,0),new z(0,-1,0),new z(0,0,1),new z(0,0,-1)],o6=[new z(0,-1,0),new z(0,-1,0),new z(0,0,1),new z(0,0,-1),new z(0,-1,0),new z(0,-1,0)],s6=new B,c6=new z,l6=new z;function u6(e,t,n){let r=new om,i=new R,a=new R,o=new pc,s=new v_,c=new y_,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new h_({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new R},radius:{value:4}},vertexShader:r6,fragmentShader:i6}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new Ed;m.setAttribute(`position`,new ud(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new rp(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(I(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){I(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){I(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new hc(i.x,i.y,{format:Ci,type:ui,minFilter:ei,magFilter:ei,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new dm(i.x,i.y,li),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=yi,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=wr,d.map.depthTexture.magFilter=wr}else l.isPointLight?(d.map=new b0(i.x),d.map.depthTexture=new fm(i.x,ci)):(d.map=new hc(i.x,i.y),d.map.depthTexture=new dm(i.x,i.y,ci)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=yi,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=ei,d.map.depthTexture.magFilter=ei):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=wr,d.map.depthTexture.magFilter=wr);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),c6.setFromMatrixPosition(l.matrixWorld),e.position.copy(c6),l6.copy(e.position),l6.add(a6[t]),e.up.copy(o6[t]),e.lookAt(l6),e.updateMatrixWorld(),n.makeTranslation(-c6.x,-c6.y,-c6.z),s6.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(s6,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new hc(i.x,i.y,{format:Ci,type:ui}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=y(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)b(l[e],i,a,o,s,c)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function d6(e,t){let n=new function(){let t=!1,n=new pc,r=null,i=new pc(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ce(e.DEPTH_TEST):le(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=ss[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ce(e.STENCIL_TEST):le(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new V(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,j=0,ee=e.getParameter(e.VERSION);ee.indexOf(`WebGL`)===-1?ee.indexOf(`OpenGL ES`)!==-1&&(j=parseFloat(/^OpenGL ES (\d)/.exec(ee)[1]),A=j>=2):(j=parseFloat(/^WebGL (\d)/.exec(ee)[1]),A=j>=1);let M=null,te={},ne=e.getParameter(e.SCISSOR_BOX),re=e.getParameter(e.VIEWPORT),ie=new pc().fromArray(ne),ae=new pc().fromArray(re);function oe(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let se={};se[e.TEXTURE_2D]=oe(e.TEXTURE_2D,e.TEXTURE_2D,1),se[e.TEXTURE_CUBE_MAP]=oe(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),se[e.TEXTURE_2D_ARRAY]=oe(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),se[e.TEXTURE_3D]=oe(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),ce(e.DEPTH_TEST),r.setFunc(3),pe(!1),me(1),ce(e.CULL_FACE),fe(0);function ce(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function le(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let ue={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ue[103]=e.MIN,ue[104]=e.MAX;let de={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function fe(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(le(e.BLEND),p=!1);else if(p===!1&&(ce(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:L(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:L(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:L(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:L(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(ue[n],ue[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(de[r],de[i],de[o],de[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function pe(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function me(t){t===0?le(e.CULL_FACE):(ce(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function he(t,n,i){t?(ce(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):le(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:ce,disable:le,bindFramebuffer:function(t,n){return t===e.FRAMEBUFFER?l[e.DRAW_FRAMEBUFFER]===n&&l[e.READ_FRAMEBUFFER]===n?!1:(e.bindFramebuffer(e.FRAMEBUFFER,n),l[e.DRAW_FRAMEBUFFER]=n,l[e.READ_FRAMEBUFFER]=n,!0):l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,!0)},getBoundFramebuffer:function(t){return t===e.FRAMEBUFFER&&(t=e.DRAW_FRAMEBUFFER),l[t]||null},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:fe,setMaterial:function(t,a){t.side===2?le(e.CULL_FACE):ce(e.CULL_FACE);let o=t.side===1;a&&(o=!o),pe(o),t.blending===1&&t.transparent===!1?fe(0):fe(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),he(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ce(e.SAMPLE_ALPHA_TO_COVERAGE):le(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:pe,setCullFace:me,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:he,setScissorTest:function(t){t?ce(e.SCISSOR_TEST):le(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),M!==t&&(e.activeTexture(t),M=t)},bindTexture:function(t,n,r){r===void 0&&(r=M===null?e.TEXTURE0+k-1:M);let i=te[r];i===void 0&&(i={type:void 0,texture:void 0},te[r]=i),(i.type!==t||i.texture!==n)&&(M!==r&&(e.activeTexture(r),M=r),e.bindTexture(t,n||se[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=te[M];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){L(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){L(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){L(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){L(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){L(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){L(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){L(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){L(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){L(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){L(`WebGLState:`,e)}},scissor:function(t){ie.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ie.copy(t))},viewport:function(t){ae.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ae.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},M=null,te={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new V(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,ie.set(0,0,e.canvas.width,e.canvas.height),ae.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function f6(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new R,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):es(`canvas`)}function v(e,t,n){let r=1,i=Se(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),I(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&I(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.type===1015&&(t.has(`OES_texture_float_linear`)===!1||t.has(`EXT_color_buffer_float`)===!1)?!1:e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];I(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&((c=t.get(`EXT_texture_norm16`))||I(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?yo:nc.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,I(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function E(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function D(e){k(e.target)}function O(e){A(e.target)}function k(e){e.removeEventListener(`dispose`,D),E(e),j(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function A(e){e.removeEventListener(`dispose`,O),E(e),M(e)}function j(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&ee(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function ee(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function M(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&k(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let te=0;function ne(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function re(t,i){let a=r.get(t);if(t.isVideoTexture&&function(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)I(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)I(`WebGLRenderer: Texture marked for update but image is incomplete`);else{fe(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function ie(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?pe(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let ae={[xr]:e.REPEAT,[Sr]:e.CLAMP_TO_EDGE,[Cr]:e.MIRRORED_REPEAT},oe={[wr]:e.NEAREST,[Tr]:e.NEAREST_MIPMAP_NEAREST,[Er]:e.NEAREST_MIPMAP_LINEAR,[ei]:e.LINEAR,[ti]:e.LINEAR_MIPMAP_NEAREST,[ni]:e.LINEAR_MIPMAP_LINEAR},se={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ce(n,a){let o=a.magFilter,s=a.minFilter;if(a.type===1015&&a.format!==1026&&a.format!==1027&&t.has(`OES_texture_float_linear`)===!1&&((o!==1003||s!==1003&&s!==1004)&&as(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.`),o=wr,s=s!==1003&&s!==1006&&a.mipmaps.length>0?Tr:wr),e.texParameteri(n,e.TEXTURE_WRAP_S,ae[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,ae[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,ae[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,oe[o]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,oe[s]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,se[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function le(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,D),T(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=ne(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&ee(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function ue(e,t,n){return Math.floor(Math.floor(e/n)/t)}function de(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=ue(n.start,r.width,4),c=ue(t.start,r.width,4);n.start<=i+1&&a===c&&ue(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function fe(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=le(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=nc.getPrimaries(nc.workingColorSpace),r=o.colorSpace===``?null:nc.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let r=v(o.image,!1,i.maxTextureSize);r=xe(o,r);let p=a.convert(o.format,o.colorSpace),m=a.convert(o.type),h=S(o.internalFormat,p,m,o.normalized,o.colorSpace,o.isVideoTexture);ce(c,o);let g,_=o.mipmaps,x=o.isVideoTexture!==!0,T=f.__version===void 0||l===!0,E=u.dataReady,D=w(o,r);if(o.isDepthTexture)h=C(o.format===bi,o.type),T&&(x?n.texStorage2D(e.TEXTURE_2D,1,h,r.width,r.height):n.texImage2D(e.TEXTURE_2D,0,h,r.width,r.height,0,p,m,null));else if(o.isDataTexture){if(_.length>0){x&&T&&n.texStorage2D(e.TEXTURE_2D,D,h,_[0].width,_[0].height);for(let t=0,r=_.length;t<r;t++)g=_[t],x?E&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,m,g.data):n.texImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,p,m,g.data);o.generateMipmaps=!1}else x?(T&&n.texStorage2D(e.TEXTURE_2D,D,h,r.width,r.height),E&&de(o,r,p,m)):n.texImage2D(e.TEXTURE_2D,0,h,r.width,r.height,0,p,m,r.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){x&&T&&n.texStorage3D(e.TEXTURE_2D_ARRAY,D,h,_[0].width,_[0].height,r.depth);for(let t=0,i=_.length;t<i;t++)if(g=_[t],o.format!==1023){if(p!==null){if(x){if(E){if(o.layerUpdates.size>0){let r=h0(g.width,g.height,o.format,o.type);for(let i of o.layerUpdates){let a=g.data.subarray(i*r/g.data.BYTES_PER_ELEMENT,(i+1)*r/g.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,i,g.width,g.height,1,p,a)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,g.width,g.height,r.depth,p,g.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,t,h,g.width,g.height,r.depth,0,g.data,0,0)}else I(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else x?E&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,g.width,g.height,r.depth,p,m,g.data):n.texImage3D(e.TEXTURE_2D_ARRAY,t,h,g.width,g.height,r.depth,0,p,m,g.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{x&&T&&n.texStorage2D(e.TEXTURE_2D,D,h,_[0].width,_[0].height);for(let t=0,r=_.length;t<r;t++)g=_[t],o.format===1023?x?E&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,m,g.data):n.texImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,p,m,g.data):p===null?I(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):x?E&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,g.data):n.compressedTexImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,g.data)}}else if(o.isDataArrayTexture){if(x){if(T&&n.texStorage3D(e.TEXTURE_2D_ARRAY,D,h,r.width,r.height,r.depth),E){if(o.layerUpdates.size>0){let t=h0(r.width,r.height,o.format,o.type);for(let i of o.layerUpdates){let a=r.data.subarray(i*t/r.data.BYTES_PER_ELEMENT,(i+1)*t/r.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,i,r.width,r.height,1,p,m,a)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,r.width,r.height,r.depth,p,m,r.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,h,r.width,r.height,r.depth,0,p,m,r.data)}else if(o.isData3DTexture)x?(T&&n.texStorage3D(e.TEXTURE_3D,D,h,r.width,r.height,r.depth),E&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,r.width,r.height,r.depth,p,m,r.data)):n.texImage3D(e.TEXTURE_3D,0,h,r.width,r.height,r.depth,0,p,m,r.data);else if(o.isFramebufferTexture){if(T){if(x)n.texStorage2D(e.TEXTURE_2D,D,h,r.width,r.height);else{let t=r.width,i=r.height;for(let r=0;r<D;r++)n.texImage2D(e.TEXTURE_2D,r,h,t,i,0,p,m,null),t>>=1,i>>=1}}}else if(o.isHTMLTexture){if(typeof e.texElementSubImage2D==`function`){let i=e.canvas,a;if(i.getAttribute(`content`)!==`drawable`&&i.setAttribute(`content`,`drawable`),r.hasAttribute(`drawable`)||r.setAttribute(`drawable`,``),r.parentNode!==i){i.appendChild(r),d.add(o),i.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},i.requestPaint();return}try{a=i.getElementImageDefaultSize(r)}catch(e){if(e.name!==`InvalidStateError`)throw e;i.requestPaint();return}let s=Math.ceil(a.width),c=Math.ceil(a.height);if(s===0||c===0)return;(T||t.__width!==s||t.__height!==c)&&(n.texImage2D(e.TEXTURE_2D,0,e.RGBA8,s,c,0,e.RGBA,e.UNSIGNED_BYTE,null),t.__width=s,t.__height=c),e.texElementSubImage2D(e.TEXTURE_2D,0,0,0,r,{width:s,height:c}),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(_.length>0){if(x&&T){let t=Se(_[0]);n.texStorage2D(e.TEXTURE_2D,D,h,t.width,t.height)}for(let t=0,r=_.length;t<r;t++)g=_[t],x?E&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,p,m,g):n.texImage2D(e.TEXTURE_2D,t,h,p,m,g);o.generateMipmaps=!1}else if(x){if(T){let t=Se(r);n.texStorage2D(e.TEXTURE_2D,D,h,t.width,t.height)}E&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,p,m,r)}else n.texImage2D(e.TEXTURE_2D,0,h,p,m,r);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function pe(t,o,s){if(o.image.length!==6)return;let c=le(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=nc.getPrimaries(nc.workingColorSpace),r=o.colorSpace===``?null:nc.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=xe(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=S(o.internalFormat,g,_,o.normalized,o.colorSpace),T=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=w(o,h),k;if(ce(e.TEXTURE_CUBE_MAP,o),o.isDepthTexture){if(x=C(o.format===bi,o.type),E){if(T)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){T&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let r=0;r<k.length;r++){let i=k[r];o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?I(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(k=o.mipmaps,T&&E){k.length>0&&O++;let t=Se(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<k.length;r++){let i=k[r].image[t].image;T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<k.length;r++){let i=k[r];T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function me(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=S(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),be(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,ye(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function he(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;be(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ye(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ye(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=S(o.internalFormat,c,l,o.normalized,o.colorSpace);be(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ye(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ye(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ge(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?ie(i.depthTexture,0):re(i.depthTexture,0);let u=c.__webglTexture,d=ye(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)be(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)be(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function _e(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)ge(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?ge(i.__webglFramebuffer[0],t,0):ge(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),he(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),he(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let ve=[];function ye(e){return Math.min(i.maxSamples,e.samples)}function be(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function xe(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(nc.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&I(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):L(`WebGLTextures: Unsupported texture color space:`,n)),t}function Se(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=te;return e>=i.maxTextures&&I(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),te+=1,e},this.resetTextureUnits=function(){te=0},this.getTextureUnits=function(){return te},this.setTextureUnits=function(e){te=e},this.setTexture2D=re,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?fe(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?fe(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=ie,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&me(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&_e(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,O),T(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&be(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=ye(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),he(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ce(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)me(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else me(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ce(c,a),me(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ce(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)me(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else me(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&_e(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(be(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(ve.length=0,ve.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&ve.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,ve))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=_e,this.setupFrameBufferTexture=me,this.useMultisampledRTT=be,this.dispose=function(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?A(t):k(t))}m.clear(),d.clear()}}function p6(e,t){return{convert:function(n,r=``){let i,a=nc.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var m6=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,h6=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,g6=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new pm(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new h_({vertexShader:m6,fragmentShader:h6,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new rp(new n_(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},_6=class extends cs{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new g6,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new R,C=null,w=null,T=new E1;T.viewport=new pc;let E=new E1;E.viewport=new pc;let D=[T,E],O=new i0,k=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new Cl,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new Cl,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new Cl,b[e]=t),t.getHandSpace()};function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ee(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,ee),r.removeEventListener(`inputsourceschange`,M);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,ie.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&I(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&I(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,ee),r.addEventListener(`inputsourceschange`,M),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?bi:yi,a=_.stencil?pi:ci);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new hc(d.textureWidth,d.textureHeight,{format:vi,type:ri,depthTexture:new dm(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new hc(f.framebufferWidth,f.framebufferHeight,{format:vi,type:ri,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ie.setContext(r),ie.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function M(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function te(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;te(O,i);for(let e=0;e<a.length;e++)te(a[e],i);O.projectionMatrix.copy(T.projectionMatrix),O.projectionMatrixInverse.copy(T.projectionMatrixInverse),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),ne(e,O,i)};function ne(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=fs*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let re=null,ie=new _0;ie.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new E1,o.layers.enable(n),o.viewport=new pc,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new pm,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}re&&re(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}),this.setAnimationLoop=function(e){re=e},this.dispose=function(){}}},v6=new B,y6=new Ts;y6.set(-1,0,0,0,1,0,0,0,1);function b6(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(v6.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(y6),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function i(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function a(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function o(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function s(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,d_(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,c,l,u,d){c.isNodeMaterial?c.uniformsNeedUpdate=!1:c.isMeshBasicMaterial?r(e,c):c.isMeshLambertMaterial?(r(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshToonMaterial?(r(e,c),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,c)):c.isMeshPhongMaterial?(r(e,c),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshStandardMaterial?(r(e,c),o(e,c),c.isMeshPhysicalMaterial&&s(e,c,d)):c.isMeshMatcapMaterial?(r(e,c),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,c)):c.isMeshDepthMaterial?r(e,c):c.isMeshDistanceMaterial?(r(e,c),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,c)):c.isMeshNormalMaterial?r(e,c):c.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,c),c.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,c)):c.isPointsMaterial?i(e,c,l,u):c.isSpriteMaterial?a(e,c):c.isShadowMaterial?(e.color.value.copy(c.color),e.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}}}function x6(e,t,n,r){let i={},a={};function o(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)s(t[n],e,n,a);else s(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function s(t,n,r,i){if(l(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=f(i,!0);c(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else c(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function c(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function l(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)u(i[n],e,n)===!0&&(t=!0);return t}return u(i,r,a)}function u(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function d(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=f(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function f(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?I(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):I(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function p(t){let n=t.target;n.removeEventListener(`dispose`,p),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(d(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,p));let l=s.program;r.updateUBOMapping(n,l);let u=t.render.frame;a[n.id]!==u&&(o(n),a[n.id]=u)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var S6=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),C6=null;function w6(){return C6===null&&(C6=new _p(S6,16,16,Ci,ui),C6.name=`DFG_LUT`,C6.minFilter=ei,C6.magFilter=ei,C6.wrapS=Sr,C6.wrapT=Sr,C6.generateMipmaps=!1,C6.needsUpdate=!0),C6}var T6=class{constructor(e={}){let{canvas:t=ts(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=ri}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([Ti,wi,Si]),g=new Set([ri,ci,oi,pi,di,fi]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[],intensity:[]},b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=_o;let j=0,ee=0,M=null,te=-1,ne=null,re=new pc,ie=new pc,ae=null,oe=new V(0),se=0,ce=t.width,le=t.height,ue=1,de=null,fe=null,pe=new pc(0,0,ce,le),me=new pc(0,0,ce,le),he=!1,ge=new om,_e=new cm,ve=!1,ye=!1,be=new B,xe=new z,Se=new pc,Ce={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},we=!1;function Te(){return M===null?ue:1}let N=n;function Ee(e,n){return t.getContext(e,n)}let et,tt,P,nt,rt,it,at,ot,st,ct,lt,ut,dt,ft,pt,mt,ht,gt,_t,vt,yt,bt,xt;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r188`),t.addEventListener(`webglcontextlost`,wt,!1),t.addEventListener(`webglcontextrestored`,Tt,!1),t.addEventListener(`webglcontextcreationerror`,Et,!1),N===null){let t=`webgl2`;if((N=Ee(t,e))===null)throw Ee(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}St()}catch(e){throw t.removeEventListener(`webglcontextlost`,wt,!1),t.removeEventListener(`webglcontextrestored`,Tt,!1),t.removeEventListener(`webglcontextcreationerror`,Et,!1),L(`WebGLRenderer: `+e.message),e}function St(){et=new Ev(N),et.init(),yt=new p6(N,et),tt=new dv(N,et,e,yt),P=new d6(N,et),tt.reversedDepthBuffer&&d&&P.buffers.depth.setReversed(!0),O=N.createFramebuffer(),k=N.createFramebuffer(),A=N.createFramebuffer(),nt=new ny(N),rt=new v3,it=new f6(N,et,P,rt,tt,yt,nt),at=new Tv(T),ot=new v0(N),bt=new lv(N,ot),st=new ey(N,ot,nt,bt),ct=new iy(N,st,ot,bt,nt),gt=new ry(N,tt,it),pt=new fv(rt),lt=new _3(T,at,et,tt,bt,pt),ut=new b6(T,rt),dt=new S3,ft=new n6(et),ht=new cv(T,at,P,ct,p,s),mt=new u6(T,ct,tt),xt=new x6(N,nt,tt,P),_t=new uv(N,et,nt),vt=new ty(N,et,nt),nt.programs=lt.programs,T.capabilities=tt,T.extensions=et,T.properties=rt,T.renderLists=dt,T.shadowMap=mt,T.state=P,T.info=nt}m!==1009&&(w=new oy(m,t.width,t.height,o,r,i));let Ct=new _6(T,N);this.xr=Ct,this.getContext=function(){return N},this.getContextAttributes=function(){return N.getContextAttributes()},this.forceContextLoss=function(){let e=et.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=et.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return ue},this.setPixelRatio=function(e){e!==void 0&&e!==ue&&(ue=e,this.setSize(ce,le,!1))},this.getSize=function(e){return e.set(ce,le)},this.setSize=function(e,n,r=!0){Ct.isPresenting?I(`WebGLRenderer: Can't change size while VR device is presenting.`):(ce=e,le=n,t.width=Math.floor(e*ue),t.height=Math.floor(n*ue),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ce*ue,le*ue).floor()},this.setDrawingBufferSize=function(e,n,r){ce=e,le=n,ue=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)L(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){I(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(re)},this.getViewport=function(e){return e.copy(pe)},this.setViewport=function(e,t,n,r){e.isVector4?pe.set(e.x,e.y,e.z,e.w):pe.set(e,t,n,r),P.viewport(re.copy(pe).multiplyScalar(Te()).round())},this.getScissor=function(e){return e.copy(me)},this.setScissor=function(e,t,n,r){e.isVector4?me.set(e.x,e.y,e.z,e.w):me.set(e,t,n,r),P.scissor(ie.copy(me).multiplyScalar(Te()).round())},this.getScissorTest=function(){return he},this.setScissorTest=function(e){P.setScissorTest(he=e)},this.setOpaqueSort=function(e){de=e},this.setTransparentSort=function(e){fe=e},this.getClearColor=function(e){return e.copy(ht.getClearColor())},this.setClearColor=function(){ht.setClearColor(...arguments)},this.getClearAlpha=function(){return ht.getClearAlpha()},this.setClearAlpha=function(){ht.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(M!==null){let t=M.texture.format;e=h.has(t)}if(e){let e=M.texture.type,t=g.has(e),n=ht.getClearColor(),r=ht.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,N.clearBufferuiv(N.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,N.clearBufferiv(N.COLOR,0,v))}else r|=N.COLOR_BUFFER_BIT}t&&(r|=N.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=N.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&N.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,wt,!1),t.removeEventListener(`webglcontextrestored`,Tt,!1),t.removeEventListener(`webglcontextcreationerror`,Et,!1),w!==null&&w.dispose(),ht.dispose(),dt.dispose(),ft.dispose(),it.dispose(),rt.dispose(),at.dispose(),ct.dispose(),st.dispose(),bt.dispose(),xt.dispose(),lt.dispose(),Ct.dispose(),Ct.removeEventListener(`sessionstart`,nn),Ct.removeEventListener(`sessionend`,rn),an.stop()};function wt(e){e.preventDefault(),rs(`WebGLRenderer: Context Lost.`),E=!0}function Tt(){rs(`WebGLRenderer: Context Restored.`),E=!1;let e=nt.autoReset,t=mt.enabled,n=mt.autoUpdate,r=mt.needsUpdate,i=mt.type;St(),nt.autoReset=e,mt.enabled=t,mt.autoUpdate=n,mt.needsUpdate=r,mt.type=i}function Et(e){L(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function en(e){let t=e.target;t.removeEventListener(`dispose`,en),function(e){(function(e){let t=rt.get(e).programs;t!==void 0&&(t.forEach(function(e){lt.releaseProgram(e)}),e.isShaderMaterial||e.isNodeMaterial)&&lt.releaseShaderCache(e)})(e),rt.remove(e)}(t)}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Ce);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=gn(e,t,n,r,i);P.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=st.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;bt.setup(i,r,s,n,c);let h,g=_t;if(c!==null&&(h=ot.get(c),(g=vt).setIndex(h)),i.isMesh)r.wireframe===!0?(P.setLineWidth(r.wireframeLinewidth*Te()),g.setMode(N.LINES)):g.setMode(N.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),P.setLineWidth(e*Te()),i.isLineSegments?g.setMode(N.LINES):i.isLineLoop?g.setMode(N.LINE_LOOP):g.setMode(N.LINE_STRIP)}else i.isPoints?g.setMode(N.POINTS):i.isSprite&&g.setMode(N.TRIANGLES);if(i.isBatchedMesh){if(et.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?ot.get(c).bytesPerElement:1,o=rt.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(N,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function tn(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),ve===!0&&pt.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,fn(e,t,r),e.side=0,e.needsUpdate=!0,fn(e,t,r),e.side=2):fn(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=ft.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),ye=this.localClippingEnabled,(ve=pt.init(this.clippingPlanes,ye))===!0&&pt.setGlobalState(this.clippingPlanes,t),D!==null&&mt.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];tn(o,n,t,e),r.add(o)}else tn(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=rt.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}et.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let F=null;function nn(){an.stop()}function rn(){an.start()}let an=new _0;an.setAnimationLoop(function(e){F&&F(e)}),typeof self<`u`&&an.setContext(self),this.setAnimationLoop=function(e){F=e,Ct.setAnimationLoop(e),e===null?an.stop():an.start()},Ct.addEventListener(`sessionstart`,nn),Ct.addEventListener(`sessionend`,rn),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){L(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=Ct.enabled===!0&&Ct.isPresenting===!0,r=w!==null&&(M===null||n)&&w.begin(T,M);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),Ct.enabled===!0&&Ct.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(Ct.cameraAutoUpdate===!0&&Ct.updateCamera(t),t=Ct.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,M),x=ft.get(e,C.length),x.init(t),x.state.textureUnits=it.getTextureUnits(),C.push(x),be.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?_e.setFromArrayCamera(t):ge.setFromProjectionMatrix(be,wo,t.reversedDepth),ye=this.localClippingEnabled,ve=pt.init(this.clippingPlanes,ye),b=dt.get(e,S.length),b.init(),S.push(b),this.info.render.frame++,Ct.enabled===!0&&Ct.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&on(e,t,-1/0,T.sortObjects)}on(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(de,fe),(we=Ct.enabled===!1||Ct.isPresenting===!1||Ct.hasDepthSensing()===!1)&&ht.addToRenderList(b,e),this.info.autoReset===!0&&this.info.reset(),ve===!0&&pt.beginShadows();let i=x.state.shadowsArray;if(mt.render(i,e,t),ve===!0&&pt.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)cn(n,r,e,i[t]);we&&ht.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];sn(b,e,n,n.viewport)}}else r.length>0&&cn(n,r,e,t),we&&ht.render(e),sn(b,e,t)}M!==null&&ee===0&&(it.updateMultisampleRenderTarget(M),it.updateRenderTargetMipmap(M)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),bt.resetDefaultState(),te=-1,ne=null,C.pop(),C.length>0?(x=C[C.length-1],it.setTextureUnits(x.state.textureUnits),ve===!0&&pt.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function on(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?_e:ge;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&Se.setFromMatrixPosition(e.matrixWorld).applyMatrix4(be);let i=ct.update(e),a=e.material;a.visible&&b.push(e,i,a,n,Se.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?_e:ge;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=ct.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),Se.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),Se.copy(e.boundingSphere.center)),Se.applyMatrix4(e.matrixWorld).applyMatrix4(be)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,Se.z,s,t)}}else a.visible&&b.push(e,i,a,n,Se.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)on(i[e],t,n,r)}function sn(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),ve===!0&&pt.setGlobalState(T.clippingPlanes,n),r&&P.viewport(re.copy(r)),i.length>0&&ln(i,t,n),a.length>0&&ln(a,t,n),o.length>0&&ln(o,t,n),P.buffers.depth.setTest(!0),P.buffers.depth.setMask(!0),P.buffers.color.setMask(!0),P.setPolygonOffset(!1)}function cn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=et.has(`EXT_color_buffer_half_float`)||et.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new hc(1,1,{generateMipmaps:!0,type:e?ui:ri,minFilter:ni,samples:Math.max(4,tt.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:nc.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||re;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(oe),(se=T.getClearAlpha())<1&&T.setClearColor(0xffffff,.5),T.clear(),we&&ht.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),ve===!0&&pt.setGlobalState(T.clippingPlanes,r),ln(e,n,r),it.updateMultisampleRenderTarget(a),it.updateRenderTargetMipmap(a),et.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,un(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(it.updateMultisampleRenderTarget(a),it.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(oe,se),d!==void 0&&(r.viewport=d),T.toneMapping=u}function ln(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&un(o,t,n,s,l,c)}}function un(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function dn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function fn(e,t,n){t.isScene!==!0&&(t=Ce);let r=rt.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=lt.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=lt.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=at.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,en),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return hn(e,s),d}else s.uniforms=lt.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=lt.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=pt.uniform),hn(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=dn(x.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function pn(e,t,n,r,i){let a=rt.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=fn(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function mn(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=h4.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function hn(e,t){let n=rt.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function gn(e,t,n,r,i){t.isScene!==!0&&(t=Ce),it.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=M===null?T.outputColorSpace:M.isXRRenderTarget===!0?M.texture.colorSpace:nc.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=at.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(M===null||M.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=rt.get(r),b=x.state.lights;if(ve===!0&&(ye===!0||e!==ne)){let t=e===ne&&r.id===te;pt.setState(r,e,t)}let S=!1,C=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?S=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==pt.numPlanes||v.numIntersection!==pt.numIntersection)?S=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===dn(x.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(C=!0):S=!0:S=!0:(S=!0,v.__version=r.version);let w=v.currentProgram;(S===!0||C===!0)&&(w=C===!0?pn(r,t,i,s,h):fn(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,w,v));let E=!1,O=!1,k=!1,A=w.getUniforms(),j=v.uniforms;if(P.useProgram(w.program)&&(k=O=E=!0),r.id!==te&&(te=r.id,O=!0),E||ne!==e){P.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(N,`projectionMatrix`,e.projectionMatrix),A.setValue(N,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(N,xe.setFromMatrixPosition(e.matrixWorld)),tt.logarithmicDepthBuffer&&A.setValue(N,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(N,`isOrthographic`,e.isOrthographicCamera===!0),ne!==e&&(ne=e,k=O=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&A.setValue(N,`sunShadowMap`,b.state.sunShadowMap,it),b.state.directionalShadowMap.length>0&&A.setValue(N,`directionalShadowMap`,b.state.directionalShadowMap,it),b.state.spotShadowMap.length>0&&A.setValue(N,`spotShadowMap`,b.state.spotShadowMap,it),b.state.pointShadowMap.length>0&&A.setValue(N,`pointShadowMap`,b.state.pointShadowMap,it)),i.isSkinnedMesh){A.setOptional(N,i,`bindMatrix`),A.setOptional(N,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(N,`boneTexture`,e.boneTexture,it))}i.isBatchedMesh&&(A.setOptional(N,i,`batchingTexture`),A.setValue(N,`batchingTexture`,i._matricesTexture,it),A.setOptional(N,i,`batchingIdTexture`),A.setValue(N,`batchingIdTexture`,i._indirectTexture,it),A.setOptional(N,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(N,`batchingColorTexture`,i._colorsTexture,it));let ee=n.morphAttributes;if((ee.position!==void 0||ee.normal!==void 0||ee.color!==void 0)&&gt.update(i,n,w),(O||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,A.setValue(N,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=w6()),O){if(A.setValue(N,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&_n(j,k),a&&r.fog===!0&&ut.refreshFogUniforms(j,a),ut.refreshMaterialUniforms(j,r,ue,le,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of x.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,e.intensity[t]=n.intensity,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution,j.probesIntensity.value=e.intensity}h4.upload(N,mn(v),j,it)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(h4.upload(N,mn(v),j,it),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(N,`center`,i.center),A.setValue(N,`modelViewMatrix`,i.modelViewMatrix),A.setValue(N,`normalMatrix`,i.normalMatrix),A.setValue(N,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];xt.update(n,w),xt.bind(n,w)}}return w}function _n(e,t){e.ambientLightColor.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return ee},this.getRenderTarget=function(){return M},this.setRenderTargetTextures=function(e,t,n){let r=rt.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),rt.get(e.texture).__webglTexture=t,rt.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=rt.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){M=e,j=t,ee=n;let r=null,i=!1,a=!1;if(e){let o=rt.get(e);if(o.__useDefaultFramebuffer!==void 0){P.bindFramebuffer(N.FRAMEBUFFER,o.__webglFramebuffer),re.copy(e.viewport),ie.copy(e.scissor),ae=e.scissorTest,P.viewport(re),P.scissor(ie),P.setScissorTest(ae),te=-1;return}if(o.__webglFramebuffer===void 0)it.setupRenderTarget(e);else if(o.__hasExternalTextures)it.rebindTextures(e,rt.get(e.texture).__webglTexture,rt.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&rt.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);it.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=rt.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&it.useMultisampledRTT(e)===!1?rt.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,re.copy(e.viewport),ie.copy(e.scissor),ae=e.scissorTest}else re.copy(pe).multiplyScalar(ue).round(),ie.copy(me).multiplyScalar(ue).round(),ae=he;if(n!==0&&(r=O),P.bindFramebuffer(N.FRAMEBUFFER,r)&&P.drawBuffers(e,r),P.viewport(re),P.scissor(ie),P.setScissorTest(ae),i){let r=rt.get(e.texture);N.framebufferTexture2D(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=rt.get(e.textures[t]);N.framebufferTextureLayer(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=rt.get(e.texture);N.framebufferTexture2D(N.FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_2D,t.__webglTexture,n)}te=-1};function vn(e){let t=rt.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=tt.textureFormatReadable(e.format),t.__typeReadable=tt.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){L(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=rt.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){let o=P.getBoundFramebuffer(N.READ_FRAMEBUFFER);P.bindFramebuffer(N.READ_FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&N.readBuffer(N.COLOR_ATTACHMENT0+s);let u=vn(o);if(u.__formatReadable===!1){L(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){L(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&N.readPixels(t,n,r,i,yt.convert(c),yt.convert(l),a)}finally{P.bindFramebuffer(N.READ_FRAMEBUFFER,o)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=rt.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){let o=P.getBoundFramebuffer(N.READ_FRAMEBUFFER);P.bindFramebuffer(N.READ_FRAMEBUFFER,c);let l=e.textures[s],u=l.format,d=l.type;e.textures.length>1&&N.readBuffer(N.COLOR_ATTACHMENT0+s);let f=vn(l);if(f.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(f.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let p=N.createBuffer();N.bindBuffer(N.PIXEL_PACK_BUFFER,p),N.bufferData(N.PIXEL_PACK_BUFFER,a.byteLength,N.STREAM_READ),N.readPixels(t,n,r,i,yt.convert(u),yt.convert(d),0),N.bindBuffer(N.PIXEL_PACK_BUFFER,null),P.bindFramebuffer(N.READ_FRAMEBUFFER,o);let m=N.fenceSync(N.SYNC_GPU_COMMANDS_COMPLETE,0);return N.flush(),await os(N,m,4),N.bindBuffer(N.PIXEL_PACK_BUFFER,p),N.getBufferSubData(N.PIXEL_PACK_BUFFER,0,a),N.bindBuffer(N.PIXEL_PACK_BUFFER,null),N.deleteBuffer(p),N.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;it.setTexture2D(e,0),P.activeTexture(N.TEXTURE0),N.copyTexSubImage2D(N.TEXTURE_2D,n,0,0,o,s,i,a),P.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(e.width*t),s=Math.floor(e.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=yt.convert(t.format),_=yt.convert(t.type),v;t.isData3DTexture?(it.setTexture3D(t,0),v=N.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(it.setTexture2DArray(t,0),v=N.TEXTURE_2D_ARRAY):(it.setTexture2D(t,0),v=N.TEXTURE_2D),P.activeTexture(N.TEXTURE0),P.pixelStorei(N.UNPACK_FLIP_Y_WEBGL,t.flipY),P.pixelStorei(N.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),P.pixelStorei(N.UNPACK_ALIGNMENT,t.unpackAlignment);let y=P.getParameter(N.UNPACK_ROW_LENGTH),b=P.getParameter(N.UNPACK_IMAGE_HEIGHT),x=P.getParameter(N.UNPACK_SKIP_PIXELS),S=P.getParameter(N.UNPACK_SKIP_ROWS),C=P.getParameter(N.UNPACK_SKIP_IMAGES);P.pixelStorei(N.UNPACK_ROW_LENGTH,h.width),P.pixelStorei(N.UNPACK_IMAGE_HEIGHT,h.height),P.pixelStorei(N.UNPACK_SKIP_PIXELS,l),P.pixelStorei(N.UNPACK_SKIP_ROWS,u),P.pixelStorei(N.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=rt.get(e),r=rt.get(t),h=rt.get(n.__renderTarget),g=rt.get(r.__renderTarget);P.bindFramebuffer(N.READ_FRAMEBUFFER,h.__webglFramebuffer),P.bindFramebuffer(N.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(N.framebufferTextureLayer(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,rt.get(e).__webglTexture,i,d+n),N.framebufferTextureLayer(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,rt.get(t).__webglTexture,a,m+n)),N.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,N.DEPTH_BUFFER_BIT,N.NEAREST);P.bindFramebuffer(N.READ_FRAMEBUFFER,null),P.bindFramebuffer(N.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||rt.has(e)){let n=rt.get(e),r=rt.get(t);P.bindFramebuffer(N.READ_FRAMEBUFFER,k),P.bindFramebuffer(N.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?N.framebufferTextureLayer(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):N.framebufferTexture2D(N.READ_FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_2D,n.__webglTexture,i),T?N.framebufferTextureLayer(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):N.framebufferTexture2D(N.DRAW_FRAMEBUFFER,N.COLOR_ATTACHMENT0,N.TEXTURE_2D,r.__webglTexture,a),i===0?T?N.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):N.copyTexSubImage2D(v,a,f,p,l,u,o,s):N.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,N.COLOR_BUFFER_BIT,N.NEAREST);P.bindFramebuffer(N.READ_FRAMEBUFFER,null),P.bindFramebuffer(N.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?N.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?N.compressedTexSubImage3D(v,a,f,p,m,h.width,h.height,c,g,h.data):N.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?N.texSubImage2D(N.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?N.compressedTexSubImage2D(N.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):N.texSubImage2D(N.TEXTURE_2D,a,f,p,o,s,g,_,h);P.pixelStorei(N.UNPACK_ROW_LENGTH,y),P.pixelStorei(N.UNPACK_IMAGE_HEIGHT,b),P.pixelStorei(N.UNPACK_SKIP_PIXELS,x),P.pixelStorei(N.UNPACK_SKIP_ROWS,S),P.pixelStorei(N.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&N.generateMipmap(v),P.unbindTexture()},this.initRenderTarget=function(e){rt.get(e).__webglFramebuffer===void 0&&it.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?it.setTextureCube(e,0):e.isData3DTexture?it.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?it.setTexture2DArray(e,0):it.setTexture2D(e,0),P.unbindTexture()},this.resetState=function(){j=0,ee=0,M=null,P.reset(),bt.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return wo}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=nc._getDrawingBufferColorSpace(e),t.unpackColorSpace=nc._getUnpackColorSpace()}};function E6(e,t,n,r,i,a=!0){let o=document.createElement(`canvas`);o.width=e,o.height=t,i(o.getContext(`2d`,{willReadFrequently:!1}),{w:e,h:t},u(r));let s=new um(o);return s.wrapS=s.wrapT=xr,s.colorSpace=a?_o:``,s.anisotropy=8,s.repeat.set(1/n.x,1/n.y),s}function W(e,t=1){let n=Math.round(e*255);return`rgba(${n},${n},${n},${t})`}function eb(e,t,n,r,i,a,o){for(let s=0;s<i;s++){let i=.5+r()*1.6;e.fillStyle=W(r()<.6?a:1,o*r()),e.fillRect(r()*t,r()*n,i,i)}}var tb=[0,1];function nb(e){return e===0?-1:1}var rb=class{pelvis=new z;pelvisTurn=new z;chest=new z;arms=[ab(),ab()];legs=[ob(),ob()];channels;constructor(){this.channels=[this.pelvis,this.pelvisTurn,this.chest,...this.arms.flatMap(e=>[e.wrist,e.fingers,e.palm,e.elbow,e.grip]),...this.legs.flatMap(e=>[e.ankle,e.toes,e.instep,e.bend])]}copy(e){this.channels.forEach((t,n)=>t.copy(e.channels[n]))}mix(e,t){t<=0||this.channels.forEach((n,r)=>n.lerp(e.channels[r],t))}};function ib(e,t,n){if(!(n<=0))for(let r of Object.keys(e))e[r].lerp(t[r],n)}function ab(){return{wrist:new z,fingers:new z(0,-1,0),palm:new z(1,0,0),elbow:new z(0,0,1),grip:new z}}function ob(){return{ankle:new z,toes:new z(0,0,-1),instep:new z(0,1,0),bend:new z}}var sb=.55,cb=class{shown=new rb;offsets=this.shown.channels.map(()=>new z);offsetVelocity=this.shown.channels.map(()=>new z);velocity=this.shown.channels.map(()=>new z);frequency=12;started=!1;reset(){this.started=!1}switchTo(e,t){this.started&&(this.frequency=t,e.channels.forEach((e,t)=>{this.offsets[t].subVectors(this.shown.channels[t],e),this.offsetVelocity[t].copy(this.velocity[t]).multiplyScalar(sb)}))}apply(e,t){if(!this.started){this.offsets.forEach(e=>e.set(0,0,0)),this.offsetVelocity.forEach(e=>e.set(0,0,0)),this.velocity.forEach(e=>e.set(0,0,0)),this.shown.copy(e),this.started=!0;return}let n=Math.exp(-this.frequency*t);e.channels.forEach((e,r)=>{let i=this.offsets[r],a=this.offsetVelocity[r];lb.copy(a).addScaledVector(i,this.frequency),i.addScaledVector(lb,t).multiplyScalar(n),a.addScaledVector(lb,-this.frequency*t).multiplyScalar(n),e.add(i),t>0&&this.velocity[r].subVectors(e,this.shown.channels[r]).divideScalar(t)}),this.shown.copy(e)}},lb=new z,ub={pelvis:{y:.94},hip:{x:.088,y:.93},knee:{y:.49},ankle:{y:ir},toes:{y:.025,z:-.118},neck:{y:1.475},shoulder:{x:.172,y:1.415},elbow:{y:1.13},wrist:{y:.878},eye:{y:1.66}},db=ub.hip.y-ub.knee.y,fb=ub.knee.y-ub.ankle.y,pb=ub.shoulder.y-ub.elbow.y,mb=ub.elbow.y-ub.wrist.y,hb=.085,gb=.5,_b=[{base:[.002,-.09,-.03],lengths:[.038,.025,.02],radius:.0104},{base:[.003,-.093,-.0102],lengths:[.041,.028,.021],radius:.0107},{base:[.003,-.09,.0097],lengths:[.039,.026,.02],radius:.0102},{base:[.001,-.083,.0285],lengths:[.031,.02,.018],radius:.0092},{base:[-.007,-.024,-.027],lengths:[.038,.032,.027],radius:.011}],vb=new z(-.3,-.74,-.6).normalize(),yb=new z(-.6,-.45,.66),bb=[1.9,1.9,.7],xb=[1.1,.6,.6],Sb=4,Cb=4,wb=3,G={pelvis:0,chest:1,head:2,trolley:3,thigh:e=>4+e*Sb,shin:e=>5+e*Sb,foot:e=>6+e*Sb,toes:e=>7+e*Sb,upperArm:e=>12+e*Cb,forearm:e=>13+e*Cb,wrist:e=>14+e*Cb,hand:e=>15+e*Cb,finger:(e,t,n)=>20+e*_b.length*wb+t*wb+n},Tb=20+2*_b.length*wb,Eb=new z,e8=new z,t8=new z,n8=new B,r8=new B,i8=new z,a8=new z,o8=new z,s8=new z,c8=new z,l8=new z,u8=new z,d8=new tl,f8=class{rest;skeleton;fingerOffsets=new Map;constructor(){this.rest=h8(),this.skeleton=new bp(this.rest.map(()=>{let e=new gp;return e.matrixAutoUpdate=e.matrixWorldAutoUpdate=!1,e}),this.rest.map(e=>e.clone().invert()));for(let e of tb)_b.forEach((t,n)=>{for(let t=0;t<wb;t++){let r=G.finger(e,n,t),i=t===0?G.hand(e):r-1;this.fingerOffsets.set(r,this.rest[i].clone().invert().multiply(this.rest[r]))}})}matrix(e){return this.skeleton.bones[e].matrixWorld}solve(e,t,n){let r=this.matrix(G.pelvis);r.makeRotationFromEuler(d8.set(e.pelvisTurn.x,e.pelvisTurn.y,e.pelvisTurn.z,`YXZ`)),r.setPosition(e.pelvis);let i=this.matrix(G.chest);e8.subVectors(t.neck,e.pelvis).normalize(),t8.set(Math.sin(e.chest.x),0,Math.cos(e.chest.x)),Eb.crossVectors(e8,t8).normalize(),t8.crossVectors(Eb,e8),i.makeBasis(Eb,e8,t8).setPosition(t.neck),this.matrix(G.head).makeRotationFromEuler(d8.set(t.pitch*.8,t.yaw,0,`YXZ`)).setPosition(t.eye);let a=this.matrix(G.trolley);t8.copy(n.direction).negate(),Eb.crossVectors(e8.set(0,1,0),t8).normalize(),e8.crossVectors(t8,Eb),a.makeBasis(Eb,e8,t8).scale(Eb.setScalar(Math.max(n.scale,1e-4))).setPosition(n.position);for(let t of tb)this.solveLeg(t,e.legs[t],r),this.solveArm(t,e.arms[t],e.chest.y,i)}solveLeg(e,t,n){i8.set(nb(e)*ub.hip.x,ub.hip.y-ub.pelvis.y,0).applyMatrix4(n),Eb.setFromMatrixColumn(n,0),l8.subVectors(t.ankle,i8).normalize(),l8.crossVectors(Eb,l8).normalize().addScaledVector(Eb,t.bend.y),p8(i8,t.ankle,db,fb,l8),m8(i8,a8,-1),this.matrix(G.thigh(e)).copy(n8).setPosition(i8),m8(a8,o8,-1),this.matrix(G.shin(e)).copy(n8).setPosition(a8);let r=this.matrix(G.foot(e));t8.copy(t.toes).normalize().negate(),Eb.crossVectors(t.instep,t8).normalize(),e8.crossVectors(t8,Eb),r.makeBasis(Eb,e8,t8).setPosition(o8);let i=this.matrix(G.toes(e));r8.makeRotationX(t.bend.x).setPosition(0,ub.toes.y-ub.ankle.y,ub.toes.z),i.multiplyMatrices(r,r8)}solveArm(e,t,r,i){let a=nb(e);i8.set(a*(ub.shoulder.x+r*1.1),ub.shoulder.y-ub.neck.y+r,.004).applyMatrix4(i),s8.subVectors(t.wrist,i8);let s=s8.length()-(pb+mb)*.93;i8.addScaledVector(s8.normalize(),n(s,0,hb)),p8(i8,t.wrist,pb,mb,t.elbow),m8(i8,a8,1),this.matrix(G.upperArm(e)).copy(n8).setPosition(i8),m8(a8,o8,1),this.matrix(G.forearm(e)).copy(n8).setPosition(a8);let c=this.matrix(G.hand(e));e8.copy(t.fingers).normalize().negate(),Eb.copy(t.palm).multiplyScalar(-a).addScaledVector(e8,a*t.palm.dot(e8)).normalize(),t8.crossVectors(Eb,e8),c.makeBasis(Eb,e8,t8).setPosition(o8);let l=this.matrix(G.wrist(e));e8.subVectors(a8,o8).normalize(),Eb.addScaledVector(e8,-Eb.dot(e8)).normalize(),t8.crossVectors(Eb,e8),l.makeBasis(Eb,e8,t8).setPosition(o8);let u=this.matrix(G.forearm(e)),d=Math.atan2(-Eb.dot(s8.setFromMatrixColumn(u,2)),Eb.dot(s8.setFromMatrixColumn(u,0)));u.multiply(r8.makeRotationY(d*gb*(1-o(Math.abs(d),2.5,Math.PI)))),this.solveFingers(e,t)}solveFingers(e,t){let n=nb(e);_b.forEach((r,i)=>{let a=i===4,o=a?t.grip.y:t.grip.x,s=a?xb:bb,c=a?0:(i-1.5)*.07*Math.min(1,o*4)*(1-o*.7),l=a?0:(1.4-i)*.2*t.grip.z;for(let t=0;t<wb;t++){let r=G.finger(e,i,t),a=t===0?G.hand(e):r-1;d8.set(t===0?l:0,0,-n*(o+c)*s[t],`XYZ`),r8.makeRotationFromEuler(d8),this.matrix(r).multiplyMatrices(this.matrix(a),this.fingerOffsets.get(r)).multiply(r8)}})}dispose(){this.skeleton.dispose()}};function p8(e,t,n,r,i){let a=(n+r)*.998,o=a*.975;s8.subVectors(t,e);let s=Math.max(s8.length(),1e-4);s8.divideScalar(s),s>o&&(s=a-(a-o)*Math.exp(-(s-o)/(a-o))),s=Math.max(s,Math.abs(n-r)+.09);let c=(s*s+n*n-r*r)/(2*s),l=Math.sqrt(Math.max(0,n*n-c*c));c8.copy(i).addScaledVector(s8,-i.dot(s8)).normalize(),a8.copy(e).addScaledVector(s8,c).addScaledVector(c8,l),o8.copy(e).addScaledVector(s8,s),u8.crossVectors(c8,s8)}function m8(e,t,n){e8.subVectors(e,t).normalize(),Eb.copy(u8).multiplyScalar(n),t8.crossVectors(Eb,e8),n8.makeBasis(Eb,e8,t8)}function h8(){let e=Array.from({length:Tb},()=>new B),t=(t,n,r,i=0)=>void e[t].makeTranslation(n,r,i);t(G.pelvis,0,ub.pelvis.y),t(G.chest,0,ub.neck.y),t(G.head,0,ub.eye.y);for(let n of tb){let r=nb(n);t(G.thigh(n),r*ub.hip.x,ub.hip.y),t(G.shin(n),r*ub.hip.x,ub.knee.y),t(G.foot(n),r*ub.hip.x,ub.ankle.y),t(G.toes(n),r*ub.hip.x,ub.toes.y,ub.toes.z);let i=r*ub.shoulder.x;t(G.upperArm(n),i,ub.shoulder.y),t(G.forearm(n),i,ub.elbow.y),t(G.wrist(n),i,ub.wrist.y),t(G.hand(n),i,ub.wrist.y),_b.forEach(({base:t,lengths:a},o)=>{let s=new B;if(o===4){let e=vb.clone(),t=yb.clone().addScaledVector(e,-yb.dot(e)).normalize();e.x*=r,t.x*=r;let n=e.negate(),i=t.multiplyScalar(-r);s.makeBasis(i,n,new z().crossVectors(i,n))}s.setPosition(i+r*t[0],ub.wrist.y+t[1],t[2]);for(let t=0;t<wb;t++)e[G.finger(n,o,t)].copy(s),s.multiply(new B().makeTranslation(0,-a[t],0))})}return e}var g8=new z,_8=new z,v8=new V,y8=class{positions=[];normals=[];uvs=[];colors=[];skinIndices=[];skinWeights=[];indices=[];loft(e,t){let n=e.length,r=e[0].points.length,i=x8(e),a=S8(e);for(let o=0;o<n-1;o++)for(let n=0;n<r;n++){v8.set(t.color(o,n));let s=this.positions.length/3;for(let[s,c]of[[o,n],[o+1,n],[o+1,n+1],[o,n+1]]){let n=c%r;this.vertex(e[s].points[n],i[s][n],a[s][c],e[s].weights,t.shade?.(s,n)??1)}this.quad(s,e[o],e[o+1],n,i[o][n])}return t.capStart&&this.cap(e[0],e[1],t.color(0,0),t.shade?.(0,0)??1),t.capEnd&&this.cap(e[n-1],e[n-2],t.color(n-2,0),t.shade?.(n-1,0)??1),this}vertex(e,t,n,r,i){this.positions.push(e.x,e.y,e.z),this.normals.push(t.x,t.y,t.z),this.uvs.push(n.x,n.y),this.colors.push(v8.r*i,v8.g*i,v8.b*i);for(let e=0;e<4;e++)this.skinIndices.push(r[e]?.[0]??0),this.skinWeights.push(r[e]?.[1]??0)}quad(e,t,n,r,i){let a=(r+1)%t.points.length;g8.subVectors(n.points[a],t.points[r]),_8.subVectors(t.points[a],n.points[r]),g8.cross(_8).dot(i)>=0?this.indices.push(e,e+1,e+2,e,e+2,e+3):this.indices.push(e,e+2,e+1,e,e+3,e+2)}cap(e,t,n,r){let i=b8(e.points),a=i.clone().sub(b8(t.points)).normalize();v8.set(n);let o=this.positions.length/3,s=new R;this.vertex(i,a,s,e.weights,r);for(let t of e.points)this.vertex(t,a,s.set(t.x-i.x,t.z-i.z),e.weights,r);let c=e.points.length;g8.subVectors(e.points[0],i),_8.subVectors(e.points[1],i);let l=g8.cross(_8).dot(a)>=0;for(let e=0;e<c;e++){let t=o+1+e,n=o+1+(e+1)%c;l?this.indices.push(o,t,n):this.indices.push(o,n,t)}}build(){let e=new Ed;return e.setAttribute(`position`,new H(this.positions,3)),e.setAttribute(`normal`,new H(this.normals,3)),e.setAttribute(`uv`,new H(this.uvs,2)),e.setAttribute(`color`,new H(this.colors,3)),e.setAttribute(`skinIndex`,new dd(this.skinIndices,4)),e.setAttribute(`skinWeight`,new H(this.skinWeights,4)),e.setIndex(this.indices),e}};function b8(e){let t=new z;for(let n of e)t.add(n);return t.divideScalar(e.length)}function x8(e){let t=e[0].points.length,n=0,r=e.map((r,i)=>{let a=b8(r.points),o=e[Math.max(0,i-1)].points,s=e[Math.min(e.length-1,i+1)].points;return r.points.map((e,i)=>{g8.subVectors(r.points[(i+1)%t],r.points[(i+t-1)%t]),_8.subVectors(s[i],o[i]);let c=new z().crossVectors(g8,_8).normalize();return n+=c.dot(_8.subVectors(e,a)),c})});return n<0&&r.forEach(e=>e.forEach(e=>e.negate())),r}function S8(e){let t=e[0].points.length,n=e.map(({points:e})=>{let n=0;return Array.from({length:t+1},(r,i)=>i===0?0:n+=e[i%t].distanceTo(e[i-1]))}).reduce((e,n)=>n[t]>e[t]?n:e),r=0;return e.map((t,i)=>(i>0&&(r+=t.points[0].distanceTo(e[i-1].points[0])),n.map(e=>new R(e,r))))}function C8(e,t){let n=2/(e.power??2);return t.map(t=>{let r=Math.sin(t),i=Math.cos(t),a=i>=0?e.rz:e.rzBack??e.rz;return new z(e.x+Math.sign(r)*Math.abs(r)**n*e.rx,e.y,e.z-Math.sign(i)*Math.abs(i)**n*a)})}function w8(e){return Array.from({length:e},(t,n)=>n/e*Math.PI*2)}var T8={trousers:0xc3c9cf,ribbing:9148065,stripe:2900576,top:2373455,yoke:0xc9d2da,skin:0xbf835f,nail:0xd9a488,glove:0xc91318,gloveTrim:8326161,glovePad:2764856,shoe:0xcf1218,shoeWhite:0xeef0ee,outsole:2830907,sock:0xe4e8ea,lining:3818061,steel:0x9aa4ad,graphite:2765114};function E8(e){let t=new y8,n=new y8,r=new y8;cx(t),a5(n),c5(r);for(let i of tb)hx(t,i),xx(n,i),Ex(t,n,i),n5(n,i,e),l5(r,i);return{cloth:t.build(),gear:n.build(),shadow:r.build()}}function ex(e,t,n,r,i){let a=o(e,t,n);return a<=0?[[r,1]]:a>=1?[[i,1]]:[[r,1-a],[i,a]]}function tx(e,t){if(nb(t)<0)for(let t of e)t.x=-t.x;return e}function nx(e,t,n,r){let i=new z,a=new z,o=new z().subVectors(e[e.length-1],e[0]).normalize();return i.crossVectors(o,Math.abs(o.y)>.9?a.set(0,0,1):a.set(0,1,0)).normalize(),a.crossVectors(o,i),e.map((e,o)=>({points:w8(n).map(n=>e.clone().addScaledVector(i,Math.cos(n)*t[o]).addScaledVector(a,Math.sin(n)*t[o])),weights:r(o)}))}var rx=[[.835,.045,.05,.05,.01],[.85,.105,.09,.09,.01],[.885,.158,.106,.118,.01],[.93,.17,.106,.122,.01],[.975,.158,.1,.108,.006],[1.005,.146,.097,.096,.004],[1.03,.143,.098,.094,.004],[1.033,.15,.106,.1,.004],[1.08,.141,.1,.092,.004],[1.14,.139,.1,.092,.006],[1.2,.146,.106,.098,.008],[1.26,.155,.112,.106,.01],[1.32,.163,.112,.112,.012],[1.38,.165,.1,.11,.014],[1.425,.152,.08,.098,.018],[1.46,.105,.06,.078,.022],[1.482,.066,.05,.062,.022],[1.5,.056,.048,.054,.02]],ix=5,ax=7,ox=15;function sx(e){return ex(e,1,1.3,G.pelvis,G.chest)}function cx(e){let t=w8(28),n=rx.map(([e,n,r,i,a])=>({points:C8({x:0,y:e,z:a,rx:n,rz:r,rzBack:i,power:2.35},t),weights:sx(e)}));e.loft(n,{color:e=>e<ix?T8.trousers:e<ax?T8.ribbing:e<ox?T8.top:T8.yoke,shade:e=>e<2||e===6?.6:1,capStart:!0,capEnd:!0})}var lx=[[.985,.07,.085,.095,.086,.006],[.94,.086,.1,.112,.087,.004],[.89,.093,.105,.115,.09,.002],[.835,.093,.106,.108,.09,0],[.77,.09,.104,.1,.09,-.004],[.7,.086,.099,.092,.09,-.004],[.635,.082,.093,.085,.089,-.003],[.58,.079,.089,.081,.088,-.002],[.54,.078,.088,.079,.088,0],[.51,.078,.089,.077,.088,0],[.48,.077,.088,.077,.088,.001],[.45,.076,.083,.081,.088,.003],[.41,.076,.079,.086,.088,.006],[.355,.075,.075,.089,.088,.008],[.295,.072,.071,.084,.088,.008],[.24,.069,.069,.077,.088,.007],[.2,.068,.07,.075,.088,.006],[.17,.065,.069,.073,.088,.006],[.148,.055,.06,.063,.088,.006],[.142,.05,.055,.057,.088,.006],[.112,.048,.054,.056,.088,.006],[.106,.043,.048,.05,.088,.006]],ux=18,dx=(()=>{let e=.17;return[...w8(16).filter(e=>Math.abs(e-Math.PI/2)>.1),Math.PI/2-e,Math.PI/2+e].sort((e,t)=>e-t)})(),fx=dx.findIndex((e,t)=>e<Math.PI/2&&dx[t+1]>Math.PI/2);function px(e,t){return t>.7?ex(t,.82,.99,G.thigh(e),G.pelvis):ex(t,.425,.56,G.shin(e),G.thigh(e))}function mx(e,t){let n=o(e,.15,.17)*(1-o(e,.2,.32)),r=.5-.5*Math.cos(t),i=Math.exp(-(((e-.49)/.09)**2))*r,a=o(e,.68,.86)*(1-r);return n*.055*Math.sin(e*95+2.2*Math.sin(t+.6))+i*.05*Math.sin(e*105+1.4*Math.cos(t))+a*.03*Math.sin(e*38+t*2)+.012*Math.sin(t*3+e*17)}function hx(e,t){let n=lx.map(([e,n,r,i,a,o])=>{let s=C8({x:a,y:e,z:o,rx:n,rz:r,rzBack:i,power:2.15},dx);return s.forEach((t,n)=>{let r=mx(e,dx[n]);t.x+=(t.x-a)*r,t.z+=(t.z-o)*r}),{points:tx(s,t),weights:px(t,e)}});e.loft(n,{color:(e,t)=>e>=ux?T8.ribbing:t===fx?T8.stripe:T8.trousers,shade:(e,t)=>{let n=lx[e][0];return e===ux?.72:e===lx.length-1?.5:1+Math.min(0,mx(n,dx[t]))*5}})}var gx=[[.077,.014,.024,.044,.062],[.07,.027,.013,.04,.088],[.052,.034,.005,.037,.106],[.028,.0365,.002,.035,.108],[0,.037,.002,.033,.106],[-.026,.0375,.002,.031,.1],[-.05,.0395,.002,.029,.09],[-.074,.0425,.001,.027,.078],[-.098,.0455,.001,.026,.067],[-.12,.047,.002,.0255,.0585],[-.142,.0455,.005,.0255,.052],[-.162,.04,.01,.026,.0465],[-.178,.029,.017,.028,.041],[-.187,.014,.024,.03,.035]],_x=13,vx=[[.86,0],[1,.18],[1.08,.55],[1.05,1],[-1.05,1],[-1.08,.55],[-1,.18],[-.86,0]];function yx(e,t){let n=o(t,-.142,-.098);return n<=0?[[G.toes(e),1]]:n>=1?[[G.foot(e),1]]:[[G.toes(e),1-n],[G.foot(e),n]]}function bx(e){return ub.hip.x-.007*o(-e,.05,.17)}function xx(e,t){let n=gx.map(([e,n,r,a])=>({points:tx(vx.map(([t,o])=>new z(bx(e)+t*n,i(r,a,o),e)),t),weights:yx(t,e)}));e.loft(n,{color:(e,t)=>t===7||t===0||t===6?T8.outsole:T8.shoeWhite,capStart:!0,capEnd:!0});let r=gx.map(([e,n,,r,i])=>({points:tx(Array.from({length:_x},(t,a)=>{let o=a/12*Math.PI,s=Math.cos(o);return new z(bx(e)+Math.sign(s)*Math.abs(s)**.62*n*.99,r-.004+(i-r+.004)*Math.sin(o)**.8,e)}),t),weights:yx(t,e)}));e.loft(r,{color:(e,t)=>{let n=t<=3||t>=8;if(e<=1)return T8.shoeWhite;if(e>=10)return t<=1||t>=10?T8.outsole:T8.shoe;let r=Math.min(t,11-t);return n&&e===7-r?T8.shoeWhite:T8.shoe},capStart:!0,capEnd:!0});let a=[{x:ub.hip.x,y:.088,z:.012,rx:.036,rz:.05},{x:ub.hip.x,y:.112,z:.014,rx:.0385,rz:.051},{x:ub.hip.x,y:.12,z:.015,rx:.036,rz:.048},{x:ub.hip.x,y:.112,z:.015,rx:.032,rz:.044}];e.loft(a.map(e=>({points:tx(C8(e,w8(12)),t),weights:[[G.foot(t),1]]})),{color:e=>e===0?T8.shoe:T8.lining});let o=[.085,.115,.145,.165].map(e=>({x:ub.hip.x,y:e,z:.012,rx:.031,rz:.04}));e.loft(o.map(e=>({points:tx(C8(e,w8(10)),t),weights:ex(e.y,.09,.14,G.foot(t),G.shin(t))})),{color:()=>T8.sock});for(let[n,r,i]of[[-.036,.1,.019],[-.053,.0925,.0205],[-.07,.084,.022],[-.087,.0765,.0235]]){let a=[-1,-.5,.5,1].map(e=>new z(bx(n)+e*i,r-Math.abs(e)**2*.011,n+e*.004));e.loft(nx(tx(a,t),[.0035,.0045,.0045,.0035],5,()=>yx(t,n)),{color:()=>T8.shoeWhite,capStart:!0,capEnd:!0})}}var Sx=[[1.468,.022,.028,.008],[1.458,.044,.05,.008],[1.43,.058,.062,.006],[1.39,.06,.063,.003],[1.34,.056,.059,.001],[1.295,.054,.057,0],[1.262,.055,.058,0],[1.258,.047,.05,0]],Cx=[[1.3,.043,.046,0],[1.25,.042,.045,0],[1.2,.039,.042,.001],[1.16,.036,.04,.003],[1.13,.036,.041,.004],[1.1,.0375,.042,.002],[1.06,.038,.042,-.001],[1.01,.034,.038,-.001],[.96,.0285,.032,0],[.92,.0235,.0285,0],[.888,.021,.0275,0],[.87,.02,.0275,0]];function wx(e,t){return t>1.25?ex(t,1.37,1.475,G.upperArm(e),G.chest):t>1.07?ex(t,1.085,1.18,G.forearm(e),G.upperArm(e)):t>.9?ex(t,.9,1.05,G.wrist(e),G.forearm(e)):ex(t,.868,.892,G.hand(e),G.wrist(e))}function Tx(e,t,n){return e.map(([e,r,i,a])=>({points:tx(C8({x:ub.shoulder.x,y:e,z:a,rx:r,rz:i},w8(n)),t),weights:wx(t,e)}))}function Ex(e,t,n){e.loft(Tx(Sx,n,14),{color:e=>e===5?T8.yoke:T8.top,capStart:!0}),t.loft(Tx(Cx,n,12),{color:()=>T8.skin,shade:e=>e<2?.62:1})}var e5=[[.028,.0235,.0305,0,2.2],[.026,.0255,.0325,0,2.2],[.004,.0255,.0325,0,2.3],[.001,.0215,.0295,0,2.3],[-.018,.0205,.0345,0,2.5],[-.042,.0195,.0395,0,2.7],[-.066,.0175,.0415,0,2.7],[-.082,.0148,.0405,0,2.6],[-.093,.011,.0375,0,2.4],[-.099,.006,.032,0,2.2]];function t5(e,t){return e>.02?[[G.wrist(t),1]]:e>.002?[[G.wrist(t),.5],[G.hand(t),.5]]:[[G.hand(t),1]]}function n5(e,t,n){let r=w8(16),i=e5.map(([e,n,i,a,o])=>({points:tx(C8({x:ub.shoulder.x,y:ub.wrist.y+e,z:a,rx:n,rz:i,power:o},r),t),weights:t5(e,t)}));e.loft(i,{color:(e,t)=>{if(e<=2)return T8.glovePad;let n=r[t]+Math.PI/16;return n>Math.PI*1.12&&n<Math.PI*1.88?T8.glovePad:T8.glove},shade:e=>e===3?.7:1,capStart:!0,capEnd:!0}),_b.forEach((r,i)=>r5(e,t,i,n))}function r5(e,t,n,r){let{lengths:i,radius:a}=_b[n],o=n===4,s=e=>G.finger(t,n,e),[c,l,u]=i,d=c,f=c+l,p=f+u,m=o?1.42:1.16,h=[[o?-.012:-.014,m*.92,[[G.hand(t),1]]],[0,m,[[G.hand(t),.5],[s(0),.5]]],[c*.4,o?1.32:1,[[s(0),1]]],[c*.62,o?1.16:.98,[[s(0),1]]],[c*.66,o?1.06:.9,[[s(0),1]]],[d-.003,.95,[[s(0),.7],[s(1),.3]]],[d+.003,.95,[[s(0),.3],[s(1),.7]]],[d+l*.5,.87,[[s(1),1]]],[f-.003,.88,[[s(1),.7],[s(2),.3]]],[f+.003,.87,[[s(1),.3],[s(2),.7]]],[f+u*.5,.8,[[s(2),1]]],[p-.004,.62,[[s(2),1]]],[p,.3,[[s(2),1]]]],g=w8(8),_=r[s(0)],v=nb(t)>0?2:6;e.loft(h.map(([e,t,n])=>({points:C8({x:0,y:-e,z:0,rx:a*t,rz:a*t},g).map(e=>e.applyMatrix4(_)),weights:n})),{color:(e,t)=>{if(e===3)return T8.gloveTrim;if(e<4)return T8.glove;let n=t===v||t===v-1;return e===10&&n?T8.nail:T8.skin},shade:e=>e===4?.7:1,capEnd:!0})}var i5={drop:.14,grip:.18};function a5(e){let t=[[G.trolley,1]],n=(n,r,i,a,o)=>{let s=[new z(...n),new z(...r)];e.loft(nx(s,[i,i],a,()=>t),{color:()=>o,capStart:!0,capEnd:!0})},{drop:r}=i5;for(let e of[-.05,.05])n([-.03,.062,e],[.03,.062,e],.03,12,T8.steel),n([-.052,.062,e],[.052,.062,e],.008,6,T8.graphite);for(let e of[-.045,.045])n([e,.062,-.06],[e,.062,.06],.011,6,T8.graphite),n([e,.066,0],[e,-r,0],.0095,6,T8.graphite);n([-.225,-r,0],[.225,-r,0],.0125,8,T8.graphite);for(let e of[-1,1])n([e*.222,-r,0],[e*.24,-r,0],.017,8,T8.steel)}var o5=.86,s5={color:()=>0xffffff,capStart:!0,capEnd:!0};function c5(e){let t=w8(10),n=rx.filter((e,t)=>t%3==1||t===rx.length-1);e.loft(n.map(([e,n,r,i,a])=>({points:C8({x:0,y:e,z:a,rx:n*o5,rz:r*o5,rzBack:i*o5},t),weights:sx(e)})),s5);let r=[[G.head,1]];e.loft([[1.535,.045,.05,.085],[1.575,.062,.085,.075],[1.64,.074,.098,.085],[1.71,.075,.098,.09],[1.76,.058,.078,.092],[1.785,.025,.035,.092]].map(([e,t,n,i])=>({points:C8({x:0,y:e,z:i,rx:t*1.08,rz:n*1.08},w8(8)),weights:r})),s5);let i=[1.46,1.5,1.56].map(e=>new z(0,e,.035));e.loft(nx(i,[.075,.07,.065],6,e=>e===2?r:[[G.chest,1]]),s5);let a=[[1.75,.16],[1.765,.2],[1.735,.245],[1.67,.27],[1.6,.275]].map(([e,t])=>new z(0,e,t));e.loft(nx(a,[.02,.034,.036,.028,.008],6,()=>r),s5)}function l5(e,t){let n=w8(8),r=(e,t)=>e.filter((n,r)=>r%t===0||r===e.length-1);e.loft(r(lx,2).map(([e,r,i,a,o,s])=>({points:tx(C8({x:o,y:e,z:s,rx:r*o5,rz:i*o5,rzBack:a*o5},n),t),weights:px(t,e)})),s5);let i=[...Sx.slice(1,5),...Cx.slice(2)];e.loft(i.map(([e,n,r,i])=>({points:tx(C8({x:ub.shoulder.x,y:e,z:i,rx:n*o5,rz:r*o5},w8(6)),t),weights:wx(t,e)})),s5),e.loft([[.02,.018,.024],[-.04,.016,.034],[-.09,.016,.036],[-.135,.014,.03],[-.15,.008,.02]].map(([e,n,r])=>({points:tx(C8({x:ub.shoulder.x,y:ub.wrist.y+e,z:0,rx:n,rz:r},w8(6)),t),weights:[[G.hand(t),1]]})),s5),e.loft(r(gx,3).map(([e,n,r,,i])=>{let a=n*o5,o=bx(e);return{points:tx([[a,r+.006],[a,i*.8],[0,i*.94],[-a,i*.8],[-a,r+.006]].map(([t,n])=>new z(o+t,n,e)),t),weights:yx(t,e)}}),s5)}var u5=1.5,d5=class{world;ziplines;constructor(e,t){this.world=e,this.ziplines=t}findEdge(e,t,n,r,i){let a=n,o=!1;for(let n of r>0?[0,-.5*r,.5*r,-r,r]:[0]){let r=-Math.sin(t+n),s=-Math.cos(t+n);for(let t=-.9;t<=2.2;t+=.2){let n=this.world.raycast(e.x,e.y+t,e.z,r,0,s,a);if(!n||n.ny!==0||!n.collider.climb||n.distance>=a)continue;let c=n.collider.y1-e.y;c<-.3||c>2.4||(a=n.distance,o=!0,i.x=n.x,i.y=n.collider.y1,i.z=n.z,i.nx=n.nx,i.nz=n.nz)}}return o}wallDistance(e,t,n,r){return this.world.raycast(e.x,e.y+1.2,e.z,-t,0,-n,u5)?.distance??r}clearance(e,t,n,r,i,a){return this.world.raycast(e,t,n,r,0,i,a)?.distance??a}groundOffset(e,t,n){let r=this.world.supportBelow(e,n,.05,t+.45,t-.45);return r?r.y-t:0}cableNear(e,t,n){let r=1/0;for(let{from:i,to:a}of this.ziplines){let o=Math.hypot(a.x-i.x,a.y-i.y,a.z-i.z),s=(a.x-i.x)/o,c=(a.y-i.y)/o,l=(a.z-i.z)/o,u=(e.x-i.x)*s+(e.y-i.y)*c+(e.z-i.z)*l,d=i.x+s*u,f=i.y+c*u,p=i.z+l*u,m=Math.hypot(e.x-d,e.y-f,e.z-p);m>=r||(r=m,n.x=d+s*t,n.y=f+c*t,n.z=p+l*t,n.dx=s,n.dy=c,n.dz=l)}}},{sin:f5,cos:p5,PI:m5}=Math,h5=new rb,g5={forward:0,height:0,pitch:0,toeBend:0,contact:0},_5=new z;function K(e,t,n,r,i){return e.set(nb(t)*n,r,-i)}function v5(e,t,n,r){e.grip.set(t,n,r)}function y5(e,t,n,r,i){K(e.wrist,t,n,r,i),K(e.fingers,t,.18,.28,.9),K(e.palm,t,.42,-.8,.35),K(e.elbow,t,.8,-.7,-.5),v5(e,.2,.12,.8)}function b5(e,t,n,r,i,a=0){K(e.toes,t,r,f5(n),p5(n)),K(e.instep,t,0,p5(n),-f5(n)),e.bend.set(a,nb(t)*i,0)}function x5(e,t,n){let{eye:r,neck:a}=t,s=o(r.y,1.58,.72);return e.pelvis.set(i(r.x,a.x,.5),r.y-i(.715+n*.25,.39,s),a.z*.75+.02+i(0,.29,s)+n*.45),e.pelvisTurn.set(-n-s*.55,0,0),e.chest.set(0,0,0),s}function S5(e,t){for(let r of tb){let{ankle:i,toes:a}=e.legs[r],o=Math.asin(n(a.y/(a.length()||1),-1,1));i.y=Math.max(i.y,t[r]+sr(o))}}function C5(e,t){for(let n of tb){let{wrist:r}=e.arms[n],i=t.edge.y+.036-r.y;if(i<=0)continue;let a=_5.subVectors(r,t.edge).dot(t.edgeInward);r.y+=i*o(a,-.1,-.02)*+(r.y>t.edge.y-.4)}}function w5(e,t){let{eye:n,time:r}=t,a=x5(e,t,0),o=f5(r*1.7);e.chest.y=o*.003;for(let r of tb){let s=e.arms[r];K(s.wrist,r,.228,n.y-i(.79,.52,a)+o*.004,i(-.07,.24,a)+nb(r)*.012),K(s.fingers,r,-.02,-1,i(.2,.5,a)),K(s.palm,r,-1,0,-.45),K(s.elbow,r,.35,0,-1),v5(s,.36+o*.01,.35,0);let c=e.legs[r],l=t.shuffle+(r===0?0:1),u=Math.max(0,f5(l*m5))*t.shuffleLift,d=r===0?.035:-.035;K(c.ankle,r,i(.095,.13,a),ir+t.ground[r]+u*.07,d-.02-i(0,.05,a)),b5(c,r,-u*.35,.17,i(.14,.45,a))}}function T5(e,n){let{eye:r,stride:a,speed:s,travel:c}=n,l=o(s,2,9.4),u=Math.abs(c)>m5/2,d=x5(e,n,u?0:i(.05,.17,l)),f=p5(a*m5);e.pelvisTurn.y=-f*i(5,9,l)*t,e.pelvisTurn.z=-f5(a*m5)*2.5*t,e.chest.x=f*i(5,10,l)*t;let p=-f5(c),m=-p5(c);for(let t of tb){mr(((a-t)/2%1+1)%1,s,g5);let r=e.legs[t],o=ir+(g5.height-ir)*i(1,.55,d)+n.ground[t],c=g5.forward*i(1,.8,d);K(r.ankle,t,i(.085,.05,l),o,0),r.ankle.x+=e.pelvis.x+p*c,r.ankle.z+=e.pelvis.z-.05+m*c,b5(r,t,g5.pitch*(u?.35:1),.06,i(.06,.3,d),g5.toeBend),E5(e.arms[t],t,n,l,d)}d>0&&(e.pelvis.y=Math.max(e.pelvis.y,r.y-.7))}function E5(e,n,r,o,s){let{neck:c,stride:l}=r,u=nb(n),d=(l+.1)*m5,f=u*(p5(d)+.12*p5(3*d))*.94,p=i(.55,1,o)*i(1,.55,s),m=(i(2,-3,o)+f*46*p)*t,h=(i(84,90,o)+(f>0?7:4)*f)*t,g=i(.1,.32,a(f,-1,1))+.03*u,_=m+h;K(e.fingers,n,-f5(g)*f5(_),-p5(_),f5(_)*p5(g)),K(e.wrist,n,.21,c.y-.06,-c.z),e.wrist.y-=p5(m)*.285,e.wrist.z-=f5(m)*.285,e.wrist.addScaledVector(e.fingers,.252),e.wrist.y+=(n===1?.012:0)*o;let v=u*f5(d)*.16;e.fingers.y-=v*.8+.06,K(e.palm,n,-1,-.45,.1-v),K(e.elbow,n,.42,-.5,-1),v5(e,.9+.05*f,.95,0)}function e7(e,t,n){let{eye:r}=t;for(let t of tb){let i=h5.arms[t];K(i.wrist,t,.25,r.y-.33,.47),K(i.fingers,t,.05,.12,1),K(i.palm,t,.25,-.9,.2),K(i.elbow,t,.9,-.5,-.5),v5(i,.14,.1,.75),ib(e.arms[t],i,n)}}function t7(e,t,n){e.addScaledVector(t.wallNormal,n-t.wallDistance-e.dot(t.wallNormal))}function n7(e,t,n,r,i,a){let{edge:o,edgeInward:s}=n;return _5.set(-s.z,0,s.x).multiplyScalar(nb(t)*r),e.copy(o).add(_5).addScaledVector(s,i).setY(o.y+a)}function r7(e,t,n,r,i,a){e.ankle.lerp(K(_5,t,n,r,i),a)}var i7={ground:function(e,t){w5(e,t),T5(h5,t),e.mix(h5,o(t.speed,.3,2.4)),e7(e,t,t.brace)},air:function(e,n){let{eye:r,time:a,verticalSpeed:s}=n;x5(e,n,.04);let c=o(s,-2,6.5),l=o(-s,13,19),u=Math.floor(n.stride)+1&1;for(let n of tb){let o=nb(n),s=n===u,d=f5(a*8+(s?0:m5))*l,f=e.legs[n];s?(K(f.ankle,n,.09,i(.11,.44,c),i(.28,.26,c)),b5(f,n,i(6,-22,c)*t,.06,.08)):(K(f.ankle,n,.1,i(.17,.33,c),i(.03,-.52,c)),b5(f,n,i(-14,-72,c)*t,.06,.1)),f.ankle.y+=e.pelvis.y-.935+d*.08,f.ankle.z+=e.pelvis.z-.05-d*.16;let p=e.arms[n],m=h5.arms[n],h=f5(a*4.6+n*1.9)*.014;y5(m,n,.4-(s?0:.03),r.y-(s?.3:.24)+h,.36),m.fingers.y+=h*5;let g=a*11+n*1.3;m.wrist.y+=f5(g)*.12*l,m.wrist.z-=p5(g)*.13*l,s?(K(p.wrist,n,.35,r.y-.42,-.06),K(p.fingers,n,.3,-.35,.75),K(p.palm,n,-.5,-.9,0),K(p.elbow,n,.5,.1,-1),v5(p,.4,.4,.2)):(K(p.wrist,n,.18,r.y-.2,.4),K(p.fingers,n,-.1,.6,.8),K(p.palm,n,-1,-.1,.1),K(p.elbow,n,.5,-.9,-.3),v5(p,.42,.4,.2)),ib(p,m,1-c),e.chest.x+=s?o*-7*t*c:0}e7(e,n,n.brace)},slide:function(e,n){let{eye:r,time:i}=n,a=Math.max(0,r.y-.72),o=f5(i*31)*.004;e.pelvis.set(.02,.165+a*.8,-.27),e.pelvisTurn.set(.85,0,-.06),e.chest.set(-.1,0,0);let s=e.legs[0];K(s.ankle,0,.115,.135+o,1.07),b5(s,0,58*t,.12,.12);let c=e.legs[1];K(c.ankle,1,.135,.1+o,.76),b5(c,1,14*t,.15,.2,.1),y5(e.arms[0],0,.38,r.y-.19+o,.4);let l=e.arms[1];K(l.wrist,1,.4,.075+a*.6,-.12),K(l.fingers,1,.55,-.25,-.6),K(l.palm,1,0,-1,0),K(l.elbow,1,.8,.5,-.6),v5(l,.12,.1,.8)},wallRun:function(e,n){let{eye:r,neck:i,stride:a,speed:s,wallNormal:c,wallSide:l}=n,u=nb(l),d=p5(a*m5);e.pelvis.set(r.x+u*.1,r.y-.725,i.z+.06),e.pelvisTurn.set(-.14,-d*8*t,u*14*t),e.chest.set(d*6*t,0,0);for(let t of tb){mr(((a-t)/2%1+1)%1,s,g5);let r=Math.max(0,g5.height-ir),i=e.legs[t];i.ankle.set(0,.16+r*.62,e.pelvis.z-.05-g5.forward),t7(i.ankle,n,.112+r*.34);let l=1-o(r,.02,.25);b5(i,t,g5.pitch,0,0,g5.toeBend),i.instep.addScaledVector(c,1.5*l),i.bend.y=c.x*.34}let f=e.arms[l];K(f.wrist,l,.4,r.y-.1+f5(a*m5*2)*.012,.45+d*u*.025),t7(f.wrist,n,.034),f.fingers.set(0,.62,-.78).addScaledVector(c,-.08),f.palm.copy(c).negate(),K(f.elbow,l,1,-.4,-.3),v5(f,.08,.05,.75);let p=+(l===0);y5(e.arms[p],p,.4,r.y-.27+d*u*.05,.32-d*u*.09)},vault:function(e,n){let{eye:r,neck:a,progress:s}=n,c=-n.edge.z,l=o(s,0,.42)*(1-o(s,.72,1));e.pelvis.set(r.x+.13*l,r.y-i(.72,.43,l),a.z+i(.04,.16,l)-.2*o(s,.5,.8)),e.pelvisTurn.set(i(-.15,-.8,l)+.7*o(s,.5,.75),.25*l,-.25*l),e.chest.set(0,.012*l,0);let u=o(s,.08,.42),d=o(s,.42,.72),f=o(s,.82,1);for(let a of tb){let s=a===1,{ankle:l,bend:p,toes:m}=e.legs[a];l.set(s?.1:-.08,s?.3:.16,s?-.12:.5),l.lerp(_5.set(s?.36:.25,s?.32:.26,s?.02:.34),u),l.lerp(_5.set(s?.31:.17,s?.47:.36,s?-.68:-.5),d),l.lerp(_5.set(s?.1:-.09,s?.13:.17,s?-.36:-.12),f),b5(e.legs[a],a,i(i(-35,25,d),2,f)*t,.08,0),m.x+=.5*u*(1-d),p.y=i(.1,.75,u*(1-d))*(1-f);let h=e.arms[a];K(h.wrist,a,.2,r.y-.22,.47),K(h.fingers,a,0,.35,1),K(h.palm,a,-.1,-1,.35),K(h.elbow,a,.8,-.6,-.4),v5(h,.12,.1,.6);let g=h5.arms[a];n7(g.wrist,a,n,.2,.2,.036),g.fingers.set(0,-.06,-1),g.palm.set(0,-1,.06),K(g.elbow,a,.75,.2,-.8),v5(g,.05,.05,.75),ib(h,g,1-o(c,.5,.95));let _=s?o(-c,-.3,.55):o(-c,-.05,1),v=h5.arms[a];y5(v,a,.37,r.y-.25,.36),ib(h,v,_)}},mantle:function(e,r){let{eye:a,neck:s,progress:c,edge:l}=r,u=-l.z,d=o(c,.3,.7);e.pelvis.set(a.x,a.y-i(.72,.52,d),s.z+i(.02,.2,d)-.1*o(c,.75,1)),e.pelvisTurn.set(-.7*d,0,0),e.chest.set(0,0,0);let f=o(l.y-a.y,-.42,-.02),p=o(c,.66,1);for(let s of tb){let l=e.arms[s];n7(l.wrist,s,r,.19,i(.17,-.035,f),i(.036,-.045,f)),l.fingers.set(0,i(-.05,.85,f),i(-1,-.55,f)),l.palm.set(0,i(-1,-.5,f),i(.05,-.85,f)),K(l.elbow,s,.6,i(.35,-.9,f),i(-.8,-.2,f)),v5(l,i(.06,.42,f),.15,.45);let d=h5.arms[s];K(d.wrist,s,.27,a.y-.36,.3),K(d.fingers,s,.1,.1,1),K(d.palm,s,-.7,-.7,0),K(d.elbow,s,.5,-.4,-1),v5(d,.35,.3,.3),ib(l,d,p);let m=s===1,h=e.legs[s],g=n(u-.1,.05,.45),_=o(c,m?.2:.45,m?.6:.95);K(h.ankle,s,.1,m?.34:.2,g*(m?1:.85)),r7(h,s,.11,m?.2:.3,m?.16:-.3,_),r7(h,s,.1,m?ir:.2,m?.08:-.42,p),b5(h,s,i(m?40:25,m?-5:-50,_)*t,.08,.29)}},zip:function(e,n){let{eye:r,neck:i,stateTime:a,trolley:s}=n,c=o(a,.1,.9),l=f5(a*1.9-.9)*c,u=f5(a*1.9)*c;e.pelvis.set(r.x+u*.03,r.y-.735,i.z-.1-l*.03),e.pelvisTurn.set(.32+l*.05,0,u*.05),e.chest.set(0,.05,1);for(let t of tb){let n=e.arms[t];K(n.fingers,t,.02,.84,.54),K(n.palm,t,0,-.54,.84),n.wrist.copy(s).setY(s.y-i5.drop),n.wrist.x+=nb(t)*i5.grip,n.wrist.addScaledVector(n.fingers,-.088).addScaledVector(n.palm,-.03),K(n.elbow,t,1,-.2,.1),v5(n,.92,.46,0)}let d=e.legs[0];K(d.ankle,0,.1-u*.05,r.y-.66+l*.03,.73+l*.04),b5(d,0,38*t,.1,.1);let f=e.legs[1];K(f.ankle,1,.12+u*.05,r.y-.98+l*.02,.5+l*.09),b5(f,1,6*t,.1,.12)}},a7={ground:15,air:12,slide:13,wallRun:14,vault:25,mantle:24,zip:15},o7=.85,s7=.55,c7=.17,l7=.4,u7=class{group=new xl;rig=new f8;contacts;geometries=[];pose=new rb;blender=new cb;state=null;yaw=null;time=0;brace=0;braceTime=1/0;edge={x:0,y:0,z:0,nx:0,nz:1};cable={x:0,y:0,z:0,dx:0,dy:0,dz:-1};feet=new z;input={eye:new z,neck:new z,time:0,stateTime:0,progress:0,stride:0,speed:0,verticalSpeed:0,travel:0,brace:0,shuffle:0,shuffleLift:0,ground:[0,0],wallSide:1,wallNormal:new z(-1,0,0),wallDistance:F.body.radius,edge:new z,edgeInward:new z(0,0,-1),trolley:new z};head={eye:this.input.eye,neck:this.input.neck,yaw:0,pitch:0};trolley={position:this.input.trolley,direction:new z(0,0,-1),scale:0};constructor(e,t,n){this.contacts=new d5(t,n);let{cloth:r,gear:i,shadow:a}=E8(this.rig.rest),o=e.track(E6(128,128,{x:.064,y:.064},71,(e,{w:t,h:n},r)=>{e.fillStyle=W(.97),e.fillRect(0,0,t,n);for(let i=0;i<t;i+=8){e.fillStyle=W(.62,.42),e.fillRect(i,0,3,n);for(let t=0;t<n;t+=4)e.fillStyle=W(r(),.1),e.fillRect(i,t,8,2)}}));this.addMesh(r,e.standard({map:o,roughness:.94})),this.addMesh(i,e.standard({roughness:.58}));let s=e.own(new ff({colorWrite:!1,depthWrite:!1})),c=this.addMesh(a,s);c.castShadow=!0,c.receiveShadow=!1}addMesh(e,t){let n=new hp(e,t);return n.bindMode=br,n.bind(this.rig.skeleton,new B),n.frustumCulled=!1,n.receiveShadow=!0,this.geometries.push(e),this.group.add(n),n}reset(){this.state=null,this.yaw=null,this.brace=0,this.braceTime=1/0,this.trolley.scale=0,this.blender.reset()}handleEvent(e){e.type===`land`&&(this.brace=i(.12,1,o(e.impact,10.5,17)),this.braceTime=0)}update(e,t,r,a,o=1){if(!this.group.visible)return;this.time+=e,this.feet.set(i(t.previousPosition.x,t.position.x,o),i(t.previousPosition.y,t.position.y,o),i(t.previousPosition.z,t.position.z,o));let s=t.state!==this.state;s&&this.enter(t,r.rotation.y),this.state=t.state;let c=this.turnHips(e,t,r.rotation.y);this.group.position.copy(this.feet),this.group.rotation.y=c,this.gatherInput(e,t,r,c,o),a&&(this.input.shuffleLift*=.5),i7[t.state](this.pose,this.input),s&&this.blender.switchTo(this.pose,a7[t.state]),this.blender.apply(this.pose,e),t.grounded&&S5(this.pose,this.input.ground),(t.state===`vault`||t.state===`mantle`)&&C5(this.pose,this.input),(t.state===`air`||t.state===`ground`)&&this.keepHandsOffWalls(c),this.trolley.scale=n(this.pose.chest.z*1.15,0,1),this.rig.solve(this.pose,this.head,this.trolley)}enter(e,t){let{edge:n}=this;if(e.state===`vault`||e.state===`mantle`){let r=e.state===`vault`,i=r?p7(e):t;if(this.contacts.findEdge(e.position,i,r?3.2:1.3,r?0:.9,n))return;n.nx=Math.sin(i),n.nz=Math.cos(i),n.x=e.position.x-n.nx*.5,n.y=e.position.y+(r?0:.8),n.z=e.position.z-n.nz*.5}}turnHips(e,t,r){let{state:i,speed:a}=t,c=p7(t),u=this.yaw??r,d=13;if(i===`mantle`)u=Math.atan2(this.edge.nx,this.edge.nz);else if(i===`vault`||i===`slide`||i===`zip`||i===`wallRun`)u=c;else if(a>.7){let e=l(c-r);Math.abs(e)>1.9&&(e=l(e+Math.PI)),u=r+n(e,-.85,o7)}else{let e=l(r-u);Math.abs(e)>s7&&(u=r-Math.sign(e)*s7*.98),d=9}let f=this.yaw??u,p=l(f+l(u-f)*(1-Math.exp(-d*e))),m=Math.abs(l(p-f)),{input:h}=this,g=e>0&&a<.7?o(m/e,.15,1.6):0;return h.shuffleLift=s(h.shuffleLift,g,14,e),h.shuffle+=m/.42,this.yaw=p,p}keepHandsOffWalls(e){let{feet:t}=this,n=Math.sin(e),r=Math.cos(e);for(let e of tb){let{wrist:i,fingers:a}=this.pose.arms[e],s=Math.hypot(i.x,i.z);if(s<.05)continue;let[c,l]=[i.x/s,i.z/s],u=s+c7,d=t.y+i.y,f=this.contacts.clearance(t.x,d,t.z,c*r+l*n,l*r-c*n,u+.1),p=Math.min(s-.05,u+.05-f);p<=0||(i.x-=c*p,i.z-=l*p,a.lerp(f7,o(p,0,.2)*.9).normalize())}}gatherInput(e,t,n,r,i){let{input:a,feet:c,edge:u,cable:d}=this,{x:f,y:p}=n.rotation;a.time=this.time,a.stateTime=t.stateTime,a.progress=t.moveProgress,a.stride=rr(t,i),a.speed=t.speed,a.verticalSpeed=t.velocity.y,a.travel=t.speed>.7?l(p7(t)-r):0,this.braceTime+=e,a.brace=this.brace*(1-o(this.braceTime,.16+this.brace*.12,.36+this.brace*.3)),this.toBody(n.position,r,a.eye);let m=p-r,h=Math.sin(Math.max(0,-f)),g=.08+.13*h;a.neck.set(Math.sin(m)*g,-.185+.045*h,Math.cos(m)*g).add(a.eye),this.head.yaw=m,this.head.pitch=f;for(let n of tb){let i=this.pose.legs[n].ankle,o=c.x+i.x*Math.cos(r)+i.z*Math.sin(r),l=c.z-i.x*Math.sin(r)+i.z*Math.cos(r),u=t.state===`ground`?this.contacts.groundOffset(o,c.y,l):0;a.ground[n]=s(a.ground[n],u,18,e)}if(t.state===`wallRun`){let{wallNormalX:e,wallNormalZ:n}=t;a.wallSide=+(t.wallSide>0),this.turnToBody(e,0,n,r,a.wallNormal),a.wallDistance=this.contacts.wallDistance(c,e,n,F.body.radius+.06)}else t.state===`vault`||t.state===`mantle`?(this.toBody(u,r,a.edge),this.turnToBody(-u.nx,0,-u.nz,r,a.edgeInward)):t.state===`zip`&&(d7.set(c.x,c.y+F.zip.hang,c.z),this.contacts.cableNear(d7,l7,d));(this.trolley.scale>0||t.state===`zip`)&&(this.toBody(d,r,a.trolley),this.turnToBody(d.dx,d.dy,d.dz,r,this.trolley.direction))}toBody(e,t,n){let{feet:r}=this;this.turnToBody(e.x-r.x,e.y-r.y,e.z-r.z,t,n)}turnToBody(e,t,n,r,i){let a=Math.sin(r),o=Math.cos(r);i.set(e*o-n*a,t,e*a+n*o)}dispose(){this.geometries.forEach(e=>e.dispose()),this.rig.dispose()}},d7=new z,f7=new z(0,1,0);function p7(e){return Math.atan2(-e.headingX,-e.headingZ)}var q=3.5,m7=4,h7=4,g7=[`ribbon`,`grid`,`curtainDark`,`curtainBlue`,`panel`,`louvre`],_7=1024,v7=512,y7={x:12,y:q*h7},b7=class{color;orm;normal;random;constructor(e,t,n,r){this.color=e,this.orm=t,this.normal=n,this.random=r}paint(e,t,n,r,i){this.color.fillStyle=i,this.color.fillRect(e,t,n,r)}surface(e,t,n,r,i,a){this.orm.fillStyle=`rgb(255,${Math.round(i*255)},${Math.round(a*255)})`,this.orm.fillRect(e,t,n,r)}tilt(e,t,n,r,i,a){let o=Math.sqrt(Math.max(0,1-i*i-a*a)),s=e=>Math.round((e*.5+.5)*255);this.normal.fillStyle=`rgb(${s(i)},${s(a)},${s(o)})`,this.normal.fillRect(e,t,n,r)}fade(e,t,n,r,i,a,o){let[s,c]=i===`right`?[e+n,t]:[e,i===`down`?t+r:t-r],l=i===`up`?t+r:t,u=this.color.createLinearGradient(e,l,s,i===`up`?t:c);u.addColorStop(0,`rgba(${a},${o})`),u.addColorStop(1,`rgba(${a},0)`),this.paint(e,t,n,r,u)}joint(e,t,n,r,i=.2){this.paint(e,t,n,r,`rgba(52,66,84,${i})`),n>r?this.tilt(e,t,n,r,0,.35):this.tilt(e,t,n,r,.35,0)}reveal(e,t,n,r,i,a=.62){this.fade(e,t,n,i*2.4,`down`,`8,20,38`,a),this.fade(e,t,i*1.3,r,`right`,`8,20,38`,a*.7);let o=.09;this.tilt(e,t,n,o,0,-.75),this.tilt(e,t+r-o,n,o,0,.75),this.tilt(e,t,o,r,.75,0),this.tilt(e+n-o,t,o,r,-.75,0)}pane(e,t,n,r,i){let{random:a}=this,o=i.lightness*(.86+a()*.3);this.paint(e,t,n,r,`hsl(${i.hue+(a()-.5)*8},${i.saturation}%,${o}%)`),this.fade(e,t,n,r,`up`,`176,212,236`,i.sheen*(.6+a()*.8)),this.surface(e,t,n,r,i.roughness*(.8+a()*.5),i.metalness),this.tilt(e,t,n,r,(a()-.5)*.05,(a()-.5)*.05);let s=a();if(s<i.blinds){let o=r*(.22+a()*.7),s=i.blindTone+Math.round(a()*40);this.paint(e,t,n,o,`rgba(${s-8},${s},${s+5},${.5+a()*.35})`);for(let r=.16;r<o-.04;r+=.16)this.paint(e,t+r,n,.05,`rgba(60,78,98,0.22)`);this.surface(e,t,n,o,.3,i.metalness*.35),this.paint(e,t+o-.05,n,.05,`rgba(30,44,60,0.4)`)}else s>.86&&this.paint(e+n*.12,t+r*.16,n*.76,.09,`rgba(255,246,222,0.55)`)}},x7={hue:209,saturation:30,lightness:24,sheen:.2,roughness:.14,metalness:.58,blinds:.36,blindTone:188},S7={hue:212,saturation:34,lightness:14,sheen:.14,roughness:.09,metalness:.78,blinds:.14,blindTone:74},C7={hue:203,saturation:46,lightness:44,sheen:.24,roughness:.08,metalness:.8,blinds:.12,blindTone:150};function w7(e){for(let t=0;t<h7;t++)for(let n=0;n<m7;n++)e(n*3,t*q,n,t)}function T7(e,t,n,r,i){let a=e.random()<.5;e.paint(t,n,r,i,W(a?.6:1,a?e.random()*.055:e.random()*.3))}function E7(e,t,n,r){e.paint(t,n,r,.12,`#ffffff`),e.tilt(t,n,r,.1,0,.6),e.fade(t,n+.12,r,.26,`down`,`40,62,90`,.42),e.tilt(t,n+.1,r,.08,0,-.5)}var e9={ribbon:{wall:`#f1f3f4`,roughness:.78,metalness:0,draw(e){w7((t,n)=>{T7(e,t,n,3,.72),T7(e,t,n+2.62,3,.88);for(let r=0;r<3;r++)e.pane(t+r,n+.72,1,1.9,x7);for(let r of[1,2])e.paint(t+r-.045,n+.72,.09,1.9,`#dbe1e6`),e.paint(t+r+.045,n+.72,.07,1.9,`rgba(10,22,40,0.35)`),e.surface(t+r-.045,n+.72,.09,1.9,.5,.1),e.tilt(t+r-.09,n+.72,.09,1.9,-.5,0),e.tilt(t+r,n+.72,.09,1.9,.5,0);e.joint(t-.03,n,.06,.72),e.joint(t-.03,n+2.74,.06,.76)});for(let t=0;t<h7;t++){let n=t*q;e.reveal(0,n+.72,y7.x,1.9,.3),E7(e,0,n+2.62,y7.x),e.joint(0,n+3.44,y7.x,.06,.24)}w7((t,n)=>{e.paint(t-.16,n+.7,.32,1.94,`#edf0f2`),e.surface(t-.16,n+.7,.32,1.94,.78,0),e.tilt(t-.16,n+.7,.32,1.94,0,0),e.fade(t+.16,n+.72,.3,1.9,`right`,`8,20,38`,.5)})}},grid:{wall:`#f3f3f1`,roughness:.82,metalness:0,draw(e){w7((t,n)=>{T7(e,t,n,3,q);let[r,i,a,o]=[t+.48,n+.62,2.04,2.1];for(let t=0;t<2;t++)e.pane(r+t*a/2,i,a/2,o,x7);e.reveal(r,i,a,o,.3,.7);let s=`#d5dce1`;e.paint(r+a/2-.05,i,.1,o,s),e.paint(r,i+.56,a,.08,s),e.surface(r+a/2-.05,i,.1,o,.5,.1),e.surface(r,i+.56,a,.08,.5,.1),e.tilt(r+a/2,i,.08,o,.5,0),E7(e,r-.1,i+o,a+.2)});for(let t=0;t<h7;t++)e.joint(0,t*q+3.45,y7.x,.05,.16)}},curtainDark:{wall:`#1a232d`,roughness:.3,metalness:.5,draw(e){w7((t,n)=>{for(let r=0;r<2;r++){e.pane(t+r*1.5,n+.06,1.5,2.66,S7);let i=t+r*1.5;e.paint(i,n+2.72,1.5,.78,`hsl(212,26%,${17+e.random()*5}%)`),e.surface(i,n+2.72,1.5,.78,.22,.62),e.tilt(i,n+2.72,1.5,.78,(e.random()-.5)*.04,.03)}for(let[r,i,a]of[[t,.13,`#c3ccd4`],[t+1.5,.08,`#7f8c98`]])e.paint(r-i/2,n,i,q,a),e.paint(r+i/2,n,.1,q,`rgba(4,10,18,0.55)`),e.surface(r-i/2,n,i,q,.42,.3),e.tilt(r-.12,n,.1,q,-.55,0),e.tilt(r+.02,n,.1,q,.55,0)});for(let t=0;t<h7;t++){let n=t*q;for(let[t,r,i]of[[n-.05,.11,`#95a1ac`],[n+2.68,.08,`#5d6a77`]])e.paint(0,t,y7.x,r,i),e.fade(0,t+r,y7.x,.22,`down`,`2,8,16`,.6),e.surface(0,t,y7.x,r,.45,.3),e.tilt(0,t,y7.x,r,0,.4)}}},curtainBlue:{wall:`#a5c6da`,roughness:.3,metalness:.4,draw(e){w7((t,n)=>{for(let r=0;r<2;r++){let i=t+r*1.5;e.pane(i,n+.05,1.5,2.6,C7),e.paint(i,n+2.65,1.5,.85,`hsl(203,40%,${70+e.random()*6}%)`),e.surface(i,n+2.65,1.5,.85,.28,.4),e.tilt(i,n+2.65,1.5,.85,(e.random()-.5)*.04,.02)}for(let[r,i]of[[t,.12],[t+1.5,.07]])e.paint(r-i/2,n,i,q,`#dfeaf1`),e.paint(r+i/2,n,.09,q,`rgba(12,44,72,0.4)`),e.surface(r-i/2,n,i,q,.4,.25),e.tilt(r-.11,n,.09,q,-.55,0),e.tilt(r+.02,n,.09,q,.55,0)});for(let t=0;t<h7;t++){let n=t*q;e.paint(0,n-.05,y7.x,.11,`#e8f1f6`),e.fade(0,n+.06,y7.x,.3,`down`,`6,34,60`,.45),e.joint(0,n+2.61,y7.x,.07,.4)}}},panel:{wall:`#eaedee`,roughness:.84,metalness:0,draw(e){w7((t,n,r,i)=>{T7(e,t,n,3,q);let a=i%2?.34:0;for(let r of[.26,1.62]){let[i,o,s,c]=[t+r+a,n+.5,.78,2.42];e.paint(i+s,o,.2,c,`rgba(255,255,255,0.9)`),e.tilt(i+s,o,.2,c,-.45,0),e.paint(i+s+.2,o,.03,c,`rgba(60,78,98,0.22)`),e.pane(i,o,s,c,x7),e.reveal(i,o,s,c,.34,.72),e.paint(i,o+1.74,s,.08,`#c7d0d7`),E7(e,i-.05,o+c,s+.25)}e.joint(t-.035,n,.07,q,.22)});for(let t=0;t<h7;t++)e.joint(0,t*q+3.43,y7.x,.07,.3)}},louvre:{wall:`#33475a`,roughness:.4,metalness:.3,draw(e){let t=q/7;for(let n=0;n<28;n++){let r=n*t,i=226+Math.round(e.random()*14);e.paint(0,r,y7.x,t*.62,`rgb(${i-6},${i},${i+3})`),e.paint(0,r,y7.x,.05,`#ffffff`),e.fade(0,r+t*.22,y7.x,t*.4,`up`,`70,96,124`,.38),e.surface(0,r,y7.x,t*.62,.48,.22),e.tilt(0,r,y7.x,t*.62,0,.3),e.fade(0,r+t*.62,y7.x,t*.38,`down`,`6,16,30`,.6),e.surface(0,r+t*.62,y7.x,t*.38,.2,.28),e.tilt(0,r+t*.62,y7.x,t*.38,0,-.4)}w7((t,n)=>{e.paint(t-.09,n,.18,q,`#eef2f4`),e.fade(t+.09,n,.2,q,`right`,`20,40,64`,.4),e.surface(t-.09,n,.18,q,.5,.15),e.tilt(t-.13,n,.13,q,-.5,0),e.tilt(t,n,.13,q,.5,0)});for(let t=0;t<h7;t++){let n=t*q+3.2;e.paint(0,n,y7.x,.3,`#f3f6f7`),e.surface(0,n,y7.x,.3,.6,.05),e.tilt(0,n,y7.x,.3,0,0)}}}};function t9(e,t){let{wall:n,roughness:r,metalness:i,draw:a}=e9[e],o=E6(v7,v7,y7,t,()=>void 0,!1),s=E6(v7,v7,y7,t,()=>void 0,!1);return{map:E6(_7,_7,y7,t,(e,{w:t,h:c},l)=>{let u=[e,n9(o),n9(s)],d=[n,`rgb(255,${Math.round(r*255)},${Math.round(i*255)})`,`rgb(128,128,255)`];u.forEach((e,t)=>{e.fillStyle=d[t],e.fillRect(0,0,e.canvas.width,e.canvas.height),e.setTransform(e.canvas.width/y7.x,0,0,e.canvas.height/y7.y,0,0)}),a(new b7(...u,l)),e.setTransform(1,0,0,1,0,0),eb(e,t,c,l,1500,.55,.05)}),orm:o,normal:s}}function n9(e){return e.image.getContext(`2d`)}function r9(e){e.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <metalnessmap_fragment>`,`
      #include <metalnessmap_fragment>
      {
        vec2 cell = vMapUv * vec2( ${m7.toFixed(1)}, ${h7.toFixed(1)} );
        vec2 span = fwidth( cell );
        float detail = 1.0 - smoothstep( 0.2, 0.5, max( span.x, span.y ) );
        float room = fract( sin( dot( floor( cell ), vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        float glass = smoothstep( 0.3, 0.5, metalnessFactor );
        diffuseColor.rgb *= 1.0 + ( room * 0.56 - 0.26 ) * glass * detail;
      }`)}}var J={white:0xf7f7f4,offWhite:0xe9ebea,paleGray:0xd3d8dc,midGray:0x9ba4ad,darkGray:4871006,graphite:2501942,red:0xe8110f,orange:0xf57c14,yellow:0xf6b81c,teal:1615776,blue:2060246,skyZenith:1863622,skyMid:4170986,skyHorizon:0xa6daf5,haze:0xbfe1f7,hazeDeep:5214154,hazeSun:0xfffaf0,sun:0xfff2d8,skylight:9092607,bounce:0xc6daf7},i9={x:-.6,y:.68,z:.36};function a9(e){switch(e){case`orange`:return J.orange;case`yellow`:return J.yellow;case`blue`:return J.blue;case`teal`:return J.teal;case`graphite`:return J.graphite;default:return J.offWhite}}var o9=class{roof;paint;metal;red;grille;decalRed;facades=new Map;owned=new Set;textures=new Set;constructor(){let e=this.track(E6(1024,1024,{x:12,y:12},11,(e,{w:t,h:n},r)=>{e.fillStyle=W(.965),e.fillRect(0,0,t,n);for(let i=0;i<4;i++)for(let a=0;a<2;a++)e.fillStyle=W(r()<.5?.9:1,.25*r()),e.fillRect(i*t/4,a*n/2,t/4,n/2);for(let i=0;i<26;i++){let i=r()*t,a=r()*n,o=20+r()*90,s=e.createRadialGradient(i,a,o*.2,i,a,o);s.addColorStop(0,W(.55,.05)),s.addColorStop(.85,W(.5,.045)),s.addColorStop(1,W(.5,0)),e.fillStyle=s,e.fillRect(i-o,a-o,o*2,o*2)}eb(e,t,n,r,9e3,.45,.1),e.fillStyle=W(.5,.34);for(let r=0;r<4;r++)e.fillRect(r*t/4,0,3,n);for(let r=0;r<2;r++)e.fillRect(0,r*n/2,t,3);e.fillStyle=W(1,.5);for(let r=0;r<4;r++)e.fillRect(r*t/4+3,0,2,n)})),t=this.track(E6(512,512,{x:2,y:2},31,(e,{w:t,h:n},r)=>{e.fillStyle=W(.94),e.fillRect(0,0,t,n);for(let i=0;i<700;i++)e.fillStyle=W(r(),.035),e.fillRect(0,r()*n,t,1+r()*2)})),n=this.track(E6(128,128,{x:.6,y:.6},41,(e,{w:t,h:n})=>{e.fillStyle=W(.16),e.fillRect(0,0,t,n);for(let r=0;r<6;r++)e.fillStyle=W(.5),e.fillRect(0,r*n/6,t,n/12),e.fillStyle=W(.72),e.fillRect(0,r*n/6,t,2)}));this.roof=this.standard({map:e,roughness:.86}),this.paint=this.standard({roughness:.62}),this.metal=this.standard({map:t,roughness:.42,metalness:.55});let r={color:J.red,emissive:J.red,emissiveIntensity:.2};this.red=this.standard({...r,roughness:.46}),this.grille=this.standard({map:n,roughness:.55,metalness:.3}),this.decalRed=this.decal({...r,roughness:.75})}facade(e){let t=this.facades.get(e);if(!t){let n=t9(e,100+g7.indexOf(e));this.track(n.map),this.track(n.orm),this.track(n.normal),t=this.standard({map:n.map,roughnessMap:n.orm,metalnessMap:n.orm,normalMap:n.normal,roughness:1,metalness:1}),r9(t),this.facades.set(e,t)}return t}own(e){return this.owned.add(e),e}track(e){return this.textures.add(e),e}standard(e){return this.own(new __({vertexColors:!0,...e}))}decal(e){let t=this.standard({polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4,...e});return t.userData.flat=!0,t}dispose(){this.owned.forEach(e=>e.dispose()),this.textures.forEach(e=>e.dispose())}},s9=new B,c9=new B,l9=new z,u9=new z,d9=new z,f9=[new z,new z,new z,new z],p9=[new z,new z,new z,new z],m9=[new z,new z,new z,new z,new z,new z,new z,new z],h9=2,g9=.1,_9=class extends v1{constructor(){super(new e0(-5,5,5,-5,.5,500)),this.isSunLightShadow=!0,this.mapSize.set(1024,1024),this._cameras=[],this._matrices=[],this._frustums=[],this._cascadeSplits=[,,,].fill(0),this._cascadeData=[],this._viewportCount=h9,this._frameExtents.set(2,1);for(let e=0;e<h9;e++)this._cameras.push(new e0),this._matrices.push(new B),this._frustums.push(new om),this._cascadeData.push(new pc);for(;this._viewports.length<h9;)this._viewports.push(new pc)}getCamera(e=0){return this._cameras[e]}getMatrix(e=0){return this._matrices[e]}getFrustum(e=0){return this._frustums[e]}updateMatrices(e,t){if(t===void 0)return;let n=Math.min(.25,(Math.ceil(this.radius)+1)/this.mapSize.x),r=Math.min(.25,(Math.ceil(this.radius)+1)/this.mapSize.y);for(let e=0;e<h9;e++)this._viewports[e].set(e+n,r,1-2*n,1-2*r);let i=this.mapSize.x*(1-2*n),a=this.mapSize.y*(1-2*r),o=Math.min(i,a),s=this.camera,c=t.near,l=Math.max(c+1e-6,Math.min(s.far,t.far)),u=this._cascadeSplits;u[0]=c;for(let e=1;e<h9;e++){let t=e/h9,n=c+(l-c)*t,r=c>0?c*(l/c)**+t:n;u[e]=(n+r)*.5}u[h9]=l,l9.setFromMatrixPosition(e.matrixWorld).negate().normalize(),u9.set(0,1,0),Math.abs(u9.dot(l9))>.99&&u9.set(0,0,1),s9.lookAt(d9.set(0,0,0),l9,u9),c9.copy(s9).transpose().multiply(t.matrixWorld);let d=t.reversedDepth?1:t.coordinateSystem===2001?0:-1,f=t.projectionMatrixInverse,p=-1/0;for(let e=0;e<4;e++){let n=e===0||e===1?1:-1,r=e===0||e===3?1:-1,i=f9[e].set(n,r,d).applyMatrix4(f),a=p9[e];t.isPerspectiveCamera===!0?a.copy(i).multiplyScalar(l/c):a.set(i.x,i.y,-l),i.applyMatrix4(c9),a.applyMatrix4(c9),p=Math.max(p,i.z,a.z)}p+=l;let m=s.near;for(let e=0;e<h9;e++){let t=e===0?u[0]:this._cascadeData[e-1].z,n=u[e+1],r=n-g9*(n-u[e]);this._cascadeData[e].set(e===0?-1e10:t,n,r,0);let d=(t-c)/(l-c),f=(n-c)/(l-c);d9.set(0,0,0);for(let e=0;e<4;e++)m9[e*2].lerpVectors(f9[e],p9[e],d),m9[e*2+1].lerpVectors(f9[e],p9[e],f),d9.add(m9[e*2]).add(m9[e*2+1]);d9.multiplyScalar(1/8);let h=0,g=1/0;for(let e=0;e<8;e++)h=Math.max(h,m9[e].distanceToSquared(d9)),g=Math.min(g,m9[e].z);let _=Math.sqrt(h);if(o>1){_/=1-1/o;let e=2*_/i,t=2*_/a;d9.x=Math.round(d9.x/e)*e,d9.y=Math.round(d9.y/t)*t}d9.z=p+m,d9.applyMatrix4(s9);let v=this._cameras[e];v.position.copy(d9),v.quaternion.setFromRotationMatrix(s9),v.left=-_,v.right=_,v.top=_,v.bottom=-_,v.near=m,v.far=p-g+2*m,v.coordinateSystem=s.coordinateSystem,v._reversedDepth=s.reversedDepth,v.updateProjectionMatrix(),v.updateMatrixWorld(),this._updateMatrix(v,this._matrices[e],this._frustums[e],this._viewports[e])}}},v9=class extends p1{constructor(e,t){super(e,t),this.isSunLight=!0,this.type=`SunLight`,this.position.copy(bl.DEFAULT_UP),this.updateMatrix(),this.shadow=new _9}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t}},y9=e=>e.toFixed(4),b9=e=>{let t=new V(e);return`vec3( ${y9(t.r)}, ${y9(t.g)}, ${y9(t.b)} )`},x9=new z(i9.x,i9.y,i9.z).normalize(),S9=`
vec3 hazeColor( vec3 dir ) {
  vec3 cool = mix( ${b9(J.hazeDeep)}, ${b9(J.haze)}, smoothstep( -0.75, 0.0, dir.y ) );
  float sunSide = max( dot( dir.xz, vec2( ${y9(x9.x)}, ${y9(x9.z)} ) * ${y9(1/Math.hypot(x9.x,x9.z))} ), 0.0 );
  float glare = sunSide * sunSide * sunSide * smoothstep( -0.6, 0.15, dir.y );
  return mix( cool, ${b9(J.hazeSun)} * 1.2, glare * 0.75 );
}`,C9=.00135,w9=.028,T9=20,E9=.16,eS=!1;function tS(){eS||(eS=!0,function(){let e=`vec2( ${y9(-x9.x)}, ${y9(-x9.z)} )`;y0.envmap_physical_pars_fragment=y0.envmap_physical_pars_fragment.replace(/vec4 envMapColor = textureLod\( envMap, envMapRotation \* worldNormal, ENVMAP_MAX_LOD \);\s*return PI \* envMapColor\.rgb \* envMapIntensity;/,`return PI * ${b9(J.bounce)} * max( dot( worldNormal.xz, ${e} ), 0.0 ) * ${y9(E9)};`).replace(/(roughnessToMip\( roughness \) \);\s*return envMapColor\.rgb \* envMapIntensity)/,`$1 * mix( 1.0, 0.4, smoothstep( 0.3, 0.55, roughness ) )`)}(),y0.fog_pars_vertex=`
#ifdef USE_FOG
  varying vec3 vFogRay;
#endif`,y0.fog_vertex=`
#ifdef USE_FOG
  // Camera-to-vertex vector in world space (row-vector product = inverse rotation).
  vFogRay = mvPosition.xyz * mat3( viewMatrix );
#endif`,y0.fog_pars_fragment=`
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vFogRay;
  ${S9}
#endif`,y0.fog_fragment=`
#ifdef USE_FOG
  {
    float fogDistance = length( vFogRay );
    vec3 fogDir = vFogRay / max( fogDistance, 1e-3 );
    // Mean density of the ground layer along the ray (closed form of the exponential's integral).
    float rise = vFogRay.y / ${y9(T9)};
    float steepness = abs( rise ) < 0.01 ? 1.0 - 0.5 * rise : ( 1.0 - exp( - rise ) ) / rise;
    float ground = exp( - cameraPosition.y / ${y9(T9)} ) * steepness * ${y9(w9)};
    float air = fogDistance * ${y9(C9)};
    float depth = air * sqrt( air ) + ground * fogDistance;
    // The sun's glint on glass can exceed what a half-float target holds; an infinite pixel turns black
    // in the image passes, and anything far above white defeats the anti-aliasing.
    vec3 surface = min( gl_FragColor.rgb, vec3( 8.0 ) );
    gl_FragColor.rgb = mix( hazeColor( fogDir ) * fogColor, surface, exp( - depth * fogDensity ) );
  }
#endif`)}function nS(){return new nu(0xffffff,1)}var rS=`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;function iS(e,t,n=!1){return new h_({vertexShader:rS,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1,toneMapped:!1,blending:n?2:0,transparent:n})}var aS=class{renderer;mesh=new rp(new n_(2,2));scene=new ru().add(this.mesh);camera=new S1;constructor(e){this.renderer=e,this.mesh.frustumCulled=!1}draw(e,t,n=0){this.mesh.material=e,this.renderer.setRenderTarget(t,n),this.renderer.render(this.scene,this.camera)}dispose(){this.mesh.geometry.dispose()}},oS=2048,sS=128,cS=4,lS=1.04,uS=`
vec4 cloudLookup( sampler2D map, vec3 dir ) {
  vec4 texel = texture2D( map, 0.5 + dir.xz / ( max( 1.0 + dir.y, 0.5 ) * ${y9(2*lS)} ) );
  return vec4( texel.rgb * texel.rgb * ${y9(2)}, texel.a );
}`,dS=`
varying vec2 vUv;
uniform float uSlice;

vec3 hash3( vec3 p, float period ) {
  uvec3 q = uvec3( ivec3( mod( p, period ) ) );
  q = q * 1664525u + 1013904223u;
  q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
  q ^= q >> 16u;
  q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
  return vec3( q >> 8u ) / 16777216.0;
}
float gradientNoise( vec3 p, float period ) {
  vec3 i = floor( p ), f = fract( p );
  vec3 u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
  float n[ 8 ];
  for ( int k = 0; k < 8; k ++ ) {
    vec3 corner = vec3( k & 1, ( k >> 1 ) & 1, ( k >> 2 ) & 1 );
    n[ k ] = dot( hash3( i + corner, period ) * 2.0 - 1.0, f - corner );
  }
  vec4 x = mix( vec4( n[ 0 ], n[ 2 ], n[ 4 ], n[ 6 ] ), vec4( n[ 1 ], n[ 3 ], n[ 5 ], n[ 7 ] ), u.x );
  vec2 y = mix( x.xz, x.yw, u.y );
  return mix( y.x, y.y, u.z );
}
/** Inverted cell noise: 1 at the cell points, falling off like stacked balls. */
float billow( vec3 p, float period ) {
  vec3 i = floor( p ), f = fract( p );
  float nearest = 1.0;
  for ( int z = -1; z <= 1; z ++ ) for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) {
    vec3 cell = vec3( x, y, z );
    vec3 toPoint = cell + hash3( i + cell, period ) - f;
    nearest = min( nearest, dot( toPoint, toPoint ) );
  }
  return 1.0 - sqrt( nearest );
}
float billows( vec3 p, float period ) {
  return billow( p * period, period ) * 0.6 + billow( p * period * 2.0, period * 2.0 ) * 0.27 + billow( p * period * 4.0, period * 4.0 ) * 0.13;
}
void main() {
  vec3 p = vec3( vUv, uSlice );
  float smoothNoise = 0.0, weight = 0.5;
  for ( float period = 4.0; period < 33.0; period *= 2.0 ) {
    smoothNoise += gradientNoise( p * period, period ) * weight;
    weight *= 0.5;
  }
  smoothNoise = clamp( smoothNoise * 0.95 + 0.5, 0.0, 1.0 );
  float base = billows( p, 4.0 );
  gl_FragColor = vec4( mix( base, smoothNoise, 0.3 ), billows( p, 7.0 ), billows( p, 16.0 ), smoothNoise );
}`,fS=`
precision highp sampler3D;
varying vec2 vUv;
uniform sampler3D tNoise;

const vec3 SUN = vec3( ${y9(x9.x)}, ${y9(x9.y)}, ${y9(x9.z)} );
const float BASE = 0.95;
const float TOP = 3.7;
const float FAR = 17.0;
const float EXTINCTION = 42.0;

vec4 noise( vec3 p ) { return textureLod( tNoise, p, 0.0 ); }

/** How high the cumulus towers reach at a place on the ground, 0..1 of the layer. */
float towerHeight( vec2 p ) {
  float distance = length( p );
  float ring = smoothstep( 3.6, 6.5, distance ) * ( 1.0 - 0.55 * smoothstep( 11.0, 17.0, distance ) );
  float clusters = noise( vec3( p / 21.0, 0.37 ) ).a;
  float towers = noise( vec3( p / 9.5, 0.81 ) ).r;
  float height = smoothstep( 0.36, 0.72, clusters * 0.62 + towers * 0.42 );
  // Leave the sun itself and its surroundings open.
  float sunSide = max( dot( p / max( distance, 0.01 ), normalize( SUN.xz ) ), 0.0 );
  return height * ring * ( 1.0 - 0.5 * sunSide * sunSide );
}

float cloudDensity( vec3 p, float tower ) {
  float height = ( p.y - BASE ) / ( TOP - BASE );
  // Flat base, body that narrows towards a rounded top.
  float envelope = clamp( ( tower - height ) * 2.6, 0.0, 1.0 ) * smoothstep( 0.0, 0.07, height );
  if ( envelope <= 0.0 ) return 0.0;
  float shape = noise( p / 5.2 ).r;
  float body = clamp( ( shape - ( 1.0 - envelope ) ) / max( envelope, 0.05 ), 0.0, 1.0 );
  if ( body <= 0.0 ) return 0.0;
  vec3 q = p / 2.1;
  float lumps = smoothstep( 0.22, 0.8, noise( q ).g * 0.68 + noise( q * 1.37 + 0.31 ).b * 0.32 );
  return clamp( body * 2.2 - ( 1.0 - lumps ) * 1.05, 0.0, 1.0 );
}

float sunDepth( vec3 p ) {
  float depth = 0.0, travelled = 0.0, stride = 0.035;
  for ( int i = 0; i < 6; i ++ ) {
    vec3 q = p + SUN * ( travelled + stride * 0.5 );
    depth += cloudDensity( q, towerHeight( q.xz ) ) * stride;
    travelled += stride;
    stride *= 1.75;
  }
  return depth * EXTINCTION;
}

float phase( float cosine, float g ) {
  return ( 1.0 - g * g ) / pow( 1.0 + g * g - 2.0 * g * cosine, 1.5 );
}

vec4 cumulus( vec3 dir ) {
  if ( dir.y < 0.012 ) return vec4( 0.0 );
  float t = max( BASE / dir.y, 3.4 );
  float end = min( TOP / dir.y, FAR );
  float cosine = dot( dir, SUN );
  float transmittance = 1.0;
  vec3 light = vec3( 0.0 );
  float hazeDistance = 0.0;
  const float FINE = 0.034;
  for ( int i = 0; i < 260; i ++ ) {
    if ( t >= end || transmittance < 0.012 ) break;
    vec3 p = dir * t;
    float tower = towerHeight( p.xz );
    float height = ( p.y - BASE ) / ( TOP - BASE );
    if ( tower <= height ) { t += FINE * 2.6; continue; }
    float density = cloudDensity( p, tower );
    if ( density > 0.002 ) {
      float toSun = sunDepth( p );
      // Three octaves of ever softer, more isotropic scattering stand in for multiple scattering.
      float direct = 0.0, gain = 1.0;
      for ( int k = 0; k < 3; k ++ ) {
        direct += gain * exp( - toSun * gain * gain ) * mix( phase( cosine, 0.55 * gain ), 1.0, 0.55 );
        gain *= 0.52;
      }
      float hollow = 1.0 - exp( - density * 5.0 );
      float open = 0.35 + 0.65 * height;
      vec3 radiance = vec3( 0.72, 0.68, 0.61 ) * direct * mix( 0.6, 1.0, hollow )
        + vec3( 0.20, 0.31, 0.46 ) * open + vec3( 0.26, 0.35, 0.46 ) * ( 1.0 - height );
      float step = 1.0 - exp( - density * EXTINCTION * FINE );
      light += transmittance * step * radiance;
      hazeDistance += transmittance * step * t;
      transmittance *= 1.0 - step;
    }
    t += FINE;
  }
  float coverage = 1.0 - transmittance;
  if ( coverage < 0.004 ) return vec4( 0.0 );
  // Distant clouds dissolve into the horizon behind them.
  float clear = exp( - pow( hazeDistance / coverage / 15.5, 3.0 ) ) * smoothstep( 0.012, 0.09, dir.y );
  return vec4( light, coverage ) * clear;
}

/** Thin fibres of ice high above, combed in one direction. */
vec4 cirrus( vec3 dir ) {
  if ( dir.y < 0.05 ) return vec4( 0.0 );
  vec2 p = dir.xz * 8.0 / ( dir.y + 0.07 );
  p = mat2( 0.83, 0.56, -0.56, 0.83 ) * p;
  vec2 bend = vec2( noise( vec3( p / 61.0, 0.13 ) ).a, noise( vec3( p / 61.0, 0.57 ) ).a ) - 0.5;
  p += bend * 3.0;
  float patches = smoothstep( 0.46, 0.8, noise( vec3( p / 74.0, 0.29 ) ).a );
  float fibres = noise( vec3( p.x / 44.0, p.y / 15.0, 0.71 ) ).a * 0.45
    + noise( vec3( p.x / 24.0, p.y / 5.0, 0.43 ) ).a * 0.33
    + noise( vec3( p.x / 11.0, p.y / 2.1, 0.17 ) ).a * 0.22;
  float amount = patches * smoothstep( 0.38, 0.78, fibres ) * 0.5 * smoothstep( 0.1, 0.45, dir.y );
  return vec4( vec3( 1.02, 1.03, 1.05 ), 1.0 ) * amount;
}

void main() {
  vec2 plane = ( vUv - 0.5 ) * ${y9(2*lS)};
  float r2 = dot( plane, plane );
  vec3 dir = vec3( 2.0 * plane.x, 1.0 - r2, 2.0 * plane.y ) / ( 1.0 + r2 );
  vec4 near = cumulus( dir );
  vec4 color = near + cirrus( dir ) * ( 1.0 - near.a );
  gl_FragColor = vec4( sqrt( clamp( color.rgb / ${y9(2)}, 0.0, 1.0 ) ), color.a );
}`,pS=class{target=new hc(oS,oS,{depthBuffer:!1,generateMipmaps:!0,minFilter:ni,anisotropy:4});get texture(){return this.target.texture}bake(e){let t=e.getRenderTarget(),n=new vc(sS,sS,sS,{depthBuffer:!1});n.texture.minFilter=n.texture.magFilter=ei,n.texture.wrapS=n.texture.wrapT=n.texture.wrapR=xr;let r=new aS(e),i=iS(dS,{uSlice:{value:0}});for(let e=0;e<sS;e++)i.uniforms.uSlice.value=(e+.5)/sS,r.draw(i,n,e);let a=iS(fS,{tNoise:{value:n.texture}}),{target:o}=this,s=oS/cS;e.initRenderTarget(o),o.scissorTest=!0;for(let e=0;e<16;e++)o.scissor.set(e%cS*s,Math.floor(e/cS)*s,s,s),o.texture.generateMipmaps=e===15,r.draw(a,o);o.scissorTest=!1,e.setRenderTarget(t),r.dispose(),i.dispose(),a.dispose(),n.dispose()}dispose(){this.target.dispose()}},mS={from:35,to:90},hS=`
uniform sampler2D tDepth;
uniform vec2 uClip;
uniform vec4 uUnproject;

const float RADIUS = ${.95.toFixed(2)};
const int TAPS = 8;
const float STRENGTH = 2.8;

float viewDistance( ivec2 pixel ) {
  float depth = texelFetch( tDepth, pixel, 0 ).r;
  return uClip.x * uClip.y / ( uClip.y - depth * ( uClip.y - uClip.x ) );
}
vec3 viewPosition( ivec2 pixel ) {
  float z = viewDistance( pixel );
  return vec3( ( ( vec2( pixel ) + 0.5 ) * uUnproject.xy - uUnproject.zw ) * z, - z );
}
void main() {
  ivec2 pixel = ivec2( gl_FragCoord.xy ) * 2;
  ivec2 last = textureSize( tDepth, 0 ) - 1;
  vec3 centre = viewPosition( pixel );
  float z = - centre.z;
  if ( z > ${mS.to.toFixed(1)} ) { gl_FragColor = vec4( 1.0, z, 0.0, 1.0 ); return; }

  // Normal from the flatter neighbour on each axis, so silhouettes do not bend it.
  vec3 left = centre - viewPosition( pixel - ivec2( 2, 0 ) );
  vec3 right = viewPosition( pixel + ivec2( 2, 0 ) ) - centre;
  vec3 below = centre - viewPosition( pixel - ivec2( 0, 2 ) );
  vec3 above = viewPosition( pixel + ivec2( 0, 2 ) ) - centre;
  bool useLeft = pixel.x >= 2 && ( abs( left.z ) < abs( right.z ) || pixel.x + 2 > last.x );
  bool useBelow = pixel.y >= 2 && ( abs( below.z ) < abs( above.z ) || pixel.y + 2 > last.y );
  vec3 dx = useLeft ? left : right;
  vec3 dy = useBelow ? below : above;
  vec3 normal = normalize( cross( dx, dy ) );

  float reach = min( RADIUS / ( z * uUnproject.y ), 220.0 );
  // Ordered 4x4 pattern: every pixel of a cell looks in different directions.
  ivec2 cell = ivec2( gl_FragCoord.xy );
  int mixed = cell.x ^ cell.y;
  float turn = float( ( ( mixed & 1 ) << 3 ) | ( ( cell.y & 1 ) << 2 ) | ( mixed & 2 ) | ( ( cell.y >> 1 ) & 1 ) ) / 16.0;
  float bias = 0.012 + 0.0016 * z;
  float sum = 0.0;
  for ( int i = 0; i < TAPS; i ++ ) {
    float along = ( float( i ) + turn + 0.06 ) / float( TAPS );
    float angle = float( i ) * 2.399963 + turn * 6.2831853;
    ivec2 tap = pixel + ivec2( vec2( cos( angle ), sin( angle ) ) * along * reach );
    vec3 v = viewPosition( clamp( tap, ivec2( 0 ), last ) ) - centre;
    float d2 = dot( v, v ) + 1e-4;
    // Bounded per tap (cosine above the surface, soft range limit), so no single tap can stand out.
    float cosine = ( dot( v, normal ) - bias ) * inversesqrt( d2 );
    sum += max( cosine, 0.0 ) * max( 1.0 - d2 / ( RADIUS * RADIUS ), 0.0 );
  }
  float occlusion = sum * STRENGTH / float( TAPS );
  float fade = 1.0 - smoothstep( ${mS.from.toFixed(1)}, ${mS.to.toFixed(1)}, z );
  gl_FragColor = vec4( max( 1.0 - occlusion * fade, 0.0 ), z, 0.0, 1.0 );
}`,gS=class{raw=_S();smooth=_S();occlusion=iS(hS,{tDepth:{value:null},uClip:{value:new R},uUnproject:{value:new pc}});blur=iS(`
uniform sampler2D tSource;
void main() {
  ivec2 pixel = ivec2( gl_FragCoord.xy );
  ivec2 last = textureSize( tSource, 0 ) - 1;
  float z = texelFetch( tSource, pixel, 0 ).g;
  float sum = 0.0, weight = 0.0;
  for ( int y = -2; y < 2; y ++ ) for ( int x = -2; x < 2; x ++ ) {
    vec2 tap = texelFetch( tSource, clamp( pixel + ivec2( x, y ), ivec2( 0 ), last ), 0 ).rg;
    float w = max( 1.0 - abs( tap.g - z ) / ( 0.15 + 0.08 * z ), 0.001 );
    sum += tap.r * w;
    weight += w;
  }
  gl_FragColor = vec4( sum / weight, 0.0, 0.0, 1.0 );
}`,{tSource:{value:this.raw.texture}});get texture(){return this.smooth.texture}setSize(e,t){this.raw.setSize(e>>1,t>>1),this.smooth.setSize(e>>1,t>>1)}render(e,t,n){let{uniforms:r}=this.occlusion,i=Math.tan(n.fov*Math.PI/360),a=i*n.aspect,{width:o,height:s}=t;r.tDepth.value=t,r.uClip.value.set(n.near,n.far);let{elements:c}=n.projectionMatrix,l=a*(1-c[8]),u=i*(1-c[9]);r.uUnproject.value.set(2*a/o,2*i/s,l,u),e.draw(this.occlusion,this.raw),e.draw(this.blur,this.smooth)}dispose(){this.raw.dispose(),this.smooth.dispose(),this.occlusion.dispose(),this.blur.dispose()}};function _S(){return new hc(4,4,{format:Ci,type:ui,depthBuffer:!1})}var vS=class{renderer;exposure=1.06;bloom=.16;speed=0;fade=0;quad;occlusion=new gS;target=yS(4,4,0,!1);chain=Array.from({length:5},()=>new hc(4,4,{format:_i,type:hi,depthBuffer:!1}));bright=iS(`
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
vec4 tap( vec2 offset ) {
  vec3 c = min( texture2D( tSource, vUv + offset * uTexel ).rgb, vec3( 16.0 ) );
  float level = max( c.r, max( c.g, c.b ) );
  // Weighting by brightness keeps single glints from flickering through the whole chain.
  return vec4( c * smoothstep( 0.85, 1.9, level ), 1.0 ) / ( 1.0 + level );
}
void main() {
  vec4 sum = tap( vec2( -1.0, -1.0 ) ) + tap( vec2( 1.0, -1.0 ) ) + tap( vec2( -1.0, 1.0 ) ) + tap( vec2( 1.0, 1.0 ) );
  gl_FragColor = vec4( sum.rgb / sum.a, 1.0 );
}`,xS());down=iS(`
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
void main() {
  vec3 c = texture2D( tSource, vUv ).rgb * 4.0;
  c += texture2D( tSource, vUv + vec2( -1.0, -1.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 1.0, -1.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( -1.0, 1.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 1.0, 1.0 ) * uTexel ).rgb;
  gl_FragColor = vec4( c / 8.0, 1.0 );
}`,xS());up=iS(`
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
void main() {
  vec3 c = texture2D( tSource, vUv + vec2( -2.0, 0.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 2.0, 0.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 0.0, 2.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( 0.0, -2.0 ) * uTexel ).rgb;
  c += texture2D( tSource, vUv + vec2( -1.0, 1.0 ) * uTexel ).rgb * 2.0;
  c += texture2D( tSource, vUv + vec2( 1.0, 1.0 ) * uTexel ).rgb * 2.0;
  c += texture2D( tSource, vUv + vec2( -1.0, -1.0 ) * uTexel ).rgb * 2.0;
  c += texture2D( tSource, vUv + vec2( 1.0, -1.0 ) * uTexel ).rgb * 2.0;
  gl_FragColor = vec4( c / 12.0, 1.0 );
}`,xS(),!0);composite=iS(`
varying vec2 vUv;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler2D tOcclusion;
uniform float uExposure;
uniform float uBloom;
uniform float uSpeed;
uniform float uFade;

float interleavedNoise( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }

/** Rim mask of the speed blur: 0 in a wide oval around the centre, 1 towards the corners. */
float rim( vec2 centred ) {
  return smoothstep( 0.26, 0.86, length( centred * vec2( 1.42, 1.18 ) ) );
}

/** Linear up to the shoulder, then a soft roll-off that still separates white from brighter white. */
vec3 toneMap( vec3 color ) {
  const float SHOULDER = 0.82;
  const float RANGE = 1.0 - SHOULDER;
  float peak = max( color.r, max( color.g, color.b ) );
  if ( peak <= SHOULDER ) return color;
  float mapped = SHOULDER + RANGE * ( 1.0 - exp( ( SHOULDER - peak ) / RANGE * 0.92 ) );
  color *= mapped / peak;
  // Very bright colours bleach towards white, reds last.
  return mix( color, vec3( mapped ), 1.0 - 1.0 / ( 0.12 * ( peak - mapped ) + 1.0 ) );
}
vec3 toSrgb( vec3 c ) {
  return mix( c * 12.92, 1.055 * pow( max( c, vec3( 0.0 ) ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
}

void main() {
  vec2 centred = vUv - 0.5;
  float edge = rim( centred ) * uSpeed;
  vec3 color;
  if ( edge > 0.004 ) {
    // Streaks along the direction of travel, only at the rim; the centre always stays sharp.
    vec2 stride = centred * edge * ( -0.13 / float( BLUR_TAPS ) );
    float jitter = interleavedNoise( gl_FragCoord.xy ) - 0.35 * float( BLUR_TAPS );
    color = vec3( 0.0 );
    for ( int i = 0; i < BLUR_TAPS; i ++ ) color += texture2D( tScene, vUv + stride * ( float( i ) + jitter ) ).rgb;
    color /= float( BLUR_TAPS );
  } else {
    color = texture2D( tScene, vUv ).rgb;
  }
#ifdef OCCLUSION
  // Only skylight is missing in a corner: the shading leans blue and hardly touches sunlit surfaces.
  // It fades out where the image is blurred.
  float open = texture2D( tOcclusion, vUv ).r;
  float exempt = 0.6 * smoothstep( 0.35, 0.85, dot( color, vec3( 0.3, 0.59, 0.11 ) ) );
  open = mix( open, 1.0, max( exempt, min( edge * 5.0, 1.0 ) ) );
  color *= mix( vec3( 0.34, 0.43, 0.56 ), vec3( 1.0 ), open );
#endif
#ifdef BLOOM
  color += texture2D( tBloom, vUv ).rgb * uBloom;
#endif
  color *= uExposure;

  // Route red in the shade would sink to wine: lift pure warm colours while they are dark.
  float warm = smoothstep( 0.62, 0.95, 1.0 - max( color.g, color.b ) / max( color.r, 1e-3 ) );
  color.r += warm * 0.7 * color.r * max( 1.0 - color.r, 0.0 );
  color.gb *= 1.0 - 0.45 * warm;

  color = toSrgb( toneMap( color ) );
  // Contrast, with the shadows leaning towards clean blue.
  color = mix( color, color * color * ( 3.0 - 2.0 * color ), 0.3 );
  float luma = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color = max( mix( vec3( luma ), color, 1.04 ), 0.0 );
  color *= 1.0 - vec3( 0.26, 0.21, 0.15 ) * smoothstep( 0.12, 0.6, dot( centred, centred ) );
  color = mix( color, vec3( 1.0 ), uFade );
  color += ( interleavedNoise( gl_FragCoord.xy + 17.0 ) - 0.5 ) / 255.0;
  gl_FragColor = vec4( color, 1.0 );
}`,{tScene:{value:null},tBloom:{value:null},tOcclusion:{value:null},uExposure:{value:1},uBloom:{value:0},uSpeed:{value:0},uFade:{value:0}});bloomEnabled=!0;occlusionEnabled=!0;constructor(e){this.renderer=e,this.quad=new aS(e)}setQuality({samples:e,bloom:t,occlusion:n,blurTaps:r}){this.bloomEnabled=t,this.occlusionEnabled=n;let{width:i,height:a,depthTexture:o}=this.target;(this.target.samples!==e||o!==null!==n)&&(bS(this.target),this.target=yS(i,a,e,n));let s={BLUR_TAPS:r};t&&(s.BLOOM=``),n&&(s.OCCLUSION=``),this.composite.defines=s,this.composite.needsUpdate=!0}setSize(e,t){this.target.setSize(e,t),this.occlusion.setSize(e,t),this.chain.forEach((n,r)=>n.setSize(Math.max(2,e>>r+2),Math.max(2,t>>r+2)))}render(e,t){let{renderer:n,chain:r,target:i}=this;if(n.setRenderTarget(i),n.render(e,t),this.occlusionEnabled&&i.depthTexture&&this.occlusion.render(this.quad,i.depthTexture,t),this.bloomEnabled){this.filter(this.bright,i,r[0]);for(let e=1;e<r.length;e++)this.filter(this.down,r[e-1],r[e]);n.autoClear=!1;for(let e=r.length-1;e>0;e--)this.filter(this.up,r[e],r[e-1]);n.autoClear=!0}let{uniforms:a}=this.composite;a.tScene.value=i.texture,a.tBloom.value=r[0].texture,a.tOcclusion.value=this.occlusion.texture,a.uExposure.value=this.exposure,a.uBloom.value=this.bloom,a.uSpeed.value=this.speed,a.uFade.value=this.fade,this.quad.draw(this.composite,null)}filter(e,t,n){e.uniforms.tSource.value=t.texture,e.uniforms.uTexel.value.set(1/t.width,1/t.height),this.quad.draw(e,n)}dispose(){bS(this.target),this.occlusion.dispose(),this.chain.forEach(e=>e.dispose()),this.bright.dispose(),this.down.dispose(),this.up.dispose(),this.composite.dispose(),this.quad.dispose()}};function yS(e,t,n,r){return new hc(e,t,{type:ui,samples:n,resolveDepthBuffer:r,depthTexture:r?new dm(e,t,ci):null})}function bS(e){e.depthTexture?.dispose(),e.dispose()}function xS(){return{tSource:{value:null},uTexel:{value:new R}}}var SS=6e-4,CS=`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * vec4( mat3( modelViewMatrix ) * position, 1.0 );
  gl_Position = p.xyww;
}`,wS=`
varying vec3 vDir;
uniform sampler2D tClouds;
uniform vec2 uDrift;
${S9}
${uS}
const vec3 SUN = vec3( ${y9(x9.x)}, ${y9(x9.y)}, ${y9(x9.z)} );

#ifdef REFLECTION
float hash( float n ) { return fract( sin( n * 91.345 ) * 47453.55 ); }
/** What towers reflect below the sky: pale roofs, and a hint of a skyline so the glass has structure. */
vec3 addCity( vec3 sky, vec3 d ) {
  float bearing = atan( d.x, d.z ) * ${y9(64/(2*Math.PI))};
  float block = floor( bearing );
  float top = 0.03 + 0.17 * pow( hash( block ), 2.0 );
  float tower = smoothstep( 0.012, -0.012, d.y - top );
  vec3 facade = mix( vec3( 0.16, 0.27, 0.40 ), vec3( 0.55, 0.66, 0.76 ), hash( block + 17.0 ) );
  sky = mix( sky, mix( hazeColor( d ), facade, 0.6 ), tower );
  return mix( sky, vec3( 0.42, 0.51, 0.62 ), smoothstep( -0.02, -0.3, d.y ) );
}
#endif

void main() {
  vec3 d = normalize( vDir );
  float up = max( d.y, 0.0 );
  vec3 sky = mix( ${b9(J.skyMid)}, ${b9(J.skyZenith)}, smoothstep( 0.05, 0.8, up ) );
  sky = mix( sky, ${b9(J.skyHorizon)}, exp( - up * 6.5 ) );
  sky = mix( sky, hazeColor( d ), exp( - up * 16.0 ) );

  // Glow around the sun: bleaches the blue instead of adding to it, so it never turns violet.
  float sun = max( dot( d, SUN ), 0.0 );
  float sun2 = sun * sun, sun8 = sun2 * sun2 * sun2 * sun2;
  sky = mix( sky, vec3( 0.78, 0.94, 1.0 ), sun8 * 0.3 );
  sky = mix( sky, vec3( 1.5, 1.5, 1.45 ), pow( sun, 70.0 ) * 0.5 );

  vec4 clouds = cloudLookup( tClouds, vec3( d.x * uDrift.x - d.z * uDrift.y, d.y, d.x * uDrift.y + d.z * uDrift.x ) );
  sky = sky * ( 1.0 - clouds.a ) + clouds.rgb;

#ifdef REFLECTION
  sky = addCity( sky, d );
#else
  sky += vec3( 1.0, 0.97, 0.9 ) * ( smoothstep( 0.9996, 0.99985, sun ) * 14.0 + pow( sun, 900.0 ) * 1.2 ) * ( 1.0 - 0.8 * clouds.a );
#endif
  gl_FragColor = vec4( sky, 1.0 );
}`,TS=class{mesh;constructor(e,t=!1){let n=new h_({vertexShader:CS,fragmentShader:wS,defines:t?{REFLECTION:``}:{},uniforms:{tClouds:{value:e},uDrift:{value:new R(1,0)}},side:1,depthWrite:!1,fog:!1,toneMapped:!1});this.mesh=new rp(new mm(20,20,20),n),this.mesh.frustumCulled=!1,this.mesh.renderOrder=1e3}update(e){let t=e*SS;this.mesh.material.uniforms.uDrift.value.set(Math.cos(t),Math.sin(t))}dispose(){this.mesh.geometry.dispose(),this.mesh.material.dispose()}},ES=300,eC=new B,tC=new B,nC=new z,rC=new z(0,1,0),iC=new z,aC=new z,oC=new z,sC=new B,cC=class extends _9{radii=[28,150];boxData=this._cascadeData;updateMatrices(e,t){if(!t)return;iC.setFromMatrixPosition(e.matrixWorld).negate().normalize(),eC.lookAt(nC,iC,rC),tC.copy(eC).transpose(),t.getWorldDirection(aC).setY(0);let n=this.getFrameExtents(),r=4/this.mapSize.x;this.radii.forEach((e,i)=>{let a=this.getCamera(i),o=this.getViewport(i).set(i+r,r,1-2*r,1-2*r);oC.setFromMatrixPosition(t.matrixWorld).addScaledVector(aC,e*.62),oC.applyMatrix4(tC);let s=2*e/(this.mapSize.x*o.z);this.boxData[i].x=s*(i===0&&this.radius>1?2.5:1.5),oC.x=Math.round(oC.x/s)*s,oC.y=Math.round(oC.y/s)*s,oC.z+=ES,a.position.copy(oC).applyMatrix4(eC),a.quaternion.setFromRotationMatrix(eC),a.left=a.bottom=-e,a.right=a.top=e,a.near=0,a.far=580,a.updateProjectionMatrix(),a.updateMatrixWorld();let c=this.getMatrix(i).multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse);this.getFrustum(i).setFromProjectionMatrix(c,a.coordinateSystem,a.reversedDepth);let l=.5*o.z/n.x,u=.5*o.w/n.y;sC.set(l,0,0,l+o.x/n.x,0,u,0,u+o.y/n.y,0,0,.5,.5,0,0,0,1),c.premultiply(sC)})}},lC=`
float shadowTap( sampler2DShadow shadowMap, vec2 base, float u, float v, vec2 texel, float depth ) {
  return textureLod( shadowMap, vec3( base + vec2( u, v ) * texel, depth ), 0.0 );
}
// Tent filters built from bilinear comparison taps: 9 taps cover 5x5 texels, 4 taps cover 3x3.
float sunShadowWide( sampler2DShadow shadowMap, vec3 coord, vec2 size ) {
  vec2 position = coord.xy * size, texel = 1.0 / size;
  vec2 base = floor( position + 0.5 );
  vec2 f = position + 0.5 - base;
  base = ( base - 0.5 ) * texel;
  vec2 w0 = 4.0 - 3.0 * f, w2 = 1.0 + 3.0 * f;
  vec2 o0 = ( 3.0 - 2.0 * f ) / w0 - 2.0, o1 = ( 3.0 + f ) / 7.0, o2 = f / w2 + 2.0;
  return (
    w0.y * ( w0.x * shadowTap( shadowMap, base, o0.x, o0.y, texel, coord.z ) + 7.0 * shadowTap( shadowMap, base, o1.x, o0.y, texel, coord.z ) + w2.x * shadowTap( shadowMap, base, o2.x, o0.y, texel, coord.z ) ) +
    7.0 * ( w0.x * shadowTap( shadowMap, base, o0.x, o1.y, texel, coord.z ) + 7.0 * shadowTap( shadowMap, base, o1.x, o1.y, texel, coord.z ) + w2.x * shadowTap( shadowMap, base, o2.x, o1.y, texel, coord.z ) ) +
    w2.y * ( w0.x * shadowTap( shadowMap, base, o0.x, o2.y, texel, coord.z ) + 7.0 * shadowTap( shadowMap, base, o1.x, o2.y, texel, coord.z ) + w2.x * shadowTap( shadowMap, base, o2.x, o2.y, texel, coord.z ) )
  ) / 144.0;
}
float sunShadowNarrow( sampler2DShadow shadowMap, vec3 coord, vec2 size ) {
  vec2 position = coord.xy * size, texel = 1.0 / size;
  vec2 base = floor( position + 0.5 );
  vec2 f = position + 0.5 - base;
  base = ( base - 0.5 ) * texel;
  vec2 w0 = 3.0 - 2.0 * f, w1 = 1.0 + 2.0 * f;
  vec2 o0 = ( 2.0 - f ) / w0 - 1.0, o1 = f / w1 + 1.0;
  return (
    w0.x * w0.y * shadowTap( shadowMap, base, o0.x, o0.y, texel, coord.z ) + w1.x * w0.y * shadowTap( shadowMap, base, o1.x, o0.y, texel, coord.z ) +
    w0.x * w1.y * shadowTap( shadowMap, base, o0.x, o1.y, texel, coord.z ) + w1.x * w1.y * shadowTap( shadowMap, base, o1.x, o1.y, texel, coord.z )
  ) / 16.0;
}
vec3 sunShadowCoord( int box, float bias ) {
  vec3 position = vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunShadowCascade[ box ].x;
  vec3 coord = ( sunShadowMatrix[ box ] * vec4( position, 1.0 ) ).xyz;
  coord.z += bias;
  return coord;
}
float getSunShadow( sampler2DShadow shadowMap, SunLightShadow sunLightShadow, int shadowIndex ) {
  int box = shadowIndex * SUN_LIGHT_CASCADES;
  vec3 near = sunShadowCoord( box, sunLightShadow.shadowBias );
  vec2 rim = abs( near.xy * vec2( 4.0, 2.0 ) - 1.0 );
  float leaveNear = smoothstep( 0.82, 0.96, max( rim.x, rim.y ) );
  float shadow = 1.0;
  if ( leaveNear < 1.0 ) {
    shadow = sunLightShadow.shadowRadius > 1.0
      ? sunShadowWide( shadowMap, near, sunLightShadow.shadowMapSize )
      : sunShadowNarrow( shadowMap, near, sunLightShadow.shadowMapSize );
  }
  if ( leaveNear > 0.0 ) {
    vec3 far = sunShadowCoord( box + 1, sunLightShadow.shadowBias );
    rim = abs( far.xy * vec2( 4.0, 2.0 ) - vec2( 3.0, 1.0 ) );
    // Past the rim of the wide box everything counts as lit.
    float leaveFar = smoothstep( 0.85, 0.97, max( rim.x, rim.y ) );
    float distant = leaveFar < 1.0 ? sunShadowNarrow( shadowMap, far, sunLightShadow.shadowMapSize ) : 1.0;
    shadow = mix( shadow, mix( distant, 1.0, leaveFar ), leaveNear );
  }
  return shadow;
}`;function uC(e){e.traverse(e=>{if(!(e instanceof rp)||!e.castShadow)return;let t=Array.isArray(e.material)?e.material:[e.material];for(let e of t)e.shadowSide??=2})}var dC=!1;function fC(){if(dC)return;dC=!0;let e=y0.shadowmap_pars_fragment,t=e.indexOf(`float getSunShadow(`),n=e.indexOf(`}`,e.indexOf(`return shadow;`,t))+1;y0.shadowmap_pars_fragment=e.slice(0,t)+lC+e.slice(n)}var pC={high:{pixelRatio:1.5,megapixels:3.7,samples:4,bloom:!0,occlusion:!0,blurTaps:12,shadowSize:2048,shadowRadii:[28,150],shadowFilter:2},medium:{pixelRatio:1,megapixels:2.1,samples:4,bloom:!0,occlusion:!1,blurTaps:8,shadowSize:1536,shadowRadii:[26,130],shadowFilter:2},low:{pixelRatio:.75,megapixels:1.1,samples:2,bloom:!1,occlusion:!1,blurTaps:6,shadowSize:1024,shadowRadii:[22,95],shadowFilter:1}},mC=class{container;renderer;scene=new ru;camera;post;clouds=new pS;sky=new TS(this.clouds.texture);sun=new v9(J.sun,4.1);sunShadow=new cC;quality=`high`;environment=null;castersPrepared=!1;constructor(e){this.container=e,tS(),fC(),this.renderer=new T6({antialias:!1,powerPreference:`high-performance`}),this.renderer.outputColorSpace=vo,this.renderer.toneMapping=0,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=1,e.appendChild(this.renderer.domElement),this.camera=new E1(90,1,.08,2600),this.camera.rotation.order=`YXZ`,this.scene.add(this.camera),this.scene.fog=nS(),this.scene.add(this.sky.mesh),this.sun.position.copy(x9).multiplyScalar(100),this.sun.castShadow=!0,this.sun.shadow=this.sunShadow,this.sunShadow.bias=-6e-5,this.scene.add(this.sun),this.scene.add(new m1(J.skylight,J.bounce,1.2)),this.post=new vS(this.renderer),this.bakeSky(),this.setQuality(`high`),window.addEventListener(`resize`,this.resize),this.renderer.domElement.addEventListener(`webglcontextrestored`,this.bakeSky)}bakeSky=()=>{this.clouds.bake(this.renderer);let e=new TS(this.clouds.texture,!0),t=new xv(this.renderer);this.environment?.dispose(),this.environment=t.fromScene(new ru().add(e.mesh),0,.1,100),this.scene.environment=this.environment.texture,this.scene.environmentIntensity=.85,e.dispose(),t.dispose()};setQuality(e){this.quality=e;let t=pC[e];this.post.setQuality(t);let n=this.sunShadow;n.mapSize.x!==t.shadowSize&&(n.mapSize.set(t.shadowSize,t.shadowSize),n.map?.dispose(),n.map=null),n.radii[0]=t.shadowRadii[0],n.radii[1]=t.shadowRadii[1],n.radius=t.shadowFilter,this.resize()}get currentQuality(){return this.quality}resize=()=>{let e=Math.max(1,this.container.clientWidth),t=Math.max(1,this.container.clientHeight),n=pC[this.quality],r=Math.sqrt(n.megapixels*1e6/(e*t));this.renderer.setPixelRatio(Math.min((window.devicePixelRatio||1)*Math.min(1,n.pixelRatio),n.pixelRatio,r)),this.renderer.setSize(e,t);let i=this.renderer.getDrawingBufferSize(new R);this.post.setSize(i.x,i.y),this.camera.aspect=e/t,this.camera.updateProjectionMatrix()};render(e){this.castersPrepared||=(uC(this.scene),!0),this.sky.update(e),this.post.render(this.scene,this.camera)}dispose(){window.removeEventListener(`resize`,this.resize),this.renderer.domElement.removeEventListener(`webglcontextrestored`,this.bakeSky),this.environment?.dispose(),this.clouds.dispose(),this.sky.dispose(),this.sun.dispose(),this.post.dispose(),this.renderer.dispose(),this.renderer.domElement.remove()}},hC=`white-noon.settings`,gC={sensitivity:1,reducedMotion:!1,fov:100,volume:.7,quality:`auto`,invertY:!1,fullscreen:!1};function _C(e){try{return window.localStorage.getItem(e)}catch{return null}}function vC(e,t){try{window.localStorage.setItem(e,t)}catch{}}function yC(){return window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches??!1}function bC(){let e={...gC,reducedMotion:yC()},t={};try{let e=JSON.parse(_C(hC)??`{}`);e&&typeof e==`object`&&(t=e)}catch{}let r=(e,t,r,i)=>typeof e==`number`&&Number.isFinite(e)?n(e,t,r):i,i=(e,t)=>typeof e==`boolean`?e:t;return e.sensitivity=r(t.sensitivity,.2,3,e.sensitivity),e.fov=r(t.fov,80,120,e.fov),e.volume=r(t.volume,0,1,e.volume),e.reducedMotion=i(t.reducedMotion,e.reducedMotion),e.invertY=i(t.invertY,e.invertY),e.fullscreen=i(t.fullscreen,e.fullscreen),(t.quality===`high`||t.quality===`medium`||t.quality===`low`)&&(e.quality=t.quality),e}function xC(e){let t={...e};e.reducedMotion===yC()&&delete t.reducedMotion,vC(hC,JSON.stringify(t))}var SC=`white-noon.best`,CC=class{phase=`menu`;time=0;clockRunning=!1;checkpoint=0;falls=0;splits=[0];best=wC();resetRun(){this.time=0,this.clockRunning=!1,this.checkpoint=0,this.falls=0,this.splits=[0]}tick(e){this.phase===`running`&&this.clockRunning&&(this.time+=e)}reach(e){for(let t=this.checkpoint+1;t<=e;t++)this.splits[t]=this.time;this.checkpoint=e;let t=this.best?.splits[e];return t===void 0?null:EC(this.time,t)}finish(e){this.phase=`finished`,this.clockRunning=!1;let t=wC();t&&!(this.best&&this.best.time<=t.time)&&(this.best=t);let n=this.best?.time??null,r=n===null||this.time<n;return r&&(this.best={time:this.time,splits:[...this.splits]},vC(SC,JSON.stringify(this.best))),{time:this.time,best:this.best.time,isNewBest:r,delta:n===null?null:EC(this.time,n),falls:this.falls,splits:e.map(({name:e,index:t})=>({name:e,time:this.splits[t]??this.time}))}}};function wC(){try{let e=JSON.parse(_C(SC)??`null`);if(!e||typeof e!=`object`)return null;let{time:t,splits:n}=e;return typeof t!=`number`||!(t>0)?null:{time:t,splits:Array.isArray(n)&&n.every(e=>typeof e==`number`)?n:[]}}catch{return null}}function TC(e){return Math.floor(Math.max(0,e)*100+1e-6)}function EC(e,t){return(TC(e)-TC(t))/100}function ew(e){let t=TC(e),n=Math.floor(t/6e3),r=Math.floor(t/100)%60,i=t%100;return`${n}:${String(r).padStart(2,`0`)}.${String(i).padStart(2,`0`)}`}function tw(e){return`${e<0?`−`:e>0?`+`:`±`}${Math.abs(e).toFixed(2)}`}function Y(e,t=``,...n){let r=document.createElement(e);return t&&(r.className=t),r.append(...n),r}function nw(e){let t=document.createElement(`template`);return t.innerHTML=e,t.content.firstElementChild}var rw=`<svg viewBox="0 0 16 22" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="19" rx="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 5h2v5H7z" fill="currentColor"/></svg>`;function iw(e){let t=Y(`kbd`,`key`);return e===`Mouse`?(t.classList.add(`key-mouse`),t.append(nw(rw),Y(`span`,`visually-hidden`,e))):t.textContent=e,t}var aw=2.2,ow=[`C`,`Ctrl`],sw=class{root=Y(`div`,`hud`);time=document.createTextNode(``);ticks=Y(`div`,`hud-ticks`);notice=Y(`div`,`hud-notice`);hint=Y(`div`,`hud-hint`);shownTime=``;noticeTimer=0;constructor(e){this.ticks.setAttribute(`role`,`img`),this.notice.setAttribute(`role`,`status`),this.hint.setAttribute(`role`,`status`);let t=Y(`div`,`hud-clock`,Y(`div`,`hud-time`,this.time),this.ticks);this.root.append(Y(`div`,`hud-dot`),Y(`div`,`hud-top`,t,this.notice),this.hint),this.setTime(0),this.setVisible(!1),e.append(this.root)}setVisible(e){this.root.hidden=!e}reset(){this.hideNotice(),this.setTime(0)}setTime(e){let t=ew(e);t!==this.shownTime&&(this.shownTime=t,this.time.data=t)}setSection(e,t){for(;this.ticks.childElementCount<t;)this.ticks.append(Y(`i`));for(;this.ticks.childElementCount>t;)this.ticks.lastElementChild.remove();[...this.ticks.children].forEach((t,n)=>{t.className=n<e?`done`:n===e?`current`:``}),this.ticks.setAttribute(`aria-label`,`Section ${e+1} of ${t}`)}showCheckpoint(e,t,n){let r=[Y(`span`,`hud-notice-number`,String(t+1)),Y(`span`,`hud-notice-name`,e)];n!==null&&r.push(Y(`span`,`hud-notice-delta`,tw(n))),this.notice.replaceChildren(...r),this.notice.classList.add(`visible`),window.clearTimeout(this.noticeTimer),this.noticeTimer=window.setTimeout(()=>this.hideNotice(),aw*1e3)}hideNotice(){window.clearTimeout(this.noticeTimer),this.notice.classList.remove(`visible`)}setHint(e){e&&this.hint.replaceChildren(...cw(e.keys),Y(`span`,`hud-hint-text`,e.text)),this.hint.classList.toggle(`visible`,e!==null)}dispose(){window.clearTimeout(this.noticeTimer),this.root.remove()}};function cw(e){if(!ow.every(t=>e.includes(t)))return e.map(iw);let[t,n]=ow.map(iw);return[t,Y(`span`,`or`,`or`),n]}var lw=0,uw=e=>`${e}-${lw++}`;function dw(e){let t=Y(`input`,`slider`),n=Y(`output`,`row-value`);t.type=`range`,t.id=uw(`slider`),t.min=String(e.min),t.max=String(e.max),t.step=String(e.step),t.value=String(e.value),n.htmlFor.add(t.id);let r=()=>{let r=t.valueAsNumber,i=e.format(r);n.textContent=i,t.setAttribute(`aria-valuetext`,i),t.style.setProperty(`--fill`,String((r-e.min)/(e.max-e.min)))};r(),t.addEventListener(`input`,()=>{r(),e.onInput(t.valueAsNumber)}),t.addEventListener(`change`,()=>e.onCommit());let i=Y(`label`,`row-label`,e.label);return i.htmlFor=t.id,pw(i,e.note,t,n)}function fw(e){let t=uw(`choice`),n=Y(`div`,`choice`);n.setAttribute(`role`,`radiogroup`);for(let r of e.options){let i=Y(`input`,`visually-hidden`);i.type=`radio`,i.name=t,i.checked=r.value===e.value,i.addEventListener(`change`,()=>e.onChange(r.value)),n.append(Y(`label`,`choice-option`,i,Y(`span`,``,r.label)))}let r=Y(`span`,`row-label`,e.label);return r.id=`${t}-label`,n.setAttribute(`aria-labelledby`,r.id),pw(r,e.note,n)}function pw(e,t,n,r){let i=Y(`div`,`row`,e,n);if(r&&i.append(r),t){let e=Y(`p`,`row-note`,t);e.id=uw(`note`),n.setAttribute(`aria-describedby`,e.id),i.append(e)}return i}var mw=100,hw=114,gw=(e,t)=>{let n=e*Math.PI*2;return`${(Math.sin(n)*t).toFixed(2)} ${(-Math.cos(n)*t).toFixed(2)}`},_w=class{root=Y(`div`,`dial`);scale;face;caption=Y(`p`,`dial-caption`);constructor(){this.face=nw(`<svg viewBox="-114 -114 228 228" aria-hidden="true">
        <g/>
        <path class="dial-hand-minute" d="M0 -${mw}V-54"/>
        <path class="dial-hand-hour" d="M0 -54V7"/>
      </svg>`),this.scale=this.face.firstElementChild,this.root.append(this.face,this.caption),this.showMinutes()}visibleCentre(){let e=this.face.getBoundingClientRect(),t=e.width/2*(mw/hw),n=(e,n)=>(Math.max(0,e-t)+Math.min(n,e+t))/2/n;return{x:n(e.left+e.width/2,window.innerWidth),y:n(e.top+e.height/2,window.innerHeight)}}setCaption(...e){this.caption.replaceChildren(...e)}showMinutes(){let e=``,t=``;for(let n=0;n<60;n++){let r=n%5==0,i=`M${gw(n/60,101.4)}L${gw(n/60,mw+(r?4.6:3.2))}`;r?t+=i:e+=i}this.scale.innerHTML=`<path class="dial-minutes" d="${e}"/><path class="dial-hours" d="${t}"/>`}showSections(e){let t=e.reduce((e,t)=>e+t,0),n=.0035,r=102.6,i=``,a=0;e.forEach((o,s)=>{let c=a+(t>0?o/t:1/e.length);if(c-a>n*2){let e=+(c-a-n*2>.5),t=`M${gw(a+n,r)}A${r} ${r} 0 ${e} 1 ${gw(c-n,r)}`,[o,l]=gw((a+c)/2,109.4).split(` `);i+=`<path class="dial-section" d="${t}"/><text class="dial-number" x="${o}" y="${l}">${s+1}</text>`}a=c}),this.scale.innerHTML=i}},vw=[{keys:[`W`,`A`,`S`,`D`],action:`Move`},{keys:[`Mouse`],action:`Look around`},{keys:[`Shift`],action:`Sprint`},{keys:[`Space`],action:`Jump`},{keys:[`C`,`Ctrl`],either:!0,action:`Slide`},{keys:[`E`],action:`Vault, interact`},{keys:[`R`],action:`Restart from checkpoint`},{keys:[`Esc`],action:`Pause, free the mouse`}],yw=[{name:`Slide`,text:`Hold C at a sprint. C is safer than Ctrl in a browser window, where Ctrl+W closes the tab.`},{name:`Vault`,text:`Press E just before a waist-high obstacle. You keep your speed.`},{name:`Wall run`,text:`Jump along a red wall and hold W. Press Space to leap off before you slip.`},{name:`Climb`,text:`Jump at a ledge and hold W. If your hands reach it, you pull yourself up.`},{name:`Cable`,text:`Jump at it and you catch it. Space lets go early.`}],bw=700,xw=class{parent;settings;callbacks;root=Y(`div`,`menu`);dial=new _w;content=Y(`main`,`screen`);events=new AbortController;screen=null;home=`main`;best=null;keysReadyAt=0;hovered=null;constructor(e,t,n){this.parent=e,this.settings=t,this.callbacks=n,this.root.append(Y(`div`,`page`),this.dial.root,this.content),e.append(this.root),this.publishMotion();let{signal:r}=this.events;window.addEventListener(`keydown`,this.onKeyDown,{signal:r}),this.root.addEventListener(`pointerover`,this.onPointerOver,{signal:r})}showMain(e){this.best=e,this.openMain()}showPause(){this.openPause()}showFinish(e){this.best=e.best;let t=ww(e),n=t.map((n,r)=>(t[r+1]??e.time)-n),r=this.button(`Restart`,this.callbacks.onRestartRun,`primary`),i=Y(`dl`,`facts`),a=(e,t)=>{i.append(Y(`div`,``,Y(`dt`,``,e),Y(`dd`,``,t)))};a(e.isNewBest?Y(`strong`,`badge`,`New best time`):`Best time`,ew(e.best)),e.delta!==null&&a(e.isNewBest?`Against old best`:`Against best`,tw(e.delta)),a(`Falls`,String(e.falls));let o=Y(`table`,`splits`);o.setAttribute(`aria-label`,`Time per section`),o.append(Y(`thead`,``,Cw(`th`,`col`,[``,`Section`,`Split`,`Clock`])));let s=Y(`tbody`);e.splits.forEach(({name:r},i)=>{let a=t[i+1]??e.time,o=n[i]>0?EC(a,t[i]).toFixed(2):`–`;s.append(Cw(`td`,null,[String(i+1),r,o,ew(a)]))}),o.append(s),this.dial.setCaption(),this.dial.showSections(n),this.open(`finish`,[Y(`h1`,`finish-title`,`LEVEL COMPLETE`),Y(`p`,`finish-time`,ew(e.time)),i,o,this.message(),Y(`div`,`actions`,r,this.button(`Main menu`,this.callbacks.onQuit))],r),this.keysReadyAt=performance.now()+bw}setMessage(e){let t=this.content.querySelector(`.message`);t&&(t.textContent=e)}pictureFrame(){return this.dial.visibleCentre()}hide(){this.screen=null,this.parent.dataset.screen=`none`,this.content.replaceChildren()}dispose(){this.events.abort(),this.root.remove(),delete this.parent.dataset.screen,delete this.parent.dataset.motion}openMain(){this.home=`main`;let e=this.button(`Start Game`,this.callbacks.onStart,`primary`);this.dial.showMinutes(),this.best===null?this.dial.setCaption(`No best time yet`):this.dial.setCaption(`Best time `,Y(`strong`,``,ew(this.best))),this.open(`main`,[Y(`h1`,`title`,Sw()),Y(`p`,`tagline`,`Cross the city while the shadows are short.`),e,this.message(),Y(`div`,`pair`,this.settingsButton(),this.controlsButton()),this.sensitivityRow(),this.motionRow()],e)}openPause(){this.home=`pause`;let{onResume:e,onRestartCheckpoint:t,onRestartRun:n,onQuit:r}=this.callbacks,i=this.button(`Resume`,e,`primary`);this.dial.showMinutes(),this.dial.setCaption(),this.open(`pause`,[Y(`h1`,`heading`,`Paused`),i,this.message(),this.button(`Restart from checkpoint`,t),this.button(`Restart run`,n),Y(`div`,`pair`,this.settingsButton(),this.controlsButton()),this.button(`Quit to main menu`,r)],i)}openSettings(){let{settings:e}=this,t=this.sensitivityRow(),n=[{label:`Off`,value:!1},{label:`On`,value:!0}];this.dial.setCaption(),this.open(`settings`,[Y(`h1`,`heading`,`Settings`),Y(`div`,`rows`,t,fw({label:`Invert vertical look`,options:n,value:e.invertY,onChange:e=>this.change({invertY:e})}),this.motionRow(),dw({label:`Field of view`,min:80,max:120,step:1,value:e.fov,format:e=>`${e}°`,onInput:e=>this.apply({fov:e}),onCommit:this.callbacks.onClick}),dw({label:`Volume`,min:0,max:100,step:5,value:Math.round(e.volume*100),format:e=>`${e}%`,onInput:e=>this.apply({volume:e/100}),onCommit:this.callbacks.onClick}),fw({label:`Graphics`,options:[{label:`Auto`,value:`auto`},{label:`High`,value:`high`},{label:`Medium`,value:`medium`},{label:`Low`,value:`low`}],value:e.quality,onChange:e=>this.change({quality:e})}),fw({label:`Fullscreen on start`,note:`In Chrome and Edge this also keeps Ctrl+W from closing the tab in the middle of a slide.`,options:n,value:e.fullscreen,onChange:e=>this.change({fullscreen:e})})),this.backButton()],t.querySelector(`input`))}openControls(){let e=this.backButton(),t=Y(`table`,`keys`);t.setAttribute(`aria-label`,`Keys`);for(let{keys:e,either:n,action:r}of vw){let i=Y(`th`);i.scope=`row`,e.forEach((e,t)=>{n&&t>0&&i.append(Y(`span`,`or`,`or`)),i.append(iw(e))}),t.append(Y(`tr`,``,i,Y(`td`,``,r)))}let n=Y(`dl`,`techniques`);for(let{name:e,text:t}of yw)n.append(Y(`div`,``,Y(`dt`,``,e),Y(`dd`,``,t)));this.dial.setCaption(),this.open(`controls`,[Y(`h1`,`heading`,`Controls`),Y(`div`,`columns`,t,n),e],e)}openPage(e){this.callbacks.onNavigate(),e()}goBack(){let e=this.screen;this.home===`pause`?this.openPause():this.openMain(),this.content.querySelector(`[data-opens="${e}"]`)?.focus()}open(e,t,n){this.screen=e,this.keysReadyAt=0,this.parent.dataset.screen=e,this.content.replaceChildren(...t),this.content.scrollTop=0,n.focus({preventScroll:!0})}button(e,t,n=`plain`){let r=Y(`button`,n,Y(`span`,``,e));return r.type=`button`,r.addEventListener(`click`,()=>{this.callbacks.onClick(),t()}),r}backButton(){let e=this.button(`Back`,()=>this.goBack(),`back`),t=iw(`Esc`);return t.setAttribute(`aria-hidden`,`true`),e.append(t),e}settingsButton(){let e=this.button(`Settings`,()=>this.openPage(()=>this.openSettings()));return e.dataset.opens=`settings`,e}controlsButton(){let e=this.button(`Controls`,()=>this.openPage(()=>this.openControls()));return e.dataset.opens=`controls`,e}message(){let e=Y(`p`,`message`);return e.setAttribute(`role`,`status`),e}sensitivityRow(){return dw({label:`Mouse sensitivity`,min:.2,max:3,step:.05,value:this.settings.sensitivity,format:e=>e.toFixed(2),onInput:e=>this.apply({sensitivity:e}),onCommit:this.callbacks.onClick})}motionRow(){return fw({label:`Camera motion`,options:[{label:`Full`,value:!1},{label:`Reduced`,value:!0}],value:this.settings.reducedMotion,onChange:e=>this.change({reducedMotion:e})})}apply(e){Object.assign(this.settings,e),this.publishMotion(),this.callbacks.onSettingsChanged()}change(e){this.apply(e),this.callbacks.onClick()}publishMotion(){this.parent.dataset.motion=this.settings.reducedMotion?`reduced`:`full`}onPointerOver=e=>{let t=e.target.closest(`button, .choice-option, .slider`);t&&t!==this.hovered&&this.callbacks.onHover(),this.hovered=t};onKeyDown=e=>{if(!(!this.screen||e.ctrlKey||e.altKey||e.metaKey))switch(e.key){case` `:case`Enter`:e.repeat||performance.now()<this.keysReadyAt?e.preventDefault():this.content.contains(document.activeElement)||this.moveFocus(0,e);break;case`Escape`:(this.screen===`settings`||this.screen===`controls`)&&(e.preventDefault(),this.callbacks.onClick(),this.goBack());break;case`ArrowDown`:this.moveFocus(1,e);break;case`ArrowUp`:this.moveFocus(-1,e);break;case`ArrowRight`:case`ArrowLeft`:document.activeElement instanceof HTMLInputElement||this.moveFocus(e.key===`ArrowRight`?1:-1,e)}};moveFocus(e,t){t.preventDefault();let n=[...this.content.querySelectorAll(`button, .slider, .choice input:checked`)],r=n.indexOf(document.activeElement),i=Math.max(0,n.findIndex(e=>e.matches(`.primary`)));n[r<0?i:(r+e+n.length)%n.length]?.focus(),this.callbacks.onHover()}};function Sw(){return nw(`<svg class="wordmark" role="img" aria-label="White Noon"><use href="#wordmark"/></svg>`)}function Cw(e,t,n){return Y(`tr`,``,...n.map(n=>{let r=Y(e,``,n);return t&&(r.scope=t),r}))}function ww({splits:e,time:t}){let n=e.map(e=>e.time);for(let e=n.length-1;e>=0;e--)n[e]=Math.min(n[e],n[e+1]??t);return n}function Tw(e,t){if(e.y<t.y||e.y>t.y+t.h)return!1;let n=Math.cos(t.yaw),r=Math.sin(t.yaw),i=e.x-t.x,a=e.z-t.z;return Math.abs(i*n-a*r)<=t.w/2&&Math.abs(i*r+a*n)<=t.d/2}var Ew=class{checkpoints;hints;finish;constructor(e){this.checkpoints=e.checkpoints,this.hints=e.hints,this.finish=e.finish}get sections(){return this.checkpoints.flatMap(({name:e,index:t})=>e===null?[]:[{name:e,index:t}])}get(e){return this.checkpoints[e]}reached(e,t){for(let n=this.checkpoints.length-1;n>t;n--)if(Tw(e,this.checkpoints[n].trigger))return n;return-1}hintAt(e){return this.hints.find(t=>Tw(e,t.trigger))??null}hasFallen(e,t){return e.y<this.checkpoints[t].killY}crossedFinish(e,t){if(Tw(t,this.finish))return!0;let n=this.finish,r=Math.sin(n.yaw),i=Math.cos(n.yaw),a=(e.x-n.x)*r+(e.z-n.z)*i,o=(t.x-n.x)*r+(t.z-n.z)*i;if(a<=0||o>0)return!1;let s=a/(a-o);return Tw({x:e.x+(t.x-e.x)*s,y:e.y+(t.y-e.y)*s,z:e.z+(t.z-e.z)*s},n)}},eT=new V,tT=new z,nT=new z,rT=new Ts,iT=[{key:`e`,n:[1,0,0],u:[0,0,-1],v:[0,1,0]},{key:`w`,n:[-1,0,0],u:[0,0,1],v:[0,1,0]},{key:`t`,n:[0,1,0],u:[1,0,0],v:[0,0,-1]},{key:`b`,n:[0,-1,0],u:[1,0,0],v:[0,0,1]},{key:`s`,n:[0,0,1],u:[1,0,0],v:[0,1,0]},{key:`n`,n:[0,0,-1],u:[-1,0,0],v:[0,1,0]}],aT=class{buckets=new Map;bucket(e){let t=this.buckets.get(e);return t||(t={positions:[],normals:[],uvs:[],colors:[],indices:[]},this.buckets.set(e,t)),t}box(e,t){let n=this.bucket(e),{x:r,y:i,z:a,w:o,h:s,d:c}=t,l=Math.cos(t.yaw??0),u=Math.sin(t.yaw??0),d=1/(t.uvScale??1),f=t.uvOffset??0,p=t.skip??``;eT.set(t.color??0xffffff);let{r:m,g:h,b:g}=eT,_=1-(t.ao??0);for(let e of iT){if(p.includes(e.key))continue;let t=n.positions.length/3,[v,y,b]=e.n,x=Math.abs(e.u[0])*o+Math.abs(e.u[2])*c,S=Math.abs(e.v[1])*s+Math.abs(e.v[2])*c;for(let t=0;t<4;t++){let p=t===1||t===2?.5:-.5,C=t>=2?.5:-.5,w=(v*.5+e.u[0]*p+e.v[0]*C)*o,T=(y*.5+e.v[1]*C+.5)*s,E=(b*.5+e.u[2]*p+e.v[2]*C)*c;n.positions.push(r+w*l+E*u,i+T,a-w*u+E*l),n.normals.push(v*l+b*u,y,-v*u+b*l),n.uvs.push(((p+.5)*x+f)*d,((C+.5)*S+(y===0?0:f))*d);let D=T<s*.5?_:1;n.colors.push(m*D,h*D,g*D)}n.indices.push(t,t+1,t+2,t,t+2,t+3)}return this}add(e,t,n,r=0xffffff){let i=this.bucket(e),a=i.positions.length/3,o=t.getAttribute(`position`),s=t.getAttribute(`normal`),c=t.getAttribute(`uv`),l=t.getAttribute(`color`);eT.set(r),rT.getNormalMatrix(n);for(let e=0;e<o.count;e++)tT.fromBufferAttribute(o,e).applyMatrix4(n),i.positions.push(tT.x,tT.y,tT.z),nT.fromBufferAttribute(s,e).applyMatrix3(rT).normalize(),i.normals.push(nT.x,nT.y,nT.z),i.uvs.push(c?c.getX(e):0,c?c.getY(e):0),i.colors.push(eT.r*(l?l.getX(e):1),eT.g*(l?l.getY(e):1),eT.b*(l?l.getZ(e):1));if(t.index)for(let e=0;e<t.index.count;e++)i.indices.push(a+t.index.getX(e));else for(let e=0;e<o.count;e++)i.indices.push(a+e);return this}build(e,t={}){let n=[];for(let[r,i]of this.buckets){if(i.indices.length===0)continue;let a=new Ed;a.setAttribute(`position`,new H(i.positions,3)),a.setAttribute(`normal`,new H(i.normals,3)),a.setAttribute(`uv`,new H(i.uvs,2)),a.setAttribute(`color`,new H(i.colors,3)),a.setIndex(i.indices),a.computeBoundingSphere();let o=new rp(a,r),s=r.userData.flat===!0;o.castShadow=(t.castShadow??!0)&&!s,o.receiveShadow=t.receiveShadow??!0,o.matrixAutoUpdate=!1,e.add(o),n.push(o)}return this.buckets.clear(),n}};function oT(e,t,n,r=0,i=1,a=0,o=0){let s=typeof i==`number`?[i,i,i]:i;return new B().compose(new z(e,t,n),new Ss().setFromEuler(new tl(a,r,o,`YXZ`)),new z(s[0],s[1],s[2]))}function sT(e){e.traverse(e=>{let t=e;t.geometry&&t.geometry.dispose()})}var cT=0xf3f5f7;function lT(e,t,n){let r=oT(n.x,0,n.z,n.yaw),i=(n,i,a,o)=>{let s=i.clone().sub(n),c=s.length(),l=new B().compose(n.clone().addScaledVector(s,.5),new Ss().setFromUnitVectors(uT,s.normalize()),new z(a,c,a));e.add(t,fT,r.clone().multiply(l),o)},a=(e,t,n)=>new z(e,t,n),o=(n,i,a,o,s,c,l)=>{e.add(t,dT,r.clone().multiply(oT(n,i,a,0,[o,s,c])),l)},s=.95,{height:c,reach:l}=n,u=[[-.95,-.95],[s,-.95],[s,s],[-.95,s]];for(let[e,t]of u)i(a(e,0,t),a(e,c,t),.26,J.yellow);let d=3.2;for(let e=0,t=0;e+d<=c;e+=d,t++)u.forEach(([n,r],o)=>{let[s,c]=u[(o+1)%4];i(a(t%2?n:s,e,t%2?r:c),a(t%2?s:n,e+d,t%2?c:r),.13,J.yellow)});let f=c+1.2;o(0,c+.5,0,2.6,1.2,2.6,cT),o(1.7,c+.7,-1.2,1.5,2.1,1.8,cT),o(1.7,c+1,-2.12,1.3,1,.06,J.graphite);let p=a(0,c+8.5,0);for(let[e,t]of u)i(a(e,f,t),p,.2,J.yellow);let m=2.4,h=Math.floor(l/m),g=e=>a(0,f+1.5,e);for(let e of[-.7,.7])i(a(e,f,0),a(e,f,-h*m),.18,J.yellow);i(g(0),g(-h*m+1),.18,J.yellow);for(let e=0;e<h;e++){let t=-e*m;for(let e of[-.7,.7])i(a(e,f,t),g(t-m/2),.1,cT);for(let e of[-.7,.7])i(g(t-m/2),a(e,f,t-m),.1,cT)}for(let e of[-.7,.7])i(a(e,f,0),a(e,f,12),.2,J.yellow);o(0,f-1.4,10.4,2,2.6,2.6,J.darkGray),i(p,g(-l*.62),.09,cT),i(p,a(0,f,11.5),.09,cT);let _=-l*.7;o(0,f-.35,_,1.6,.4,1.6,J.darkGray),i(a(0,f,_),a(0,f-16,_),.07,J.darkGray),o(0,f-17,_,.7,1.1,.7,J.yellow)}var uT=new z(0,1,0),dT=new mm(1,1,1),fT=new gm(.6,.6,1,4,1,!0);function X(e,t,n){let r=Math.cos(e.yaw),i=Math.sin(e.yaw);return{x:e.x+t*r+n*i,z:e.z-t*i+n*r}}function pT(e,t){let n=Math.cos(e.yaw),r=Math.sin(e.yaw),i=t.x-e.x,a=t.z-e.z;return{x:i*n-a*r,z:i*r+a*n}}function mT(e,t=0){let n=e.w/2+t,r=e.d/2+t;return[X(e,-n,r),X(e,n,r),X(e,n,-r),X(e,-n,-r)]}function hT(e,t,n=0){let r=(Math.hypot(e.w,e.d)+Math.hypot(t.w,t.d))/2+n,i=t.x-e.x,a=t.z-e.z;if(i*i+a*a>r*r)return!1;for(let[r,o]of[[e,t],[t,e]]){let e=Math.cos(r.yaw),t=Math.sin(r.yaw),s=Math.abs(Math.cos(o.yaw-r.yaw)),c=Math.abs(Math.sin(o.yaw-r.yaw)),l=Math.abs(i*e-a*t),u=Math.abs(i*t+a*e);if(l>r.w/2+(o.w*s+o.d*c)/2+n||u>r.d/2+(o.w*c+o.d*s)/2+n)return!1}return!0}function gT(e,t,n){let r=n.x-t.x,i=n.z-t.z,a=r*r+i*i,o=a>0?Math.min(1,Math.max(0,((e.x-t.x)*r+(e.z-t.z)*i)/a)):0;return Math.hypot(e.x-t.x-r*o,e.z-t.z-i*o)}function _T(e,t,n){let r=pT(e,t),i=pT(e,n);if(function(e,t,n,r){return yT(e,{x:t.x-e.x,z:t.z-e.z},n,r,1)!==null}(r,i,e.w/2,e.d/2))return 0;let a=Math.min(vT(r,e),vT(i,e));for(let t of[-.5,.5])for(let n of[-.5,.5])a=Math.min(a,gT({x:t*e.w,z:n*e.d},r,i));return a}function vT(e,t){return Math.hypot(Math.max(0,Math.abs(e.x)-t.w/2),Math.max(0,Math.abs(e.z)-t.d/2))}function yT(e,t,n,r,i){let a=0,o=i;for(let[i,s,c]of[[e.x,t.x,n],[e.z,t.z,r]]){if(Math.abs(s)<1e-9){if(Math.abs(i)>c)return null;continue}let e=(-c-i)/s,t=(c-i)/s;if(a=Math.max(a,Math.min(e,t)),o=Math.min(o,Math.max(e,t)),a>o)return null}return[a,o]}function bT(e,t,n,r){let i=Math.cos(e.yaw),a=Math.sin(e.yaw),o={x:n.x*i-n.z*a,z:n.x*a+n.z*i};return yT(pT(e,t),o,e.w/2,e.d/2,r)?.[0]??null}function xT(e){let t=[...e].sort((e,t)=>e.x-t.x||e.z-t.z),n=e=>{let t=[];for(let n of e){for(;t.length>=2;){let e=t[t.length-2],r=t[t.length-1];if((r.x-e.x)*(n.z-e.z)-(r.z-e.z)*(n.x-e.x)>0)break;t.pop()}t.push(n)}return t.pop(),t};return[...n(t),...n(t.reverse())]}function ST(e,t){let n=e.map(e=>pT(t,e)),r=[[`x`,1,t.w/2],[`x`,-1,t.w/2],[`z`,1,t.d/2],[`z`,-1,t.d/2]];for(let[e,t,i]of r){let r=[];n.forEach((a,o)=>{let s=n[(o+1)%n.length],c=i-t*a[e],l=i-t*s[e];if(c>=0&&r.push(a),c>=0!=l>=0){let e=c/(c-l);r.push({x:a.x+(s.x-a.x)*e,z:a.z+(s.z-a.z)*e})}}),n=r}return n.map(e=>X(t,e.x,e.z))}var CT=class e{points;length;distances=[0];constructor(e){this.points=e;for(let t=1;t<e.length;t++){let n=Math.hypot(e[t].x-e[t-1].x,e[t].z-e[t-1].z);this.distances.push(this.distances[t-1]+n)}this.length=this.distances[e.length-1]}at(e,t=0){let n=Math.min(this.length,Math.max(0,e)),r=1,i=this.points.length-1;for(;r<i;){let e=r+i>>1;this.distances[e]<n?r=e+1:i=e}let a=this.points[r-1],o=this.points[r],s=this.distances[r]-this.distances[r-1]||1,c=(n-this.distances[r-1])/s,l=(o.x-a.x)/s,u=(o.z-a.z)/s;return{x:a.x+(o.x-a.x)*c-u*t,z:a.z+(o.z-a.z)*c+l*t,yaw:Math.atan2(-l,-u)}}project(e){let t=1/0,n=0;for(let r=1;r<this.points.length;r++){let i=this.points[r-1],a=this.points[r],o=gT(e,i,a);if(o>=t)continue;t=o;let s=this.distances[r]-this.distances[r-1]||1,c=((e.x-i.x)*(a.x-i.x)+(e.z-i.z)*(a.z-i.z))/(s*s);n=this.distances[r-1]+Math.min(1,Math.max(0,c))*s}return n}distanceTo(e){let t=1/0;for(let n=1;n<this.points.length;n++)t=Math.min(t,gT(e,this.points[n-1],this.points[n]));return t}distanceToRect(e){let t=Math.hypot(e.w,e.d)/2,n=1/0;for(let r=1;r<this.points.length;r++){let i=this.points[r-1],a=this.points[r];gT(e,i,a)-t<n&&(n=Math.min(n,_T(e,i,a)))}return n}smoothed(t,n){let r=Math.ceil(this.length/t),i=[];for(let e=0;e<=r;e++){let t=e/r*this.length,a=Math.min(n,t,this.length-t),o={x:0,z:0};for(let e=-4;e<=4;e++){let n=this.at(t+e/4*a);o.x+=n.x/9,o.z+=n.z/9}i.push(o)}return new e(i)}};function wT(e,t,n,r={}){let{top:i=e,topAt:a,smooth:o=!1,uvShift:s=0,ao:c=0}=r,l=e.length,u=[],d=[],f=[],p=[],m=[],h=e.map((r,a)=>{let o=e[(a+1)%l],s=i[a],c=n-t||1,u=Math.hypot(o.x-r.x,o.z-r.z)||1,d=-(o.z-r.z)/u,f=(o.x-r.x)/u;return new z(d,((r.x-s.x)*d+(r.z-s.z)*f)/c,f).normalize()}),g=s;for(let r=0;r<l;r++){let s=(r+1)%l,_=Math.hypot(e[s].x-e[r].x,e[s].z-e[r].z),v=u.length/3,y=a?a(i[r]):n,b=a?a(i[s]):n;u.push(e[r].x,t,e[r].z,e[s].x,t,e[s].z,i[s].x,b,i[s].z,i[r].x,y,i[r].z),f.push(g,t,g+_,t,g+_,b,g,y);let x=h[r],S=o?x.clone().add(h[(r+l-1)%l]).normalize():x,C=o?x.clone().add(h[s]).normalize():x;for(let e of[S,C,C,S])d.push(e.x,e.y,e.z);let w=1-c;p.push(w,w,w,w,w,w,1,1,1,1,1,1),m.push(v,v+1,v+2,v,v+2,v+3),g+=_}return iE(u,d,f,p,m)}function TT(e,t){let n=typeof t==`number`,r=n?()=>t:t,i=[],a=[],o=[];for(let t of e)i.push(t.x,r(t),t.z),a.push(t.x,-t.z);for(let t=1;t+1<e.length;t++)o.push(0,t,t+1);let[s,c,l]=[e[0],e[1],e[2]].map(e=>new z(e.x,r(e),e.z)),u=n?new z(0,1,0):c.sub(s).cross(l.sub(s)).normalize();return iE(i,e.flatMap(()=>[u.x,u.y,u.z]),a,e.flatMap(()=>[1,1,1]),o)}function ET(e,t,n){let r=[],i=[];e.forEach((a,o)=>{let s=(o+1)%e.length,c=r.length/3;for(let i of[a,e[s],t[s],t[o]])r.push(i.x,n,i.z);i.push(c,c+1,c+2,c,c+2,c+3)});let a=r.length/3,o=e=>Array.from({length:a},()=>e).flat();return iE(r,o([0,1,0]),o([0,0]),o([1,1,1]),i)}function eE(e,t,n,r,i=0){return Array.from({length:r},(a,o)=>{let s=Math.PI/2-(o+.5)/r*Math.PI*2,c=Math.cos(s)*t,l=Math.sin(s)*n,u=Math.cos(i),d=Math.sin(i);return{x:e.x+c*u+l*d,z:e.z-c*d+l*u}})}function tE(e,t,n){return e.map(e=>({x:t.x+(e.x-t.x)*n,z:t.z+(e.z-t.z)*n}))}function nE(e,t){return e.flatMap((n,r)=>{let i=e[(r+e.length-1)%e.length],a=e[(r+1)%e.length];return[rE(n,i,t),rE(n,a,t)]})}function rE(e,t,n){let r=n/Math.hypot(t.x-e.x,t.z-e.z);return{x:e.x+(t.x-e.x)*r,z:e.z+(t.z-e.z)*r}}function iE(e,t,n,r,i){let a=new Ed;return a.setAttribute(`position`,new H(e,3)),a.setAttribute(`normal`,new H(t,3)),a.setAttribute(`uv`,new H(n,2)),a.setAttribute(`color`,new H(r,3)),a.setIndex(i),a}var aE=5,oE=9,sE=13,cE=14,lE=16,uE=130,dE=24,fE=72,pE=52,mE=Math.hypot(i9.x,i9.z),hE={x:i9.x/mE,z:i9.z/mE},gE=i9.y/mE,_E={x:-hE.x/gE,z:-hE.z/gE},vE=class{level;route;roofs;sunSamples=[];tower;start;sightlines;constructor(e){this.level=e;let{path:n}=e;this.route=new CT(n),this.tower=e.clockTower,this.start=n[0],this.roofs=e.pieces.filter(e=>e.kind===`building`).map(e=>({...e,height:e.h}));let r=this.route.at(this.route.length-90);this.sightlines=[{from:this.start,spread:7*t},{from:r,spread:15*t}];for(let e=0;e<=this.route.length;e+=6){let t=this.routeHeight(this.route.at(e));for(let n of[-7,0,7])this.sunSamples.push({...this.route.at(e,n),y:t})}}routeHeight(e){let{path:t}=this.level,n=1/0,r=t[0].y;for(let i=1;i<t.length;i++){let a=t[i-1],o=t[i],s=gT(e,a,o);if(s>=n)continue;n=s;let c=Math.hypot(e.x-a.x,e.z-a.z),l=Math.hypot(e.x-o.x,e.z-o.z);r=a.y+(o.y-a.y)*(c/(c+l||1))}return r}ceiling(e){let t=1/0;if(this.isBackdrop(e)&&(t=pE),_T(e,this.start,this.level.clockTower)<dE&&(t=Math.min(t,fE)),this.route.distanceTo(e)>uE+Math.hypot(e.w,e.d)/2)return t;for(let n of this.roofs){if(hT(e,n,oE))return 0;hT(e,n,sE)&&(t=Math.min(t,n.height-cE))}let{path:n}=this.level;for(let r=1;r<n.length;r++)_T(e,n[r-1],n[r])<lE&&(t=Math.min(t,Math.min(n[r-1].y,n[r].y)-cE));for(let n of this.sunSamples){let r=bT(e,n,hE,uE);r!==null&&(t=Math.min(t,n.y+r*gE-aE))}return t}isBackdrop(e){return this.sightlines.some(({from:t,spread:n})=>{let r=Math.hypot(this.tower.x-t.x,this.tower.z-t.z),i=Math.hypot(e.x-t.x,e.z-t.z);if(i<r)return!1;let a=(e.x-t.x)*(this.tower.x-t.x)+(e.z-t.z)*(this.tower.z-t.z);return Math.acos(Math.min(1,a/(r*i)))<n})}},yE=class{batch;material;constructor(e,t){this.batch=e,this.material=t}box(e,t,n,r,i,a,o,s=`b`){this.batch.box(this.material,{x:e,y:t,z:n,w:r,h:i,d:a,color:o,skip:s})}drum(e,t,n,r,i,a,o=12,s=r){this.shape(new gm(s,r,i,o,1,!0),oT(e,t+i/2,n),a),s>.1&&this.disc(e,t+i,n,s,a,o)}disc(e,t,n,r,i,a=12){this.shape(new hm(r,a,-Math.PI/2),oT(e,t,n,0,1,-Math.PI/2),i)}shape(e,t,n){this.batch.add(this.material,e,t,n),e.dispose()}fan(e,t,n,r){this.shape(new gm(r,r,.16,8,1,!0),oT(e,t+.08,n),0xb4bec7),this.disc(e,t+.16,n,r,J.graphite,8),this.disc(e,t+.19,n,r*.26,9082529,5)}},bE=0xaeb9c3,xE=5069156,SE={condenser:{w:2.3,h:1.45,d:1.3,shadow:`box`,model(e){e.box(0,.16,0,2.3,1.18,1.3,0xe6eaed),e.box(0,0,0,2,.16,1,xE);for(let t of[-.7,.7])e.box(0,.34,t,2,.8,.12,7766927,`bewt`);for(let t of[-.57,.57])e.fan(t,1.34,0,.47)}},chiller:{w:6.2,h:2.4,d:2.3,shadow:`box`,model(e){e.box(0,.3,0,6.2,1.86,2.3,0xdde3e8);for(let t of[-2.6,0,2.6])e.box(t,0,0,.3,.3,2,xE);for(let t of[-1.21,1.21])for(let n of[-2.02,0,2.02])e.box(n,.55,t,1.8,1.25,.14,7174790,`bewt`);for(let t of[-2,0,2])e.fan(t,2.16,0,.84)}},coolingTower:{w:3.4,h:3.5,d:3.4,shadow:`box`,model(e){e.box(0,.4,0,3.4,2.1,3.4,0xd2dae0);for(let[t,n]of[[-1.4,-1.4],[1.4,-1.4],[-1.4,1.4],[1.4,1.4]])e.box(t,0,n,.28,.4,.28,xE);for(let t=0;t<4;t++)e.box(0,.62+t*.42,0,3.48,.13,3.48,8885665,``);e.drum(0,2.5,0,1.5,.95,0xe9edf0,16,1.32),e.disc(0,3.48,0,1.18,J.graphite,16),e.disc(0,3.51,0,.3,bE,6)}},tank:{w:3.2,h:4.7,d:3.2,shadow:`round`,model(e){for(let[t,n]of[[-1,-1],[1,-1],[-1,1],[1,1]])e.box(t,0,n,.18,1.4,.18,xE,`bt`);e.box(0,1.36,0,2.7,.14,2.7,8227478,``);let t=(t,n,r,i,a=n)=>e.shape(new gm(a,n,r,14,1,!0),oT(0,t+r/2,0),i);t(1.5,1.55,2.5,0xeef1f3),t(2.4,1.59,.22,bE),t(4,1.66,.68,0xd5dce2,.02)}},vents:{w:2.6,h:1.5,d:1,shadow:`box`,model(e){for(let[t,n]of[[-.9,1.1],[0,.8],[.9,1.25]])e.shape(new gm(.2,.2,n,6,1,!0),oT(t,n/2,0),0xc3ccd4),e.drum(t,n,0,.42,.24,0xe2e7eb,7,.2)}},skylight:{w:4.4,h:1,d:2.2,shadow:`box`,model(e){e.box(0,0,0,4.4,.35,2.2,0xe9edf0);for(let t of[-1,1]){let n=(n,r,i,a)=>e.shape(new n_(n,1.18),oT(r,.62+i,t*.5,0,1,-Math.PI/2+t*.5),a);n(4.2,0,0,6264760);for(let e of[-2.1,-.7,.7,2.1])n(.12,e,.03,0xf4f6f8)}}},solar:{w:6,h:1.25,d:1.9,shadow:`box`,model(e){for(let t of[-2.4,0,2.4])e.box(t,0,-.72,.1,1.05,.1,bE),e.box(t,0,.72,.1,.3,.1,bE);let t=new mm(6,.06,1.95);e.shape(t,oT(0,.74,0,0,1,.45),0xdfe5ea);for(let t of[-2.25,-.75,.75,2.25])e.shape(new n_(1.38,1.8),oT(t,.86,.05,0,1,.45-Math.PI/2),1784678)}},mast:{w:1.4,h:9,d:1.4,shadow:`thin`,model(e){e.box(0,0,0,1.2,.2,1.2,bE),e.drum(0,.2,0,.13,5.6,0xe3e8ec,6,.09),e.drum(0,5.8,0,.05,3.2,0xe3e8ec,5,.03);for(let[t,n]of[[4.1,1.9],[5,1.4],[5.8,1]]){e.box(0,t,0,n,.07,.07,bE,`ew`);for(let r of[-.5,.5])e.box(r*n,t-.32,0,.1,.72,.1,0xf3f5f7,`b`)}}},dish:{w:2.4,h:2.8,d:2.4,shadow:`round`,model(e){e.box(0,0,0,1.2,.18,1.2,bE),e.drum(0,.18,0,.12,1.2,bE,6);let t=()=>new a_(1.5,10,3,0,Math.PI*2,0,.95);e.shape(t(),oT(0,2.5,-.9,0,1,.9+Math.PI),0xdfe6eb),e.shape(CE(t()),oT(0,2.53,-.86,0,1,.9+Math.PI),0xf6f8f9),e.shape(new gm(.03,.03,1.5,4),oT(0,1.94,.42,0,1,.9),xE)}},shrubs:{w:4.2,h:1.5,d:1.4,shadow:`box`,model(e){e.box(0,0,0,4.2,.55,1.4,0xeceff1);for(let[t,n,r]of[[-1.35,.72,6068850],[-.1,.86,4950630],[1.25,.7,7121789]])e.shape(new t_(n,0),oT(t,.72,0,t*3,[1.2,.95,.9]),r)}},parasol:{w:3,h:2.6,d:3,shadow:`round`,model(e){e.drum(0,0,0,.05,2.5,0xe9edf0,5),e.drum(0,2.1,0,1.6,.55,0xffffff,8,.05),e.drum(0,.66,0,.5,.06,0xdfe5ea,10)}},flagpole:{w:.4,h:7.4,d:.4,shadow:`thin`,model(e){e.drum(0,0,0,.2,.3,bE,8),e.drum(0,.3,0,.065,7,0xf2f4f6,6,.04),e.shape(new a_(.1,6,4),oT(0,7.36,0),0xf2f4f6)}},tree:{w:5,h:7.4,d:5,shadow:`round`,model(e){e.drum(0,0,0,.2,2.8,8088156,5,.13),e.shape(new t_(2.3,1),oT(.2,4.4,.1,.4,[1,.9,1]),5214060),e.shape(new t_(1.7,0),oT(-1,3.7,-.7,1),4357472),e.shape(new t_(1.6,0),oT(.4,5.9,-.2,2),7056255)}}};function CE(e){let t=e.index;for(let e=0;e<t.count;e+=3){let n=t.getX(e);t.setX(e,t.getX(e+2)),t.setX(e+2,n)}let n=e.getAttribute(`normal`);for(let e=0;e<n.count;e++)n.setXYZ(e,-n.getX(e),-n.getY(e),-n.getZ(e));return e}function wE(e){return SE[e]}var TE=class{placements=new Map;add(e,t,n,r,i=0,a=1,o=0xffffff){let s=this.placements.get(e);s||this.placements.set(e,s=[]),s.push({matrix:oT(t,n,r,i,a),tint:o})}build(e,t){let n=new V;for(let[r,i]of this.placements){let a=new nm(EE(r,t),t,i.length);i.forEach(({matrix:e,tint:t},r)=>{a.setMatrixAt(r,e),a.setColorAt(r,n.set(t))}),a.name=`city-${r}`,a.computeBoundingSphere(),a.receiveShadow=!0,a.matrixAutoUpdate=!1,e.add(a)}}};function EE(e,t){let n=new aT;return SE[e].model(new yE(n,t)),n.build(new xl)[0].geometry}var eD=new B,tD=.4,nD=class{y;shade;shadeMaterial;props;random;taken=[];inner;constructor(e,t,n,r,i,a){this.y=t,this.shade=n,this.shadeMaterial=r,this.props=i,this.random=a,this.inner={...e,w:e.w-tD*2,d:e.d-tD*2}}get size(){return this.inner.w*this.inner.d}get rect(){return this.inner}occupy(e){this.taken.push(e)}shadow(e,t,n=0){let r=ST(xT([n,t].flatMap(t=>e.map(e=>({x:e.x+_E.x*t,z:e.z+_E.z*t})))),this.inner);r.length<3||this.shade.add(this.shadeMaterial,TT(r.reverse(),this.y+.03),eD)}find(e,t,n=.7,r=!1){let{inner:i,random:a}=this;for(let o=0;o<10;o++){let o=a()<.5,[s,c]=o?[t,e]:[e,t],l=(i.w-s)/2-.4,u=(i.d-c)/2-.4;if(l<0||u<0)continue;let d=(a()*2-1)*l,f=(a()*2-1)*u;r&&o?d=Math.sign(d)*l:r&&(f=Math.sign(f)*u);let p={...X(i,d,f),w:e,d:t,yaw:i.yaw+(o?Math.PI/2:0)};if(!this.taken.some(e=>hT(e,p,n)))return this.taken.push(p),p}return null}row(e,t,n={}){let{gap:r=.5,tint:i,edge:a=!1,rows:o=1}=n,s=wE(e),c={x:s.w+r,z:s.d+r+.5},l=this.find(t*c.x-r,o*c.z-r-.5,.8,a);if(!l)return!1;for(let n=0;n<t;n++)for(let r=0;r<o;r++){let a=X(l,(n-(t-1)/2)*c.x,(r-(o-1)/2)*c.z);this.put(e,a,l.yaw,i)}return!0}put(e,t,n,r,i=1){let{w:a,h:o,d:s,shadow:c}=wE(e);this.props.add(e,t.x,this.y,t.z,n,i,r),c===`thin`?this.shadow(mT({...t,w:.24,d:.24,yaw:n}),o*i):c===`round`?this.shadow(eE(t,a/2*i,s/2*i,8,n),o*i*.92,o*i*.3):this.shadow(mT({...t,w:a*i,d:s*i,yaw:n}),o*i)}},rD=new B,iD=.9,aD=0xf6f8f9,oD=0xe2e9ee,sD=170,cD=class{out;random=Math.random;batch;building;constructor(e){this.out=e}draw(e,t){switch(this.random=u(e.seed*7919),this.batch=t,this.building=e,e.form){case`block`:this.volumes(this.massBlock());break;case`slab`:this.volumes(this.massSlab());break;case`stepped`:this.volumes(this.massStepped());break;case`twin`:this.volumes(this.massTwin());break;case`round`:this.drawRound();break;case`chamfered`:this.drawChamfered();break;case`tapered`:this.drawTapered();break;case`sloped`:this.drawSloped();break;case`site`:this.drawSite()}}volume(e,t,n,r={}){let{facade:i,tint:a}=this.building;return{x:e.x,z:e.z,w:e.w,d:e.d,yaw:e.yaw,y0:t,y1:n,facade:i,tint:a,...r}}get plantFacade(){return this.building.detail===0?`ribbon`:`louvre`}floors(e,t){return q*Math.round(e+this.random()*(t-e))}massBlock(){let e=this.building,t=e.height,n=this.random();if(e.detail===0){if(n<.45||t<21)return[this.volume(e,0,t)];let[r,i]=dD(e,.55+this.random()*.15,this.random()<.5);return[this.volume(r,0,t),this.volume(i,0,t-this.floors(2,6))]}let r=e.accent??e.tint;if(n<.36&&Math.max(e.w,e.d)>=21){let[n,r]=dD(e,.6,this.random()<.5),i=t-this.floors(2,5);return[this.volume(n,0,t),this.volume(r,0,i,{tint:e.tint})]}if(n<.64&&Math.min(e.w,e.d)>=18){let n=q*(this.random()<.5?1:2),i={...e,w:e.w-6,d:e.d-6};return[this.volume(e,0,t-n),this.volume(i,t-n,t,{tint:r})]}if(n<.82&&Math.min(e.w,e.d)>=18){let n={...X(e,0,-e.d/2+6),w:e.w-6,d:9,yaw:e.yaw},i=t-this.floors(1,3);return[this.volume(e,0,i),this.volume(n,i,t,{tint:r,facade:e.accent?`panel`:e.facade})]}return[this.volume(e,0,t)]}massSlab(){let e=this.building,t=pD(e,36,30),n=[],r=0;if((t.w<e.w-2||t.d<e.d-2)&&(r=this.floors(3,5),n.push(this.volume(fD(e),0,r,{facade:`ribbon`,tint:0xffffff}))),e.height<90)return[...n,this.volume(t,r,e.height)];let i=q*2,a={...t,w:t.w-5,d:t.d-5};return n.push(this.volume(t,r,e.height-i),this.volume(a,e.height-i,e.height,{facade:this.plantFacade})),n}massStepped(){let e=this.building,t=pD(e,42,40),n=[[1,.44],[.8,.7],[.6,.88],[.38,1]],r=0;return n.map(([n,i])=>{let a=Math.round(e.height*i/q)*q,o=this.volume({...t,w:t.w*n,d:t.d*n},r,a);return r=a,o})}massTwin(){let e=this.building,t=Math.round(e.w*.36/3)*3,n=n=>({...X(e,n*(e.w-t)/2,0),w:t,d:e.d,yaw:e.yaw}),r=Math.round(e.height*.62/q)*q,i={...e,w:e.w-2*t,d:e.d*.42};return[...[-1,1].map(t=>{let r=t>0?e.height:e.height-q*4,i=n(t);return[this.volume(i,0,r-q*2),this.volume({...i,w:i.w-5,d:i.d-5},r-q*2,r,{facade:this.plantFacade})]}).flat(),this.volume(fD(e),0,q*3,{facade:`ribbon`,tint:0xffffff}),this.volume(i,r,r+q*2,{facade:`curtainDark`,tint:0xffffff})]}volumes(e){let t=this.building;e.forEach((t,n)=>{let r=e.filter(e=>e!==t);if(this.walls(t,n===0),this.cast(t,t.y0,t.y1),r.some(e=>e.y0<=t.y1&&e.y1>t.y1&&hD(e,t)))return;let i=this.flatRoof(t,t.y1);for(let e of r)e.y1<=t.y1||(i.shadow(mT(e),e.y1-t.y1,Math.max(0,e.y0-t.y1)),e.y0<t.y1+3&&hT(e,t,-.1)&&i.occupy(e));let a=e.every(e=>e.y1<=t.y1);this.furnish(i,a)}),t.height>100&&this.spire(e.reduce((e,t)=>t.y1>e.y1?t:e)),t.detail===2&&this.advertise(e)}walls(e,t){let{materials:n}=this.out,{accent:r,detail:i}=this.building,a=3*Math.floor(this.random()*60),o=(t,r,i,o,s=0)=>{this.batch.box(n.facade(i),{...e,y:t,h:r-t,color:o,uvOffset:a,ao:s,skip:`tb`})},s=e.y0===0,c=e.y1-e.y0;if(t&&r!==null&&i>0&&c>21&&e.tint!==r){let t=this.random()<.6?1:2,n=e.y1-q*(1+Math.floor(this.random()*2)),i=n-q*t;o(e.y0,i,e.facade,e.tint,s?.35:0),o(i,n,this.random()<.5?`grid`:`panel`,r),o(n,e.y1,e.facade,e.tint),this.random()<.6&&this.awnings(e,n,r)}else o(e.y0,e.y1,e.facade,e.tint,s?.35:0);i===2&&c>10.5&&this.relief(e)}relief(e){let t=this.out.materials.paint,n=Math.round((e.y1-e.y0)/q),r=e.y0===0?Math.floor(n*.3):0;if(e.facade===`ribbon`||e.facade===`grid`){let[i,a,o]=e.facade===`ribbon`?[1,.55,.2]:[3,.3,.34];for(let s=r;s<n;s+=i)this.batch.box(t,{x:e.x,z:e.z,yaw:e.yaw,y:e.y0+s*q+2.86,w:e.w+a*2,h:o,d:e.d+a*2,color:0xf1f4f6});return}if(e.facade===`louvre`)return;let i=e.y0+r*q,a=e.facade===`curtainDark`,o=e.facade===`panel`?3:6,s=a?0xdde5ea:0xf3f6f8;for(let[n,r,c]of[[e.w,e.d/2,0],[e.d,e.w/2,Math.PI/2]]){let l=Math.round(n/o);for(let o=0;o<=l;o++)for(let u of[-1,1]){let d=(o/l-.5)*(n-.3),f=X({...e,yaw:e.yaw+c},d,u*(r+.16));this.batch.box(t,{...f,yaw:e.yaw+c,y:i,w:a?.2:.28,h:e.y1-i,d:.42,color:s,skip:u>0?`nb`:`sb`})}}if(a)for(let i=r+(n-r)%5;i<n;i+=5)this.batch.box(t,{x:e.x,z:e.z,yaw:e.yaw,y:e.y0+i*q-.35,w:e.w+1,h:.8,d:e.d+1,color:0xf4f7f9})}awnings(e,t,n){for(let r of[-1,1]){let i=X(e,0,r*(e.d/2+.6)),a=oT(i.x,t-.3,i.z,e.yaw,[e.w-1,.12,1.5],r*.34);this.batch.add(this.out.materials.paint,lD,a,n)}}flatRoof(e,t){let{materials:n,shade:r,shadeMaterial:i,props:a}=this.out,{batch:o,building:s}=this;o.box(n.roof,{...e,y:t-.02,h:.02,skip:`nsewb`,uvOffset:Math.floor(this.random()*8)*3});let c=new nD(e,t,r,i,a,this.random);if(s.detail===0)return c;let l=tD;for(let r of[-1,1]){let i={...X(e,0,r*(e.d-l)/2),w:e.w,d:l,yaw:e.yaw},a={...X(e,r*(e.w-l)/2,0),w:l,d:e.d-l*2,yaw:e.yaw};o.box(n.paint,{...i,y:t,h:iD,color:aD,skip:`b`}),o.box(n.paint,{...a,y:t,h:iD,color:aD,skip:`bns`}),c.shadow(mT(i),iD),c.shadow(mT(a),iD)}return c}get castsShadow(){return this.building.detail>0&&this.out.route.distanceTo(this.building)<sD}cast(e,t,n){this.castsShadow&&this.out.casters.box(this.out.casterMaterial,{...e,y:t,h:n-t,skip:`b`})}furnish(e,t){let{detail:n,feature:r,accent:i}=this.building,{random:a}=this;if(e.size<40)return;if(n===0){t&&a()<.7&&this.plantRoom(e,9,6,3.6);return}if(t){let t=n===2&&r===void 0?a():1;r===`billboard`||t<.2?this.roofBillboard(e):(r===`flags`||t<.36)&&this.flagRow(e)}e.size>190&&this.plantRoom(e,6+Math.floor(a()*3)*1.5,4.5,2.8+a()*.6);let o=r===`garden`?0:a(),s=i??(a()<.5?J.orange:J.yellow);if(o<.24){for(let t=0;t<4;t++)e.row(`shrubs`,2,{gap:1.2,edge:!0});e.row(`parasol`,3,{gap:.9,tint:s}),e.row(`skylight`,1)}else o<.4?(e.row(`solar`,2,{rows:3,gap:.3}),e.row(`solar`,1,{rows:2,gap:.3}),e.row(`vents`,1)):o<.72?(e.row(`chiller`,1),e.row(`condenser`,3),e.row(`coolingTower`,a()<.5?2:1,{gap:.4}),e.row(`vents`,1)):(e.row(`tank`,1),e.row(`condenser`,2),e.row(`skylight`,2,{gap:.8}),e.row(`dish`,1));if(n===1)return;let c=[`condenser`,`vents`,`mast`,`condenser`,`vents`,`dish`],l=2+Math.floor(e.size/160);for(let t=0;t<l;t++)e.row(c[Math.floor(a()*c.length)],1);this.ductRun(e)}plantRoom(e,t,n,r){let{materials:i}=this.out,a=e.find(t,n,1);a&&(this.batch.box(i.facade(this.plantFacade),{...a,y:e.y,h:r,color:oD,skip:`tb`}),this.batch.box(i.paint,{...a,w:t+.3,d:n+.3,y:e.y+r,h:.25,color:aD,skip:`b`}),e.shadow(mT(a),r+.2),this.cast(a,e.y,e.y+r),this.building.detail===2&&this.random()<.5&&this.out.props.add(`mast`,a.x,e.y+r+.2,a.z,a.yaw,.7))}ductRun(e){let t=Math.min(e.rect.w,e.rect.d)*.55,n=e.find(t,.9,.3);n&&(this.batch.box(this.out.materials.paint,{...n,d:.7,y:e.y+.35,h:.6,color:0xc4ced6}),e.shadow(mT({...n,d:.7}),.95,.35))}routeSide(e){let t=pT(e,this.out.route.at(this.out.route.project(e)));return Math.abs(t.x)/e.w>Math.abs(t.z)/e.d?{yaw:e.yaw+Math.sign(t.x)*Math.PI/2,width:e.d,reach:e.w/2}:{yaw:e.yaw+(t.z>0?0:Math.PI),width:e.w,reach:e.d/2}}roofBillboard(e){let{materials:t,signs:n}=this.out,r=this.routeSide(e.rect),i=Math.min(14,r.width-3),a=i/2,o={...X({...e.rect,yaw:r.yaw},0,r.reach-1.4),w:i,d:.5,yaw:r.yaw},s=e.y+1.6;this.batch.box(t.paint,{...o,w:i+.4,y:s-.2,h:a+.4,color:0xf1f4f6});let c=X(o,0,.27);n.poster(this.building.poster??this.building.seed,c.x,s+a/2,c.z,i,a,r.yaw);for(let n of[-.38,0,.38]){let a=X(o,n*i,-.1);this.batch.box(t.paint,{...a,yaw:r.yaw,y:e.y,w:.3,h:1.6,d:.3,color:J.darkGray})}e.shadow(mT(o),1.6+a,1.4),e.occupy({...o,d:3.4})}flagRow(e){let t=this.routeSide(e.rect),n=this.building.accent??J.orange;for(let r=-1;r<=1;r++){let i=X({...e.rect,yaw:t.yaw},r*3.2+t.width*.18,t.reach-.7);e.put(`flagpole`,i,t.yaw),this.out.flags.add(i.x,e.y+7.2,i.z,n)}}advertise(e){let{seed:t}=this.building,n=t%4==0,r=!n&&t%5==1;if(!n&&!r)return;let i=e.filter(e=>e.y0===0).reduce((e,t)=>t.y1>e.y1?t:e),a=this.routeSide(i),o=n?2.4:Math.min(18,a.width-5),s=n?o*4:o/2,c=i.y1-q-s,l={x:i.x,z:i.z,yaw:a.yaw},u=X(l,0,a.reach+1);e.some(e=>e!==i&&e.y1>c&&hD(e,{...u,w:0,d:0,yaw:0}))||(n?this.bladeSign(l,a.width*.34,a.reach,c,o,s):this.wallPoster(l,a.reach,c,o,s))}bladeSign(e,t,n,r,i,a){let{materials:o,signs:s}=this.out,{yaw:c}=e,l=X(e,t,n+.3+i/2);this.batch.box(o.paint,{...l,yaw:c,y:r-.15,w:.4,h:a+.3,d:i+.3,color:0xeef2f4});for(let e of[-1,1]){let t=X({...l,yaw:c},e*.22,0);s.blade(this.building.seed,t.x,r+a/2,t.z,i,a,c+e*Math.PI/2)}}wallPoster(e,t,n,r,i){let{yaw:a}=e,o=X(e,0,t+.62);this.batch.box(this.out.materials.paint,{...o,yaw:a,y:n-.3,w:r+.6,h:i+.6,d:.5,color:0xf4f6f8});let s=X(e,0,t+.9);this.out.signs.poster(this.building.seed+1,s.x,n+i/2,s.z,r,i,a)}spire(e){let t=this.building.height*.13+6;this.needle(e,e.y1,t)}needle(e,t,n){let r=this.out.materials.paint;this.batch.add(r,uD,oT(e.x,t,e.z,0,[1.5,n,1.5]),0xeef2f5),this.batch.box(r,{...e,y:t+n*.42,w:2.6,h:.3,d:.3,color:0xe3e9ee})}shaft(e,t,n,r,i={}){let{materials:a}=this.out,{tint:o,detail:s}=this.building,c=i.top??e,l=wT(e,t,n,{...i,ao:t===0?.35:0}),u=TT(c,n);if(this.batch.add(a.facade(r),l,rD,o),this.batch.add(a.roof,u,rD),this.castsShadow){let{casters:e,casterMaterial:t}=this.out;e.add(t,l,rD).add(t,u,rD)}if(s===0)return;let d=tE(c,this.building,.965),f=n+iD;this.batch.add(a.paint,wT(c,n,f,{smooth:i.smooth}),rD,aD),this.batch.add(a.paint,wT([...d].reverse(),n,f,{smooth:i.smooth}),rD,aD),this.batch.add(a.paint,ET(c,d,f),rD,aD)}belt(e,t,n,r=!1){let{paint:i}=this.out.materials;this.batch.add(i,wT(e,t,t+n,{smooth:r}),rD,aD),this.batch.add(i,TT(e,t+n),rD,aD)}drawRound(){let e=this.building,t=Math.min(e.w,e.d,38)/2,n=eE(e,t,t,e.detail>0?32:18),r=e.height-q*3;this.shaft(n,0,r,e.facade,{smooth:!0}),this.shaft(tE(n,e,.8),r,e.height,this.plantFacade,{smooth:!0});for(let t=q*10;t<r-q*4;t+=q*10)this.belt(tE(n,e,1.035),t-.6,1.2,!0);this.belt(tE(n,e,1.05),r+iD,.5,!0),e.detail>0&&this.helipad(e,e.height+1.2,t*.62)}helipad(e,t,n){let{paint:r}=this.out.materials,i=eE(e,n,n,20);this.belt(i,t,.5,!0),this.batch.add(r,TT(tE(i,e,.92),t+.62),rD,J.teal),this.batch.add(r,TT(tE(i,e,.8),t+.74),rD,7307149);for(let[i,a,o]of[[-.24,.12,.8],[.24,.12,.8],[0,.48,.12]])this.batch.box(r,{x:e.x+i*n,z:e.z,y:t+.74,w:a*n,h:.12,d:o*n,color:0xffffff,skip:`b`})}drawChamfered(){let e=this.building,t=pD(e,38,34),n=nE(mT(t),Math.min(t.w,t.d)*.24),r=e.height-q*3;this.shaft(n,0,r,e.facade),this.shaft(tE(n,e,.72),r,e.height,this.plantFacade);let i=this.out.materials.paint;for(let e=0;e<n.length;e+=2){let t=n[e],a=n[e+1],o=Math.atan2(-(a.z-t.z),a.x-t.x);for(let e of[t,a])this.batch.box(i,{...e,yaw:o,y:0,w:.8,h:r+4,d:.8,color:aD,skip:`b`})}this.needle(e,e.height,e.height*.1)}drawTapered(){let e=this.building,t=nE(mT(pD(e,42,42)),4),n=Math.round(e.height*.12/q)*q,r=tE(t,e,.56);this.shaft(t,0,n,e.facade),this.shaft(tE(t,e,.94),n,e.height,e.facade,{top:r}),this.shaft(tE(r,e,.72),e.height,e.height+q*3,`curtainBlue`,{top:tE(r,e,.5)}),this.needle(e,e.height+q*3,e.height*.2)}drawSloped(){let e=this.building,{materials:t}=this.out,n=pD(e,42,33),r=mT(n),i=Math.min(26,e.height*.16),a=t=>e.height-i*(.5+pT(n,t).z/n.d);this.batch.add(t.facade(e.facade),wT(r,0,e.height,{topAt:a,ao:.35}),rD,e.tint),this.batch.add(t.facade(`curtainDark`),TT(r,a),rD,0xffffff);let o=(n,r)=>{let i=mT(n),o=e=>a(e)+r;this.batch.add(t.paint,wT(i,0,e.height,{topAt:o,ao:.2}),rD,aD),this.batch.add(t.paint,TT(i,o),rD,aD)};for(let e of[-1,1]){for(let t of[-1,1])o({...X(n,e*n.w/2,t*(n.d/2-.4)),w:1,d:2,yaw:n.yaw},2);let r=mT({...X(n,e*n.w/2,0),w:1,d:n.d,yaw:n.yaw});this.batch.add(t.paint,TT(r,e=>a(e)+2),rD,aD),this.batch.add(t.paint,mD(r,a,2),rD,aD)}this.cast(n,0,e.height-i)}drawSite(){let e=this.building,{materials:t}=this.out,n=Math.round(e.height/q);for(let r=1;r<=n;r++){let i=r>n-2?e.w*.3:0,a={...X(e,-i/2,0),w:e.w-i,d:e.d,yaw:e.yaw};this.batch.box(t.paint,{...a,y:r*q-.32,h:.32,color:0xd9dfe4})}let r=(n-2)*q,i=Math.round(e.w/7),a=Math.round(e.d/7);for(let n=0;n<=i;n++)for(let o=0;o<=a;o++){let s=X(e,(n/i-.5)*(e.w-1.4),(o/a-.5)*(e.d-1.4)),c=n>i*.7?r+1.6:e.height+1.6;this.batch.box(t.paint,{...s,yaw:e.yaw,y:0,w:.6,h:c,d:.6,color:0xc9d1d8,skip:`b`})}let o={...X(e,-e.w*.12,0),w:8,d:8,yaw:e.yaw};this.batch.box(t.paint,{...o,y:0,h:e.height+4.5,color:0xe6eaed,skip:`b`});for(let[r,i]of[[n-3,J.orange],[n-7,J.blue]])this.batch.box(t.paint,{x:e.x,z:e.z,yaw:e.yaw,y:r*q,w:e.w+.8,h:1.5,d:e.d+.8,color:i,skip:`tb`});this.batch.box(t.facade(`grid`),{x:e.x,z:e.z,yaw:e.yaw,y:0,w:e.w+.3,h:q*Math.floor(n*.55),d:e.d+.3,ao:.35,skip:`tb`}),this.cast(e,0,e.height);let s=X(e,e.w/2+3.2,e.d*.2);lT(this.batch,t.paint,{...s,height:e.height+30,reach:38,yaw:this.random()*2-2.4})}},lD=new mm(1,1,1),uD=new gm(.08,.5,1,6,1,!0).translate(0,.5,0);function dD(e,t,n){let r=e.w>=e.d,i=r?e.w:e.d,a=Math.max(6,Math.round(i*t/3)*3),o=i-a,s=n?-1:1,c=(t,n)=>({...X(e,r?s*n:0,r?0:s*n),w:r?t:e.w,d:r?e.d:t,yaw:e.yaw});return[c(a,-o/2),c(o,a/2)]}function fD(e){return{...e,w:e.w+1,d:e.d+1}}function pD(e,t,n){let r=e=>Math.floor(e/3)*3;return{x:e.x,z:e.z,w:r(Math.min(e.w,t)),d:r(Math.min(e.d,n)),yaw:e.yaw}}function mD(e,t,n){let r=wT(e,0,1),i=r.getAttribute(`position`);for(let e=0;e<i.count;e++){let r=t({x:i.getX(e),z:i.getZ(e)});i.setY(e,r+(i.getY(e)>.5?n:-.2))}return r}function hD(e,t){return mT(t).every(t=>{let n=pT(e,t);return Math.abs(n.x)<=e.w/2+.01&&Math.abs(n.z)<=e.d/2+.01})}var gD={median:13.5,curb:24,front:28},_D={water:11,curb:17,front:27},vD={x:600,south:520,north:560},yD=11,bD=[{x:-300,z:-400,radius:105,peak:178},{x:330,z:-470,radius:115,peak:170},{x:330,z:-90,radius:90,peak:142},{x:-330,z:10,radius:95,peak:150},{x:90,z:300,radius:110,peak:165}],xD=[{x:-720,z:-760,radius:170,peak:250,count:26},{x:-300,z:-1180,radius:130,peak:225,count:17},{x:430,z:-1120,radius:170,peak:265,count:24},{x:900,z:-640,radius:160,peak:215,count:20},{x:960,z:40,radius:170,peak:235,count:20},{x:560,z:660,radius:180,peak:240,count:22},{x:-160,z:840,radius:170,peak:220,count:20},{x:-760,z:470,radius:180,peak:230,count:22},{x:-980,z:-190,radius:170,peak:245,count:22}],SD=[0xffffff,0xf6f8fa,0xeaf0f5,0xfff9f0,0xdfe7ee],CD=[0xffffff,0xe4f1f8,0xcfe3ef,0xf3f8fa,0xb9d6e6],wD=0xf79a24,TD=[wD,wD,J.yellow,J.teal,J.blue];function ED(e){return new eO(e).plan()}var eO=class{random=u(2024);clearance;tower;boulevard;course;canal;square;parks;buildings=[];blocks=[];streets=[];seed=1;constructor(e){this.clearance=new vE(e),this.tower=e.clockTower;let{yaw:t}=this.tower,n=this.clearance.route.smoothed(8,26),r=n.points[0],i={x:r.x,z:r.z+vD.south+130},a=X(this.tower,0,-vD.north-260);this.boulevard=new CT([i,...n.points,this.tower,a]);let o=vD.south+130;this.course={from:o,to:o+n.length},this.canal={frame:{...X(this.tower,0,209),yaw:t},length:2600,width:_D.water*2},this.square={...X(this.tower,0,-10),w:104,d:68,yaw:t},this.parks=[{x:104,z:-205,w:64,d:52,yaw:0}]}plan(){this.placeLandmarks(),this.lineBoulevard(),this.lineCanal(),this.fillGrid(this.southGrid()),this.fillGrid(this.northGrid()),this.placeHorizon();let{clearance:e,boulevard:t,course:n,canal:r,square:i,parks:a,blocks:o,streets:s,buildings:c}=this;return{clearance:e,boulevard:t,course:n,canal:r,square:i,parks:a,blocks:o,streets:s,buildings:c}}placeLandmarks(){let e=[{x:-41.5,z:-43,w:24,d:33,yaw:0,height:87.5,form:`slab`,facade:`ribbon`,tint:0xffffff,accent:J.yellow,feature:`billboard`,poster:0},{x:41.5,z:-39,w:24,d:30,yaw:0,height:91,form:`slab`,facade:`panel`,tint:0xffffff,accent:J.orange,feature:`flags`},{x:-95,z:-183,w:30,d:30,yaw:0,height:133,form:`round`,facade:`curtainBlue`,tint:0xe4f1f8},{x:171,z:-249,w:42,d:42,yaw:0,height:182,form:`tapered`,facade:`ribbon`,tint:0xf2f7fb},{...X(this.tower,-208,155),w:42,d:33,yaw:this.tower.yaw,height:171.5,form:`sloped`,facade:`curtainBlue`,tint:0xcfe3ef},{...X(this.tower,136,158),w:57,d:24,yaw:this.tower.yaw,height:147,form:`twin`,facade:`curtainBlue`,tint:0xf3f8fa},{x:-72,z:198,w:42,d:42,yaw:0,height:154,form:`stepped`,facade:`grid`,tint:0xffffff},{x:93,z:71,w:36,d:27,yaw:0,height:108.5,form:`chamfered`,facade:`curtainDark`,tint:0xdfe7ee},{x:-92,z:-114,w:33,d:27,yaw:0,height:59.5,form:`site`,facade:`grid`,tint:0xffffff},{x:171,z:-119,w:30,d:30,yaw:0,height:91,form:`site`,facade:`grid`,tint:0xffffff},{...X(this.tower,46,160),w:33,d:45,yaw:this.tower.yaw,height:73.5,form:`slab`,facade:`curtainDark`,tint:0xffffff,accent:J.orange,feature:`billboard`,poster:2},{...X(this.tower,-45,157),w:30,d:42,yaw:this.tower.yaw,height:56,form:`slab`,facade:`ribbon`,tint:0xffffff,accent:J.blue,feature:`billboard`,poster:1},{...X(this.tower,74,-8),w:24,d:54,yaw:this.tower.yaw,height:45.5,form:`slab`,facade:`grid`,tint:0xffffff,accent:J.orange,feature:`flags`},{...X(this.tower,-74,-8),w:24,d:54,yaw:this.tower.yaw,height:45.5,form:`slab`,facade:`grid`,tint:0xffffff,accent:J.yellow,feature:`garden`}];for(let t of e)this.buildings.push({accent:null,detail:this.detailAt(t),seed:this.seed++,...t,tint:t.tint??0xffffff})}lineBoulevard(){let e=[-17.5,-24.5,-14,7,-28,-21,-10.5,-31.5,-17.5,14,-24.5,-14,-35,-21,3.5,-17.5];for(let t of[-1,1]){let n=t>0?5:0;this.lineFronts(this.boulevard,this.course.from-150,this.boulevard.length-330,t,gD.front,t=>this.clearance.routeHeight(t)+e[n++%e.length]+(this.random()<.5?0:q))}}lineCanal(){let{frame:e,length:t}=this.canal,n=new CT([X(e,-t/2,0),X(e,t/2,0)]);for(let r of[-1,1])this.lineFronts(n,t/2-420,t/2+420,r,_D.front,t=>{let n=pT(e,t).z>0;return(n?24:38)+this.random()*(n?14:30)})}lineFronts(e,t,n,r,i,a){let o=[30,24,36,27,33,21],s=t,c=r>0?2:0;for(;s<n;){let t=21+3*Math.floor(this.random()*3),n=!1;for(let l of[o[c%o.length],21,15]){let o=e.at(s+l/2,r*(i+t/2+.4)),c={x:o.x,z:o.z,w:t,d:l,yaw:o.yaw};if(e.distanceToRect(c)<i||!this.isFree(c,.8))continue;let u=Math.min(a(c),this.clearance.ceiling(c));if(!(u<14)){this.addBuilding(c,u,`block`),s+=l+(this.random()<.3?5:1.2),n=!0;break}}c++,n||(s+=3)}}southGrid(){return{frame:{x:0,z:0,yaw:0},x:tO(-vD.x,vD.x,[82,74,92,78],2),z:tO(-470,vD.south,[62,70,58],1),bank:1}}northGrid(){let e=[188,122,80,27,-48,-112,-180,-244,-312,-376,-444,-508].map((e,t)=>({at:e,width:t%4==3?20:13})),t=[90,170,246,330,408,494,572].map((e,t)=>({at:e,width:t%3==1?22:14}));return{frame:this.tower,x:[...t.map(e=>({...e,at:-e.at})).reverse(),{at:0,width:56},...t],z:e.reverse(),bank:-1}}fillGrid(e){let{frame:t,x:n,z:r}=e,a=e.bank,o=(e,n,r)=>{let o=[X(t,e.x,e.z),X(t,n.x,n.z)],s=o.map(e=>pT(this.canal.frame,e).z*a-_D.curb);if(s[0]<=0&&s[1]<=0)return;let c=s[0]<0?0:s[1]<0?1:-1;if(c>=0){let e=s[c]/(s[c]-s[1-c]),[t,n]=[o[c],o[1-c]];o[c]={x:i(t.x,n.x,e),z:i(t.z,n.z,e)}}this.streets.push({line:new CT(o),width:r})},[s,c,l,u]=[n[0].at,n[n.length-1].at,r[0].at,r[r.length-1].at];for(let e of n)o({x:e.at,z:l},{x:e.at,z:u},e.width);for(let e of r)o({x:s,z:e.at},{x:c,z:e.at},e.width);for(let e=1;e<n.length;e++)for(let i=1;i<r.length;i++){let o=n[e-1].at+n[e-1].width/2,s=n[e].at-n[e].width/2,c=r[i-1].at+r[i-1].width/2,l=r[i].at-r[i].width/2,u=X(t,(o+s)/2,(c+l)/2),d={...u,w:s-o,d:l-c,yaw:t.yaw};pT(this.canal.frame,u).z*a<0||(this.blocks.push(d),this.subdivide(d))}}subdivide(e){let t=this.clearance.route.distanceTo(e),n=t>330?44:t>180?34:27,r=Math.max(1,Math.round((e.w-4)/n)),i=Math.max(1,Math.round((e.d-4)/n)),a={w:(e.w-4)/r,d:(e.d-4)/i};for(let t=0;t<r;t++)for(let n=0;n<i;n++){let r=X(e,(t+.5)*a.w-(e.w-4)/2,(n+.5)*a.d-(e.d-4)/2);this.fillLot({...r,w:a.w-1.6,d:a.d-1.6,yaw:e.yaw})}}fillLot(e){let t=this.isFree(e,1.4)?this.clearance.ceiling(e):0;if(t>=14){let n=this.clusterHeight(e),r=Math.min(this.districtHeight(e)+n,t),i=r>88&&Math.min(e.w,e.d)>20;this.addBuilding(e,r,i?this.pickTowerForm():`block`);return}let n=e.w>e.d;if(!((n?e.w:e.d)/2<yD))for(let t of[-1,1]){let r=t*(n?e.w:e.d)/4,i=X(e,n?r:0,n?0:r);this.fillLot({...i,w:n?e.w/2-.8:e.w,d:n?e.d:e.d/2-.8,yaw:e.yaw})}}placeHorizon(){for(let e of xD){let t=this.random()*1.5;for(let n=0;n<e.count;n++){let n=this.random()*Math.PI*2,r=Math.sqrt(this.random())*e.radius,i=30+this.random()*26,a={x:e.x+Math.cos(n)*r,z:e.z+Math.sin(n)*r,w:i,d:i*(.6+this.random()*.5),yaw:t};if(this.buildings.some(e=>hT(e,a,4)))continue;let o=1-.62*(r/e.radius),s=Math.min(e.peak*o*(.62+this.random()*.38),this.clearance.ceiling(a));this.addBuilding(a,s,s>100?this.pickTowerForm():`block`)}}}isFree(e,t){return Math.abs(pT(this.canal.frame,e).z)-Math.hypot(e.w,e.d)/2<_D.front&&hT(e,{...this.canal.frame,w:this.canal.length,d:_D.front*2-1})||hT(e,this.square,2)||this.parks.some(t=>hT(e,t,2))||this.boulevard.distanceToRect(e)<gD.front-.5?!1:!this.buildings.some(n=>hT(n,e,t))}districtHeight(e){let t=this.clearance.route.distanceTo(e),r=i(this.clearance.routeHeight(e)-34+this.random()*28,24+this.random()*34,n((t-90)/220,0,1));return this.random()<.09?r+14+this.random()*24:r}clusterHeight(e){let t=0;for(let n of bD){let r=Math.hypot(e.x-n.x,e.z-n.z)/n.radius;t+=n.peak*Math.exp(-r*r*1.3)}return t*(.3+.62*this.random())}pickTowerForm(){let e=[`slab`,`slab`,`stepped`,`chamfered`,`tapered`,`round`,`sloped`,`stepped`,`slab`];return e[Math.floor(this.random()*e.length)]}detailAt(e){let t=this.clearance.route.distanceTo(e);return t<92?2:+(t<230)}addBuilding(e,t,n){let{random:r}=this,i=n!==`block`,a=r(),o=this.detailAt(e),s=(o===0?[[`curtainBlue`,i?.46:.1],[`ribbon`,i?.74:.52],[`curtainDark`,i?.84:.58],[`grid`,1]]:i?[[`curtainBlue`,.44],[`ribbon`,.6],[`louvre`,.74],[`curtainDark`,.84],[`grid`,1]]:[[`ribbon`,.33],[`grid`,.6],[`panel`,.8],[`curtainBlue`,.88],[`louvre`,.94],[`curtainDark`,1]]).find(([,e])=>a<e)[0],c=s.startsWith(`curtain`)?CD:SD;this.buildings.push({...e,height:Math.max(3,Math.floor(t/q))*q,form:n,facade:s,tint:c[Math.floor(r()*c.length)],accent:!i&&r()<(o===2?.34:.16)?TD[Math.floor(r()*TD.length)]:null,detail:o,seed:this.seed++})}};function tO(e,t,n,r){let i=[];for(let a=e,o=0;a<=t;a+=n[o%n.length],o++)i.push({at:a,width:(o+r)%4==0?24:14});return i}var nO={street:0,block:.2,walk:.35,road:.5,plaza:.7,island:.8,paint:.95},rO={asphalt:9148581,road:8359066,walk:0xdde3e8,island:0xe8ecef,paving:0xf2f4f5,inlay:0xb9c6d1,marking:0xffffff,lawn:9420183,quay:0xe6eaed,quayWall:0xaab6c1},iO={x:-430,z:-812,w:860,d:1146.7,pxW:1536,pxH:2048},aO=-2.6,oO=230,sO=new B,cO=class{plan;batch;props;water;ground;trees=[];random=u(311);constructor(e,t,n,r,i){this.plan=e,this.batch=r,this.props=i,this.plantTrees();let a=n.track(this.bakeLight(t));this.ground=n.standard({map:a,roughness:.92});let o=n.track(dO());this.water=n.standard({map:a,color:2466716,roughness:.12,metalness:.3,normalMap:o,normalScale:new R(.55,.55)}),this.drawTerrain(),this.drawCanal(),this.drawBoulevard(),this.drawSquare(t),this.drawParks(),this.drawMarkings()}update(e){this.water.normalMap?.offset.set(e*.012,e*.007)}polygon(e,t,n,r=this.ground){let i=TT(e,t),a=i.getAttribute(`uv`);e.forEach((e,t)=>a.setXY(t,e.x-iO.x,iO.z+iO.d-e.z)),this.batch.add(r,i,sO,n)}rect(e,t,n){this.polygon(mT(e),t,n)}drawTerrain(){let{canal:e,blocks:t}=this.plan,n=1700;for(let r of[-1,1]){let i={...X(e.frame,0,r*(_D.water+n/2)),w:n*2,d:n,yaw:e.frame.yaw};this.rect(i,nO.street,rO.asphalt);for(let e of t){let t=ST(mT(e),i);t.length>2&&this.polygon(t,nO.block,rO.walk)}}}drawCanal(){let{canal:e}=this.plan,{frame:t,length:n}=e;this.polygon(mT({...t,w:n,d:e.width}),aO,0xffffff,this.water);let r=1500;for(let e of[-1,1]){let n=(n,i,a,o)=>this.rect({...X(t,0,e*(n+i)/2),w:r,d:i-n,yaw:t.yaw},a,o);n(_D.water,_D.front,nO.walk,rO.walk),n(_D.curb,_D.front-3,nO.road,rO.road),n(_D.water,_D.curb-.6,nO.plaza,rO.quay),this.batch.box(this.ground,{...X(t,0,e*(_D.water+.25)),yaw:t.yaw,y:-3.6,w:r,h:5.3,d:.5,color:rO.quayWall,uvScale:1e6})}for(let e of[-170,170]){let n=X(t,e,0);this.bridge({...n,w:12,d:_D.curb*2,yaw:t.yaw})}}bridge(e){this.rect(e,1.5,rO.road);for(let t of[-1,1]){let n=X(e,t*(e.w/2+.4),0);this.batch.box(this.ground,{...n,yaw:e.yaw,y:.1,w:.8,h:2.4,d:e.d,color:rO.paving,uvScale:1e6})}}drawBoulevard(){let{boulevard:e,course:t,canal:n}=this.plan,r=(t,n,r,i,a,o)=>{this.polygon([e.at(t,r),e.at(t,i),e.at(n,i),e.at(n,r)],a,o)};for(let i=0;i<e.length;i+=8){let a=Math.min(e.length,i+8),o=e.at((i+a)/2),s=Math.abs(pT(n.frame,o).z)<_D.water+4,c=a>t.from-24&&i<t.to+20;s||r(i,a,-gD.front,gD.front,nO.walk,rO.walk);let l=c?gD.median:4;for(let e of[-1,1]){let[t,n]=e>0?[l,gD.curb]:[-gD.curb,-l];if(r(i,a,t,n,nO.road,rO.road),s)for(let t of[l,gD.curb])r(i,a,e*t-.5,e*t+.5,1.6,rO.paving)}s||r(i,a,-l,l,nO.island,c?rO.island:rO.lawn)}}drawSquare(t){let{square:n}=this.plan,{clockTower:r}=t;this.rect(n,nO.plaza,rO.paving);for(let t=0;t<12;t++){let n=r.yaw+t/12*e,i=t%3==0?19:25,a=X({...r,yaw:n},0,(i+32)/2);this.rect({...a,w:t%3==0?2.6:1.3,d:32-i,yaw:n},nO.island,rO.inlay)}for(let[e,t]of[[34.5,33.5],[17.6,17]])this.polygon(eE(r,e,e,40),nO.plaza+.04,rO.inlay),this.polygon(eE(r,t,t,40),nO.plaza+.07,rO.paving)}drawParks(){for(let e of this.plan.parks){this.rect(e,nO.plaza,rO.paving);let t={w:e.w/2-3,d:e.d/2-3};for(let n of[-1,1])for(let r of[-1,1])this.rect({...X(e,n*e.w/4,r*e.d/4),...t,yaw:e.yaw},nO.island,rO.lawn);this.polygon(eE(e,9,9,24),nO.island+.1,rO.paving),this.polygon(eE(e,5.5,5.5,24),nO.island+.2,9425116)}}drawMarkings(){let{boulevard:e,streets:t,clearance:n,canal:r}=this.plan,i=(e,t,n,r,i,a)=>{let o=e.at(t,n);this.rect({...o,w:i,d:r},a,rO.marking)};for(let t=420;t<e.length-260;t+=9)for(let n of[-17,-20.5,17,20.5])i(e,t,n,3.6,.3,nO.paint);for(let{line:a,width:o}of t){let t=o>=20;for(let r=0;r<a.length;r+=9){let o=a.at(r);if(!(n.route.distanceTo(o)>oO||e.distanceTo(o)<gD.front)){if(t){for(let e of[-.35,.35])i(a,r,e,9,.22,nO.street+.12);for(let e of[-5.4,5.4])i(a,r,e,3.4,.28,nO.street+.12)}else i(a,r,0,3.4,.26,nO.street+.12)}}let s=e=>{let t=Math.floor((o-3)/1.3);for(let n=0;n<t;n++)i(a,e,(n-(t-1)/2)*1.3,4,.65,nO.street+.16)};for(let t=4;t<a.length-4;t+=4){let n=e.distanceTo(a.at(t-4))-gD.front-4,r=e.distanceTo(a.at(t))-gD.front-4;n>0!=r>0&&s(t)}for(let e of[4,a.length-4]){let t=a.at(e);Math.abs(pT(r.frame,t).z)<_D.front+4&&n.route.distanceTo(t)<oO&&s(e<9?e+9:e-9)}}}plantTrees(){let{boulevard:t,course:n,canal:r,square:i,parks:a}=this.plan,{random:o}=this,s=(t,n,r=.8+o()*.4)=>{this.trees.push({x:t.x,z:t.z,size:r});let i=[0xffffff,0xe8f5ea,0xd6ecdf,0xf4ffe9][Math.floor(o()*4)];this.props.add(`tree`,t.x,n,t.z,o()*e,r,i)},c=e=>Math.abs(pT(r.frame,e).z)>_D.front,l=e=>{let t=pT(i,e);return Math.abs(t.x)<i.w/2&&Math.abs(t.z)<i.d/2};for(let e=n.from-190;e<n.to+270;e+=11.5){for(let n of[-1,1]){let r=t.at(e,n*25.2);c(r)&&!l(r)&&s(r,nO.walk,.72+o()*.2)}(e<n.from-30||e>n.to+70)&&s(t.at(e+5),nO.island,.95+o()*.3)}for(let e=-330;e<=330;e+=10.5)for(let n of[-1,1]){let i=X(r.frame,e+o()*2,n*14);t.distanceTo(i)>gD.curb+2&&s(i,nO.plaza)}for(let e=-44;e<=44;e+=8)if(!(Math.abs(e)<26))for(let t of[-28,-20,20,28])s(X(i,e,t),nO.plaza,.8);for(let e of a)for(let t=0;t<34;t++){let t=X(e,(o()-.5)*(e.w-5),(o()-.5)*(e.d-5));Math.hypot(t.x-e.x,t.z-e.z)>12&&s(t,nO.island,.9+o()*.5)}}bakeLight(t){let{buildings:n}=this.plan,r=E6(iO.pxW,iO.pxH,{x:iO.w,y:iO.d},5,(r,{w:i,h:a},o)=>{r.fillStyle=`#ffffff`,r.fillRect(0,0,i,a),r.save(),r.scale(i/iO.w,a/iO.d),r.translate(-iO.x,-iO.z);for(let e=0;e<420;e++)r.fillStyle=`rgba(70,90,112,${.03+o()*.05})`,r.fillRect(iO.x+o()*iO.w,iO.z+o()*iO.d,4+o()*40,3+o()*18);let s=e=>{r.beginPath(),e.forEach((e,t)=>t?r.lineTo(e.x,e.z):r.moveTo(e.x,e.z)),r.fill()},c=[...n,...t.pieces.filter(e=>e.kind===`building`).map(e=>({...e,height:e.h})),{...t.clockTower,w:18,d:9,height:160}].filter(e=>e.x>iO.x-200&&e.x<iO.x+iO.w+60&&e.z>iO.z-60&&e.z<iO.z+iO.d+160);r.fillStyle=lO;for(let e of c){let t=mT(e);s(xT([...t,...t.map(t=>uO(t,e.height))]))}for(let t of this.trees){r.beginPath();let n=uO(t,4.4*t.size);r.ellipse(n.x,n.z,3*t.size,2.4*t.size,-.54,0,e),r.fill()}r.lineJoin=`round`;for(let[e,t]of[[13,.1],[7,.14],[3,.2]]){r.strokeStyle=`rgba(28,52,86,${t})`,r.lineWidth=e;for(let e of c)r.beginPath(),mT(e).forEach((e,t)=>t?r.lineTo(e.x,e.z):r.moveTo(e.x,e.z)),r.closePath(),r.stroke()}r.restore(),r.filter=`blur(0.9px)`,r.drawImage(r.canvas,0,0),r.filter=`none`,r.strokeStyle=`#a9bccd`,r.lineWidth=6,r.strokeRect(0,0,i,a)});return r.wrapS=r.wrapT=Sr,r}},lO=`#6f8db0`;function uO(e,t){return{x:e.x+_E.x*t,z:e.z+_E.z*t}}function dO(){return E6(128,128,{x:26,y:26},9,(t,n,r)=>{let i=Array.from({length:14},()=>{let t=Math.round((r()-.5)*14),n=Math.round((r()-.5)*14);return{kx:t,kz:n,phase:r()*e,amplitude:.5/(1+Math.hypot(t,n)*.25)}}),a=t.createImageData(128,128);for(let t=0;t<128;t++)for(let n=0;n<128;n++){let r=0,o=0;for(let{kx:a,kz:s,phase:c,amplitude:l}of i){let i=Math.cos((n*a+t*s)/128*e+c)*l;r+=i*Math.sign(a)*.3,o+=i*Math.sign(s)*.3}a.data.set([128+r*90,128+o*90,255,255],(t*128+n)*4)}t.putImageData(a,0,0)},!1)}var fO=class{cars=[];birds=[];boats=[];carMesh;boatMesh;birdMesh;time={value:0};matrix=new B;random=u(97);constructor(e,t,n){this.planTraffic(e),this.carMesh=new nm(mO(n.paint),n.paint,this.cars.length),this.carMesh.name=`city-traffic`;let r=[0xffffff,0xf2f4f6,0xd4dbe1,0x9aa6b2,4608607,J.yellow,6000580,0xffffff],i=new V;this.cars.forEach((e,t)=>this.carMesh.setColorAt(t,i.set(r[Math.floor(this.random()*r.length)])));let{frame:a}=e.canal,o=new CT([X(a,-330,0),X(a,330,0)]);for(let[e,t,n]of[[4.5,210,2.6],[5,395,2.6],[-4.5,120,2.2],[-5,300,2.2],[4.5,590,2.6]])this.boats.push({line:o,side:e,start:t,speed:n,from:0,span:o.length});this.boatMesh=new nm(hO(n.paint),n.paint,this.boats.length),this.boatMesh.name=`city-boats`,this.planBirds(e),this.birdMesh=new nm(gO(),this.birdMaterial(n),this.birds.length),this.birdMesh.name=`city-birds`;for(let e of[this.carMesh,this.boatMesh,this.birdMesh])e.instanceMatrix.setUsage(Co),e.frustumCulled=!1,t.add(e);this.update(0)}update(e){this.time.value=e;let{matrix:t}=this;this.moveAlong(this.cars,this.carMesh,.6,e),this.moveAlong(this.boats,this.boatMesh,aO,e),this.birds.forEach((n,r)=>{let i=n.phase+e*n.speed;t.makeRotationY(-i-Math.PI/2-Math.sign(n.speed)*(Math.PI/2)).setPosition(n.x+Math.cos(i)*n.radius,n.y+Math.sin(e*.4+n.phase*3)*2.2,n.z+Math.sin(i)*n.radius*.7),this.birdMesh.setMatrixAt(r,t)}),this.birdMesh.instanceMatrix.needsUpdate=!0}moveAlong(e,t,n,r){let{matrix:i}=this;e.forEach((e,a)=>{let o=(e.start+r*e.speed)%e.span,s=e.side>0,c=e.line.at(e.from+(s?o:e.span-o),e.side);i.makeRotationY(c.yaw+(s?0:Math.PI)).setPosition(c.x,n,c.z),t.setMatrixAt(a,i)}),t.instanceMatrix.needsUpdate=!0}planTraffic(e){let{random:t}=this,n=(e,n,r,i,a)=>{let o=i-r,s=7+t()*3,c=Math.floor(o/a);for(let i=0;i<c;i++)this.cars.push({line:e,side:n,from:r,span:o,speed:s,start:(i+t()*.6)/c*o})},{boulevard:r,course:i,streets:a,clearance:o,canal:s}=e;for(let e of[15.3,18.8,22.2])n(r,e,i.from-220,i.to+8,46),n(r,-e,i.from-220,i.to+8,46);for(let{line:t,width:r}of a){if(!(o.route.distanceTo(t.at(t.length/2))<260||r>=20)||pO(t,e))continue;let i=Math.abs(pT(s.frame,t.at(0)).z)<_D.front?8:0,a=r>=20?[3,7.6]:[3.2];for(let e of a)for(let a of[-1,1])n(t,e*a,i,t.length-8,r>=20?90:170)}}planBirds(t){let{random:n}=this,{boulevard:r,course:i}=t,a=[[i.from+95,-62,92,9],[i.from+400,74,78,11],[i.to+10,-52,104,10]];for(let[t,i,o,s]of a){let a=r.at(t,i);for(let t=0;t<s;t++)this.birds.push({x:a.x+(n()-.5)*12,y:o+(n()-.5)*14,z:a.z+(n()-.5)*12,radius:13+n()*14,phase:n()*e,speed:.3+n()*.12})}}birdMaterial(e){let t=e.own(new __({side:2,roughness:.8,emissive:0xdfeaf5,emissiveIntensity:.4}));return t.onBeforeCompile=e=>{e.uniforms.uTime=this.time,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
uniform float uTime;`).replace(`#include <begin_vertex>`,`
          vec3 transformed = position;
          float beat = uTime * 7.0 + float( gl_InstanceID ) * 1.9;
          // Gulls flap for a while, then glide.
          float effort = smoothstep( -0.2, 0.5, sin( uTime * 0.7 + float( gl_InstanceID ) ) );
          transformed.y += abs( position.x ) * ( 0.22 + sin( beat ) * 0.6 * effort );`)},t}};function pO(e,t){for(let n=0;n<e.length;n+=12)if(t.boulevard.distanceTo(e.at(n))<30)return!0;return!1}function mO(e){let t=new aT;return t.box(e,{x:0,y:.25,z:0,w:1.8,h:.6,d:4.4,skip:`b`}),t.box(e,{x:0,y:.85,z:.25,w:1.62,h:.5,d:2.5,color:2832970,skip:`bt`}),t.box(e,{x:0,y:1.35,z:.3,w:1.5,h:.06,d:2,skip:`b`}),t.build(new xl)[0].geometry}function hO(e){let t=new aT,n=[{x:-1.7,z:6},{x:1.7,z:6},{x:1.9,z:-2},{x:0,z:-7},{x:-1.9,z:-2}],r=new B;return t.add(e,wT(n,0,1.1),r,0xffffff),t.add(e,TT(n,1.1),r,0xd9c3a2),t.box(e,{x:0,y:1.1,z:1.6,w:2.7,h:1,d:6,color:2832970,skip:`bt`}),t.box(e,{x:0,y:2.1,z:1.4,w:3,h:.16,d:6.8,color:0xffffff,skip:`b`}),t.add(e,TT([{x:-1.1,z:13},{x:1.1,z:13},{x:2,z:-1},{x:0,z:-6.6},{x:-2,z:-1}].map(e=>({x:e.x*1.25,z:e.z*1.05})),.1),r,0xbfe6e6),t.build(new xl)[0].geometry}function gO(){let e=new Ed,t=e=>[0,0,-.2,e*.32,0,-.16,0,0,.12,e*.32,0,-.16,e*.78,0,.14,0,0,.12];return e.setAttribute(`position`,new H([...t(1),...t(-1)],3)),e.setAttribute(`normal`,new H(Array.from({length:12},()=>[0,1,0]).flat(),3)),e}var _O=114,vO=9.6,yO=[[0,4.6,12.4,8.2],[16,3.6,9.6,7],[44,2.4,6.8,5.8],[72,1.6,5.3,5],[88,1.7,5.2,4.6],[97,5.4,8.8,4.3],[105,10,12.7,4],[_O,11.8,14.2,3.7],[123,10,12.4,3.4],[131,5.6,8.2,3],[140,1.5,4.2,2.5],[152,.3,2.2,1.7],[161,.05,1,.9],[170,0,.16,.16]];function bO(t,n,r){let{paint:i,red:a}=r,o=0xffffff,s=oT(t.x,0,t.z,t.yaw),c=(e,t,r,i)=>{n.add(e,t,s.clone().multiply(r),i)},l=function(e){let t=yO[yO.length-1][0];return Array.from({length:73},(n,r)=>CO(r/e*t))}(72);for(let e of[-1,1])c(i,wO(l,e),new B,o);let u=eE({x:0,z:0},3.2,3.6,4).map(e=>({x:e.x*1.41,z:e.z*1.41}));c(r.facade(`curtainBlue`),wT(u,0,92,{top:u.map(e=>({x:e.x*.52,z:e.z*.8}))}),new B,o);for(let e=14;e<92;e+=q*2){let[,t,,n]=CO(e);c(i,xO,oT(0,e,0,0,[t*2+1.2,.55,n*1.7]),o)}let d=(e,t,n)=>{c(i,new gm(e,e,t,56).rotateX(Math.PI/2),oT(0,_O,0),n)};d(10.35,1.2,J.graphite),d(vO,3,o),c(i,xO,oT(0,_O,0,0,[25.4,.9,1.4]),o),c(i,xO,oT(0,97.5,0,0,[1.4,12,1.4]),o),c(i,xO,oT(0,131,0,0,[1,13,1]),o);for(let t of[0,Math.PI]){let n=oT(0,_O,0,t),r=(e,t,r,i,a,o,s)=>{let l=n.clone().multiply(oT(0,0,o,0,1,0,-i)).multiply(oT(0,a+r/2,0,0,[t,r,.3]));c(e,xO,l,s)};for(let t=0;t<12;t++){let n=t%3==0,a=n?2.5:1.5;r(i,n?1.05:.6,a,t/12*e,9-a,1.56,J.graphite)}r(a,1.5,5.6,0,-1.6,1.75,o),r(a,.72,10.4,0,-2.2,2,o),c(a,new gm(1.15,1.15,.5,24).rotateX(Math.PI/2),n.clone().multiply(oT(0,0,2.1)),o)}let f=X(t,0,0);for(let[e,t,r]of[[17,.7,.5],[16,1.2,.5]])SO(n,i,f,e,t,r,0xe9edf0);n.add(r.facade(`curtainDark`),wT(eE(f,13,13,32),1.7,8,{smooth:!0}),new B),SO(n,i,f,15.4,8,.9,o)}var xO=new mm(1,1,1);function SO(e,t,n,r,i,a,o){let s=eE(n,r,r,40);e.add(t,wT(s,i,i+a,{smooth:!0}),new B,o),e.add(t,TT(s,i+a),new B,o)}function CO(e){let t=1;for(;t<yO.length-1&&yO[t][0]<e;)t++;let n=yO[t-1],r=yO[t],i=yO[Math.max(0,t-2)],a=yO[Math.min(yO.length-1,t+1)],o=r[0]-n[0],s=(e-n[0])/o,c=e=>{let t=(r[e]-i[e])/(r[0]-i[0])*o,c=(a[e]-n[e])/(a[0]-n[0])*o,l=s*s,u=l*s;return(2*u-3*l+1)*n[e]+(u-2*l+s)*t+(3*l-2*u)*r[e]+(u-l)*c};return[e,Math.max(0,c(1)),Math.max(.12,c(2)),Math.max(.12,c(3))]}function wO(e,t){let n=[[0,.55],[.45,1],[1,.4],[1,-.4],[.45,-1],[0,-.55]],r=[],i=[],a=[],o=[],s=([e,n,r,i],[a,o])=>new z(t*(n+(r-n)*a),e,o*i);return n.forEach((c,l)=>{let u=n[(l+1)%n.length],d=r.length/3;e.forEach((n,l)=>{let f=s(n,c),p=s(n,u),m=e[Math.max(0,l-1)],h=e[Math.min(e.length-1,l+1)],g=p.clone().sub(f);g.lengthSq()<1e-6&&g.set(t*(u[0]-c[0]),0,u[1]-c[1]);let _=s(h,c).add(s(h,u)).sub(s(m,c)).sub(s(m,u)),v=g.cross(_).multiplyScalar(t).normalize();for(let e of[f,p])r.push(e.x,e.y,e.z),i.push(v.x,v.y,v.z);if(a.push(0,n[0],1,n[0]),l===0)return;let y=d+l*2;t>0?o.push(y-2,y-1,y+1,y-2,y+1,y):o.push(y-2,y+1,y-1,y-2,y,y+1)})}),iE(r,i,a,Array(r.length).fill(1),o)}var TO={x:.94,z:-.34},EO=Math.atan2(-TO.z,TO.x),ek={w:2.2,h:1.35},tk=class{time={value:0};matrices=[];colors=[];add(e,t,n,r){let i=EO+Math.sin(e*1.7+n)*.16;this.matrices.push(new B().makeRotationY(i).setPosition(e,t-ek.h/2,n)),this.colors.push(new V(r))}build(e,t){if(this.matrices.length===0)return;let n=new n_(ek.w,ek.h,8,2).translate(ek.w/2,0,0),r=t.own(new __({side:2,roughness:.7}));r.onBeforeCompile=e=>{e.uniforms.uTime=this.time,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
uniform float uTime;`).replace(`#include <beginnormal_vertex>`,`
          float phase = uTime * 5.5 + instanceMatrix[3].x + instanceMatrix[3].z - position.x * 3.4;
          float slack = position.x / ${ek.w.toFixed(1)};
          vec3 objectNormal = normalize( vec3( cos( phase ) * 0.75 * slack, 0.0, 1.0 ) );`).replace(`#include <begin_vertex>`,`
          vec3 transformed = position;
          transformed.z += sin( phase ) * 0.24 * slack;
          transformed.y -= slack * slack * 0.22;`)};let i=new nm(n,r,this.matrices.length);this.matrices.forEach((e,t)=>{i.setMatrixAt(t,e),i.setColorAt(t,this.colors[t])}),i.name=`city-flags`,i.computeBoundingSphere(),e.add(i)}update(e){this.time.value=e}},nk={w:2048,h:1024},rk=8,ik=4,ak=e=>({x:e%2*512,y:Math.floor(e/2)*256,w:512,h:256}),ok=e=>({x:1024+e*256,y:0,w:256,h:1024}),sk=`#f57c14`,ck=`#f6b81c`,lk=`#1c62c4`,uk=`#12305e`,dk=`#18a7a0`,fk=`#fbfcfc`,pk=`#262d36`;function mk(e,t,n,r,i){let a=r/2.6,o=e=>e*a;e.lineWidth=r*.13,e.lineCap=`butt`,e.beginPath();let s=i()<.5?0:2;e.moveTo(t+o(s),n),e.lineTo(t+o(s),n+o(2));let c=i()<.5?[0,2]:[0,1];for(let r of c)e.moveTo(t-e.lineWidth/2,n+o(r)),e.lineTo(t+o(2)+e.lineWidth/2,n+o(r));i()<.6?(e.moveTo(t+o(1),n+o(i()<.5?0:1)),e.lineTo(t+o(1),n+o(2))):(e.moveTo(t+o(2),n+o(1)),e.lineTo(t+o(+(s===0)),n+o(2))),e.stroke()}function hk(e,t,n,r,i,a,o){e.strokeStyle=a;for(let a=0;a<i;a++)mk(e,t+a*r*1.12,n,r,o)}function gk(t,n,r,i,a,o=0,s=e){t.fillStyle=a,t.beginPath(),t.arc(n,r,i,o,s),t.fill()}function _k(e,t,n,r,i,a){e.fillStyle=a,e.fillRect(t,n,r,i)}function vk(e,t,n){e.fillStyle=n,e.beginPath(),t.forEach(([t,n],r)=>r?e.lineTo(t,n):e.moveTo(t,n)),e.fill()}var yk=[t=>{_k(t,0,0,512,256,sk),gk(t,256,196,138,fk,Math.PI,e);for(let e of[178,154,134,118])_k(t,100,e,312,9,sk);_k(t,0,196,512,60,fk),_k(t,0,210,512,10,sk)},(e,t)=>{_k(e,0,0,512,256,lk),[200,158,116,74].forEach((t,n)=>gk(e,0,256,t,n%2?lk:fk,-Math.PI/2,0)),hk(e,262,70,46,4,fk,t),_k(e,260,150,206,12,ck),_k(e,260,176,130,12,fk)},(e,t)=>{_k(e,0,0,512,256,fk),_k(e,0,138,512,118,sk),hk(e,38,36,68,6,sk,t),hk(e,40,170,36,7,fk,t),gk(e,442,196,30,fk),gk(e,442,196,15,sk)},e=>{_k(e,0,0,512,256,fk),[dk,`#6fcac5`,uk].forEach((t,n)=>{e.fillStyle=t,e.beginPath(),e.moveTo(0,256);for(let t=0;t<=512;t+=8)e.lineTo(t,118+n*44+Math.sin(t/62+n*1.7)*24);e.lineTo(512,256),e.fill()}),gk(e,398,62,34,ck)},(e,t)=>{_k(e,0,0,512,256,ck),gk(e,356,128,104,pk),gk(e,356,128,62,ck),_k(e,356,24,110,104,ck),hk(e,44,52,52,3,pk,t),_k(e,42,150,150,14,pk),_k(e,42,178,96,14,pk)},e=>{_k(e,0,0,512,256,fk);let t=[sk,lk,ck,dk,uk];for(let n=0;n<9;n++)for(let r=0;r<4;r++)gk(e,56+n*50,53+r*50,(n*3+r*5)%4==0?9:19,t[(n+r*2)%5])},(e,t)=>{_k(e,0,0,512,256,uk),gk(e,150,92,44,sk),vk(e,[[0,256],[140,96],[250,256]],fk),vk(e,[[140,96],[190,256],[250,256]],`#a9c4de`),vk(e,[[170,256],[288,134],[400,256]],`#dbe7f1`),vk(e,[[288,134],[326,256],[400,256]],`#7f9fc2`),hk(e,330,44,42,3,fk,t)},(e,t)=>{_k(e,0,0,512,256,pk),[sk,ck,fk,dk].forEach((t,n)=>{let r=50+n*54;vk(e,[[r,214],[r+52,42],[r+86,42],[r+34,214]],t)}),hk(e,338,92,40,3,fk,t),_k(e,336,160,118,10,sk)}],bk=[[sk,fk],[fk,lk],[uk,fk],[ck,pk]],xk=class{batch;material;constructor(e,t){this.batch=e;let n=t.track(E6(nk.w,nk.h,{x:1,y:1},77,(e,t,n)=>{yk.forEach((t,r)=>{let i=ak(r);e.save(),e.beginPath(),e.rect(i.x,i.y,i.w,i.h),e.clip(),e.translate(i.x,i.y),t(e,n),e.restore()}),bk.forEach(([t,r],i)=>{let a=ok(i);_k(e,a.x,a.y,a.w,a.h,t),_k(e,a.x+22,a.y+22,a.w-44,12,r),_k(e,a.x+22,a.y+a.h-34,a.w-44,12,r),e.strokeStyle=r;for(let t=0;t<5;t++)mk(e,a.x+62,a.y+78+t*178,164,n)})}));this.material=t.decal({map:n,roughness:.55,emissive:0xffffff,emissiveMap:n,emissiveIntensity:.5})}poster(e,t,n,r,i,a,o){this.face(ak(e%rk),t,n,r,i,a,o)}blade(e,t,n,r,i,a,o){this.face(ok(e%ik),t,n,r,i,a,o)}face(e,t,n,r,i,a,o){let s=(e.x+3)/nk.w,c=(e.x+e.w-3)/nk.w,l=1-(e.y+3)/nk.h,u=1-(e.y+e.h-3)/nk.h,d=Math.cos(o),f=Math.sin(o),p=[];for(let[e,o]of[[-i/2,-a/2],[i/2,-a/2],[i/2,a/2],[-i/2,a/2]])p.push(t+e*d,n+o,r-e*f);let m=iE(p,Array.from({length:4},()=>[f,0,d]).flat(),[s,u,c,u,c,l,s,l],Array(12).fill(1),[0,1,2,0,2,3]);this.batch.add(this.material,m,Sk)}},Sk=new B,Ck=6,wk=class{group=new xl;plan;flags=new tk;streets;life;constructor(e,t){this.plan=ED(e);let n=new TE,r=new aT,i={materials:t,props:n,signs:new xk(r,t),flags:this.flags,shade:new aT,shadeMaterial:t.decal({color:lO,roughness:.86}),casters:new aT,casterMaterial:t.own(new ff({colorWrite:!1,depthWrite:!1})),route:this.plan.clearance.route},a=new Map,o=e=>{let t=a.get(e);return t||a.set(e,t=new aT),t},s=new cD(i);for(let e of this.plan.buildings)s.draw(e,o(this.regionOf(e)));bO(e.clockTower,o(`north`),t);let c=new aT;this.streets=new cO(this.plan,e,t,c,n);for(let e of a.values())e.build(this.group,{castShadow:!1});c.build(this.group,{castShadow:!1,receiveShadow:!1}),i.shade.build(this.group,{castShadow:!1,receiveShadow:!1}),r.build(this.group,{castShadow:!1}),i.casters.build(this.group,{castShadow:!0,receiveShadow:!1}),n.build(this.group,t.paint),this.flags.build(this.group,t),this.life=new fO(this.plan,this.group,t)}update(e){this.streets.update(e),this.flags.update(e),this.life.update(e)}dispose(){sT(this.group),this.group.traverse(e=>{e instanceof nm&&e.dispose()})}regionOf(e){if(e.detail>0)return e.z>-150?`south`:e.z>-385?`middle`:`north`;let t=Math.atan2(e.x,e.z+280)+Math.PI;return`far${Math.floor(t/(Math.PI*2)*Ck)%Ck}`}},Tk=new Set([`door`,`arrow`,`edgeStrip`,`numeral`,`finishPad`,`finishGate`,`gantry`,`bannerFlag`]),Ek=new Set([`post`,`mast`,`waterTank`,`railing`,`pipe`,`crate`,`planter`,`antenna`,`dish`]),eA=new Set([`antenna`,`dish`,`mast`,`waterTank`]),tA=new Set([`pipe`,`duct`,`overheadDuct`,`acUnit`,`fanCluster`,`bridge`,`ramp`,`platform`,`post`,`mast`,`vaultBox`]),nA=class e{section;originX;originZ;heading;yaw;sin;cos;constructor(e,n,r,i){this.section=e,this.originX=n,this.originZ=r,this.heading=i,this.yaw=-i*t,this.sin=Math.sin(this.yaw),this.cos=Math.cos(this.yaw)}point(e,t,n=0){return{x:this.originX-this.sin*e+this.cos*t,y:n,z:this.originZ-this.cos*e-this.sin*t}}local(e,t){let n=e-this.originX,r=t-this.originZ;return{f:-n*this.sin-r*this.cos,r:n*this.cos-r*this.sin}}branch(t,n,r,i){let a=this.point(n,r);return new e(t,a.x,a.z,i)}},rA=class{pieces=[];colliders=[];add(e,n,r,i,a,o,s={}){let c=e.point(r,i),l={kind:n,x:c.x,y:a,z:c.z,w:o.w,h:o.h,d:o.d,yaw:e.yaw+(s.turn??0)*t,route:s.route??!1,section:e.section,variant:s.variant??this.pieces.length%7,facade:s.facade,accent:s.accent,text:s.text,parapet:s.parapet};return this.pieces.push(l),Tk.has(n)||this.addCollider(l,n===`ramp`?`ramp`:`box`),l}addCollider(e,t){this.pushCollider({shape:t,x:e.x,z:e.z,y0:e.y,y1:e.y+e.h,yLow:e.y,hw:e.w/2,hd:e.d/2,yaw:e.yaw,surface:tA.has(e.kind)?`metal`:e.kind===`skylight`?`glass`:`concrete`,wallRun:!Ek.has(e.kind),climb:!eA.has(e.kind),guide:e.kind===`wallPanel`})}pushCollider(e){this.colliders.push({...e,id:this.colliders.length,cos:Math.cos(e.yaw),sin:Math.sin(e.yaw)})}addHiddenCollider(e,t,n,r,i){let a=e.point(t,n);this.pushCollider({shape:`box`,x:a.x,z:a.z,y0:r,y1:r+i.h,yLow:r,hw:i.w/2,hd:i.d/2,yaw:e.yaw,surface:`metal`,wallRun:!1,climb:!1,guide:!1})}building(e,t,n,r,i,a,o,s={}){let c={n:o.includes(`n`),s:o.includes(`s`),e:o.includes(`e`),w:o.includes(`w`)},l=i-r,u=n-t,d=(t+n)/2,f=(r+i)/2,p=this.add(e,`building`,d,f,0,{w:l,h:a,d:u},{...s,parapet:c}),m=iA.thickness,h=iA.height,g={variant:0,accent:s.accent};c.n&&this.add(e,`parapet`,n-m/2,f,a,{w:l,h,d:m},g),c.s&&this.add(e,`parapet`,t+m/2,f,a,{w:l,h,d:m},g);let _=u-(c.n?m:0)-(c.s?m:0),v=d+((c.s?m:0)-(c.n?m:0))/2;return c.e&&this.add(e,`parapet`,v,i-m/2,a,{w:m,h,d:_},g),c.w&&this.add(e,`parapet`,v,r+m/2,a,{w:m,h,d:_},g),p}portal(e,t,n,r,i,a,o,s={}){let c=a.w/2-o/2;return this.addHiddenCollider(e,n,r-c,i,{w:o,h:a.h,d:a.d}),this.addHiddenCollider(e,n,r+c,i,{w:o,h:a.h,d:a.d}),this.addHiddenCollider(e,n,r,i+a.h-o,{w:a.w-o*2,h:o,d:a.d}),this.add(e,t,n,r,i,a,{route:!0,...s})}},iA={height:.5,thickness:.36},aA=1.2,oA=26,sA=205,cA={h:1.05,d:.08},lA={route:!0};function uA(){let e=new rA,n=[],r=[],i=[],a=[],o=(e,t,n,i,a,o,s=e.yaw)=>{let c=e.point(t,n,i);r.push({index:r.length,section:e.section,name:a,spawn:{x:c.x,y:i,z:c.z},yaw:s,trigger:{x:c.x,y:i-.5,z:c.z,w:oA,h:5,d:3,yaw:e.yaw},killY:o})},s=(e,t,n,r,a,o=14,s=9)=>{let c=e.point(t,0,n);i.push({keys:r,text:a,trigger:{x:c.x,y:n-1,z:c.z,w:o,h:5,d:s,yaw:e.yaw}})},c=(e,t,...n)=>{for(let[r,i]of n)a.push(e.point(r,i,t))},l=(t,n,r,i,a,o={r:0,turn:0})=>{e.add(t,`edgeStrip`,n-.3,r,i,{w:a,h:.02,d:.6},lA),e.add(t,`arrow`,n-4.2,r+o.r,i,{w:1.8,h:.02,d:3.6},{...lA,turn:-o.turn})},u=(t,n,r,i,a)=>{e.add(t,`edgeStrip`,n-.07,r,i-.52,{w:a,h:.4,d:.06},lA)},d=(t,n,r,i,a)=>{for(let o of[-i,i])e.add(t,`railing`,(n+r)/2,o,a,{w:r-n,...cA},{turn:90})},f=(t,n,r,i,a,o,s=.95)=>{e.add(t,`overheadDuct`,n,r,i+aA,{w:a,h:s,d:o},lA);for(let s of[-1,1])e.add(t,`post`,n,r+s*(a/2-.15),i,{w:.3,h:aA,d:Math.min(o,.5)},lA)},p=new nA(1,0,0,0);{e.building(p,-4,44,-10,10,80,`sew`,{facade:`ribbon`,accent:`orange`,variant:0}),e.add(p,`stairhead`,-1,0,80,{w:5,h:3.1,d:3.6},{accent:`orange`,variant:0}),e.add(p,`door`,.84,0,80,{w:1.3,h:2.2,d:.08},lA),e.add(p,`waterTank`,1.5,-7,80,{w:3.4,h:4.6,d:3.4}),e.add(p,`fanCluster`,1,7,80,{w:4,h:1.7,d:5}),e.add(p,`numeral`,9.5,-5.4,80,{w:4,h:.02,d:5.4},{text:`1`}),e.add(p,`bannerFlag`,14,9.2,80,{w:1.6,h:5,d:.12},{accent:`orange`}),e.add(p,`pipe`,19,0,80,{w:9,h:.55,d:.55},lA),e.add(p,`acUnit`,19,-6.4,80,{w:3.6,h:1.5,d:2.2}),e.add(p,`acUnit`,19,6.4,80,{w:3.6,h:1.5,d:2.2}),e.add(p,`stairhead`,31,-7.3,80,{w:4.6,h:3,d:5},{accent:`graphite`,variant:1}),e.add(p,`stairhead`,31,7.3,80,{w:4.6,h:3,d:5},{accent:`orange`,variant:2});for(let t of[-7.3,7.3])e.add(p,`door`,28.46,t,80,{w:1.3,h:2.2,d:.08},{...lA,turn:180});e.add(p,`overheadDuct`,31,0,81.2,{w:10,h:1,d:1.6},lA),l(p,44,0,80,9),o(p,4.2,0,80,`Noon`,68),s(p,5.5,80,[`W`,`A`,`S`,`D`],`Run`,18,6),s(p,10.5,80,[`Shift`],`Hold to sprint`,18,4),s(p,16,80,[`Space`],`Jump over the pipe`,18,7),s(p,25,80,[`Ctrl`,`C`],`Slide under the duct`,18,11),s(p,39,80,[`Space`],`Sprint and jump the gap`,18,9),c(p,80,[4,0],[19,0],[31,0],[43,0]);let t=79.4;e.building(p,47.6,70,-8,8,t,`ew`,{facade:`grid`,accent:`teal`,variant:1}),e.add(p,`skylight`,52,-5,t,{w:3,h:.7,d:4.4}),e.add(p,`vaultBox`,58,0,t,{w:5,h:1.05,d:.95},lA),e.add(p,`duct`,58,-5.1,t,{w:5.1,h:1.9,d:1.5}),e.add(p,`duct`,58,5.1,t,{w:5.1,h:1.9,d:1.5}),s(p,53,t,[`E`],`Vault the red unit`,16,9),c(p,t,[49,0],[58,0],[62,0])}let m=p.branch(2,63,0,22);{let t=79.4;e.add(m,`platform`,7.2,0,79.08000000000001,{w:6.4,h:.38,d:10.4},{variant:0}),e.add(m,`numeral`,3.4,-4.4,t,{w:2.6,h:.02,d:3.6},{text:`2`}),d(m,5,9.4,3.1,79.46000000000001),l(m,12.4,0,79.46000000000001,6.4),o(m,1.5,0,t,`The Gaps`,67),s(m,6,t,[`Shift`,`Space`],`Sprint, jump at the red edge`,8,8),e.building(m,17,34,-8,7,79,`ew`,{facade:`panel`,accent:`orange`,variant:2}),e.add(m,`fanCluster`,25,-5.4,79,{w:3.4,h:1.6,d:6}),e.add(m,`bannerFlag`,31.4,6.2,79,{w:1.6,h:5,d:.12},{accent:`orange`}),e.add(m,`crate`,21,5.2,79,{w:1.4,h:.9,d:1.4}),e.add(m,`bridge`,39.6,1.6,78.56,{w:1.5,h:.5,d:12.4},lA),e.add(m,`arrow`,30.6,1.6,79,{w:1.3,h:.02,d:2.6},lA),e.building(m,45,59,-5,8,79,`ew`,{facade:`ribbon`,accent:`yellow`,variant:3}),e.add(m,`acUnit`,51,5.6,79,{w:2.2,h:1.5,d:3.6}),l(m,59,1,79,8);let n=77.4;e.building(m,64.2,81,-8,7,n,`ew`,{facade:`curtainBlue`,accent:`blue`,variant:4}),e.add(m,`skylight`,73,4.6,n,{w:3.2,h:.7,d:6}),e.add(m,`duct`,72.5,-5.6,n,{w:1.2,h:1.1,d:10}),l(m,81,0,n,9),s(m,74,n,[`Space`,`W`],`Jump at the ledge and climb`,14,8);let r=79.9;e.building(m,84.4,101,-9,9,r,`e`,{facade:`grid`,accent:`orange`,variant:5}),e.add(m,`edgeStrip`,84.7,0,r,{w:18,h:.02,d:.6},lA),u(m,84.4,0,r,15),e.add(m,`waterTank`,97,6,r,{w:3.4,h:4.6,d:3.4}),e.add(m,`antenna`,99,2.6,r,{w:.6,h:7,d:.6}),c(m,79,[2,0],[12,0],[18,0],[32,1.6],[46,1.6],[58,1],[66,.5],[80,0]),c(m,r,[86,0])}let h=m.branch(3,91,-1,-18);{let t=79.9;e.add(h,`platform`,7,0,79.58000000000001,{w:6.4,h:.38,d:11},{variant:1}),e.add(h,`numeral`,1.4,4.4,t,{w:2.6,h:.02,d:3.6},{text:`3`}),d(h,5.4,9.4,3.1,79.96000000000001),l(h,12.5,0,79.96000000000001,6.4),o(h,1,0,t,`Crawlspace`,66);let n=78.4;e.building(h,16.4,65,-7,7,n,`ew`,{facade:`curtainDark`,accent:`yellow`,variant:6}),s(h,21,n,[`Ctrl`,`C`],`Slide early and keep your speed`,14,8),f(h,27.5,0,n,13.2,1.4),e.add(h,`acUnit`,33,-4.9,n,{w:2.6,h:1.5,d:3}),e.add(h,`acUnit`,33,4.9,n,{w:2.6,h:1.5,d:3}),f(h,39.5,0,n,13.2,3.6,1.25),e.add(h,`fanCluster`,46,4.4,n,{w:3.4,h:1.6,d:3.4}),f(h,52,0,n,13.2,1.2),f(h,56.2,0,n,13.2,1.2),s(h,47,n,[`Ctrl`,`C`],`Hold to slide under both`,14,8),l(h,65,0,n,9),c(h,t,[2,0],[11,0]),c(h,n,[18,0],[27.5,0],[39.5,0],[52,0],[56.2,0],[64,0]);let r=77.8;e.building(h,69.8,88,-8,8,r,`e`,{facade:`ribbon`,accent:`blue`,variant:7}),e.add(h,`waterTank`,84.5,5,r,{w:3.4,h:4.6,d:3.4}),e.add(h,`dish`,86,1,r,{w:1.8,h:2.2,d:1.8}),c(h,r,[71,0],[77,0])}let g=h.branch(4,78,0,-55);{let n=77.8;e.add(g,`platform`,7.6,0,77.48,{w:6,h:.38,d:11.2},{variant:2}),e.add(g,`numeral`,1,-4.2,n,{w:2.6,h:.02,d:3.6},{text:`4`}),l(g,13.2,0,77.86,6,{r:.5,turn:10}),o(g,.5,.2,n,`Long Wall`,64,g.yaw-4*t),s(g,7.5,n,[`Space`],`Run at the red wall and jump`,8,12),e.building(g,12.6,31,2.35,13,88,``,{facade:`curtainBlue`,accent:`blue`,variant:1}),e.add(g,`wallPanel`,21.8,2.2,75.6,{w:.3,h:7,d:18.4},lA);let r=77.4;e.building(g,28.6,45,-8,2,r,`w`,{facade:`panel`,accent:`teal`,variant:2}),e.building(g,31,45,2,8,r,`e`,{facade:`panel`,accent:`teal`,variant:2}),e.add(g,`crate`,34,5.6,r,{w:1.6,h:1,d:1.6}),e.add(g,`acUnit`,38,5.4,r,{w:2.2,h:1.5,d:3.4}),l(g,45,0,r,7,{r:-.6,turn:-11}),s(g,40,r,[`Space`],`Run at the red wall and jump`,14,12),e.building(g,47,60,-9,5,58,`nsew`,{facade:`louvre`,accent:`graphite`,variant:3}),e.add(g,`wallPanel`,53,-2.35,74.4,{w:.3,h:8.2,d:17},lA);for(let t of[48,53,58])e.add(g,`post`,t,-2.75,58,{w:.5,h:24,d:.5},{variant:1});e.building(g,61.5,79,-8,8,r,`n`,{facade:`ribbon`,accent:`orange`,variant:4}),e.add(g,`fanCluster`,75,-4.8,r,{w:4,h:1.7,d:4}),e.add(g,`bannerFlag`,63,7.2,r,{w:1.6,h:5,d:.12},{accent:`orange`}),c(g,n,[2,0],[12,.8]),c(g,78.4,[21,1.2],[30,0]),c(g,r,[44,-.4]),c(g,78.4,[53,-1.6]),c(g,r,[62.5,0],[69,0])}let _=g.branch(5,70,0,-4);{let t=77.4;e.add(_,`numeral`,2.4,-3.6,t,{w:2.6,h:.02,d:3.6},{text:`5`}),o(_,1,0,t,`The Alley`,62),e.add(_,`bridge`,12.6,0,76.96000000000001,{w:1.7,h:.5,d:14},lA),e.building(_,18.4,45,-7,7,77,`ew`,{facade:`grid`,accent:`yellow`,variant:5}),e.add(_,`vaultBox`,27,0,77,{w:6,h:1.1,d:.95},lA),e.add(_,`duct`,27,-4.8,77,{w:3.7,h:2,d:1.5}),e.add(_,`duct`,27,4.8,77,{w:3.7,h:2,d:1.5}),f(_,36,0,77,13.2,1.4),l(_,45,0,77,6,{r:.3,turn:9}),s(_,22,77,[`E`],`Vault, then slide`,14,8),s(_,41,77,[`Space`],`Wall to wall: jump, run, jump`,14,7),e.building(_,44.4,64,1.95,12,90,``,{facade:`curtainDark`,accent:`graphite`,variant:6}),e.add(_,`wallPanel`,54.2,1.8,74,{w:.3,h:8.6,d:19.6},lA),e.building(_,54,75,-12,-2.15,86,``,{facade:`panel`,accent:`orange`,variant:0}),e.add(_,`wallPanel`,64.5,-2,73,{w:.3,h:11,d:21},lA);let n=75.6;e.building(_,73.4,102,-2,10,n,`e`,{facade:`ribbon`,accent:`teal`,variant:1}),e.building(_,75,102,-8,-2,n,`w`,{facade:`ribbon`,accent:`teal`,variant:1}),f(_,85,1,n,17.2,1.4),e.add(_,`ledge`,97.5,1,n,{w:18,h:2.5,d:9},{accent:`teal`,variant:0}),e.add(_,`edgeStrip`,93.3,1,78.1,{w:17.2,h:.02,d:.6},lA),u(_,93,1,78.1,15),s(_,89,n,[`Space`,`W`],`Jump at the ledge and climb`,18,5),c(_,t,[2,0],[18,0],[27,0],[36,0],[44,.4]),c(_,77.6,[52,.9],[60,-.4],[68,-1.1]),c(_,n,[76,.6],[85,1]),c(_,78.1,[95,1])}let v=_.branch(6,97,1,18);{let t=78.1;e.add(v,`platform`,5,0,77.78,{w:6,h:.38,d:8},{variant:0}),e.add(v,`edgeStrip`,8.7,0,78.16,{w:6,h:.02,d:.6},lA),o(v,-.6,0,t,`Last Line`,50),e.portal(v,`gantry`,4,0,78.16,{w:5.9,h:3.7,d:.4},.34),e.add(v,`mast`,1.5,5.6,t,{w:1.7,h:13,d:1.7},lA),s(v,3,t,[`Space`],`Jump off the end, the cable catches you`,9,8),e.building(v,62,92,-8,8,66,`ew`,{facade:`panel`,accent:`orange`,variant:2}),e.portal(v,`gantry`,72.6,0,66,{w:4.6,h:3.4,d:.4},.34);let r=v.point(4,0,81.52),i=v.point(72.6,0,69.06);n.push({from:r,to:i}),e.add(v,`acUnit`,78,-5.4,66,{w:2.4,h:1.5,d:3.6}),e.add(v,`acUnit`,82.5,-5.4,66,{w:2.4,h:1.5,d:3.6}),e.add(v,`numeral`,80,5,66,{w:3.4,h:.02,d:4.6},{text:`6`}),e.add(v,`arrow`,82,0,66,{w:1.8,h:.02,d:3.6},lA),o(v,76.5,0,66,null,50),s(v,82,66,[`Shift`,`Space`],`Sprint, jump at the top of the ramp`,14,11),e.add(v,`ramp`,89.6,0,66,{w:4.4,h:1.15,d:4.8},lA);let a=65.2;e.building(v,99,118,-8,8,a,`ew`,{facade:`curtainBlue`,accent:`blue`,variant:3}),e.add(v,`skylight`,109,-5,a,{w:3.2,h:.7,d:7}),e.add(v,`bannerFlag`,102,7.2,a,{w:1.6,h:5,d:.12},{accent:`yellow`}),l(v,118,0,a,9);let u=64.6;e.building(v,123,141,-7,9,u,`ew`,{facade:`grid`,accent:`yellow`,variant:4}),e.add(v,`pipe`,131.5,1,u,{w:14.6,h:.55,d:.55},lA),e.add(v,`acUnit`,137,6,u,{w:3,h:1.5,d:2.2}),l(v,141,0,u,9),e.building(v,146.2,163,-9,7,64,`ew`,{facade:`curtainDark`,accent:`teal`,variant:6}),e.add(v,`fanCluster`,154,-5.6,64,{w:3.6,h:1.7,d:5}),e.add(v,`antenna`,157,-7,64,{w:.6,h:7,d:.6}),l(v,163,0,64,9),e.building(v,168.4,217,-11,11,63,`ewn`,{facade:`ribbon`,accent:`orange`,variant:5}),e.add(v,`vaultBox`,179,0,63,{w:6,h:1.05,d:.95},lA),e.add(v,`planter`,179,-5.6,63,{w:3.4,h:.9,d:1.6}),e.add(v,`planter`,179,5.6,63,{w:3.4,h:.9,d:1.6});for(let t of[186,191,196])e.add(v,`arrow`,t,0,63,{w:2.4,h:.02,d:3.6},lA);for(let t of[185,193,201])for(let n of[-8.6,8.6])e.add(v,`bannerFlag`,t,n,63,{w:1.6,h:5,d:.12},{route:!0});e.add(v,`finishPad`,sA,0,63,{w:9,h:.02,d:5},lA),e.portal(v,`finishGate`,sA,0,63,{w:9.6,h:6,d:1.2},.8),c(v,t,[1,0],[8,0]),c(v,66,[72,0],[88,0]),c(v,a,[101,0],[117,0]),c(v,u,[124,0],[140,0]),c(v,64,[147,0],[162,0]),c(v,63,[170,0],[179,0],[sA,0],[211,0])}let y=v.point(sA,0,63),b=v.point(245,0);return{pieces:e.pieces,colliders:e.colliders,ziplines:n,checkpoints:r,hints:i,finish:{x:y.x,y:y.y-.5,z:y.z,w:22,h:6,d:3,yaw:v.yaw},path:a,clockTower:{x:b.x,z:b.z,yaw:v.yaw},frames:[p,m,h,g,_,v]}}var dA=1.25,fA=4,pA=.45,mA=1.75;function hA(e){let[t,n,r]=[e>>16&255,e>>8&255,e&255];return t>r?t<<16|Math.round(n*.86)<<8|r:e}function gA(e,t){return Math.sin(t)*i9.x+Math.cos(t)*i9.z>.05?{color:e,low:1,high:1}:{color:hA(e),low:mA,high:mA}}var Z={white:J.white,wall:0xeef0f1,shade:0xc9d1d8,steel:0xb9c3cc,dark:3753039,black:J.graphite},_A=0xb4b9bd,vA={ribbon:{fascia:`concrete`,fasciaColor:Z.white,corner:{color:Z.wall,out:.05},band:{below:.7,above:.8,out:.17,color:Z.white}},grid:{fascia:`cassette`,fasciaColor:Z.white,corner:{color:Z.white,out:.2},band:{below:.5,above:.62,out:.09,color:Z.wall},post:{width:.62,out:.2,color:Z.white}},panel:{fascia:`concrete`,fasciaColor:Z.wall,corner:{color:Z.wall,out:.14},post:{width:.22,out:.14,color:Z.wall},belt:{every:3,height:.34,out:.2}},curtainDark:{fascia:`louvre`,fasciaColor:9345445,corner:{color:Z.white,out:.2},post:{width:.12,out:.2,color:Z.steel},belt:{every:5,height:.5,out:.32}},curtainBlue:{fascia:`cassette`,fasciaColor:Z.white,corner:{color:Z.white,out:.18},band:{below:.09,above:.09,out:.12,color:Z.white},post:{width:.1,out:.18,color:Z.white},belt:{every:6,height:.6,out:.24}},louvre:{fascia:`ribbed`,fasciaColor:Z.shade,corner:{color:Z.shade,out:.12},post:{width:.2,out:.12,color:Z.white},belt:{every:4,height:.3,out:.16}}},yA=class{place;bays;rows;gridLeft;gridTop;random;relief;taken=new Set;attached=[];depthScale;accent;constructor(e){this.place=e,this.relief=vA[e.style],this.bays=Math.max(0,Math.floor((e.length-2*pA)/3)),this.rows=Math.max(0,Math.floor((e.height-dA-fA)/q)),this.gridLeft=-this.bays*3/2,this.gridTop=e.height-dA,this.random=u(e.seed),this.depthScale=e.shallow?.45:1,this.accent=gA(e.accent,e.sketch.yaw)}get sketch(){return this.place.sketch}bayX(e){return this.gridLeft+e*3}lineY(e){return this.gridTop-e*q}get face(){let{band:e,post:t,corner:n}=this.relief;return Math.max(e?.out??0,t?.out??0,n.out)*this.depthScale}claim(e,t,n,r){if(e<0||t>this.bays||n<0||r>this.rows||t<=e||!this.isClear(this.bayX(e),this.bayX(t),this.lineY(r),this.lineY(n)))return!1;let i=[];for(let a=n;a<r;a++)for(let n=e;n<t;n++)i.push(a*this.bays+n);if(i.some(e=>this.taken.has(e)))return!1;for(let e of i)this.taken.add(e);return!0}isClear(e,t,n,r){let{footing:i}=this.place;if(i&&n<i.y+2.4)return!1;let a=(i,a)=>e<i.t1+a&&t>i.t0-a&&n<i.y1+a&&r>i.y0-a;return!this.place.panels.some(e=>a(e,.6))&&!this.attached.some(e=>a(e,.05))}attach(e,t,n,r){return this.isClear(e,t,n,r)?(this.attached.push({t0:e,t1:t,y0:n,y1:r}),!0):!1}band(e,t,n,r,i,a=1){let{length:o,leftConvex:s,rightConvex:c}=this.place,l=-o/2+(s?-r:r),u=o/2,d=`n${c?`e`:``}${s?``:`w`}`,{strips:f}=this.sketch;this.sketch.box(f[e],(l+u)/2,t,r/2,u-l,n-t,r,{color:i,low:a,skip:d})}draw(){this.drawWindows(),this.drawRelief(),this.drawFooting(),this.drawCrown()}drawWindows(){let{sketch:e,place:t,bays:n,rows:r}=this,i=e.context.materials.facade(t.style),a=Math.floor(this.random()*4),o=40+Math.floor(this.random()*4),s=new Set(this.taken);for(let t=0;t<r;t++)for(let c=0;c<n;c++){if(s.has(t*n+c))continue;let l=c+1;for(;l<n&&!s.has(t*n+l);)l++;let u=t+1,d=e=>{for(let t=c;t<l;t++)if(s.has(e*n+t))return!1;return!0};for(;u<r&&d(u);)u++;for(let e=t;e<u;e++)for(let t=c;t<l;t++)s.add(e*n+t);e.mapped(i,[this.bayX(c),this.lineY(u),0],[(l-c)*3,0,0],[0,(u-t)*q,0],[(c+a)*3,(o-u)*q],[(l+a)*3,(o-t)*q])}}drawRelief(){let{sketch:e,place:t,bays:n,rows:r,relief:i,gridTop:a}=this,{strips:o}=e,s=t.length/2,c=this.depthScale,l=n*3,u=this.lineY(r),d=i.corner.out*c,f=s-l/2,p=-s-(t.leftConvex?d:0),m=-l/2-p,h={color:i.corner.color,low:.86};e.box(o.plain,p+m/2,0,d/2,m,a,d,{...h,skip:t.leftConvex?`ntb`:`nwtb`}),e.box(o.plain,s-f/2,0,d/2,f,a,d,{...h,skip:`netb`}),e.face(o.plain,[-l/2,0,0],[l,0,0],[0,u,0],{color:Z.shade});let{band:g,post:_,belt:v}=i;if(_)for(let t=0;t<=n;t++){let r=this.bayX(t);(t===0||t===n)&&_.out<=i.corner.out||e.box(o.plain,r,u,_.out*c/2,_.width,a-u,_.out*c,{color:_.color,skip:`ntb`})}if(g)for(let e=0;e<=r;e++){let t=this.lineY(e);this.band(`plain`,t-g.below,t+(e===0?0:g.above),g.out*c,g.color),g.out>.1&&this.shadeUnder(t-g.below,.55)}if(v)for(let e=v.every;e<=r;e+=v.every){let t=this.lineY(e);this.band(`plain`,t-v.height/2,t+v.height/2,v.out*c,Z.white),this.shadeUnder(t-v.height/2,.7)}}shadeUnder(e,t,n=.004){let r=this.bays*3;r>0&&this.sketch.shadeBelow(-r/2,r/2,e,n,t,.75)}drawFooting(){let{sketch:e,place:t}=this;if(!t.footing)return;let{t0:n,t1:r,y:i}=t.footing,a=this.face+.02;e.box(e.strips.plain,(n+r)/2,i,a/2,r-n,.24,a,{color:Z.shade,low:.75,skip:`nb`}),e.box(e.strips.metal,(n+r)/2,i+.24,a/2,r-n,.03,a+.02,{color:Z.steel,skip:`n`})}drawCrown(){let{place:e,relief:t}=this,n=e.height,r=t.corner.color===Z.shade?Z.wall:Z.white;this.band(`metal`,n-.15,n,.12,e.parapet?Z.wall:Z.white,.9),this.band(`concrete`,n-.44,n-.15,.07,r,.8),this.band(`plain`,n-.53,n-.44,.012,Z.dark),this.band(t.fascia,n-dA+.07,n-.53,.05,t.fasciaColor,.94),this.band(`plain`,n-dA,n-dA+.07,.11,r,.8),this.shadeUnder(n-dA-(t.band?t.band.below:0),.7)}loggia(e,t,n){if(!this.claim(e,t,n,n+1))return!1;let{sketch:r,place:i}=this,{strips:a}=r,o=1.35,[s,c]=[this.bayX(e),this.bayX(t)],[l,u]=[this.lineY(n+1),this.lineY(n)],[d,f]=[c-s,u-l];r.face(a.cassette,[s,l,-1.35],[d,0,0],[0,f,0],{...this.accent,highColor:hA(i.accent),high:mA*2,rows:3}),r.face(a.plain,[s,u,-1.35],[d,0,0],[0,0,o],{color:Z.white,low:.45,high:.7}),r.face(a.plain,[s,l,0],[d,0,0],[0,0,-1.35],{color:Z.shade,low:.95,high:.6}),r.face(a.plain,[s,l,0],[0,0,-1.35],[0,f,0],{color:Z.white,low:.8,high:.66}),r.face(a.plain,[c,l,-1.35],[0,0,o],[0,f,0],{color:Z.white,low:.8,high:.66});for(let n=e;n<t;n++){let t=this.bayX(n),i=t+(n%2?.95:2.05);r.box(a.glazing,i,l,-1.3,1.5,2.5,.1,{skip:`nb`,high:.85}),n>e&&r.box(a.plain,t,l,-.24,.34,f,.4,{color:Z.white,high:.8,skip:`tb`})}return(this.relief.band?.above??0)>.6||this.railing(s,c,l,.02),!0}railing(e,t,n,r){let{sketch:i}=this,{strips:a}=i,o=t-e;i.box(a.plain,(e+t)/2,n,r,o,.16,.08,{color:Z.white,skip:`ew`}),i.box(a.glass,(e+t)/2,n+.22,r,o,.7,.03,{color:_A,skip:`ewtb`}),i.box(a.metal,(e+t)/2,n+1,r,o,.07,.09,{color:Z.white,skip:`ew`});let s=Math.max(1,Math.round(o/1.5));for(let t=0;t<=s;t++){let c=e+.04+(o-.08)*t/s;i.box(a.metal,c,n+.16,r,.06,.84,.06,{color:Z.steel,skip:`tb`})}}shaft(e,t,n,r=this.accent){if(!this.claim(e,e+1,t,n))return!1;this.attach(this.bayX(e),this.bayX(e+1),this.lineY(n),this.lineY(t));let{sketch:i}=this,{strips:a}=i,o=.45*this.depthScale,s=this.bayX(e)+1.5;i.face(a.plain,[this.bayX(e),this.lineY(n),0],[3,0,0],[0,(n-t)*q,0],{color:Z.wall});for(let e=t;e<n;e++){let t=this.lineY(e+1);i.box(a.cassette,s,t,o/2,2.6,q,o,{...r,rows:2,skip:`ntb`}),i.box(a.glazing,s,t+.5,o+.02,.62,q-1,.05,{skip:`ntb`,color:0xdfe8ee})}return i.box(a.plain,s,this.lineY(t)-.02,o/2+.04,2.7600000000000002,.14,o+.08,{color:Z.white,skip:`n`}),i.box(a.plain,s,this.lineY(n)-.16,o/2+.02,2.68,.2,o+.04,{color:Z.white,skip:`n`}),this.shadeUnder(this.lineY(n)-.16,.5),!0}infill(e,t){if(!this.claim(e,e+1,t,t+1))return!1;let{sketch:n}=this,[r,i]=[this.bayX(e),this.lineY(t+1)],a=[[0,0,.17,q],[2.83,0,.17,q],[.17,0,2.66,.3],[.17,q-.32,2.66,.32]];for(let[e,t,o,s]of a)n.face(n.strips.plain,[r+e,i+t,0],[o,0,0],[0,s,0],{color:Z.wall});return n.box(n.strips.cassette,r+1.5,i+.3,.025,2.66,q-.62,.05,{...this.accent,skip:`n`,rows:3}),!0}balconies(e,t,n,r){let{sketch:i}=this,{strips:a}=i,o=this.bayX(e)+1.5,s=2.64;for(let e=t;e<Math.min(n,this.rows);e++){let t=this.lineY(e+1);if(!this.attach(o-s/2,o+s/2,t-.2,t+1))continue;let n=1.05+this.face;i.box(a.plain,o,t-.16,n/2,s,.16,n,{color:Z.white,skip:`n`,low:.75}),r?i.box(a.cassette,o,t,n-.04,s,.95,.07,{...this.accent,skip:`b`,rows:1}):(i.box(a.glass,o,t+.08,n-.05,2.58,.82,.03,{color:_A,skip:`tb`}),i.box(a.metal,o,t+.92,n-.05,s,.06,.08,{color:Z.white,skip:`b`}));for(let e of[-1,1])i.box(a.plain,o+e*(s/2-.03),t,n/2,.05,.94,n-.1,{color:Z.white,skip:`nb`,low:.8});i.shadeBelow(o-s/2,o+s/2,t-.16,.006,1.1,.8)}}downpipe(e){let{sketch:t}=this,{strips:n}=t,r=this.face+.09,i=this.place.height-dA-.1;if(!this.place.footing&&this.attach(e-.2,e+.2,2,i)){t.box(n.metal,e,i-.34,r,.32,.34,.26,{color:Z.steel,low:.8}),t.pipe(n.metal,[[e,2,r],[e,i-.3,r]],.06,{color:Z.steel,sides:7});for(let i=1;i<9&&this.lineY(i)>2;i++)t.box(n.metal,e,this.lineY(i),r-.03,.2,.05,.2,{color:Z.shade,skip:`n`})}}riser(e,t,n){let{sketch:r}=this,{strips:i}=r,[a,o]=[this.lineY(Math.min(n,this.rows)),this.lineY(t)-.4];if(!this.attach(e-.6,e+.6,a,o))return!1;let s=this.face,[c,l]=[.78,.5],u=s+.1+l/2;r.box(i.metal,e,a,u,c,o-a,l,{color:0xd8dfe4});for(let t of[a,o-c])r.box(i.metal,e,t,(s+.1)/2,c,c,s+.1,{color:Z.steel,skip:`ns`});for(let t=a+c;t<o;t+=q/2)r.box(i.metal,e,t,u,c+.09,.05,l+.09,{color:Z.shade}),r.box(i.metal,e,t-.12,s/2+.05,c+.2,.06,s+.1,{color:Z.dark,skip:`n`});return!0}splitUnits(e,t,n){let{sketch:r}=this,{strips:i}=r;for(let a=0;a<e;a++){let e=Math.floor(this.random()*this.bays),a=t+Math.floor(this.random()*(n-t)),o=this.random()<.5?.95:2.05;if(a>=this.rows||this.taken.has(a*this.bays+e))continue;let s=this.bayX(e)+o,c=this.lineY(a+1)+.02,l=this.face+.04;this.attach(s-.5,s+.6,c-1.6,c+.8)&&(r.box(i.plain,s,c,l+.18,.86,.62,.34,{color:Z.white,low:.85,skip:`n`}),r.face(i.louvre,[s-.38,c+.07,l+.355],[.56,0,0],[0,.48,0],{color:Z.steel,rows:1}),r.box(i.metal,s,c-.05,l+.17,.7,.05,.4,{color:Z.dark,skip:`nt`}),r.pipe(i.plain,[[s+.38,c+.2,l+.02],[s+.55,c+.2,l+.02],[s+.55,c-1.6,l+.02]],.025,{color:Z.shade,sides:5}))}}signboard(e,t,n,r){let{sketch:i}=this,{strips:a,signs:o}=i,s=o[r%o.length],c=n/s.aspect,l=t-c;if(!this.attach(e-n/2,e+n/2,l,t+.3))return!1;let u=this.face+.28;bA(i,s,e,l,u,n,c);for(let t of[-.36,.36])for(let r of[.2,.8])i.box(a.metal,e+t*n,l+r*c,u/2,.1,.1,u,{color:Z.dark,skip:`n`});for(let r of[-.3,0,.3])i.beam(a.metal,[e+r*n,t+.02,u],[e+r*n,t+.22,u+.6],.05,.05,{color:Z.dark}),i.box(a.plain,e+r*n,t+.14,u+.62,.26,.1,.16,{color:Z.dark});return!0}};function bA(e,t,r,i,a,o,s){let{strips:c}=e,l=.16;e.box(c.plain,r,i,a+l/2,o,s,l,{color:Z.dark,skip:`s`});let u=[r-o/2,i,a+l];e.sign(t,u,[o,0,0],[0,s,0]);let d=n(o*.012,.05,.1);for(let[t,n,u,f]of[[r,i-d,o+d*2,d],[r,i+s,o+d*2,d],[r-o/2-d/2,i,d,s],[r+o/2+d/2,i,d,s]])e.box(c.metal,t,n,a+l/2+.02,u,f,.2,{color:Z.white})}var xA=[{side:`s`,turn:0},{side:`e`,turn:Math.PI/2},{side:`n`,turn:Math.PI},{side:`w`,turn:-Math.PI/2}],SA=.02,CA=.5;function wA(e,t){switch(t){case`s`:return e;case`e`:return{x0:-e.z1,x1:-e.z0,z0:e.x0,z1:e.x1};case`n`:return{x0:-e.x1,x1:-e.x0,z0:-e.z1,z1:-e.z0};case`w`:return{x0:e.z0,x1:e.z1,z0:-e.x1,z1:-e.x0}}}function TA(e,t,n){switch(e){case`s`:return{x:t,z:n};case`e`:return{x:n,z:-t};case`n`:return{x:-t,z:-n};case`w`:return{x:-n,z:t}}}function EA(e,t,n){let r=t-e.x,i=n-e.z,a=Math.cos(e.yaw),o=Math.sin(e.yaw);return{x:r*a-i*o,z:r*o+i*a}}function ej(e,t){let n=EA(e,t.x,t.z);return{x0:n.x-t.w/2,x1:n.x+t.w/2,z0:n.z-t.d/2,z1:n.z+t.d/2}}var tj=(e,t)=>Math.abs(e.yaw-t.yaw)<.01,nj=(e,t)=>e.x0<t.x1+SA&&e.x1>t.x0-SA&&e.z0<t.z1+SA&&e.z1>t.z0-SA;function rj(e,[t,n]){let r=[];for(let[i,a]of e)n<=i+SA||t>=a-SA?r.push([i,a]):(t>i+SA&&r.push([i,t]),n<a-SA&&r.push([n,a]));return r}function ij(e,t){let n=e.y+e.h,r=t.pieces.filter(t=>t.kind===`building`&&tj(t,e)),i=r.filter(t=>t===e||Math.abs(t.y+t.h-n)<.01&&nj(ej(e,t),ej(e,e))),a=i[0];if(a!==e)return null;let o=i.map(e=>ej(a,e)),s=r.filter(e=>!i.includes(e)&&Math.hypot(e.x-a.x,e.z-a.z)<80).map(e=>({top:e.y+e.h,rect:ej(a,e)})),c=t.pieces.filter(e=>e.kind===`wallPanel`&&tj(e,a)),l=[];for(let{side:e,turn:t}of xA){let r=o.map(t=>wA(t,e)),u=(e,t)=>r.some(n=>e>n.x0&&e<n.x1&&t>n.z0&&t<n.z1),d=[];r.forEach((t,a)=>{let o=i[a].parapet?.[e]??!1,c=[[t.x0,t.x1]];for(let e of r)e!==t&&e.z0<=t.z1+SA&&e.z1>t.z1+SA&&(c=rj(c,[e.x0,e.x1]));let l=c;for(let r of s){let i=wA(r.rect,e);r.top>n&&i.z0<t.z1+CA&&i.z1>t.z1+CA&&(c=rj(c,[i.x0,i.x1]))}let u=l;for(let e of c)u=rj(u,e);for(let[e,n]of c)d.push({out:t.z1,t0:e,t1:n,parapet:o,hidden:n-e<.6});for(let[e,n]of u)d.push({out:t.z1,t0:e,t1:n,parapet:!1,hidden:!0})}),d.sort((e,t)=>Math.abs(e.out-t.out)<SA?e.t0-t.t0:e.out-t.out);for(let e=d.length-1;e>0;e--){let[t,n]=[d[e-1],d[e]];Math.abs(t.out-n.out)<SA&&Math.abs(t.t1-n.t0)<SA&&t.parapet===n.parapet&&t.hidden===n.hidden&&(t.t1=n.t1,d.splice(e,1))}for(let{out:r,t0:i,t1:o,parapet:f,hidden:p}of d){let d=(i+o)/2,m=null;for(let t of s){let a=wA(t.rect,e),s=a.z0<r+.3&&a.z1>r+.3&&a.x0<o-.3&&a.x1>i+.3;t.top<n&&s&&(m={t0:Math.max(i,a.x0)-d,t1:Math.min(o,a.x1)-d,y:t.top})}let h=c.map(t=>({p:t,rect:wA(ej(a,t),e)})).filter(({rect:e})=>Math.abs((e.z0+e.z1)/2-r)<.45&&e.x0<o&&e.x1>i).map(({p:e,rect:t})=>({t0:t.x0-d,t1:t.x1-d,y0:e.y,y1:e.y+e.h}));l.push({side:e,...TA(e,d,r),turn:t,length:o-i,leftConvex:!u(i-.05,r+.05),rightConvex:!u(o+.05,r+.05),parapet:f,hidden:p,footing:m,panels:h})}}return{lead:a,top:n,rects:o,edges:l}}var aj=class{mass;obstacles=[];constructor(e,t,n=1.5){this.mass=e;let{lead:r,top:i}=e,a=(e,t,n,i,a)=>{let o=EA(r,e,t),s=a-r.yaw;this.obstacles.push({...o,hw:n/2,hd:i/2,cos:Math.cos(s),sin:Math.sin(s)})};for(let e of t.pieces){let t=e.kind!==`building`&&e.y<i+.4&&e.y+e.h>i-.02,n=e.kind===`building`&&e.y+e.h>i;(t||n)&&a(e.x,e.z,e.w,e.d,e.yaw)}for(let e=1;e<t.path.length;e++){let[r,o]=[t.path[e-1],t.path[e]];if(Math.min(r.y,o.y)>i+1.5||Math.max(r.y,o.y)<i-1.5)continue;let s=Math.hypot(o.x-r.x,o.z-r.z);a((r.x+o.x)/2,(r.z+o.z)/2,n*2,s,Math.atan2(r.x-o.x,r.z-o.z))}}isFree(e,t,n,r,i=.15){let a=n/2+i,o=r/2+i;return[[-a,-o],[a,-o],[a,o],[-a,o]].every(([n,r])=>this.mass.rects.some(i=>e+n>=i.x0&&e+n<=i.x1&&t+r>=i.z0&&t+r<=i.z1))&&!this.obstacles.some(n=>cj(n,e,t,a,o))}take(e,t,n,r,i=.15){return this.isFree(e,t,n,r,i)?(this.obstacles.push({x:e,z:t,hw:n/2,hd:r/2,cos:1,sin:0}),!0):!1}};function oj(e,t,n,r,i=.05){return e.pieces.find(e=>{let a=e.y+e.h;if(e.kind!==`building`&&e.kind!==`ledge`||a>r+.05||a<r-i)return!1;let o=EA(e,t,n);return Math.abs(o.x)<=e.w/2&&Math.abs(o.z)<=e.d/2})}function sj(e,t,n){let r=(n.x0+n.x1)/2,i=(n.z0+n.z1)/2;return!e.pieces.some(e=>{if(e.kind!==`building`||e===t)return!1;let a=e.yaw-t.yaw;return cj({...EA(t,e.x,e.z),hw:e.w/2,hd:e.d/2,cos:Math.cos(a),sin:Math.sin(a)},r,i,(n.x1-n.x0)/2,(n.z1-n.z0)/2)})}function cj(e,t,n,r,i){let a=e.x-t,o=e.z-n,s=Math.abs(e.cos),c=Math.abs(e.sin);if(Math.abs(a)>r+e.hw*s+e.hd*c||Math.abs(o)>i+e.hw*c+e.hd*s)return!1;let l=a*e.cos-o*e.sin,u=a*e.sin+o*e.cos;return Math.abs(l)>e.hw+r*s+i*c?!1:Math.abs(u)<=e.hd+r*c+i*s}function lj(e,t,n,r,i,a){let{strips:o}=e;e.box(o.plain,t,0,n,r-.16,.12,a-.16,{color:Z.dark,skip:`tb`}),e.box(o.louvre,t,.12,n,r,i-.24,a,{color:0xdde3e7,low:.75,skip:`tb`,rows:1}),e.box(o.plain,t,i-.12,n,r+.05,.12,a+.05,{color:Z.white});let s=Math.max(1,Math.round(Math.max(r,a)/1.2));for(let o=0;o<s;o++){let c=((o+.5)/s-.5)*Math.max(r,a),[l,u]=r>=a?[t+c,n]:[t,n+c];uj(e,l,i,u,Math.min(r,a)*.36,.09,Z.dark)}e.contactRing(t,.01,n,r,a,.5,.7)}function uj(e,t,n,r,i,a,o,s=o){let{strips:c}=e;e.pipe(c.plain,[[t,n,r],[t,n+a,r]],i,{color:o,sides:12});let l=Array.from({length:12},(e,o)=>{let s=o/12*Math.PI*2;return[t+Math.cos(s)*i,n+a,r-Math.sin(s)*i]});e.polygon(c.plain,l,s)}function dj(e,t,n,r,i=.12){let{strips:a}=e;e.pipe(a.metal,[[t,0,n],[t,r,n]],i,{color:Z.steel}),uj(e,t,r+.06,n,i*1.9,.07,Z.white),e.pipe(a.metal,[[t,0,n],[t,.06,n]],i*2,{color:Z.dark})}function fj(e,t,n,r,i){let{strips:a}=e,[o,s]=i?[r,.8]:[.8,r];e.box(a.metal,t,.35,n,o,.62,s,{color:0xdbe1e5,low:.8});let c=Math.max(2,Math.round(r/1.6));for(let o=0;o<=c;o++){let s=(o/c-.5)*(r-.02),[l,u]=i?[t+s,n]:[t,n+s],[d,f]=i?[.06,.9]:[.9,.06];e.box(a.metal,l,o%2?.3:0,u,d,o%2?.72:1.02,f,{color:Z.steel,skip:`b`})}e.contactRing(t,.01,n,o,s,.45,.6)}function pj(e,t,n,r){let{strips:i}=e,a=Math.max(1,Math.round(t/1.6));for(let o=0;o<=a;o++){let s=(o/a-.5)*(t-.06);e.box(i.metal,s,0,0,.06,n-.03,.06,{color:r,low:.7,skip:`tb`}),e.box(i.metal,s,0,0,.18,.02,.18,{color:Z.steel,skip:`b`})}for(let[a,o]of[[n-.035,.035],[n*.55,.022]])e.pipe(i.metal,[[-t/2,a,0],[t/2,a,0]],o,{color:r});e.box(i.metal,0,.02,0,t,.1,.02,{color:r,skip:`b`})}function mj(e,t,n,r){let{strips:i}=e;e.pipe(i.metal,[[t,0,n],[t,r,n]],.06,{color:Z.shade,sides:6});for(let[a,o]of[[.62,.9],[.74,.65],[.86,.4]])e.pipe(i.metal,[[t-o,r*a,n],[t+o,r*a,n]],.025,{color:Z.steel,sides:5});uj(e,t,r,n,.09,.16,J.orange)}var hj=.03;function gj(e,t,n){let{roof:r}=e.context.materials,i=Math.cos(e.yaw),a=Math.sin(e.yaw);for(let o of t){let t=e.world(o.x0,o.z1),s=t.x*i-t.z*a,c=-(t.x*a+t.z*i),[l,u]=[o.x1-o.x0,o.z1-o.z0];e.mapped(r,[o.x0,n,o.z1],[l,0,0],[0,0,-u],[s,c],[s+l,c+u])}}function _j(e,t){let n=t.top+.004;for(let r of t.edges){let t=e.at(r.x,0,r.z,r.turn),i=r.length/2;r.parapet?t.contact([-i,n,-.36],[r.length,0,0],[0,0,-.75],.75):r.hidden&&r.length>1&&t.contact([-i,n,0],[r.length,0,0],[0,0,-1],.85)}}function vj(e,t,n){let{strips:r}=e,i=e.at(0,t.top,0),a=new aj(t,n),o=u(t.lead.variant*977+Math.round(t.top*10)+t.lead.section*31),s=t.edges.filter(e=>e.parapet);s.forEach((e,t)=>{let n=e.length-2.4;if(n<4||e.side!==`e`&&e.side!==`w`)return;let a=i.at(e.x,0,e.z,e.turn),o=-.56;if(t%2==0){a.box(r.cables,0,0,o,n,hj,.24,{skip:`b`,top:r.cables,color:Z.white});for(let e of[-1,1])a.box(r.plate,e*n/2,0,o,.5,.036,.42,{color:Z.shade,skip:`b`,top:r.plate})}});for(let e of s){let t=i.at(e.x,0,e.z,e.turn),n=Math.max(1,Math.round(e.length/14));for(let i=0;i<n;i++){let s=((i+.5)/n-.5)*e.length+(o()-.5)*2,c=yj(e,s,1.3599999999999999);if(!a.take(c.x,c.z,.9,.9,.05))continue;let l=t.at(s,0,-.36-1);l.contactRing(0,.004,0,.62,.62,.7,.28),l.box(r.metal,0,0,0,.62,.014,.62,{color:Z.steel,skip:`b`}),l.box(r.plain,0,0,0,.42,hj,.42,{color:Z.dark,skip:`b`,top:r.grate,topColor:0x9aa6b1})}}for(let e of t.rects){let[t,n]=[e.x1-e.x0,e.z1-e.z0],s=Math.round(t*n/26),c=()=>({x:e.x0+1+o()*(t-2),z:e.z0+1+o()*(n-2)}),l=e.x0+(o()<.5?.24:.76)*t;for(let t=e.z0+1.2;t<e.z1-1.2;t+=1.1)o()<.12||!a.take(l,t,.72,1,.02)||i.box(r.plain,l,0,t,.72,.02,1,{color:0xbcc6ce,skip:`b`,top:r.mat,topColor:0xd3dadf});let u=0,d=0;for(let e=0;e<s;e++){let{x:e,z:t}=c(),n=o();if(n<.25&&u<2&&a.take(e,t,1.1,1.1,.3))u++,bj(i.at(e,0,t,o()<.5?0:Math.PI/2));else if(n<.6&&d<4&&a.take(e,t,.5,.5,.2))d++,i.box(r.metal,e,0,t,.36,.018,.36,{color:Z.steel,skip:`b`}),i.box(r.plain,e,0,t,.16,hj,.16,{color:Z.dark,skip:`b`});else if(n>=.6){let[n,s]=[1+o()*1.4,.7+o()*1.1];a.take(e,t,n,s,.1)&&i.box(r.plain,e,0,t,n,.006,s,{color:o()<.5?Z.white:0xe9edf0,skip:`b`})}}}}function yj(e,t,n){let r=Math.cos(e.turn),i=Math.sin(e.turn);return{x:e.x+t*r-n*i,z:e.z-t*i-n*r}}function bj(e){let{strips:t}=e;e.box(t.metal,0,0,0,1.1,.016,1.1,{color:Z.steel,skip:`b`}),e.box(t.plate,0,0,0,.94,hj,.94,{color:Z.shade,skip:`b`,top:t.plate,topColor:0xc7d0d7}),e.box(t.plain,0,0,.34,.2,.034,.07,{color:Z.dark,skip:`b`});for(let n of[-.3,.3])e.box(t.metal,n,0,-.47,.14,.034,.08,{color:Z.dark,skip:`b`});e.contactRing(0,.004,0,1.1,1.1,.25,.3)}function xj(e,t,n,r,i){let{strips:a}=e,o=e.at(0,n,0),s=u(r),[c,l]=[t.x1-t.x0,t.z1-t.z0],[d,f]=[(t.x0+t.x1)/2,(t.z0+t.z1)/2],[p,m,h]=[c*.42,l*.36,i.tower?3.4:2.6],[g,_]=[d+(s()-.5)*c*.2,f-l*.18];o.box(a.cassette,g,0,_,p,h,m,{color:Z.wall,low:.86,skip:`tb`,rows:3}),o.box(a.louvre,g,.5,_,p*.6,h-1.1,m+.3,{color:Z.shade,skip:`ewtb`}),o.box(a.plain,g,h-.45,_,p+.2,.22,m+.2,{color:i.accent,skip:`tb`}),o.box(a.plain,g,h,_,p+.3,.16,m+.3,{color:Z.white}),o.contactRing(g,.006,_,p,m,.8,.8);let v=Math.max(2,Math.floor((c-2)/2.4));for(let e=0;e<v;e++)s()<.18||lj(o,t.x0+1.6+e*(c-3.2)/Math.max(1,v-1),f+l*.2,1.5,1.1+s()*.5,1.1);fj(o,d,f+l*.36,c*.55,!0);for(let e=0;e<5;e++)dj(o,t.x0+1+s()*(c-2),t.z0+.8+s()*l*.1,.6+s()*.7);if(i.tower&&mj(o.at(g,h+.16,_),p*.3,0,6),i.sign!==void 0){let e=o.signs[i.sign%o.signs.length],n=Math.min(c-2,7.5),r=n/e.aspect,s=t.z1-1.4;bA(o,e,d,1.1,s,n,r);for(let e of[-.4,0,.4])o.beam(a.metal,[d+e*n,0,s-.05],[d+e*n,1.1+r,s-.05],.12,.12,{color:Z.dark}),o.beam(a.metal,[d+e*n,0,s-1.6],[d+e*n,1.1+r*.8,s-.1],.1,.1,{color:Z.dark})}o.box(a.mat,d,0,f+l*.04,c*.7,.03,.8,{color:J.paleGray,skip:`b`,top:a.mat})}var Sj=2048,Cj=256,wj=6,Tj=[704,512,832],Ej=(e,t)=>{for(let n=0,r=0;n<Sj;n+=e,r++)t(n,r)},eM={plain:{px:64,module:0,tile:!1,roughness:.66,metalness:0,paint(e,t,n){e.fillStyle=W(.975),e.fillRect(0,0,Sj,t),eb(e,Sj,t,n,260,.55,.05)}},concrete:{px:192,module:2,tile:!0,roughness:.9,metalness:0,paint(e,t,n){e.fillStyle=W(.945),e.fillRect(0,0,Sj,t),eb(e,Sj,t,n,5200,.45,.13);for(let r=0;r<70;r++){let r=t*(.25+n()*.7),i=e.createLinearGradient(0,0,0,r);i.addColorStop(0,W(.45,.07)),i.addColorStop(1,W(.45,0)),e.fillStyle=i,e.fillRect(n()*Sj,0,3+n()*14,r)}Ej(512,n=>{e.fillStyle=W(.35,.5),e.fillRect(n,0,3,t),e.fillStyle=W(1,.5),e.fillRect(n+3,0,2,t)})}},cassette:{px:192,module:1,tile:!0,roughness:.48,metalness:.08,paint(e,t,n){Ej(256,r=>{e.fillStyle=W(.93+n()*.05),e.fillRect(r,0,256,t);let i=e.createLinearGradient(0,0,0,t);i.addColorStop(0,W(1,.3)),i.addColorStop(1,W(.4,.1)),e.fillStyle=i,e.fillRect(r,0,256,t),e.fillStyle=W(.12,.72),e.fillRect(r,0,5,t),e.fillRect(r,t-5,256,5),e.fillStyle=W(1,.6),e.fillRect(r+5,0,2,t-5),e.fillRect(r+5,0,251,2)})}},ribbed:{px:96,module:.125,tile:!1,roughness:.5,metalness:.1,paint(e,t){Ej(32,n=>{let r=e.createLinearGradient(n,0,n+32,0);r.addColorStop(0,W(.99)),r.addColorStop(.45,W(.96)),r.addColorStop(.55,W(.62)),r.addColorStop(.9,W(.72)),r.addColorStop(1,W(.99)),e.fillStyle=r,e.fillRect(n,0,32,t)})}},louvre:{px:160,module:0,tile:!0,roughness:.5,metalness:.15,paint(e,t){let n=t/8;for(let t=0;t<8;t++){let r=e.createLinearGradient(0,t*n,0,(t+1)*n);r.addColorStop(0,W(.98)),r.addColorStop(.5,W(.78)),r.addColorStop(.56,W(.2)),r.addColorStop(1,W(.1)),e.fillStyle=r,e.fillRect(0,t*n,Sj,n)}}},grate:{px:256,module:1,tile:!0,roughness:.6,metalness:.25,paint(e,t,n){e.fillStyle=`#7f8c98`,e.fillRect(0,0,Sj,t),Ej(64,r=>{for(let i=0;i<t;i+=64){e.fillStyle=W(.7+n()*.1),e.fillRect(r+7,i+7,50,50),e.fillStyle=`rgba(52,64,76,0.55)`;for(let t=0;t<5;t++)e.fillRect(r+7+t*10+7,i+7,3,50),e.fillRect(r+7,i+7+t*10+7,50,3);e.fillStyle=`#2c3640`,e.fillRect(r,i,64,7),e.fillRect(r,i+57,64,7),e.fillRect(r,i,7,64),e.fillRect(r+57,i,7,64)}})}},mat:{px:128,module:1,tile:!0,roughness:.92,metalness:0,paint(e,t,n){Ej(256,r=>{e.fillStyle=W(.82+n()*.05),e.fillRect(r,0,256,t),e.fillStyle=W(.55,.5);for(let n=13;n<248;n+=14)for(let i=11;i<t-8;i+=14)e.fillRect(r+n,i,7,7);e.fillStyle=W(.3,.55),e.fillRect(r,0,5,t),e.fillRect(r,t-4,256,4)})}},plate:{px:96,module:0,tile:!0,roughness:.4,metalness:.5,paint(e,t){e.fillStyle=W(.84),e.fillRect(0,0,Sj,t),e.lineWidth=3;for(let n=0;n<t;n+=16)Ej(16,(t,r)=>{let i=(r+n/16)%2==0;e.strokeStyle=W(1,.8),e.beginPath(),e.moveTo(t+(i?3:12),n+3),e.lineTo(t+(i?12:3),n+12),e.stroke(),e.strokeStyle=W(.35,.45),e.beginPath(),e.moveTo(t+(i?5:14),n+4),e.lineTo(t+(i?14:5),n+13),e.stroke()})}},glazing:{px:224,module:1,tile:!1,roughness:.14,metalness:.55,paint(e,t,n){Ej(256,r=>{let i=e.createLinearGradient(0,0,0,t);i.addColorStop(0,`#22303d`),i.addColorStop(.55,`#3f566b`),i.addColorStop(1,`#2b3b4a`),e.fillStyle=i,e.fillRect(r,0,256,t),e.fillStyle=W(.85,.16+n()*.2),e.fillRect(r,0,256,t*n()*.6),e.fillStyle=`#e4e8ea`,e.fillRect(r,0,11,t),e.fillRect(r+245,0,11,t),e.fillRect(r,0,256,7),e.fillRect(r,t-9,256,9),e.fillStyle=`rgba(12,20,30,0.5)`,e.fillRect(r+11,7,234,4),e.fillRect(r+11,7,4,t-16)})}},glass:{px:48,module:0,tile:!1,roughness:.1,metalness:.8,paint(e,t){e.fillStyle=`#5d88a8`,e.fillRect(0,0,Sj,t)}},metal:{px:64,module:0,tile:!1,roughness:.4,metalness:.6,paint(e,t,n){e.fillStyle=W(.9),e.fillRect(0,0,Sj,t);for(let r=0;r<90;r++)e.fillStyle=W(n(),.05),e.fillRect(0,n()*t,Sj,1+n())}},cables:{px:64,module:0,tile:!1,roughness:.6,metalness:.1,paint(e,t){e.fillStyle=W(.36),e.fillRect(0,0,Sj,t),[`#e9ecee`,`#8e99a4`,`#e9ecee`,`#3a444f`,`#c4ccd2`].forEach((t,n)=>{let r=7+n*10.5;e.fillStyle=t,e.fillRect(0,r,Sj,8),e.fillStyle=W(1,.35),e.fillRect(0,r+1,Sj,2)}),Ej(256,n=>{e.fillStyle=W(.7),e.fillRect(n,0,12,t)})}}};function tM(e,t,n){let r=(n,r,i,a,o,s=`left`)=>{e.fillStyle=o,e.font=`700 ${a}px "Helvetica Neue", Arial, sans-serif`,e.textAlign=s,e.textBaseline=`alphabetic`,e.fillText(n,r,t+i)},i=(n,r,i,a,o=0,s=Math.PI*2)=>{e.fillStyle=a,e.beginPath(),e.moveTo(n,t+r),e.arc(n,t+r,i,o,s),e.fill()},[a,o,s]=Tj,c=(r,i,a,o)=>{e.save(),e.beginPath(),e.rect(r,t,i,n),e.clip(),e.fillStyle=a,e.fillRect(r,t,i,n),o(),e.restore()};c(0,a,`#f6b81c`,()=>{i(a*.5,n*.98,n*.62,`#f8f7f2`,Math.PI,Math.PI*2);for(let r=0;r<9;r++){let i=Math.PI+(r+.5)*Math.PI/9;e.strokeStyle=`#f8f7f2`,e.lineWidth=12,e.beginPath(),e.moveTo(a*.5+Math.cos(i)*n*.7,t+n*.98+Math.sin(i)*n*.7),e.lineTo(a*.5+Math.cos(i)*n*.88,t+n*.98+Math.sin(i)*n*.88),e.stroke()}r(`12:00`,a*.5,n*.86,n*.26,`#262d36`,`center`)}),c(a,o,`#1f6fd6`,()=>{for(let e=0;e<4;e++)for(let t=-1;t<5;t++)i(a+(t+(e%2?.5:0))*128+64,n*(.3+e*.24),58,e%2?`#8fc4f5`:`#f7f7f4`,Math.PI,Math.PI*2)}),c(a+o,s,`#18a7a0`,()=>{let c=a+o;i(c,n,n*.72,`#f7f7f4`,-Math.PI/2,0),i(c,n,n*.44,`#0d6f73`,-Math.PI/2,0),e.fillStyle=`#f7f7f4`;for(let r=0;r<4;r++)e.fillRect(c+s*.58,t+n*(.16+r*.1),s*(.34-r*.06),n*.045);r(`NORTH 4`,c+s*.92,n*.84,n*.2,`#f7f7f4`,`right`)})}function nM(e){let t=Object.keys(eM),n=t.reduce((e,t)=>e+eM[t].px,0),r=Sj-n,i=u(4711),a=e.track(E6(Sj,Sj,{x:1,y:1},1,e=>{let a=0;for(let n of t){let t=eM[n];e.save(),e.translate(0,a),e.beginPath(),e.rect(0,0,Sj,t.px),e.clip(),t.paint(e,t.px,i),e.restore(),a+=t.px}tM(e,n,r)})),o=e.track(E6(64,Sj/4,{x:1,y:1},1,e=>{let n=0,i=(t,r,i)=>{e.fillStyle=`rgb(255,${Math.round(r*255)},${Math.round(i*255)})`,e.fillRect(0,n/4,64,t/4),n+=t};for(let e of t)i(eM[e].px,eM[e].roughness,eM[e].metalness);i(r,.55,0)},!1)),s=e.standard({map:a,roughnessMap:o,metalnessMap:o,roughness:1,metalness:1}),c={},l=0;for(let e of t){let{px:t,module:n,tile:r}=eM[e],i=r?.5:wj;c[e]={material:s,v0:1-(l+t-i)/Sj,v1:1-(l+i)/Sj,height:t/Cj,module:n,tile:r},l+=t}let d=0;return{strips:c,signs:Tj.map(e=>{let t={u0:(d+2)/Sj,u1:(d+e-2)/Sj,v0:2/Sj,v1:1-(n+2)/Sj,aspect:e/r};return d+=e,t})}}var rM=new WeakMap;function iM(e){let t=rM.get(e);return t||rM.set(e,t=nM(e)),t}var Q={white:0xf3f5f5,light:0xdfe4e7,steel:0xc2cad1,mid:J.midGray,dark:J.darkGray,black:J.graphite},aM={full:0xffffff,frame:0xc4c4c4,deep:9079434,gap:3947580},oM=new WeakMap;function sM(e){let t=oM.get(e);return t||oM.set(e,t=cM(e)),t}function cM(t){let n=t.decal({color:J.white,emissive:J.white,emissiveIntensity:.12,roughness:.7}),r=t.track(E6(512,512,{x:1,y:1},3,(t,{w:n})=>{let r=n/2;t.fillStyle=`#000`,t.fillRect(0,0,n,n),t.strokeStyle=`#fff`;for(let n=1;n<=12;n++)t.lineWidth=n===12?12:4.5,t.beginPath(),t.arc(r,r,n/12*(r-8),0,e),t.stroke();for(let n=0;n<8;n++){let i=n/8*e+e/16;t.lineWidth=7,t.beginPath(),t.moveTo(r,r),t.lineTo(r+Math.cos(i)*(r-8),r+Math.sin(i)*(r-8)),t.stroke()}t.fillStyle=`#fff`,t.beginPath(),t.arc(r,r,r*.17,0,e),t.fill()},!1)),i=t.standard({alphaMap:r,transparent:!0,depthWrite:!1,roughness:.5});i.userData.flat=!0;let a=t.own(t.metal.clone());a.userData.flat=!0;let o=t.own(t.grille.clone());o.userData.flat=!0;let s=t.own(new ff({vertexColors:!0,blending:4,premultipliedAlpha:!0,transparent:!0,depthWrite:!1,fog:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));return s.userData.flat=!0,{sign:n,guard:i,steel:a,coil:o,contact:s}}var lM=new B,uM=new V(8362173),dM=new V,fM=new V,pM=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],mM=(e,t,n)=>[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n],hM=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],gM=e=>Math.hypot(e[0],e[1],e[2]),_M=(e,t)=>[e[0]*t,e[1]*t,e[2]*t],vM=e=>_M(e,1/(gM(e)||1)),yM=e=>`module`in e,bM=class e{context;art;buffers;x;y;z;yaw;strips;cos;sin;grain=0;constructor(e,t,n,r,i,a,o){this.context=e,this.art=t,this.buffers=n,this.x=r,this.y=i,this.z=a,this.yaw=o,this.strips=t.strips,this.cos=Math.cos(o),this.sin=Math.sin(o)}static on(t,n){return new e(t,iM(t.materials),new Map,n.x,n.y,n.z,n.yaw)}at(t,n,r,i=0){return new e(this.context,this.art,this.buffers,this.x+t*this.cos+r*this.sin,this.y+n,this.z-t*this.sin+r*this.cos,this.yaw+i)}get signs(){return this.art.signs}world(e,t){return{x:this.x+e*this.cos+t*this.sin,z:this.z-e*this.sin+t*this.cos}}buffer(e){let t=this.buffers.get(e);return t||this.buffers.set(e,t={positions:[],normals:[],uvs:[],colors:[],indices:[]}),t}vertex(e,t,n,r,i,a,o,s){e.positions.push(this.x+t[0]*this.cos+t[2]*this.sin,this.y+t[1],this.z-t[0]*this.sin+t[2]*this.cos),e.normals.push(n[0]*this.cos+n[2]*this.sin,n[1],-n[0]*this.sin+n[2]*this.cos),e.uvs.push(r,i),e.colors.push(a,o,s)}quad(e){let t=e.positions.length/3-4;e.indices.push(t,t+1,t+2,t,t+2,t+3)}face(e,t,n,r,i={}){let a=vM(hM(n,r)),o=gM(n),s=gM(r),c=i.low??1,l=i.high??1;dM.set(i.color??0xffffff).multiplyScalar(c),fM.set(i.highColor??i.color??0xffffff).multiplyScalar(l);let u=1,d=0,f=o,p=0,m=s,h;if(yM(e)){if(h=this.buffer(e.material),e.module>0){let t=Math.max(1,Math.round(o/e.module));d=Math.floor(this.grain)*e.module/8,f=d+t*e.module/8}else d=this.grain/8,f=d+o/8;this.grain=(this.grain+1.618)%8,e.tile&&(u=i.rows??Math.max(1,Math.round(s/e.height))),p=e.v0,m=e.v1}else h=this.buffer(e);let g=(e,i,o,s)=>{let c=(e,t)=>e+(t-e)*i,l=mM(mM(t,n,e),r,i);this.vertex(h,l,a,o,s,c(dM.r,fM.r),c(dM.g,fM.g),c(dM.b,fM.b))};for(let e=0;e<u;e++){let t=e/u,n=(e+1)/u;g(0,t,d,p),g(1,t,f,p),g(1,n,f,m),g(0,n,d,m),this.quad(h)}return this}mapped(e,t,n,r,i,a,o={}){let s=vM(hM(n,r)),c=this.buffer(e),l=o.low??1,u=o.high??1;dM.set(o.color??0xffffff);let{r:d,g:f,b:p}=dM,[m,h,g,_]=[t,mM(t,n,1),mM(mM(t,n,1),r,1),mM(t,r,1)];return this.vertex(c,m,s,i[0],i[1],d*l,f*l,p*l),this.vertex(c,h,s,a[0],i[1],d*l,f*l,p*l),this.vertex(c,g,s,a[0],a[1],d*u,f*u,p*u),this.vertex(c,_,s,i[0],a[1],d*u,f*u,p*u),this.quad(c),this}polygon(e,t,n){let r=vM(hM(pM(t[1],t[0]),pM(t[2],t[0]))),i=this.buffer(e.material);dM.set(n);let a=i.positions.length/3;for(let n of t)this.vertex(i,n,r,0,(e.v0+e.v1)/2,dM.r,dM.g,dM.b);for(let e=2;e<t.length;e++)i.indices.push(a,a+e-1,a+e);return this}sign(e,t,n,r,i=0xffffff){return this.mapped(this.strips.plain.material,t,n,r,[e.u0,e.v0],[e.u1,e.v1],{color:i})}box(e,t,n,r,i,a,o,s={}){let{skip:c=``,top:l,topColor:u,...d}=s,[f,p,m,h]=[t-i/2,t+i/2,r-o/2,r+o/2],g={color:d.color,low:d.high,high:d.high},_=t=>yM(e)&&e.module>t*2?this.strips.plain:e;c.includes(`s`)||this.face(_(i),[f,n,h],[i,0,0],[0,a,0],d),c.includes(`n`)||this.face(_(i),[p,n,m],[-i,0,0],[0,a,0],d),c.includes(`e`)||this.face(_(o),[p,n,h],[0,0,-o],[0,a,0],d),c.includes(`w`)||this.face(_(o),[f,n,m],[0,0,o],[0,a,0],d);let v=yM(e)?this.strips.plain:e;return c.includes(`t`)||this.face(l??v,[f,n+a,h],[i,0,0],[0,0,-o],{...g,color:u??d.color}),c.includes(`b`)||this.face(v,[f,n,m],[i,0,0],[0,0,o],{...g,low:d.low,high:d.low}),this}beam(e,t,n,r,i,a={}){let o=pM(n,t),s=vM(o),c=_M(vM(hM(s,Math.abs(s[1])>.98?[0,0,-1]:[0,1,0])),r),l=_M(vM(hM(c,s)),i),u=(e,n)=>mM(mM(t,c,e/2),l,n/2);return this.face(e,u(1,-1),o,l,a),this.face(e,mM(u(-1,-1),o,1),_M(o,-1),l,a),this.face(e,u(1,1),o,_M(c,-1),a),this.face(e,u(-1,-1),o,c,a),a.ends&&(this.face(e,u(-1,-1),c,l,a),this.face(e,mM(u(1,-1),o,1),_M(c,-1),l,a)),this}pipe(e,t,n,r={}){let i=r.sides??8,a=this.buffer(yM(e)?e.material:e),o=yM(e)?(e.v0+e.v1)/2:0;dM.set(r.color??0xffffff);let{r:s,g:c,b:l}=dM,u=vM(pM(t[1],t[0])),d=vM(hM(u,Math.abs(u[1])>.9?[0,0,1]:[0,1,0])),f=a.positions.length/3;t.forEach((e,r)=>{let f=r>0?vM(pM(e,t[r-1])):u,p=r<t.length-1?vM(pM(t[r+1],e)):f,m=vM([f[0]+p[0],f[1]+p[1],f[2]+p[2]]),h=vM(hM(d,m));d=vM(hM(m,h));let g=1/Math.max(.5,f[0]*m[0]+f[1]*m[1]+f[2]*m[2]);for(let t=0;t<=i;t++){let r=t/i*Math.PI*2,u=mM(_M(d,Math.cos(r)),h,Math.sin(r));this.vertex(a,mM(e,u,n*g),u,t/i,o,s,c,l)}});let p=i+1;for(let e=0;e<t.length-1;e++)for(let t=0;t<i;t++){let n=f+e*p+t;a.indices.push(n,n+p,n+p+1,n,n+p+1,n+1)}return this}contact(e,t,n,r,i=0,a=i){let o=this.buffer(sM(this.context.materials).contact),s=vM(hM(t,n)),c=vM(t),l=[[0,1],[.32,.42],[1,0]],u=(r,o)=>mM(mM(mM(e,t,o),n,r),c,(o?-a:i)*r),d=(e,t)=>1+(e-1)*t*r;for(let e=0;e<2;e++){let[t,n]=l[e],[r,i]=l[e+1];for(let[e,a,c]of[[t,0,n],[t,1,n],[r,1,i],[r,0,i]])this.vertex(o,u(e,a),s,0,0,d(uM.r,c),d(uM.g,c),d(uM.b,c));this.quad(o)}return this}shadeBelow(e,t,n,r,i,a){return this.contact([t,n,r],[e-t,0,0],[0,-i,0],a)}contactRing(e,t,n,r,i,a,o,s=``){let[c,l]=[r/2,i/2];return s.includes(`s`)||this.contact([e+c,t,n+l],[-r,0,0],[0,0,a],o,-a),s.includes(`n`)||this.contact([e-c,t,n-l],[r,0,0],[0,0,-a],o,-a),s.includes(`e`)||this.contact([e+c,t,n-l],[0,0,i],[a,0,0],o,-a),s.includes(`w`)||this.contact([e-c,t,n+l],[0,0,-i],[-a,0,0],o,-a),this}commit(){for(let[e,t]of this.buffers){let n=new Ed;n.setAttribute(`position`,new H(t.positions,3)),n.setAttribute(`normal`,new H(t.normals,3)),n.setAttribute(`uv`,new H(t.uvs,2)),n.setAttribute(`color`,new H(t.colors,3)),n.setIndex(t.indices),this.context.batch.add(e,n,lM),n.dispose()}this.buffers.clear()}},xM=8,SM=32,CM=5.2,wM=18,TM={color:Z.white},EM=(e,t)=>{let{level:n}=t,r=ij(e,n);if(!r)return;let i=bM.on(t,{...e,y:0}),a=e.facade??`ribbon`,o=a9(e.accent),s=r.edges.some(e=>e.footing!==null);if(r.edges.forEach((t,c)=>{let l=i.at(t.x,0,t.z,t.turn);if(t.hidden){{let e=l,n=t.length,i=r.top;e.face(e.strips.plain,[-n/2,0,0],[n,0,0],[0,i,0],{color:Z.shade})}return}let u=new yA({...t,sketch:l,height:r.top,style:a,accent:o,shallow:s,seed:e.section*100+e.variant*10+c});nN(u,t,a,e.variant),u.draw(),t.side===`s`&&iN(l,r,t,a,o,n)}),gj(i,r.rects,r.top),_j(i,r),tN(r,n))vj(i,r,n);else{let t=!n.path.some(e=>e.y>r.top),a=t&&e.accent===`orange`?1:void 0;xj(i,eN(r,n),r.top,e.variant+17,{accent:o,tower:t,sign:a})}i.commit()};function eN(e,t){let n=e.rects[0],r=t.pieces.filter(t=>t.kind===`post`&&Math.abs(t.y-e.top)<.01).map(t=>ej(e.lead,t)).filter(e=>e.x1>n.x0&&e.x0<n.x1&&e.z1>n.z0&&e.z0<n.z1);if(r.length===0)return n;let i=Math.min(...r.map(e=>e.x0)),a=Math.max(...r.map(e=>e.x1));return i-n.x0>n.x1-a?{...n,x1:i-.4}:{...n,x0:a+.4}}function tN(e,t){let n=Math.hypot(e.lead.w,e.lead.d);return t.path.some(t=>Math.abs(t.y-e.top)<xM*.5&&Math.hypot(t.x-e.lead.x,t.z-e.lead.z)<n)}function nN(e,t,n,r){let{bays:i,rows:a,random:o}=e;if(i===0)return;let s=i-1,c=-(t.length/2)+.24;if(t.side===`s`){switch(n){case`ribbon`:e.loggia(0,i,0),e.shaft(r%2?s:0,2,a),e.balconies(r%2?0:s,3,11,!1);break;case`grid`:e.loggia(r%2?0:i-3,r%2?3:i,0),rN(e,.24,1,12),e.downpipe(c);break;case`panel`:e.loggia(0,i,0),e.signboard(0,e.lineY(1)-1.1,i>3?6:4.6,r),e.balconies(0,1,11,!0),e.balconies(s,1,11,!0);break;case`curtainDark`:for(let t=0;t<i;t++)e.infill(t,1);e.shaft(r%2?0:s,2,a,TM);break;case`curtainBlue`:e.shaft(0,0,a,TM);for(let t=1;t<i;t++)e.infill(t,0);rN(e,.1,1,14)}return}let l=n===`grid`||n===`panel`||n===`ribbon`;if(l&&t.length>6&&e.downpipe(c),t.side!==`n`){let s=Math.floor(o()*i);e.shaft(s,+(n===`panel`),a,r%3==0?TM:e.accent),t.length>14&&e.signboard((o()-.5)*(t.length-10),e.lineY(2)-.6,6.4,r+1),n!==`curtainBlue`&&e.riser(e.bayX(Math.floor(o()*i)),0,5+Math.floor(o()*6))}if(l){if(i>3){let t=Math.floor(o()*(i-2));e.loggia(t,t+2,1)}e.splitUnits(Math.round(i*1.6),1,10)}}function rN(e,t,n,r){for(let i=n;i<Math.min(r,e.rows);i++)for(let n=0;n<e.bays;n++)e.random()<t&&e.infill(n,i)}function iN(e,t,n,r,i,a){let{lead:o}=t;if(n.footing||n.length<10)return;let s=n.length-3,c=(e,t)=>({x0:n.x-s/2,x1:n.x+s/2,z0:n.z+e,z1:n.z+t});if(!sj(a,o,c(.6,8.2))||sj(a,o,c(.6,wM)))return;let l=t.top-SM-o.variant%3*3.5,u={height:l,style:r,accent:i,parapet:!1,footing:null,shallow:!1,panels:[],leftConvex:!0,rightConvex:!0},d=o.section*700+o.variant;new yA({...u,sketch:e.at(0,0,CM),length:s,seed:d}).draw(),new yA({...u,sketch:e.at(s/2,0,CM/2,Math.PI/2),length:CM,seed:d,rightConvex:!1}).draw(),new yA({...u,sketch:e.at(-s/2,0,CM/2,-Math.PI/2),length:CM,seed:d,leftConvex:!1}).draw();let f={x0:-s/2,x1:s/2,z0:0,z1:CM};gj(e,[f],l),e.contact([-s/2,l+.01,0],[s,0,0],[0,0,1.2],.8),xj(e,f,l,d,{accent:i})}var aN=Math.PI/2,oN=.03,sN={height:.075,outside:.07,inside:.03,joint:2.5},cN=(e,t)=>{let{level:n}=t,r=e.w>=e.d,i=oj(n,e.x,e.z,e.y);if(!i)return;let a=EA(i,e.x,e.z),o=r?a.z>0?0:Math.PI:a.x>0?aN:-aN,s=r?e.d:e.w,c=r?e.w:e.d,l=bM.on(t,{...e,yaw:e.yaw+o}),u={...e,yaw:e.yaw+o,w:c,d:s},[d,f]=[-c/2,c/2],p=[`corner`,`corner`];for(let t of n.pieces){if(t===e||t.kind!==`parapet`&&t.kind!==`ledge`||t.y!==e.y)continue;let n=Math.round((t.yaw-u.yaw)/aN),i=EA(u,t.x,t.z),[a,o]=n%2==0?[t.w/2,t.d/2]:[t.d/2,t.w/2];if(Math.abs(i.z)>o+s/2+.01)continue;let[c,l]=[i.x-a,i.x+a];c<d+.05&&l>d-.05&&l<f&&([d,p[0]]=[Math.max(d,l),r?`corner`:`butt`]),l>f-.05&&c<f+.05&&c>d&&([f,p[1]]=[Math.min(f,c),r?`corner`:`butt`])}lN(l,d,f,e.h,s,p),l.commit()};function lN(e,t,n,r,i,a){let{strips:o}=e,s=r-sN.height,[c,l,u]=[(t+n)/2,n-t,i/2],d=`${a[0]===`butt`?`w`:``}${a[1]===`butt`?`e`:``}`;e.box(o.plain,c,0,0,l,s,i,{color:Z.wall,low:.72,skip:`tbs${d}`}),e.face(o.concrete,[t,0,u],[l,0,0],[0,s,0],{color:Z.white,high:.86}),e.box(o.metal,c,.3,-u-.006,l,.035,.012,{color:Z.steel,skip:`s`}),e.contact([t,s,-u-.008],[l,0,0],[0,-.16,0],.8),e.shadeBelow(t,n,s,u+.004,.2,.8);let f=e=>e===`butt`?-sN.inside:sN.outside,[p,m]=[t-f(a[0]),n+f(a[1])],h=i+sN.outside+sN.inside,g=(sN.outside-sN.inside)/2;e.box(o.metal,(p+m)/2,s,g,m-p,sN.height,h,{color:0xe4e9ed,low:.8,skip:d,top:o.plain,topColor:0xe9edf0});let _=Math.max(1,Math.round((m-p)/sN.joint));for(let t=1;t<_;t++){let n=p+(m-p)*t/_;e.box(o.metal,n,s-.008,g,.1,sN.height+.014,h+.016,{color:Z.shade,skip:`b`})}}var uN=(e,t)=>{let n=bM.on(t,e),{strips:r}=n,{w:i,h:a,d:o}=e,s=a9(e.accent),c=a-.2,l=n=>t.level.pieces.some(t=>{let[r,i]=[t.x-e.x,t.z-e.z],a=r*Math.sin(e.yaw)+i*Math.cos(e.yaw);return t.kind===`door`&&t.y===e.y&&Math.hypot(r,i)<o&&a*n>0});n.box(r.cassette,0,0,0,i,c,o,{color:Z.white,low:.8,skip:`tb`,rows:3}),n.box(r.plain,0,c,0,i+.28,.13,o+.28,{color:Z.white,low:.7}),n.box(r.metal,0,a-.07,0,i+.34,.05,o+.34,{color:Z.steel}),gj(n,[{x0:-i/2,x1:i/2,z0:-o/2,z1:o/2}],a-.015),[{turn:0,width:i,out:o/2},{turn:aN,width:o,out:i/2},{turn:Math.PI,width:i,out:o/2},{turn:-aN,width:o,out:i/2}].forEach(({turn:e,width:t,out:i},a)=>{let o=n.at(i*Math.sin(e),0,i*Math.cos(e),e);o.box(r.plain,0,0,.01,t+.02,.2,.02,{color:Z.dark,low:.7,skip:`nb`});for(let e of[-1,1])o.box(r.metal,e*(t/2-.05),.2,.01,.1,c-.2,.02,{color:Z.shade,low:.8,skip:`ntb`});if(o.shadeBelow(-t/2,t/2,c,.04,.45,.7),a%2==1)o.box(r.cassette,0,.42,.01,t-.7,c-.85,.02,{...gA(s,o.yaw),skip:`n`,rows:2}),o.box(r.louvre,t*.2,c-1.1,.02,t*.28,.5,oN,{color:Z.steel,skip:`n`,rows:1});else if(a===0){let e=l(1),n=e?0:-t*.16;e||fN(o.at(n,0,0),r.plain,9411237,1.05,2.1,.05),o.box(r.louvre,t*(e?.32:.24),.9,.015,t*(e?.2:.3),1.1,oN,{color:Z.shade,skip:`n`,rows:2}),o.box(r.plain,t*(e?.32:.24),.42,.012,.4,.3,.024,{color:s,skip:`n`}),dN(o.at(n,2.34,0))}else o.box(r.plain,0,c-.42,.01,t-.2,.18,.02,{...gA(s,o.yaw),skip:`n`}),l(-1)?(dN(o.at(0,2.42,0)),o.box(r.louvre,t*.32,1.5,.015,t*.2,.75,oN,{color:Z.shade,skip:`n`,rows:1}),o.pipe(r.metal,[[-t*.36,.05,.02],[-t*.36,c,.02]],.022,{color:Z.steel,sides:6}),o.box(r.plain,-t*.36,1.15,.02,.26,.38,.04,{color:Z.shade,skip:`n`})):o.box(r.louvre,0,.6,.015,t*.55,1.4,oN,{color:Z.shade,skip:`n`,rows:2})});let u=n.at(0,a-.02,0);lj(u,-i*.18,0,1.3,.8,1),dj(u,i*.28,o*.2,.6),n.contactRing(0,.006,0,i,o,.6,.85),n.commit()};function dN(e){e.box(e.strips.plain,0,0,.04,.34,.12,.08,{color:Z.dark,skip:`n`}),e.box(e.strips.plain,0,.02,.085,.28,.07,.02,{color:0xfff2cf,skip:`n`})}function fN(e,t,n,r,i,a){let{strips:o}=e,s={width:r-.16,height:i-.1};for(let t of[-1,1])e.box(o.metal,t*(r/2-.035),0,a/2,.07,i,a,{color:Z.shade,low:.75,skip:`nb`}),e.box(o.metal,-s.width/2-.005,i*(t>0?.78:.2),a*.5,.05,.14,a+.012,{color:Z.dark,skip:`n`});e.box(o.metal,0,i-.07,a/2,r,.07,a,{color:Z.shade,skip:`n`}),e.face(o.plain,[-r/2,0,.006],[r,0,0],[0,i,0],{color:Z.black});let c=a*.72;e.box(t,0,.02,c/2,s.width,s.height,c,{color:n,low:.82,skip:`nb`}),e.box(t,0,.36,c+.006,s.width-.24,.5,.012,{color:n,skip:`n`}),e.box(o.metal,0,.05,c+.004,s.width-.06,.24,.008,{color:Z.steel,skip:`n`});let[l,u,d,f]=[s.width*.16,i*.6,.3,.52];e.box(o.metal,l,u,c+.006,d+.07,f+.07,.012,{color:Z.shade,skip:`n`}),e.box(o.glass,l,u+.035,c+.009,d,f,.012,{color:0xffffff,skip:`n`});let p=i*.47;for(let t of[-1,1])e.box(o.metal,t*s.width*.36,p-.04,c+.02,.05,.1,.04,{color:Z.dark,skip:`n`});e.pipe(o.metal,[[-s.width*.4,p,c+.04],[s.width*.4,p,c+.04]],.016,{color:Z.white,sides:7}),e.box(o.metal,s.width*.4,p+.12,c+.02,.05,.16,.03,{color:Z.steel,skip:`n`})}var pN=(e,t)=>{let n=bM.on(t,e);fN(n.at(0,0,e.d/2,Math.PI),e.route?t.materials.red:n.strips.plain,e.route?0xffffff:9411237,e.w,e.h,e.d),n.commit()},mN=(e,t)=>{let n=bM.on(t,e),{strips:r}=n,{w:i,h:a,d:o}=e,s=a9(e.accent),c=[{turn:0,width:i,out:o/2,front:!0},{turn:aN,width:o,out:i/2,front:!1},{turn:Math.PI,width:i,out:o/2,front:!1},{turn:-aN,width:o,out:i/2,front:!1}];for(let{turn:e,width:t,out:i,front:o}of c){let c=n.at(i*Math.sin(e),0,i*Math.cos(e),e),l=(e,n,i,a,o=1)=>{c.box(r.plain,-i/2,e,i/2,t+i,n-e,i,{color:a,low:o,skip:`ne`})};l(a-.13,a,o?.05:.12,Z.white,.9),l(a-.4,a-.13,o?.03:.07,Z.white,.82),c.face(r.plain,[-t/2,a-.47,.002],[t,0,0],[0,.07,0],{color:Z.dark});let u=Math.round(t/3),d=t/u,f=a-.47;for(let e=0;e<u;e++){let n=-t/2+(e+.5)*d;o&&e%3==1?c.face(r.louvre,[n-d/2,0,0],[d,0,0],[0,f,0],{color:Z.steel,low:.75,rows:3}):o?c.face(r.cassette,[n-d/2,0,0],[d,0,0],[0,f,0],{color:e%3==0?Z.white:s,low:.78,rows:2}):(c.face(r.glazing,[n-d/2,.35,0],[d,0,0],[0,f-.35,0]),c.face(r.plain,[n-d/2,0,0],[d,0,0],[0,.35,0],{color:s}))}for(let e=0;e<=u;e++){let n=-t/2+e*d,i=e===0?.06:e===u?-.06:0;c.box(r.plain,n+i,0,oN/2,.12,f,oN,{color:Z.white,low:.75,skip:`ntb`})}o&&(c.box(r.metal,0,0,.025,t,.18,.05,{color:Z.shade,low:.7,skip:`nb`}),c.contact([t/2,.006,0],[-t,0,0],[0,0,.8],.85)),c.shadeBelow(-t/2,t/2,a-.47,.012,.5,.7)}let l=e.y+a,u=[{x0:-i/2,x1:i/2,z0:-o/2,z1:o/2}],d=n.at(0,-e.y,0);gj(d,u,l),vj(d,{lead:e,top:l,rects:u,edges:[]},t.level),n.commit()},hN=(e,t)=>{let n=bM.on(t,e),{strips:r}=n,{w:i,h:a,d:o}=e,s=.24,[c,l]=[i/2-.05,o/2-.05],[u,d]=[a-.12,a-.03];n.box(r.plain,0,0,0,i,s,o,{color:Z.white,low:.75,skip:`b`}),n.box(r.metal,0,s,0,i-.03,.04,o-.03,{color:Z.steel,skip:`b`}),n.box(r.glass,0,.27999999999999997,0,c*2,u-s-.04,l*2,{color:0xffffff,low:.6,skip:`tb`}),n.face(r.glass,[-c,u,-l],[0,0,l*2],[c,d-u,0]),n.face(r.glass,[c,u,l],[0,0,-l*2],[-c,d-u,0]),n.polygon(r.glass,[[-c,u,l],[c,u,l],[0,d,l]],0xffffff),n.polygon(r.glass,[[c,u,-l],[-c,u,-l],[0,d,-l]],0xffffff);let f={color:Z.white},p=Math.max(2,Math.round(o));for(let e=0;e<=p;e++){let t=-l+e/p*l*2;for(let e of[-1,1])n.beam(r.plain,[e*c,u,t],[0,d,t],.05,.05,f),n.box(r.plain,e*c,.27999999999999997,t,.05,u-s-.02,.05,{...f,low:.75,skip:`tb`})}let m=Math.max(2,Math.round(i));for(let e=1;e<m;e++){let t=-c+e/m*c*2;for(let e of[-1,1])n.box(r.plain,t,.27999999999999997,e*l,.05,u-s-.02,.05,{...f,low:.75,skip:`tb`})}for(let e of[-1,1])n.beam(r.plain,[e*c,u,l],[e*c,u,-l],.07,.06,{...f,ends:!0}),n.beam(r.plain,[-c,u,e*l],[c,u,e*l],.06,.06,{...f,ends:!0});n.beam(r.plain,[0,d,l],[0,d,-l],.09,.06,{...f,ends:!0}),n.contactRing(0,.006,0,i,o,.5,.75),n.commit()},gN=(e,t)=>{let n=bM.on(t,e);pj(n,e.w,e.h,e.route?J.red:Z.white),n.commit()},_N=0xdde3e7,vN=.06;function yN(e,t,n,r,i,a){let o=Math.sign(r-n)*.05;for(let s=n;(r-s)*o>0;s+=o){let n=e.world(t,s);if(!oj(e.context.level,n.x,n.z,i,a))return s}return r}function bN(e,t,n,r,i){let{strips:a}=e,o=-n/2,s=[];for(let c of[-1,0,1]){let l=c*(t/2-.45),u=yN(e,l,n/2,o,r),d=u-o;if(d<.8)continue;e.beam(a.metal,[l,-.09,u-.05],[l,-.09,o+.2],.16,.18,{color:_N,ends:!0});let f=Math.min(d-.35,4.2),p=i.kind===`ledge`?i.h+.8:dA+q,m=[l,-p,u-.14];s.push(m),e.beam(a.metal,m,[l,-.16,u-f],.15,.15,{color:_N}),e.box(a.plain,l,-p-.35,u-.14,.42,.7,.28,{color:Z.dark}),e.box(a.plain,l,-.3,u-f,.34,.13,.4,{color:Z.dark})}for(let i=o+.9;i<n/2-1;i+=1.8){let n=e.world(0,i);if(oj(e.context.level,n.x,n.z,r))break;e.beam(a.metal,[-t/2+.1,-.05,i],[t/2-.1,-.05,i],.1,.1,{color:Z.steel})}for(let t=1;t<s.length;t++){let[n,r]=[s[t-1],s[t]];e.beam(a.metal,[n[0],n[1]+.1,n[2]-.1],[r[0],r[1]+.1,r[2]-.1],.08,.08,{color:_N})}}var xN={building:EM,parapet:cN,stairhead:uN,door:pN,ledge:mN,platform:(e,t)=>{let n=bM.on(t,e),{strips:r}=n,{w:i,h:a,d:o}=e,s=e.y+a-vN,c=n.world(0,o/2-.5),l=oj(t.level,c.x,c.z,s),u=.05,d=[{turn:0,length:i,out:o/2},{turn:Math.PI/2,length:o,out:i/2},{turn:Math.PI,length:i,out:o/2},{turn:-Math.PI/2,length:o,out:i/2}];for(let{turn:e,length:t,out:o}of d){let s=n.at(o*Math.sin(e),0,o*Math.cos(e),e),c=o===i/2?t-.24:t;s.box(r.metal,0,a-u,-.06,c,u,.12,{color:_N,skip:`n`}),s.box(r.metal,0,0,-.06,c,u,.12,{color:_N,skip:`n`}),s.face(r.metal,[-t/2,u,-.035],[t,0,0],[0,a-2*u,0],{color:Z.steel,low:.8,high:.6});let l=Math.max(2,Math.round(t/1.25));for(let e=0;e<=l;e++){let n=(e/l-.5)*(t-.05);s.box(r.metal,n,u,-.02,.05,a-2*u,.036,{color:_N,skip:`ntb`})}}let f=.07,[p,m]=[i-.24,o-.24],h=Math.max(2,Math.round(p/2)),g=Math.max(2,Math.round(m/2)),[_,v]=[p/h,m/g],y=a-.012;n.face(r.plain,[-p/2,y-.006,m/2],[p,0,0],[0,0,-m],{color:_N});for(let e=0;e<h;e++)for(let t=0;t<g;t++){let[i,a]=[-p/2+e*_+f/2,m/2-t*v-f/2];n.face(r.grate,[i,y,a],[_-f,0,0],[0,0,-(v-f)])}if(n.face(r.plain,[-i/2,.004,-o/2],[i,0,0],[0,0,o],{color:Z.dark}),l){let e=a-vN;n.face(r.plate,[-i/2+.3,e+.004,o/2+.28],[i-.6,0,0],[0,.049999999999999996,-.28],{color:Z.shade});let t=[-1,1].map(e=>yN(n,i/2*e,o/2,-o/2,s));n.contact([i/2,e+.006,o/2],[-i,0,0],[0,0,.5],.6,-.5),n.contact([i/2,e+.006,t[1]],[0,0,o/2-t[1]],[.5,0,0],.6,0,-.5),n.contact([-i/2,e+.006,o/2],[0,0,t[0]-o/2],[-.5,0,0],.6,-.5,0),bN(n,i,o,s,l)}n.commit()},bridge:(e,t)=>{let n=bM.on(t,e),{strips:r}=n,{red:i}=t.materials,a=e.route?i:r.plain,{w:o,h:s,d:c}=e,l=0xffffff,u=0xb4b4b4,d=9211020;for(let e of[-1,1]){let t=e*(o/2-.05);n.box(a,t,s-.05,0,.1,.05,c,{color:l}),n.box(a,t-e*.015,.05,0,.05,s-.1,c,{color:u,skip:`tb`}),n.box(a,t,0,0,.1,.05,c,{color:l})}let f=Math.round(c/.3),p=c/f;n.box(a,0,s-.08,0,o-.2,.03,c,{color:4868682,skip:`ew`});for(let e=0;e<f;e++){let t=c/2-(e+.5)*p;n.box(a,0,s-.06,t,o-.2,.05,p-.035,{color:e%4==0?0xd2d2d2:0xf0f0f0,skip:`ewb`})}let m=e.y+s-vN,h=yN(n,0,c/2,-c/2,m,s),g=yN(n,0,-c/2,c/2,m,s),_=h-g,v=.9,y=Math.min(1.35,_*.11),b=Math.max(4,Math.round((_-2*v)/1.5)),x=_-2*v,S=e=>h-v-e/b*x;for(let e of[-1,1]){let t=e*(o/2-.08),r=e=>[t,.03,S(e)],i=e=>[t*.78,-y,S(e)];n.beam(a,i(0),i(b),.1,.1,{color:l,ends:!0}),n.beam(a,i(0),[t,.02,h-.2],.09,.09,{color:l}),n.beam(a,i(b),[t,.02,g+.2],.09,.09,{color:l});for(let e=0;e<=b;e++){if(n.beam(a,i(e),r(e),.06,.06,{color:u}),e===b)continue;let t=e<b/2;n.beam(a,t?r(e):i(e),t?i(e+1):r(e+1),.05,.05,{color:u})}}for(let e=0;e<=b;e++){let t=S(e),r=(o/2-.08)*.78;n.beam(a,[-r,-y,t],[r,-y,t],.06,.06,{color:d}),n.beam(a,[-o/2+.1,.06,t],[o/2-.1,.06,t],.08,.1,{color:d}),e<b&&n.beam(a,[-r,-y,t],[r,-y,S(e+1)],.04,.04,{color:d})}for(let[i,l,d]of[[h,c/2,1],[g,-c/2,-1]]){let c=n.world(0,l-d*.1),f=oj(t.level,c.x,c.z,m,s);if(!f)continue;let p=f.y+f.h-e.y;n.box(a,0,0,l-d*.02,o-.02,s-.02,.03,{color:u,skip:`tb`}),n.box(r.metal,0,p-.74,i-d*.24,o+.3,.3,.24,{color:Z.steel});for(let e of[-1,1])n.box(r.metal,e*o*.38,p-1.19,i-d*.2,.16,.45,.16,{color:Z.shade});let h=p+.006,[g,_]=d>0?[i,l]:[l,i],v=.4,[y,b]=d>0?[0,-.4]:[-.4,0];n.contact([d*o/2,h,l],[-d*o,0,0],[0,0,d*v],.6,-.4),n.contact([o/2,h,g],[0,0,_-g],[v,0,0],.6,y,b),n.contact([-o/2,h,_],[0,0,g-_],[-.4,0,0],.6,b,y)}n.commit()},skylight:hN,railing:gN};function SN(e){return[1-e,1-e*.9,1-e*.72]}var CN=class{positions=[];normals=[];uvs=[];shades=[];indices=[];vertex(e,t,n,r,i,a,o,s,c=1){return this.positions.push(e,t,n),this.normals.push(r,i,a),this.uvs.push(o,s),typeof c==`number`?this.shades.push(c,c,c):this.shades.push(c[0],c[1],c[2]),this.positions.length/3-1}triangle(e,t,n){this.indices.push(e,t,n)}quad(e,t,n,r){this.indices.push(e,t,n,e,n,r)}build(){let e=new Ed;return e.setAttribute(`position`,new H(this.positions,3)),e.setAttribute(`normal`,new H(this.normals,3)),e.setAttribute(`uv`,new H(this.uvs,2)),e.setAttribute(`color`,new H(this.shades,3)),e.setIndex(this.indices),e}},wN=[{nx:0,nz:1,ux:1,uz:0},{nx:1,nz:0,ux:0,uz:-1},{nx:0,nz:-1,ux:-1,uz:0},{nx:-1,nz:0,ux:0,uz:1}];function TN(e,t,n,r,i){let a=new CN,o=Math.min(r,e*.45,t*.45,n*.45),[s,c,l]=[e/2,t/2,n/2],u=[-c+o,c-o];i!==void 0&&i>u[0]+.02&&i<u[1]-.02&&u.splice(1,0,i);let d=wN.map(({nx:e,nz:t,ux:n,uz:r})=>{let i=(n===0?l:s)-o;return[-i,i].map(d=>u.map(u=>a.vertex(e*s+n*d,u,t*l+r*d,e,0,t,d+i+o,u+c)))}),f=e=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([t,n])=>{let r=t*(s-o),i=n*(l-o);return a.vertex(r,e,i,0,Math.sign(e),0,r+s,l-i)}),p=f(c),m=f(-c);a.quad(p[0],p[1],p[2],p[3]),a.quad(m[0],m[3],m[2],m[1]);let h=u.length-1;for(let e=0;e<4;e++){let[t,n]=d[e],r=d[(e+1)%4][0],i=(e+1)%4;for(let e=0;e<h;e++)a.quad(t[e],n[e],n[e+1],t[e+1]),o>0&&a.quad(n[e],r[e],r[e+1],n[e+1]);o>0&&(a.quad(t[h],n[h],p[i],p[e]),a.quad(m[e],m[i],n[0],t[0]),a.triangle(n[h],r[h],p[i]),a.triangle(m[i],r[0],n[0]))}return a.build()}function EN(t,n={}){let{segments:r=20,arc:i=e,crease:a=35}=n,o=new CN,s=t.slice(1).map(([e,n],r)=>{let[i,a]=t[r],o=Math.hypot(e-i,n-a)||1;return{r:(n-a)/o,y:(i-e)/o,length:o}}),c=Math.cos(a*Math.PI/180),l=(e,t)=>{let[n,r]=[s[e],s[t]];if(!r||n.r*r.r+n.y*r.y<c)return n;let i=Math.hypot(n.r+r.r,n.y+r.y);return{r:(n.r+r.r)/i,y:(n.y+r.y)/i}},u=0;for(let e=0;e<s.length;e++){let n=[{r:t[e][0],y:t[e][1],n:l(e,e-1),v:u},{r:t[e+1][0],y:t[e+1][1],n:l(e,e+1),v:u+=s[e].length}],a=Math.max(n[0].r,n[1].r),[c,d]=n.map(e=>Array.from({length:r+1},(t,n)=>{let s=(n/r-.5)*i,[c,l]=[Math.sin(s),Math.cos(s)];return o.vertex(e.r*c,e.y,e.r*l,e.n.r*c,e.n.y,e.n.r*l,s*a,e.v)}));for(let e=0;e<r;e++)n[0].r>1e-5&&o.triangle(c[e],c[e+1],n[1].r>1e-5?d[e+1]:d[e]),n[1].r>1e-5&&o.triangle(c[e],d[e+1],d[e])}return o.build()}function eP(e,t,n=10){if(e<.02)return EN([[0,0],[e,0],[e,t],[0,t]],{segments:n});let r=Math.min(.012,e*.3);return EN([[0,0],[e-r,0],[e,r],[e,t-r],[e-r,t],[0,t]],{segments:n})}function tP(e,t,n,r=28,i=.008){let a=Math.min(i,n*.4,(t-e)*.4);return EN([[e,0],[t,0],[t,n-a],[t-a,n],[e,n]],{segments:r})}function nP(e){if(e<.02)return EN([[e,0],[e,e*.9],[0,e*.9]],{segments:6});let t=e*.25;return EN([[e,0],[e,e*.9-t],[e-t,e*.9],[0,e*.9]],{segments:6})}function rP(e,t,n,r=28,i=.008){let a=Math.min(i,n*.4,(t-e)*.4);return EN([[e,n],[e,0],[t-a,0],[t,a],[t,n-a],[t-a,n],[e,n]],{segments:r})}function iP(e,t,n){let r=new CN,i=[[-e/2,-t/2],[e/2,-t/2],[e/2,t/2],[-e/2,t/2]];return i.forEach(([a,o],s)=>{let[c,l]=i[(s+1)%4],u=new z(c-a,l-o,0).cross(new z(-a,-o,n)).normalize(),[d,f,p]=[[a,o,0],[c,l,0],[0,0,n]].map(([n,i,a])=>r.vertex(n,i,a,u.x,u.y,u.z,n+e/2,i+t/2));r.triangle(d,f,p)}),r.build()}function aP(e,t,n,r){let i=new CN,a=t/r,o=e/2,s=Math.hypot(a,n),[c,l]=[n/s,a/s],u=a*.22,d=Math.hypot(n,u),[f,p]=[-n/d,u/d];for(let s=0;s<r;s++){let r=-t/2+s*a,d=r+u;i.quad(i.vertex(-o,d,n,0,c,l,0,d),i.vertex(o,d,n,0,c,l,e,d),i.vertex(o,r+a,0,0,c,l,e,r+a,.8),i.vertex(-o,r+a,0,0,c,l,0,r+a,.8)),i.quad(i.vertex(-o,r,0,0,f,p,0,r,.3),i.vertex(o,r,0,0,f,p,e,r,.3),i.vertex(o,d,n,0,f,p,e,d,.5),i.vertex(-o,d,n,0,f,p,0,d,.5));for(let e of[-1,1]){let t=i.vertex(e*o,r,0,e,0,0,0,r,.4),s=i.vertex(e*o,d,n,e,0,0,n,d,.8),c=i.vertex(e*o,r+a,0,e,0,0,0,r+a,.8);e>0?i.triangle(s,t,c):i.triangle(t,s,c)}}return i.build()}function oP(e,t,n=!1){let r=new CN,i=e.length,a=t=>{let[n,r]=e[(t+i)%i],[a,o]=e[(t+1+i)%i],s=Math.hypot(a-n,o-r)||1;return[(a-n)/s,(o-r)/s]},o=e.map(([e,o],s)=>{let c=a(n||s>0?s-1:s),l=n||s<i-1?a(s):c,[u,d]=[-(c[1]+l[1]),c[0]+l[0]],f=Math.hypot(u,d)||1,p=t/2/Math.max(.35,(-c[1]*u+c[0]*d)/f),[m,h]=[u/f*p,d/f*p];return[r.vertex(e+m,o+h,0,0,0,1,e+m,o+h),r.vertex(e-m,o-h,0,0,0,1,e-m,o-h)]}),s=n?i:i-1;for(let e=0;e<s;e++){let[t,n]=o[e],[a,s]=o[(e+1)%i];r.quad(t,n,s,a)}return r.build()}function sP(e,t,n,r,i,a,o=16){return Array.from({length:o+1},(s,c)=>{let l=(i+(a-i)*c/o)*Math.PI/180;return[e+Math.cos(l)*n,t+Math.sin(l)*r]})}function cP(e){return new mh(e.map(([e,t])=>new R(e,t)))}function lP(e,t,n,r){return cP([[e,t],[n,t],[n,r],[e,r]])}function uP(e,t,n){let r=e/2;return cP([[0,0],[-r,-t],[-r,-t-n],[0,-n],[r,-t-n],[r,-t]])}function dP(e,t,n,r,i){let a=new CN,o=[[0,1],[.3,.52],[.62,.2],[1,0]].map(([i,o])=>{let s=[];for(let c=0;c<4;c++){let l=e/2*(c===0||c===3?1:-1),u=t/2*(c<2?1:-1);for(let e=0;e<=4;e++){let t=(c+e/4)*Math.PI/2,d=i*n,[f,p]=[l+Math.cos(t)*d,u+Math.sin(t)*d];s.push(a.vertex(f,0,p,0,1,0,f,p,SN(r*o)))}}return s}),s=o[0].length;for(let e=0;e+1<o.length;e++)for(let t=0;t<s;t++){let n=(t+1)%s;a.quad(o[e][t],o[e][n],o[e+1][n],o[e+1][t])}if(i)for(let e=1;e+1<s;e++)a.triangle(o[0][0],o[0][e+1],o[0][e]);return a.build()}var fP=new z(0,1,0),pP=.032,mP=4;function hP(e){let{level:t,batch:n,materials:r}=e,{sign:i,steel:a}=sM(r);for(let e of t.ziplines){let{start:o,length:s,along:c}=gP(e);n.add(r.red,eP(pP,s,10),c(0));for(let e=mP;e<s-2;e+=mP){let t=EN([[.036000000000000004,0],[.036000000000000004,.32]],{segments:10});n.add(i,t,c(e))}let l=()=>EN([[0,0],[.05,0],[.05,.12],[.075,.16],[.075,.42],[.036,.62],[.036,.66],[0,.66]],{segments:12});n.add(a,l(),c(.05),Q.mid),n.add(a,l().rotateX(Math.PI),c(s-.05),Q.mid);let u=e=>Math.hypot(e.x-o.x,e.z-o.z),[d]=t.pieces.filter(e=>e.kind===`mast`).sort((e,t)=>u(e)-u(t));if(!d)continue;let f=gP({from:{x:o.x,y:o.y+.3,z:o.z},to:{x:d.x,y:d.y+d.h-.2,z:d.z}});n.add(r.red,eP(.022,f.length,8),f.along(0),aM.frame)}}function gP({from:e,to:t}){let n=new z(e.x,e.y,e.z),r=new z(t.x,t.y,t.z).sub(n),i=r.length();r.divideScalar(i);let a=new B().makeRotationFromQuaternion(new Ss().setFromUnitVectors(fP,r));return{start:n,length:i,along:e=>a.clone().setPosition(n.clone().addScaledVector(r,e))}}var _P=.34,vP=new z(0,1,0);function yP(e,t,n,r=0,i=0,a=0){return new B().makeRotationFromEuler(new tl(i,r,a,`YXZ`)).setPosition(e,t,n)}var $={front:(e,t,n)=>yP(e,t,n),back:(e,t,n)=>yP(e,t,n,Math.PI),right:(e,t,n)=>yP(e,t,n,Math.PI/2),left:(e,t,n)=>yP(e,t,n,-Math.PI/2),up:(e,t,n)=>yP(e,t,n,0,-Math.PI/2),down:(e,t,n)=>yP(e,t,n,0,Math.PI/2)},bP=class{piece;context;w;h;d;own;grounded=!0;toWorld;constructor(e,t,n=!1){this.piece=e,this.context=t,this.w=n?e.d:e.w,this.h=e.h,this.d=n?e.w:e.d,this.own=sM(t.materials),this.toWorld=yP(e.x,e.y,e.z,e.yaw+(n?Math.PI/2:0))}get materials(){return this.context.materials}world(e){return new B().multiplyMatrices(this.toWorld,e)}part(e,t,n,r={}){let i=this.grounded?r.ao??.36:0;return i>0&&xP(t,n,i),this.context.batch.add(e,t,this.world(n),r.color),this}box(e,t,n,r,i,a,o,s={}){let{bevel:c=.012,pitch:l=0,turn:u=0,roll:d=0}=s,f=this.grounded&&n<_P&&n+a>_P*1.5?_P-n-a/2:void 0;return this.part(e,TN(i,a,o,c,f),yP(t,n+a/2,r,u,l,d),s)}rod(e,t,n,r,i={}){let a=new z(...t),o=new z(...n).sub(a),s=o.length(),c=new Ss().setFromUnitVectors(vP,o.divideScalar(s)),l=new B().makeRotationFromQuaternion(c).setPosition(a);return this.part(e,eP(r,s,i.segments??8),l,i)}bar(e,t,n,r,i={}){let a=new z(...t),o=new z(...n),s=o.clone().sub(a),c=s.length();s.divideScalar(c);let l=new z().crossVectors(Math.abs(s.y)>.99?new z(0,0,1):vP,s).normalize(),u=new B().makeBasis(l,new z().crossVectors(s,l),s);u.setPosition(a.add(o).multiplyScalar(.5));let d=i.bevel??(r<.05?0:r*.12);return this.part(e,TN(r,r,c,d),u,i)}hose(e,t,n,r={}){let i=new o_(new eh(t.map(e=>new z(...e)),!1,`catmullrom`,.35),(t.length-1)*(r.steps??5),n,r.segments??6);return this.part(e,i,new B,r)}paint(e,t,n,r){let i=t instanceof mh?new r_(t,24):t;return this.part(e,i,n,{color:r,ao:0})}bolt(e,t,n=.02,r){let i=new B().makeRotationX(Math.PI/2);return this.part(e,nP(n),t.clone().multiply(i),{color:r,ao:0})}contact(e,t,n,r,i=.4,a=.42,o=!0){return this.part(this.own.contact,dP(n,r,i,a,o),yP(e,.006,t),{ao:0})}};function xP(e,t,n){let r=e.getAttribute(`position`),i=e.getAttribute(`color`),a=new Float32Array(r.count*3),o=t.elements;for(let e=0;e<r.count;e++){let t=o[1]*r.getX(e)+o[5]*r.getY(e)+o[9]*r.getZ(e)+o[13],[s,c,l]=SN(n*Math.max(0,1-Math.max(0,t)/_P)),u=i?i.getX(e):1;a.set([u*s,u*c,u*l],e*3)}e.setAttribute(`color`,new ud(a,3))}function SP(e,t){let[n,r]=[Math.cos(e.yaw),Math.sin(e.yaw)],i={side:1,height:e.h/2},a=1/0;for(let o=1;o<t.path.length;o++){let[s,c]=[t.path[o-1],t.path[o]];for(let t=0;t<=20;t++){let o=t/20,l=s.x+(c.x-s.x)*o-e.x,u=s.z+(c.z-s.z)*o-e.z,d=l*n-u*r,f=Math.hypot(l,u);f>=a||(a=f,i={side:Math.sign(d)||1,height:s.y+(c.y-s.y)*o-e.y})}}return i}var CP=96,wP=32,TP=new z(TO.x,0,TO.z),EP=class{mesh;fans=[];spin=new B;pose=new B;constructor({group:e,materials:t,onUpdate:n}){this.mesh=new nm(iF(),t.paint,CP),this.mesh.count=0,this.mesh.receiveShadow=!0,this.mesh.instanceMatrix.setUsage(Co),rF(this.mesh),e.add(this.mesh),n(e=>this.update(e))}add(e){let t=this.fans.length;t>=CP||(this.fans.push({matrix:e,speed:t%3==1?1.1:3.2+t%4*.6,phase:t*1.7}),this.mesh.count=this.fans.length,this.mesh.setMatrixAt(t,e))}update(t){this.fans.forEach(({matrix:n,speed:r,phase:i},a)=>{this.spin.makeRotationZ((i-t*r)%e),this.mesh.setMatrixAt(a,this.pose.multiplyMatrices(n,this.spin))}),this.mesh.instanceMatrix.needsUpdate=!0}},eF=class{mesh;constructor({group:e,materials:t,onUpdate:n}){let r=new n_(1,1,18,6).translate(.5,-.5,0),i={value:0},a=t.own(new __({side:2,roughness:.8}));a.onBeforeCompile=cF(i);let o=t.own(new v_({side:2}));o.onBeforeCompile=sF(i),this.mesh=new nm(r,a,wP),this.mesh.customDepthMaterial=o,this.mesh.count=0,this.mesh.castShadow=!0,this.mesh.receiveShadow=!0,rF(this.mesh),e.add(this.mesh),n(e=>i.value=e)}add(e,t,n,r){let i=this.mesh.count;if(i>=wP)return;this.mesh.count=i+1;let a=TP.clone().multiplyScalar(t),o=new z(0,n,0),s=new z().crossVectors(TP,new z(0,1,0));this.mesh.setMatrixAt(i,new B().makeBasis(a,o,s).setPosition(e)),this.mesh.setColorAt(i,new V(r))}},tF=new WeakMap,nF=new WeakMap;function rF(e){e.geometry.addEventListener(`dispose`,()=>e.dispose())}function iF(){let t=[],n=[],r=new V(J.midGray),i=new V(J.offWhite),a=(e,t,n)=>[Math.cos(t)*e,Math.sin(t)*e,n],o=[.2,.6,.95];for(let s=0;s<5;s++){let c=s/5*e;for(let e=0;e<2;e++)for(let s=0;s<3;s++){let l=(e,t)=>a(o[e],c+e*.12+t*.27,-.12+t*.075),[u,d,f,p]=[l(e,s),l(e+1,s),l(e+1,s+1),l(e,s+1)];t.push(...u,...d,...f,...u,...f,...p);let m=s===2?i:r;for(let e=0;e<6;e++)n.push(m.r,m.g,m.b)}}let s=EN([[.26,-.1],[.24,.02],[.12,.1],[0,.12]],{segments:12,crease:60}).rotateX(Math.PI/2).toNonIndexed().getAttribute(`position`),c=new V(J.darkGray);for(let e=0;e<s.count;e++)t.push(s.getX(e),s.getY(e),s.getZ(e)),n.push(c.r,c.g,c.b);let l=new Ed;return l.setAttribute(`position`,new H(t,3)),l.setAttribute(`color`,new H(n,3)),l.computeVertexNormals(),l}var aF=`
uniform float uTime;
vec3 flagWave( vec2 p, mat4 placement ) {
  float phase = placement[ 3 ].x * 0.7 + placement[ 3 ].z * 0.45;
  float k = 3.7 * length( placement[ 0 ].xyz );
  float a = p.x * k - uTime * 6.4 + p.y * 0.9 + phase;
  float b = p.x * 11.0 - uTime * 9.7 - p.y * 2.1 + phase * 2.0;
  float reach = p.x * ( 1.6 - 0.6 * p.x );
  float offset = 0.17 * sin( a ) + 0.05 * sin( b );
  return vec3(
    reach * offset,
    ( 1.6 - 1.2 * p.x ) * offset + reach * ( 0.17 * k * cos( a ) + 0.55 * cos( b ) ),
    reach * ( 0.153 * cos( a ) - 0.105 * cos( b ) )
  );
}
#include <common>`,oF=`
  // The free end sags a little.
  vec3 transformed = vec3( position.x, position.y - 0.1 * position.x * position.x, flagWave( position.xy, instanceMatrix ).x );`;function sF(e){return t=>{t.uniforms.uTime=e,t.vertexShader=t.vertexShader.replace(`#include <common>`,aF).replace(`#include <begin_vertex>`,oF)}}function cF(e){return t=>{t.uniforms.uTime=e,t.vertexShader=t.vertexShader.replace(`#include <common>`,`${aF}
varying vec3 vEmblem;`).replace(`#include <beginnormal_vertex>`,`vec3 objectNormal = normalize( vec3( - flagWave( position.xy, instanceMatrix ).yz, 1.0 ) );`).replace(`#include <begin_vertex>`,`${oF}
  vec2 clothSize = vec2( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 1 ].xyz ) );
  // Metres from the middle of the cloth, and the half width of the print.
  vEmblem = vec3( ( position.xy - vec2( 0.5, -0.5 ) ) * clothSize, 0.3 * min( clothSize.x, clothSize.y ) );`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vEmblem;`).replace(`#include <color_fragment>`,`#include <color_fragment>
  float across = abs( vEmblem.x );
  // Two chevrons: bands of constant height above a line that falls off to both sides.
  float rise = ( vEmblem.y + across * 0.55 ) / vEmblem.z - 0.28;
  float band = max( abs( abs( rise ) - 0.42 ) - 0.2, across / vEmblem.z - 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.93 ), 1.0 - smoothstep( 0.0, max( fwidth( band ), 1e-4 ), band ) );`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
  totalEmissiveRadiance += diffuseColor.rgb * 0.17;`)}}var lF=new B().makeRotationX(Math.PI/2),uF=[J.orange,J.teal,J.yellow,J.blue],dF=.05;function fF(e,t){let{paint:n}=e.materials,{w:r,d:i,y0:a,y1:o}=t,s=o-a,c=a+s/2,l=.075;for(let t of[-1,1]){for(let o of[-1,1])e.box(n,t*(r/2-l/2),a,o*(i/2-l/2),l,s,l,{color:Q.white,bevel:.016});for(let s of[a,o-l])e.box(n,t*(r/2-l/2),s,0,l,l,i-l*2+.02,{color:Q.white,bevel:.016}),e.box(n,0,s,t*(i/2-l/2),r-l*2+.02,l,l,{color:Q.white,bevel:.016})}let[u,d,f]=[r-l*2,i-l*2,s-l*2];pF(e,t.front,$.front(0,c,i/2),u,f,t.fan),pF(e,t.back,$.back(0,c,-i/2),u,f,t.fan),pF(e,t.sides,$.right(r/2,c,0),d,f,t.fan),pF(e,t.sides,$.left(-r/2,c,0),d,f,t.fan),pF(e,t.top,$.up(0,o,0),u,d,t.fan)}function pF(t,n,r,i,a,o){let{paint:s}=t.materials,{coil:c}=t.own,l=(e,t,n)=>r.clone().multiply(yP(e,t,n));if(n===`plain`){t.part(s,new r_(lP(-i/2,-a/2,i/2,a/2)),l(0,0,-.012),{color:Q.light});return}if(n===`coil`){let e=lP(-i/2,-a/2,i/2,a/2);t.part(c,new r_(e),l(0,0,-.045)),t.part(s,new r_(e),l(0,0,-.06),{color:Q.black});let n=Math.max(1,Math.round(i/1.05));for(let e=1;e<n;e++)t.part(s,TN(.045,a+.02,.04,.01),l(-i/2+e*i/n,0,-.024),{color:Q.light});return}if(n===`doors`){let e=Math.max(1,Math.round(i/.95)),n=i/e;for(let r=0;r<e;r++){let e=-i/2+(r+.5)*n;t.part(s,TN(n-.014,a-.004,.05,.012),l(e,0,-.03),{color:r%2?Q.white:Q.light}),r%2==0&&t.part(s,aP(n*.62,a*.4,.012,7),l(e,a*.12,-.004),{color:Q.light}),t.part(s,TN(.03,.16,.03,.008),l(e+n*.4,-a*.12,.004),{color:Q.black})}return}let u=Math.max(1,Math.floor(i/(o*2+.22))),d=Math.max(1,Math.floor(a/(o*2+.16))),f=Math.min(o,i/u/2-.09,a/d/2-.07),p=lP(-i/2,-a/2,i/2,a/2);for(let n=0;n<u;n++)for(let r=0;r<d;r++){let o=-i/2+(n+.5)*i/u,s=-a/2+(r+.5)*a/d;p.holes.push(new ph().absarc(o,s,f,0,e)),mF(t,l(o,s,-.05),f)}t.part(s,new r_(p,14),l(0,0,-.05),{color:Q.light})}function mF(e,t,n){let{paint:r}=e.materials,i=t.clone().multiply(lF);e.part(r,tP(n,n+.055,dF,28,.014),i,{color:Q.white}),e.part(r,EN([[n,.01],[n,-.3],[0,-.3]],{segments:28}),i,{color:Q.black,ao:0});let a=EN([[n*.99,.042],[n*.6,.062],[0,.07]],{segments:28,crease:60}),o=a.getAttribute(`position`),s=a.getAttribute(`uv`);for(let e=0;e<o.count;e++)s.setXY(e,.5+o.getX(e)/n/2,.5+o.getZ(e)/n/2);e.part(e.own.guard,a,i,{color:Q.steel,ao:0});let c=t.clone().multiply(yP(0,0,-.096));{let t=e.context,r=e.world(c).scale(new z(n*.96,n*.96,n*.96)),i=tF.get(t.group);i||tF.set(t.group,i=new EP(t)),i.add(r)}}var hF=(e,t)=>{let n=new bP(e,t),{paint:r}=n.materials,{steel:i}=n.own,{w:a,h:o,d:s}=n,c=.12,l=a>=s;n.contact(0,0,a-.1,s-.1,.55,.5);for(let e of[-1,1])l?n.box(i,0,0,e*(s/2-.2),a-.1,c,.14,{color:Q.dark}):n.box(i,e*(a/2-.2),0,0,.14,c,s-.1,{color:Q.dark});let u=e.variant%3,d={w:a,d:s,y0:c,y1:o};u===0?fF(n,{...d,front:`coil`,back:`coil`,sides:`coil`,top:`fans`,fan:.72}):u===1?fF(n,{...d,front:`fans`,back:`doors`,sides:`coil`,top:`plain`,fan:.54}):fF(n,{...d,front:`fans`,back:`coil`,sides:`doors`,top:`fans`,fan:.5});let f=-SP(e,t.level).side,p=a/2+.02;for(let[e,t]of[.18,.3].entries()){let r=[[p-.06,.62+e*.1,t],[p+.08,.6+e*.1,t],[p+.13,.4,t],[p+.13,0,t]];n.hose(i,r.map(([e,t,n])=>[e*f,t,n]),.026,{color:e?Q.steel:Q.black})}let m=new n_(.34,.1);n.paint(r,m,$.front(a/2-.3,o-.037,s/2+.003),uF[e.variant%uF.length])},gF=(e,t)=>{let n=new bP(e,t),{paint:r}=n.materials,{steel:i}=n.own,{w:a,h:o,d:s}=n;n.contact(0,0,a-.06,s-.06,.6,.52),n.box(r,0,0,0,a-.08,.18,s-.08,{color:Q.mid,bevel:.02}),fF(n,{w:a,d:s,y0:.16,y1:o,front:`coil`,back:`doors`,sides:`doors`,top:`fans`,fan:.74});let c=a9(e.accent??(e.section%2?`orange`:`teal`)),l=o-.0375;n.paint(r,new n_(a-.1,.045),$.front(0,l,s/2+.003),c),n.paint(r,new n_(a-.1,.045),$.back(0,l,-s/2-.003),c),n.paint(r,new n_(s-.1,.045),$.right(a/2+.003,l,0),c),n.paint(r,new n_(s-.1,.045),$.left(-a/2-.003,l,0),c);for(let e of[-1,1])for(let t of[-1,1])n.box(i,e*(a/2-.35),.03,t*(s/2-.02),.16,.1,.06,{color:Q.dark})},_F=(e,t)=>{let n=new bP(e,t,e.d>e.w),{paint:r}=n.materials,{steel:i}=n.own,{w:a,h:o,d:s}=n,c=.1;n.contact(0,0,a-.05,s-.08,.5,.5);for(let e=0,t=Math.max(2,Math.round(a/1.8));e<t;e++){let r=-a/2+.3+e*(a-.6)/(t-1);n.box(i,r,0,0,.14,.12000000000000001,s-.04,{color:Q.dark})}if(o<1.5){vF(n,-a/2,a/2,c,o,`both`);return}let l=-SP(e,t.level).side,u=.85,[d,f]=l>0?[-a/2,a/2-u]:[-a/2+u,a/2],p=(c+o)/2,m=l>0?`low`:`high`;vF(n,d,f,c,p-.05,m),vF(n,d,f,p+.05,o,m),n.box(r,(d+f)/2,p-.06,0,f-d-.04,.12,s-.24,{color:Q.dark});let h=l*(a/2-u/2);n.box(r,h,c,0,u,o-c,s-.06,{color:Q.white,bevel:.14});let g=[l*(a/2-u+.04),p];for(let e of[-64,-22,22,64]){let t=e*Math.PI/180,i=Math.min(.76/Math.cos(t),((o-c)/2-.05)/Math.max(.001,Math.abs(Math.sin(t)))),a=[g[0]+l*Math.cos(t)*i,g[1]+Math.sin(t)*i];for(let e of[-1,1])n.bar(r,[g[0],g[1],e*(s/2-.028)],[a[0],a[1],e*(s/2-.028)],.035,{color:Q.steel})}};function vF(e,t,n,r,i,a){let{paint:o}=e.materials,{steel:s}=e.own,{d:c}=e,l=.045,u=i-r,d=Math.max(1,Math.round((n-t)/1.35)),f=(n-t)/d,p=(r+i)/2,m={color:Q.white};for(let n=0;n<d;n++){let a=t+(n+.5)*f;e.part(o,iP(f,u-.03,.036),$.front(a,p,c/2-l),m),e.part(o,iP(f,u-.03,.036),$.back(a,p,-c/2+l),m),e.part(o,iP(f,c-.08,.03),$.up(a,i-.034,0),m),e.part(o,iP(f,c-.08,.002),$.down(a,r+.02,0),m)}for(let a=0;a<=d;a++){let o=xs.clamp(t+a*f,t+.03,n-.03);for(let t of[-1,1])e.box(s,o,r,t*(c/2-.025),.06,u,.05,{color:Q.steel,bevel:.008});e.box(s,o,i-.04,0,.06,.04,c-.08,{color:Q.steel,bevel:.008})}if(d>2&&u>.6){let n=t+1.5*f;for(let t of[$.front,$.back]){let r=(c/2-.004)*(t===$.front?1:-1);e.part(o,TN(f*.52,u*.52,.02,.008),t(n,p,r),{color:Q.light}),e.part(o,TN(.03,.12,.03,.008),t(n,p,r*1.012),{color:Q.black})}}for(let r of[-1,1]){if(a===(r>0?`low`:`high`))continue;let i=r>0?$.right:$.left,s=r>0?n:t,l=lP(-c/2+.05,-u/2+.02,c/2-.05,u/2-.02);e.part(e.own.coil,new r_(l),i(s-r*.035,p,0)),e.part(o,new r_(l),i(s-r*.05,p,0),{color:Q.black})}}var yF=(t,n)=>{let r=new bP(t,n),{paint:i}=r.materials,{steel:a}=r.own,{w:o,h:s}=r,c=o/2-.12,[l,u]=[s*.3,s*.82],d=o/2-.2;r.contact(0,0,o*.8,o*.8,.9,.34);let f=[[-1,-1],[1,-1],[1,1],[-1,1]];f.forEach(([e,t],n)=>{let[a,o]=f[(n+1)%4];r.box(i,e*d,0,t*d,.4,.06,.4,{color:Q.mid}),r.box(i,e*d,.05,t*d,.17,l,.17,{color:Q.steel,bevel:.02}),r.rod(i,[e*d,.14,t*d],[a*d,l-.05,o*d],.022,{segments:6,color:Q.mid}),r.rod(i,[a*d,.14,o*d],[e*d,l-.05,t*d],.022,{segments:6,color:Q.mid})});for(let e of[-1,1])r.box(i,0,l-.02,e*d,o-.1,.16,.16,{color:Q.steel}),r.box(i,e*d,l-.02,0,.16,.16,o-.42,{color:Q.steel});let p=l+.14;r.part(i,EN([[0,p],[c-.05,p],[c,p+.05],[c,u]],{segments:36}),yP(0,0,0),{color:Q.white});for(let e=0;e<4;e++){let t=p+.14+e*(u-p-.3)/3;r.part(a,tP(c,c+.025,.055,36),yP(0,t,0),{color:Q.steel})}let m=uF[(t.section+t.variant)%uF.length],h=p+(u-p)*.6;r.part(i,EN([[c+.006,h],[c+.006,h+.26]],{segments:36}),yP(0,0,0),{color:m});let g=s-.16;r.part(i,EN([[c-.05,u-.02],[c+.1,u-.02],[c+.1,u+.04],[.16,g]],{segments:36}),yP(0,0,0),{color:Q.light});for(let t=0;t<12;t++){let n=t/12*e,[a,o]=[Math.sin(n),Math.cos(n)];r.bar(i,[a*(c+.09),u+.045,o*(c+.09)],[a*.16,g+.005,o*.16],.03,{color:Q.steel})}r.part(a,EN([[.17,g-.03],[.17,g+.08],[.24,g+.09],[0,s]],{segments:14}),yP(0,0,0),{color:Q.mid});let _=c+.09;for(let e of[-.19,.19])r.rod(i,[e,0,_],[e,u+.35,_],.02,{segments:6,color:Q.dark});for(let e=.35;e<u+.2;e+=.3)r.rod(i,[-.19,e,_],[.19,e,_],.013,{segments:5,color:Q.dark})},bF=(t,n)=>{let r=new bP(t,n),{paint:i}=r.materials,{steel:a}=r.own,{w:o,h:s}=r;r.contact(0,0,o,o,.4,.45),r.box(i,0,0,0,o,.14,o,{color:Q.mid,bevel:.02}),r.part(i,EN([[.11,.14],[.055,.3],[.055,s*.5],[.036,s*.52],[.036,s*.82],[.018,s*.84],[.012,s]],{segments:10}),yP(0,0,0),{color:Q.light});let c=s*.72;r.rod(a,[0,c,.35],[0,c,-1.15],.016,{segments:6,color:Q.steel});for(let e=0;e<7;e++){let t=.52-e*.045,n=.28-e*.22;r.rod(a,[-t,c+.02,n],[t,c+.02,n],.009,{segments:5,color:Q.steel})}for(let[e,t]of[s*.42,s*.6].entries()){let n=.6+e*2.4,[o,s]=[Math.sin(n),Math.cos(n)];r.box(i,o*.16,t,s*.16,.2,.78,.09,{color:Q.white,bevel:.025,turn:n}),r.rod(a,[0,t+.4,0],[o*.14,t+.4,s*.14],.02,{segments:6,color:Q.mid})}for(let t=0;t<3;t++){let n=t/3*e+.5,[o,c]=[Math.sin(n),Math.cos(n)];r.rod(a,[0,s*.5,0],[o*1.3,.05,c*1.3],.007,{segments:4,color:Q.mid}),r.box(i,o*1.3,0,c*1.3,.16,.08,.16,{color:Q.mid})}r.part(i,EN([[.03,0],[.05,.03],[.05,.1],[0,.14]],{segments:10,crease:60}),yP(0,s*.84,0),{color:J.orange})},xF=(t,n)=>{let r=new bP(t,n),{paint:i}=r.materials,{steel:a}=r.own,{w:o,h:s}=r,c=o*.5,l=s*.56;r.contact(0,0,.9,.9,.5,.45),r.box(i,0,0,0,.95,.12,.95,{color:Q.mid,bevel:.02}),r.rod(i,[0,.1,0],[0,l,0],.075,{segments:12,color:Q.steel});for(let e of[-.36,.36])r.rod(a,[e,.12,.34],[0,l*.75,0],.024,{segments:6,color:Q.mid});let u=c*.32,d=Array.from({length:7},(e,t)=>[t/6*c,(t/6)**2*u]),f=yP(0,l+.12,0,.75,.95);r.part(i,EN(d,{segments:32,crease:60}),f,{color:Q.light});let p=d.map(([e,t])=>[e,t+.018]).reverse();r.part(i,EN([[c,u-.004],...p],{segments:32,crease:60}),f,{color:Q.white});let m=c*.8,h=(e,t,n)=>new z(e,t,n).applyMatrix4(f).toArray();for(let t=0;t<3;t++){let n=t/3*e;r.rod(a,h(Math.sin(n)*c*.86,u*.74,Math.cos(n)*c*.86),h(0,m,0),.012,{segments:5,color:Q.mid})}r.part(i,EN([[0,m-.12],[.07,m-.12],[.055,m+.06],[0,m+.08]],{segments:12}),f,{color:Q.dark}),r.part(a,EN([[.14,-.14],[.14,.02]],{segments:12}),f,{color:Q.mid})},SF=(e,t)=>{let n=new bP(e,t),{paint:r}=n.materials,{steel:i}=n.own,{w:a,h:o,d:s}=n,c=.08;n.contact(0,0,a-.08,s-.08,.4,.5);for(let e of[-1,0,1])n.box(r,e*(a/2-.12),0,0,.12,.09,s-.06,{color:Q.dark});n.box(r,0,c,0,a-.05,o-c-.02,s-.05,{color:Q.light,bevel:.03});let l=o*.74;n.box(r,0,l-.012,0,a-.03,.024,s-.03,{color:Q.dark,bevel:.004});let u=uF[e.variant%uF.length];for(let[e,t,d]of[[$.front,a,s/2],[$.back,a,s/2],[$.right,s,a/2],[$.left,s,a/2]]){let a=(t,n,r)=>e(0,0,0).multiply(yP(t,n,d+r));for(let e of[-.3,0,.3])n.part(r,TN(.07,l-c-.1,.03,.01),a(e*t,(l+c)/2-.01,-.02),{color:Q.white});for(let e of[-.2,.2])n.part(i,TN(.09,.13,.03,.008),a(e*t,l,-.014),{color:Q.mid});n.paint(r,new n_(t-.2,.07),a(0,(l+o)/2,-.022),u)}for(let e of[-1,1])for(let t of[-1,1])for(let r of[c,o-.13])n.box(i,e*(a/2-.065),r,t*(s/2-.065),.13,.13,.13,{color:Q.mid,bevel:.03})},CF=[5214044,4160853,6792808,5937784];function wF(e,t){let n=new t_(e,3),r=n.getAttribute(`position`),i=new Float32Array(r.count*3),a=new z;for(let e=0;e<r.count;e++){a.fromBufferAttribute(r,e);let t=Math.sin(a.x*31+a.y*17)*Math.sin(a.z*29-a.y*23);a.multiplyScalar(1+t*.055),r.setXYZ(e,a.x,a.y,a.z)}n.computeVertexNormals();for(let n=0;n<r.count;n+=3){let a=.68+.26*((r.getY(n)+r.getY(n+1)+r.getY(n+2))/3/e)+t()*.16;i.fill(a,n*3,n*3+9)}return n.setAttribute(`color`,new ud(i,3)),n}function TF(t){let n=[];for(let r=0;r<5;r++){let i=r/5*e,[a,o]=[Math.sin(i),Math.cos(i)],s=(e,t,n)=>[a*e+o*n,t,o*e-a*n],[c,l]=[s(0,0,-.014),s(0,0,.014)],[u,d]=[s(.06,t*.62,-.011),s(.06,t*.62,.011)],f=s(.17,t,0);for(let e of[[c,l,d],[c,d,u],[u,d,f]])n.push(...e.flat(),...[...e].reverse().flat())}let r=new Ed;return r.setAttribute(`position`,new H(n,3)),r.computeVertexNormals(),r}var EF={acUnit:hF,fanCluster:gF,duct:_F,waterTank:yF,antenna:bF,dish:xF,crate:SF,planter:(t,n)=>{let r=new bP(t,n),{paint:i}=r.materials,{w:a,h:o,d:s}=r,c=u(t.variant*97+Math.round(t.x*13)),l=o*.66,d=.1;r.contact(0,0,a-.1,s-.1,.45,.5),r.box(i,0,0,0,a-.14,.07,s-.14,{color:Q.dark});for(let e of[-1,1])r.box(i,0,.06,e*(s/2-d/2),a,l-.06,d,{color:Q.white,bevel:.018}),r.box(i,e*(a/2-d/2),.06,0,d,l-.06,s-d*2+.02,{color:Q.white,bevel:.018});r.box(i,0,.1,0,a-d*2,l-.17,s-d*2,{color:4866104,ao:0});let f=Math.round(a/.5);for(let t=0;t<f;t++){let n=.38+c()*.08,l=-a/2+d+.36+t*(a-d*2-.72)/(f-1),u=(t%2?1:-1)*s*.17,p=wF(n,c);r.part(i,p,yP(l,o-n*.86,u,c()*e),{color:CF[t%CF.length],ao:0})}for(let t=0;t<26;t++){let n=(c()-.5)*(a-.4),o=(t%2?-1:1)*s*(.16+c()*.16),u=(c()-.5)*.7;r.part(i,TF(.42+c()*.26),yP(n,l-.1,o,c()*e,u*.4,u),{color:0x9dbb74,ao:0})}},bannerFlag:(e,t)=>{let n=new bP(e,t),{paint:r}=n.materials,{steel:i}=n.own,{w:a,h:o}=n,s=Math.sign(Math.cos(e.yaw)*TO.x-Math.sin(e.yaw)*TO.z)||1,c=-s*(a/2-.06);n.contact(c,0,.34,.34,.3,.45),n.part(r,EN([[.2,0],[.2,.05],[.07,.09],[.07,.3],[.045,.32]],{segments:16}),yP(c,0,0),{color:Q.mid}),n.part(r,EN([[.042,.3],[.03,o],[.052,o+.02],[.052,o+.07],[0,o+.11]],{segments:10}),yP(c,0,0),{color:Q.light});let l=a-.12,u=e.route?o*.56:.95;(function(e,t,n,r,i){let a=nF.get(e.group);a||nF.set(e.group,a=new eF(e)),a.add(t,n,r,i)})(t,new z(c+s*.045,o-.12,0).applyMatrix4(n.world(new B)),l,u,e.route?J.red:a9(e.accent));for(let e of[o-.14,o-.1-u])n.part(i,rP(.03,.055,.04,10,.004),yP(c,e,0),{color:Q.dark})}},eI=.012,tI=(e,t)=>{let n=new bP(e,t),{w:r,d:i}=n,a=r*.4,o=[.09,.125,.165].map(e=>e*i),s=(i-a-o[0])/2;o.forEach((e,t)=>{let o=new r_(uP(r,a,e)).translate(0,i/2-(2-t)*s,0);n.paint(n.materials.decalRed,o,$.up(0,eI,0))})},nI=(e,t)=>{let n=new bP(e,t),{w:r,h:i,d:a}=n,o=n.materials.decalRed;if(i>a){n.grounded=!1;let e=Math.round(r/2.5);for(let t=0;t<e;t++){let o=((t+.5)/e-.5)*r;n.box(n.materials.red,o,0,0,r/e-.03,i,a,{bevel:.012})}}else n.paint(o,lP(-r/2,-a/2+.16,r/2,a/2),$.up(0,eI,0)),n.paint(o,lP(-r/2,-a/2,r/2,-a/2+.07),$.up(0,eI,0))},rI=0x9aa6b0,iI={1:[[[-.2,.76],[.06,1],[.06,0]]],2:[[...sP(0,.72,.28,.28,170,-38,18),[-.29,0],[.3,0]]],3:[[...sP(-.02,.76,.25,.24,160,-90,16)],[...sP(-.02,.26,.3,.26,90,-160,18)]],4:[[[.12,0],[.12,1],[-.3,.3],[.3,.3]]],5:[[[.24,1],[-.2,1],[-.24,.56],...sP(-.02,.32,.31,.32,128,-150,20)]],6:[[[.16,1],...sP(0,.31,.3,.31,158,518,30)]]},aI={arrow:tI,edgeStrip:nI,numeral:(e,t)=>{let n=new bP(e,t),{w:r,d:i}=n,a=e.text??``,o=i*.84,s=o*.075,c=$.up(0,eI,0);for(let e of iI[a]??[]){let t=e.map(([e,t])=>[e*o,i/2-o+s/2+t*(o-s)]);n.paint(n.own.sign,oP(t,s),c,rI)}let l=t.level.checkpoints.length,u=Math.min(r,o*.72)/l,d=u*.66;for(let e=0;e<l;e++){let t=(e-(l-1)/2)*u,r=-i/2,o=e+1<=Number(a);n.paint(n.own.sign,lP(t-d/2,r,t+d/2,r+(o?d*.5:d*.12)),c,rI)}},finishPad:(t,n)=>{let r=new bP(t,n),{w:i,d:a}=r,o=r.materials.decalRed,s=$.up(0,eI,0),c=.24,l=a/2-c-.2,u=lP(-i/2+c,-a/2+c,i/2-c,a/2-c);u.holes.push(new ph().absarc(0,0,l,0,e)),r.paint(o,u,s);let d=new mh().absarc(0,0,l-.09,0,e),f=(e,t,n,r)=>{let[i,a]=[Math.sin(e),Math.cos(e)];return new ph([[t,-r],[n,-r],[n,r],[t,r]].map(([e,t])=>new R(i*e+a*t,a*e-i*t)))};for(let t=0;t<12;t++){let n=t%3==0;d.holes.push(f(t/12*e,l-(n?.62:.45),l-.2,n?.07:.04))}d.holes.push(f(0,-.28,l-.8,.065)),r.paint(o,d,s);let[p,m]=[i/2-.045,a/2-.045];r.paint(o,oP([[-p,-m],[p,-m],[p,m],[-p,m]],.09,!0),s)}},oI=new B().makeRotationZ(-Math.PI/2),sI=new B().makeBasis(new z(0,0,1),new z(1,0,0),new z(0,1,0));function cI({piece:e,context:t}){let[n,r]=[Math.cos(e.yaw),-Math.sin(e.yaw)],i=1/0,a=-1;for(let o of t.level.pieces){if(o.kind!==`wallPanel`)continue;let t=(o.x-e.x)*n+(o.z-e.z)*r,s=Math.hypot(o.x-e.x,o.z-e.z);s>=i||(i=s,a=t>0?-1:1)}return a}function lI(t,n,r,i,a){let o=Math.max(2,Math.round((i-r)/.11))*8;return Array.from({length:o+1},(s,c)=>{let l=c/8*e;return[t+Math.cos(l)*a,r+(i-r)*c/o,n+Math.sin(l)*a]})}var uI={pipe:(t,n)=>{let r=new bP(t,n),{red:i,paint:a}=r.materials,{steel:o}=r.own,s=r.h/2,c=s-.035,l=r.w/2,u=e=>yP(e,s,0).multiply(oI);r.contact(0,0,r.w-.1,.12,.42,.6),r.part(i,EN([[c,0],[c,r.w-.08]],{segments:26}),u(-l+.04),{ao:.5});let d=Math.max(2,Math.round(r.w/2.9)),f=(r.w-.1)/d;for(let t=0;t<=d;t++){let n=-l+.05+t*f,p=t===0||t===d;for(let e of p?[t===0?1:-1]:[-1,1]){r.part(i,tP(c,s,.05,26,.01),u(n+e*.03-.025),{color:aM.frame});let t=e>0?[[c+.02,0],[c,.03]]:[[c,0],[c+.02,.03]];r.part(i,EN(t,{segments:26}),u(n+(e>0?.055:-.085)))}r.part(a,EN([[s-.018,0],[s-.018,.012]],{segments:26}),u(n-.006),{color:Q.black});for(let t=0;t<10;t++){let i=(t+.5)/10*e,a=s-.018,[c,l]=[s+Math.cos(i)*a,Math.sin(i)*a];r.rod(o,[n-.066,c,l],[n+.066,c,l],.012,{segments:6,color:Q.steel})}if(p){let e=t===0?-1:1,a=EN([[s,0],[s,.03],[s*.55,.045],[0,.05]],{segments:26});r.part(i,a.applyMatrix4(new B().makeRotationZ(e<0?Math.PI:0)),u(n),{color:aM.frame})}else for(let e of[-1,1]){let t=EN([[c+.003,0],[c+.003,.09]],{segments:26});r.part(r.own.sign,t,u(n+e*.24-.045),{ao:.5})}}for(let t=0;t<d;t++){let n=-l+.05+(t+.5)*f;r.box(o,n,0,0,.22,.035,r.d+.04,{color:Q.mid});for(let e of[-1,1]){let t=new Tg(cP([[0,0],[.2,0],[.07,.2],[0,.12]]),{depth:.1,bevelEnabled:!1}).translate(.06,0,-.05);r.part(o,t,yP(n,.035,0,e*Math.PI/2),{color:Q.mid}),r.bolt(o,$.up(n-.07,.036,e*(r.d/2-.02)),.018,Q.steel),r.bolt(o,$.up(n+.07,.036,e*(r.d/2-.02)),.018,Q.steel)}let i=EN([[c,-.035],[c+.012,-.035],[c+.012,.035],[c,.035]],{segments:20,arc:e*.62});r.part(o,i,yP(n,s,0).multiply(sI),{color:Q.steel})}},overheadDuct:(e,t)=>{let n=new bP(e,t);n.grounded=!1;let{red:r,paint:i}=n.materials,{sign:a,steel:o}=n.own,{w:s,h:c,d:l}=n,u=.15,d=.055,f=Math.max(3,2*Math.round((s/1.95-1)/2)+1),p=s/f;for(let e=0;e<f;e++){let t=-s/2+(e+.5)*p,i=p-.05,o=c-u-.03,m=u+o/2,h=e===(f-1)/2,g=h?.001:.045;if(n.part(r,iP(i+.05,o,g),$.front(t,m,l/2-d)),n.part(r,iP(i+.05,o,g),$.back(t,m,-l/2+d)),n.part(r,iP(i+.05,l-.06,.022),$.up(t,c-.03,0)),n.part(r,iP(i+.05,l-.06,.001),$.down(t,.02,0)),h)for(let e of[0,1]){let r=m-o*.36+e*o*.34,i=new r_(uP(.95,o*.26,o*.17)).rotateZ(Math.PI);n.paint(a,i,$.front(t,r,l/2-d+.004)),n.paint(a,i.clone(),$.back(t,r,-l/2+d-.004))}}for(let e=0;e<=f;e++){let t=e===0||e===f?.09:.075,i=xs.clamp(-s/2+e*p,-s/2+t/2,s/2-t/2);for(let e of[-1,1]){let a=e*(l/2-.03);n.box(r,i,.13999999999999999,a,t,c-u+.01,.06,{color:aM.frame,bevel:.01});for(let t=0;t<4;t++){let r=.25+(c-u-.2)*t/3;n.bolt(o,e>0?$.front(i,r,l/2):$.back(i,r,-l/2),.014,Q.light)}}n.box(r,i,c-.045,0,t,.045,l-.1,{color:aM.frame,bevel:.01}),n.box(r,i,0,0,t,.035,l-.1,{color:aM.frame,bevel:.008})}for(let e of[-1,1]){let t=e*(l/2-.035);n.box(i,0,0,t,s,u,.07,{color:Q.white,bevel:.016});let r=Math.floor((s/2-.35)/.44);for(let t=0;t<r;t++)for(let r of[-1,1]){let i=.35+t*.44,a=.11599999999999999,o=cP([[i,0],[i+.17,0],[i+.17+a,a],[i+a,a]].map(([e,t])=>[e*r,t]));n.paint(n.materials.decalRed,o,e>0?$.front(0,.017,l/2+.002):$.back(0,.017,-l/2-.002))}}for(let e of[-1,1]){let t=e>0?$.right:$.left;n.part(r,aP(l-.1,c-.08,.05,9),t(e*(s/2-.06),c/2,0),{color:aM.frame})}},post:(e,t)=>{let n=new bP(e,t),{w:r,h:i,d:a}=n;if(e.route){let{red:e}=n.materials,{steel:t}=n.own;n.contact(0,0,r+.06,a+.06,.32,.5),n.box(e,0,0,0,r+.06,.035,a+.06,{color:aM.frame});for(let e of[-1,1])for(let i of[-1,1])n.bolt(t,$.up(e*(r/2-.03),.035,i*(a/2-.02)),.022,Q.steel);for(let t of[-1,1])n.box(e,0,.035,t*(a/2-.0275),r,i-.035,.055,{bevel:.012});n.box(e,0,.035,0,.06,i-.035,a-.1,{color:aM.deep}),n.box(e,0,i-.04,0,r,.04,a,{color:aM.frame});for(let t of[.035,i-.2])n.box(e,0,t,0,r-.06,.02,a-.1,{color:aM.frame});n.paint(n.own.sign,new n_(r-.05,.1),$.front(0,i*.62,a/2+.003)),n.paint(n.own.sign,new n_(r-.05,.1),$.back(0,i*.62,-a/2-.003));return}let{paint:o}=n.materials,{steel:s}=n.own;n.contact(0,0,r+.3,a+.3,.6,.5),n.box(o,0,0,0,r+.3,.12,a+.3,{color:Q.mid}),n.box(o,0,.1,0,r,i-.1,a,{color:Q.light,bevel:.05});let c=cI(n);for(let e=4;e<i-1;e+=4)n.box(s,0,e-.18,0,r+.06,.36,a+.06,{color:Q.steel,bevel:.02});for(let[e,t]of[[i*.78,4.6],[i*.42,2.8]])n.bar(o,[c*r*.5,e,0],[c*t,.1,0],.26,{color:Q.light,bevel:.03}),n.box(o,c*t,0,0,.8,.16,.6,{color:Q.mid})},vaultBox:(e,t)=>{let n=new bP(e,t),{red:r,paint:i}=n.materials,{sign:a}=n.own,{w:o,h:s,d:c}=n,l=.1,u=.03,d=s-.02;n.contact(0,0,o-.12,c-.14,.5,.55),n.box(i,0,0,0,o-.12,.12000000000000001,c-.14,{color:Q.black});let f=(o-.03)*.31,p=o-.03-f*2;for(let[e,t]of[[-(p+f)/2,f],[0,p],[(p+f)/2,f]]){n.box(r,e,l,0,t-.018,d-l,c-u*2,{bevel:.055});for(let i of[!1,!0]){let o=(t,n)=>i?$.back(e,t,-(c/2-u)-n):$.front(e,t,c/2-u+n);if(e!==0){let[e,i]=[t-.42,s-l-.42],a=.23+i/2;n.part(r,aP(e,i,.024,6),o(a,.006));let[c,u]=[e/2+.03,i/2+.03];n.paint(r,oP([[-c,-u],[c,-u],[c,u],[-c,u]],.05,!0),o(a,.008),aM.frame)}else{let e=s-l-.34;for(let t of[0,1])n.paint(a,uP(.95,e*.34,e*.23),o(.23+e*(1-t*.42),.003))}n.paint(a,new n_(t-.13,.035),o(d-.1,.003))}}n.box(r,0,.13,0,o-.2,d-l-.1,c-.2,{color:aM.gap});let m=c-.26;for(let e=0;e<5;e++){let t=(e-2)*(m/5);n.box(i,0,s-.032,t,o-.3,.032,m/5-.022,{color:Q.black,bevel:.008})}},ramp:(e,t)=>{let n=new bP(e,t),{red:r,paint:i}=n.materials,{steel:a}=n.own,{w:o,h:s,d:c}=n,l=Math.atan2(s,c),u=Math.hypot(s,c),d=.06,f=e=>s*(.5-e/c),p=(e,t,n)=>yP(e,s/2,0,0,l).multiply(yP(0,-n,-t));n.contact(0,.2,o-.2,c-.6,.35,.55),n.part(r,TN(o,d,u,.012),p(0,0,d/2),{ao:0}),n.rod(r,[-o/2,s-.045,-c/2+.045],[o/2,s-.045,-c/2+.045],.045,{segments:10,color:aM.frame});let m=new B().makeRotationX(-Math.PI/2),h=(e,t)=>p(e,t,-.004).multiply(m);for(let e of[-1,1])n.paint(n.own.sign,new n_(.07,u-.3),h(e*(o/2-.16),0));for(let e of[-.75,.3,1.35])n.paint(n.own.sign,uP(1.7,.62,.36),h(0,e+.35));let[g,_]=[c/2-.55,-c/2+.12];for(let e of[-1,1]){let t=e*(o/2-.06);n.bar(r,[t,.05,g],[t,.05,-c/2+.04],.1,{color:aM.frame}),n.bar(r,[t,f(g)-.11,g],[t,f(_)-.11,_],.08,{color:aM.frame});let i=cP([[g,0],[_,0],[_,f(_)-.1],[g,f(g)-.1]].map(([t,n])=>[-e*t,n])),s=e>0?$.right:$.left;n.part(r,new r_(i),s(e*(o/2-.42),0,0),{color:aM.gap});let l=cP([[c/2-.05,0],[g-.1,0],[g-.1,f(g-.1)-.03]].map(([t,n])=>[-e*t,n]));n.part(r,new r_(l),s(e*(o/2-.015),0,0),{color:aM.frame});for(let i of[_+.03,-.75,.55])if(n.bar(r,[t,.08,i],[t,f(i)-.1,i],.08),i<.5){let t=e*(o/2-.24);n.hose(a,lI(t,i+.14,.1,f(i+.14)-d-.02,.075),.014,{color:Q.light,segments:5,steps:1}),n.box(a,t,0,i+.14,.2,.1,.2,{color:Q.mid})}n.bar(r,[t,.1,.55],[t,f(-.75)-.12,-.75],.05,{color:aM.frame}),n.bar(r,[t,.1,-.75],[t,f(_)-.14,_+.03],.05,{color:aM.frame})}n.part(r,aP(o-.3,s-.3,.04,8),$.back(0,.1+(s-.3)/2,_),{color:aM.deep}),n.box(i,0,0,_+.05,o-.1,.1,.1,{color:Q.black})}},dI=new B().makeRotationX(Math.PI/2),fI=(e,t)=>{let n=new bP(e,t);n.grounded=!1;let{red:r}=n.materials,{sign:i}=n.own,{w:a,h:o,d:s}=n,{side:c,height:l}=SP(e,t.level),u=c>0?$.right:$.left,d=a/2*c,f=.16;n.box(r,c*.03,.02,0,a-.14,o-.04,s-.04,{color:aM.gap});let p=Math.round((s-f*2)/3.05),m=Math.round((o-f*2)/2.5),[h,g]=[(s-f*2)/p,(o-f*2)/m];for(let e=0;e<p;e++)for(let t=0;t<m;t++){let i=-s/2+f+(e+.5)*h,a=f+t*g,o=0xf0f0f0+(e*5+t*3)%4*328965;n.box(r,d-c*.04,a+.014,i,.08,g-.028,h-.028,{bevel:.022,color:o})}for(let e of[-1,1])n.box(r,0,0,e*(s/2-f/2),a,o,.148,{bevel:.03,color:aM.frame}),n.box(r,0,e<0?0:o-f+.012,0,a,.148,s-f*2,{bevel:.03,color:aM.frame});n.paint(i,new n_(a-.09,o-.3),$.front(0,o/2,s/2-.003)),n.paint(i,new n_(.07,o-.3),u(d+c*.003,o/2,s/2-f/2));let _=l+2.6,v=Math.max(2,Math.round(s/6.4)),[y,b,x]=[.5,.34,.3],S=3*b+2*x+y,C=(e,t)=>n.paint(i,t,u(d+c*.004,_,-e)),w=-s/2+f+.15,T=(s-f*2-.3)/v;for(let e=0;e<v;e++){let t=w+e*T,n=t+T,r=n-S-.35;C((t+.3+r)/2,new n_(r-t-.3,.1));for(let e=0;e<3;e++)C(n-(2-e)*(b+x),new r_(uP(1.1,y,b)).rotateZ(c>0?-Math.PI/2:Math.PI/2))}for(let e=1;e<o;e+=(o-1.6)/3)n.box(r,-c*(a/2-.03),e,0,.06,.14,s-.5,{color:aM.deep})};function pI(e,t,n,r,i){let{red:a}=e.materials,{w:o,d:s,chord:c,brace:l}=i,u=Math.max(1,Math.round(n/i.bay)),d=n/u,f=(e,n,i,a)=>{let c=n*(o/2-a),l=t[2]+i*(s/2-a);return r===`y`?[t[0]+c,t[1]+e,l]:[t[0]+e,t[1]+c,l]},p=[[-1,-1],[1,-1],[1,1],[-1,1]];p.forEach(([t,r],i)=>{e.bar(a,f(0,t,r,c/2),f(n,t,r,c/2),c);let[o,s]=p[(i+1)%4];for(let n=0;n<=u;n++){let p=n*d;if(n>0&&n<u&&e.bar(a,f(p,t,r,c*.6),f(p,o,s,c*.6),l*1.2,{color:aM.frame}),n===u)continue;let[m,h]=(n+i)%2==0?[[t,r],[o,s]]:[[o,s],[t,r]];e.bar(a,f(p,m[0],m[1],c*.6),f(p+d,h[0],h[1],c*.6),l,{color:aM.frame})}})}var mI=(e,t)=>{let n=new bP(e,t),{red:r,paint:i}=n.materials,{steel:a}=n.own,{w:o,h:s,d:c}=n;n.contact(0,0,o+.06,c+.06,.6,.55),n.box(r,0,0,0,o+.06,.07,c+.06,{bevel:.016}),n.box(r,0,.07,0,o-.14,.05,c-.14,{color:aM.frame,bevel:.014});for(let e of[-1,1])for(let t of[-1,1])n.bolt(a,$.up(e*(o/2-.06),.07,t*(c/2-.2)),.035,Q.steel),n.bolt(a,$.up(e*(o/2-.2),.07,t*(c/2-.06)),.035,Q.steel);let l=s-.5;pI(n,[0,.12,0],l-.12,`y`,{w:o-.24,d:c-.24,bay:1.75,chord:.17,brace:.065});let[u,d,f,p]=[1.02,1.25,.36,.95],m=c/2-f/2;n.box(r,0,p,m,u,d,f,{bevel:.025}),n.box(r,0,p+d-.01,m,u+.05,.05,f+.03,{bevel:.015,color:aM.frame});let h=m+f/2,[g,_]=[u/2-.05,d/2-.05];n.paint(r,oP([[-g,-_],[g,-_],[g,_],[-g,_]],.014,!0),$.front(0,p+d/2,h+.003),aM.gap);for(let e of[-.14,.17])n.part(r,aP(.25,.72,.016,10),$.front(e,p+.62,h+.004));n.rod(a,[-.4,p+.55,h-.01],[-.4,p+.55,h+.03],.028,{segments:10,color:Q.black}),n.paint(n.own.sign,new n_(.2,.07),$.front(.3,p+d-.13,h+.004));for(let[e,t]of[-.36,-.29].entries()){let r=c/2-.3-e*.07;n.hose(i,[[t+.1,p+d,m],[t,p+d+.5,r],[t,s*.6,r],[t,l,r]],.026,{color:Q.black})}for(let e of[-.2,.2])n.rod(r,[-o/2+.06,.3,e],[-o/2+.06,l+.7,e],.022,{segments:6});for(let e=.5;e<l;e+=.32)n.rod(r,[-o/2+.06,e,-.2],[-o/2+.06,e,.2],.014,{segments:5});n.box(r,0,l,0,o,.12,c,{bevel:.03}),n.box(r,0,l+.12,0,.5,.38,.5,{color:aM.frame,bevel:.03}),n.rod(i,[0,s,0],[0,s+1.9,0],.025,{segments:6,color:Q.white});for(let e of[-1,1]){for(let t of[-1,1]){let[a,s]=[e*(o/2-.14),t*(c/2-.14)];n.rod(r,[a,l+.12,s],[a,l+.72,s],.03,{segments:6}),n.part(i,EN([[0,0],[.11,.03],[.13,.14],[.08,.24],[0,.27]],{segments:10,crease:70}),yP(a,l+.7,s),{color:Q.white})}n.bar(r,[e*(o/2-.14),l+.55,-c/2+.14],[e*(o/2-.14),l+.55,c/2-.14],.035),n.bar(r,[-o/2+.14,l+.55,e*(c/2-.14)],[o/2-.14,l+.55,e*(c/2-.14)],.035)}},hI=.34,gI=.8,_I={wallPanel:fI,mast:mI,gantry:(e,t)=>{let n=new bP(e,t),{red:r,paint:i}=n.materials,{steel:a}=n.own,{w:o,h:s,d:c}=n,l=hI,u=o/2-l/2,d={d:c,bay:.52,chord:.062,brace:.03};for(let e of[-1,1]){let t=e*u;n.contact(t,0,.44000000000000006,c+.1,.4,.5),n.box(r,t,0,0,.42000000000000004,.04,c+.08,{color:aM.frame});for(let e of[-1,1])for(let r of[-1,1])n.bolt(a,$.up(t+e*l*.42,.04,r*c*.44),.024,Q.steel);pI(n,[t,.04,0],s-l-.04,`y`,{w:l,...d}),n.box(r,t,s-l,0,l,l,c,{bevel:.03});let f=new Tg(cP([[0,0],[.42,0],[0,-.42]].map(([t,n])=>[-e*t,n])),{depth:.04,bevelEnabled:!1}).translate(0,0,-.02);n.part(r,f,yP(e*(o/2-l),s-l,0),{color:aM.frame}),n.box(i,t,1.5,0,.37,.3,c+.03,{color:Q.white,bevel:.01})}pI(n,[-u+l/2,s-l/2,0],o-l*2,`x`,{w:l,...d});let f=s-l;for(let e of[-.075,.075])n.box(r,e,f-.13,0,.03,.47000000000000003,.3,{bevel:.008});let p=EN([[0,-.03],[.13,-.03],[.13,-.02],[.095,0],[.13,.02],[.13,.03],[0,.03]],{segments:18});n.part(a,p,yP(0,f+.03,0,0,0,-Math.PI/2),{color:Q.steel}),n.rod(a,[-.12,f+.03,0],[.12,f+.03,0],.03,{segments:8,color:Q.dark})},finishGate:(t,n)=>{let r=new bP(t,n),{red:i,paint:a}=r.materials,{sign:o}=r.own,{w:s,h:c,d:l}=r,u=gI;for(let e of[-1,1]){let t=e*(s/2-u/2);r.contact(t,0,u,l,.6,.55),r.box(a,t,0,0,.8400000000000001,.1,l+.04,{color:Q.black,bevel:.02}),r.box(i,t,.1,0,u,c-.1,l,{bevel:.05});let n=e>0?$.left:$.right;for(let t=1;t<=12;t++){let i=new n_(t%3==0?.86:.5,.055);r.paint(o,i,n(e*(s/2-u-.003),t*(c-u)/12.6,0))}}r.box(i,0,c-u,0,s-u*2+.1,u,l-.006,{bevel:.05});let d=.2,[f,p]=[s/2-d,c-d],m=[[-f,.14],[-f,p],[f,p],[f,.14]];r.paint(o,oP(m,.09),$.front(0,0,l/2+.003)),r.paint(o,oP(m,.09),$.back(0,0,-l/2-.003));let h=c+.05,g=1.32,_=l+.24,v=(e,t)=>yP(0,e,t).multiply(dI);r.part(i,rP(1.22,1.44,_,44,.03),v(h,-_/2)),r.part(a,EN([[0,0],[g,0],[g,_-.1],[0,_-.1]],{segments:44}),v(h,-_/2+.05),{color:Q.white});for(let t of[$.front,$.back]){let n=(_/2-.045)*(t===$.front?1:-1);for(let i=0;i<12;i++){if(i===0)continue;let a=new n_(i%3==0?.09:.05,i%3==0?.24:.15).translate(0,1.02,0);r.paint(r.materials.decalRed,a.rotateZ(-i/12*e),t(0,h,n))}r.paint(r.materials.decalRed,cP([[-.075,-.2],[.075,-.2],[.035,1.1600000000000001],[-.035,1.1600000000000001]]),t(0,h,n)),r.paint(r.materials.decalRed,new hm(.15,20),t(0,h,n))}for(let e=0;e<13;e++){let t=(e+.5-6.5)/13*2.62,n=e%2==0,a=e===6?2.15:n?1.5:.95,o=1.74,[s,c]=[.07,.07+a*.055],l=new Tg(cP([[-s,o],[s,o],[c,o+a],[-c,o+a]]),{depth:.3,bevelSize:.02,bevelThickness:.02,bevelSegments:1});r.part(i,l.translate(0,0,-.15).rotateZ(-t),yP(0,h,0),{ao:0}),r.rod(i,[Math.sin(t)*g,h+Math.cos(t)*g,0],[Math.sin(t)*o,h+Math.cos(t)*o,0],.035,{segments:6})}}},vI={...uI,..._I,...aI,...EF},yI=(e,{batch:t,materials:n})=>{t.box(e.route?n.red:n.paint,{...e,color:e.route?0xffffff:J.offWhite})},bI=class{group=new xl;updates=[];constructor(e,t){let n={...xN,...vI},r=new Map,i=n=>{let i=r.get(n);return i||r.set(n,i=new aT),{batch:i,materials:t,level:e,group:this.group,onUpdate:e=>this.updates.push(e)}};for(let t of e.pieces)(n[t.kind]??yI)(t,i(t.section));hP(i(6));for(let e of r.values())e.build(this.group)}update(e){for(let t of this.updates)t(e)}dispose(){sT(this.group)}},xI=1/47,SI=2.5,CI=.6,wI=.35,TI=.25,EI=.88,eL=2,tL=class{average=1/60;slowTime=0;settle=CI;initial=0;settled=!1;fastTime=0;helped=!1;reset(){this.average=1/60,this.slowTime=0,this.settle=CI,this.initial=0,this.settled=!1,this.fastTime=0,this.helped=!1}update(e,t){if(this.settled)return null;let n=Math.min(e,TI);if(this.settle>0)return this.settle-=n,null;this.average+=(n-this.average)*(1-Math.exp(-n/wI));let r=this.average>xI;if(this.slowTime=r?this.slowTime+n:0,this.fastTime=r?0:this.fastTime+n,t!==`high`&&this.fastTime>eL&&(this.helped=!0),this.slowTime<SI)return null;let i=this.average;return this.average=1/60,this.slowTime=this.fastTime=0,this.settle=CI,t===`high`?(this.initial=i,`medium`):t===`medium`?`low`:(this.settled=!0,!this.helped&&i>this.initial*EI?`high`:null)}},nL=2.4,rL=.45,iL=.8,aL=2,oL={hop:{keys:[`Space`],text:`Jump over it`},vault:{keys:[`E`],text:`Vault over it`},slide:{keys:[`Ctrl`,`C`],text:`Slide under it`},climb:{keys:[`Space`],text:`Jump, then hold W to climb`}},sL={keys:[`Space`],text:`Jump off the wall`},cL=class{shown=null;place=null;readingTime=0;stuckTime=0;help=null;wallJumps=0;reset(){this.shown=this.place=this.help=null,this.readingTime=this.stuckTime=0}handleEvent(e){e.type===`wallJump`&&this.wallJumps++}update(e,t,n,r){return this.readingTime-=e,this.updateHelp(e,t,n),r&&r!==this.place&&this.show(r),this.place=r,this.help?this.help:t.state===`wallRun`&&this.wallJumps<aL?sL:(this.shown&&this.shown!==r&&this.readingTime<=0&&(this.shown=null),this.shown)}show(e){this.shown=e,this.readingTime=nL}updateHelp(e,t,n){let r=t.speed<iL?t.obstacleAhead():null;r?(this.stuckTime=n?this.stuckTime+e:0,this.stuckTime>rL&&(this.help=oL[r])):(this.stuckTime=0,t.speed>iL*2&&(this.help=null))}},lL=4,uL=450,dL=class{pointer;events;action=null;attempts=0;busy=!1;constructor(e,t){this.pointer=e,this.events=t}async request(e){if(this.action=e,this.attempts=0,!this.busy){this.busy=!0;try{for(;this.isWanted();)await this.attempt()}finally{this.busy=!1}}}cancel(){this.action=null}isWanted(){return this.action!==null}async attempt(){let e=await this.pointer.lock(),{action:t}=this;e?(this.action=null,t?t():this.pointer.unlock()):t&&++this.attempts<lL?(this.events.onWaiting(),await new Promise(e=>setTimeout(e,uL))):t&&(this.action=null,this.events.onFailed())}},fL=5,pL=9,mL=42,hL=4,gL=9,_L=118,vL=50,yL=class{camera;level;flight;target=new z;constructor(e,t){this.camera=e,this.level=t,this.flight=bL(t)}fly(e,t,n){let r=(this.flight.length-1)*hL-mL,i=n?_L:e*fL%r,{x:a,y:s,z:c}=this.sample(i),l=this.sample(i+mL);return this.camera.position.set(a,s,c),this.target.set(l.x,l.route,l.z),this.aim(52,t),n?0:1-o(Math.min(i,r-i),0,gL)}watchFinish(e,t,n){let{finish:r}=this.level,i=r.yaw+.16+(n?0:.11*Math.sin(e*.11)),a=r.x+Math.sin(i)*vL,o=r.z+Math.cos(i)*vL;this.camera.position.set(a,r.y+5,o),this.target.set(r.x,r.y+21,r.z),this.aim(62,t,!0)}aim(e,n,r=!1){let{camera:i,target:a}=this,o=a.x-i.position.x,s=a.y-i.position.y,c=a.z-i.position.z,l=s/Math.hypot(o,c),u=Math.tan(e*t/2),d=n.y*2-1;i.fov=e,i.rotation.set(r?0:Math.atan(l)+Math.atan(d*u),Math.atan2(-o,-c),0,`YXZ`),i.updateProjectionMatrix();let{elements:f}=i.projectionMatrix;f[8]=1-n.x*2,r&&(f[9]=l/u+d),i.projectionMatrixInverse.copy(i.projectionMatrix).invert()}sample(e){let t=Math.min(e/hL,this.flight.length-1.001),n=this.flight[Math.floor(t)],r=this.flight[Math.floor(t)+1],a=t-Math.floor(t);return{x:i(n.x,r.x,a),y:i(n.y,r.y,a),route:i(n.route,r.route,a),z:i(n.z,r.z,a)}}};function bL(e){let t=[],{path:n}=e,r=0;for(let a=1;a<n.length;a++){let o=n[a-1],s=n[a],c=Math.hypot(s.x-o.x,s.z-o.z),l=r;for(;l<c;l+=hL){let n=l/c,r=i(o.x,s.x,n),a=i(o.z,s.z,n),u=i(o.y,s.y,n),d=u+pL;for(let t of e.colliders){let e=Math.hypot(t.hw,t.hd)+6;Math.hypot(t.x-r,t.z-a)<e&&(d=Math.max(d,t.y1+3))}t.push({x:r,y:d,route:u,z:a})}r=l-c}return xL(xL(t))}function xL(e){return e.map((t,n)=>{let r={x:0,y:0,route:0,z:0};for(let t=-4;t<=4;t++){let i=e[Math.min(e.length-1,Math.max(0,n+t))];r.x+=i.x,r.y+=i.y,r.route+=i.route,r.z+=i.z}return{x:r.x/9,y:r.y/9,route:r.route/9,z:r.z/9}})}var SL=.1,CL=.42,wL=bt(),TL=class{level=uA();state=new CC;settings=bC();stage;player;input;moveSource;materials=new o9;checkpoints;levelArt;city;view;showcase;body;audio=new yt;hud;menu;mouse;hints=new cL;autoQuality=new tL;animationFrame=0;lastFrame=0;accumulator=0;time=0;respawnTimer=0;fade=0;currentHint=null;appliedQuality=null;constructor(e,t){this.stage=new mC(e),this.checkpoints=new Ew(this.level),this.levelArt=new bI(this.level,this.materials),this.city=new wk(this.level,this.materials),this.stage.scene.add(this.levelArt.group,this.city.group);let n=new vn(this.level.colliders);this.player=new er(n,this.level.ziplines),this.player.onEvent=this.onPlayerEvent,this.view=new vr(this.stage.camera),this.showcase=new yL(this.stage.camera,this.level),this.body=new u7(this.materials,n,this.level.ziplines),this.stage.scene.add(this.body.group),this.input=new en(this.stage.renderer.domElement),this.moveSource=this.input,this.input.onLockChange=this.onLockChange,this.input.onRestart=()=>this.restartFromCheckpoint(),this.mouse=new dL(this.input,{onWaiting:()=>this.menu.setMessage(`One moment, the browser is releasing the mouse…`),onFailed:()=>this.menu.setMessage(`The mouse could not be captured. Click again to continue.`)}),this.hud=new sw(t),this.menu=new xw(t,this.settings,{onStart:()=>this.play(()=>this.beginRun()),onResume:()=>this.play(()=>this.enterRunning()),onRestartCheckpoint:()=>this.play(()=>{this.enterRunning(),this.restartFromCheckpoint()}),onRestartRun:()=>this.play(()=>this.beginRun()),onQuit:()=>this.quitToMenu(),onNavigate:()=>this.mouse.cancel(),onSettingsChanged:()=>{this.applySettings(),xC(this.settings)},onHover:()=>this.audio.uiHover(),onClick:()=>{this.audio.unlock(),this.audio.uiClick()}}),this.applySettings(),this.placeAtCheckpoint(0),this.menu.showMain(this.state.best?.time??null),window.addEventListener(`beforeunload`,this.onBeforeUnload),document.addEventListener(`visibilitychange`,this.onVisibilityChange)}start(){this.warmUp(),this.lastFrame=performance.now();let e=t=>{this.animationFrame=requestAnimationFrame(e);let r=n((t-this.lastFrame)/1e3,0,1);this.lastFrame=t,this.adjustQuality(r),this.advance(Math.min(r,SL)),this.stage.render(this.time)};this.animationFrame=requestAnimationFrame(e)}warmUp(){this.view.update(0,1,this.player,this.input.yaw,this.input.pitch,this.settings),this.body.group.visible=!0,this.body.update(0,this.player,this.stage.camera,this.settings.reducedMotion),this.stage.renderer.compile(this.stage.scene,this.stage.camera),this.stage.render(this.time),this.audio.prepare()}play(e){this.mouse.request(()=>{e(),this.settings.fullscreen&&!document.fullscreenElement&&this.enterFullscreen()})}beginRun(){this.hud.reset(),this.placeAtCheckpoint(0),this.fade=1,this.enterRunning()}enterRunning(){this.state.phase=`running`,this.accumulator=0,this.input.clear(),this.input.active=!0,this.menu.hide(),this.hud.setVisible(!0)}pause(){this.state.phase===`running`&&(this.state.phase=`paused`,this.input.active=!1,this.input.clear(),this.menu.showPause())}quitToMenu(){this.mouse.cancel(),this.state.phase=`menu`,this.input.active=!1,this.hud.setVisible(!1),this.placeAtCheckpoint(0),this.menu.showMain(this.state.best?.time??null)}finishRun(){let e=this.state.finish(this.checkpoints.sections);this.fade=1,this.input.active=!1,this.input.clear(),this.input.unlock(),this.hud.setVisible(!1),this.menu.showFinish(e),this.audio.finish(e.isNewBest)}async enterFullscreen(){try{await document.documentElement.requestFullscreen(),await navigator.keyboard?.lock?.([`KeyW`,`KeyA`,`KeyS`,`KeyD`,`ControlLeft`,`ControlRight`])}catch{}}restartFromCheckpoint(){this.state.phase===`running`&&(this.placeAtCheckpoint(this.state.checkpoint),this.fade=.85,this.audio.respawn())}placeAtCheckpoint(e){e===0&&this.state.resetRun();let t=this.checkpoints.get(e);this.player.respawn(t.spawn,t.yaw),this.input.setLook(t.yaw,0),this.input.clearPresses(),this.view.reset(),this.body.reset(),this.accumulator=0,this.respawnTimer=0,this.hints.reset(),this.showHint(null),this.showSection(t)}showSection({section:e}){this.hud.setSection(e-1,this.checkpoints.sections.length)}showHint(e){e!==this.currentHint&&(this.currentHint=e,this.hud.setHint(e))}advance(e){this.time+=e,this.state.phase===`running`&&this.simulate(e);let{phase:t}=this.state,n=this.updateCamera(e);this.audio.update(e,{state:this.player.state,speed:this.player.speed,verticalSpeed:this.player.velocity.y,playing:t===`running`&&this.respawnTimer<=0}),this.levelArt.update(this.time),this.city.update(this.time);let r=this.respawnTimer>0;this.fade=c(this.fade,+!!r,e*(r?3.4:2.6)),this.stage.post.fade=Math.max(o(this.fade),n),this.stage.post.speed=t===`running`&&!this.settings.reducedMotion?this.view.speedEffect:0,t===`running`&&this.hud.setTime(this.state.time)}updateCamera(e){let{reducedMotion:t}=this.settings,{phase:n}=this.state;if(this.body.group.visible=n===`running`,n===`menu`)return this.showcase.fly(this.time,this.menu.pictureFrame(),t);if(n===`finished`)return this.showcase.watchFinish(this.time,this.menu.pictureFrame(),t),0;let r=n===`paused`?0:e,i=this.accumulator/F.fixedStep;return this.view.update(r,i,this.player,this.input.yaw,this.input.pitch,this.settings),this.body.update(r,this.player,this.stage.camera,t,i),0}simulate(e){for(this.accumulator+=e;this.accumulator>=F.fixedStep&&this.state.phase===`running`;)this.accumulator-=F.fixedStep,this.fixedStep(F.fixedStep)}fixedStep(e){let{player:t,state:n}=this;if(this.respawnTimer>0){this.respawnTimer-=e,n.tick(e),t.step(e,wL),this.respawnTimer<=0&&(this.placeAtCheckpoint(n.checkpoint),this.audio.respawn());return}let r=this.moveSource.sample(e);!n.clockRunning&&(r.forward!==0||r.strafe!==0||r.jumpPressed)&&(n.clockRunning=!0),t.step(e,r),n.tick(e);let i=this.checkpoints.reached(t.position,n.checkpoint);if(i>0){let e=n.reach(i),t=this.checkpoints.get(i);t.name!==null&&this.hud.showCheckpoint(t.name,t.section-1,e),this.showSection(t),this.audio.checkpoint()}this.checkpoints.crossedFinish(t.previousPosition,t.position)?this.finishRun():(this.checkpoints.hasFallen(t.position,n.checkpoint)&&(n.falls++,this.respawnTimer=CL,this.audio.fall()),this.showHint(this.hints.update(e,t,r.forward>0,this.checkpoints.hintAt(t.position))))}adjustQuality(e){if(this.settings.quality!==`auto`)return;let t=this.autoQuality.update(e,this.stage.currentQuality);t&&this.stage.setQuality(t)}onPlayerEvent=e=>{this.view.handleEvent(e),this.body.handleEvent(e),this.hints.handleEvent(e),this.state.phase===`running`&&this.audio.handleEvent(e)};onLockChange=e=>{e||this.pause()};onVisibilityChange=()=>{document.hidden&&(this.input.unlock(),this.pause())};onBeforeUnload=e=>{this.state.phase===`running`&&this.state.clockRunning&&e.preventDefault()};applySettings(){let{settings:e}=this;this.input.sensitivity=e.sensitivity,this.input.invertY=e.invertY,this.audio.setVolume(e.volume),e.quality!==this.appliedQuality&&(this.appliedQuality=e.quality,this.autoQuality.reset(),this.stage.setQuality(e.quality===`auto`?`high`:e.quality))}dispose(){cancelAnimationFrame(this.animationFrame),this.mouse.cancel(),window.removeEventListener(`beforeunload`,this.onBeforeUnload),document.removeEventListener(`visibilitychange`,this.onVisibilityChange),this.input.dispose(),this.audio.dispose(),this.hud.dispose(),this.menu.dispose(),this.body.dispose(),this.levelArt.dispose(),this.city.dispose(),this.materials.dispose(),this.stage.dispose()}},EL=document.getElementById(`view`),eR=document.getElementById(`ui`);function tR(e){let t=document.createElement(`div`);t.className=`fatal`,t.textContent=e,eR.appendChild(t)}function nR(){return document.createElement(`canvas`).getContext(`webgl2`)!==null}try{nR()?new TL(EL,eR).start():tR(`This game needs WebGL 2. Please enable hardware acceleration or try another browser.`)}catch(e){console.error(e),tR(`The game could not start. Please reload the page.`)}