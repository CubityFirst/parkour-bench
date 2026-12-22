(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=.25,t=.06;function n(e){return a(e,2,6,()=>{let e=0,t=0,n=0;return()=>{let r=Math.random()*2-1;return e=.99765*e+.099046*r,t=.963*t+.2965164*r,n=.57*n+1.0526913*r,e+t+n+.1848*r}})}function r(e){let t=900/e.sampleRate,n=Math.exp(-1/(.0013*e.sampleRate));return a(e,1,3,()=>{let e=0;return()=>(e*=n,Math.random()<t&&(e=Math.min(1.4,e+Math.random()**2)),e*(Math.random()*2-1))})}function i(e){let{sampleRate:t}=e,n=1.5,r=e.createBuffer(2,Math.round(n*t),t);for(let e=0;e<2;e++){let i=r.getChannelData(e),a=Array.from({length:9},(e,t)=>.034+.024*t+.02*Math.random()),o=0;for(let e=0;e<i.length;e++){let r=e/t,s=r<.03?0:.16*Math.exp(-r/.3);for(let e of a)r>=e&&r<e+.012&&(s+=.9*Math.exp(-e/.11-(r-e)/.0022));let c=.12+.4*Math.exp(-r/.16);o+=((Math.random()*2-1)*s-o)*c,i[e]=o*Math.min(1,(n-r)/.1)}}return r}function a(n,r,i,a){let{sampleRate:o}=n,s=Math.round(i*o),c=Math.round(t*o),l=n.createBuffer(r,s,o);for(let t=0;t<r;t++){let n=l.getChannelData(t),r=a();for(let e=0;e<2e3;e++)r();for(let e=0;e<s;e++)n[e]=r();for(let e=0;e<c;e++){let t=e/c;n[e]=n[e]*Math.sqrt(t)+r()*Math.sqrt(1-t)}let i=0,o=0;for(let e of n)i+=e,o+=e*e;let u=i/s,d=e/Math.sqrt(o/s-u*u);for(let e=0;e<s;e++)n[e]=(n[e]-u)*d}return l}var o=.45,s=4,c=.85,l=class{context;param;target;pace=1/0;constructor(e,t){this.context=e,this.param=t,this.target=t.value}to(e,t){Math.abs(e-this.target)<=Math.abs(this.target)*.01&&t>=this.pace||(this.target=e,this.pace=t,this.param.setTargetAtTime(e,this.context.currentTime,t/3))}},u=class{context;air;grit;input;echo;master;volume=0;bedtime;constructor(e){this.context=e,this.air=n(e),this.grit=r(e),this.input=this.gain(1);let t=e.createDynamicsCompressor();t.threshold.value=-20,t.knee.value=14,t.ratio.value=3,t.attack.value=.004,t.release.value=.18;let a=e.createWaveShaper();a.curve=f();let o=this.gain(0);d(this.input,this.filter(`highpass`,30),t,this.gain(c/s),a,o,e.destination),this.master=this.dial(o.gain);let l=e.createConvolver();l.buffer=i(e),this.echo=this.filter(`highpass`,190),d(this.echo,l,this.input)}setVolume(e){this.volume=Math.min(1,Math.max(0,e))**(1/.6),this.bedtime===void 0&&this.master.to(this.volume,.06)}resume(){this.context.state!==`running`&&this.context.resume().catch(()=>{})}sleep(){window.clearTimeout(this.bedtime),this.master.to(0,.08),this.bedtime=window.setTimeout(()=>void this.context.suspend().catch(()=>{}),150)}wake(){window.clearTimeout(this.bedtime),this.bedtime=void 0,this.resume(),this.master.to(this.volume,.4)}close(){window.clearTimeout(this.bedtime),this.context.close().catch(()=>{})}gain(e){let t=this.context.createGain();return t.gain.value=e,t}filter(e,t,n=-3){let r=this.context.createBiquadFilter();return r.type=e,r.frequency.value=t,r.Q.value=n,r}loop(e,t=1){let n=this.context.createBufferSource();return n.buffer=e,n.loop=!0,n.playbackRate.value=t,n.start(0,Math.random()*e.duration),n}oscillator(e,t){let n=this.context.createOscillator();return n.type=e,n.frequency.value=t,n.start(),n}dial(e){return new l(this.context,e)}};function d(...e){e.reduce((e,t)=>e.connect(t))}function f(){let e=new Float32Array(4097),t=(e.length-1)/2,n=.24999999999999994;for(let r=0;r<e.length;r++){let i=(r-t)/t*s,a=Math.abs(i);e[r]=a<=o?i:Math.sign(i)*(o+n*Math.tanh((a-o)/n))}return e}var p={D3:146.83,A3:220,D4:293.66,FS4:369.99,A4:440,D5:587.33,FS5:739.99,A5:880,B5:987.77,D6:1174.66,E6:1318.51,FS6:1479.98,A6:1760,D7:2349.32},m=[p.FS5,p.A5,p.B5,p.D6,p.E6,p.FS6,p.A6],h=class{voices;constructor(e){this.voices=e}checkpoint(e){let t=m[Math.min(e,m.length)-1]??p.A5;this.voices.play({level:.125,echo:.3},e=>{g(e,{pitch:p.D5,peak:.75,decay:.5}),g(e,{at:.115,pitch:t,peak:.8,decay:1}),e.tone({at:.115,from:p.D4,peak:.34,attack:.03,decay:.8}),e.tone({at:.115,from:p.A4,peak:.2,attack:.04,decay:.7}),this.flag(e,.14,.5)})}finish(e){this.voices.play({level:.17,echo:.35},t=>{[p.D5,p.A5,p.D6,p.FS6].forEach((e,n)=>{g(t,{at:n*.1,pitch:e,peak:.7,decay:.6+.25*n})}),this.flag(t,.32,1);for(let e of[p.D3,p.A3,p.D4,p.FS4,p.A4])t.tone({at:.28,wave:`triangle`,from:e,peak:.2,attack:.07,hold:.5,decay:1.9});if(e){[p.A5,p.D6,p.FS6,p.A6,p.D7].forEach((e,n)=>{g(t,{at:.72+n*.09,pitch:e,peak:.62-.05*n,decay:.7+.2*n})});for(let e of[p.D4,p.A4,p.D5,p.FS5])t.tone({at:1.06,wave:`triangle`,from:e,peak:.13,attack:.05,hold:.4,decay:1.8})}})}fall(){this.voices.play({level:.5,echo:.15},e=>{e.noise({from:1500,to:240,glide:.5,q:.9,peak:.8,attack:.09,decay:.55}),e.tone({from:210,to:62,glide:.5,peak:.3,attack:.06,decay:.5})})}click(){this.voices.play({level:.3,echo:.04},e=>{e.noise({filter:`highpass`,from:2600,peak:.5,attack:8e-4,decay:.012}),e.tone({wave:`triangle`,from:p.D6,peak:.42,attack:.001,decay:.05}),e.tone({at:.028,wave:`triangle`,from:p.A5,peak:.24,attack:.001,decay:.05})})}flag(e,t,n){for(let r=0;r<4;r++)e.noise({at:t+r*.07,from:700+160*r,to:1100+200*r,q:.8,peak:.5*n*(1-.2*r),attack:.018,decay:.07})}};function g(e,{at:t=0,pitch:n,peak:r,decay:i}){e.tone({at:t,from:n,peak:r,attack:.0025,decay:i}),e.tone({at:t,from:n*2.003,peak:r*.24,attack:.002,decay:i*.5}),e.tone({at:t,from:n*2.76,peak:r*.14,attack:.0015,decay:i*.22}),e.noise({at:t,from:Math.min(9e3,n*5),q:1.5,peak:r*.25,attack:8e-4,decay:.012})}var _=class{voices;level;untilTaps=v(2,6);untilHorn=v(15,35);constructor(e,t){this.voices=t;let n=e.gain(0);d(n,e.input),this.level=e.dial(n.gain);let r=e.gain(1),i=e.gain(.22);d(e.oscillator(`sine`,.07),i),i.connect(r.gain),d(e.loop(e.air,.55),e.filter(`lowpass`,260),e.gain(.8),r,n),d(e.loop(e.air,.83),e.filter(`bandpass`,640,.5),e.gain(.2),r,n)}update(e){this.level.to(.11,4),this.untilTaps-=e,this.untilTaps<=0&&(this.untilTaps=v(7,18),this.tapMast()),this.untilHorn-=e,this.untilHorn<=0&&(this.untilHorn=v(35,80),this.soundHorn())}tapMast(){let e=[987.77,1174.66,1479.98][Math.floor(Math.random()*3)];this.voices.play({level:v(.007,.018),pan:v(-.8,.8),echo:.9},t=>{let n=Math.floor(v(1,5));for(let r=0,i=0;r<n;r++,i+=v(.16,.55))g(t,{at:i,pitch:e*v(.998,1.002),peak:v(.4,1),decay:.5})})}soundHorn(){this.voices.play({level:.045,pan:v(-.7,.7),echo:.9},e=>{for(let[t,n]of[[110,.6],[146.83,.4],[147.6,.3]])e.tone({wave:`triangle`,from:t*.985,to:t,glide:.4,peak:n,attack:.3,hold:1.3,decay:1.4})})}};function v(e,t){return e+Math.random()*(t-e)}var y={concrete:{thud:1,scuff:1,tone:1e3,ring:[]},metal:{thud:.75,scuff:.7,tone:1700,ring:[[220,.3,.2],[659,.16,.15],[988,.1,.11],[1760,.05,.07]]},glass:{thud:.45,scuff:.45,tone:2300,ring:[[740,.2,.06],[1760,.13,.045],[3136,.05,.03]]}},b={thud:.55,scuff:1.25,tone:820,ring:[[196,.16,.07]]},x=class{voices;wallSide=1;streak=0;weight=new S;pitch=new S;colour=new S;constructor(e){this.voices=e}handle(e){if(e.type===`footstep`)this.streak++,this.footstep(e);else switch(this.streak=0,e.type){case`jump`:this.jump(e);break;case`land`:this.land(e);break;case`slideStart`:this.dropToSlide(e);break;case`slideEnd`:this.riseFromSlide();break;case`wallRunStart`:this.wallSide=e.side,this.brushWall(e);break;case`vault`:this.vault(e);break;case`mantle`:this.climb(e);break;case`ziplineStart`:this.catchCable();break;case`ziplineEnd`:this.leaveCable();break;case`bump`:this.bump(e)}}footstep({side:e,speed:t,surface:n,onWall:r}){let i=w((t-1)/9.5),a=1-.22*Math.min(1,this.streak/14),o=(.4+.6*i)*(1+.2*this.weight.next())*a,s=1+.09*this.pitch.next()-e*.025,c=(.75+.45*i)*(1+.22*this.colour.next()),l=r?b:y[n],u=r?this.wallSide*.4+e*.08:e*C(.12,.22);this.voices.play({level:o,pan:u,echo:.09},e=>{this.contact(e,l,{force:.5,pitch:s,brightness:c}),e.noise({at:.085-.045*i+C(-.006,.006),source:`grit`,from:l.tone*c*1.35,q:.9,peak:.16*l.scuff*C(.5,1),attack:.012,decay:.05})})}contact(e,t,{at:n=0,force:r,pitch:i=1,brightness:a=1}){let{thud:o,scuff:s,tone:c,ring:l}=t,u=w(r-.5);e.tone({at:n,from:150*i*(1-.25*u),to:60*i*(1-.3*u),glide:.05+.04*u,peak:.52*o*r,attack:.003,decay:.08+.12*u}),e.tone({at:n,wave:`triangle`,from:290*i,to:175*i,glide:.03,peak:.27*o*r,attack:.0015,decay:.04+.02*u});let d=c*a;e.noise({at:n+.002,source:`grit`,from:d*1.15,to:d*.75,q:.75,peak:s*r,attack:.004,decay:.055+.05*u}),e.noise({at:n,filter:`highpass`,from:3400,peak:.12*r*a,attack:7e-4,decay:.008});for(let[t,i,a]of l)e.tone({at:n,from:t*C(.99,1.01),peak:i*r*C(.35,1),attack:.0015,decay:a*(1+u)})}jump({kind:e}){switch(e){case`ground`:this.voices.play({level:.8,echo:.08},e=>{this.contact(e,y.concrete,{force:.42,pitch:C(1.05,1.2),brightness:C(1,1.25)}),this.cloth(e,{at:.02,strength:C(.6,1),length:.17}),this.breath(e,{at:.015,strength:C(.15,.7),length:C(.1,.15)})});break;case`wall`:this.voices.play({level:.95,pan:this.wallSide*.3,echo:.12},e=>{this.contact(e,b,{force:.85,pitch:C(.95,1.08),brightness:C(1.1,1.35)}),this.cloth(e,{at:.03,strength:1,length:.22}),this.breath(e,{at:.02,strength:C(.5,.9),length:C(.13,.18)})});break;case`launch`:this.voices.play({level:1,echo:.12},e=>{this.contact(e,y.metal,{force:.95,pitch:.9});for(let[t,n,r]of[[118,175,.42],[141,201,.3]])e.tone({at:.012,wave:`triangle`,from:t,to:n,glide:.09,peak:r,attack:.012,decay:.34});e.noise({at:.015,source:`grit`,from:2300,q:2.5,peak:.3,attack:.004,decay:.16}),this.cloth(e,{at:.06,strength:1.5,length:.36}),this.breath(e,{at:.05,strength:.8,length:.2})});break;case`zipline`:this.voices.play({level:.8,echo:.1},e=>{this.cloth(e,{strength:1.1,length:.24}),this.breath(e,{at:.02,strength:C(.5,.8),length:.16})})}}land({impact:e,hard:t,surface:n}){let r=w((e-3)/18),i=y[n];this.voices.play({level:.75+.55*r,echo:.09+.09*r},e=>{let n=C(.016,.03),a=C(.92,1.06);this.contact(e,i,{force:.62+.75*r,pitch:a,brightness:.95}),this.contact(e,i,{at:n,force:.42+.45*r,pitch:a*1.12,brightness:1.15}),e.noise({at:.004,filter:`lowpass`,from:420,to:130,peak:.5+.9*r,attack:.006,decay:.1+.14*r}),this.cloth(e,{at:.03,strength:.5+.7*r,length:.14+.1*r}),t&&(e.tone({from:74,to:36,glide:.2,peak:.85,attack:.006,decay:.38}),this.contact(e,i,{at:C(.17,.21),force:.5,pitch:1.05,brightness:.9}),this.breath(e,{at:.07,strength:1.5,length:.34,pitch:.82}))})}bump({impact:e}){let t=w((e-4)/8);this.voices.play({level:.7+.35*t,echo:.1},e=>{e.tone({from:125,to:58,glide:.07,peak:.6,attack:.004,decay:.15}),e.noise({filter:`lowpass`,from:700,to:240,peak:.75,attack:.004,decay:.12}),this.cloth(e,{at:.01,strength:.9,length:.16}),this.breath(e,{at:.03,strength:.4+.6*t,length:.17,pitch:.88})})}dropToSlide({speed:e}){this.voices.play({level:.7+.02*e,echo:.08},e=>{e.tone({from:120*C(.93,1.07),to:56,glide:.07,peak:.42,attack:.005,decay:.13}),e.noise({source:`grit`,from:1500,to:900,q:.7,peak:.42,attack:.012,decay:.12}),this.cloth(e,{strength:1.1,length:.2})})}riseFromSlide(){this.voices.play({level:.55,echo:.06},e=>{this.contact(e,y.concrete,{force:.32,pitch:1.12,brightness:1.1}),this.cloth(e,{at:.01,strength:.8,length:.16})})}brushWall({side:e}){this.voices.play({level:.8,pan:e*.45,echo:.1},e=>{e.noise({from:640,to:1250,q:.8,peak:.6,attack:.03,decay:.17}),e.noise({at:.01,source:`grit`,from:1700,q:.9,peak:.16,attack:.02,decay:.12})})}vault({duration:e,side:t}){this.voices.play({level:.9,pan:t*.15,echo:.1},t=>{this.slap(t,0,1),this.breath(t,{at:.03,strength:C(.45,.85),length:.16}),this.cloth(t,{at:.05,strength:1.1,length:e})})}climb({duration:e,height:t}){let n=w((t-.4)/1.5);this.voices.play({level:.9,echo:.1},t=>{this.slap(t,0,.85),this.slap(t,C(.035,.055),.65),this.breath(t,{at:.06,strength:.4+.7*n,length:.14+.16*n,pitch:.95}),this.cloth(t,{at:.05,strength:.8+.4*n,length:e}),this.contact(t,y.concrete,{at:e*.85,force:.4,pitch:1.1,brightness:1})})}slap(e,t,n){let r=C(.92,1.1);e.noise({at:t,from:1500*r,to:820*r,q:.9,peak:1.5*n,attack:.0012,decay:.045}),e.tone({at:t,wave:`triangle`,from:340*r,to:200*r,glide:.03,peak:.34*n,attack:.0015,decay:.06}),e.tone({at:t,from:135*r,to:70,glide:.05,peak:.3*n,attack:.003,decay:.09})}catchCable(){this.voices.play({level:.7,echo:.2},e=>{this.clunk(e,1),e.tone({at:.01,wave:`triangle`,from:78,to:73.4,glide:.25,peak:.34,attack:.012,decay:.8}),this.cloth(e,{at:.02,strength:1,length:.26}),this.breath(e,{at:.05,strength:.6,length:.17})})}leaveCable(){this.voices.play({level:.62,echo:.22},e=>{this.clunk(e,.84),this.cloth(e,{at:.02,strength:.9,length:.22})})}clunk(e,t){this.contact(e,y.metal,{force:.8,pitch:t*.95});for(let[n,r]of[[0,1],[.052,.4]])for(let[i,a,o]of[[392,.3,.12],[784,.2,.16],[1397,.12,.1],[2489,.05,.06]])e.tone({at:n,from:i*t,peak:a*r,attack:.001,decay:o})}cloth(e,{at:t=0,strength:n,length:r}){let i=C(620,820);e.noise({at:t,rate:.8,from:i,to:i*1.9,q:.8,peak:.34*n,attack:r*.45,decay:r*.8})}breath(e,{at:t,strength:n,length:r,pitch:i=1}){let a=r*.22;e.noise({at:t,from:760*i,to:560*i,q:2.4,peak:.42*n,attack:a,decay:r}),e.noise({at:t,from:1750*i,to:1450*i,q:3,peak:.36*n,attack:a,decay:r*.85})}},S=class{last=C(-1,1);next(){let e=this.last+C(.4,1.6);return this.last=e>1?e-2:e,this.last}};function C(e,t){return e+Math.random()*(t-e)}function w(e){return Math.min(1,Math.max(0,e))}var T=.12,E=class{loops;constructor(e){this.loops=[new D(e),new k(e),new j(e)]}update(e){for(let t of this.loops)t.update(e)}},D=class{roar;roarTone;edge;edgeTone;constructor(e){let t=e.gain(1);d(t,e.input);for(let[n,r]of[[.23,.17],[.61,.11]]){let i=e.gain(r);d(e.oscillator(`sine`,n),i),i.connect(t.gain)}let n=e.filter(`lowpass`,400),r=e.gain(0);d(e.loop(e.air),e.filter(`highpass`,90),n,r,t);let i=e.filter(`bandpass`,1500,1.1),a=e.gain(0);d(e.loop(e.air,1.31),i,a,t),this.roar=e.dial(r.gain),this.roarTone=e.dial(n.frequency),this.edge=e.dial(a.gain),this.edgeTone=e.dial(i.frequency)}update({mode:e,speed:t,momentum:n,active:r}){let i=e===`air`||e===`zipline`,a=r?ee((t-3)/14,0,1.25):0,o=r?.3:T;this.roar.to(.26*a**1.5*(i?1.4:1),o),this.edge.to(.17*a**2*(i?1.5:1)*(.6+.4*n),o),a!==0&&(this.roarTone.to(320+700*a,.3),this.edgeTone.to(1100+1100*a,.3))}},O={concrete:{tone:1150,grit:1,hiss:.4},metal:{tone:1800,grit:.75,hiss:.55},glass:{tone:2500,grit:.28,hiss:.95}},k=class{level;gritLevel;gritTone;hissLevel;hissTone;constructor(e){let t=e.gain(0);d(t,e.input),d(t,e.gain(.1),e.echo);let n=e.filter(`bandpass`,1150,.7),r=e.gain(1);d(e.loop(e.grit),n,r,t);let i=e.filter(`bandpass`,1700,.6),a=e.gain(.4);d(e.loop(e.air,1.17),i,a,t),d(e.loop(e.air,.8),e.filter(`lowpass`,210),e.gain(.55),t),this.level=e.dial(t.gain),this.gritLevel=e.dial(r.gain),this.gritTone=e.dial(n.frequency),this.hissLevel=e.dial(a.gain),this.hissTone=e.dial(i.frequency)}update({mode:e,speed:t,surface:n,active:r}){if(!r||e!==`slide`){this.level.to(0,T);return}let i=ee(t/12,0,1.2),{tone:a,grit:o,hiss:s}=O[n??`concrete`];this.level.to(.38*i**.8,.06),this.gritLevel.to(o,.05),this.gritTone.to(a*(.6+.5*i),.08),this.hissLevel.to(s,.05),this.hissTone.to(a*(.9+.8*i),.08)}},A=52,j=class{mixer;level;pitches=[];constructor(e){this.mixer=e;let t=e.gain(0);d(t,e.input),d(t,e.gain(.16),e.echo),this.level=e.dial(t.gain);let n=e.gain(1);d(n,t);let r=e.oscillator(`sine`,8),i=e.gain(.3);d(r,i),i.connect(n.gain),this.follow(r.frequency,1.3);for(let[t,r,i]of[[1,9,1.5],[2.02,12,.9],[3.4,12,.4]]){let a=e.filter(`bandpass`,A*t*8,r);d(e.loop(e.air,.9+.1*t),a,e.gain(i),n),this.follow(a.frequency,A*t)}let a=e.oscillator(`sawtooth`,50);d(a,e.filter(`lowpass`,520),e.gain(.055),n),this.follow(a.frequency,A/8)}update({mode:e,speed:t,active:n}){if(!n||e!==`zipline`)this.level.to(0,T);else{this.level.to(.42*ee(t/16,0,1.1)**.8,.12);for(let{dial:e,perSpeed:n}of this.pitches)e.to(Math.max(2,t)*n,.1)}}follow(e,t){this.pitches.push({dial:this.mixer.dial(e),perSpeed:t})}};function ee(e,t,n){return Math.min(n,Math.max(t,e))}var M=24,te=.004,ne=class{mixer;onEnd;start;output;nodes=[];playing=0;constructor(e,{level:t,pan:n=0,echo:r=.1},i){this.mixer=e,this.onEnd=i;let{context:a}=e;this.start=a.currentTime+te,this.output=this.keep(e.gain(t));let o=this.output;if(n!==0&&typeof a.createStereoPanner==`function`){let e=this.keep(a.createStereoPanner());e.pan.value=Math.min(1,Math.max(-1,n)),o=this.output.connect(e)}o.connect(e.input),r>0&&d(o,this.keep(e.gain(r)),e.echo)}tone(e){let t=this.keep(this.mixer.context.createOscillator());t.type=e.wave??`sine`,this.slide(t.frequency,e),t.start(this.start+(e.at??0)),this.shape(t,t,e)}noise(e){let{mixer:t}=this,n=t[e.source??`air`],r=this.keep(t.context.createBufferSource());r.buffer=n,r.loop=!0,r.playbackRate.value=e.rate??1;let i=this.keep(t.filter(e.filter??`bandpass`,e.from,e.q));this.slide(i.frequency,e),r.connect(i),r.start(this.start+(e.at??0),Math.random()*n.duration),this.shape(r,i,e)}slide(e,{at:t=0,from:n,to:r,glide:i,attack:a=0,hold:o=0,decay:s}){if(r===void 0){e.value=n;return}let c=this.start+t;e.setValueAtTime(n,c),e.exponentialRampToValueAtTime(r,c+(i??a+o+s))}shape(e,t,{at:n=0,peak:r,attack:i=.002,hold:a=0,decay:o}){let s=this.start+n,c=s+i+a,l=this.keep(this.mixer.gain(0));l.gain.setValueAtTime(0,s),l.gain.linearRampToValueAtTime(r,s+i),l.gain.setTargetAtTime(0,c,o/4.6),d(t,l,this.output),e.stop(c+o*1.5),this.playing++,e.onended=()=>{--this.playing===0&&this.release()}}keep(e){return this.nodes.push(e),e}release(){for(let e of this.nodes)e.disconnect();this.nodes.length=0,this.onEnd()}},re=class{mixer;ringing=0;constructor(e){this.mixer=e}play(e,t){this.ringing>=M||(this.ringing++,t(new ne(this.mixer,e,()=>this.ringing--)))}},ie=class{sound=null;volume=1;unlock(){if(this.sound)this.sound.mixer.resume();else try{let e=new u(new AudioContext),t=new re(e);this.sound={mixer:e,foley:new x(t),signals:new h(t),loops:new E(e),city:new _(e,t)},e.setVolume(this.volume),e.resume(),document.addEventListener(`visibilitychange`,()=>document.hidden?e.sleep():e.wake())}catch{}}dispose(){this.sound?.mixer.close(),this.sound=null}setVolume(e){this.volume=e,this.sound?.mixer.setVolume(e)}handle(e){this.sound?.foley.handle(e)}checkpoint(e){this.sound?.signals.checkpoint(e)}finish(e){this.sound?.signals.finish(e)}fall(){this.sound?.signals.fall()}click(){this.sound?.signals.click()}update(e,t){this.sound?.loops.update(t),this.sound?.city.update(e)}},ae={KeyW:`forward`,ArrowUp:`forward`,KeyS:`back`,ArrowDown:`back`,KeyA:`left`,ArrowLeft:`left`,KeyD:`right`,ArrowRight:`right`,ShiftLeft:`sprint`,ShiftRight:`sprint`,Space:`jump`,ControlLeft:`slide`,ControlRight:`slide`,KeyC:`slide`,KeyE:`use`,KeyR:`restart`},oe=.0021,se=1.5,ce=700,le=1700,ue=class{target;yaw=0;pitch=0;sensitivity=1;invertY=!1;enabled=!1;onPointerLost=()=>{};held=new Map;pressed=new Set;wantsLock=!1;constructor(e){this.target=e,window.addEventListener(`keydown`,this.onKeyDown),window.addEventListener(`keyup`,this.onKeyUp),window.addEventListener(`blur`,this.onBlur),document.addEventListener(`mousemove`,this.onMouseMove),document.addEventListener(`pointerlockchange`,this.onLockChange)}get pointerLocked(){return document.pointerLockElement===this.target}async lockPointer(){this.wantsLock=!0;let e=performance.now()+le,t=!0;for(;this.wantsLock&&!this.pointerLocked;){try{if(await this.target.requestPointerLock(t?{unadjustedMovement:!0}:void 0),this.pointerLocked||await this.waitForLock())return!0}catch(e){if(t&&e instanceof DOMException&&e.name===`NotSupportedError`){t=!1;continue}}if(performance.now()>e){if(!t)break;t=!1}else await new Promise(e=>window.setTimeout(e,120))}return this.wantsLock=this.pointerLocked,this.pointerLocked}releasePointer(){this.wantsLock=!1,this.pointerLocked&&document.exitPointerLock()}forgetPresses(){this.pressed.clear()}look(e,t=0){this.yaw=e,this.pitch=t}take(e){return this.pressed.delete(e)}sample(e){let{held:t}=this,n=0,r=0;e.sprint=!1,e.jumpHeld=!1,e.slideHeld=!1;for(let i of new Set(t.values()))i===`forward`?n+=1:i===`back`?--n:i===`right`?r+=1:i===`left`?--r:i===`sprint`?e.sprint=!0:i===`jump`?e.jumpHeld=!0:i===`slide`&&(e.slideHeld=!0);e.forward=n,e.strafe=r,e.yaw=this.yaw,e.jumpPressed=this.take(`jump`),e.slidePressed=this.take(`slide`),e.usePressed=this.take(`use`)}onKeyDown=e=>{let t=ae[e.code];if(!t)return;let n=!e.repeat&&!this.held.has(e.code);this.held.set(e.code,t),this.enabled&&(e.preventDefault(),n&&this.pressed.add(t))};onKeyUp=e=>{this.held.delete(e.code)};onBlur=()=>{this.held.clear(),this.pressed.clear()};onMouseMove=e=>{if(!this.enabled||!this.pointerLocked)return;let{movementX:t,movementY:n}=e;if(Math.abs(t)>ce||Math.abs(n)>ce)return;let r=oe*this.sensitivity;this.yaw-=t*r;let i=this.pitch-n*r*(this.invertY?-1:1);this.pitch=Math.min(se,Math.max(-1.5,i))};onLockChange=()=>{!this.pointerLocked&&this.wantsLock&&(this.wantsLock=!1,this.onPointerLost())};waitForLock(){return new Promise(e=>{let t=()=>{window.clearTimeout(n),document.removeEventListener(`pointerlockchange`,t),document.removeEventListener(`pointerlockerror`,t),e(this.pointerLocked)},n=window.setTimeout(t,400);document.addEventListener(`pointerlockchange`,t),document.addEventListener(`pointerlockerror`,t)})}},de=class{value;velocity;constructor(e,t=0){this.value=e,this.velocity=t}update(e,t,n){let r=this.value-e,i=(this.velocity+t*r)*n,a=Math.exp(-t*n);this.value=e+(r+i)*a,this.velocity=(this.velocity-t*i)*a}jumpTo(e,t=0){this.value=e,this.velocity=t}},N={body:{radius:.34,standHeight:1.8,lowHeight:.92,eyeStand:1.66,eyeLow:.66,stepHeight:.42,airStepHeight:.38},run:{jogSpeed:5.6,sprintSpeed:8.8,flowSpeed:10.2,crouchSpeed:3,launchAccel:30,sprintAccel:6.5,flowAccel:2.2,brakeDecel:27,overspeedDecel:3.2,turnRateSlow:16,turnRateFast:7.5,turnScrub:.1,wallEase:1.3},jump:{speed:8.4,gravityRise:21,gravityCut:48,gravityFall:27,maxFallSpeed:42,coyoteTime:.13,bufferTime:.15},air:{accel:15,freeSpeed:5,dragSpeed:13.5,drag:10},land:{soft:13,hard:19.5,softLoss:.06,hardLoss:.4},slide:{minSpeed:4.2,boost:1.4,maxBoostSpeed:11.4,boostCooldown:.9,frictionStart:.5,frictionEnd:7,glideTime:.6,rampTime:1.1,minTime:.28,exitSpeed:3.4,maxDownhillSpeed:13.5,turnRate:2.1,bufferTime:.22},wallRun:{minSpeed:5.2,carrySpeed:9.2,accel:12,maxTime:1.55,reach:.7,maxDrift:1.2,liftSpeed:3,maxEntryRise:4.6,maxEntryFall:13,gravity:5.4,gripTime:1.05,fadeGravity:15,maxApproach:.82,jumpUp:7.7,jumpOut:5.8,maxKickSpeed:11.5,coyoteTime:.17,kickTime:.45,lateJump:.22,chainFalloff:.72,maxChain:4},vault:{minHeight:.42,maxHeight:1.42,maxDepth:2.4,maxDrop:6,runOut:1.4,reachBase:.75,reachPerSpeed:.2,bufferTime:.34,riseBase:.05,risePerMetre:.045,minExitSpeed:7.4,boost:.35,maxExitSpeed:11},mantle:{reach:2.3,minHeight:.38,grabDistance:.36,quickTime:.2,slowTime:.46,exitSpeed:5.4},zipline:{hang:2.06,grabRadius:2.2,useRadius:2.4,bufferTime:.7,swingRate:11,brush:.2,minSpeed:9,maxSpeed:17,exitSpeed:11,brake:9,restTime:1},momentum:{fillTime:10,drainTime:1.1,move:.08}},fe=Math.PI/180,pe=.9,me=class{stiffness;damping;value=0;velocity=0;constructor(e,t){this.stiffness=e,this.damping=t}push(e){this.velocity+=e}update(e){for(let t=0;t<2;t++)this.velocity+=(-this.stiffness*this.value-this.damping*this.velocity)*(e/2),this.value+=this.velocity*(e/2)}reset(){this.value=0,this.velocity=0}};function he(e,t,n,r){return t+(e-t)*Math.exp(-n*r)}var ge=class{camera;baseFov=96;motion=1;rush=0;eyeHeight=new de(N.body.eyeStand);roll=new de(0);lag=new de(0);bobAmount=0;fovBoost=0;dip=new me(190,19);nod=new me(150,17);sway=new me(95,13);moveTime=-1;moveLength=0;moveKind=`vault`;moveSide=1;constructor(e){this.camera=e,e.rotation.order=`YXZ`}reset(){this.eyeHeight.jumpTo(N.body.eyeStand),this.roll.jumpTo(0),this.lag.jumpTo(0),this.bobAmount=0,this.fovBoost=0,this.rush=0,this.dip.reset(),this.nod.reset(),this.sway.reset(),this.moveTime=-1}handle(e){switch(e.type){case`jump`:this.dip.push(e.kind===`launch`?-1.1:-.55),this.nod.push(e.kind===`launch`?.5:.24),e.kind===`wall`&&this.sway.push(-Math.sign(this.roll.value||1)*.5);break;case`land`:{let t=Math.min(1,e.impact/20);this.dip.push(-(.7+3.4*t*t)),this.nod.push(-(.16+(e.hard?1.5:.75)*t*t));break}case`footstep`:this.dip.push(-.1*Math.min(1,e.speed/9)),this.sway.push(e.side*.035);break;case`slideStart`:this.nod.push(.35);break;case`vault`:case`mantle`:this.moveTime=0,this.moveLength=e.duration+.18,this.moveKind=e.type,this.moveSide=e.side;break;case`bump`:this.nod.push(-.5),this.dip.push(-.4);break;case`ziplineStart`:this.dip.push(-1.2)}}update(e){let{dt:t,body:n,yaw:r,pitch:i,stride:a}=e,{camera:o,motion:s}=this,c=n.mode===`zipline`?Math.hypot(n.vx,n.vy,n.vz):n.speed,l=n.height<N.body.standHeight-.01&&n.mode!==`vault`&&n.mode!==`mantle`;this.eyeHeight.update(l?N.body.eyeLow:N.body.eyeStand,l?25:16,t),this.lag.value=Math.max(-.9,Math.min(pe,this.lag.value+n.stepOffset)),n.stepOffset=0,this.lag.update(0,18,t),this.dip.update(t),this.nod.update(t),this.sway.update(t);let u=n.mode===`ground`||n.mode===`wallrun`||n.mode===`crouch`,d=u?Math.min(1,n.speed/9):0;this.bobAmount=he(this.bobAmount,d,u?8:12,t);let f=-Math.abs(Math.cos(a))*.052*this.bobAmount,p=Math.sin(a)*.03*this.bobAmount,m=-e.strafe*1.1*fe*Math.min(1,c/6);n.mode===`wallrun`?m=n.wallSide*9.5*fe:n.mode===`slide`&&(m=-2.4*fe),this.roll.update(m,14,t);let h=0,g=0,_=0;if(this.moveTime>=0){this.moveTime+=t;let e=this.moveTime/this.moveLength;if(e>=1)this.moveTime=-1;else{let t=Math.sin(Math.PI*e);this.moveKind===`vault`?(h=-4.5*fe*t,g=-this.moveSide*4.5*fe*t,_=-.22*t):(h=(Math.sin(Math.PI*2*e)*2.6-1.6*t)*fe,g=-this.moveSide*2.6*fe*t,_=-.16*t)}}let v=Math.min(1,Math.max(0,(c-6.2)/6));this.rush=he(this.rush,v,v>this.rush?3.2:4.5,t);let y=this.rush*11+(n.mode===`slide`?3:0);this.fovBoost=he(this.fovBoost,y,6,t);let b=e.headroom-.12;this.eyeHeight.value>b&&this.eyeHeight.jumpTo(b);let x=Math.min(e.y+b,e.y+this.eyeHeight.value+this.lag.value+(f+this.dip.value*.62+_)*s),S=(p+this.sway.value*.05)*s;o.position.set(e.x+Math.cos(r)*S,x,e.z-Math.sin(r)*S),o.rotation.set(Math.min(1.54,Math.max(-1.54,i+(this.nod.value*.32+h)*s)),r,(this.roll.value+g+this.sway.value*.06)*s-p*.09*s);let C=this.baseFov+this.fovBoost*(.25+.75*s),w=2*Math.atan(Math.tan(C*fe/2)/(16/9))/fe;Math.abs(o.fov-w)>.005&&(o.fov=w,o.updateProjectionMatrix())}},{hang:_e,swingRate:ve}=N.zipline,ye=class{x=new de(0);y=new de(0);z=new de(0);start(e,t,n,r){this.x.jumpTo(e.x-t.ax-t.dx*n,e.vx-t.dx*r),this.y.jumpTo(e.y-t.ay-t.dy*n+_e,e.vy-t.dy*r),this.z.jumpTo(e.z-t.az-t.dz*n,e.vz-t.dz*r)}update(e){for(let t of[this.x,this.y,this.z])t.update(0,ve,e)}offset(e){e.x=this.x.value,e.y=this.y.value,e.z=this.z.value}feetAt(e,t,n){n.x=e.ax+e.dx*t+this.x.value,n.y=e.ay+e.dy*t+this.y.value-_e,n.z=e.az+e.dz*t+this.z.value}},{body:be,run:xe,jump:Se,vault:Ce,mantle:we,wallRun:P,zipline:Te}=N,Ee=.15,et=.5,F=2.5,tt=class{world;ziplines;faces=[];beside=[];nearby=[];swing=new ye;constructor(e,t){this.world=e,this.ziplines=t}findWallRun(e,t){let n=e.speed;if(n<P.minSpeed||e.vy<-P.maxEntryFall)return null;let r=this.world.walls(e.x,e.z,be.radius+P.reach,e.y+.4,e.y+1.5,this.faces);for(let i of r){if(!i.solid.wallRun||i.key===t)continue;let r=-(e.vx*i.nx+e.vz*i.nz);if(!(r<-P.maxDrift||r>n*P.maxApproach))return i}return null}continueWallRun(e){let t=this.world.walls(e.x,e.z,be.radius+P.reach+.1,e.y+.25,e.y+1.2,this.faces);for(let n of t)if(n.solid.wallRun&&n.nx*e.wallNx+n.nz*e.wallNz>.985)return n;return null}planVault(e,t,n,r){return this.pastWalls(e,t,n,r,(t,n)=>this.vaultTowards(e,t,n))}planMantle(e,t,n,r){let i=Math.hypot(r.x,r.z);return this.pastWalls(e,t,n,r,(t,n)=>this.climbTowards(e,t,n,i))}pastWalls(e,t,n,r,i){let a=i(t,n);if(a)return a;for(let{nx:a,nz:o}of this.world.walls(e.x,e.z,be.radius+Ee,e.y+.5,e.y+.9,this.beside)){let e=t*a+n*o,s=Math.sqrt(Math.max(0,1-e*e));if(e>=0||s<.05)continue;let c=(t-a*e)/s,l=(n-o*e)/s;if(s<et&&r.x*c+r.z*l<F)continue;let u=i(c,l);if(u)return u}return null}vaultTowards(e,t,n){let r=Math.max(0,e.vx*t+e.vz*n),i=Ce.reachBase+r*Ce.reachPerSpeed,a=.08,o=be.radius,s=-1,c=-1/0;for(let r=0;r<=i;r+=a){let i=e.x+t*r,a=e.z+n*r,l=this.blockingTop(i,a,e.y,o);if(l!==null){if(!l.vaultable)return null;s=r,c=l.top;break}}if(s<0)return null;let l=-1;for(let r=s+a;r<=s+Ce.maxDepth+o*2;r+=a){let i=e.x+t*r,a=e.z+n*r,s=this.blockingTop(i,a,e.y,o);if(s===null){l=r;break}if(!s.vaultable)return null;c=Math.max(c,s.top)}let u=c-e.y;if(u<Ce.minHeight||u>Ce.maxHeight)return null;if(!e.ground){let t=s/Math.max(r,1),n=e.y+e.vy*t-Se.gravityFall*t*t/2;if(c-n>Ce.maxHeight)return null}let d=Math.min(Ce.maxExitSpeed,Math.max(Ce.minExitSpeed,r+Ce.boost)),f=l<0,p=f?s+o+.45:l+.12,m=c+.04,h=Math.max(s/Math.max(r,4),Ce.riseBase+Ce.risePerMetre*u),g=Math.min(d,Math.max(d*.35,2*s/h-r)),_=h+(p-s)/((g+d)/2),v={time:0,duration:_,startX:e.x,startY:e.y,startZ:e.z,endX:e.x+t*p,endY:f?c:m-.06,endZ:e.z+n*p,peakY:m,peakStart:h/_,peakEnd:1,peakTravel:s,entrySpeed:r,peakSpeed:g,riseSpeed:Math.max(e.vy,u/h),gripX:e.x+t*(s+o+.02),gripY:c,gripZ:e.z+n*(s+o+.02),exitVx:t*d,exitVy:f?0:-1.6,exitVz:n*d};return this.isPathClear(v,be.lowHeight)&&this.endsOnRoof(v)?v:null}climbTowards(e,t,n,r){let i=be.radius+we.grabDistance,a=this.world.ground(e.x+t*i,e.z+n*i,.1,e.y+we.minHeight,e.y+we.reach);if(!a||!a.solid.mantle)return null;let o=a.height,s=o-e.y,c=Math.min(i,Math.sqrt(a.solid.footprintDistanceSq(e.x,e.z))+.06);if(e.vy>0&&e.y+e.vy*e.vy/(2*Se.gravityRise)>o+.05)return null;for(let a of[i+.18,i]){let i=e.x+t*a,l=e.z+n*a,u=this.world.ground(i,l,be.radius*.8,o-.05,o+be.stepHeight);if(!u)continue;let d=u.height;if(!this.world.isFree(i,d+.002,l,be.radius*.9,be.lowHeight))continue;let f=Math.min(1,Math.max(0,(s-.5)/(we.reach-.5))),p=Math.max(we.exitSpeed,r*(.92-.3*f)),m=we.quickTime+(we.slowTime-we.quickTime)*f,h=.05,g=Math.min(m*.6,(a-h)/(p*.75)),_={time:0,duration:m,startX:e.x,startY:e.y,startZ:e.z,endX:i,endY:d,endZ:l,peakY:d+.02,peakStart:1-g/m,peakEnd:.95,peakTravel:h,entrySpeed:0,peakSpeed:p*.4,riseSpeed:Math.max(e.vy,s/(m-g)),gripX:e.x+t*c,gripY:o,gripZ:e.z+n*c,exitVx:t*p,exitVy:0,exitVz:n*p};if(this.isPathClear(_,be.lowHeight)&&this.endsOnRoof(_))return _}return null}findZipline(e,t){let n=null,r=t,i=e.y+Te.hang;for(let[t,a]of this.ziplines.entries()){let o=a.closest(e.x,i,e.z);if(o>a.length-8)continue;let s=a.gapAt(o,e.x,i,e.z);if(s>=r)continue;let c=Math.max(Te.minSpeed,e.vx*a.dx+e.vz*a.dz);this.canSwingIn(e,a,o,c)&&(r=s,n={index:t,distance:o,speed:c})}return n}canSwingIn(e,t,n,r){let{swing:i}=this,a={x:0,y:0,z:0},o=.03;i.start(e,t,n,r);for(let e=o;e<.5;e+=o)if(i.update(o),i.feetAt(t,n+r*e,a),!this.world.isFree(a.x,a.y+Te.brush,a.z,be.radius*.9,be.standHeight-Te.brush))return!1;return!0}endsOnRoof(e){let{endX:t,endY:n,endZ:r,exitVy:i}=e,a=.025,o=Math.hypot(e.exitVx,e.exitVz),s=o*a,c=Math.max(Ce.runOut,o*o/(2*xe.brakeDecel)+.3),l=n-Ce.maxDrop,u=be.radius*.9,d=be.airStepHeight+.1,f=-s,p=!1;for(;n>l;){let o=n+d;i-=Se.gravityFall*a;let l=this.world.ground(t,r,u,n+i*a,o);if(l){if(n=l.height,i=0,p=Math.min(l.solid.hx,l.solid.hz)<be.radius,(f=p?-s:f+s)>c)return!0}else n+=i*a,f=-s;let m=t+e.exitVx*a,h=r+e.exitVz*a;if(this.world.isFree(m,n+d,h,u,be.lowHeight))t=m,r=h;else if(l)return!p}return!1}blockingTop(e,t,n,r){let i=-1/0,a=!0,o=(r*.96)**2;for(let s of this.world.near(e,t,r,this.nearby)){let r=s.topAt(e,t);r<=n+Ce.minHeight*.9||s.bottom>=n+be.standHeight||s.footprintDistanceSq(e,t)>=o||(i=Math.max(i,r),a&&=s.vault&&r-n<=Ce.maxHeight)}return i===-1/0?null:{top:i,vaultable:a}}isPathClear(e,t){let n={x:0,y:0,z:0};for(let r=1;r<=14;r++)if(I(e,r/14,n),!this.world.isFree(n.x,n.y+.01,n.z,be.radius*.72,t))return!1;return!0}};function I(e,t,n){let r=e.endX-e.startX,i=e.endZ-e.startZ,a=Math.hypot(r,i),o=e.peakStart*e.duration,s=t*e.duration,c;if(s<o)c=L(0,e.peakTravel,e.entrySpeed,e.peakSpeed,s,o),n.y=L(e.startY,e.peakY,e.riseSpeed,0,s,o);else{let r=Math.hypot(e.exitVx,e.exitVz);c=L(e.peakTravel,a,e.peakSpeed,r,s-o,e.duration-o);let i=t<1?Math.max(0,(t-e.peakEnd)/(1-e.peakEnd)):1;n.y=e.peakY+(e.endY-e.peakY)*i*i}n.x=e.startX+r*c/a,n.z=e.startZ+i*c/a}function L(e,t,n,r,i,a){let o=t-e,s=Math.min(1,i/a),c=3*o,l=Math.min(c,n*a),u=Math.min(c,r*a);return e+s*(l*(1-s)*(1-s)+s*(o*(3-2*s)-u*(1-s)))}var nt=.1,rt=.001,it=.02,at=class{world;result={grounded:!1,landingSpeed:0,wallImpact:0};nearby=[];open={x:0,z:0};constructor(e){this.world=e}move(e,t,n){let r=this.result;r.grounded=!1,r.landingSpeed=0,r.wallImpact=0;let{x:i,y:a,z:o}=e,s=Math.hypot(e.vx,e.vz)*t,c=Math.max(1,Math.ceil(s/nt)),l=t/c;for(let t=0;t<c;t++){let{x:t,z:i}=e;if(e.x+=e.vx*l,e.z+=e.vz*l,this.pushOutOfWalls(e,n,r),n&&!this.followGround(e)){this.stopAt(e,t,i,r);break}}return e.vy>0?(this.rise(e,e.vy*t),this.meetSlope(e,i,a,o,r)):this.fall(e,e.vy*t,n,i,o,r),r.grounded||this.pushOutOfWalls(e,!1,r),r}canStand(e){return this.world.isFree(e.x,e.y+rt,e.z,N.body.radius-.02,N.body.standHeight)}openDirection(e,t,n){let{open:r}=this,i=N.body.radius+it;r.x=t,r.z=n;for(let t of this.world.near(e.x,e.z,i,this.nearby)){if(!this.isInTheWay(e,t,!0))continue;let{depth:n,nx:a,nz:o}=st(t,e.x,e.z,i),s=r.x*a+r.z*o;n<=0||s>=0||(r.x-=a*s,r.z-=o*s)}return r}pushOutOfWalls(e,t,n){let r=N.body.radius;for(let i=0;i<4;i++){let i=rt,a=0,o=0;for(let n of this.world.near(e.x,e.z,r,this.nearby)){if(!this.isInTheWay(e,n,t))continue;let s=st(n,e.x,e.z,r);s.depth>i&&(i=s.depth,a=s.nx,o=s.nz)}if(i<=rt)return;e.x+=a*i,e.z+=o*i;let s=e.vx*a+e.vz*o;s<0&&(e.vx-=a*s,e.vz-=o*s,n.wallImpact=Math.max(n.wallImpact,-s))}}isInTheWay(e,t,n){if(t.bottom>=e.y+e.height-rt)return!1;let r=t.topAt(e.x,e.z);return r>e.y+rt&&!this.canStepOnto(e,t,r,n)}canStepOnto(e,t,n,r){return n-e.y>(r?N.body.stepHeight:N.body.airStepHeight)?!1:t.shape===`ramp`||this.fitsAt(e,n)}followGround(e){let{stepHeight:t}=N.body;if(this.isWedged(e,t))return!1;let n=this.footing(e,e.y-t,e.y+t);if(!n)return!0;let r=n.height-e.y,i=.03;return n.solid.shape===`ramp`&&(i=n.solid===e.ground?1/0:.06),Math.abs(r)>i&&(e.stepOffset-=r),e.y=n.height,e.ground=n.solid,!0}footing(e,t,n){let r=n;for(;;){let n=this.world.ground(e.x,e.z,N.body.radius*.9,t,r);if(!n||n.height<=e.y||this.fitsAt(e,n.height))return n;r=n.height-rt}}isWedged(e,t){let n=this.world.ground(e.x,e.z,N.body.radius*.9,e.y,e.y+t,`ramp`);return n!==null&&n.height>e.y&&!this.fitsAt(e,n.height)}rise(e,t){let n=this.world.ceiling(e.x,e.z,N.body.radius*.85,e.y+e.height-.05);e.y+e.height+t>n?(e.y=n-e.height,e.vy=Math.min(e.vy,0)):e.y+=t}meetSlope(e,t,n,r,i){let{radius:a,airStepHeight:o}=N.body,s=this.world.ground(e.x,e.z,a*.9,e.y,e.y+o,`ramp`);if(!s)return;let c=n>=s.solid.topAt(t,r)-rt,l=s.solid.footprintDistanceSq(e.x,e.z)===0;(c||l)&&(this.fitsAt(e,s.height)?this.settleOn(e,s,i):this.stopAt(e,t,r,i))}fall(e,t,n,r,i,a){let{stepHeight:o,airStepHeight:s}=N.body,c=n?o:s,l=n?o:-t;this.isWedged(e,c)&&this.stopAt(e,r,i,a);let u=this.footing(e,e.y-l,e.y+c);if(!u){e.y+=t,e.ground=null;return}let d=u.height-e.y;d>.03&&!n&&(e.stepOffset-=d),this.settleOn(e,u,a)}settleOn(e,t,n){e.y=t.height,e.ground=t.solid,n.grounded=!0,n.landingSpeed=Math.max(0,-e.vy),e.vy=0}stopAt(e,t,n,r){r.wallImpact=Math.max(r.wallImpact,e.speed),e.x=t,e.z=n,e.vx=0,e.vz=0}fitsAt(e,t){return this.world.isFree(e.x,t+rt,e.z,N.body.radius*.7,e.height)}},ot={nx:0,nz:0,depth:0};function st(e,t,n,r){if(e.shape===`cylinder`){let i=t-e.x,a=n-e.z,o=Math.hypot(i,a)||1e-6;return ot.nx=i/o,ot.nz=a/o,ot.depth=e.hx+r-o,ot}let i=e.localX(t,n),a=e.localZ(t,n),o=Math.min(e.hx,Math.max(-e.hx,i)),s=Math.min(e.hz,Math.max(-e.hz,a)),c=i-o,l=a-s,u=Math.hypot(c,l);if(u>1e-6)c/=u,l/=u,ot.depth=r-u;else{let t=e.hx-Math.abs(i),n=e.hz-Math.abs(a);t<n?(c=Math.sign(i)||1,l=0,ot.depth=t+r):(c=0,l=Math.sign(a)||1,ot.depth=n+r)}return ot.nx=c*e.cos+l*e.sin,ot.nz=-c*e.sin+l*e.cos,ot}function ct(e=0){return{strafe:0,forward:0,yaw:e,sprint:!1,jumpHeld:!1,slideHeld:!1,jumpPressed:!1,slidePressed:!1,usePressed:!1}}var lt=class{x=0;y=0;z=0;vx=0;vy=0;vz=0;mode=`air`;height=N.body.standHeight;ground=null;modeTime=0;airTime=0;momentum=0;wallSide=0;wallNx=0;wallNz=0;wallTx=0;wallTz=0;wallDistance=0;ziplineIndex=-1;ziplineDistance=0;swing={x:0,y:0,z:0};script=null;stepOffset=0;stride=0;get speed(){return Math.hypot(this.vx,this.vz)}reset(e,t,n){this.x=e,this.y=t,this.z=n,this.vx=0,this.vy=0,this.vz=0,this.mode=`air`,this.height=N.body.standHeight,this.ground=null,this.modeTime=0,this.airTime=0,this.momentum=0,this.wallSide=0,this.ziplineIndex=-1,this.ziplineDistance=0,Object.assign(this.swing,{x:0,y:0,z:0}),this.script=null,this.stepOffset=0,this.stride=0}},{body:ut,run:R,jump:dt,air:ft,land:pt,slide:mt,momentum:ht}=N,{wallRun:gt,vault:_t,zipline:vt}=N,yt=class{world;ziplines;body=new lt;events=[];physics;parkour;jumpBuffer=0;slideBuffer=0;useBuffer=0;coyote=0;wallCoyote=0;kickLeft=0;ranOff=!1;lateJump=0;cuttableJump=!1;slideBoostCooldown=0;lastWallKey=-1;wallChain=0;approach={x:0,z:0};launchSolid=null;swing=new ye;cableRest=0;supportSide=1;wishX=0;wishZ=0;hasWish=!1;constructor(e,t){this.world=e,this.ziplines=t,this.physics=new at(e),this.parkour=new tt(e,t)}spawn(e,t,n){this.body.reset(e,t,n),this.events.length=0,this.jumpBuffer=0,this.slideBuffer=0,this.useBuffer=0,this.coyote=0,this.wallCoyote=0,this.kickLeft=0,this.ranOff=!1,this.lateJump=0,this.cuttableJump=!1,this.slideBoostCooldown=0,this.lastWallKey=-1,this.wallChain=0,this.approach.x=0,this.approach.z=0,this.launchSolid=null,this.cableRest=0;let r=this.world.ground(e,n,ut.radius,t-.5,t+.1);r&&(this.body.y=r.height,this.body.ground=r.solid,this.body.mode=`ground`)}step(e,t){let n=this.body;n.modeTime+=t,this.updateTimers(e,t),this.updateWish(e);let r=t;for(let t=0;t<4&&r>0;t++)r=this.advance(e,r);this.updateMomentum(t),this.updateApproach(t)}advance(e,t){switch(this.body.mode){case`ground`:case`crouch`:return this.stepGround(e,t);case`slide`:return this.stepSlide(e,t);case`air`:return this.stepAir(e,t);case`wallrun`:return this.stepWallRun(e,t);case`vault`:case`mantle`:return this.stepScript(e,t);case`zipline`:return this.stepZipline(t)}}commitJump(){this.cuttableJump=!1}prompt(e){let t=this.body;return t.mode===`vault`||t.mode===`mantle`||t.mode===`zipline`?null:this.parkour.findZipline(t,vt.useRadius)?`zipline`:this.lookAhead(e,(e,n)=>this.parkour.planVault(t,e,n,this.approach))?`vault`:null}updateTimers(e,t){this.jumpBuffer=e.jumpPressed?dt.bufferTime:Math.max(0,this.jumpBuffer-t),this.slideBuffer=e.slidePressed?mt.bufferTime:Math.max(0,this.slideBuffer-t),this.useBuffer=e.usePressed?vt.bufferTime:Math.max(0,this.useBuffer-t),this.coyote=Math.max(0,this.coyote-t),this.wallCoyote=Math.max(0,this.wallCoyote-t),this.kickLeft=Math.max(0,this.kickLeft-t),this.lateJump=Math.max(0,this.lateJump-t),this.slideBoostCooldown=Math.max(0,this.slideBoostCooldown-t),this.cableRest=Math.max(0,this.cableRest-t)}updateApproach(e){let{body:t,approach:n}=this,r=Math.hypot(n.x,n.z),i=r-24*e;t.speed>=i?(n.x=t.vx,n.z=t.vz):(n.x*=i/r,n.z*=i/r)}updateWish(e){let t=Math.sin(e.yaw),n=Math.cos(e.yaw),r=e.strafe*n-e.forward*t,i=-e.strafe*t-e.forward*n,a=Math.hypot(r,i);this.hasWish=a>.01,this.wishX=this.hasWish?r/a:0,this.wishZ=this.hasWish?i/a:0}lookAhead(e,t){let n=this.body,r=n.speed,i=-Math.sin(e),a=-Math.cos(e),o=this.physics.openDirection(n,i,a);return(!(Math.hypot(o.x,o.z)<.95)&&r>2.5&&(n.vx*i+n.vz*a)/r>.5?t(n.vx/r,n.vz/r):null)??t(i,a)}stepGround(e,t){let n=this.body;if(this.tryUse(e)||this.jumpBuffer>0&&this.tryGroundJump())return t;if(n.mode===`crouch`)!e.slideHeld&&this.physics.canStand(n)&&this.standUp();else if(this.slideBuffer>0){if(this.wantsSlide(e))return this.startSlide(),t;this.slideBuffer=0,this.crouch()}this.accelerateOnGround(e,t),this.advanceStride(t);let r=this.moveOnGround(t);return r.wallImpact>5&&this.events.push({type:`bump`,impact:r.wallImpact}),0}accelerateOnGround(e,t){let n=this.body,r=n.speed;if(!this.hasWish){this.setSpeed(Math.max(0,r-R.brakeDecel*t));return}let i=e.sprint&&e.forward>.1&&n.mode===`ground`,a=R.jogSpeed;n.mode===`crouch`?a=R.crouchSpeed:i?a=R.sprintSpeed+(R.flowSpeed-R.sprintSpeed)*n.momentum:e.forward<-.1&&(a*=.75);let o=this.physics.openDirection(n,this.wishX,this.wishZ),s=Math.hypot(o.x,o.z),c=s>0?o.x/s:0,l=s>0?o.z/s:0;if(a*=Math.min(1,s*R.wallEase),r<.4){let e=Math.min(a,r+R.launchAccel*t);n.vx=c*e,n.vz=l*e;return}let u=n.vx/r,d=n.vz/r,f=u*c+d*l;if(f<-.35){let e=(R.brakeDecel+R.launchAccel)*t;n.vx+=c*e,n.vz+=l*e;return}let p=Math.acos(Math.min(1,Math.max(-1,f))),m=Math.min(1,r/R.sprintSpeed),h=R.turnRateSlow+(R.turnRateFast-R.turnRateSlow)*m,g=Math.min(p,h*t),_=u*l-d*c>=0?1:-1,v=Math.sin(g)*_,y=Math.cos(g),b=r*(1-R.turnScrub*g);if(b>a){let e=r>a+2.5||!i?R.brakeDecel*.4:R.overspeedDecel;b=Math.max(a,b-e*t)}else{let e=b<R.jogSpeed?R.launchAccel:b<R.sprintSpeed?R.sprintAccel:R.flowAccel;b=Math.min(a,b+e*t)}n.vx=(u*y-d*v)*b,n.vz=(u*v+d*y)*b}moveOnGround(e){let t=this.body;t.vy=0;let n=this.physics.move(t,e,!0);return n.grounded?this.touchGround():(this.leaveGround(),this.ranOff=!0,this.coyote=dt.coyoteTime),n}touchGround(){this.lastWallKey=-1,this.wallChain=0,this.launchSolid=this.body.ground?.launch??null}leaveGround(){this.setMode(`air`),this.body.ground=null,this.body.airTime=0,this.ranOff=!1,this.cuttableJump=!1}tryGroundJump(){let e=this.body;if(e.height<ut.standHeight&&!this.physics.canStand(e))return!1;let t=this.launchSolid;return this.jumpBuffer=0,this.coyote=0,e.mode===`slide`&&this.events.push({type:`slideEnd`}),e.height=ut.standHeight,this.leaveGround(),t?(e.vy=t.up,e.speed>1&&this.setSpeed(Math.max(e.speed,t.forward)),this.launchSolid=null,this.gainMomentum(),this.events.push({type:`jump`,kind:`launch`})):(e.vy=dt.speed,this.cuttableJump=!0,this.events.push({type:`jump`,kind:`ground`})),!0}crouch(){this.setMode(`crouch`),this.body.height=ut.lowHeight}standUp(){this.setMode(`ground`),this.body.height=ut.standHeight}advanceStride(e){let t=this.body,n=t.speed;if(n<.6){t.stride=0;return}let r=1.55+n*.29,i=Math.floor(t.stride/Math.PI);t.stride+=r*Math.PI*e;let a=Math.floor(t.stride/Math.PI);a!==i&&this.footstep(a%2==0?-1:1,!1)}footstep(e,t){this.events.push({type:`footstep`,side:e,speed:this.body.speed,surface:this.surface(),onWall:t})}surface(){return this.body.ground?.surface??`concrete`}wantsSlide(e){return(e.slideHeld||this.slideBuffer>0)&&this.body.speed>=mt.minSpeed}startSlide(){let e=this.body;if(this.slideBuffer=0,this.setMode(`slide`),e.height=ut.lowHeight,this.slideBoostCooldown<=0){let t=Math.min(e.speed+mt.boost,mt.maxBoostSpeed);this.setSpeed(Math.max(e.speed,t)),this.gainMomentum()}this.slideBoostCooldown=mt.boostCooldown,this.events.push({type:`slideStart`,speed:e.speed})}stepSlide(e,t){let n=this.body;if(this.tryUse(e)||this.jumpBuffer>0&&this.tryGroundJump())return t;let r=Math.min(1,Math.max(0,(n.modeTime-mt.glideTime)/(mt.rampTime-mt.glideTime))),i=mt.frictionStart+(mt.frictionEnd-mt.frictionStart)*r,a=this.downhillAccel();a>.5?(this.setSpeed(Math.max(n.speed,Math.min(mt.maxDownhillSpeed,n.speed+a*t))),n.modeTime=Math.min(n.modeTime,mt.minTime)):this.setSpeed(Math.max(0,n.speed+(a-i)*t)),this.steer(mt.turnRate*t);let o=this.moveOnGround(t);if(o.wallImpact>5&&this.events.push({type:`bump`,impact:o.wallImpact}),n.mode!==`slide`)return this.events.push({type:`slideEnd`}),0;let s=!e.slideHeld&&n.modeTime>=mt.minTime,c=n.speed<mt.exitSpeed;return!s&&!c&&o.wallImpact<3||(this.physics.canStand(n)?(this.events.push({type:`slideEnd`}),c&&e.slideHeld?this.crouch():this.standUp()):c&&(this.events.push({type:`slideEnd`}),this.crouch())),0}downhillAccel(){let e=this.body,t=e.ground,n=e.speed;if(!t||t.shape!==`ramp`||n<.1)return 0;let r=.2;return(t.topAt(e.x,e.z)-t.topAt(e.x+e.vx/n*r,e.z+e.vz/n*r))/r*dt.gravityRise*.8}stepAir(e,t){let n=this.body;if(this.tryUse(e))return t;if(this.jumpBuffer>0){if(this.coyote>0&&this.tryGroundJump())return t;if(this.wallCoyote>0)return this.wallJump(e),t}if(this.cableRest===0&&this.tryGrabZipline(vt.grabRadius))return t;n.airTime+=t,n.height<ut.standHeight&&this.physics.canStand(n)&&(n.height=ut.standHeight);let r=dt.gravityFall;if(n.vy>0&&(r=this.cuttableJump&&!e.jumpHeld?dt.gravityCut:dt.gravityRise),n.vy=Math.max(-dt.maxFallSpeed,n.vy-r*t),this.steerInAir(t),n.speed>ft.dragSpeed&&this.setSpeed(Math.max(ft.dragSpeed,n.speed-ft.drag*t)),this.tryStartWallRun(e))return t;let i=-n.vy,a=this.physics.move(n,t,!1);return a.grounded?(this.land(Math.max(i,a.landingSpeed),e),0):(a.wallImpact>6&&this.events.push({type:`bump`,impact:a.wallImpact}),this.tryMantle(e),0)}steerInAir(e){if(!this.hasWish)return;let t=this.body,n=t.speed,r=ft.accel*(1-this.kickLeft/gt.kickTime);t.vx+=this.wishX*r*e,t.vz+=this.wishZ*r*e;let i=Math.max(n,ft.freeSpeed);t.speed>i&&this.setSpeed(i)}land(e,t){let n=this.body;this.touchGround(),this.coyote=0,this.wallCoyote=0,this.cuttableJump=!1;let r=this.wantsSlide(t),i=Math.min(1,Math.max(0,(e-pt.soft)/(pt.hard-pt.soft))),a=e>=pt.hard&&!r;this.events.push({type:`land`,impact:e,hard:a,surface:this.surface()}),n.airTime>.2&&(n.stride=(Math.floor(n.stride/Math.PI)+1)*Math.PI),r?this.startSlide():(i>0&&(this.setSpeed(n.speed*(1-(pt.softLoss+(pt.hardLoss-pt.softLoss)*i))),a&&(n.momentum*=.4)),t.slideHeld||n.height<ut.standHeight&&!this.physics.canStand(n)?this.crouch():this.standUp())}tryMantle(e){if(e.forward<=0||!this.hasWish)return!1;let t=this.parkour.planMantle(this.body,this.wishX,this.wishZ,this.approach);return t?(this.startScript(`mantle`,t),this.events.push({type:`mantle`,duration:t.duration,height:t.endY-t.startY,side:this.supportSide}),!0):!1}tryStartWallRun(e){let t=this.body;if(t.airTime<.05||e.forward<=0||this.wallChain>=gt.maxChain||this.world.ground(t.x,t.z,ut.radius*.8,t.y-.5,t.y))return!1;let n=this.parkour.findWallRun(t,this.lastWallKey);if(!n)return!1;let r=t.speed;this.attachToWall(n);let i=t.vx*t.wallTx+t.vz*t.wallTz,a=Math.max(i,Math.min(r,gt.carrySpeed)),o=gt.chainFalloff**this.wallChain,s=t.vy<0?gt.liftSpeed*o+t.vy*.35:Math.min(gt.maxEntryRise,Math.max(t.vy*.8,gt.liftSpeed*o));return this.setMode(`wallrun`),this.wallChain++,t.vx=t.wallTx*a,t.vz=t.wallTz*a,t.vy=s,t.stride=0,this.cuttableJump=!1,this.ranOff||(this.jumpBuffer=0),this.lateJump=this.ranOff?gt.lateJump:0,this.ranOff=!1,this.gainMomentum(),this.events.push({type:`wallRunStart`,side:t.wallSide===-1?-1:1}),!0}attachToWall(e){let t=this.body,n=-e.nz,r=e.nx;t.vx*n+t.vz*r<0&&(n=-n,r=-r),t.wallNx=e.nx,t.wallNz=e.nz,t.wallTx=n,t.wallTz=r,t.wallSide=-(e.nx*-r+e.nz*n)>0?1:-1,t.wallDistance=e.distance,this.lastWallKey=e.key}stepWallRun(e,t){let n=this.body;if(this.jumpBuffer>0&&this.lateJump>0)this.jumpBuffer=0,this.lateJump=0,n.vy=Math.max(n.vy,gt.maxEntryRise),this.events.push({type:`jump`,kind:`ground`});else if(this.jumpBuffer>0)return this.wallJump(e),t;let r=this.parkour.continueWallRun(n),i=n.vx*n.wallTx+n.vz*n.wallTz,a=this.hasWish&&this.wishX*n.wallNx+this.wishZ*n.wallNz>.8;if(!r||n.modeTime>gt.maxTime||i<gt.minSpeed*.6||this.slideBuffer>0||e.forward<0||a)return this.slideBuffer=0,this.leaveWall(),t;this.lastWallKey=r.key,n.wallDistance=r.distance;let o=i<gt.carrySpeed?Math.min(gt.carrySpeed,i+gt.accel*t):Math.max(gt.carrySpeed,i-.6*t),s=r.distance-ut.radius-.03,c=Math.min(4,Math.max(-2,s*14));n.vx=n.wallTx*o-r.nx*c,n.vz=n.wallTz*o-r.nz*c;let l=Math.min(1,Math.max(0,(n.modeTime-gt.gripTime)/(gt.maxTime-gt.gripTime)));n.vy-=(gt.gravity+(gt.fadeGravity-gt.gravity)*l)*t;let u=Math.floor(n.stride/Math.PI);n.stride+=4.3*Math.PI*t;let d=Math.floor(n.stride/Math.PI);d!==u&&this.footstep(d%2==0?-1:1,!0);let f=this.physics.move(n,t,!1);return f.grounded?(this.events.push({type:`wallRunEnd`}),this.land(f.landingSpeed,e),0):(this.tryMantle(e),0)}leaveWall(){this.setMode(`air`),this.body.airTime=0,this.wallCoyote=gt.coyoteTime,this.events.push({type:`wallRunEnd`})}wallJump(e){let t=this.body;t.mode===`wallrun`&&this.events.push({type:`wallRunEnd`}),this.jumpBuffer=0,this.wallCoyote=0,this.coyote=0;let n=Math.max(0,-Math.sin(e.yaw)*t.wallNx-Math.cos(e.yaw)*t.wallNz),r=gt.jumpOut+2.4*n,i=Math.max(gt.minSpeed,t.vx*t.wallTx+t.vz*t.wallTz),a=Math.max(gt.maxKickSpeed,i),o=Math.min(i*(1-.3*n),Math.sqrt(a*a-r*r));t.vx=t.wallTx*o+t.wallNx*r,t.vz=t.wallTz*o+t.wallNz*r,t.vy=gt.jumpUp*gt.chainFalloff**Math.max(0,this.wallChain-1),this.setMode(`air`),t.airTime=0,this.kickLeft=gt.kickTime,this.cuttableJump=!1,this.gainMomentum(),this.events.push({type:`jump`,kind:`wall`})}tryUse(e){if(this.useBuffer<=0)return!1;if(this.tryGrabZipline(vt.useRadius))return!0;if(this.useBuffer<=vt.bufferTime-_t.bufferTime)return!1;let t=this.body,n=this.lookAhead(e.yaw,(e,n)=>this.parkour.planVault(t,e,n,this.approach));if(n)return this.startScript(`vault`,n),this.events.push({type:`vault`,duration:n.duration,side:this.supportSide}),!0;let r=this.lookAhead(e.yaw,(e,n)=>this.parkour.planMantle(t,e,n,this.approach));return r?(this.startScript(`mantle`,r),this.events.push({type:`mantle`,duration:r.duration,height:r.endY-r.startY,side:this.supportSide}),!0):!1}startScript(e,t){let n=this.body;n.mode===`slide`&&this.events.push({type:`slideEnd`}),n.mode===`wallrun`&&this.events.push({type:`wallRunEnd`}),this.setMode(e),this.useBuffer=0,this.slideBuffer=0,n.ground=null,n.height=ut.lowHeight,n.script=t,this.supportSide=this.supportSide===1?-1:1,this.lastWallKey=-1,this.wallChain=0,this.gainMomentum()}stepScript(e,t){let n=this.body,r=n.script;if(!r)return this.leaveGround(),t;r.time+=t;let i=Math.min(1,r.time/r.duration),a=n.x,o=n.y,s=n.z;if(I(r,i,n),n.stepOffset-=n.y-o,i<1)return n.vx=(n.x-a)/t,n.vy=(n.y-o)/t,n.vz=(n.z-s)/t,0;let c=n.mode===`vault`;if(n.script=null,n.vx=r.exitVx,n.vy=r.exitVy,n.vz=r.exitVz,this.physics.canStand(n)&&(n.height=ut.standHeight),this.leaveGround(),this.coyote=dt.coyoteTime,this.launchSolid=null,!c){let t=this.world.ground(n.x,n.z,ut.radius*.9,n.y-.3,n.y+.1);t&&(n.y=t.height,n.ground=t.solid,n.vy=0,this.touchGround(),this.wantsSlide(e)?this.startSlide():e.slideHeld||n.height<ut.standHeight?this.crouch():this.standUp())}return r.time-r.duration}tryGrabZipline(e){let t=this.body,n=this.parkour.findZipline(t,e);if(!n)return!1;let r=this.ziplines[n.index];return t.mode===`slide`&&this.events.push({type:`slideEnd`}),this.setMode(`zipline`),this.useBuffer=0,this.jumpBuffer=0,this.lastWallKey=-1,this.wallChain=0,t.ground=null,t.height=ut.standHeight,t.ziplineIndex=n.index,t.ziplineDistance=n.distance,this.swing.start(t,r,n.distance,n.speed),this.setVelocityAlong(r,n.speed),this.gainMomentum(),this.events.push({type:`ziplineStart`}),!0}stepZipline(e){let t=this.body,n=this.ziplines[t.ziplineIndex];if(!n)return this.leaveGround(),e;let r=n.length-1.2-t.ziplineDistance,i=3-n.dy*dt.gravityRise*.8,a=Math.min(t.vx*n.dx+t.vy*n.dy+t.vz*n.dz+i*e,vt.maxSpeed,Math.sqrt(vt.exitSpeed**2+2*vt.brake*Math.max(0,r)));t.ziplineDistance+=a*e,this.setVelocityAlong(n,a),this.swing.update(e),this.swing.offset(t.swing),this.swing.feetAt(n,t.ziplineDistance,t);let o=this.world.ground(t.x,t.z,ut.radius*.9,t.y,t.y+vt.brush);o&&(t.y=o.height);let s=this.jumpBuffer>0&&t.modeTime>.25,c=t.ziplineDistance>=n.length-1.2;return!s&&!c||(this.jumpBuffer=0,this.useBuffer=0,this.cableRest=vt.restTime,this.leaveGround(),t.vy=s?dt.speed*.75:1.5,this.events.push({type:`ziplineEnd`}),s&&this.events.push({type:`jump`,kind:`zipline`})),0}setVelocityAlong(e,t){this.body.vx=e.dx*t,this.body.vy=e.dy*t,this.body.vz=e.dz*t}setMode(e){this.body.mode=e,this.body.modeTime=0,e!==`wallrun`&&(this.body.wallSide=0),e!==`zipline`&&(this.body.ziplineIndex=-1)}setSpeed(e){let t=this.body,n=t.speed;n<1e-4||(t.vx*=e/n,t.vz*=e/n)}steer(e){if(!this.hasWish)return;let t=this.body,n=t.speed;if(n<.1)return;let r=(t.vx*this.wishZ-t.vz*this.wishX)/n,i=(t.vx*this.wishX+t.vz*this.wishZ)/n;if(i<-.2)return;let a=Math.min(e,Math.max(-e,Math.atan2(r,i))),{vx:o,vz:s}=t;t.vx=o*Math.cos(a)-s*Math.sin(a),t.vz=o*Math.sin(a)+s*Math.cos(a)}gainMomentum(){this.body.momentum=Math.min(1,this.body.momentum+ht.move)}updateMomentum(e){let t=this.body,n=t.speed;t.mode!==`vault`&&t.mode!==`mantle`&&t.mode!==`zipline`&&(n>R.sprintSpeed*.92?t.momentum=Math.min(1,t.momentum+e/ht.fillTime):n<R.jogSpeed&&(t.momentum=Math.max(0,t.momentum-e/ht.drainTime)))}},bt=`attached`,xt=`detached`,St=1e3,Ct=1001,wt=1002,Tt=1003,Et=1004,en=1005,tn=1006,nn=1007,rn=1008,an=1009,on=1010,sn=1011,cn=1012,ln=1013,un=1014,dn=1015,fn=1016,pn=1017,mn=1018,hn=1020,gn=35902,_n=35899,vn=1021,yn=1022,bn=1023,xn=1026,Sn=1027,Cn=1028,wn=1029,Tn=1030,En=1031,er=1033,tr=33776,nr=33777,rr=33778,ir=33779,ar=35840,or=35841,sr=35842,cr=35843,lr=36196,ur=37492,dr=37496,fr=37488,pr=37489,mr=37490,hr=37491,gr=37808,_r=37809,vr=37810,yr=37811,br=37812,xr=37813,Sr=37814,Cr=37815,wr=37816,Tr=37817,Er=37818,ei=37819,ti=37820,ni=37821,ri=36492,ii=36494,ai=36495,oi=36283,si=36284,ci=36285,li=36286,ui=2300,di=2301,fi=2302,pi=2303,mi=2400,hi=2401,gi=2402,_i=3200,vi=`srgb`,yi=`srgb-linear`,bi=`linear`,xi=`srgb`,Si=7680,Ci=35044,wi=35048,Ti=2e3;function Ei(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function ea(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function ta(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function na(){let e=ta(`canvas`);return e.style.display=`block`,e}var ra={};function ia(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function aa(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function z(...e){e=aa(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function B(...e){e=aa(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function oa(...e){let t=e.join(` `);t in ra||(ra[t]=!0,z(...e))}function sa(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var ca={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},la=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},ua=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),da=Math.PI/180,fa=180/Math.PI;function pa(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(ua[e&255]+ua[e>>8&255]+ua[e>>16&255]+ua[e>>24&255]+`-`+ua[t&255]+ua[t>>8&255]+`-`+ua[t>>16&15|64]+ua[t>>24&255]+`-`+ua[n&63|128]+ua[n>>8&255]+`-`+ua[n>>16&255]+ua[n>>24&255]+ua[r&255]+ua[r>>8&255]+ua[r>>16&255]+ua[r>>24&255]).toLowerCase()}function ma(e,t,n){return Math.max(t,Math.min(n,e))}function ha(e,t){return(e%t+t)%t}function ga(e,t,n){return(1-n)*e+n*t}function _a(e){return 2**Math.floor(Math.log2(e))}function va(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function ya(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=va(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function ba(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=va(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var V=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ma(this.x,e.x,t.x),this.y=ma(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ma(this.x,e,t),this.y=ma(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ma(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ma(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},xa=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:z(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ma(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},H=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Ca.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Ca.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ma(this.x,e.x,t.x),this.y=ma(this.y,e.y,t.y),this.z=ma(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ma(this.x,e,t),this.y=ma(this.y,e,t),this.z=ma(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ma(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Sa.copy(this).projectOnVector(e),this.sub(Sa)}reflect(e){return this.sub(Sa.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ma(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Sa=new H,Ca=new xa,U=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return oa(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(wa.makeScale(e,t)),this}rotate(e){return oa(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(wa.makeRotation(-e)),this}translate(e,t){return oa(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(wa.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},wa=new U,Ta=new U().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ea=new U().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),eo=function(){let e={enabled:!0,workingColorSpace:yi,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=to(e.r),e.g=to(e.g),e.b=to(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=no(e.r),e.g=no(e.g),e.b=no(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?bi:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[yi]:{primaries:t,whitePoint:r,transfer:bi,toXYZ:Ta,fromXYZ:Ea,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:vi},outputColorSpaceConfig:{drawingBufferColorSpace:vi}},[vi]:{primaries:t,whitePoint:r,transfer:xi,toXYZ:Ta,fromXYZ:Ea,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:vi}}}),e}();function to(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function no(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var ro,io=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{ro===void 0&&(ro=ta(`canvas`)),ro.width=e.width,ro.height=e.height;let t=ro.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=ro}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=ta(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=to(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(to(t[e]/255)*255):t[e]=to(t[e]);return{data:t,width:e.width,height:e.height}}return z(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},ao=0,oo=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:ao++}),this.uuid=pa(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(so(r[t].image)):e.push(so(r[t]))}else e=so(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function so(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?io.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(z(`Texture: Unable to serialize Texture.`),{})}var co=0,lo=new H,uo=class e extends la{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=Ct,i=Ct,a=tn,o=rn,s=bn,c=an,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:co++}),this.uuid=pa(),this.name=``,this.source=new oo(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new V(0,0),this.repeat=new V(1,1),this.center=new V(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new U,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(lo).x}get height(){return this.source.getSize(lo).y}get depth(){return this.source.getSize(lo).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){z(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?z(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case St:e.x-=Math.floor(e.x);break;case Ct:e.x=e.x<0?0:1;break;case wt:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case St:e.y-=Math.floor(e.y);break;case Ct:e.y=e.y<0?0:1;break;case wt:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};uo.DEFAULT_IMAGE=null,uo.DEFAULT_MAPPING=300,uo.DEFAULT_ANISOTROPY=1;var fo=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=ma(e.w,-1,1);this.w=2*Math.acos(t);let n=Math.sqrt(1-t*t);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ma(this.x,e.x,t.x),this.y=ma(this.y,e.y,t.y),this.z=ma(this.z,e.z,t.z),this.w=ma(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ma(this.x,e,t),this.y=ma(this.y,e,t),this.z=ma(this.z,e,t),this.w=ma(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ma(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},po=class extends la{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:tn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new fo(0,0,e,t),this.scissorTest=!1,this.viewport=new fo(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new uo({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:tn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++){let i=this.textures[r],a=i.images?i.images[0]:i.image;a.width=e,a.height=t,a.depth=n,i.isData3DTexture!==!0&&(i.isArrayTexture=a.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=n),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new oo(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},mo=class extends po{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},ho=class extends uo{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=Tt,this.minFilter=Tt,this.wrapR=Ct,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},go=class extends uo{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=Tt,this.minFilter=Tt,this.wrapR=Ct,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},_o=class extends mo{constructor(e=1,t=1,n=1,r={}){super(e,t,r),this.isWebGL3DRenderTarget=!0,this.depth=n,this.texture=new go(null,e,t,n),this._setTextureOptions(r),this.texture.isRenderTargetTexture=!0}},W=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/vo.setFromMatrixColumn(e,0).length(),i=1/vo.setFromMatrixColumn(e,1).length(),a=1/vo.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(bo,e,xo)}lookAt(e,t,n){let r=this.elements;return wo.subVectors(e,t),wo.lengthSq()===0&&(wo.z=1),wo.normalize(),So.crossVectors(n,wo),So.lengthSq()===0&&(Math.abs(n.z)===1?wo.x+=1e-4:wo.z+=1e-4,wo.normalize(),So.crossVectors(n,wo)),So.normalize(),Co.crossVectors(wo,So),r[0]=So.x,r[4]=Co.x,r[8]=wo.x,r[1]=So.y,r[5]=Co.y,r[9]=wo.y,r[2]=So.z,r[6]=Co.z,r[10]=wo.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],ee=r[14],M=r[3],te=r[7],ne=r[11],re=r[15];return i[0]=a*x+o*T+s*k+c*M,i[4]=a*S+o*E+s*A+c*te,i[8]=a*C+o*D+s*j+c*ne,i[12]=a*w+o*O+s*ee+c*re,i[1]=l*x+u*T+d*k+f*M,i[5]=l*S+u*E+d*A+f*te,i[9]=l*C+u*D+d*j+f*ne,i[13]=l*w+u*O+d*ee+f*re,i[2]=p*x+m*T+h*k+g*M,i[6]=p*S+m*E+h*A+g*te,i[10]=p*C+m*D+h*j+g*ne,i[14]=p*w+m*O+h*ee+g*re,i[3]=_*x+v*T+y*k+b*M,i[7]=_*S+v*E+y*A+b*te,i[11]=_*C+v*D+y*j+b*ne,i[15]=_*w+v*O+y*ee+b*re,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=vo.set(r[0],r[1],r[2]).length(),o=vo.set(r[4],r[5],r[6]).length(),s=vo.set(r[8],r[9],r[10]).length();i<0&&(a=-a),yo.copy(this);let c=1/a,l=1/o,u=1/s;return yo.elements[0]*=c,yo.elements[1]*=c,yo.elements[2]*=c,yo.elements[4]*=l,yo.elements[5]*=l,yo.elements[6]*=l,yo.elements[8]*=u,yo.elements[9]*=u,yo.elements[10]*=u,t.setFromRotationMatrix(yo),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=Ti,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=Ti,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},vo=new H,yo=new W,bo=new H(0,0,0),xo=new H(1,1,1),So=new H,Co=new H,wo=new H,To=new W,Eo=new xa,es=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(ma(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-ma(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(ma(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-ma(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(ma(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-ma(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:z(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return To.makeRotationFromQuaternion(e),this.setFromRotationMatrix(To,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Eo.setFromEuler(this),this.setFromQuaternion(Eo,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};es.DEFAULT_ORDER=`XYZ`;var ts=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},ns=0,rs=new H,is=new xa,as=new W,os=new H,ss=new H,cs=new H,ls=new xa,us=new H(1,0,0),ds=new H(0,1,0),fs=new H(0,0,1),ps={type:`added`},ms={type:`removed`},hs={type:`childadded`,child:null},gs={type:`childremoved`,child:null},_s=!0,vs=!0,ys=class e extends la{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ns++}),this.uuid=pa(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new H,n=new es,r=new xa,i=new H(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new W},normalMatrix:{value:new U}}),this.matrix=new W,this.matrixWorld=new W,this.matrixAutoUpdate=_s,this.matrixWorldAutoUpdate=vs,this.matrixWorldNeedsUpdate=!1,this.layers=new ts,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return is.setFromAxisAngle(e,t),this.quaternion.multiply(is),this}rotateOnWorldAxis(e,t){return is.setFromAxisAngle(e,t),this.quaternion.premultiply(is),this}rotateX(e){return this.rotateOnAxis(us,e)}rotateY(e){return this.rotateOnAxis(ds,e)}rotateZ(e){return this.rotateOnAxis(fs,e)}translateOnAxis(e,t){return rs.copy(e).applyQuaternion(this.quaternion),this.position.add(rs.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(us,e)}translateY(e){return this.translateOnAxis(ds,e)}translateZ(e){return this.translateOnAxis(fs,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(as.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?os.copy(e):os.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),ss.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?as.lookAt(ss,os,this.up):as.lookAt(os,ss,this.up),this.quaternion.setFromRotationMatrix(as),r&&(as.extractRotation(r.matrixWorld),is.setFromRotationMatrix(as),this.quaternion.premultiply(is.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(B(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(ps),hs.child=e,this.dispatchEvent(hs),hs.child=null):B(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(ms),gs.child=e,this.dispatchEvent(gs),gs.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),as.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),as.multiply(e.parent.matrixWorld)),e.applyMatrix4(as),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(ps),hs.child=e,this.dispatchEvent(hs),hs.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ss,e,cs),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ss,ls,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}return n}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return oa(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),_s}static set DEFAULT_MATRIX_AUTO_UPDATE(e){oa(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),_s=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return oa(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),vs}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){oa(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),vs=e}};ys.DEFAULT_UP=new H(0,1,0);var bs=class extends ys{constructor(){super(),this.isGroup=!0,this.type=`Group`}},xs={type:`move`},Ss=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new bs,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new bs,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new H,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new H),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new bs,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new H,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new H,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(xs)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new bs;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},Cs={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},ws={h:0,s:0,l:0},Ts={h:0,s:0,l:0};function Es(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var G=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=vi){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,eo.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=eo.workingColorSpace){return this.r=e,this.g=t,this.b=n,eo.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=eo.workingColorSpace){if(e=ha(e,1),t=ma(t,0,1),n=ma(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=Es(i,r,e+1/3),this.g=Es(i,r,e),this.b=Es(i,r,e-1/3)}return eo.colorSpaceToWorking(this,r),this}setStyle(e,t=vi){function n(t){t!==void 0&&parseFloat(t)<1&&z(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:z(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);z(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=vi){let n=Cs[e.toLowerCase()];return n===void 0?z(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=to(e.r),this.g=to(e.g),this.b=to(e.b),this}copyLinearToSRGB(e){return this.r=no(e.r),this.g=no(e.g),this.b=no(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=vi){return eo.workingToColorSpace(ec.copy(this),e),Math.round(ma(ec.r*255,0,255))*65536+Math.round(ma(ec.g*255,0,255))*256+Math.round(ma(ec.b*255,0,255))}getHexString(e=vi){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=eo.workingColorSpace){eo.workingToColorSpace(ec.copy(this),t);let n=ec.r,r=ec.g,i=ec.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=eo.workingColorSpace){return eo.workingToColorSpace(ec.copy(this),t),e.r=ec.r,e.g=ec.g,e.b=ec.b,e}getStyle(e=vi){eo.workingToColorSpace(ec.copy(this),e);let t=ec.r,n=ec.g,r=ec.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(ws),this.setHSL(ws.h+e,ws.s+t,ws.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(ws),e.getHSL(Ts),ws.s===0&&(ws.h=Ts.h),Ts.s===0&&(Ts.h=ws.h);let n=ga(ws.h,Ts.h,t),r=ga(ws.s,Ts.s,t),i=ga(ws.l,Ts.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},ec=new G;G.NAMES=Cs;var tc=class extends ys{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new es,this.environmentIntensity=1,this.environmentRotation=new es,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},nc=new H,rc=new H,ic=new H,ac=new H,oc=new H,sc=new H,cc=new H,lc=new H,uc=new H,dc=new H,fc=new fo,pc=new fo,mc=new fo,hc=class e{constructor(e=new H,t=new H,n=new H){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),nc.subVectors(e,t),r.cross(nc);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){nc.subVectors(r,t),rc.subVectors(n,t),ic.subVectors(e,t);let a=nc.dot(nc),o=nc.dot(rc),s=nc.dot(ic),c=rc.dot(rc),l=rc.dot(ic),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,ac)!==null&&ac.x>=0&&ac.y>=0&&ac.x+ac.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,ac)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,ac.x),s.addScaledVector(a,ac.y),s.addScaledVector(o,ac.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return fc.setScalar(0),pc.setScalar(0),mc.setScalar(0),fc.fromBufferAttribute(e,t),pc.fromBufferAttribute(e,n),mc.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(fc,i.x),a.addScaledVector(pc,i.y),a.addScaledVector(mc,i.z),a}static isFrontFacing(e,t,n,r){return nc.subVectors(n,t),rc.subVectors(e,t),nc.cross(rc).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return nc.subVectors(this.c,this.b),rc.subVectors(this.a,this.b),nc.cross(rc).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;oc.subVectors(r,n),sc.subVectors(i,n),lc.subVectors(e,n);let s=oc.dot(lc),c=sc.dot(lc);if(s<=0&&c<=0)return t.copy(n);uc.subVectors(e,r);let l=oc.dot(uc),u=sc.dot(uc);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(oc,a);dc.subVectors(e,i);let f=oc.dot(dc),p=sc.dot(dc);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(sc,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return cc.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(cc,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(oc,a).addScaledVector(sc,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},gc=class{constructor(e=new H(1/0,1/0,1/0),t=new H(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(vc.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(vc.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=vc.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,vc):vc.fromBufferAttribute(r,t),vc.applyMatrix4(e.matrixWorld),this.expandByPoint(vc);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),yc.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),yc.copy(e.boundingBox)),yc.applyMatrix4(e.matrixWorld),this.union(yc)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return!e.isEmpty()&&(this.clampPoint(e.center,vc),vc.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(Ec),el.subVectors(this.max,Ec),bc.subVectors(e.a,Ec),xc.subVectors(e.b,Ec),Sc.subVectors(e.c,Ec),!il(rl,bc,xc,Sc,el)))return!1;Cc.subVectors(xc,bc),wc.subVectors(Sc,xc),Tc.subVectors(bc,Sc);let t=[0,-Cc.z,Cc.y,0,-wc.z,wc.y,0,-Tc.z,Tc.y,Cc.z,0,-Cc.x,wc.z,0,-wc.x,Tc.z,0,-Tc.x,-Cc.y,Cc.x,0,-wc.y,wc.x,0,-Tc.y,Tc.x,0];return il(t,bc,xc,Sc,el)?(tl.crossVectors(Cc,wc),t=[tl.x,tl.y,tl.z],il(t,bc,xc,Sc,el)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,vc).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(vc).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(_c[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),_c[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),_c[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),_c[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),_c[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),_c[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),_c[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),_c[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(_c)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},_c=[new H,new H,new H,new H,new H,new H,new H,new H],vc=new H,yc=new gc,bc=new H,xc=new H,Sc=new H,Cc=new H,wc=new H,Tc=new H,Ec=new H,el=new H,tl=new H,nl=new H,rl=[1,0,0,0,1,0,0,0,1];function il(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){nl.fromArray(e,a);let o=i.x*Math.abs(nl.x)+i.y*Math.abs(nl.y)+i.z*Math.abs(nl.z),s=t.dot(nl),c=n.dot(nl),l=r.dot(nl);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var al=new H,ol=new V,sl=0,cl=class extends la{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:sl++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=Ci,this.updateRanges=[],this.gpuType=dn,this.version=0,this._normalizationScale=e===void 0?void 0:va(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)ol.fromBufferAttribute(this,t),ol.applyMatrix3(e),this.setXY(t,ol.x,ol.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)al.fromBufferAttribute(this,t),al.applyMatrix3(e),this.setXYZ(t,al.x,al.y,al.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)al.fromBufferAttribute(this,t),al.applyMatrix4(e),this.setXYZ(t,al.x,al.y,al.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)al.fromBufferAttribute(this,t),al.applyNormalMatrix(e),this.setXYZ(t,al.x,al.y,al.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)al.fromBufferAttribute(this,t),al.transformDirection(e),this.setXYZ(t,al.x,al.y,al.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?ya(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?ba(e,this.array):Math.round(e*t)}},ll=class extends cl{constructor(e,t,n){super(new Uint16Array(e),t,n)}},ul=class extends cl{constructor(e,t,n){super(new Uint32Array(e),t,n)}},dl=class extends cl{constructor(e,t,n){super(new Float32Array(e),t,n)}},fl=new gc,pl=new H,ml=new H,hl=class{constructor(e=new H,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?fl.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;pl.subVectors(e,this.center);let t=pl.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(pl,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(ml.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(pl.copy(e.center).add(ml)),this.expandByPoint(pl.copy(e.center).sub(ml))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},gl=0,_l=new W,vl=new ys,yl=new H,bl=new gc,xl=new gc,Sl=new H,Cl=new H,wl=new H,Tl=class e extends la{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:gl++}),this.uuid=pa(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(Ei(e)?ul:ll)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new U().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return _l.makeRotationFromQuaternion(e),this.applyMatrix4(_l),this}rotateX(e){return _l.makeRotationX(e),this.applyMatrix4(_l),this}rotateY(e){return _l.makeRotationY(e),this.applyMatrix4(_l),this}rotateZ(e){return _l.makeRotationZ(e),this.applyMatrix4(_l),this}translate(e,t,n){return _l.makeTranslation(e,t,n),this.applyMatrix4(_l),this}scale(e,t,n){return _l.makeScale(e,t,n),this.applyMatrix4(_l),this}lookAt(e){return vl.lookAt(e),vl.updateMatrix(),this.applyMatrix4(vl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(yl).negate(),this.translate(yl.x,yl.y,yl.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new dl(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&z(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new gc);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)B(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new H(-1/0,-1/0,-1/0),new H(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];bl.setFromBufferAttribute(n),this.morphTargetsRelative?(Cl.addVectors(this.boundingBox.min,bl.min),wl.addVectors(this.boundingBox.max,bl.max),this.boundingBox.expandByPoint(Cl),this.boundingBox.expandByPoint(wl)):(this.boundingBox.expandByPoint(bl.min),this.boundingBox.expandByPoint(bl.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&B(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new hl);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)B(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new H,1/0);else if(e){let n=this.boundingSphere.center;if(bl.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];xl.setFromBufferAttribute(n),this.morphTargetsRelative?(Cl.addVectors(bl.min,xl.min),wl.addVectors(bl.max,xl.max),bl.expandByPoint(Cl),bl.expandByPoint(wl)):(bl.expandByPoint(xl.min),bl.expandByPoint(xl.max))}bl.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)Sl.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(Sl));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)Sl.fromBufferAttribute(a,t),o&&(yl.fromBufferAttribute(e,t),Sl.add(yl)),r=Math.max(r,n.distanceToSquared(Sl))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&B(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){B(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new cl(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new H,s[e]=new H;let l=new H,u=new H,d=new H,f=new V,p=new V,m=new V,h=new H,g=new H;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=Math.min(e.count,r+i);t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new H,b=new H,x=new H,S=new H;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),y.lengthSq()===0&&(Math.abs(S.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(S,y).normalize()),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new cl(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new H,i=new H,a=new H,o=new H,s=new H,c=new H,l=new H,u=new H;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Sl.fromBufferAttribute(e,t),Sl.normalize(),e.setXYZ(t,Sl.x,Sl.y,Sl.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new cl(a,r,i)}if(this.index===null)return z(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},El=new H,eu=new H,tu=new U,nu=class{constructor(e=new H(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=El.subVectors(n,t).cross(eu.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(El),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||tu.getNormalMatrix(e),r=this.coplanarPoint(El).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},ru=0,iu=class extends la{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:ru++}),this.uuid=pa(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new G(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Si,this.stencilZFail=Si,this.stencilZPass=Si,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){z(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?z(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new G().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new nu().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new V().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new V().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},au=new H,ou=new H,su=new H,cu=new H,lu=class{constructor(e=new H,t=new H(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,au)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=au.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(au.copy(this.origin).addScaledVector(this.direction,t),au.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){ou.copy(e).add(t).multiplyScalar(.5),su.copy(t).sub(e).normalize(),cu.copy(this.origin).sub(ou);let i=e.distanceTo(t)*.5,a=-this.direction.dot(su),o=cu.dot(this.direction),s=-cu.dot(su),c=cu.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(ou).addScaledVector(su,d),f}intersectSphere(e,t){if(e.radius<0)return null;au.subVectors(e.center,this.origin);let n=au.dot(this.direction),r=au.dot(au)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,au)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,ee,M;if(y>=b&&y>=x?(w=s,D=u,A=p,M=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,ee=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,ee=_)):b>=x?(w=c,D=d,A=m,M=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,ee=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,ee=v)):(w=l,D=f,A=h,M=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,ee=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,ee=g)),w===0)return null;let te=S/w,ne=C/w,re=1/w,ie=T-te*D,ae=E-ne*D,oe=O-te*A,se=k-ne*A,ce=j-te*M,le=ee-ne*M,ue=ce*se-le*oe,de=ie*le-ae*ce,N=oe*ae-se*ie;if(r){if(ue<0||de<0||N<0)return null}else if((ue<0||de<0||N<0)&&(ue>0||de>0||N>0))return null;let fe=ue+de+N;if(fe===0)return null;let pe=re*(ue*D+de*A+N*M);return(fe>0?pe<0:pe>0)?null:this.at(pe/fe,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},uu=class extends iu{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new G(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new es,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},du=new W,fu=new lu,pu=new hl,mu=new H,hu=new H,gu=new H,_u=new H,vu=new H,yu=new H,bu=new H,xu=new V,Su=new V,Cu=new V,wu=new fo,Tu=new fo,Eu=new H,ed=new H,td=class extends ys{constructor(e=new Tl,t=new uu){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){return this.getVertexAttribute(`position`,e,t)}getVertexAttribute(e,t,n){let r=this.geometry,i=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;n.fromBufferAttribute(i,t);let s=this.morphTargetInfluences;if(a&&s){Tu.setScalar(0);for(let e=0,r=a.length;e<r;e++){let r=s[e];r!==0&&(wu.fromBufferAttribute(a[e],t),o?Tu.addScaledVector(wu,r):Tu.addScaledVector(wu.sub(n),r))}n.add(Tu)}return n}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),pu.copy(n.boundingSphere),pu.applyMatrix4(i),fu.copy(e.ray).recast(e.near),pu.containsPoint(fu.origin)===!1&&(fu.intersectSphere(pu,mu)===null||fu.origin.distanceToSquared(mu)>(e.far-e.near)**2)||(du.copy(i).invert(),fu.copy(e.ray).applyMatrix4(du),(n.boundingBox===null||fu.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,fu)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=rd(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=rd(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=rd(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=rd(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function nd(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;ed.copy(s),ed.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(ed);return c<n.near||c>n.far?null:{distance:c,point:ed.clone(),object:e}}function rd(e,t,n,r,i,a,o,s,c,l){e.getVertexAttribute(`position`,s,hu),e.getVertexAttribute(`position`,c,gu),e.getVertexAttribute(`position`,l,_u);let u=nd(e,t,n,r,hu,gu,_u,Eu);if(u){let t=new H;hc.getBarycoord(Eu,hu,gu,_u,t),i&&(e.getVertexAttribute(`uv`,s,xu),e.getVertexAttribute(`uv`,c,Su),e.getVertexAttribute(`uv`,l,Cu),u.uv=new V().addScaledVector(xu,t.x).addScaledVector(Su,t.y).addScaledVector(Cu,t.z)),a&&(e.getVertexAttribute(`uv1`,s,xu),e.getVertexAttribute(`uv1`,c,Su),e.getVertexAttribute(`uv1`,l,Cu),u.uv1=new V().addScaledVector(xu,t.x).addScaledVector(Su,t.y).addScaledVector(Cu,t.z)),o&&(e.getVertexAttribute(`normal`,s,vu),e.getVertexAttribute(`normal`,c,yu),e.getVertexAttribute(`normal`,l,bu),u.normal=new H().addScaledVector(vu,t.x).addScaledVector(yu,t.y).addScaledVector(bu,t.z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let n={a:s,b:c,c:l,normal:new H,materialIndex:0};hc.getNormal(hu,gu,_u,n.normal),u.face=n,u.barycoord=t}return u}var id=new fo,ad=new fo,od=new fo,sd=new fo,cd=new fo,ld=new H,ud=new hl,dd=new W,fd=new lu,pd=class extends td{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type=`SkinnedMesh`,this.bindMode=bt,this.bindMatrix=new W,this.bindMatrixInverse=new W,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new gc),this.boundingBox.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,ld),this.boundingBox.expandByPoint(ld)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new hl),this.boundingSphere.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,ld),this.boundingSphere.expandByPoint(ld)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}raycast(e,t){let n=this.material,r=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ud.copy(this.boundingSphere),ud.applyMatrix4(r),e.ray.intersectsSphere(ud)!==!1&&(dd.copy(r).invert(),fd.copy(e.ray).applyMatrix4(dd),this.boundingBox===null||fd.intersectsBox(this.boundingBox)!==!1)&&this._computeIntersections(e,t,fd))}getVertexAttribute(e,t,n){return super.getVertexAttribute(e,t,n),e===`position`?this.applyBoneTransform(t,n):(e===`normal`||e===`tangent`)&&(cd.set(n.x,n.y,n.z,0),this.applyBoneTransform(t,cd),n.x=cd.x,n.y=cd.y,n.z=cd.z),n}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new fo,t=this.geometry.attributes.skinWeight;for(let n=0,r=t.count;n<r;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r===1/0?e.set(1,0,0,0):e.multiplyScalar(r),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===`attached`?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===`detached`?this.bindMatrixInverse.copy(this.bindMatrix).invert():z(`SkinnedMesh: Unrecognized bindMode: `+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,r=this.geometry;ad.fromBufferAttribute(r.attributes.skinIndex,e),od.fromBufferAttribute(r.attributes.skinWeight,e),t.isVector4?(id.copy(t),t.set(0,0,0,0)):(id.set(t.x,t.y,t.z,1),t.set(0,0,0)),id.applyMatrix4(this.bindMatrix);for(let e=0;e<4;e++){let r=od.getComponent(e);if(r!==0){let i=ad.getComponent(e);sd.copy(id).applyMatrix4(n.boneInverses[i]).applyMatrix4(n.bones[i].matrixWorld),t.addScaledVector(sd,r)}}return t.isVector4&&(t.w=id.w),t.applyMatrix4(this.bindMatrixInverse)}},md=class extends ys{constructor(){super(),this.isBone=!0,this.type=`Bone`}},hd=class extends uo{constructor(e=null,t=1,n=1,r,i,a,o,s,c=Tt,l=Tt,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},gd=new W,_d=new W,vd=class e{constructor(e=[],t=[]){this.uuid=pa(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){z(`Skeleton: Number of inverse bone matrices does not match amount of bones.`),this.boneInverses=[];for(let e=0,t=this.bones.length;e<t;e++)this.boneInverses.push(new W)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let t=new W;this.bones[e]&&t.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(t)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&t.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&(t.parent&&t.parent.isBone?(t.matrix.copy(t.parent.matrixWorld).invert(),t.matrix.multiply(t.matrixWorld)):t.matrix.copy(t.matrixWorld),t.matrix.decompose(t.position,t.quaternion,t.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,r=this.boneTexture;for(let r=0,i=e.length;r<i;r++){let i=e[r]?e[r].matrixWorld:_d;gd.multiplyMatrices(i,t[r]),gd.toArray(n,r*16)}r!==null&&(r.needsUpdate=!0)}clone(){return new e(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new hd(t,e,e,bn,dn);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let n=this.bones[t];if(n.name===e)return n}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,r=e.bones.length;n<r;n++){let r=e.bones[n],i=t[r];i===void 0&&(z(`Skeleton: No bone found with UUID:`,r),i=new md),this.bones.push(i),this.boneInverses.push(new W().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:`Skeleton`,generator:`Skeleton.toJSON`},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let r=0,i=t.length;r<i;r++){let i=t[r];e.bones.push(i.uuid);let a=n[r];e.boneInverses.push(a.toArray())}return e}},yd=class extends cl{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},bd=new W,xd=new W,Sd=[],Cd=new gc,wd=new W,Td=new td,Ed=new hl,ef=class extends td{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new yd(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,wd)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new gc),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,bd),Cd.copy(e.boundingBox).applyMatrix4(bd),this.boundingBox.union(Cd)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new hl),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,bd),Ed.copy(e.boundingSphere).applyMatrix4(bd),this.boundingSphere.union(Ed)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(Td.geometry=this.geometry,Td.material=this.material,Td.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ed.copy(this.boundingSphere),Ed.applyMatrix4(n),e.ray.intersectsSphere(Ed)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,bd),xd.multiplyMatrices(n,bd),Td.matrixWorld=xd,Td.raycast(e,Sd);for(let e=0,n=Sd.length;e<n;e++){let n=Sd[e];n.instanceId=i,n.object=this,t.push(n)}Sd.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new yd(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new hd(new Float32Array(r*this.count),r,this.count,Cn,dn));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},tf=new hl,nf=new V(.5,.5),rf=new H,af=class{constructor(e=new nu,t=new nu,n=new nu,r=new nu,i=new nu,a=new nu){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Ti,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),tf.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),tf.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(tf)}intersectsSprite(e){return tf.center.set(0,0,0),tf.radius=.7071067811865476+nf.distanceTo(e.center),tf.applyMatrix4(e.matrixWorld),this.intersectsSphere(tf)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(rf.x=r.normal.x>0?e.max.x:e.min.x,rf.y=r.normal.y>0?e.max.y:e.min.y,rf.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(rf)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},of=new W,sf=class e{constructor(){this.coordinateSystem=Ti,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];of.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new af),n[e].setFromProjectionMatrix(of,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new af),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},cf=class extends uo{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},lf=class extends uo{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},uf=class extends uo{constructor(e,t,n=un,r,i,a,o=Tt,s=Tt,c,l=xn,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new oo(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},df=class extends uf{constructor(e,t=un,n=301,r,i,a=Tt,o=Tt,s,c=xn){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},ff=class extends uo{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},pf=class e extends Tl{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new dl(c,3)),this.setAttribute(`normal`,new dl(l,3)),this.setAttribute(`uv`,new dl(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new H;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},mf=class e extends Tl{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new H,_=new H,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new dl(u,3)),this.setAttribute(`normal`,new dl(d,3)),this.setAttribute(`uv`,new dl(f,2));function _(n){let i=p,a=new V,m=new H,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},hf=class e extends Tl{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new dl(p,3)),this.setAttribute(`normal`,new dl(m,3)),this.setAttribute(`uv`,new dl(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},gf=class e extends Tl{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new H,d=new H,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new dl(p,3)),this.setAttribute(`normal`,new dl(m,3)),this.setAttribute(`uv`,new dl(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};function _f(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(yf(i))i.isRenderTargetTexture?(z(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(yf(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function vf(e){let t={};for(let n=0;n<e.length;n++){let r=_f(e[n]);for(let e in r)t[e]=r[e]}return t}function yf(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function bf(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function xf(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:eo.workingColorSpace}var Sf={clone:_f,merge:vf},Cf=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,wf=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Tf=class extends iu{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Cf,this.fragmentShader=wf,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=_f(e.uniforms),this.uniformsGroups=bf(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new G().setHex(r.value);break;case`v2`:this.uniforms[n].value=new V().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new H().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new fo().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new U().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new W().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Ef=class extends Tf{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},ep=class extends iu{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new G(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new G(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new V(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new es,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},tp=class extends iu{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=_i,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},np=class extends iu{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function rp(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function ip(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var ap=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},op=class extends ap{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:mi,endingEnd:mi}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case hi:i=e,o=2*t-n;break;case gi:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case hi:a=e,s=2*n-t;break;case gi:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},sp=class extends ap{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},cp=class extends ap{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},lp=class extends ap{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=fp(n,t,g,y,r);i[p]=up(x,o,_,b,m)}return i}};function up(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function dp(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function fp(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=up(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=dp(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var pp=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=rp(t,this.TimeBufferType),this.values=rp(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:rp(e.times,Array),values:rp(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),ip(e.settings)&&(n.settings={inTangents:rp(e.settings.inTangents,Array),outTangents:rp(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new cp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new sp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new op(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new lp(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ui:t=this.InterpolantFactoryMethodDiscrete;break;case di:t=this.InterpolantFactoryMethodLinear;break;case fi:t=this.InterpolantFactoryMethodSmooth;break;case pi:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return z(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ui;case this.InterpolantFactoryMethodLinear:return di;case this.InterpolantFactoryMethodSmooth:return fi;case this.InterpolantFactoryMethodBezier:return pi}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;ip(this.settings)&&(mp(this.settings.inTangents,e),mp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;ip(this.settings)&&(hp(this.settings.inTangents,e),hp(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(B(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(B(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){B(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){B(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&ea(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){B(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===fi,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,ip(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function mp(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function hp(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}pp.prototype.ValueTypeName=``,pp.prototype.TimeBufferType=Float32Array,pp.prototype.ValueBufferType=Float32Array,pp.prototype.DefaultInterpolation=di;var gp=class extends pp{constructor(e,t,n){super(e,t,n)}};gp.prototype.ValueTypeName=`bool`,gp.prototype.ValueBufferType=Array,gp.prototype.DefaultInterpolation=ui,gp.prototype.InterpolantFactoryMethodLinear=void 0,gp.prototype.InterpolantFactoryMethodSmooth=void 0;var _p=class extends pp{constructor(e,t,n,r){super(e,t,n,r)}};_p.prototype.ValueTypeName=`color`;var vp=class extends pp{constructor(e,t,n,r){super(e,t,n,r)}};vp.prototype.ValueTypeName=`number`;var yp=class extends ap{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)xa.slerpFlat(i,0,a,c-o,a,c,s);return i}},bp=class extends pp{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new yp(this.times,this.values,this.getValueSize(),e)}};bp.prototype.ValueTypeName=`quaternion`,bp.prototype.InterpolantFactoryMethodSmooth=void 0;var xp=class extends pp{constructor(e,t,n){super(e,t,n)}};xp.prototype.ValueTypeName=`string`,xp.prototype.ValueBufferType=Array,xp.prototype.DefaultInterpolation=ui,xp.prototype.InterpolantFactoryMethodLinear=void 0,xp.prototype.InterpolantFactoryMethodSmooth=void 0;var Sp=class extends pp{constructor(e,t,n,r){super(e,t,n,r)}};Sp.prototype.ValueTypeName=`vector`;var Cp=class extends ys{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new G(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},wp=class extends Cp{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(ys.DEFAULT_UP),this.updateMatrix(),this.groundColor=new G(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Tp=new W,Ep=new H,em=new H,tm=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new V(512,512),this.mapType=an,this.map=null,this.mapPass=null,this.matrix=new W,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new af,this._frameExtents=new V(1,1),this._viewportCount=1,this._viewports=[new fo(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;Ep.setFromMatrixPosition(e.matrixWorld),t.position.copy(Ep),em.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(em),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){Tp.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Tp,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Tp)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},nm=new H,rm=new xa,im=new H,am=class extends ys{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new W,this.projectionMatrix=new W,this.projectionMatrixInverse=new W,this.coordinateSystem=Ti,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(nm,rm,im),im.x===1&&im.y===1&&im.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(nm,rm,im.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){let r=super.updateWorldMatrix(e,t,n);return this.matrixWorld.decompose(nm,rm,im),im.x===1&&im.y===1&&im.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(nm,rm,im.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},om=new H,sm=new V,cm=new V,lm=class extends am{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=fa*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(da*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return fa*2*Math.atan(Math.tan(da*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){om.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(om.x,om.y).multiplyScalar(-e/om.z),om.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(om.x,om.y).multiplyScalar(-e/om.z)}getViewSize(e,t){return this.getViewBounds(e,sm,cm),t.subVectors(cm,sm)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(da*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},um=class extends am{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},dm=class extends tm{constructor(){super(new um(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},fm=class extends Cp{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(ys.DEFAULT_UP),this.updateMatrix(),this.target=new ys,this.shadow=new dm}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},pm=-90,mm=1,hm=class extends ys{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new lm(pm,mm,e,t);r.layers=this.layers,this.add(r);let i=new lm(pm,mm,e,t);i.layers=this.layers,this.add(i);let a=new lm(pm,mm,e,t);a.layers=this.layers,this.add(a);let o=new lm(pm,mm,e,t);o.layers=this.layers,this.add(o);let s=new lm(pm,mm,e,t);s.layers=this.layers,this.add(s);let c=new lm(pm,mm,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},gm=class extends lm{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},_m=RegExp(`[\\[\\]\\.:\\/]`,`g`),vm=`[^\\[\\]\\.:\\/]`,ym=`((?:WC+[\\/:])*)`.replace(`WC`,vm),bm=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,vm),xm=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,vm),Sm=RegExp(`^`+ym+`([^\\[\\]:\\/]+)?`+bm+xm+`$`),Cm=[`material`,`materials`,`bones`,`map`],wm=[`__proto__`,`constructor`,`prototype`],Tm=class{constructor(e,t,n){let r=n||Em.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},Em=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(_m,``)}static parseTrackName(e){let t=Sm.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);Cm.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){z(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(wm.includes(r)||wm.includes(n.objectIndex)||wm.includes(i)||wm.includes(a)){B(`PropertyBinding: Can not bind to unsafe property for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){B(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){B(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){B(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){B(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){B(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){B(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){B(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){B(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){B(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){B(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(o[a]===void 0){B(`PropertyBinding: Trying to update property index for track: `+this.path+` but it wasn't found.`,t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Em.Composite=Tm,Em.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},Em.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},Em.prototype.GetterByBindingType=[Em.prototype._getValue_direct,Em.prototype._getValue_array,Em.prototype._getValue_arrayElement,Em.prototype._getValue_toArray],Em.prototype.SetterByBindingTypeAndVersioning=[[Em.prototype._setValue_direct,Em.prototype._setValue_direct_setNeedsUpdate,Em.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Em.prototype._setValue_array,Em.prototype._setValue_array_setNeedsUpdate,Em.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Em.prototype._setValue_arrayElement,Em.prototype._setValue_arrayElement_setNeedsUpdate,Em.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Em.prototype._setValue_fromArray,Em.prototype._setValue_fromArray_setNeedsUpdate,Em.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}};function eh(e,t,n,r){let i=th(r);switch(n){case vn:return e*t;case Cn:case wn:return e*t/i.components*i.byteLength;case Tn:case En:return e*t*2/i.components*i.byteLength;case yn:return e*t*3/i.components*i.byteLength;case bn:case er:return e*t*4/i.components*i.byteLength;case tr:case nr:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case rr:case ir:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case or:case cr:return Math.max(e,16)*Math.max(t,8)/4;case ar:case sr:return Math.max(e,8)*Math.max(t,8)/2;case lr:case ur:case fr:case pr:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case dr:case mr:case hr:case gr:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case _r:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case vr:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case yr:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case br:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case xr:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case Sr:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case Cr:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case wr:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Tr:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case Er:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case ei:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case ti:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case ni:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case ri:case ii:case ai:return Math.ceil(e/4)*Math.ceil(t/4)*16;case oi:case si:return Math.ceil(e/4)*Math.ceil(t/4)*8;case ci:case li:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function th(e){switch(e){case an:case on:return{byteLength:1,components:1};case cn:case sn:case fn:return{byteLength:2,components:1};case pn:case mn:return{byteLength:2,components:4};case un:case ln:case dn:return{byteLength:4,components:1};case gn:case _n:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`188`}})),typeof window<`u`&&(window.__THREE__?z(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`188`);function nh(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function rh(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let a=n.array,o=n.updateRanges;if(e.bindBuffer(r,t),o.length===0)e.bufferSubData(r,0,a);else{o.sort(i);let t=0;for(let e=1;e<o.length;e++){let n=o[t],r=o[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,o[t]=r)}o.length=t+1;for(let t=0,n=o.length;t<n;t++){let n=o[t];e.bufferSubData(r,n.start*a.BYTES_PER_ELEMENT,a,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e,t){return e.start-t.start}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}}}var K={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},ih=class extends mo{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new cf(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new pf(5,5,5),i=new Tf({name:`CubemapFromEquirect`,uniforms:_f(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new td(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=tn),new hm(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},ah=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new hm(1,10,null),this._boxMesh=new td(new pf(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let n;return e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=lh(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=ch(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=e,this.render(t,0,n),t}render(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=lh(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=ch(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function oh(e,t,n){return new ih(e,{minFilter:rn,generateMipmaps:t,type:fn,colorSpace:yi,depthBuffer:n})}function sh(e,t,n){return new Tf({name:e,uniforms:t,vertexShader:K.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function ch(e){return sh(e+`EquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function lh(e){return sh(e+`CubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var uh=256,dh=256,fh=512,ph=class{constructor(e){this._cubeMapGenerator=new ah(e,`BackgroundBlur`),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,n=null){let r=t*9-1,i=(r<0?Math.max(r+1,0):2**r)/64,a=Math.min(Math.max(_a(6/i),16),uh),o=Math.min(2*a,dh),s=2/o,c=2/a,l=Math.max(Math.sqrt(Math.max(i*i-c*c/3-s*s/6,0)),.25*c);n!==null&&n.width!==a&&(n.dispose(),n=null),n===null&&(n=oh(a,!1,!1),n.texture.minFilter=tn);let u=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=mh());let d=this._blurMaterial.uniforms;return d.envMap.value=u.texture,d.falloff.value=-.5/(l*l),d.level.value=Math.log2(u.width/o),d.sourceSize.value=o,d.radius.value=a>16?Math.ceil(4*l/s):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,n=e.mapping===301||e.mapping===302?t[0].width||t[0].image.width:t.width/8,r=Math.min(Math.max(_a(n),dh),fh);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=oh(r,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}};function mh(){return sh(`BackgroundBlur`,{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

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
	`)}var q={common:{diffuse:{value:new G(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new U},alphaMap:{value:null},alphaMapTransform:{value:new U},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new U}},envmap:{envMap:{value:null},envMapRotation:{value:new U},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new U}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new U}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new U},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new U},normalScale:{value:new V(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new U},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new U}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new U}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new U}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new G(0xffffff)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new G(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new U},alphaTest:{value:0},uvTransform:{value:new U}},sprite:{diffuse:{value:new G(0xffffff)},opacity:{value:1},center:{value:new V(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new U},alphaMap:{value:null},alphaMapTransform:{value:new U},alphaTest:{value:0}}},hh={basic:{uniforms:vf([q.common,q.specularmap,q.envmap,q.aomap,q.lightmap,q.fog]),vertexShader:K.meshbasic_vert,fragmentShader:K.meshbasic_frag},lambert:{uniforms:vf([q.common,q.specularmap,q.envmap,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.fog,q.lights,{emissive:{value:new G(0)},envMapIntensity:{value:1}}]),vertexShader:K.meshlambert_vert,fragmentShader:K.meshlambert_frag},phong:{uniforms:vf([q.common,q.specularmap,q.envmap,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.fog,q.lights,{emissive:{value:new G(0)},specular:{value:new G(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:K.meshphong_vert,fragmentShader:K.meshphong_frag},standard:{uniforms:vf([q.common,q.envmap,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.roughnessmap,q.metalnessmap,q.fog,q.lights,{emissive:{value:new G(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:K.meshphysical_vert,fragmentShader:K.meshphysical_frag},toon:{uniforms:vf([q.common,q.aomap,q.lightmap,q.emissivemap,q.bumpmap,q.normalmap,q.displacementmap,q.gradientmap,q.fog,q.lights,{emissive:{value:new G(0)}}]),vertexShader:K.meshtoon_vert,fragmentShader:K.meshtoon_frag},matcap:{uniforms:vf([q.common,q.bumpmap,q.normalmap,q.displacementmap,q.fog,{matcap:{value:null}}]),vertexShader:K.meshmatcap_vert,fragmentShader:K.meshmatcap_frag},points:{uniforms:vf([q.points,q.fog]),vertexShader:K.points_vert,fragmentShader:K.points_frag},dashed:{uniforms:vf([q.common,q.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:K.linedashed_vert,fragmentShader:K.linedashed_frag},depth:{uniforms:vf([q.common,q.displacementmap]),vertexShader:K.depth_vert,fragmentShader:K.depth_frag},normal:{uniforms:vf([q.common,q.bumpmap,q.normalmap,q.displacementmap,{opacity:{value:1}}]),vertexShader:K.meshnormal_vert,fragmentShader:K.meshnormal_frag},sprite:{uniforms:vf([q.sprite,q.fog]),vertexShader:K.sprite_vert,fragmentShader:K.sprite_frag},background:{uniforms:{uvTransform:{value:new U},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:K.background_vert,fragmentShader:K.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new U}},vertexShader:K.backgroundCube_vert,fragmentShader:K.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:K.cube_vert,fragmentShader:K.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:K.equirect_vert,fragmentShader:K.equirect_frag},distance:{uniforms:vf([q.common,q.displacementmap,{referencePosition:{value:new H},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:K.distance_vert,fragmentShader:K.distance_frag},shadow:{uniforms:vf([q.lights,q.fog,{color:{value:new G(0)},opacity:{value:1}}]),vertexShader:K.shadow_vert,fragmentShader:K.shadow_frag}};hh.physical={uniforms:vf([hh.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new U},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new U},clearcoatNormalScale:{value:new V(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new U},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new U},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new U},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new U},sheen:{value:0},sheenColor:{value:new G(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new U},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new U},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new U},transmissionSamplerSize:{value:new V},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new U},attenuationDistance:{value:0},attenuationColor:{value:new G(0)},specularColor:{value:new G(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new U},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new U},anisotropyVector:{value:new V},anisotropyMap:{value:null},anisotropyMapTransform:{value:new U}}]),vertexShader:K.meshphysical_vert,fragmentShader:K.meshphysical_frag};var gh={r:0,b:0,g:0},_h=new W,vh=new U;vh.set(-1,0,0,0,1,0,0,0,1);function yh(e,t,n,r,i,a){let o=new G(0),s=i===!0?0:1,c,l,u=null,d=0,f=null,p=new WeakMap,m=null;function h(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=n.mapping;n=(r===301||r===302||r===303||r===304)&&e.backgroundBlurriness>0&&n.isPMREMTexture===!1?g(e):t.get(n)}return n}function g(t){let n=t.background,r=p.get(t);r===void 0&&(r={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){r.texture.removeEventListener(`dispose`,r.onTextureDispose),r.texture=null,r.renderTarget.dispose(),r.renderTarget=null}},p.set(t,r));let i=t.backgroundBlurriness;if(r.texture!==n||r.version!==n.pmremVersion||r.blurriness!==i){let t=n.image;if(!(t&&(n.isCubeTexture===!0?t.length===6&&t.includes(void 0)===!1:t.height>0)))return null;m===null&&(m=new ph(e)),r.renderTarget=m.fromTexture(n,i,r.renderTarget),r.texture!==n&&(r.texture!==null&&r.texture.removeEventListener(`dispose`,r.onTextureDispose),n.addEventListener(`dispose`,r.onTextureDispose),r.texture=n),r.version=n.pmremVersion,r.blurriness=i}return r.renderTarget.texture}function _(t,r){t.getRGB(gh,xf(e)),n.buffers.color.setClear(gh.r,gh.g,gh.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,_(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,_(o,s)},render:function(t){let r=!1,i=h(t);i===null?_(o,s):i&&i.isColor&&(_(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=h(n);i&&i.isCubeTexture?(l===void 0&&(l=new td(new pf(1,1,1),new Tf({name:`BackgroundCubeMaterial`,uniforms:_f(hh.backgroundCube.uniforms),vertexShader:hh.backgroundCube.vertexShader,fragmentShader:hh.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(_h.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(vh),l.material.toneMapped=eo.getTransfer(i.colorSpace)!==xi,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new td(new hf(2,2),new Tf({name:`BackgroundMaterial`,uniforms:_f(hh.background.uniforms),vertexShader:hh.background.vertexShader,fragmentShader:hh.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=eo.getTransfer(i.colorSpace)!==xi,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),p=new WeakMap,m!==null&&(m.dispose(),m=null)}}}function bh(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=u(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,l=s[c];l===void 0&&(l={},s[c]=l);let d=l[i.id];d===void 0&&(d={},l[i.id]=d);let f=d[o];return f===void 0&&(f=u(e.createVertexArray()),d[o]=f),f}function u(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function d(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function f(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function p(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function m(e){h(e,0)}function h(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function g(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function _(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function v(n,r,i,a){p();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}g()}function y(){b(),o=!0,a!==i&&(a=i,s(a.object))}function b(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,r,i,c,u){let p=!1,m=l(n,c,i,r);a!==m&&(a=m,s(a.object)),(p=d(n,c,i,u))&&f(n,c,i,u),u!==null&&t.update(u,e.ELEMENT_ARRAY_BUFFER),(p||o)&&(o=!1,v(n,r,i,c),u!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(u).buffer))},reset:y,resetDefaultState:b,dispose:function(){y();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:p,enableAttribute:m,disableUnusedAttributes:g}}function xh(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function Sh(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(z(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&z(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&z(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function Ch(e){let t=this,n=null,r=0,i=!1,a=!1,o=new nu,s=new U,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var wh=256,Th=3,Eh=20,eg=256,tg=16,ng=3,rg=new H,ig=new G,ag=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new ah(e,`PMREM`),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=rg}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(ig));let h=new hm(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(wh,_a(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?wh:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=oh(e,!1,!1),n=Math.log2(e)-Th;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=oh(t,!0,e)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=og(),this._integrationMaterial=sg());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/tg);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-ng)a.roughness.value=s,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(eg*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=cg());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._cubeMapGenerator.render(e,0,n),r.envMap.value=e.texture,this._cubeMapGenerator.render(i,0,n)}};function og(){return sh(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${eg}u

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
	`)}function sg(){return sh(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:tg}},`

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
	`)}function cg(){return sh(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Eh}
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
	`)}function lg(e){let t=new WeakMap,n=new WeakMap,r=null;function i(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return o(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new ih(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,c),o(i.texture,n.mapping)}return null}}}return n}function a(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new ag(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||o&&c&&s(c)?(r===null&&(r=new ag(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,l),i.texture):null}}}return t}function o(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function s(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function c(e){let n=e.target;n.removeEventListener(`dispose`,c);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function l(e){let t=e.target;t.removeEventListener(`dispose`,l);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(e,t=!1){return e==null?null:t?a(e):i(e)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function ug(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&oa(`WebGLRenderer: `+e+` extension not supported.`),t}}}function dg(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.count-1:n.count,s=new(r.count>=65535?ul:ll)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function fg(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function pg(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:B(`WebGLInfo: Unknown draw mode:`,r)}}}}function mg(e,t,n){let r=new WeakMap,i=new fo;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new ho(h,p,m,u);g.type=dn,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new V(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function hg(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var gg={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function _g(e,t,n,r,i,a){let o=new mo(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new Tl;u.setAttribute(`position`,new dl([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new dl([0,2,0,0,2,0],2));let d=new Ef({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new td(u,d),p=new um(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1,x=performance.now();this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new mo(t,n,{type:fn,depthBuffer:!1,stencilBuffer:!1}),c=new mo(t,n,{type:fn,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new uf(t,n),a===!0&&(l.format=Sn,l.type=hn)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e){e.toneMapping=_,g=!0;let t=performance.now(),n=(t-x)/1e3;x=t;let r=o,i=s;for(let t=0;t<y.length;t++){let a=y[t];a.enabled!==!1&&(a.render(e,i,r,n),a.needsSwap!==!1&&(r=i,i=i===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},eo.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=gg[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var vg=new uo,yg=new uf(1,1),bg=new df(1),xg=new ho,Sg=new go,Cg=new cf,wg=[],Tg=[],Eg=new Float32Array(16),e_=new Float32Array(9),t_=new Float32Array(4);function n_(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=wg[i];if(a===void 0&&(a=new Float32Array(i),wg[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function r_(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function i_(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function a_(e,t){let n=Tg[t];n===void 0&&(n=new Int32Array(t),Tg[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function o_(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function s_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(r_(n,t))return;e.uniform2fv(this.addr,t),i_(n,t)}}function c_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(r_(n,t))return;e.uniform3fv(this.addr,t),i_(n,t)}}function l_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(r_(n,t))return;e.uniform4fv(this.addr,t),i_(n,t)}}function u_(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(r_(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),i_(n,t)}else{if(r_(n,r))return;t_.set(r),e.uniformMatrix2fv(this.addr,!1,t_),i_(n,r)}}function d_(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(r_(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),i_(n,t)}else{if(r_(n,r))return;e_.set(r),e.uniformMatrix3fv(this.addr,!1,e_),i_(n,r)}}function f_(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(r_(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),i_(n,t)}else{if(r_(n,r))return;Eg.set(r),e.uniformMatrix4fv(this.addr,!1,Eg),i_(n,r)}}function p_(e,t){let n=this.cache;t=Number(t),n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function m_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(r_(n,t))return;e.uniform2iv(this.addr,t),i_(n,t)}}function h_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(r_(n,t))return;e.uniform3iv(this.addr,t),i_(n,t)}}function g_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(r_(n,t))return;e.uniform4iv(this.addr,t),i_(n,t)}}function __(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function v_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(r_(n,t))return;e.uniform2uiv(this.addr,t),i_(n,t)}}function y_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(r_(n,t))return;e.uniform3uiv(this.addr,t),i_(n,t)}}function b_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(r_(n,t))return;e.uniform4uiv(this.addr,t),i_(n,t)}}function x_(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function S_(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?x_(yg):vg,n.setTexture2D(t||a,i)}function C_(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||Sg,i)}function w_(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?x_(bg):Cg,n.setTextureCube(t||a,i)}function T_(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||xg,i)}function E_(e){switch(e){case 5126:return o_;case 35664:return s_;case 35665:return c_;case 35666:return l_;case 35674:return u_;case 35675:return d_;case 35676:return f_;case 5124:case 35670:return p_;case 35667:case 35671:return m_;case 35668:case 35672:return h_;case 35669:case 35673:return g_;case 5125:return __;case 36294:return v_;case 36295:return y_;case 36296:return b_;case 35678:case 36198:case 36298:case 36306:case 35682:return S_;case 35679:case 36299:case 36307:return C_;case 35680:case 36300:case 36308:case 36293:return w_;case 36289:case 36303:case 36311:case 36292:return T_}}function e1(e,t){e.uniform1fv(this.addr,t)}function t1(e,t){let n=n_(t,this.size,2);e.uniform2fv(this.addr,n)}function n1(e,t){let n=n_(t,this.size,3);e.uniform3fv(this.addr,n)}function r1(e,t){let n=n_(t,this.size,4);e.uniform4fv(this.addr,n)}function i1(e,t){let n=n_(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function a1(e,t){let n=n_(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function o1(e,t){let n=n_(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function s1(e,t){e.uniform1iv(this.addr,t)}function c1(e,t){e.uniform2iv(this.addr,t)}function l1(e,t){e.uniform3iv(this.addr,t)}function u1(e,t){e.uniform4iv(this.addr,t)}function d1(e,t){e.uniform1uiv(this.addr,t)}function f1(e,t){e.uniform2uiv(this.addr,t)}function p1(e,t){e.uniform3uiv(this.addr,t)}function m1(e,t){e.uniform4uiv(this.addr,t)}function h1(e,t,n){let r=this.cache,i=t.length,a=a_(n,i),o;r_(r,a)||(e.uniform1iv(this.addr,a),i_(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?x_(yg):vg;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function g1(e,t,n){let r=this.cache,i=t.length,a=a_(n,i);r_(r,a)||(e.uniform1iv(this.addr,a),i_(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||Sg,a[e])}function _1(e,t,n){let r=this.cache,i=t.length,a=a_(n,i),o;r_(r,a)||(e.uniform1iv(this.addr,a),i_(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?x_(bg):Cg;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function v1(e,t,n){let r=this.cache,i=t.length,a=a_(n,i);r_(r,a)||(e.uniform1iv(this.addr,a),i_(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||xg,a[e])}function y1(e){switch(e){case 5126:return e1;case 35664:return t1;case 35665:return n1;case 35666:return r1;case 35674:return i1;case 35675:return a1;case 35676:return o1;case 5124:case 35670:return s1;case 35667:case 35671:return c1;case 35668:case 35672:return l1;case 35669:case 35673:return u1;case 5125:return d1;case 36294:return f1;case 36295:return p1;case 36296:return m1;case 35678:case 36198:case 36298:case 36306:case 35682:return h1;case 35679:case 36299:case 36307:return g1;case 35680:case 36300:case 36308:case 36293:return _1;case 36289:case 36303:case 36311:case 36292:return v1}}var b1=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=E_(t.type)}},x1=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=y1(t.type)}},S1=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},C1=/(\w+)(\])?(\[|\.)?/g;function w1(e,t){e.seq.push(t),e.map[t.id]=t}function T1(e,t,n){let r=e.name,i=r.length;for(C1.lastIndex=0;;){let a=C1.exec(r),o=C1.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){w1(n,l===void 0?new b1(s,e,t):new x1(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new S1(s),w1(n,e)),n=e}}}var E1=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);T1(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function e0(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var t0=37297,n0=0;function r0(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var i0=new U;function a0(e){eo._getMatrix(i0,eo.workingColorSpace,e);let t=`mat3( ${i0.elements.map(e=>e.toFixed(4))} )`;switch(eo.getTransfer(e)){case bi:return[t,`LinearTransferOETF`];case xi:return[t,`sRGBTransferOETF`];default:return z(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function o0(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+r0(e.getShaderSource(t),r)}return i}var s0={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},c0=new H;function l0(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function u0(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function d0(e){return e!==``}function f0(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function p0(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var m0=/^[ \t]*#include +<([\w\d./]+)>/gm;function h0(e){return e.replace(m0,g0)}function g0(e,t){let n=K[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return h0(n)}var _0=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function v0(e){return e.replace(_0,y0)}function y0(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function b0(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var x0={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},S0={302:`ENVMAP_MODE_REFRACTION`},C0={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function w0(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return x0[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:S0[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:C0[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(d0).join(`
`),p=l0(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(d0).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(d0).join(`
`)).length>0&&(g+=`
`)):(h=[b0(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(d0).join(`
`),g=[b0(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:K.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=s0[t];return n===void 0?(z(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,K.colorspace_pars_fragment,function(e,t){let n=a0(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(eo.getLuminanceCoefficients(c0),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${c0.x.toFixed(4)}, ${c0.y.toFixed(4)}, ${c0.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(d0).join(`
`)),o=h0(o),o=f0(o,n),o=p0(o,n),s=h0(s),s=f0(s,n),s=p0(s,n),o=v0(o),s=v0(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=e0(i,i.VERTEX_SHADER,v),x=e0(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=o0(i,b,`vertex`),n=o0(i,x,`fragment`);B(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):z(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new E1(i,m),w=u0(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,t0)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=n0++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var T0=0,E0=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new ev(e),t.set(e,n)),n}},ev=class{constructor(e){this.id=T0++,this.code=e,this.usedTimes=0}};function tv(e,t,n,r,i,a){let o=new ts,s=new E0,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function h(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&z(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=hh[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),ee=e.state.buffers.depth.getReversed(),M=m.isInstancedMesh===!0,te=m.isBatchedMesh===!0,ne=!!i.map,re=!!i.matcap,ie=!!x,ae=ie&&x.isPMREMTexture===!0,oe=!!i.aoMap,se=!!i.lightMap,ce=!!i.bumpMap&&i.wireframe===!1,le=!!i.normalMap,ue=!!i.displacementMap,de=!!i.emissiveMap,N=!!i.metalnessMap,fe=!!i.roughnessMap,pe=i.anisotropy>0,me=i.clearcoat>0,he=i.diffuseRoughness>0,ge=i.dispersion>0,_e=i.retroreflectivity>0,ve=i.iridescence>0,ye=i.sheen>0,be=i.transmission>0,xe=pe&&!!i.anisotropyMap,Se=me&&!!i.clearcoatMap,Ce=me&&!!i.clearcoatNormalMap,we=me&&!!i.clearcoatRoughnessMap,P=he&&!!i.diffuseRoughnessMap,Te=ve&&!!i.iridescenceMap,Ee=ve&&!!i.iridescenceThicknessMap,et=ye&&!!i.sheenColorMap,F=ye&&!!i.sheenRoughnessMap,tt=!!i.specularMap,I=!!i.specularColorMap,L=!!i.specularIntensityMap,nt=be&&!!i.transmissionMap,rt=be&&!!i.thicknessMap,it=!!i.gradientMap,at=!!i.alphaMap,ot=i.alphaTest>0,st=!!i.alphaHash,ct=!!i.extensions,lt=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(lt=e.toneMapping);let ut=ae?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,R={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:te,batchingColor:te&&m._colorsTexture!==null,instancing:M,instancingColor:M&&m.instanceColor!==null,instancingMorph:M&&m.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:eo.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ne,matcap:re,envMap:ie,envMapMode:ie&&x.mapping,envMapPMREM:ae,envMapMaxLod:ae?ut.length-1:null,envMapSize:ae?ut[0].width:null,aoMap:oe,lightMap:se,bumpMap:ce,normalMap:le,displacementMap:ue,emissiveMap:de,normalMapObjectSpace:le&&i.normalMapType===1,normalMapTangentSpace:le&&i.normalMapType===0,packedNormalMap:le&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:N,roughnessMap:fe,anisotropy:pe,anisotropyMap:xe,clearcoat:me,clearcoatMap:Se,clearcoatNormalMap:Ce,clearcoatRoughnessMap:we,diffuseRoughness:he,diffuseRoughnessMap:P,dispersion:ge,retroreflection:_e,iridescence:ve,iridescenceMap:Te,iridescenceThicknessMap:Ee,sheen:ye,sheenColorMap:et,sheenRoughnessMap:F,specularMap:tt,specularColorMap:I,specularIntensityMap:L,transmission:be,transmissionMap:nt,thicknessMap:rt,gradientMap:it,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:at,alphaTest:ot,alphaHash:st,combine:i.combine,mapUv:ne&&p(i.map.channel),aoMapUv:oe&&p(i.aoMap.channel),lightMapUv:se&&p(i.lightMap.channel),bumpMapUv:ce&&p(i.bumpMap.channel),normalMapUv:le&&p(i.normalMap.channel),displacementMapUv:ue&&p(i.displacementMap.channel),emissiveMapUv:de&&p(i.emissiveMap.channel),metalnessMapUv:N&&p(i.metalnessMap.channel),roughnessMapUv:fe&&p(i.roughnessMap.channel),anisotropyMapUv:xe&&p(i.anisotropyMap.channel),clearcoatMapUv:Se&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Ce&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:we&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:P&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Te&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Ee&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:et&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:F&&p(i.sheenRoughnessMap.channel),specularMapUv:tt&&p(i.specularMap.channel),specularColorMapUv:I&&p(i.specularColorMap.channel),specularIntensityMapUv:L&&p(i.specularIntensityMap.channel),transmissionMapUv:nt&&p(i.transmissionMap.channel),thicknessMapUv:rt&&p(i.thicknessMap.channel),alphaMapUv:at&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(le||pe),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(ne||at),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&le===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ee,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:lt,decodeVideoTexture:ne&&i.map.isVideoTexture===!0&&eo.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:de&&i.emissiveMap.isVideoTexture===!0&&eo.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:ct&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(ct&&i.extensions.multiDraw===!0||te)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return R.vertexUv1s=c.has(1),R.vertexUv2s=c.has(2),R.vertexUv3s=c.has(3),c.clear(),R},getProgramCacheKey:function(e){let t=[];if(e.shaderID?t.push(e.shaderID):(t.push(e.customVertexShaderID),t.push(e.customFragmentShaderID)),e.defines!==void 0)for(let n in e.defines)t.push(n),t.push(e.defines[n]);return e.isRawShaderMaterial===!1&&(m(t,e),h(t,e)),t.push(e.customProgramCacheKey),t.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=hh[t];n=Sf.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new w0(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function nv(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function rv(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function iv(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function av(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||rv),r.length>1&&r.sort(t||iv),i.length>1&&i.sort(t||iv)}}}function ov(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new av,e.set(t,[i])):n>=r.length?(i=new av,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function sv(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new H,color:new G};break;case`SpotLight`:n={position:new H,direction:new H,color:new G,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new H,color:new G,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new H,skyColor:new G,groundColor:new G};break;case`RectAreaLight`:n={color:new G,position:new H,halfWidth:new H,halfHeight:new H}}return e[t.id]=n,n}}}function cv(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new V};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new V,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var lv=0;function uv(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function dv(e){let t=new sv,n=cv(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new H,a=new W,o=new W;return{setup:function(i){let a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0;i.sort(uv);for(let e=0,x=i.length;e<x;e++){let x=i[e],S=x.color,C=x.intensity,w=x.distance,T=null;if(x.shadow&&x.shadow.map&&(T=x.shadow.map.texture.format===1030?x.shadow.map.texture:x.shadow.map.depthTexture||x.shadow.map.texture),x.isAmbientLight)a+=S.r*C,o+=S.g*C,s+=S.b*C;else if(x.isSunLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(x.isDirectionalLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=x.shadow.matrix,g++}r.directional[d]=e,d++}else if(x.isSpotLight){let e=t.get(x);e.position.setFromMatrixPosition(x.matrixWorld),e.color.copy(S).multiplyScalar(C),e.distance=w,e.coneCos=Math.cos(x.angle),e.penumbraCos=Math.cos(x.angle*(1-x.penumbra)),e.decay=x.decay,r.spot[p]=e;let i=x.shadow;if(x.map&&(r.spotLightMap[y]=x.map,y++,i.updateMatrices(x),x.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,x.castShadow){let e=n.get(x);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(x.isRectAreaLight){let e=t.get(x);e.color.copy(S).multiplyScalar(C),e.halfWidth.set(x.width*.5,0,0),e.halfHeight.set(0,x.height*.5,0),r.rectArea[m]=e,m++}else if(x.isPointLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),e.distance=x.distance,e.decay=x.decay,x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=x.shadow.matrix,_++}r.point[f]=e,f++}else if(x.isHemisphereLight){let e=t.get(x);e.skyColor.copy(x.color).multiplyScalar(C),e.groundColor.copy(x.groundColor).multiplyScalar(C),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=q.LTC_FLOAT_1,r.rectAreaLTC2=q.LTC_FLOAT_2):(r.rectAreaLTC1=q.LTC_HALF_1,r.rectAreaLTC2=q.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let x=r.hash;(x.sunLength!==c||x.directionalLength!==d||x.pointLength!==f||x.spotLength!==p||x.rectAreaLength!==m||x.hemiLength!==h||x.numSunShadows!==l||x.numDirectionalShadows!==g||x.numPointShadows!==_||x.numSpotShadows!==v||x.numSpotMaps!==y)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,x.sunLength=c,x.directionalLength=d,x.pointLength=f,x.spotLength=p,x.rectAreaLength=m,x.hemiLength=h,x.numSunShadows=l,x.numDirectionalShadows=g,x.numPointShadows=_,x.numSpotShadows=v,x.numSpotMaps=y,r.version=lv++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function fv(e){let t=new dv(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function pv(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new fv(e),t.set(n,[a])):r>=i.length?(a=new fv(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var mv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,hv=`uniform sampler2D shadow_pass;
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
}`,gv=[new H(1,0,0),new H(-1,0,0),new H(0,1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1)],_v=[new H(0,-1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1),new H(0,-1,0),new H(0,-1,0)],vv=new W,yv=new H,bv=new H;function xv(e,t,n){let r=new af,i=new V,a=new V,o=new fo,s=new tp,c=new np,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new Tf({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new V},radius:{value:4}},vertexShader:mv,fragmentShader:hv}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new Tl;m.setAttribute(`position`,new cl(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new td(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(z(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){z(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){z(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new mo(i.x,i.y,{format:Tn,type:fn,minFilter:tn,magFilter:tn,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new uf(i.x,i.y,dn),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=xn,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=Tt,d.map.depthTexture.magFilter=Tt}else l.isPointLight?(d.map=new ih(i.x),d.map.depthTexture=new df(i.x,un)):(d.map=new mo(i.x,i.y),d.map.depthTexture=new uf(i.x,i.y,un)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=xn,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=tn,d.map.depthTexture.magFilter=tn):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=Tt,d.map.depthTexture.magFilter=Tt);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),yv.setFromMatrixPosition(l.matrixWorld),e.position.copy(yv),bv.copy(e.position),bv.add(gv[t]),e.up.copy(_v[t]),e.lookAt(bv),e.updateMatrixWorld(),n.makeTranslation(-yv.x,-yv.y,-yv.z),vv.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(vv,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new mo(i.x,i.y,{format:Tn,type:fn}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=y(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)b(l[e],i,a,o,s,c)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function Sv(e,t){let n=new function(){let t=!1,n=new fo,r=null,i=new fo(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ce(e.DEPTH_TEST):le(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=ca[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ce(e.STENCIL_TEST):le(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new G(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,j=0,ee=e.getParameter(e.VERSION);ee.indexOf(`WebGL`)===-1?ee.indexOf(`OpenGL ES`)!==-1&&(j=parseFloat(/^OpenGL ES (\d)/.exec(ee)[1]),A=j>=2):(j=parseFloat(/^WebGL (\d)/.exec(ee)[1]),A=j>=1);let M=null,te={},ne=e.getParameter(e.SCISSOR_BOX),re=e.getParameter(e.VIEWPORT),ie=new fo().fromArray(ne),ae=new fo().fromArray(re);function oe(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let se={};se[e.TEXTURE_2D]=oe(e.TEXTURE_2D,e.TEXTURE_2D,1),se[e.TEXTURE_CUBE_MAP]=oe(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),se[e.TEXTURE_2D_ARRAY]=oe(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),se[e.TEXTURE_3D]=oe(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),ce(e.DEPTH_TEST),r.setFunc(3),fe(!1),pe(1),ce(e.CULL_FACE),N(0);function ce(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function le(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let ue={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ue[103]=e.MIN,ue[104]=e.MAX;let de={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function N(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(le(e.BLEND),p=!1);else if(p===!1&&(ce(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:B(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:B(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:B(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:B(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(ue[n],ue[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(de[r],de[i],de[o],de[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function fe(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function pe(t){t===0?le(e.CULL_FACE):(ce(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function me(t,n,i){t?(ce(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):le(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:ce,disable:le,bindFramebuffer:function(t,n){return t===e.FRAMEBUFFER?l[e.DRAW_FRAMEBUFFER]===n&&l[e.READ_FRAMEBUFFER]===n?!1:(e.bindFramebuffer(e.FRAMEBUFFER,n),l[e.DRAW_FRAMEBUFFER]=n,l[e.READ_FRAMEBUFFER]=n,!0):l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,!0)},getBoundFramebuffer:function(t){return t===e.FRAMEBUFFER&&(t=e.DRAW_FRAMEBUFFER),l[t]||null},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:N,setMaterial:function(t,a){t.side===2?le(e.CULL_FACE):ce(e.CULL_FACE);let o=t.side===1;a&&(o=!o),fe(o),t.blending===1&&t.transparent===!1?N(0):N(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),me(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ce(e.SAMPLE_ALPHA_TO_COVERAGE):le(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:fe,setCullFace:pe,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:me,setScissorTest:function(t){t?ce(e.SCISSOR_TEST):le(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),M!==t&&(e.activeTexture(t),M=t)},bindTexture:function(t,n,r){r===void 0&&(r=M===null?e.TEXTURE0+k-1:M);let i=te[r];i===void 0&&(i={type:void 0,texture:void 0},te[r]=i),(i.type!==t||i.texture!==n)&&(M!==r&&(e.activeTexture(r),M=r),e.bindTexture(t,n||se[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=te[M];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},scissor:function(t){ie.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ie.copy(t))},viewport:function(t){ae.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ae.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},M=null,te={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new G(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,ie.set(0,0,e.canvas.width,e.canvas.height),ae.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function Cv(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new V,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):ta(`canvas`)}function v(e,t,n){let r=1,i=xe(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),z(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&z(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.type===1015&&(t.has(`OES_texture_float_linear`)===!1||t.has(`EXT_color_buffer_float`)===!1)?!1:e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];z(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&((c=t.get(`EXT_texture_norm16`))||z(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?bi:eo.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,z(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function E(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function D(e){k(e.target)}function O(e){A(e.target)}function k(e){e.removeEventListener(`dispose`,D),E(e),j(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function A(e){e.removeEventListener(`dispose`,O),E(e),M(e)}function j(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&ee(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function ee(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function M(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&k(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let te=0;function ne(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function re(t,i){let a=r.get(t);if(t.isVideoTexture&&function(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)z(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)z(`WebGLRenderer: Texture marked for update but image is incomplete`);else{N(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function ie(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?fe(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let ae={[St]:e.REPEAT,[Ct]:e.CLAMP_TO_EDGE,[wt]:e.MIRRORED_REPEAT},oe={[Tt]:e.NEAREST,[Et]:e.NEAREST_MIPMAP_NEAREST,[en]:e.NEAREST_MIPMAP_LINEAR,[tn]:e.LINEAR,[nn]:e.LINEAR_MIPMAP_NEAREST,[rn]:e.LINEAR_MIPMAP_LINEAR},se={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ce(n,a){let o=a.magFilter,s=a.minFilter;if(a.type===1015&&a.format!==1026&&a.format!==1027&&t.has(`OES_texture_float_linear`)===!1&&((o!==1003||s!==1003&&s!==1004)&&oa(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.`),o=Tt,s=s!==1003&&s!==1006&&a.mipmaps.length>0?Et:Tt),e.texParameteri(n,e.TEXTURE_WRAP_S,ae[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,ae[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,ae[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,oe[o]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,oe[s]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,se[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function le(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,D),T(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=ne(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&ee(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function ue(e,t,n){return Math.floor(Math.floor(e/n)/t)}function de(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=ue(n.start,r.width,4),c=ue(t.start,r.width,4);n.start<=i+1&&a===c&&ue(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function N(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=le(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=eo.getPrimaries(eo.workingColorSpace),r=o.colorSpace===``?null:eo.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let r=v(o.image,!1,i.maxTextureSize);r=be(o,r);let p=a.convert(o.format,o.colorSpace),m=a.convert(o.type),h=S(o.internalFormat,p,m,o.normalized,o.colorSpace,o.isVideoTexture);ce(c,o);let g,_=o.mipmaps,x=o.isVideoTexture!==!0,T=f.__version===void 0||l===!0,E=u.dataReady,D=w(o,r);if(o.isDepthTexture)h=C(o.format===Sn,o.type),T&&(x?n.texStorage2D(e.TEXTURE_2D,1,h,r.width,r.height):n.texImage2D(e.TEXTURE_2D,0,h,r.width,r.height,0,p,m,null));else if(o.isDataTexture){if(_.length>0){x&&T&&n.texStorage2D(e.TEXTURE_2D,D,h,_[0].width,_[0].height);for(let t=0,r=_.length;t<r;t++)g=_[t],x?E&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,m,g.data):n.texImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,p,m,g.data);o.generateMipmaps=!1}else x?(T&&n.texStorage2D(e.TEXTURE_2D,D,h,r.width,r.height),E&&de(o,r,p,m)):n.texImage2D(e.TEXTURE_2D,0,h,r.width,r.height,0,p,m,r.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){x&&T&&n.texStorage3D(e.TEXTURE_2D_ARRAY,D,h,_[0].width,_[0].height,r.depth);for(let t=0,i=_.length;t<i;t++)if(g=_[t],o.format!==1023){if(p!==null){if(x){if(E){if(o.layerUpdates.size>0){let r=eh(g.width,g.height,o.format,o.type);for(let i of o.layerUpdates){let a=g.data.subarray(i*r/g.data.BYTES_PER_ELEMENT,(i+1)*r/g.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,i,g.width,g.height,1,p,a)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,g.width,g.height,r.depth,p,g.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,t,h,g.width,g.height,r.depth,0,g.data,0,0)}else z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else x?E&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,g.width,g.height,r.depth,p,m,g.data):n.texImage3D(e.TEXTURE_2D_ARRAY,t,h,g.width,g.height,r.depth,0,p,m,g.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{x&&T&&n.texStorage2D(e.TEXTURE_2D,D,h,_[0].width,_[0].height);for(let t=0,r=_.length;t<r;t++)g=_[t],o.format===1023?x?E&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,m,g.data):n.texImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,p,m,g.data):p===null?z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):x?E&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,g.width,g.height,p,g.data):n.compressedTexImage2D(e.TEXTURE_2D,t,h,g.width,g.height,0,g.data)}}else if(o.isDataArrayTexture){if(x){if(T&&n.texStorage3D(e.TEXTURE_2D_ARRAY,D,h,r.width,r.height,r.depth),E){if(o.layerUpdates.size>0){let t=eh(r.width,r.height,o.format,o.type);for(let i of o.layerUpdates){let a=r.data.subarray(i*t/r.data.BYTES_PER_ELEMENT,(i+1)*t/r.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,i,r.width,r.height,1,p,m,a)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,r.width,r.height,r.depth,p,m,r.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,h,r.width,r.height,r.depth,0,p,m,r.data)}else if(o.isData3DTexture)x?(T&&n.texStorage3D(e.TEXTURE_3D,D,h,r.width,r.height,r.depth),E&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,r.width,r.height,r.depth,p,m,r.data)):n.texImage3D(e.TEXTURE_3D,0,h,r.width,r.height,r.depth,0,p,m,r.data);else if(o.isFramebufferTexture){if(T){if(x)n.texStorage2D(e.TEXTURE_2D,D,h,r.width,r.height);else{let t=r.width,i=r.height;for(let r=0;r<D;r++)n.texImage2D(e.TEXTURE_2D,r,h,t,i,0,p,m,null),t>>=1,i>>=1}}}else if(o.isHTMLTexture){if(typeof e.texElementSubImage2D==`function`){let i=e.canvas,a;if(i.getAttribute(`content`)!==`drawable`&&i.setAttribute(`content`,`drawable`),r.hasAttribute(`drawable`)||r.setAttribute(`drawable`,``),r.parentNode!==i){i.appendChild(r),d.add(o),i.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},i.requestPaint();return}try{a=i.getElementImageDefaultSize(r)}catch(e){if(e.name!==`InvalidStateError`)throw e;i.requestPaint();return}let s=Math.ceil(a.width),c=Math.ceil(a.height);if(s===0||c===0)return;(T||t.__width!==s||t.__height!==c)&&(n.texImage2D(e.TEXTURE_2D,0,e.RGBA8,s,c,0,e.RGBA,e.UNSIGNED_BYTE,null),t.__width=s,t.__height=c),e.texElementSubImage2D(e.TEXTURE_2D,0,0,0,r,{width:s,height:c}),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(_.length>0){if(x&&T){let t=xe(_[0]);n.texStorage2D(e.TEXTURE_2D,D,h,t.width,t.height)}for(let t=0,r=_.length;t<r;t++)g=_[t],x?E&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,p,m,g):n.texImage2D(e.TEXTURE_2D,t,h,p,m,g);o.generateMipmaps=!1}else if(x){if(T){let t=xe(r);n.texStorage2D(e.TEXTURE_2D,D,h,t.width,t.height)}E&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,p,m,r)}else n.texImage2D(e.TEXTURE_2D,0,h,p,m,r);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function fe(t,o,s){if(o.image.length!==6)return;let c=le(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=eo.getPrimaries(eo.workingColorSpace),r=o.colorSpace===``?null:eo.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=be(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=S(o.internalFormat,g,_,o.normalized,o.colorSpace),T=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=w(o,h),k;if(ce(e.TEXTURE_CUBE_MAP,o),o.isDepthTexture){if(x=C(o.format===Sn,o.type),E){if(T)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){T&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let r=0;r<k.length;r++){let i=k[r];o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(k=o.mipmaps,T&&E){k.length>0&&O++;let t=xe(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<k.length;r++){let i=k[r].image[t].image;T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<k.length;r++){let i=k[r];T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function pe(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=S(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),ye(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,ve(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function me(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;ye(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ve(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ve(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=S(o.internalFormat,c,l,o.normalized,o.colorSpace);ye(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ve(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ve(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function he(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?ie(i.depthTexture,0):re(i.depthTexture,0);let u=c.__webglTexture,d=ve(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)ye(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)ye(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function ge(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)he(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?he(i.__webglFramebuffer[0],t,0):he(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),me(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),me(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let _e=[];function ve(e){return Math.min(i.maxSamples,e.samples)}function ye(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function be(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(eo.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&z(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):B(`WebGLTextures: Unsupported texture color space:`,n)),t}function xe(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=te;return e>=i.maxTextures&&z(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),te+=1,e},this.resetTextureUnits=function(){te=0},this.getTextureUnits=function(){return te},this.setTextureUnits=function(e){te=e},this.setTexture2D=re,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?N(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?N(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=ie,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&pe(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&ge(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,O),T(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&ye(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=ve(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),me(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ce(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)pe(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else pe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ce(c,a),pe(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ce(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)pe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else pe(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&ge(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(ye(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(_e.length=0,_e.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&_e.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,_e))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=ge,this.setupFrameBufferTexture=pe,this.useMultisampledRTT=ye,this.dispose=function(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?A(t):k(t))}m.clear(),d.clear()}}function wv(e,t){return{convert:function(n,r=``){let i,a=eo.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var Tv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Ev=`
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

}`,ey=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new ff(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Tf({vertexShader:Tv,fragmentShader:Ev,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new td(new hf(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},ty=class extends la{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new ey,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new V,C=null,w=null,T=new lm;T.viewport=new fo;let E=new lm;E.viewport=new fo;let D=[T,E],O=new gm,k=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new Ss,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new Ss,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new Ss,b[e]=t),t.getHandSpace()};function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ee(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,ee),r.removeEventListener(`inputsourceschange`,M);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,ie.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&z(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&z(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,ee),r.addEventListener(`inputsourceschange`,M),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?Sn:xn,a=_.stencil?hn:un);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new mo(d.textureWidth,d.textureHeight,{format:bn,type:an,depthTexture:new uf(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new mo(f.framebufferWidth,f.framebufferHeight,{format:bn,type:an,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ie.setContext(r),ie.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function M(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function te(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;te(O,i);for(let e=0;e<a.length;e++)te(a[e],i);O.projectionMatrix.copy(T.projectionMatrix),O.projectionMatrixInverse.copy(T.projectionMatrixInverse),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),ne(e,O,i)};function ne(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=fa*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let re=null,ie=new nh;ie.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new lm,o.layers.enable(n),o.viewport=new fo,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new ff,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}re&&re(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}),this.setAnimationLoop=function(e){re=e},this.dispose=function(){}}},ny=new W,ry=new U;ry.set(-1,0,0,0,1,0,0,0,1);function iy(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(ny.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(ry),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function i(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function a(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function o(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function s(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,xf(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,c,l,u,d){c.isNodeMaterial?c.uniformsNeedUpdate=!1:c.isMeshBasicMaterial?r(e,c):c.isMeshLambertMaterial?(r(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshToonMaterial?(r(e,c),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,c)):c.isMeshPhongMaterial?(r(e,c),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshStandardMaterial?(r(e,c),o(e,c),c.isMeshPhysicalMaterial&&s(e,c,d)):c.isMeshMatcapMaterial?(r(e,c),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,c)):c.isMeshDepthMaterial?r(e,c):c.isMeshDistanceMaterial?(r(e,c),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,c)):c.isMeshNormalMaterial?r(e,c):c.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,c),c.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,c)):c.isPointsMaterial?i(e,c,l,u):c.isSpriteMaterial?a(e,c):c.isShadowMaterial?(e.color.value.copy(c.color),e.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}}}function ay(e,t,n,r){let i={},a={};function o(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)s(t[n],e,n,a);else s(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function s(t,n,r,i){if(l(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=f(i,!0);c(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else c(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function c(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function l(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)u(i[n],e,n)===!0&&(t=!0);return t}return u(i,r,a)}function u(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function d(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=f(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function f(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?z(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):z(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function p(t){let n=t.target;n.removeEventListener(`dispose`,p),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(d(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,p));let l=s.program;r.updateUBOMapping(n,l);let u=t.render.frame;a[n.id]!==u&&(o(n),a[n.id]=u)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var oy=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),sy=null;function cy(){return sy===null&&(sy=new hd(oy,16,16,Tn,fn),sy.name=`DFG_LUT`,sy.minFilter=tn,sy.magFilter=tn,sy.wrapS=Ct,sy.wrapT=Ct,sy.generateMipmaps=!1,sy.needsUpdate=!0),sy}var ly=class{constructor(e={}){let{canvas:t=na(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=an}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([er,En,wn]),g=new Set([an,un,cn,hn,pn,mn]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[],intensity:[]},b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=vi;let j=0,ee=0,M=null,te=-1,ne=null,re=new fo,ie=new fo,ae=null,oe=new G(0),se=0,ce=t.width,le=t.height,ue=1,de=null,N=null,fe=new fo(0,0,ce,le),pe=new fo(0,0,ce,le),me=!1,he=new af,ge=new sf,_e=!1,ve=!1,ye=new W,be=new H,xe=new fo,Se={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Ce=!1;function we(){return M===null?ue:1}let P=n;function Te(e,n){return t.getContext(e,n)}let Ee,et,F,tt,I,L,nt,rt,it,at,ot,st,ct,lt,ut,R,dt,ft,pt,mt,ht,gt,_t;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r188`),t.addEventListener(`webglcontextlost`,bt,!1),t.addEventListener(`webglcontextrestored`,xt,!1),t.addEventListener(`webglcontextcreationerror`,St,!1),P===null){let t=`webgl2`;if((P=Te(t,e))===null)throw Te(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}vt()}catch(e){throw t.removeEventListener(`webglcontextlost`,bt,!1),t.removeEventListener(`webglcontextrestored`,xt,!1),t.removeEventListener(`webglcontextcreationerror`,St,!1),B(`WebGLRenderer: `+e.message),e}function vt(){Ee=new ug(P),Ee.init(),ht=new wv(P,Ee),et=new Sh(P,Ee,e,ht),F=new Sv(P,Ee),et.reversedDepthBuffer&&d&&F.buffers.depth.setReversed(!0),O=P.createFramebuffer(),k=P.createFramebuffer(),A=P.createFramebuffer(),tt=new pg(P),I=new nv,L=new Cv(P,Ee,F,I,et,ht,tt),nt=new lg(T),rt=new rh(P),gt=new bh(P,rt),it=new dg(P,rt,tt,gt),at=new hg(P,it,rt,gt,tt),ft=new mg(P,et,L),ut=new Ch(I),ot=new tv(T,nt,Ee,et,gt,ut),st=new iy(T,I),ct=new ov,lt=new pv(Ee),dt=new yh(T,nt,F,at,p,s),R=new xv(T,at,et),_t=new ay(P,tt,et,F),pt=new xh(P,Ee,tt),mt=new fg(P,Ee,tt),tt.programs=ot.programs,T.capabilities=et,T.extensions=Ee,T.properties=I,T.renderLists=ct,T.shadowMap=R,T.state=F,T.info=tt}m!==1009&&(w=new _g(m,t.width,t.height,o,r,i));let yt=new ty(T,P);this.xr=yt,this.getContext=function(){return P},this.getContextAttributes=function(){return P.getContextAttributes()},this.forceContextLoss=function(){let e=Ee.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Ee.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return ue},this.setPixelRatio=function(e){e!==void 0&&e!==ue&&(ue=e,this.setSize(ce,le,!1))},this.getSize=function(e){return e.set(ce,le)},this.setSize=function(e,n,r=!0){yt.isPresenting?z(`WebGLRenderer: Can't change size while VR device is presenting.`):(ce=e,le=n,t.width=Math.floor(e*ue),t.height=Math.floor(n*ue),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ce*ue,le*ue).floor()},this.setDrawingBufferSize=function(e,n,r){ce=e,le=n,ue=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)B(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){z(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(re)},this.getViewport=function(e){return e.copy(fe)},this.setViewport=function(e,t,n,r){e.isVector4?fe.set(e.x,e.y,e.z,e.w):fe.set(e,t,n,r),F.viewport(re.copy(fe).multiplyScalar(we()).round())},this.getScissor=function(e){return e.copy(pe)},this.setScissor=function(e,t,n,r){e.isVector4?pe.set(e.x,e.y,e.z,e.w):pe.set(e,t,n,r),F.scissor(ie.copy(pe).multiplyScalar(we()).round())},this.getScissorTest=function(){return me},this.setScissorTest=function(e){F.setScissorTest(me=e)},this.setOpaqueSort=function(e){de=e},this.setTransparentSort=function(e){N=e},this.getClearColor=function(e){return e.copy(dt.getClearColor())},this.setClearColor=function(){dt.setClearColor(...arguments)},this.getClearAlpha=function(){return dt.getClearAlpha()},this.setClearAlpha=function(){dt.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(M!==null){let t=M.texture.format;e=h.has(t)}if(e){let e=M.texture.type,t=g.has(e),n=dt.getClearColor(),r=dt.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,P.clearBufferuiv(P.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,P.clearBufferiv(P.COLOR,0,v))}else r|=P.COLOR_BUFFER_BIT}t&&(r|=P.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=P.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&P.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,bt,!1),t.removeEventListener(`webglcontextrestored`,xt,!1),t.removeEventListener(`webglcontextcreationerror`,St,!1),w!==null&&w.dispose(),dt.dispose(),ct.dispose(),lt.dispose(),L.dispose(),I.dispose(),nt.dispose(),at.dispose(),it.dispose(),gt.dispose(),_t.dispose(),ot.dispose(),yt.dispose(),yt.removeEventListener(`sessionstart`,Et),yt.removeEventListener(`sessionend`,en),tn.stop()};function bt(e){e.preventDefault(),ia(`WebGLRenderer: Context Lost.`),E=!0}function xt(){ia(`WebGLRenderer: Context Restored.`),E=!1;let e=tt.autoReset,t=R.enabled,n=R.autoUpdate,r=R.needsUpdate,i=R.type;vt(),tt.autoReset=e,R.enabled=t,R.autoUpdate=n,R.needsUpdate=r,R.type=i}function St(e){B(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function Ct(e){let t=e.target;t.removeEventListener(`dispose`,Ct),function(e){(function(e){let t=I.get(e).programs;t!==void 0&&(t.forEach(function(e){ot.releaseProgram(e)}),e.isShaderMaterial||e.isNodeMaterial)&&ot.releaseShaderCache(e)})(e),I.remove(e)}(t)}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=Se);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=xn(e,t,n,r,i);F.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=it.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;gt.setup(i,r,s,n,c);let h,g=pt;if(c!==null&&(h=rt.get(c),(g=mt).setIndex(h)),i.isMesh)r.wireframe===!0?(F.setLineWidth(r.wireframeLinewidth*we()),g.setMode(P.LINES)):g.setMode(P.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),F.setLineWidth(e*we()),i.isLineSegments?g.setMode(P.LINES):i.isLineLoop?g.setMode(P.LINE_LOOP):g.setMode(P.LINE_STRIP)}else i.isPoints?g.setMode(P.POINTS):i.isSprite&&g.setMode(P.TRIANGLES);if(i.isBatchedMesh){if(Ee.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?rt.get(c).bytesPerElement:1,o=I.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(P,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function wt(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),_e===!0&&ut.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,_n(e,t,r),e.side=0,e.needsUpdate=!0,_n(e,t,r),e.side=2):_n(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=lt.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),ve=this.localClippingEnabled,(_e=ut.init(this.clippingPlanes,ve))===!0&&ut.setGlobalState(this.clippingPlanes,t),D!==null&&R.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];wt(o,n,t,e),r.add(o)}else wt(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=I.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Ee.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let Tt=null;function Et(){tn.stop()}function en(){tn.start()}let tn=new nh;tn.setAnimationLoop(function(e){Tt&&Tt(e)}),typeof self<`u`&&tn.setContext(self),this.setAnimationLoop=function(e){Tt=e,yt.setAnimationLoop(e),e===null?tn.stop():tn.start()},yt.addEventListener(`sessionstart`,Et),yt.addEventListener(`sessionend`,en),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){B(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=yt.enabled===!0&&yt.isPresenting===!0,r=w!==null&&(M===null||n)&&w.begin(T,M);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),yt.enabled===!0&&yt.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(yt.cameraAutoUpdate===!0&&yt.updateCamera(t),t=yt.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,M),x=lt.get(e,C.length),x.init(t),x.state.textureUnits=L.getTextureUnits(),C.push(x),ye.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?ge.setFromArrayCamera(t):he.setFromProjectionMatrix(ye,Ti,t.reversedDepth),ve=this.localClippingEnabled,_e=ut.init(this.clippingPlanes,ve),b=ct.get(e,S.length),b.init(),S.push(b),this.info.render.frame++,yt.enabled===!0&&yt.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&nn(e,t,-1/0,T.sortObjects)}nn(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(de,N),(Ce=yt.enabled===!1||yt.isPresenting===!1||yt.hasDepthSensing()===!1)&&dt.addToRenderList(b,e),this.info.autoReset===!0&&this.info.reset(),_e===!0&&ut.beginShadows();let i=x.state.shadowsArray;if(R.render(i,e,t),_e===!0&&ut.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)sn(n,r,e,i[t]);Ce&&dt.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];on(b,e,n,n.viewport)}}else r.length>0&&sn(n,r,e,t),Ce&&dt.render(e),on(b,e,t)}M!==null&&ee===0&&(L.updateMultisampleRenderTarget(M),L.updateRenderTargetMipmap(M)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),gt.resetDefaultState(),te=-1,ne=null,C.pop(),C.length>0?(x=C[C.length-1],L.setTextureUnits(x.state.textureUnits),_e===!0&&ut.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function nn(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?ge:he;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&xe.setFromMatrixPosition(e.matrixWorld).applyMatrix4(ye);let i=at.update(e),a=e.material;a.visible&&b.push(e,i,a,n,xe.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?ge:he;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=at.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),xe.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),xe.copy(e.boundingSphere.center)),xe.applyMatrix4(e.matrixWorld).applyMatrix4(ye)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,xe.z,s,t)}}else a.visible&&b.push(e,i,a,n,xe.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)nn(i[e],t,n,r)}function on(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),_e===!0&&ut.setGlobalState(T.clippingPlanes,n),r&&F.viewport(re.copy(r)),i.length>0&&ln(i,t,n),a.length>0&&ln(a,t,n),o.length>0&&ln(o,t,n),F.buffers.depth.setTest(!0),F.buffers.depth.setMask(!0),F.buffers.color.setMask(!0),F.setPolygonOffset(!1)}function sn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=Ee.has(`EXT_color_buffer_half_float`)||Ee.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new mo(1,1,{generateMipmaps:!0,type:e?fn:an,minFilter:rn,samples:Math.max(4,et.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:eo.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||re;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(oe),(se=T.getClearAlpha())<1&&T.setClearColor(0xffffff,.5),T.clear(),Ce&&dt.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),_e===!0&&ut.setGlobalState(T.clippingPlanes,r),ln(e,n,r),L.updateMultisampleRenderTarget(a),L.updateRenderTargetMipmap(a),Ee.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,dn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(L.updateMultisampleRenderTarget(a),L.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(oe,se),d!==void 0&&(r.viewport=d),T.toneMapping=u}function ln(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&dn(o,t,n,s,l,c)}}function dn(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function gn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function _n(e,t,n){t.isScene!==!0&&(t=Se);let r=I.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=ot.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=ot.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=nt.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,Ct),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return bn(e,s),d}else s.uniforms=ot.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=ot.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=ut.uniform),bn(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=gn(x.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function vn(e,t,n,r,i){let a=I.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=_n(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function yn(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=E1.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function bn(e,t){let n=I.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function xn(e,t,n,r,i){t.isScene!==!0&&(t=Se),L.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=M===null?T.outputColorSpace:M.isXRRenderTarget===!0?M.texture.colorSpace:eo.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=nt.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(M===null||M.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=I.get(r),b=x.state.lights;if(_e===!0&&(ve===!0||e!==ne)){let t=e===ne&&r.id===te;ut.setState(r,e,t)}let S=!1,C=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?S=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==ut.numPlanes||v.numIntersection!==ut.numIntersection)?S=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===gn(x.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(C=!0):S=!0:S=!0:(S=!0,v.__version=r.version);let w=v.currentProgram;(S===!0||C===!0)&&(w=C===!0?vn(r,t,i,s,h):_n(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,w,v));let E=!1,O=!1,k=!1,A=w.getUniforms(),j=v.uniforms;if(F.useProgram(w.program)&&(k=O=E=!0),r.id!==te&&(te=r.id,O=!0),E||ne!==e){F.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(P,`projectionMatrix`,e.projectionMatrix),A.setValue(P,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(P,be.setFromMatrixPosition(e.matrixWorld)),et.logarithmicDepthBuffer&&A.setValue(P,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(P,`isOrthographic`,e.isOrthographicCamera===!0),ne!==e&&(ne=e,k=O=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&A.setValue(P,`sunShadowMap`,b.state.sunShadowMap,L),b.state.directionalShadowMap.length>0&&A.setValue(P,`directionalShadowMap`,b.state.directionalShadowMap,L),b.state.spotShadowMap.length>0&&A.setValue(P,`spotShadowMap`,b.state.spotShadowMap,L),b.state.pointShadowMap.length>0&&A.setValue(P,`pointShadowMap`,b.state.pointShadowMap,L)),i.isSkinnedMesh){A.setOptional(P,i,`bindMatrix`),A.setOptional(P,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(P,`boneTexture`,e.boneTexture,L))}i.isBatchedMesh&&(A.setOptional(P,i,`batchingTexture`),A.setValue(P,`batchingTexture`,i._matricesTexture,L),A.setOptional(P,i,`batchingIdTexture`),A.setValue(P,`batchingIdTexture`,i._indirectTexture,L),A.setOptional(P,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(P,`batchingColorTexture`,i._colorsTexture,L));let ee=n.morphAttributes;if((ee.position!==void 0||ee.normal!==void 0||ee.color!==void 0)&&ft.update(i,n,w),(O||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,A.setValue(P,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=cy()),O){if(A.setValue(P,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&Sn(j,k),a&&r.fog===!0&&st.refreshFogUniforms(j,a),st.refreshMaterialUniforms(j,r,ue,le,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of x.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,e.intensity[t]=n.intensity,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution,j.probesIntensity.value=e.intensity}E1.upload(P,yn(v),j,L)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(E1.upload(P,yn(v),j,L),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(P,`center`,i.center),A.setValue(P,`modelViewMatrix`,i.modelViewMatrix),A.setValue(P,`normalMatrix`,i.normalMatrix),A.setValue(P,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];_t.update(n,w),_t.bind(n,w)}}return w}function Sn(e,t){e.ambientLightColor.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return ee},this.getRenderTarget=function(){return M},this.setRenderTargetTextures=function(e,t,n){let r=I.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),I.get(e.texture).__webglTexture=t,I.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=I.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){M=e,j=t,ee=n;let r=null,i=!1,a=!1;if(e){let o=I.get(e);if(o.__useDefaultFramebuffer!==void 0){F.bindFramebuffer(P.FRAMEBUFFER,o.__webglFramebuffer),re.copy(e.viewport),ie.copy(e.scissor),ae=e.scissorTest,F.viewport(re),F.scissor(ie),F.setScissorTest(ae),te=-1;return}if(o.__webglFramebuffer===void 0)L.setupRenderTarget(e);else if(o.__hasExternalTextures)L.rebindTextures(e,I.get(e.texture).__webglTexture,I.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&I.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);L.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=I.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&L.useMultisampledRTT(e)===!1?I.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,re.copy(e.viewport),ie.copy(e.scissor),ae=e.scissorTest}else re.copy(fe).multiplyScalar(ue).round(),ie.copy(pe).multiplyScalar(ue).round(),ae=me;if(n!==0&&(r=O),F.bindFramebuffer(P.FRAMEBUFFER,r)&&F.drawBuffers(e,r),F.viewport(re),F.scissor(ie),F.setScissorTest(ae),i){let r=I.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=I.get(e.textures[t]);P.framebufferTextureLayer(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=I.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,t.__webglTexture,n)}te=-1};function Cn(e){let t=I.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=et.textureFormatReadable(e.format),t.__typeReadable=et.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=I.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){let o=F.getBoundFramebuffer(P.READ_FRAMEBUFFER);F.bindFramebuffer(P.READ_FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let u=Cn(o);if(u.__formatReadable===!1){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&P.readPixels(t,n,r,i,ht.convert(c),ht.convert(l),a)}finally{F.bindFramebuffer(P.READ_FRAMEBUFFER,o)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=I.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){let o=F.getBoundFramebuffer(P.READ_FRAMEBUFFER);F.bindFramebuffer(P.READ_FRAMEBUFFER,c);let l=e.textures[s],u=l.format,d=l.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let f=Cn(l);if(f.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(f.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let p=P.createBuffer();P.bindBuffer(P.PIXEL_PACK_BUFFER,p),P.bufferData(P.PIXEL_PACK_BUFFER,a.byteLength,P.STREAM_READ),P.readPixels(t,n,r,i,ht.convert(u),ht.convert(d),0),P.bindBuffer(P.PIXEL_PACK_BUFFER,null),F.bindFramebuffer(P.READ_FRAMEBUFFER,o);let m=P.fenceSync(P.SYNC_GPU_COMMANDS_COMPLETE,0);return P.flush(),await sa(P,m,4),P.bindBuffer(P.PIXEL_PACK_BUFFER,p),P.getBufferSubData(P.PIXEL_PACK_BUFFER,0,a),P.bindBuffer(P.PIXEL_PACK_BUFFER,null),P.deleteBuffer(p),P.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;L.setTexture2D(e,0),F.activeTexture(P.TEXTURE0),P.copyTexSubImage2D(P.TEXTURE_2D,n,0,0,o,s,i,a),F.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(e.width*t),s=Math.floor(e.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=ht.convert(t.format),_=ht.convert(t.type),v;t.isData3DTexture?(L.setTexture3D(t,0),v=P.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(L.setTexture2DArray(t,0),v=P.TEXTURE_2D_ARRAY):(L.setTexture2D(t,0),v=P.TEXTURE_2D),F.activeTexture(P.TEXTURE0),F.pixelStorei(P.UNPACK_FLIP_Y_WEBGL,t.flipY),F.pixelStorei(P.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),F.pixelStorei(P.UNPACK_ALIGNMENT,t.unpackAlignment);let y=F.getParameter(P.UNPACK_ROW_LENGTH),b=F.getParameter(P.UNPACK_IMAGE_HEIGHT),x=F.getParameter(P.UNPACK_SKIP_PIXELS),S=F.getParameter(P.UNPACK_SKIP_ROWS),C=F.getParameter(P.UNPACK_SKIP_IMAGES);F.pixelStorei(P.UNPACK_ROW_LENGTH,h.width),F.pixelStorei(P.UNPACK_IMAGE_HEIGHT,h.height),F.pixelStorei(P.UNPACK_SKIP_PIXELS,l),F.pixelStorei(P.UNPACK_SKIP_ROWS,u),F.pixelStorei(P.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=I.get(e),r=I.get(t),h=I.get(n.__renderTarget),g=I.get(r.__renderTarget);F.bindFramebuffer(P.READ_FRAMEBUFFER,h.__webglFramebuffer),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,I.get(e).__webglTexture,i,d+n),P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,I.get(t).__webglTexture,a,m+n)),P.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,P.DEPTH_BUFFER_BIT,P.NEAREST);F.bindFramebuffer(P.READ_FRAMEBUFFER,null),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||I.has(e)){let n=I.get(e),r=I.get(t);F.bindFramebuffer(P.READ_FRAMEBUFFER,k),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):P.framebufferTexture2D(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,n.__webglTexture,i),T?P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):P.framebufferTexture2D(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,r.__webglTexture,a),i===0?T?P.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):P.copyTexSubImage2D(v,a,f,p,l,u,o,s):P.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,P.COLOR_BUFFER_BIT,P.NEAREST);F.bindFramebuffer(P.READ_FRAMEBUFFER,null),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?P.compressedTexSubImage3D(v,a,f,p,m,h.width,h.height,c,g,h.data):P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?P.compressedTexSubImage2D(P.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h);F.pixelStorei(P.UNPACK_ROW_LENGTH,y),F.pixelStorei(P.UNPACK_IMAGE_HEIGHT,b),F.pixelStorei(P.UNPACK_SKIP_PIXELS,x),F.pixelStorei(P.UNPACK_SKIP_ROWS,S),F.pixelStorei(P.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&P.generateMipmap(v),F.unbindTexture()},this.initRenderTarget=function(e){I.get(e).__webglFramebuffer===void 0&&L.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?L.setTextureCube(e,0):e.isData3DTexture?L.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?L.setTexture2DArray(e,0):L.setTexture2D(e,0),F.unbindTexture()},this.resetState=function(){j=0,ee=0,M=null,F.reset(),gt.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return Ti}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=eo._getDrawingBufferColorSpace(e),t.unpackColorSpace=eo._getUnpackColorSpace()}},uy=new H(-.56,.74,.42).normalize(),dy={uSunDirection:{value:uy},uClouds:{value:null}},fy=`
uniform vec3 uSunDirection;
uniform sampler2D uClouds;

const vec3 SKY_ZENITH = vec3(0.020, 0.135, 0.520);
const vec3 SKY_MIDDLE = vec3(0.080, 0.340, 0.860);
const vec3 SKY_LOW = vec3(0.330, 0.620, 0.950);
const vec3 SKY_HORIZON = vec3(0.700, 0.860, 0.980);
const vec3 HAZE_COLOR = vec3(0.480, 0.705, 0.920);


vec2 cloudUv(vec3 dir) {
  float elevation = asin(clamp(dir.y, -1.0, 1.0)) / 1.5707963;
  return vec2(atan(dir.z, dir.x) / 6.2831853 + 0.5, sqrt(clamp(elevation, 0.0, 1.0)));
}


/** Clear sky, in linear light. */
vec3 clearSky(vec3 dir) {
  float up = clamp(dir.y, 0.0, 1.0);
  vec3 color = mix(SKY_HORIZON, SKY_LOW, smoothstep(0.0, 0.13, up));
  color = mix(color, SKY_MIDDLE, smoothstep(0.07, 0.40, up));
  color = mix(color, SKY_ZENITH, smoothstep(0.28, 1.0, up));
  float toSun = max(dot(dir, uSunDirection), 0.0);
  color += vec3(1.0, 0.93, 0.80) * (0.16 * pow(toSun, 5.0) + 0.42 * pow(toSun, 28.0));
  return color;
}

/** Sky with clouds. A higher level of detail number gives a blurrier sky, for reflections. */
vec3 skyWithClouds(vec3 dir, float lod) {
  vec3 color = clearSky(dir);
  vec3 cloud = textureLod(uClouds, cloudUv(dir), lod).rgb;
  float toSun = max(dot(dir, uSunDirection), 0.0);
  vec3 shade = vec3(0.400, 0.560, 0.780);
  vec3 lit = vec3(1.20, 1.19, 1.16) + vec3(0.50, 0.42, 0.28) * pow(toSun, 6.0);
  vec3 cloudColor = mix(shade, lit, smoothstep(0.05, 0.95, cloud.g));
  cloudColor = mix(cloudColor, SKY_HORIZON, cloud.b * 0.85);
  return mix(color, cloudColor, cloud.r);
}

/** Blends a lit surface towards the haze with distance, thicker low down in the streets. */
vec3 applyHaze(vec3 color, vec3 worldPosition, vec3 eye) {
  vec3 ray = worldPosition - eye;
  float distanceTo = length(ray);
  float low = clamp((-worldPosition.y - 8.0) / 90.0, 0.0, 1.0);
  float density = 0.00098 * (1.0 + 1.5 * low);
  float amount = 1.0 - exp(-pow(distanceTo * density, 1.22));
  vec3 dir = ray / max(distanceTo, 0.001);
  float toSun = max(dot(dir, uSunDirection), 0.0);
  vec3 haze = mix(HAZE_COLOR, SKY_HORIZON, clamp(dir.y * 3.0 + 0.35, 0.0, 1.0));
  // Down in the streets the air is in shadow, so it goes deep blue rather than white.
  haze = mix(haze, vec3(0.105, 0.270, 0.470), low * clamp(-dir.y * 1.6, 0.0, 0.85));
  haze += vec3(0.30, 0.25, 0.16) * pow(toSun, 4.0);
  return mix(color, haze, amount);
}
`,py={upperArm:.285,forearm:.25,palm:.092,finger:.042,thigh:.45,shin:.43,ankle:.095,ball:.125,spine:.5,shoulder:.172,hip:.088},J={pelvis:0,chest:1,upperArm:2,forearm:4,cuff:6,hand:8,fingers:10,fingertips:12,outerFingers:14,outerFingertips:16,thumb:18,thumbTip:20,thigh:22,shin:24,foot:26,toes:28,handle:30},my=.16,hy=.105,gy=[-1,1],_y=-py.upperArm-py.forearm,vy=-py.thigh-py.shin,yy={chest:[0,py.spine/2,0],elbow:[0,-py.upperArm,0],wrist:[0,_y,0],knuckles:[0,_y-py.palm,0],fingerMiddle:[0,_y-py.palm-py.finger,0],thumb:[.024,_y-.024,-.005],thumbMiddle:[.055,_y-.059,-.011],knee:[0,-py.thigh,0],ankle:[0,vy,0],ball:[0,vy-py.ankle+.025,-py.ball]},by=class{side=1;positions=[];colors=[];bones=[];weights=[];indices=[];color=new G;point(e,t,n,r,i,a=1){this.positions.push(e*this.side,t,n),this.color.setHex(r).multiplyScalar(a),this.colors.push(this.color.r,this.color.g,this.color.b);for(let e=0;e<4;e++)this.bones.push(i[e]?.[0]??0),this.weights.push(i[e]?.[1]??0);return this.positions.length/3-1}triangle(e,t,n){this.side>0?this.indices.push(e,t,n):this.indices.push(e,n,t)}quad(e,t,n,r){this.triangle(e,t,n),this.triangle(e,n,r)}loft(e,t,n){let{sides:r,cap:i=!1}=n,a=0xffffff,o=null;for(let[s,c]of e.entries()){let l=()=>{let e=[],i=t(c.y);for(let t=0;t<r;t++){let[o,s]=xy(c,t/r*Math.PI*2,n);e.push(this.point(o,c.y,s,a,i,c.shade))}return e};if(o){let e=l();for(let t=0;t<r;t++){let n=(t+1)%r;this.quad(o[t],o[n],e[n],e[t])}o=e}if((!o||c.color!==void 0&&c.color!==a)&&(a=c.color??a,o=l()),i&&s===e.length-1){let e=this.point(c.x??0,c.y-Math.min(c.rx,c.rz)*.35,c.z??0,a,t(c.y),c.shade);for(let t=0;t<r;t++)this.triangle(o[t],o[(t+1)%r],e)}}}stripe(e,t,n,r,i,a){let o=null;for(let s of e){let e=t(s.y),c=t=>{let[r,i]=xy(s,t,n,.003);return this.point(r,s.y,i,a,e,s.shade)},l=[c(r-i),c(r+i)];o&&this.quad(o[0],o[1],l[1],l[0]),o=l}}rod(e,t,n,r,i,a){let o=t.clone().sub(e).normalize(),s=new H(0,Math.abs(o.y)>.9?0:1,+(Math.abs(o.y)>.9)).cross(o).normalize(),c=o.clone().cross(s),l=e=>Array.from({length:r},(t,o)=>{let l=o/r*Math.PI*2,u=e.clone().addScaledVector(s,Math.cos(l)*n).addScaledVector(c,Math.sin(l)*n);return this.point(u.x,u.y,u.z,i,a)}),[u,d,f,p]=[l(e),l(t),l(e),l(t)];for(let e=0;e<r;e++){let t=(e+1)%r;this.quad(u[e],u[t],d[t],d[e]),e>1&&(this.triangle(f[0],f[e],f[e-1]),this.triangle(p[0],p[e-1],p[e]))}}build(){let e=new Tl;return e.setAttribute(`position`,new dl(this.positions,3)),e.setAttribute(`color`,new dl(this.colors,3)),e.setAttribute(`skinIndex`,new ll(this.bones,4)),e.setAttribute(`skinWeight`,new dl(this.weights,4)),e.setIndex(this.indices),e.computeVertexNormals(),e}};function xy(e,t,{fold:n},r=0){let i=n?n(t,e.y):1,{square:a=2}=e;return[(e.x??0)+Sy(Math.cos(t),a)*(e.rx*i+r),(e.z??0)+Sy(Math.sin(t),a)*(e.rz*i+r)]}function Sy(e,t){return Math.sign(e)*Math.abs(e)**(2/t)}var Cy=0xb9c3cd,wy=3819089,Ty=0xe3121a,Ey=2436405,e2=0xb98462,t2=0xe9e6df,n2=0xf0f1f2,r2=0x9aa3ab,i2=yy.wrist[1],a2=yy.knuckles[1],o2=yy.fingerMiddle[1],s2=yy.ankle[1]-py.ankle;function c2(){let e=new by;u2(e),h2(e);for(let[t,n]of gy.entries())e.side=n,d2(e,t),f2(e,t),p2(e,t),m2(e,t),g2(e,t);return e.build()}function l2(e,t,n){let r=Math.min(1,Math.max(0,(t+n-e)/(2*n)));return r*r*(3-2*r)}function u2(e){let t=e=>{let t=1-l2(e,.17,.13);return[[J.pelvis,1-t],[J.chest,t]]},n=[{y:.532,rx:0,rz:0,z:.004,color:wy,shade:.3},{y:.546,rx:.055,rz:.057,z:.004,shade:.4}],r=[{y:.548,rx:.058,rz:.06,z:.004,color:wy,shade:.8},{y:.515,rx:.074,rz:.076,z:.004,color:Cy},{y:.485,rx:.115,rz:.088,z:.004},{y:.455,rx:.16,rz:.1,square:2.4},{y:.4,rx:.176,rz:.114,z:-.004,square:2.4},{y:.33,rx:.17,rz:.121,z:-.006,square:2.4},{y:.24,rx:.158,rz:.116,square:2.4},{y:.15,rx:.152,rz:.113,square:2.4},{y:.075,rx:.16,rz:.121,square:2.4},{y:.045,rx:.163,rz:.125,color:wy,square:2.4},{y:.022,rx:.162,rz:.124,color:t2,shade:.7,square:2.4},{y:-.02,rx:.16,rz:.12,square:2.4},{y:-.075,rx:.128,rz:.105,shade:.75,square:2.4},{y:-.125,rx:.062,rz:.078,shade:.55}],i={sides:16,cap:!0};e.loft([...n,...r],t,i),e.stripe(r.slice(1,10),t,i,-Math.PI/2,.05,wy)}function d2(e,t){let n=yy.elbow[1],r=e=>{let r=l2(e,n,.045),i=Math.min(1,Math.max(0,(n-.03-e)/(n-.03-i2))),a=l2(e,i2,.014);return[[J.upperArm+t,1-r],[J.forearm+t,r*(1-i)],[J.cuff+t,r*i*(1-a)],[J.hand+t,a]]},i=[{y:.068,rx:0,rz:0,color:Cy},{y:.062,rx:.022,rz:.03},{y:.045,rx:.052,rz:.057},{y:0,rx:.064,rz:.068},{y:-.07,rx:.06,rz:.063},{y:-.15,rx:.053,rz:.055},{y:-.215,rx:.048,rz:.05},{y:-.25,rx:.05,rz:.053,z:.002},{y:n,rx:.046,rz:.053,z:.005},{y:-.318,rx:.05,rz:.053,z:.002},{y:-.36,rx:.049,rz:.049},{y:-.425,rx:.044,rz:.043},{y:-.472,rx:.039,rz:.037},{y:-.496,rx:.041,rz:.038},{y:-.506,rx:.036,rz:.032,color:Ty},{y:-.523,rx:.034,rz:.028,color:Ey,shade:.75},{y:i2,rx:.0305,rz:.021},{y:i2-.014,rx:.0325,rz:.0192,square:2.3},{y:i2-.034,rx:.038,rz:.018,z:-.002,square:2.7},{y:i2-.062,rx:.042,rz:.0165,z:-.002,square:2.9},{y:a2+.006,rx:.042,rz:.0145,square:2.9},{y:a2-.004,rx:.039,rz:.011,square:2.9}],a={sides:12,cap:!0,fold:(e,t)=>{if(t<-.5)return 1;let r=Math.exp(-(((t-n)/.05)**2));return 1+.018*Math.sin(3*e+t*55)+.03*r*Math.sin(2*e-t*120)}};e.loft(i,r,a),e.stripe(i.slice(2,15),r,a,0,.13,wy)}function f2(e,t){for(let[n,[r,i,a]]of[[.0305,.078,.0092],[.0102,.087,.0095],[-.0102,.081,.0091],[-.0296,.064,.0081]].entries()){let o=(n<2?J.fingers:J.outerFingers)+t,s=(n<2?J.fingertips:J.outerFingertips)+t,c=e=>{let n=l2(e,o2,.007),r=l2(e,a2,.008);return[[J.hand+t,1-r],[o,r*(1-n)],[s,r*n]]},l=a2-i;e.loft([{x:r,y:a2+.012,rx:a,rz:a*1.12,color:Ey},{x:r,y:a2-.008,rx:a*1.06,rz:a*1.1},{x:r,y:a2-.024,rx:a*1.05,rz:a*1.05,color:e2,shade:.85},{x:r,y:o2+.007,rx:a*.96,rz:a*.98},{x:r,y:o2-.002,rx:a,rz:a*1.02},{x:r,y:o2-.012,rx:a*.93,rz:a*.92},{x:r,y:l+.012,rx:a*.86,rz:a*.82,z:-.002},{x:r,y:l+.003,rx:a*.62,rz:a*.58,z:-.003}],c,{sides:7,cap:!0})}}function p2(e,t){let[n,r,i]=yy.thumb,[a,o,s]=yy.thumbMiddle,c=e=>[n+(a-n)*e,r+(o-r)*e,i+(s-i)*e],l=[[-.45,.0105,Ey],[.1,.0158,void 0],[.55,.0132,void 0],[.86,.0112,e2],[1.02,.0112,void 0],[1.35,.0102,void 0],[1.62,.0084,void 0],[1.74,.005,void 0]].map(([e,t,n])=>{let[r,i,a]=c(e);return{x:r,y:i,z:a,rx:t*1.25,rz:t,color:n}});e.loft(l,e=>{let n=l2(e,r-.004,.012),i=l2(e,o,.007);return[[J.hand+t,1-n],[J.thumb+t,n*(1-i)],[J.thumbTip+t,n*i]]},{sides:7,cap:!0})}function m2(e,t){let n=yy.knee[1],r=e=>{let r=l2(e,n,.06),i=Math.min(.55,Math.max(0,(e+.07)/.16));return[[J.pelvis,i],[J.thigh+t,(1-i)*(1-r)],[J.shin+t,r]]},i=[{y:.06,rx:.06,rz:.085,x:-.002,color:t2,shade:.7},{y:.01,rx:.086,rz:.11,shade:.85},{y:-.06,rx:.093,rz:.108},{y:-.16,rx:.088,rz:.1},{y:-.27,rx:.079,rz:.089},{y:-.36,rx:.071,rz:.08,z:-.003},{y:-.41,rx:.069,rz:.078,z:-.006},{y:n,rx:.067,rz:.077,z:-.007},{y:-.49,rx:.067,rz:.074,z:-.003},{y:-.56,rx:.069,rz:.075,z:.006},{y:-.64,rx:.067,rz:.073,z:.01},{y:-.72,rx:.061,rz:.066,z:.007},{y:-.785,rx:.058,rz:.062,z:.003},{y:-.815,rx:.061,rz:.065,z:.002},{y:-.835,rx:.05,rz:.054,z:.002,shade:.8,color:wy},{y:-.856,rx:.047,rz:.051,z:.002,shade:.8}],a={sides:14,fold:(e,t)=>{let r=Math.exp(-(((t-n)/.11)**2))+Math.exp(-(((t+.79)/.07)**2));return 1+.012*Math.sin(2*e+t*23)+.026*r*Math.sin(3*e-t*62)}};e.loft(i,r,a),e.stripe(i.slice(1,14),r,a,0,.055,r2)}function h2(e){let t=[[J.handle,1]],n=(n,r,i,a)=>e.rod(new H(...n),new H(...r),i,10,a,t);n([-.18,0,0],[.18,0,0],.011,wy),n([0,hy,-.075],[0,hy,.075],.046,wy);for(let e of gy)n([e*.055,0,0],[e*.17,0,0],.0155,Ey),n([e*.04,0,0],[e*.025,hy-.03,0],.009,wy)}function g2(e,t){let n=[[.073,.014,.062],[.064,.027,.103],[.036,.036,.117],[0,.0385,.112],[-.036,.0395,.092],[-.072,.042,.073],[-.108,.0455,.061],[-.142,.0465,.053],[-.17,.0415,.047],[-.19,.03,.041],[-.203,.013,.034]],r=e=>{let n=Math.min(1,Math.max(0,(-e-py.ball+.022)/.044));return[[J.foot+t,1-n],[J.toes+t,n]]},i=e=>.016*Math.max(0,(-e-.135)/.07)**2+.006*Math.max(0,(e-.03)/.045)**2,a=.03,o=(t,o,s,c,l,u)=>{let d=null;for(let[f,p,m]of n.slice(t,o+1)){let t=[];for(let n=s;n<=c;n++){let o=n/8*Math.PI,s=.024+(m-a+.006)*Math.sin(o)**.75,c=Math.sign(Math.cos(o))*Math.abs(Math.cos(o))**.7;t.push(e.point(c*(p-.002+u),s2+s+i(f)+u,f,l,r(f)))}if(d)for(let n=0;n+1<t.length;n++)e.quad(d[n],t[n],t[n+1],d[n+1]);d=t}};o(0,n.length-1,0,8,Ty,0),o(0,2,0,8,Ey,.0012),o(3,7,3,5,Ey,.0015);let s=null,c=null;for(let[t,o]of n){let n=r(t),l=s2+i(t),u=o+.004,d=[e.point(u-.004,l+a,t,n2,n),e.point(u,l+a*.55,t,n2,n),e.point(u-.003,l,t,n2,n),e.point(-u+.003,l,t,n2,n),e.point(-u,l+a*.55,t,n2,n),e.point(-u+.004,l+a,t,n2,n)],f=[e.point(u-.003,l,t,r2,n),e.point(-u+.003,l,t,r2,n)];if(s&&c){for(let[t,n]of[[0,1],[1,2],[3,4],[4,5]])e.quad(s[t],s[n],d[n],d[t]);e.quad(c[0],c[1],f[1],f[0])}else e.quad(d[5],d[4],d[1],d[0]),e.quad(d[4],d[3],d[2],d[1]);s=d,c=f}s&&(e.quad(s[0],s[1],s[4],s[5]),e.quad(s[1],s[2],s[3],s[4]))}var _2=class{at=new H;bend=new H;aim=new H;face=new H;curl=0;clear(){this.at.set(0,0,0),this.bend.set(0,0,0),this.aim.set(0,0,0),this.face.set(0,0,0),this.curl=0}scale(e){this.at.multiplyScalar(e),this.bend.multiplyScalar(e),this.aim.multiplyScalar(e),this.face.multiplyScalar(e),this.curl*=e}add(e,t){this.at.addScaledVector(e.at,t),this.bend.addScaledVector(e.bend,t),this.aim.addScaledVector(e.aim,t),this.face.addScaledVector(e.face,t),this.curl+=e.curl*t}},v2=class{lean=0;tilt=0;turn=0;hipTurn=0;hands=[new _2,new _2];feet=[new _2,new _2];clear(){this.lean=0,this.tilt=0,this.turn=0,this.hipTurn=0;for(let e of[...this.hands,...this.feet])e.clear()}add(e,t){this.lean+=e.lean*t,this.tilt+=e.tilt*t,this.turn+=e.turn*t,this.hipTurn+=e.hipTurn*t;for(let n=0;n<2;n++)this.hands[n].add(e.hands[n],t),this.feet[n].add(e.feet[n],t)}},y2=Math.PI/180,b2=new _2,Y=(e,t,n)=>e+(t-e)*n,x2=e=>Math.min(1,Math.max(0,e));function S2(e,t,n){let r=x2((n-e)/(t-e));return r*r*(3-2*r)}function C2(e,t,n,r,i,a,o=Math.max(0,a)){let s=-Math.sin(i),c=-Math.cos(i),l=Math.sin(a),u=Math.cos(a),d=py.ball*u-(py.ankle-.025)*l;e.at.set(t-s*d,n+.025+(py.ankle-.025)*u+py.ball*l,r-c*d),e.aim.set(s*u,-l,c*u),e.face.set(-s*l,-u,-c*l),e.curl=Math.min(o,.9)}function w2(e,t,n,r,i,[a,o,s],[c,l,u],d){e.at.set(t.x+n,t.y+r,t.z+i),e.aim.set(a,o,s),e.face.set(c,l,u),e.curl=d}function T2(e,{eye:t,pitch:n}){let r=n*.62*(1-S2(.35,1.05,-n)),i=Math.sin(r),a=Math.cos(r),o=(e,t,n)=>{let r=e.y-t,o=e.z-n;e.y=t+r*a-o*i,e.z=n+r*i+o*a};o(e.at,t.y,t.z),o(e.aim,0,0),o(e.face,0,0)}var E2=(e,t)=>{let{eye:n,speed:r,stride:i}=t,a=S2(.4,1.8,r),o=x2(r/N.run.sprintSpeed),s=t.travelZ>.25,c=Math.atan2(s?t.travelX:-t.travelX,Math.abs(t.travelZ)),l=Math.min(.9,Math.max(-.9,c))*a,u=Math.cos(i+.3),d=S2(.4,1,-t.pitch);e.lean=Y(2,11,o)*y2*(s?-.5:1),e.tilt=0,e.turn=.35*l+u*9*y2*o*a,e.hipTurn=l-u*8*y2*a;let f=Math.max(.2,r/((1.55+.29*r)/2)),p=Math.min(.6*f,.56+.042*r),m=p/f,h=p*.4,g=Y(.07,.34,o);for(let[s,c]of gy.entries()){let f=e.feet[s],_=(i-s*Math.PI)/(Math.PI*2),v=_-Math.floor(_),y,b=0,x;if(v<m){let e=v/m;y=h-p*e,x=Y(-6,0,S2(0,.25,e))*y2+S2(.45,1,e)*48*y2}else{let e=(v-m)/(1-m),t=e*e*(3-2*e);y=h-p+p*t-.16*o*Math.sin(Math.PI*x2(e*2.2))+.14*o*Math.sin(Math.PI*x2(e*2-1)),b=g*Math.sin(Math.PI*e**.8)**.9,x=Y(48,-6,S2(.35,.95,e))*y2+34*y2*o*Math.sin(Math.PI*x2(e*1.8))}let S=c*Y(.1,.065,o),C=Y(c*.105,S+t.travelX*y,a),w=Y(s===0?-.09:-.02,t.travelZ*y+.06,a)-(1-a)*.05,T=l+c*-7*y2;C2(f,C,t.groundAt(C,w)+b*a,w,T,x*a,x*a*(b>.02?.3:1)),f.bend.set(-Math.sin(l)+c*.12,.15,-Math.cos(l));let E=e.hands[s],D=(s===0?-u:u)*S2(.6,5,r),O=S2(2.5,8.6,r),k=Y(.3,1,O)*Y(1,.7,d);w2(E,n,c*(Y(.265,.25,O)-.055*D*k),Y(-.84,Y(-.5,-.62,d),O)+(.17*D+.06*D*D)*k,Y(0,-.17,O)-.27*D*k,[c*-.12,Y(-1,.35+.5*D,O),Y(-.15,-1,O)],[-c,Y(0,-.25,O),Y(.1,0,O)],Y(.42,.8,O)),E.bend.set(c*.45,-.25,1),T2(E,t)}},e4=(e,t)=>{E2(e,t);let{eye:n}=t,r=Math.sin(t.stride)*S2(.4,1.8,t.speed);e.lean=62*y2,e.turn*=.4;for(let[t,i]of gy.entries()){let a=e.feet[t];a.at.z+=.3,a.at.x+=i*.05,a.bend.set(i*.5,.7,-1);let o=e.hands[t];w2(o,n,i*.27,-.46,-.26-.1*r*i,[i*-.2,-.45,-1],[-i*.3,-1,.2],.35),o.bend.set(i,-.1,.8)}},t4=(e,t)=>{let{eye:n,rise:r,clearance:i,time:a}=t,o=S2(4,-8,r),s=x2((4-r)/12),c=x2((-r-9)/14),l=r<0?1-S2(.05,1.1,i):0;e.lean=Y(Y(12,3,s),9,l)*y2,e.tilt=0,e.turn=(t.lead===1?1:-1)*7*y2*(1-s),e.hipTurn=-e.turn;for(let[r,i]of gy.entries()){let u=r===t.lead,d=e.feet[r],f=i*Y(.09,.12,s),p=u?-.42:.5,m=u?.42:.3,h=u?-.3:.1,g=u?.27:.36,_=Y(Y(p,h,s),u?-.24:.02,l),v=Y(Y(m,g,s),u?.02:.12,l),y=Y(Y(u?8:62,u?2:38,s),u?-8:12,l)*y2;C2(d,f+.02*i*Math.sin(a*5+r)*c,v,_,i*-6*y2,y,.1),d.bend.set(i*.16,.2,-1);let b=e.hands[r],x=+!u,S=Math.sin(a*9+r*2.4)*.035*(.35+c);w2(b,n,i*Y(.3+.06*(1-x),.42,o),Y(Y(-.42,-.31,x),-.3+.1*c,o)+S,Y(Y(-.16,-.4,x),-.33,o),[i*Y(.1,.45,o),Y(.25,.1,o),-1],[-i*Y(.8,.25,o),-1,Y(0,-.25,o)],Y(.5,.16,o)),b.bend.set(i*.9,-.55,.6),T2(b,t)}},n4=(e,t)=>{let{eye:n,time:r}=t,i=Math.atan2(-t.travelX,-t.travelZ),a=Math.min(.8,Math.max(-.8,i)),o=Math.sin(a),s=Math.cos(a),c=(e,t,n,r)=>e.set(t*s-r*o,n,-t*o-r*s),l=Math.sin(r*47)*.004*x2(t.speed/8);e.lean=-50*y2,e.tilt=(t.lead===1?-1:1)*7*y2,e.turn=a*.5,e.hipTurn=a;for(let[r,i]of gy.entries()){let a=r===t.lead,u=e.feet[r];a?(c(u.at,i*.12,.13+l,1.12),u.aim.set(-o*.55+i*.12,.84,-s*.55),u.face.set(-o*.84,-.55,-s*.84),c(u.bend,i*.25,1,.3),u.curl=.1):(c(u.at,i*.02,.115+l,.62),u.aim.set(-o*.8-i*.35,.35,-s*.8),u.face.set(-o*.3,-1,-s*.3),c(u.bend,i*.95,.8,.4),u.curl=0);let d=e.hands[r];a?(w2(d,n,i*.36,-.22,-.42,[i*.35,.3,-1],[-i*.35,-1,-.2],.22),d.bend.set(i,-.6,.3)):(w2(d,n,i*.47,.055-n.y+l,.06,[i*.5,-.25,.75],[i*.1,-1,0],.1),d.bend.set(i*.7,.5,.8))}},r4=(e,t)=>{let{eye:n,wall:r,wallDistance:i,stride:a}=t,o=t.wallX,s=t.wallZ,c=Math.atan2(-o,-s),l=-s*r,u=o*r,d=Math.cos(a+.3),f=Math.min(1,Math.max(-1,c));e.lean=8*y2,e.tilt=r*17*y2,e.turn=f*.4+d*5*y2,e.hipTurn=f-d*9*y2;for(let[t,c]of gy.entries()){let f=c===r,p=e.feet[t],m=(a-t*Math.PI)/(Math.PI*2),h=m-Math.floor(m),g=.27,_,v=0,y;if(h<g){let e=h/g;_=.4-.95*e,y=S2(.4,1,e)*.8}else{let e=(h-g)/.73;_=-.55+.95*e*e*(3-2*e),v=.2*Math.sin(Math.PI*e),y=Y(.8,0,S2(.3,.9,e))+.4*Math.sin(Math.PI*x2(e*1.8))}let b=i-.085-v,x=(f?.34:.14)+.1*_;p.at.set(l*b+o*_,x,u*b+s*_);let S=Math.sin(y),C=Math.cos(y);p.aim.set(o*C+l*S,.3,s*C+u*S),p.face.set(l*C-o*S,-.55,u*C-s*S),p.curl=y*.8,p.bend.set(o-l*.5,.5,s-u*.5);let w=e.hands[t];if(f){let e=i-.022,t=.4+.05*d;w.at.set(l*e+o*t,n.y-.17+.02*d,u*e+s*t),w.aim.set(o*.75,.8,s*.75),w.face.set(l,0,u),w.curl=.07,w.bend.set(-l*.2-o*.5,-1,-u*.2-s*.5)}else w2(w,n,c*.4,-.36+.05*d,-.3-.06*d*c,[c*.4,.2,-1],[-c*.5,-1,0],.4),w.bend.set(c,-.6,.5)}},i4=(e,t)=>{let{eye:n,support:r,grip:i}=t,a=S2(.35,-.55,-i.z);e.lean=Y(36,14,a)*y2,e.tilt=-r*16*y2,e.turn=r*Y(28,-14,a)*y2,e.hipTurn=r*Y(-8,-22,a)*y2;for(let[t,o]of gy.entries()){let s=e.feet[t],c=o!==r,l=-r*(c?.42:.24),u=Y(c?.1:-.18,c?.62:.4,a);s.at.set(l,n.y-Y(c?.86:.98,c?.92:.84,a),-u),s.aim.set(-r*.25,Y(-.25,.25,a),-1),s.face.set(-r*.3,-1,Y(.35,-.25,a)),s.bend.set(-r*.3,1,-.7),s.curl=0;let d=e.hands[t];c?(w2(d,n,o*.34,-.3,-.4,[o*.25,.15,-1],[-o*.4,-1,0],.35),d.bend.set(o,-.5,.5)):(d.at.set(r*.17,i.y+.035,i.z),d.aim.set(r*.45,-.12,-.9),d.face.set(0,-1,.1),d.curl=.06,d.bend.set(r,.1,.45))}},a4=(e,t)=>{let{eye:n,grip:r}=t,i=S2(.4,-.35,-r.z);e.lean=Y(6,34,i)*y2,e.tilt=0,e.turn=0,e.hipTurn=0;for(let[a,o]of gy.entries()){let s=a===t.lead,c=e.feet[a];c.at.set(o*.13,n.y-Y(s?1.05:1.45,s?.95:1.15,i),Y(-.12,s?-.34:.2,i)),c.aim.set(0,s?.1:-.5,-1),c.face.set(0,-1,s?-.1:.5),c.bend.set(o*.3,.6,-1),c.curl=s?0:.4;let l=e.hands[a];l.at.set(o*.21,r.y+.04,r.z),l.aim.set(o*-.12,-.18,-1),l.face.set(0,-1,.15),l.curl=.2,l.bend.set(o*.8,Y(-.6,.5,i),.6)}};function o4(e,{cable:t,swing:n}){return e.set(0,N.zipline.hang-hy,0).addScaledVector(t,my).sub(n)}var s4=(e,t)=>{let{eye:n,time:r,cable:i,swing:a}=t,o=Math.min(.9,Math.max(-.9,Math.atan2(-i.x,-i.z))),s=S2(0,.6,t.cableTime),c=Math.sin(r*1.7)*.03;e.lean=-14*y2*s,e.tilt=Math.sin(r*1.25)*2.5*y2,e.turn=o,e.hipTurn=o*.9+c;let l=Math.sin(e.hipTurn),u=Math.cos(e.hipTurn);for(let[r,o]of gy.entries()){let d=r===0,f=e.feet[r],p=Y(d?.1:-.3,d?.8:.56,s)+c*o,m=o*.12;f.at.set(m*u-p*l,n.y-Y(1.45,d?.52:.64,s)+c*o*.7,-m*l-p*u),f.aim.set(-l*.8,.42,-u*.8),f.face.set(-l*.42,-.9,-u*.42),f.bend.set(o*.25-l*.4,1,-.4*u),f.curl=0;let h=e.hands[r];o4(b2.at,t),b2.at.x+=-i.z*o*.112-i.x*.02,b2.at.y-=py.palm+.004,b2.at.z+=i.x*o*.112-i.z*.02,b2.aim.set(0,1,0),b2.face.copy(i),b2.curl=.93,b2.bend.set(o*.6,-.6,1),w2(h,n,o*.44,-.3,-.06,[o*.35,.5,-.8],[-o*.4,-.6,-.7],.25),h.bend.set(o,-.6,.6);let g=S2(0,.1,(n.x-b2.at.x)*o),_=Math.max(t.free[r],g*S2(.02,.1,a.length()));h.scale(_),h.add(b2,1-_),h.at.z+=.2*Math.sin(Math.PI*_)}},c4=(e,t)=>{for(let[n,r]of gy.entries()){let i=e.hands[n];w2(i,t.eye,r*.24,-.33,-.4,[r*-.1,.45,-1],[-r*.25,-1,-.55],.12),i.bend.set(r,-.45,.7)}},l4=.2,u4=.1,d4=.1,f4=1.45,p4=1.75,m4=.95,h4=new H(.32,.53,-.78).normalize(),g4=.75,_4=class{skeleton;neck=new H;bones=[];bends=new Map;swing=1/0;turn=new es(0,0,0,`YXZ`);pelvis=new H;root=new H;joint=new H;end=new H;along=new H;out=new H;x=new H;y=new H;z=new H;handX=new H;offset=new H;axis=new H;local=new W;constructor(){let e=[];for(let t=0;t<31;t++)this.bones.push(new md),e.push(new W);let t=(t,[n,r,i])=>e[t].makeTranslation(-n,-r,-i);t(J.chest,yy.chest);for(let[e,n]of gy.entries())t(J.forearm+e,yy.elbow),t(J.cuff+e,yy.elbow),t(J.hand+e,yy.wrist),t(J.fingers+e,yy.knuckles),t(J.outerFingers+e,yy.knuckles),t(J.fingertips+e,yy.fingerMiddle),t(J.outerFingertips+e,yy.fingerMiddle),t(J.thumb+e,v4(yy.thumb,n)),t(J.thumbTip+e,v4(yy.thumbMiddle,n)),t(J.shin+e,yy.knee),t(J.foot+e,yy.ankle),t(J.toes+e,yy.ball);this.skeleton=new vd(this.bones,e)}placeHandle(e,t){let{x:n,y:r,z:i}=this,a=this.matrix(J.handle);e?(i.copy(t).negate(),n.set(i.z,0,-i.x).normalize(),r.crossVectors(i,n),a.makeBasis(n,r,i).setPosition(e)):a.makeScale(0,0,0)}reset(){this.bends.clear()}apply(e,t,n,r){let{neck:i,pelvis:a,turn:o,offset:s,root:c}=this;this.swing=r,i.set(t.x,t.y-l4,t.z+u4+d4*n);let l=this.matrix(J.chest);l.makeRotationFromEuler(o.set(-e.lean,e.turn,e.tilt)),l.setPosition(s.set(0,-py.spine/2,0).applyMatrix4(l).add(i));let u=this.matrix(J.pelvis);u.makeRotationFromEuler(o.set(-e.lean*.8,(e.turn+e.hipTurn)/2,e.tilt*.9)),a.set(0,-py.spine,0).applyMatrix4(u).add(i),u.makeRotationFromEuler(o.set(-e.lean*.6,e.hipTurn,e.tilt*.7)),u.setPosition(a);for(let[t,n]of gy.entries()){let r=e.hands[t];c.set(n*py.shoulder,py.spine/2-.05,.01).applyMatrix4(l),s.subVectors(r.at,c);let i=Math.max(0,s.length()-.4);c.addScaledVector(s.normalize(),Math.min(.07,i*.5)),this.reach(J.upperArm+t,J.forearm+t,r,py.upperArm,py.forearm,1),this.poseHand(t,n,r);let a=e.feet[t];c.set(n*py.hip,-.03,0).applyMatrix4(u),this.reach(J.thigh+t,J.shin+t,a,py.thigh,py.shin,-1),this.poseFoot(t,a)}}reach(e,t,n,r,i,a){let{root:o,joint:s,end:c,along:l,out:u,x:d,y:f,z:p}=this;l.subVectors(n.at,o);let m=(r+i)*.998,h=Math.abs(r-i)+.12,g=Math.min(m,Math.max(h,l.length()));l.normalize(),u.copy(n.bend).addScaledVector(l,-n.bend.dot(l)),u.lengthSq()<1e-6&&u.set(0,0,a).addScaledVector(l,-a*l.z),u.normalize(),this.easeBend(e);let _=(r*r-i*i+g*g)/(2*g),v=Math.sqrt(Math.max(0,r*r-_*_));s.copy(o).addScaledVector(l,_).addScaledVector(u,v),c.copy(o).addScaledVector(l,g),d.crossVectors(u,l).multiplyScalar(a).normalize(),f.subVectors(o,s).normalize(),p.crossVectors(d,f),this.matrix(e).makeBasis(d,f,p).setPosition(o),f.subVectors(s,c).normalize(),p.crossVectors(d,f),this.matrix(t).makeBasis(d,f,p).setPosition(s)}easeBend(e){let{along:t,out:n,axis:r}=this,i=this.bends.get(e);if(!i)i=new H,this.bends.set(e,i);else{i.addScaledVector(t,-i.dot(t)).normalize(),r.crossVectors(t,i);let e=Math.atan2(n.dot(r),n.dot(i));if(Math.abs(e)>this.swing){let t=Math.sign(e)*this.swing;n.copy(i).multiplyScalar(Math.cos(t)).addScaledVector(r,Math.sin(t))}}i.copy(n)}poseHand(e,t,n){let{joint:r,end:i,x:a,y:o,z:s,handX:c,out:l,along:u,axis:d,local:f}=this;u.copy(n.aim).negate().normalize(),l.copy(n.face).negate(),c.crossVectors(u,l).normalize(),l.crossVectors(c,u);let p=this.matrix(J.hand+e).makeBasis(c,u,l).setPosition(i),m=Math.atan2(-c.dot(s),c.dot(a))*g4,h=Math.cos(m),g=Math.sin(m);c.copy(a).multiplyScalar(h).addScaledVector(s,-g),l.copy(s).multiplyScalar(h).addScaledVector(a,g),this.matrix(J.cuff+e).makeBasis(c,o,l).setPosition(r);let _=Math.min(1,Math.max(0,n.curl)),v=Math.min(1,_*1.15+.06);this.bendJoint(J.fingers+e,p,yy.wrist,yy.knuckles,f.makeRotationX(_*f4)),this.bendJoint(J.fingertips+e,this.matrix(J.fingers+e),yy.knuckles,yy.fingerMiddle,f.makeRotationX(_*p4)),this.bendJoint(J.outerFingers+e,p,yy.wrist,yy.knuckles,f.makeRotationX(v*f4)),this.bendJoint(J.outerFingertips+e,this.matrix(J.outerFingers+e),yy.knuckles,yy.fingerMiddle,f.makeRotationX(v*p4)),d.copy(h4),t<0&&d.set(d.x,-d.y,-d.z);let y=v4(yy.thumb,t),b=v4(yy.thumbMiddle,t);this.bendJoint(J.thumb+e,p,yy.wrist,y,f.makeRotationAxis(d,_*m4)),this.bendJoint(J.thumbTip+e,this.matrix(J.thumb+e),y,b,f.makeRotationAxis(d,_*m4))}poseFoot(e,t){let{end:n,x:r,y:i,z:a,local:o}=this;a.copy(t.aim).negate().normalize(),i.copy(t.face).negate(),r.crossVectors(i,a).normalize(),i.crossVectors(a,r);let s=this.matrix(J.foot+e).makeBasis(r,i,a).setPosition(n);this.bendJoint(J.toes+e,s,yy.ankle,yy.ball,o.makeRotationX(t.curl))}bendJoint(e,t,n,r,i){i.setPosition(r[0]-n[0],r[1]-n[1],r[2]-n[2]),this.matrix(e).multiplyMatrices(t,i)}matrix(e){return this.bones[e].matrixWorld}};function v4([e,t,n],r){return[e*r,t,n]}var y4=1.3,b4={ground:{pose:E2,pace:24},crouch:{pose:e4,pace:22},air:{pose:t4,pace:18},slide:{pose:n4,pace:26},wallrun:{pose:r4,pace:26},vault:{pose:i4,pace:38},mantle:{pose:a4,pace:38},zipline:{pose:s4,pace:20}},x4=Object.keys(b4),S4=13,C4=Math.sin(.3),w4=Math.sin(.17),T4=new H(0,1,0),E4=.2,e3=.4,t3=class{object=new bs;rig=new _4;head;neck;weights;mixed=new v2;single=new v2;brace=new v2;braceTime=1/0;braceStrength=0;script=null;holding=[!0,!0];grip=new H;crossbar=new H;along=new H;frame={x:0,y:0,z:0,sin:0,cos:1};motion={eye:new H(0,N.body.eyeStand,0),pitch:0,speed:0,travelX:0,travelZ:-1,rise:0,clearance:0,stride:0,time:0,lead:1,support:1,grip:new H,wall:1,wallX:0,wallZ:-1,wallDistance:N.body.radius,cableTime:0,cable:new H(0,0,-1),swing:new H,free:[0,0],groundAt:()=>0};constructor(){this.weights=Object.fromEntries(x4.map(e=>[e,{lead:0,value:0}])),this.reset();let e=new pd(c2(),n3());e.bindMode=xt,e.bind(this.rig.skeleton,new W),e.frustumCulled=!1,e.castShadow=!0,e.receiveShadow=!0;let t=new uu({colorWrite:!1,depthWrite:!1});this.head=new td(new gf(1,14,10),t),this.head.scale.set(.085,.12,.105),this.head.castShadow=!0,this.neck=new td(new mf(.05,.055,1,10),t),this.neck.castShadow=!0,this.object.add(e,this.head,this.neck)}handle(e){switch(e.type){case`land`:this.startBrace(e.hard?1:S2(11,24,e.impact)*.7);break;case`bump`:this.startBrace(Math.min(1,e.impact/8));break;case`vault`:case`mantle`:this.motion.support=e.side;break;case`ziplineStart`:this.motion.cableTime=0}}reset(){for(let e of x4){let t=+(e===`ground`);Object.assign(this.weights[e],{lead:t,value:t})}this.rig.reset(),this.braceTime=1/0,this.script=null,this.motion.travelX=0,this.motion.travelZ=-1}update(e){let{rig:t,mixed:n,object:r}=this;this.follow(e),this.blend(e.body.mode,e.dt),this.addBrace(e.dt);let{eye:i,pitch:a,cable:o}=this.motion;t.apply(n,i,S2(.3,1.3,-a),S4*e.dt);let s=e.body.mode===`zipline`;t.placeHandle(s?o4(this.crossbar,this.motion):null,o),this.placeHead(i),r.position.set(e.x,e.y,e.z),r.rotation.y=e.yaw}placeHead(e){let{head:t,neck:n,rig:r,along:i}=this;t.position.set(e.x,e.y+.03,e.z+.08),i.subVectors(t.position,r.neck),n.position.addVectors(t.position,r.neck).multiplyScalar(.5),n.scale.y=i.length(),n.quaternion.setFromUnitVectors(T4,i.normalize())}follow({dt:e,body:t,camera:n,x:r,y:i,z:a,stride:o,yaw:s,pitch:c,clearance:l}){let{motion:u,frame:d}=this,f=Math.sin(s),p=Math.cos(s);if(Object.assign(d,{x:r,y:i,z:a,sin:f,cos:p}),this.toLocal(u.eye.copy(n.position)),u.pitch=c,u.speed=t.speed,u.stride=o,u.time+=e,u.cableTime+=e,u.speed>.4&&(u.travelX=(t.vx*p-t.vz*f)/u.speed,u.travelZ=(t.vx*f+t.vz*p)/u.speed),t.mode===`air`)u.rise=t.vy,u.clearance=l;else if(t.mode===`wallrun`)u.wall=t.wallSide===-1?-1:1,u.wallX=t.wallTx*p-t.wallTz*f,u.wallZ=t.wallTx*f+t.wallTz*p,u.wallDistance=t.wallDistance;else if(t.mode===`zipline`){let{swing:n}=t;u.cable.set(t.vx*p-t.vz*f,t.vy,t.vx*f+t.vz*p).normalize(),u.swing.set(n.x*p-n.z*f,n.y,n.x*f+n.z*p),this.holdOn(e)}t.script&&t.script!==this.script&&this.grip.set(t.script.gripX,t.script.gripY,t.script.gripZ),this.script=t.script,this.toLocal(u.grip.copy(this.grip)),this.weights.air.value+this.weights.slide.value>.25||(u.lead=+(Math.floor(o/Math.PI)%2==0));let{ground:m}=t;u.groundAt=(e,t)=>{if(m?.shape!==`ramp`)return 0;let n=m.topAt(r+e*p+t*f,a-e*f+t*p)-i;return Math.min(.45,Math.max(-.45,n))}}holdOn(e){let{cable:t,free:n}=this.motion,r=t.x/(Math.hypot(t.x,t.z)||1);for(let[t,i]of gy.entries()){let a=-i*r;a>C4?this.holding[t]=!1:a<w4&&(this.holding[t]=!0),n[t]+=(+!this.holding[t]-n[t])*(1-Math.exp(-13*e))}}toLocal(e){let{x:t,y:n,z:r,sin:i,cos:a}=this.frame,o=e.x-t,s=e.z-r;e.set(o*a-s*i,e.y-n,o*i+s*a)}blend(e,t){let{weights:n,mixed:r,single:i,motion:a}=this,o=1-Math.exp(-b4[e].pace*t),s=0;for(let t of x4){let r=n[t];r.lead+=(+(t===e)-r.lead)*o,r.value+=(r.lead-r.value)*o,t!==e&&r.value<.003&&(r.value=0),s+=r.value}r.clear();for(let e of x4){let t=n[e].value/s;t!==0&&(i.clear(),b4[e].pose(i,a),r.add(i,t))}}startBrace(e){e<.05||(this.braceTime=0,this.braceStrength=e)}addBrace(e){if(this.braceTime+=e,this.braceTime>.6)return;let t=this.braceStrength*S2(0,.08,this.braceTime)*(1-S2(.16,.55,this.braceTime));this.brace.clear(),c4(this.brace,this.motion);for(let[e,n]of this.mixed.hands.entries())n.scale(1-t),n.add(this.brace.hands[e],t)}};function n3(){let e=new ep({vertexColors:!0,roughness:.85});return e.onBeforeCompile=e=>{let{x:t,y:n,z:r}=uy.clone().multiplyScalar(y4);e.vertexShader=e.vertexShader.replace(`#include <project_vertex>`,`
      #include <project_vertex>
      float eyeDistance = max( length( mvPosition.xyz ), 0.001 );
      if ( eyeDistance < ${e3.toFixed(2)} ) {
        mvPosition.xyz *= mix( ${E4.toFixed(2)}, ${e3.toFixed(2)}, eyeDistance / ${e3.toFixed(2)} ) / eyeDistance;
        gl_Position = projectionMatrix * mvPosition;
      }
    `).replace(`#include <shadowmap_vertex>`,`
      #include <shadowmap_vertex>
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[ 0 ] = directionalShadowMatrix[ 0 ] * ( worldPosition + vec4( ${t.toFixed(4)}, ${n.toFixed(4)}, ${r.toFixed(4)}, 0.0 ) );
      #endif
    `)},e}var X={plain:0,roof:1,ribbon:2,punched:3,curtain:4,ribbed:5,louver:6,skylight:7,chevron:8,panel:9,fan:10,street:11,parapet:12},r3=class{position=[];normal=[];uv=[];color=[];surface=[];face=[];index=[]},i3=class{chunkSize;chunks=new Map;tint=new G;constructor(e=60){this.chunkSize=e}face(e,t,n,r=[0,0]){let[i,a,o,s]=e,c=o[0]-i[0],l=o[1]-i[1],u=o[2]-i[2],d=s[0]-a[0],f=s[1]-a[1],p=s[2]-a[2],m=l*p-u*f,h=u*d-c*p,g=c*f-l*d,_=Math.hypot(m,h,g)||1;m/=_,h/=_,g/=_;let v=this.chunkAt((i[0]+o[0])/2,(i[2]+o[2])/2),[y,b]=t,x=v.position.length/3;this.vertex(v,i,m,h,g,0,r[0],y,b,n),this.vertex(v,a,m,h,g,0,b,y,b,n),this.vertex(v,o,m,h,g,y,b,y,b,n),this.vertex(v,s,m,h,g,y,r[1],y,b,n),v.index.push(x,x+1,x+2,x,x+2,x+3)}box(e,t){this.prism(e,e.y1,t)}ramp(e,t,n){this.prism(e,t,n)}prism(e,t,n){let{x:r,z:i,w:a,d:o,y0:s,y1:c}=e,l=Math.cos(e.yaw??0),u=Math.sin(e.yaw??0),d=(e,t,n)=>[r+e*l+n*u,t,i-e*u+n*l],f=a/2,p=o/2,m=Math.min(n.bevel??0,a/3,o/3,Math.max(0,t-s)/2),h=c-m,g=t-m,{side:_}=n;h>s&&this.face([d(f,h,-p),d(f,s,-p),d(-f,s,-p),d(-f,h,-p)],[a,h-s],n.front??_),g>s&&this.face([d(-f,g,p),d(-f,s,p),d(f,s,p),d(f,g,p)],[a,g-s],n.back??_),this.face([d(-f,h,-p),d(-f,s,-p),d(-f,s,p),d(-f,g,p)],[o,h-s],n.left??_,[0,h-g]),this.face([d(f,g,p),d(f,s,p),d(f,s,-p),d(f,h,-p)],[o,h-s],n.right??_,[h-g,0]);let v=n.top??_,y=f-m,b=p-m,x=Math.hypot(o-2*m,c-t);if(this.face([d(-y,c,-b),d(-y,t,b),d(y,t,b),d(y,c,-b)],[a-2*m,x],v),m>0){let e={color:v.color},n=m*Math.SQRT2;this.face([d(y,c,-b),d(f,h,-p),d(-f,h,-p),d(-y,c,-b)],[a,n],e),this.face([d(-y,t,b),d(-f,g,p),d(f,g,p),d(y,t,b)],[a,n],e),this.face([d(-y,c,-b),d(-f,h,-p),d(-f,g,p),d(-y,t,b)],[o,n],e),this.face([d(y,t,b),d(f,g,p),d(f,h,-p),d(y,c,-b)],[o,n],e)}if(n.bottom){let e=n.bottom===!0?_:n.bottom;this.face([d(-f,s,p),d(-f,s,-p),d(f,s,-p),d(f,s,p)],[a,o],e)}}cylinder(e,t,n,r,i,a,o={}){this.tube([e,r,t],[e,i,t],n,o.topRadius??n,a,o.sides??14,o.cap)}beam(e,t,n,r,i=7,a=!1){this.tube(e,t,n,n,r,i,a)}taper(e,t,n,r,i,a=16,o){this.tube(e,t,n,r,i,a,o)}tube(e,t,n,r,i,a,o){let s=t[0]-e[0],c=t[1]-e[1],l=t[2]-e[2],u=Math.hypot(s,c,l);if(u<1e-6)return;let d=s/u,f=c/u,p=l/u,m=Math.abs(f)>.9?[1,0,0]:[0,1,0],h=m[1]*p-m[2]*f,g=m[2]*d-m[0]*p,_=m[0]*f-m[1]*d,v=Math.hypot(h,g,_);h/=v,g/=v,_/=v;let y=f*_-p*g,b=p*h-d*_,x=d*g-f*h,S=Math.max(1,Math.ceil(u/this.chunkSize)),C=Math.PI*2*Math.max(n,r);for(let t=0;t<S;t++){let o=t/S,d=(t+1)/S,f=(o+d)/2,p=this.chunkAt(e[0]+s*f,e[2]+l*f),m=p.position.length/3;for(let t=0;t<=a;t++){let f=t/a*Math.PI*2,m=Math.cos(f),v=Math.sin(f),S=h*m+y*v,w=g*m+b*v,T=_*m+x*v;for(let f of[d,o]){let o=n+(r-n)*f,d=[e[0]+s*f+S*o,e[1]+c*f+w*o,e[2]+l*f+T*o];this.vertex(p,d,S,w,T,t/a*C,(1-f)*u,C,u,i)}}for(let e=0;e<a;e++){let t=m+e*2;p.index.push(t,t+1,t+2,t+1,t+3,t+2)}}if(o===!1)return;let w=o??i;for(let i of[0,1]){let o=i?r:n,s=i?1:-1,c=i?t:e,l=this.chunkAt(c[0],c[2]),u=l.position.length/3;this.vertex(l,c,d*s,f*s,p*s,o,o,o*2,o*2,w);for(let e=0;e<=a;e++){let t=e/a*Math.PI*2,n=Math.cos(t)*o,r=Math.sin(t)*o,i=[c[0]+h*n+y*r,c[1]+g*n+b*r,c[2]+_*n+x*r];this.vertex(l,i,d*s,f*s,p*s,o+n,o+r,o*2,o*2,w)}for(let e=0;e<a;e++)i?l.index.push(u,u+1+e,u+2+e):l.index.push(u,u+2+e,u+1+e)}}build(){let e=[];for(let t of this.chunks.values()){let n=new Tl;n.setAttribute(`position`,new dl(t.position,3)),n.setAttribute(`normal`,new dl(t.normal,3)),n.setAttribute(`uv`,new dl(t.uv,2)),n.setAttribute(`color`,new dl(t.color,3)),n.setAttribute(`aSurface`,new dl(t.surface,4)),n.setAttribute(`aFace`,new dl(t.face,2)),n.setIndex(t.index),n.computeBoundingSphere(),e.push(n)}return this.chunks.clear(),e}chunkAt(e,t){let n=`${Math.floor(e/this.chunkSize)},${Math.floor(t/this.chunkSize)}`,r=this.chunks.get(n);return r||(r=new r3,this.chunks.set(n,r)),r}vertex(e,t,n,r,i,a,o,s,c,l){this.tint.setHex(l.color),e.position.push(t[0],t[1],t[2]),e.normal.push(n,r,i),e.uv.push(a,o),e.color.push(this.tint.r,this.tint.g,this.tint.b),e.surface.push(l.pattern??X.plain,l.a??0,l.b??0,l.seed??0),e.face.push(s,c)}},Z={white:0xf3f5f7,chalk:0xe4e8ec,mist:0xc6ced6,steel:9937838,slate:5661551,ink:1910319,glass:2050667,red:0xe3121a,deepRed:0xa80d14,orange:0xf2851c,yellow:0xf3b52a,blue:2061521},Q={roof:{color:Z.white,pattern:X.roof,a:2.4,b:7.2},walkway:{color:0xc3cbd3,pattern:X.panel,a:.8,b:.8,seed:9},coping:{color:Z.chalk},wall:{color:Z.white,pattern:X.panel,a:3.2,b:2.8},plaster:{color:Z.white},parapet:{color:Z.white,pattern:X.parapet,a:3},metal:{color:Z.mist},darkMetal:{color:Z.slate},ink:{color:Z.ink},ribbed:{color:Z.chalk,pattern:X.ribbed,a:.28},louver:{color:Z.steel,pattern:X.louver,a:.13},fan:{color:Z.steel,pattern:X.fan},skylight:{color:Z.ink,pattern:X.skylight,a:.9},red:{color:Z.red},redLouver:{color:Z.red,pattern:X.louver,a:.13},redChevron:{color:Z.red,pattern:X.chevron,a:1.5,b:0}},a3=class{id;shape;x;z;hx;hz;bottom;top;topLow;cos;sin;surface;wallRun;vault;mantle;launch;minX;maxX;minZ;maxZ;visit=0;constructor(e,t,n,r,i,a,o,s,c,l){this.id=e,this.shape=t,this.x=n,this.z=r,this.hx=i,this.hz=a,this.bottom=o,this.top=s,this.topLow=c;let u=l.yaw??0;this.cos=Math.cos(u),this.sin=Math.sin(u),this.surface=l.surface??`concrete`,this.wallRun=l.wallRun??(t===`box`&&s-o>=2),this.vault=l.vault??t===`box`,this.mantle=l.mantle??t===`box`,this.launch=l.launch??null;let d=t===`cylinder`?i:Math.abs(this.cos)*i+Math.abs(this.sin)*a,f=t===`cylinder`?i:Math.abs(this.sin)*i+Math.abs(this.cos)*a;this.minX=n-d,this.maxX=n+d,this.minZ=r-f,this.maxZ=r+f}localX(e,t){return(e-this.x)*this.cos-(t-this.z)*this.sin}localZ(e,t){return(e-this.x)*this.sin+(t-this.z)*this.cos}topAt(e,t){if(this.shape!==`ramp`)return this.top;let n=(this.hz-this.localZ(e,t))/(2*this.hz);return this.topLow+(this.top-this.topLow)*Math.min(1,Math.max(0,n))}footprintDistanceSq(e,t){if(this.shape===`cylinder`){let n=Math.max(0,Math.hypot(e-this.x,t-this.z)-this.hx);return n*n}let n=Math.max(0,Math.abs(this.localX(e,t))-this.hx),r=Math.max(0,Math.abs(this.localZ(e,t))-this.hz);return n*n+r*r}},o3=8,s3=1e-5,c3=class{solids=[];cells=new Map;scratch=[];visitStamp=0;addBox(e,t,n,r,i,a,o={}){return this.add(new a3(this.solids.length,`box`,e,t,n/2,r/2,i,a,a,o))}addCylinder(e,t,n,r,i,a={}){return this.add(new a3(this.solids.length,`cylinder`,e,t,n,n,r,i,i,a))}addRamp(e,t,n,r,i,a,o,s={}){return this.add(new a3(this.solids.length,`ramp`,e,t,n/2,r/2,i,o,a,s))}add(e){this.solids.push(e);let t=Math.floor(e.maxX/o3),n=Math.floor(e.maxZ/o3);for(let r=Math.floor(e.minX/o3);r<=t;r++)for(let t=Math.floor(e.minZ/o3);t<=n;t++){let n=l3(r,t),i=this.cells.get(n);i?i.push(e):this.cells.set(n,[e])}return e}near(e,t,n,r=this.scratch){r.length=0;let i=++this.visitStamp,a=Math.floor((e+n)/o3),o=Math.floor((t+n)/o3);for(let s=Math.floor((e-n)/o3);s<=a;s++)for(let a=Math.floor((t-n)/o3);a<=o;a++){let o=this.cells.get(l3(s,a));if(o)for(let a of o)a.visit!==i&&(a.visit=i,a.maxX<e-n||a.minX>e+n||a.maxZ<t-n||a.minZ>t+n||r.push(a))}return r}ground(e,t,n,r,i,a){let o=null,s=r-s3,c=n*n;for(let r of this.near(e,t,n)){if(a&&r.shape!==a||r.footprintDistanceSq(e,t)>=c)continue;let n=r.topAt(e,t);n<=i+s3&&n>s&&(s=n,o=r)}return o?{solid:o,height:s}:null}ceiling(e,t,n,r){let i=1/0,a=n*n;for(let o of this.near(e,t,n))o.bottom<r-s3||o.bottom>=i||o.footprintDistanceSq(e,t)<a&&(i=o.bottom);return i}isFree(e,t,n,r,i){let a=r*r;for(let o of this.near(e,n,r))if(!(o.bottom>=t+i-s3)&&!(o.footprintDistanceSq(e,n)>=a)&&o.topAt(e,n)>t+s3)return!1;return!0}walls(e,t,n,r,i,a){a.length=0;for(let o of this.near(e,t,n)){if(o.shape!==`box`||o.bottom>r||o.top<i)continue;let s=o.localX(e,t),c=o.localZ(e,t),l=Math.abs(s)-o.hx,u=Math.abs(c)-o.hz,d=0,f=0,p,m;if(l>=u&&l>-.05&&u<=0)d=Math.sign(s)||1,p=l,m=d>0?0:1;else if(u>-.05&&l<=0)f=Math.sign(c)||1,p=u,m=f>0?2:3;else continue;p>n||a.push({solid:o,nx:d*o.cos+f*o.sin,nz:-d*o.sin+f*o.cos,distance:p,key:o.id*4+m})}return a.sort((e,t)=>e.distance-t.distance)}};function l3(e,t){return(e+4096)*8192+(t+4096)}var u3=class{ax;ay;az;bx;by;bz;length;dx;dy;dz;constructor(e,t,n,r,i,a){this.ax=e,this.ay=t,this.az=n,this.bx=r,this.by=i,this.bz=a,this.length=Math.hypot(r-e,i-t,a-n),this.dx=(r-e)/this.length,this.dy=(i-t)/this.length,this.dz=(a-n)/this.length}closest(e,t,n){let r=(e-this.ax)*this.dx+(t-this.ay)*this.dy+(n-this.az)*this.dz;return Math.min(this.length,Math.max(0,r))}gapAt(e,t,n,r){return Math.hypot(this.ax+this.dx*e-t,this.ay+this.dy*e-n,this.az+this.dz*e-r)}},d3=class{kit;shadowKit=new i3(200);wires=new i3(200);collision=new c3;ziplines=[];signs=[];flags=[];footprints=[];constructor(e=new i3){this.kit=e}},f3=30,p3=.95,m3=.32,h3=.13,g3=class e{site;originX;originZ;yaw;cos;sin;constructor(e,t,n,r){this.site=e,this.originX=t,this.originZ=n,this.yaw=r,this.cos=Math.cos(r),this.sin=Math.sin(r)}at(e,t){return{x:this.originX+e*this.cos-t*this.sin,z:this.originZ-e*this.sin-t*this.cos}}point(e,t,n){let{x:r,z:i}=this.at(e,n);return[r,t,i]}block(e){let{x:t,z:n}=this.at((e.r[0]+e.r[1])/2,(e.f[0]+e.f[1])/2),r=e.r[1]-e.r[0],i=e.f[1]-e.f[0];return this.site.kit.box({x:t,z:n,w:r,d:i,y0:e.y[0],y1:e.y[1],yaw:this.yaw},e.finish),e.solid===!1?null:this.site.collision.addBox(t,n,r,i,e.y[0],e.y[1],{yaw:this.yaw,...e.solid})}collider(e,t,n,r={}){let{x:i,z:a}=this.at((e[0]+e[1])/2,(t[0]+t[1])/2);return this.site.collision.addBox(i,a,e[1]-e[0],t[1]-t[0],n[0],n[1],{yaw:this.yaw,...r})}within(t,n,r){let{x:i,z:a}=this.at(t,n);return new e(this.site,i,a,this.yaw+r)}ramp(e,t,n,r,i,a,o={}){let{x:s,z:c}=this.at((e[0]+e[1])/2,(t[0]+t[1])/2),l=e[1]-e[0],u=t[1]-t[0],d=i>=r?this.yaw:this.yaw+Math.PI,f=Math.max(r,i),p=Math.min(r,i);return this.site.kit.ramp({x:s,z:c,w:l,d:u,y0:n,y1:f,yaw:d},p,a),this.site.collision.addRamp(s,c,l,u,n,p,f,{yaw:d,...o})}beam(e,t,n,r,i=7){let a=this.point(...e),o=this.point(...t);this.site.kit.beam(a,o,n,r,i),n<h3&&this.site.shadowKit.beam(a,o,h3,r,4)}taper(e,t,n,r,i,a){this.site.kit.taper(this.point(...e),this.point(...t),n,r,i,16,a)}cylinder(e,t,n,r,i,a={}){let{x:o,z:s}=this.at(e,t);this.site.kit.cylinder(o,s,n,r[0],r[1],i,a),a.solid!==!1&&this.site.collision.addCylinder(o,s,Math.max(n,a.topRadius??0),r[0],r[1],a.solid??{})}building(e){let{r:t,f:n,top:r}=e,i=e.base??-96,{x:a,z:o}=this.at((t[0]+t[1])/2,(n[0]+n[1])/2),s=t[1]-t[0],c=n[1]-n[0],l=.9;this.site.kit.box({x:a,z:o,w:s,d:c,y0:i,y1:r-l,yaw:this.yaw},{side:e.facade,front:v3(e.facade,s),back:v3(e.facade,s),left:v3(e.facade,c),right:v3(e.facade,c),top:Q.plaster}),this.site.kit.box({x:a,z:o,w:s+.24,d:c+.24,y0:r-l,y1:r,yaw:this.yaw},{side:Q.plaster,top:e.roof??Q.roof,bottom:!0}),this.site.collision.addBox(a,o,s,c,r-f3,r,{yaw:this.yaw}),this.registerFootprint(t,n);let u={front:`wall`,back:`wall`,left:`wall`,right:`wall`,...e.edges},d=m3,f=[t[0]+d,t[1]-d];for(let i of _3(n,e.gaps?.left))this.edge(u.left,[t[0],t[0]+d],i,r);for(let i of _3(n,e.gaps?.right))this.edge(u.right,[t[1]-d,t[1]],i,r);for(let t of _3(f,e.gaps?.front))this.edge(u.front,t,[n[1]-d,n[1]],r);for(let t of _3(f,e.gaps?.back))this.edge(u.back,t,[n[0],n[0]+d],r)}edge(e,t,n,r){if(e===`open`)return;if(e===`rail`){let e=n[1]-n[0]>t[1]-t[0],i=(t[0]+t[1])/2,a=(n[0]+n[1])/2;e?this.railing([i,n[0]],[i,n[1]],r):this.railing([t[0],a],[t[1],a],r);return}let i=e===`lip`?.14:p3;this.block({r:t,f:n,y:[r,r+i],finish:{side:e===`lip`?Q.plaster:Q.parapet,top:Q.coping,bevel:.03},solid:{wallRun:!1}})}railing(e,t,n,r=Z.chalk,i=1.05){let a=Math.hypot(t[0]-e[0],t[1]-e[1]),o=Math.max(1,Math.round(a/1.9)),s={color:r};for(let r=0;r<=o;r++){let a=r/o,c=e[0]+(t[0]-e[0])*a,l=e[1]+(t[1]-e[1])*a;this.beam([c,n,l],[c,n+i,l],.032,s,6)}for(let r of[i,i*.52])this.beam([e[0],n+r,e[1]],[t[0],n+r,t[1]],r===i?.036:.024,s,6);let c=.05;this.within(e[0],e[1],Math.atan2(e[0]-t[0],t[1]-e[1])).collider([-.05,c],[-.05,a+c],[n,n+i],{surface:`metal`,wallRun:!1,mantle:!1})}marking(e,t,n,r){let i=n+.012;this.site.kit.face([this.point(e[0],i,t[1]),this.point(e[0],i,t[0]),this.point(e[1],i,t[0]),this.point(e[1],i,t[1])],[e[1]-e[0],t[1]-t[0]],r)}sign(e,t,n,r,i,a,o){let{x:s,z:c}=this.at(e,n);this.site.signs.push({x:s,y:t,z:c,yaw:this.yaw+r,width:i,height:a,art:o})}flag(e,t,n,r,i=Z.red,a=1.3){let{x:o,z:s}=this.at(e,t);this.beam([e,n,t],[e,n+r,t],.035,Q.metal,6),this.site.flags.push({x:o,y:n+r-a*.36,z:s,yaw:this.yaw,size:a,color:i})}zipline(e,t){let n=this.point(...e),r=t.section.point(...t.at),i=new u3(n[0],n[1],n[2],r[0],r[1],r[2]);return this.site.ziplines.push(i),this.site.wires.beam(n,r,.035,Q.red,6),i}registerFootprint(e,t){let n=[this.at(e[0],t[0]),this.at(e[1],t[0]),this.at(e[0],t[1]),this.at(e[1],t[1])];this.site.footprints.push({minX:Math.min(...n.map(e=>e.x)),maxX:Math.max(...n.map(e=>e.x)),minZ:Math.min(...n.map(e=>e.z)),maxZ:Math.max(...n.map(e=>e.z))})}};function _3(e,t){return t?[[e[0],t[0]],[t[1],e[1]]].filter(([e,t])=>t-e>.05):[e]}function v3(e,t){return e.pattern!==X.ribbon&&e.pattern!==X.punched&&e.pattern!==X.curtain&&e.pattern!==X.panel||!e.a?e:{...e,a:t/Math.max(1,Math.round(t/e.a))}}var y3=(e,t,n,r)=>({x0:e,x1:t,z0:n,z1:r}),b3=({x0:e,x1:t})=>t-e,x3=({z0:e,z1:t})=>t-e,S3=({x0:e,x1:t})=>(e+t)/2,C3=({z0:e,z1:t})=>(e+t)/2;function w3(e,t,n=t){return{x0:e.x0+t,x1:e.x1-t,z0:e.z0+n,z1:e.z1-n}}function T3(e,t,n,r){return{x0:e-n/2,x1:e+n/2,z0:t-r/2,z1:t+r/2}}function E3(e,t){let n=Math.max(0,e.x0-t.x1,t.x0-e.x1),r=Math.max(0,e.z0-t.z1,t.z0-e.z1);return Math.hypot(n,r)}function e6(e,t,n=0){return e.x0<t.x1+n&&e.x1>t.x0-n&&e.z0<t.z1+n&&e.z1>t.z0-n}var t6=3.8,n6=.34,r6={color:0xb9c2ca},i6={color:Z.orange},a6={color:Z.yellow};function o6(e,t,n,r){let{kit:i}=e,a=s6(w3(t,.7));for(let e=1;e<=r;e++){let r=n+t6*e;for(let{x:e,z:t}of a)i.box({x:e,z:t,w:.55,d:.55,y0:r-t6,y1:r-n6},{side:r6});i.box({x:S3(t),z:C3(t),w:b3(t),d:x3(t),y0:r-n6,y1:r},{side:Q.plaster,top:r6,bottom:r6})}let o=n+t6*r,s=T3(S3(t),C3(t),b3(t)*.3,x3(t)*.26);e.block(s,n,o+t6,r6),e.walls(t,o,o+1.1,i6);let c=w3(t,.06);return e.east(c.x0,c.z0,c.z1,o,o+1.1,i6),e.west(c.x1,c.z0,c.z1,o,o+1.1,i6),e.south(c.z0,c.x0,c.x1,o,o+1.1,i6),e.north(c.z1,c.x0,c.x1,o,o+1.1,i6),o}function s6(e){let t=Math.max(1,Math.round(b3(e)/6.4)),n=Math.max(1,Math.round(x3(e)/6.4)),r=[];for(let i=0;i<=t;i++)for(let a=0;a<=n;a++)i>0&&i<t&&a>0&&a<n||r.push({x:e.x0+b3(e)*i/t,z:e.z0+x3(e)*a/n});return r}function c6(e,t,n,r,{height:i,reach:a,bearing:o}){let s=o*Math.PI/180,c={x:Math.sin(s),z:-Math.cos(s)},l=([e,i,a])=>[t+c.x*e-c.z*a,r+i,n+c.z*e+c.x*a],u=(t,n,r,i=a6)=>e.beam(l(t),l(n),r,i,4),d=.95,f=[[-.95,-.95],[d,-.95],[d,d],[-.95,d]],p=Math.round(i/2.6);for(let[e,[t,n]]of f.entries()){let[r,a]=f[(e+1)%4];u([t,0,n],[t,i,n],.13);for(let o=0;o<p;o++){let s=i*o/p,c=i*(o+1)/p,l=(o+e)%2==0;u([l?t:r,s,l?n:a],[l?r:t,c,l?a:n],.075)}}let[m,,h]=l([1.2,0,1.75]),g=r+i;e.cylinder(t,n,1.35,g,g+.7,Q.darkMetal,{sides:10}),e.box({x:m,z:h,w:1.7,d:2.4,y0:g-.4,y1:g+1.9,yaw:-s},{side:Q.ink,top:Q.plaster,bottom:Q.plaster});let _=i+.9,v=[-.6,_+7.2,0];for(let e of[-.95,d])u([d,_,e],v,.11),u([-1.6,_,e],v,.11);let y=2.5,b=Math.round(a/y),x=b*y;for(let e of[-.75,.75])u([0,_,e],[x,_,e],.1);u([1.2,_+1.5,0],[x-1.2,_+1.5,0],.11);for(let e=0;e<b;e++){let t=e*y,n=[t+y/2,_+1.5,0];for(let e of[-.75,.75])u([t,_,e],n,.06),u(n,[t+y,_,e],.06)}for(let e of[.38,.8])u(v,[x*e,_+1.5,0],.06,Q.darkMetal);let S=-Math.max(11,a*.28);for(let e of[-.75,.75])u([0,_,e],[S,_,e],.13);u(v,[S+1,_,0],.06,Q.darkMetal);let[C,,w]=l([S+1.8,0,0]);e.box({x:C,z:w,w:1.9,d:3.2,y0:g-1.3,y1:g+1.5,yaw:-s},{side:r6,bottom:!0});let T=x*.62;u([T,_-.2,0],[T,_-.2-i*.42,0],.045,Q.darkMetal),u([T,_-.2-i*.42,0],[T,_-1.7-i*.42,0],.32,Q.darkMetal)}var l6=[Z.white,Z.white,0xecf0f4,Z.chalk,0xd9e2ea,0xcdd8e3,Z.mist],u6=[2898503,3689051,2371901];function d6(e,t,n=1){let r=t.pick(l6),i=t.whole(1,90),a=t.range(3.4,3.9)*n,o={ribbon:{color:r,pattern:X.ribbon,a:t.range(1.5,2.6)*n,b:a,seed:i},bands:{color:r,pattern:X.ribbon,a:t.range(5,8)*n,b:a,seed:i},punched:{color:r,pattern:X.punched,a:t.range(1.9,3)*n,b:a,seed:i},glass:{color:Z.glass,pattern:X.curtain,a:t.range(1.4,2.2)*n,b:a,seed:i},grid:{color:Z.chalk,pattern:X.skylight,a:t.range(1.7,2.4)*n,seed:i},dark:{color:t.pick(u6),pattern:X.ribbon,a:t.range(1.3,1.8)*n,b:a,seed:i},panel:{color:r,pattern:X.panel,a:3.2*n,b:2.8*n,seed:i}},s=e===`glass`||e===`grid`||e===`dark`?Z.white:r;return{kind:e,facade:o[e],trim:{color:s},upstand:{color:s,pattern:X.parapet,a:3}}}var f6={gap:8,pairs:{LY:-25,YA:-27,HA:-3,AL:-1,AR:-2,AT:-24,WA:-20,DV:-4,ST:-3,TR:-2},letters:{A:[94,`M0 100 32 0H62L94 100H68.500L62.500 80H31.500L25.500 100ZM37.500 61H56.500L47 29Z`],D:[86,`M0 0H38C68 0 86 19 86 50S68 100 38 100H0ZM24 21V79H37C53 79 61 69 61 50S53 21 37 21Z`],E:[63,`M0 0H62V21H24V39H57V59H24V79H63V100H0Z`],F:[60,`M0 0H60V21H24V41H55V62H24V100H0Z`],H:[81,`M0 0H24V39H57V0H81V100H57V60H24V100H0Z`],I:[24,`M0 0H24V100H0Z`],K:[87,`M0 0H24V38L56 0H85L50 42 87 100H59L34 60 24 72V100H0Z`],L:[61,`M0 0H24V79H61V100H0Z`],M:[102,`M0 0H31L51 53 71 0H102V100H79V37L60 86H42L23 37V100H0Z`],N:[84,`M0 0H24L60 57V0H84V100H60L24 43V100H0Z`],O:[92,`M46-1.500C74-1.500 92 19 92 50S74 101.500 46 101.500 0 81 0 50 18-1.500 46-1.500ZM46 20C32 20 25 31 25 50S32 80 46 80 67 69 67 50 60 20 46 20Z`],R:[84,`M0 0H46C68 0 80 11 80 31 80 45 73.500 55 61 59L84 100H56.500L36 62H24V100H0ZM24 20V43H44C52 43 56 39 56 31.500 56 24 52 20 44 20Z`],S:[79,`M75 31C73.500 10 60-1.500 39.500-1.500 16.500-1.500 2.500 10.500 2.500 29.500 2.500 47 13.500 54 33.500 58.500 48 61.500 53 64 53 70.500 53 77 48 80.500 40 80.500 31 80.500 25.500 76 24.500 67H0C1 89 16.500 101.500 40 101.500 64 101.500 79 89.500 79 69.500 79 51 67 44.500 46.500 40 32.500 37 27 34.500 27 28.500 27 22.500 31.500 19.500 38.500 19.500 46 19.500 50.500 23.500 51 31Z`],T:[77,`M0 0H77V21H50.500V100H26.500V21H0Z`],U:[83,`M0 0H24V60C24 74 30 80 41.500 80S59 74 59 60V0H83V60C83 88 67 101.500 41.500 101.500S0 88 0 60Z`],V:[92,`M0 0H26L46 66 66 0H92L59 100H33Z`],W:[134,`M0 0H26L40 64 54.500 0H79.500L94 64 108 0H134L107 100H81.500L67 39 52.500 100H27Z`],Y:[92,`M0 0H27L46 37 65 0H92L58 62V100H34V62Z`]}},p6={pen:17,gap:11,pairs:{rb:-3,ta:-4,at:-5,te:-4,lv:-6,va:-9,ov:-6,ol:1},letters:{a:[70,`M35 38.500A26.500 26.500 0 1 0 35 91.500 26.500 26.500 0 1 0 35 38.500ZM61.500 30V100`],b:[70,`M35 38.500A26.500 26.500 0 1 0 35 91.500 26.500 26.500 0 1 0 35 38.500ZM8.500 0V100`],e:[70,`M9 65H61.500A26.500 26.500 0 1 0 53.500 84`],i:[17,`M8.500 30V100M8.500 1V18`],l:[17,`M8.500 0V100`],n:[62,`M8.500 100V30M8.500 61A22.500 22.500 0 0 1 53.500 61V100`],o:[70,`M35 38.500A26.500 26.500 0 1 0 35 91.500 26.500 26.500 0 1 0 35 38.500Z`],r:[43,`M8.500 100V30M8.500 65A26.500 26.500 0 0 1 35 38.500H43`],s:[54,`M46 49C42 42 36 38.500 27.500 38.500 17 38.500 10.500 43 10.500 50.500 10.500 58.500 17.500 61.500 27.500 64 38.500 66.500 45.500 70 45.500 78.500 45.500 86.500 38 91.500 27.500 91.500 18 91.500 11 87.500 7 80`],t:[43,`M19 8V100M0 38.500H43`],v:[66,`M3 14 33 93 63 14`,30]}},m6={pen:7,gap:34,letters:{A:[90,`M-2 110 45-6 92 110M17 69H73`],D:[84,`M3.500 3.500H34A46.500 46.500 0 0 1 34 96.500H3.500Z`],E:[58,`M58 3.500H3.500V96.500H58M3.500 49H52`],I:[7,`M3.500 0V100`],M:[98,`M3.500 100V-8L49 78 94.500-8V100`],N:[82,`M3.500 100V-8L78.500 108V0`],R:[64,`M3.500 100V3.500H35A23 23 0 0 1 35 49.500H3.500M33 49.500 66 108`]}},h6={gap:22,pairs:{PA:-20,AL:-4,LA:-10,AS:-4},letters:{A:[92,`M48 0 81 96H92V100H53V96H62L51.500 65H23.500L13.500 96H24V100H0V96H9L42 0ZM25 61H50L37.700 23Z`],L:[66,`M0 0H39V4H28V96H43C55 96 60.500 87 62 70H66L65 100H0V96H10V4H0Z`],P:[74,`M0 0H42C62 0 74 10 74 28S62 57 42 57H28V96H40V100H0V96H10V4H0ZM28 4V53H39C50.500 53 55 44.500 55 28.500S50.500 4 39 4Z`],S:[62,`M55 0V32H51C48.500 14 41 3 28.500 3 19.500 3 14 8 14 16 14 25.500 20.500 29.500 35 36 53 44 62 53 62 70 62 89 49 101.500 30.500 101.500 22.500 101.500 17 99 12 96 9.500 94.500 8 95.500 6.500 100H3V65H7C9.500 85 17.500 98 31 98 40.500 98 46.500 92 46.500 83 46.500 73 39.500 68.500 24.500 61.500 8 54 0 45 0 29 0 10.500 11.500-1.500 28-1.500 34.500-1.500 40 .5 44 3 47.500 5 49.500 4.500 51 0Z`]}};function g6(e,t,n,r){let{x:i,y:a,width:o,align:s=`left`,slant:c=0}=r,l=r.gap??t.gap,u=r.pen??t.pen,d=[...n].map((e,r)=>{let i=t.letters[e];if(!i)throw Error(`No "${e}" in this face`);let a=n[r+1],[o,s,c=0]=i;return{path:new Path2D(s),top:c,advance:a?o+l+(t.pairs?.[e+a]??0):o}}),f=o/d.reduce((e,{advance:t})=>e+t,0),p=s===`left`?i:s===`centre`?i-o/2:i-o;e.save(),e.transform(f,0,-c*f,f,p+c*f*100,a-f*100),e.strokeStyle=e.fillStyle,e.lineCap=`butt`,e.lineJoin=`miter`,e.miterLimit=20;for(let{path:t,top:n,advance:r}of d)u?(e.save(),e.beginPath(),e.rect(-100,n,400,100-n),e.clip(),e.lineWidth=u,e.stroke(t),e.restore()):e.fill(t),e.translate(r,0);e.restore()}var _6=`"Helvetica Neue", Helvetica, Arial, "Liberation Sans", "Nimbus Sans", sans-serif`;function v6(e,t,n){let{x:r,y:i,width:a,align:o=`left`,weight:s=700,spacing:c=0}=n;e.save(),e.textAlign=`left`,e.textBaseline=`alphabetic`,e.font=`${s} 100px ${_6}`;let l=[...t],u=l.map((n,r)=>e.measureText(t.slice(0,r)).width+r*c*100),d=a/(e.measureText(t).width+(l.length-1)*c*100);e.translate(o===`left`?r:o===`centre`?r-a/2:r-a,i),e.scale(d,d),c===0?e.fillText(t,0,0):l.forEach((t,n)=>e.fillText(t,u[n],0)),e.restore()}var y6=`#141b24`,b6=`#f6f7f5`,x6=`#0d2a55`,S6=`#1450cc`,C6=`#58b5ee`,w6=`#f67c1c`,T6=`#ffc420`,E6=`#e3121a`,eb=Math.PI*2;function tb(e,t,n,r,i,a){e.fillStyle=a,e.fillRect(t,n,r,i)}function nb(e,t,n,r,i){e.fillStyle=i,e.beginPath(),e.arc(t,n,r,0,eb),e.fill()}function rb(e,t,n,r,i,a,o=0,s=eb){e.strokeStyle=a,e.lineWidth=i,e.lineCap=`butt`,e.beginPath(),e.arc(t,n,r,o,s),e.stroke()}function ib(e,t,n){e.fillStyle=n,e.fill(new Path2D(t))}var ab={orbital:{width:1400,height:600,ground:S6,draw:function(e){let[t,n]=[1112,300],r=[[138,.7,26,T6],[244,3.75,34,b6],[350,2.45,40,w6],[456,4.15,30,b6]];for(let[i,a,o,s]of r){let r=(o+22)/i;rb(e,t,n,i,30,b6,a+r,a+eb-r),nb(e,t+Math.cos(a)*i,n+Math.sin(a)*i,o,s)}nb(e,t,n,70,w6),e.fillStyle=b6,g6(e,p6,`orbital`,{x:84,y:366,width:520}),v6(e,`Every signal, everywhere`,{x:88,y:450,width:404})}},lumenor:{width:1400,height:600,ground:y6,draw:function(e){ib(e,`M604 168H796L1600 660H-200Z`,T6),tb(e,694,-60,12,140,b6),ib(e,`M604 168A96 96 0 0 1 796 168Z`,b6),ib(e,`M660 168A40 40 0 0 0 740 168Z`,b6),e.fillStyle=y6,g6(e,f6,`LUMENOR`,{x:700,y:476,width:760,align:`centre`}),v6(e,`Tomorrow, switched on`,{x:700,y:548,width:424,align:`centre`})}},nordvik:{width:1400,height:600,ground:w6,draw:function(e){let t=[2,3,4,4,3,4,4,4,2,3,4],n=[b6,S6,T6,x6,b6,C6,S6];t.forEach((t,r)=>{for(let i=0;i<t;i++)tb(e,210+r*86,330-50*(i+1),80,44,n[(r*3+i*5)%n.length])}),tb(e,1180,92,120,260,b6),tb(e,1156,92,168,26,b6),tb(e,1180,132,120,26,y6),tb(e,1326,190,200,160,b6),ib(e,`M62 306H214V330H1500V560H176C130 480 92 400 62 306Z`,y6),e.fillStyle=b6,g6(e,f6,`NORDVIK`,{x:250,y:484,width:640}),tb(e,-60,514,1520,160,x6),e.fillStyle=b6,v6(e,`Sea freight to every coast`,{x:250,y:570,width:398})}},pallas:{width:1400,height:600,ground:x6,draw:function(e){let t=1090;ib(e,`M840 660V250C840 180 828 120 800 62C900 92 1000 118 ${t} 118S1280 92 1380 62C1352 120 1340 180 1340 250V660Z`,b6);for(let n=0;n<4;n++)for(let r=-3;r<=3;r++){let i=t+(r+n%2/2)*84;Math.abs(i-t)>215||rb(e,i,452+n*46,34,15,n%2?C6:S6,0,Math.PI)}for(let n of[-1,1])nb(e,t+n*118,282,128,x6),nb(e,t+n*118,282,104,T6),nb(e,t+n*118,282,62,y6),nb(e,t+n*118+24,258,17,b6);ib(e,`M${t} 300 1130 372 ${t} 452 1050 372Z`,w6),e.fillStyle=b6,g6(e,h6,`PALLAS`,{x:92,y:350,width:600}),e.fillStyle=T6,v6(e,`PRIVATE BANK`,{x:94,y:440,width:360,spacing:.24})}},solvane:{width:1400,height:600,ground:C6,draw:function(e){ib(e,`M900 172H1240L1204 660H936Z`,b6),ib(e,`M924 262H1216L1186 660H954Z`,S6);for(let[t,n,r]of[[1e3,540,30],[1090,584,18],[1148,508,38],[1062,462,22],[986,420,16],[1118,392,26],[1024,344,34],[1168,322,16],[1092,292,12]])nb(e,t,n,r,r>24?b6:C6);for(let[t,n,r]of[[1010,118,24],[1084,62,36],[962,44,15],[1022,-6,22]])nb(e,t,n,r,b6);let[t,n]=[1226,184];nb(e,t,n,112,w6),nb(e,t,n,96,b6);for(let r=0;r<8;r++){let[i,a]=[r/8*eb+.07,(r+1)/8*eb-.07],o=(i+a)/2;e.fillStyle=w6,e.beginPath(),e.moveTo(t+Math.cos(o)*14,n+Math.sin(o)*14),e.arc(t,n,84,i,a),e.fill()}e.fillStyle=b6,g6(e,p6,`solvane`,{x:86,y:360,width:640,pen:14}),e.fillStyle=x6,v6(e,`Water with something to say`,{x:88,y:446,width:470})}},tidewater:{width:1400,height:600,ground:`#cde5f4`,draw:function(e){tb(e,-60,300,1520,360,S6),ib(e,`M1010 300A150 150 0 0 1 1310 300Z`,w6);let t=[[900,92,150,x6],[1e3,74,214,C6],[1082,110,118,T6],[1200,84,252,y6],[1292,150,168,x6]];for(let[n,r,i,a]of t){tb(e,n,300-i,r,i,a);let t=a===T6||a===C6?y6:b6;for(let a=300-i+20;a<276;a+=26)tb(e,n+12,a,r-24,8,t);for(let t=0;t<6;t++){let o=14+t*24;if(o>i*.8)break;tb(e,n+(t%2?10:-6),300+o,r-t*5,13-t,a===x6||a===y6?x6:a)}}e.fillStyle=x6,g6(e,f6,`TIDE`,{x:84,y:276,width:416}),e.fillStyle=b6,g6(e,f6,`WATER`,{x:80,y:474,width:688}),v6(e,`Homes on the harbour`,{x:86,y:546,width:350})}},kestrel:{width:600,height:1200,ground:C6,draw:function(e){nb(e,330,372,214,T6),e.save(),e.translate(322,392),e.rotate(.62),[w6,b6,x6].forEach((t,n)=>tb(e,-42+n*28,120,28,1400,t));let t=`M0-122C16-120 25-108 26-88 60-112 100-126 136-124 214-118 288-66 336 4 268-32 204-40 152-28 104-14 58 10 30 44L46 168C32 178 14 182 0 182Z`,n=new Path2D(t);n.addPath(new Path2D(t),new DOMMatrix([-1,0,0,1,0,0])),e.fillStyle=b6,e.fill(n),e.save(),e.clip(n);for(let t of[-1,1])ib(e,`M${t*214}-200H${t*400}V200H${t*262}Z`,y6);tb(e,-80,138,160,18,y6),e.restore(),nb(e,0,-92,27,w6),ib(e,`M-12-112 0-140 12-112Z`,y6),e.restore(),tb(e,-60,860,720,400,x6),e.fillStyle=b6,g6(e,f6,`KESTREL`,{x:58,y:1022,width:470,slant:.2}),e.fillStyle=T6,v6(e,`Above it all, every day`,{x:62,y:1098,width:336})}},atelier:{width:600,height:1200,ground:b6,draw:function(e){[(t,n)=>ib(e,`M${t+40} ${n+200}V${n+100}A60 60 0 0 1 ${t+160} ${n+100}V${n+200}Z`,y6),(t,n)=>ib(e,`M${t} ${n}h160v40h-40v40h-40v40h-40v40h-40Z`,y6),(t,n)=>{tb(e,t,n,280,200,T6),ib(e,`M${t} ${n+200}V${n}A200 200 0 0 1 ${t+200} ${n+200}Z`,y6)},(t,n)=>{tb(e,t-80,n,280,200,C6);for(let r=0;r<4;r++)tb(e,t+20+r*45,n+34,25,166,b6);tb(e,t+8,n+14,184,22,b6)},(t,n)=>ib(e,`M${t} ${n+200}V${n+100}L${t+100} ${n}L${t+200} ${n+100}V${n+200}Z`,w6),(t,n)=>{tb(e,t,n,280,200,y6);for(let r=0;r<9;r++)tb(e,t+26+r%3*53,n+26+Math.floor(r/3)*53,42,42,b6)},(t,n)=>{tb(e,t-80,n,280,200,y6),ib(e,`M${t} ${n+200}A100 100 0 0 1 ${t+200} ${n+200}Z`,T6)},(t,n)=>{for(let r of[180,130,80,30])rb(e,t+200,n+200,r,25,y6,Math.PI,Math.PI*1.5)},(t,n)=>{tb(e,t,n,280,200,S6),ib(e,`M${t} ${n+200}V${n+60}l100 70v-70l100 70V${n+200}Z`,b6)}].forEach((e,t)=>e(t%3*200,60+Math.floor(t/3)*200)),tb(e,-60,40,720,20,y6),tb(e,-60,660,720,20,y6),e.fillStyle=y6,g6(e,p6,`atelier`,{x:52,y:930,width:496}),v6(e,`Architecture, drawn by hand`,{x:54,y:1010,width:400,weight:400})}},meridian:{width:600,height:1200,ground:y6,draw:function(e){let[t,n,r]=[300,470,238];for(let i=1;i<60;i++){let a=i%5==0;e.save(),e.translate(t,n),e.rotate(i/60*eb),tb(e,a?-7:-2,-r,a?14:4,a?46:20,b6),e.restore()}tb(e,t-2,-60,4,240,T6),nb(e,t,n-r+18,46,T6),ib(e,`M${t-13} ${n+44}V${n-118}H${t+13}V${n+44}Z`,b6),ib(e,`M${t-5} ${n-118}V${n-164}H${t+5}V${n-118}Z`,b6),e.save(),e.translate(t,n),e.rotate(2.2),tb(e,-3,-200,6,262,w6),e.restore(),nb(e,t,n,21,w6),nb(e,t,n,7,y6),e.fillStyle=b6,g6(e,m6,`MERIDIAN`,{x:t,y:906,width:440,align:`centre`}),e.fillStyle=T6,v6(e,`It is always noon somewhere`,{x:t,y:984,width:340,align:`centre`,weight:400})}},halyard:{width:1680,height:640,ground:b6,draw:function(e){let[t,n,r]=[134,540,1412];tb(e,t,72,18,260,y6),ib(e,`M${t+18} 78 ${t+338} 164 ${t+18} 250Z`,E6),e.fillStyle=y6,g6(e,f6,`HALYARD`,{x:t,y:n,width:r})}},finish:{width:1560,height:285,ground:E6,edge:E6,draw:function(e){for(let t of[0,1275])for(let n=0;n<9;n++)n%2==0&&tb(e,t+n%3*95,Math.floor(n/3)*95,95,95,b6);e.fillStyle=b6,g6(e,f6,`FINISH`,{x:780,y:225,width:800,align:`centre`,gap:26})}}},ob=4096,sb=2048,cb={orbital:[0,0,1280,576],lumenor:[1280,0,1280,576],nordvik:[2560,0,1280,576],pallas:[0,576,1280,576],solvane:[1280,576,1280,576],tidewater:[2560,576,1280,576],finish:[3840,0,256,1152],halyard:[0,1152,2304,896],kestrel:[2304,1152,576,896],atelier:[2880,1152,576,896],meridian:[3456,1152,576,896]},lb=[4032,1152,64,896];function ub(e){let{width:t,height:n}=ab[e],[r,i,a,o]=cb[e],s=t>n!=a>o,[c,l]=s?[o-48,a-48]:[a-48,o-48],u=Math.min(c/t,l/n),[d,f]=[r+a/2,i+o/2];return s?[0,u,-u,0,d+u*n/2,f-u*t/2]:[u,0,0,u,d-u*t/2,f-u*n/2]}var db=[(lb[0]+lb[2]/2)/ob,(lb[1]+lb[3]/2)/sb];function fb(){let e=document.createElement(`canvas`);e.width=ob,e.height=sb;let t=e.getContext(`2d`,{alpha:!1,willReadFrequently:!0});t.fillStyle=`#fff`,t.fillRect(...lb);for(let e of Object.keys(ab)){let n=ab[e];t.save(),t.beginPath(),t.rect(...cb[e]),t.clip(),t.fillStyle=n.ground,t.fillRect(...cb[e]),t.setTransform(...ub(e)),n.draw(t),t.restore()}let n=new lf(e);return n.colorSpace=vi,n.flipY=!1,n.anisotropy=16,n}var pb=30,mb=17,hb=4096,gb=60,_b=2048,vb=650,yb=`
#ifndef SMOOTH_SHADOW
#define SMOOTH_SHADOW
float smoothShadow(highp sampler2DShadow map, vec3 coord, vec2 size) {
  vec2 texel = 1.0 / size;
  vec2 grid = coord.xy * size + 0.5;
  vec2 st = fract(grid);
  vec2 base = (floor(grid) - 0.5) * texel;
  vec3 wu = vec3(4.0 - 3.0 * st.x, 7.0, 1.0 + 3.0 * st.x);
  vec3 wv = vec3(4.0 - 3.0 * st.y, 7.0, 1.0 + 3.0 * st.y);
  vec3 u = (vec3(3.0 - 2.0 * st.x, 3.0 + st.x, st.x) / wu + vec3(-2.0, 0.0, 2.0)) * texel.x + base.x;
  vec3 v = (vec3(3.0 - 2.0 * st.y, 3.0 + st.y, st.y) / wv + vec3(-2.0, 0.0, 2.0)) * texel.y + base.y;
  vec3 row0 = vec3(texture(map, vec3(u.x, v.x, coord.z)), texture(map, vec3(u.y, v.x, coord.z)), texture(map, vec3(u.z, v.x, coord.z)));
  vec3 row1 = vec3(texture(map, vec3(u.x, v.y, coord.z)), texture(map, vec3(u.y, v.y, coord.z)), texture(map, vec3(u.z, v.y, coord.z)));
  vec3 row2 = vec3(texture(map, vec3(u.x, v.z, coord.z)), texture(map, vec3(u.y, v.z, coord.z)), texture(map, vec3(u.z, v.z, coord.z)));
  return dot(vec3(dot(row0, wu), dot(row1, wu), dot(row2, wu)), wv) / 144.0;
}
#endif
`;function bb(){let e=K.shadowmap_pars_fragment;e.includes(`smoothShadow`)||(K.shadowmap_pars_fragment=e.replace(`float getShadow( sampler2DShadow`,`${yb}
float getShadow( sampler2DShadow`).replace(/float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/,`shadow = smoothShadow( shadowMap, shadowCoord.xyz, shadowMapSize );`))}var xb={uCourseShadow:{value:null},uCourseShadowMatrix:{value:new W},uCityShadow:{value:null},uCityShadowMatrix:{value:new W},uFarShadowOffset:{value:new V},uNearShadowArea:{value:new fo(0,0,0,pb)}},Sb=class{light=new fm(0xffefd8,4.3);baked=[];right=new H;up=new H;centre=new H;constructor(e){bb();let{light:t}=this;t.castShadow=!0;let{shadow:n}=t,{camera:r}=n;r.left=-30,r.right=pb,r.top=pb,r.bottom=-30,r.near=1,r.far=190,n.bias=-2e-4,this.setMapSize(e),this.right.crossVectors(new H(0,1,0),uy).normalize(),this.up.crossVectors(uy,this.right).normalize()}setMapSize(e){let{shadow:t}=this.light;t.mapSize.x!==e&&(t.mapSize.set(e,e),t.normalBias=150/e,t.map?.dispose(),t.map=null)}follow(e,t){let{centre:n,right:r,up:i,light:a}=this;n.set(e.x-Math.sin(t)*mb,e.y,e.z-Math.cos(t)*mb);let o=60/a.shadow.mapSize.x,s=Math.round(n.dot(r)/o)*o,c=Math.round(n.dot(i)/o)*o,l=n.dot(uy);n.set(0,0,0).addScaledVector(r,s).addScaledVector(i,c).addScaledVector(uy,l),a.position.copy(n).addScaledVector(uy,110),a.target.position.copy(n),a.target.updateMatrixWorld(),xb.uNearShadowArea.value.set(n.x,n.y,n.z,pb)}bake(e,t,n){for(let e of this.baked)e.dispose();let r=Cb(e,t,wb(n,gb),hb),i=Cb(e,t,wb(n,vb),_b);this.baked=[r.target,i.target],xb.uCourseShadow.value=r.target.depthTexture,xb.uCourseShadowMatrix.value.copy(r.matrix),xb.uCityShadow.value=i.target.depthTexture,xb.uCityShadowMatrix.value.copy(i.matrix),xb.uFarShadowOffset.value.set(2.5*r.texel,2.5*i.texel)}dispose(){this.light.dispose();for(let e of this.baked)e.dispose()}};function Cb(e,t,n,r){let i=new uf(r,r,cn);i.compareFunction=515,i.minFilter=tn,i.magFilter=tn;let a=new mo(r,r,{depthTexture:i,format:Cn}),o=new uu({colorWrite:!1,side:2,polygonOffset:!0,polygonOffsetFactor:2,polygonOffsetUnits:2}),{overrideMaterial:s,background:c}=t,l=e.shadowMap.enabled,u=e.getRenderTarget();return e.shadowMap.enabled=!1,t.overrideMaterial=o,t.background=null,e.setRenderTarget(a),e.clear(),e.render(t,n),e.setRenderTarget(u),t.overrideMaterial=s,t.background=c,e.shadowMap.enabled=l,o.dispose(),{target:a,matrix:new W().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(n.projectionMatrix).multiply(n.matrixWorldInverse),texel:Math.max(n.right-n.left,n.top-n.bottom)/r}}function wb(e,t){let n=new gc().setFromPoints([...e]).getCenter(new H),r=new um(-1,1,1,-1,1,2);r.position.copy(n).addScaledVector(uy,1200),r.layers.set(1);let i=1/0,a=new H,o=new gc,s=new gc,c=new H(0,0,-1);for(let l=0;l<36;l++){let u=l/36*Math.PI;r.up.set(Math.cos(u),0,Math.sin(u)),r.lookAt(n),r.updateMatrixWorld(),o.makeEmpty();for(let t of e)o.expandByPoint(a.copy(t).applyMatrix4(r.matrixWorldInverse));let d=o.getSize(a),f=(d.x+2*t)*(d.y+2*t);f>=i||(i=f,s.copy(o),c.copy(r.up))}return r.up.copy(c),r.lookAt(n),r.updateMatrixWorld(),r.left=s.min.x-t,r.right=s.max.x+t,r.bottom=s.min.y-t,r.top=s.max.y+t,r.near=1,r.far=-s.min.z+300+t,r.updateProjectionMatrix(),r}var Tb=`
${yb}
uniform highp sampler2DShadow uCourseShadow;
uniform mat4 uCourseShadowMatrix;
uniform highp sampler2DShadow uCityShadow;
uniform mat4 uCityShadowMatrix;
uniform vec2 uFarShadowOffset;
uniform vec4 uNearShadowArea;

/** 1 well inside a map, fading to 0 at its rim. */
float mapCover(vec3 coord) {
  vec3 inside = min(coord, 1.0 - coord);
  return clamp(min(inside.x, min(inside.y, inside.z)) * 24.0, 0.0, 1.0);
}

float farShadow(vec3 worldPosition, vec3 worldNormal) {
  float outside = smoothstep(uNearShadowArea.w * 0.74, uNearShadowArea.w * 0.96, distance(worldPosition, uNearShadowArea.xyz));
  if (outside <= 0.0) return 1.0;
  float light = 1.0;
  vec3 onCourse = (uCourseShadowMatrix * vec4(worldPosition + worldNormal * uFarShadowOffset.x, 1.0)).xyz;
  float courseCover = mapCover(onCourse);
  if (courseCover < 1.0) {
    vec3 onCity = (uCityShadowMatrix * vec4(worldPosition + worldNormal * uFarShadowOffset.y, 1.0)).xyz;
    float cityCover = mapCover(onCity);
    if (cityCover > 0.0) light = mix(1.0, smoothShadow(uCityShadow, onCity, vec2(${_b.toFixed(1)})), cityCover);
  }
  if (courseCover > 0.0) light = mix(light, smoothShadow(uCourseShadow, onCourse, vec2(${hb.toFixed(1)})), courseCover);
  return mix(1.0, light, outside);
}
`,Eb={orbital:7/3,lumenor:7/3,nordvik:7/3,pallas:7/3,solvane:7/3,tidewater:7/3,kestrel:.5,atelier:.5,meridian:.5},e8=.045,t8=.02,n8=.1,r8=class{position=[];normal=[];uv=[];color=[];print=[];index=[];tint=new G;add(e){let t=a8(e),{edge:n}=ab[t],{width:r,height:i}=e,[a,o]=[r/2,i/2];if(this.face(e,[-a,o,0],[-a,-o,0],[a,-o,0],[a,o,0],0xffffff,t),this.box(e,[-a,a],[-o,o],[-.07,0],n?new G(n).getHex():Z.steel,!1),!n){let[t,n]=[a+e8,o+e8];for(let r of[-1,1])this.box(e,[-t,t],r<0?[-n,-o]:[o,n],[-.07,t8],Z.chalk),this.box(e,r<0?[-t,-a]:[a,t],[-o,o],[-.07,t8],Z.chalk)}let s=Math.max(2,Math.round(i/1.4));for(let t=0;t<s;t++){let n=i*((t+.5)/s-.5);this.box(e,[-a+.12,a-.12],[n-n8/2,n+n8/2],[-.27,-.07],Z.mist)}}build(){let e=new Tl;return e.setAttribute(`position`,new dl(this.position,3)),e.setAttribute(`normal`,new dl(this.normal,3)),e.setAttribute(`uv`,new dl(this.uv,2)),e.setAttribute(`color`,new dl(this.color,3)),e.setAttribute(`aPrint`,new dl(this.print,4)),e.setIndex(this.index),e}box(e,t,n,r,i,a=!0){let[o,s]=t,[c,l]=n,[u,d]=r;a&&this.face(e,[o,l,d],[o,c,d],[s,c,d],[s,l,d],i),this.face(e,[s,l,u],[s,c,u],[o,c,u],[o,l,u],i),this.face(e,[o,l,u],[o,c,u],[o,c,d],[o,l,d],i),this.face(e,[s,l,d],[s,c,d],[s,c,u],[s,l,u],i),this.face(e,[o,l,u],[o,l,d],[s,l,d],[s,l,u],i),this.face(e,[o,c,d],[o,c,u],[s,c,u],[s,c,d],i)}face(e,t,n,r,i,a,o){let s=this.position.length/3,c=Math.cos(e.yaw),l=Math.sin(e.yaw),u=[t,n,r,i];for(let[t,n,r]of u)this.position.push(e.x-c*t-l*r,e.y+n,e.z+l*t-c*r);let[d,f,p]=[r[0]-n[0],r[1]-n[1],r[2]-n[2]],[m,h,g]=[t[0]-n[0],t[1]-n[1],t[2]-n[2]],_=f*g-p*h,v=p*m-d*g,y=d*h-f*m,b=Math.hypot(_,v,y);this.tint.setHex(a);let x=o?u.map(([t,n])=>i8(e,o,t,n)):u.map(()=>db),S=x.map(([e])=>e),C=x.map(([,e])=>e);for(let[e,t]of x)this.normal.push((-c*_-l*y)/b,v/b,(l*_-c*y)/b),this.uv.push(e,t),this.color.push(this.tint.r,this.tint.g,this.tint.b),this.print.push(Math.min(...S),Math.min(...C),Math.max(...S),Math.max(...C));this.index.push(s,s+1,s+2,s,s+2,s+3)}};function i8(e,t,n,r){let{width:i,height:a}=ab[t],o=Math.min(i/e.width,a/e.height);return function(e,t,n){let[r,i,a,o,s,c]=ub(e);return[(r*t+a*n+s)/ob,(i*t+o*n+c)/sb]}(t,i/2+n*o,a/2-r*o)}function a8({art:e,width:t,height:n}){if(Object.hasOwn(ab,e))return e;let r=Object.keys(Eb).filter(e=>Eb[e]>1==t>n);return r[[...e].reduce((e,t)=>e+t.charCodeAt(0),0)%r.length]}var o8=`
attribute vec4 aPrint;
varying vec3 vWorld;
flat varying vec3 vFaceNormal;
/** Corners of the part of the sheet this face may show. */
flat varying vec4 vPrint;
`,s8=`
vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
vFaceNormal = normal;
vPrint = aPrint;
`,c8=`
varying vec3 vWorld;
flat varying vec3 vFaceNormal;
flat varying vec4 vPrint;
${fy}
`,l8=`
vec2 alongX = dFdx(vMapUv);
vec2 alongY = dFdy(vMapUv);
vec2 halfPixel = min(0.5 * max(abs(alongX), abs(alongY)), 0.5 * (vPrint.zw - vPrint.xy));
diffuseColor *= textureGrad(map, clamp(vMapUv, vPrint.xy + halfPixel, vPrint.zw - halfPixel), alongX, alongY);
`;function u8(){let e=new ep({map:fb(),vertexColors:!0,roughness:.62,shadowSide:0});return e.onBeforeCompile=e=>{Object.assign(e.uniforms,dy,xb),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
${o8}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
${s8}`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
${c8}`).replace(`#include <shadowmap_pars_fragment>`,`#include <shadowmap_pars_fragment>
${Tb}`).replace(`#include <map_fragment>`,l8).replace(`#include <lights_fragment_begin>`,K.lights_fragment_begin.replace(`getDirectionalLightInfo( directionalLight, directLight );`,`getDirectionalLightInfo( directionalLight, directLight );
        directLight.color *= farShadow(vWorld, vFaceNormal);`)).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
        // Little sky reaches the bottom of a street.
        reflectedLight.indirectDiffuse *= mix(0.30, 1.0, smoothstep(-94.0, -6.0, vWorld.y));`).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
        gl_FragColor.rgb = applyHaze(gl_FragColor.rgb, vWorld, cameraPosition);`)},e}function d8(e){if(e.length===0)return new bs;let t=new r8;for(let n of e)t.add(n);let n=new td(t.build(),u8());return n.castShadow=!0,n.receiveShadow=!0,n.matrixAutoUpdate=!1,n}var f8=.14,p8={wallRun:!1,mantle:!1,vault:!1};function m8(e,t,n,r){let i=1.7,a=1.2,o=1.15;e.block({r:[t-i/2,t+i/2],f:[n-a/2,n+a/2],y:[r+f8,r+o],finish:{side:Q.louver,front:Q.plaster,back:Q.plaster,top:Q.metal,bevel:.04},solid:!1});for(let o of[-1,1])e.block({r:[t+o*i*.36-.08,t+o*i*.36+.08],f:[n-a/2+.05,n+a/2-.05],y:[r,r+f8],finish:{side:Q.darkMetal},solid:!1});e.cylinder(t,n,.48,[r+o,r+o+.09],Q.darkMetal,{sides:16,cap:Q.fan,solid:!1}),e.collider([t-i/2,t+i/2],[n-a/2,n+a/2],[r,r+o+.06],{surface:`metal`})}function h8(e,t,n,r,i){for(let a=0;a<i;a++)m8(e,t,n+(a-(i-1)/2)*1.65,r)}function g8(e,t,n,r,i=.8,a=.24){e.cylinder(t,n,a,[r,r+i],Q.metal,{sides:10,solid:!1}),e.cylinder(t,n,a*1.7,[r+i,r+i+.1],Q.metal,{sides:12,solid:!1}),e.cylinder(t,n,a*1.7,[r+i+.1,r+i+.26],Q.metal,{sides:12,topRadius:.05,solid:!1}),e.collider([t-a,t+a],[n-a,n+a],[r,r+i+.2],{surface:`metal`,wallRun:!1})}function _8(e,t,n,r,i=.3){e.block({r:t,f:n,y:[r,r+i],finish:{side:Q.metal,top:Q.skylight,bevel:.05},solid:{surface:`glass`,vault:!1}})}function v8(e,t,n,r,i,a={}){e.block({r:t,f:n,y:[r,r+i],finish:{side:Q.wall,top:Q.plaster}}),e.block({r:[t[0]-.18,t[1]+.18],f:[n[0]-.18,n[1]+.18],y:[r+i,r+i+.2],finish:{side:Q.plaster,top:Q.coping,bottom:!0,bevel:.03},solid:{wallRun:!1}});let o=(a.door??`front`)===`front`,s=o?n[1]:n[0],c=o?1:-1,l=(t[0]+t[1])/2,u=(e,t)=>[s+Math.min(e*c,t*c),s+Math.max(e*c,t*c)],d=a.red===!1?Q.darkMetal:Q.red;e.block({r:[l-.72,l+.72],f:u(0,.06),y:[r,r+2.32],finish:{side:Q.metal},solid:!1}),e.block({r:[l-.58,l+.58],f:u(.06,.1),y:[r+.06,r+2.2],finish:{side:d,bevel:.01},solid:!1}),e.block({r:[l+.36,l+.44],f:u(.1,.17),y:[r+1,r+1.16],finish:{side:Q.ink},solid:!1}),e.block({r:[l-.3,l+.3],f:u(.1,.12),y:[r+1.5,r+1.95],finish:{side:Q.ink},solid:!1}),e.block({r:[l-.9,l+.9],f:u(0,.9),y:[r+2.5,r+2.58],finish:{side:d,bottom:!0},solid:!1})}function y8(e,t,n,r,i=Q.red,a=.6){let o=a*.24,s=r+a-o,c=r+o+.02;e.beam([t[0],s,n],[t[1],s,n],o,i,12),e.beam([t[0],c,n-o*1.1],[t[1],c,n-o*1.1],o*.85,Q.metal,10),e.beam([t[0],c,n+o*1.1],[t[1],c,n+o*1.1],o*.85,Q.metal,10);let l=Math.max(2,Math.round((t[1]-t[0])/3.2));for(let i=0;i<=l;i++){let s=t[0]+(t[1]-t[0])*i/l;e.block({r:[s-.07,s+.07],f:[n-o*2.2,n+o*2.2],y:[r,r+a-o*.6],finish:{side:Q.darkMetal},solid:!1})}e.collider(t,[n-o*1.6,n+o*1.6],[r,r+a],{surface:`metal`})}function b8(e,t,n,r,i,a,o={}){let s=r+i,c=o.red?Q.red:Q.ribbed,l=o.red?{color:Z.deepRed}:Q.metal;e.block({r:t,f:n,y:[s,s+a],finish:{side:c,top:o.red?Q.red:Q.metal,bottom:l,bevel:.05},solid:{surface:`metal`}});let u=t[1]-t[0],d=Math.max(2,Math.round(u/2.4));for(let r=0;r<=d;r++){let i=t[0]+u*r/d;e.block({r:[i-.05,i+.05],f:[n[0]-.06,n[1]+.06],y:[s-.02,s+a+.06],finish:{side:l,bottom:!0},solid:!1})}e.block({r:t,f:[n[0]-.09,n[0]],y:[s,s+.34],finish:{side:o.red?Q.plaster:Q.red,bottom:!0},solid:!1});let f=Math.max(1,Math.round(u/6));for(let i=0;i<=f;i++){let a=t[0]+.2+(u-.4)*i/f;if(!(f>1&&i>0&&i<f))for(let t of[n[0]+.15,n[1]-.15])e.block({r:[a-.08,a+.08],f:[t-.08,t+.08],y:[r,s],finish:{side:Q.darkMetal}})}}function x8(e,t,n,r,i=1){e.block({r:t,f:n,y:[r,r+i-.1],finish:{side:Q.wall},solid:!1}),e.block({r:[t[0]-.05,t[1]+.05],f:[n[0]-.05,n[1]+.05],y:[r+i-.1,r+i],finish:{side:Q.red,bevel:.03,bottom:!0},solid:!1}),e.collider(t,n,[r,r+i],{wallRun:!1})}function S8(e,t,n,r,i,a){let o=n[1]-n[0],s=e=>i*(.45*e+.55*e*e);for(let i=0;i<4;i++){let c=i/4,l=(i+1)/4;e.ramp(t,[n[0]+o*c,n[0]+o*l],r-.05,r+s(c)+.02,r+s(l)+.02,{side:{color:Z.deepRed},top:Q.red},{surface:`metal`,launch:a,wallRun:!1})}}function C8(e,t,n,r,i=1.5,a=2.6){let o=1.4;for(let[a,s]of[[-1,-1],[1,-1],[-1,1],[1,1]]){let c=i*.62;e.beam([t+a*c,r,n+s*c],[t+a*c,r+o,n+s*c],.07,Q.darkMetal,6),e.beam([t+a*c,r+.1,n-c],[t+a*c,r+o,n+c],.035,Q.darkMetal,5)}e.cylinder(t,n,i,[r+o,r+o+a],Q.ribbed,{sides:20}),e.cylinder(t,n,i*1.06,[r+o+a,r+o+a+.5],Q.metal,{sides:20,topRadius:.12,solid:!1});let s=i*.62+.07;e.collider([t-s,t+s],[n-s,n+s],[r,r+o],p8)}function w8(e,t,n,r,i,a){let o=Q.red,s=[[-1,-1],[1,-1],[1,1],[-1,1]],c=Math.max(3,Math.round(i/(a*1.5))),l=Math.max(.035,a*.055),u=e=>a/2*(1-.55*e);for(let a=0;a<c;a++){let d=a/c,f=(a+1)/c,p=u(d),m=u(f),h=r+i*d,g=r+i*f;for(let r=0;r<4;r++){let[i,c]=s[r],[u,d]=s[(r+1)%4];e.beam([t+i*p,h,n+c*p],[t+i*m,g,n+c*m],l,o,5);let f=a%2==0,[_,v]=f?[i,c]:[u,d],[y,b]=f?[u,d]:[i,c];e.beam([t+_*p,h,n+v*p],[t+y*m,g,n+b*m],l*.55,o,4),e.beam([t+i*m,g,n+c*m],[t+u*m,g,n+d*m],l*.6,o,4)}}let d=a*.26;for(let a=0;a<5;a++){let o=.97-a*.045,s=a*2.2+.5,c=u(o)+d*.5;nx(e,t+Math.sin(s)*c,n+Math.cos(s)*c,r+i*o,d*(1-a%3*.1),s,Q.red)}e.beam([t,r+i,n],[t,r+i*1.09,n],l*.5,Q.red,5),e.collider([t-a/2,t+a/2],[n-a/2,n+a/2],[r,r+i],p8)}function T8(e,t,n,r){e.block({r:t,f:n,y:[r,r+.025],finish:{side:Q.metal,top:Q.walkway},solid:!1})}function E8(e,t,n,r){let i=n[1]-t[1]>=n[0]-t[0],a=.17,o=i?[t[0]-a,t[0]+a]:[t[0],n[0]],s=i?[t[1],n[1]]:[t[1]-a,t[1]+a];e.block({r:o,f:s,y:[r+.07,r+.13],finish:{side:Q.metal,top:{...Q.louver,a:.3}},solid:!1});let c=i?n[1]-t[1]:n[0]-t[0],l=Math.max(1,Math.round(c/1.8));for(let n=0;n<=l;n++){let a=.1+(c-.2)*n/l,[o,s]=i?[t[0],t[1]+a]:[t[0]+a,t[1]];e.block({r:[o-(i?.22:.06),o+(i?.22:.06)],f:[s-(i?.06:.22),s+(i?.06:.22)],y:[r,r+.07],finish:{side:Q.darkMetal},solid:!1})}}function ex(e,t,n,r,i=1.1,a=1.7){let o=i/2,s=.42;e.block({r:[t-o,t+o],f:[n,n+s],y:[r+.1,r+a],finish:{side:Q.red,bevel:.03},solid:!1}),e.block({r:[t-o+.06,t+o-.06],f:[n+.05,n+s-.05],y:[r,r+.1],finish:{side:Q.ink},solid:!1}),e.block({r:[t-o+.07,t+o-.07],f:[n-.03,n],y:[r+.2,r+a-.1],finish:{side:Q.red,bevel:.015},solid:!1}),e.block({r:[t-o*.5,t+o*.62],f:[n-.045,n-.03],y:[r+a*.34,r+a*.82],finish:{side:{...Q.redLouver,a:.09}},solid:!1}),e.block({r:[t-o+.13,t-o+.18],f:[n-.07,n-.03],y:[r+a*.5,r+a*.62],finish:{side:Q.ink},solid:!1}),e.collider([t-o,t+o],[n,n+s],[r,r+a],{surface:`metal`,wallRun:!1})}function tx(e,t,n,r){e.block({r:[t-.55,t+.55],f:[n-.55,n+.55],y:[r,r+.26],finish:{side:Q.metal},solid:{surface:`metal`,vault:!1}}),e.block({r:[t-.62,t+.62],f:[n-.62,n+.62],y:[r+.26,r+.33],finish:{side:Q.metal,top:Q.coping,bevel:.03},solid:!1}),e.beam([t-.2,r+.38,n-.4],[t+.2,r+.38,n-.4],.018,Q.ink,5)}function nx(e,t,n,r,i,a,o=Q.plaster){let[s,c]=[Math.sin(a),Math.cos(a)],l=i*.55;e.taper([t-s*l,r,n-c*l],[t,r,n],i*.35,i,Q.metal),e.taper([t,r,n],[t+s*l,r,n+c*l],i,i,Q.metal,o)}function rx(e,t,n,r,i,a){let o=i+.75;e.beam([t,r,n],[t,r+o+.3,n],.05,Q.darkMetal,8),e.block({r:[t-.35,t+.35],f:[n-.35,n+.35],y:[r,r+.1],finish:{side:Q.darkMetal},solid:!1}),nx(e,t+Math.sin(a)*i*.65,n+Math.cos(a)*i*.65,r+o,i,a),e.collider([t-.3,t+.3],[n-.3,n+.3],[r,r+o+i],p8),e.within(t,n,-a).collider([-i,i],[i*.1,i*1.2],[r+o-i,r+o+i],p8)}function ix(e,t,n,r,i){i.forEach((a,o)=>{let s=t+(o-(i.length-1)/2)*.55;e.beam([s,r,n],[s,r+a,n],.028,Q.darkMetal,5),e.beam([s-.3,r+a*.72,n],[s+.3,r+a*.72,n],.016,Q.darkMetal,4)})}function ax(e,t,n,r,i,a,o,s=Math.PI,c=1.6){let l=Math.cos(s),u=Math.sin(s),d=(e,a,o)=>[t+l*i*e+u*o,r+a,n+u*i*e-l*o];for(let t of[-.4,0,.4])e.beam(d(t,0,.35),d(t,c+a,.35),.07,Q.darkMetal,6),e.beam(d(t,0,1.5),d(t,c+a*.7,.35),.045,Q.darkMetal,5);for(let t of[c-.06,c+a+.06])e.beam(d(-.5,t,.1),d(.5,t,.1),.09,Q.metal,6);e.sign(t,r+c+a/2,n,s,i,a,o);let f=e.within(t,n,s);f.collider([-i/2,i/2],[-.42,0],[r+c-.15,r+c+a+.15],p8);for(let e of[-.4,0,.4])f.collider([i*e-.07,i*e+.07],[-.42,-.28],[r,r+c],p8)}function ox(e,t,n,r,i){for(let a of t)e.block({r:[a-.45,a+.45],f:[n-.45,n+.45],y:[r,r+i],finish:{side:Q.red,bevel:.06}}),e.block({r:[a-.8,a+.8],f:[n-.8,n+.8],y:[r,r+.3],finish:{side:Q.plaster,bevel:.05}});e.block({r:[t[0]-.9,t[1]+.9],f:[n-.5,n+.5],y:[r+i,r+i+1.3],finish:{side:Q.red,bottom:!0,bevel:.06},solid:!1}),e.sign((t[0]+t[1])/2,r+i+.65,n-.52,Math.PI,5.2,.95,`finish`)}var sx=[{at:[-65,-28],roof:-4,flags:{side:`east`,count:3,color:Z.orange}},{at:[95,-24],roof:-5,flags:{side:`west`,count:3,color:Z.blue}},{at:[-65,-97],roof:.5,board:{art:`tidewater`,on:`roof`,side:`south`,width:11,along:.6}},{at:[-65,-150],roof:-8,board:{art:`lumenor`,on:`roof`,side:`south`,width:11,along:.65}},{at:[-65,-188],roof:16,board:{art:`kestrel`,on:`wall`,side:`south`,width:5.6,along:.72}},{at:[0,-237],roof:2,board:{art:`solvane`,on:`roof`,side:`south`,width:12,along:.42}},{at:[0,-262],roof:7.5,flags:{side:`south`,count:4,color:Z.orange}},{at:[155,-182],flags:{side:`west`,count:4,color:Z.orange}},{at:[209,-183],roof:18,board:{art:`pallas`,on:`wall`,side:`west`,width:14}},{at:[264,-261],roof:11,board:{art:`atelier`,on:`wall`,side:`west`,width:6}},{at:[62,-433],roof:-3,board:{art:`orbital`,on:`roof`,side:`south`,width:12,along:.45}},{at:[95,-394],roof:1,board:{art:`meridian`,on:`wall`,side:`south`,width:5.4,along:.36},flags:{side:`south`,count:4,color:Z.white}},{at:[156,-338],roof:-13,board:{art:`nordvik`,on:`roof`,side:`west`,width:11,along:.4}},{at:[200,-340],roof:-17,flags:{side:`north`,count:4,color:Z.orange}},{at:[260,-433],flags:{side:`south`,count:3,color:Z.orange}},{at:[369,-436],roof:-15,board:{art:`solvane`,on:`roof`,side:`west`,width:12,along:.5}},{at:[415,-388],roof:-6,board:{art:`kestrel`,on:`wall`,side:`west`,width:6.4,along:.6}},{at:[376,-335],roof:-24,board:{art:`tidewater`,on:`roof`,side:`west`,width:12,along:.4}},{at:[-97,-307],roof:-8,crane:{height:40,reach:45,bearing:82}},{at:[399,-258],roof:-6,crane:{height:42,reach:42,bearing:150}},{at:[313,-600],roof:-10,crane:{height:44,reach:48,bearing:300}}];function cx({x0:e,x1:t,z0:n,z1:r}){return sx.find(({at:[i,a]})=>i>e&&i<t&&a>n&&a<r)}var lx={north:0,west:Math.PI/2,south:Math.PI,east:-Math.PI/2};function ux(e,t,n,r){let i=e.x0+(e.x1-e.x0)*n,a=e.z0+(e.z1-e.z0)*n;return t===`north`?{x:i,z:e.z0+r}:t===`south`?{x:i,z:e.z1-r}:{x:t===`west`?e.x0+r:e.x1-r,z:a}}function dx(e,{board:t,flags:n},r,i,a){let o=[];if(t){let{art:n,on:s,side:c,width:l,along:u=.5}=t,d=l/Eb[n];if(s===`wall`){let{x:t,z:i}=ux(r,c,u,-.34);e.sign(t,a-1.6-d/2,-i,lx[c],l,d,n)}else{let{x:t,z:r}=ux(i,c,u,.5);ax(e,t,-r,a,l,d,n,lx[c],1.5);let s=ux(i,c,u,1.5),f=c===`west`||c===`east`;o.push(T3(s.x,s.z,f?3:l+1,f?l+1:3))}}if(n){let t=w3(i,1.2);for(let r=0;r<n.count;r++){let i=n.side===`west`||n.side===`east`?t.z1-t.z0:t.x1-t.x0,{x:s,z:c}=ux(t,n.side,.5+(r-(n.count-1)/2)*3.4/i,-.6);e.flag(s,-c,a,5.2,n.color,2.1),o.push(T3(s,c,.4,.4))}}return o}var fx=class e{state;constructor(e){this.state=e>>>0}static at(t,n,r=0){let i=Math.imul(Math.round(t*4)+4099,73856093),a=Math.imul(Math.round(n*4)+8191,19349663);return new e(i^a^Math.imul(r+1,83492791))}next(){this.state=this.state+0x6d2b79f5>>>0;let e=this.state;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}range(e,t){return e+(t-e)*this.next()}whole(e,t){return Math.floor(this.range(e,t+1))}chance(e){return this.next()<e}pick(e){return e[Math.floor(this.next()*e.length)]}weighted(e){let t=Object.entries(e),n=this.next()*t.reduce((e,[,t])=>e+t,0);for(let[e,r]of t)if((n-=r)<0)return e;return t[t.length-1][0]}},px={color:Z.white},mx={color:Z.chalk},hx=[Z.mist,Z.chalk,Z.steel,Z.orange,Z.blue],gx=class{area;random;taken;constructor(e,t,n){this.area=e,this.random=t,this.taken=[...n]}place(e,t,n=1.1){let{area:r,random:i}=this,a=b3(r)-e,o=x3(r)-t;if(a<0||o<0)return null;for(let s=0;s<14;s++){let s=r.x0+a*i.next(),c=r.z0+o*i.next(),l=y3(s,s+e,c,c+t);if(!this.taken.some(e=>e6(l,e,n)))return this.taken.push(l),l}return null}placeEitherWay(e,t,n){let r=this.random.chance(.5);return this.place(r?e:t,r?t:e,n)??this.place(r?t:e,r?e:t,n)}};function _x(e,t,n,r=[]){let{area:i,y:a}=t,o=t.ceiling-a,s=b3(i)*x3(i),c=new gx(w3(i,.9),n,r),l=(e,t)=>Math.min(t,Math.floor(s/e*n.range(.6,1.4)+.5));for(let r=l(480,2);r>0&&o>2.8;r--){let r=c.placeEitherWay(n.range(5,9.5),n.range(3.6,6));r&&yx(e,r,a,Math.min(o-.1,n.range(2.7,3.9)),t.ceiling,n)}let u=a<e.viewers.top;if(o>1.9){for(let t=l(260,4);t>0;t--)Sx(e,c,a,n);for(let t=l(900,1);t>0&&o>4.4;t--)t5(e,c,a,n)}if(o>3)for(let t=l(700,2);t>0;t--)n5(e,c,a,o,n);if(o>2.2)for(let t=l(600,2);t>0;t--)r5(e,c,a,n);if(u){if(o>1.4)for(let t=l(500,2);t>0;t--)wx(e,c,a,n);for(let t=l(420,2);t>0;t--)Tx(e,c,a,n);for(let t=l(400,2);t>0;t--)e5(e,c,a,n);for(let t=l(170,7);t>0;t--){let t=c.place(.7,.7,.8);t&&Cx(e,S3(t),C3(t),a,n.range(.5,1))}for(let t=l(700,1);t>0;t--){let t=c.place(1.1,1.1);t&&e.block(t,a,a+.32,Q.metal,mx)}}}function vx(e,t,n){let{area:r,y:i}=t,a=t.ceiling-i;if(a<1.6||i>e.viewers.top+6)return;let o=new gx(w3(r,1.4),n,[]),s=a>3?o.placeEitherWay(n.range(7,14),n.range(5,8)):null;s&&e.block(s,i,i+Math.min(a,n.range(2.8,4.4)),n.pick([mx,px,Q.louver,Q.ribbed]),mx);for(let t=n.whole(1,3);t>0;t--){let t=o.placeEitherWay(n.range(3,7),n.range(1.8,2.6));t&&e.block(t,i,i+n.range(1.2,1.6),Q.louver,{color:Z.slate})}}function yx(e,t,n,r,i,a){let o=a.weighted({none:.8,orange:.13,blue:.07}),s=o===`none`?a.pick([Q.wall,Q.wall,Q.ribbed,mx]):{color:Z[o]},c=n+r;e.walls(t,n,c-.22,s),e.block(w3(t,-.16),c-.22,c,px,{...Q.roof,seed:a.whole(1,40)});let l=a.range(.15,.6),u=(l+.3+a.range(0,.15))%1;bx(e,t,(e,t,i)=>{let a=n=>e+(t-e)*n;i(a(l)-.5,a(l)+.5,n+.05,n+2.1,Q.darkMetal),u<.72&&i(a(u),Math.min(a(u)+2.4,t-.3),n+r*.36,n+r*.8,Q.louver)});let d=w3(t,.35);i-c>1.6&&a.chance(.6)?xx(e,T3(d.x0+a.range(.3,.7)*b3(d),d.z0+a.range(.3,.7)*x3(d),1.9,1.9),c,1.3):Cx(e,S3(d),C3(d),c,.6),i-c>1.2&&a.chance(.45)&&i5(e,d,c)}function bx(e,t,n){let r=.05;n(t.x0,t.x1,(n,i,a,o,s)=>e.south(t.z1+r,n,i,a,o,s)),n(t.x0,t.x1,(n,i,a,o,s)=>e.north(t.z0-r,n,i,a,o,s)),n(t.z0,t.z1,(n,i,a,o,s)=>e.west(t.x0-r,n,i,a,o,s)),n(t.z0,t.z1,(n,i,a,o,s)=>e.east(t.x1+r,n,i,a,o,s))}function xx(e,t,n,r){e.walls(w3(t,.12),n,n+.22,Q.darkMetal),e.walls(t,n+.22,n+r,Q.louver);let i=b3(t),a=x3(t),o=Math.max(1,Math.round(Math.max(i,a)/Math.min(i,a)));for(let s=0;s<o;s++){let[c,l]=[s/o,(s+1)/o],u=i>a?{...t,x0:t.x0+i*c,x1:t.x0+i*l}:{...t,z0:t.z0+a*c,z1:t.z0+a*l};e.deck(u,n+r,Q.fan)}}function Sx(e,t,n,r){let i=r.chance(.35),a=i?r.range(2,2.5):r.range(1.1,1.5),o=i?a:a*.8,s=i?.12:.5,c=r.whole(i?2:3,i?4:6),l=r.whole(1,i?1:2),u=i?r.range(1.5,1.85):r.range(1,1.25),d=t.placeEitherWay(c*(a+s)-s,l*(o+.9)-.9);if(!d)return;let f=b3(d)>x3(d);for(let t=0;t<c;t++)for(let r=0;r<l;r++){let i=t*(a+s),c=r*(o+.9),[l,p]=f?[d.x0+i,d.z0+c]:[d.x0+c,d.z0+i];xx(e,y3(l,l+(f?a:o),p,p+(f?o:a)),n,u)}}function Cx({kit:e},t,n,r,i){e.cylinder(t,n,.2,r,r+i,Q.metal,{sides:6,cap:!1}),e.cylinder(t,n,.38,r+i,r+i+.24,Q.metal,{sides:8,topRadius:.06,cap:!1})}function wx(e,t,n,r){let i=r.range(.7,1.05),a=t.placeEitherWay(r.range(5,11),i);if(!a)return;let o=b3(a)>x3(a),s=n+.45,c=e=>o?{...a,x0:e===0?a.x0:a.x1-i,x1:e===0?a.x0+i:a.x1}:{...a,z0:e===0?a.z0:a.z1-i,z1:e===0?a.z0+i:a.z1};for(let t of[0,1])e.walls(c(t),n,s,Q.metal);e.block(a,s,s+i*.8,{color:Z.chalk,pattern:X.panel,a:1.6,b:3},mx)}function Tx(e,t,n,r){if(r.chance(.5)){let i=t.placeEitherWay(r.range(4,8),r.range(2.5,4));i&&e.block(i,n,n+.35,Q.metal,Q.skylight);return}let i=r.whole(2,4),a=t.placeEitherWay(i*2.6-.8,r.range(4,6.5));if(!a)return;let o=b3(a)>x3(a);for(let t=0;t<i;t++){let r=t*2.6;Ex(e,o?{...a,x0:a.x0+r,x1:a.x0+r+1.8}:{...a,z0:a.z0+r,z1:a.z0+r+1.8},n)}}function Ex(e,t,n){let{kit:r}=e,i=n+.28,a=i+.75;e.walls(t,n,i,Q.metal);let[o,s]=[b3(t),x3(t)],c=Math.hypot(Math.min(o,s)/2,a-i);if(o>s){let e=C3(t);r.face([[t.x0,a,e],[t.x0,i,t.z1],[t.x1,i,t.z1],[t.x1,a,e]],[o,c],Q.skylight),r.face([[t.x1,a,e],[t.x1,i,t.z0],[t.x0,i,t.z0],[t.x0,a,e]],[o,c],Q.skylight),r.face([[t.x0,a,e],[t.x0,i,t.z0],[t.x0,i,t.z1],[t.x0,a,e]],[s,c],Q.metal),r.face([[t.x1,a,e],[t.x1,i,t.z1],[t.x1,i,t.z0],[t.x1,a,e]],[s,c],Q.metal)}else{let e=S3(t);r.face([[e,a,t.z1],[t.x1,i,t.z1],[t.x1,i,t.z0],[e,a,t.z0]],[s,c],Q.skylight),r.face([[e,a,t.z0],[t.x0,i,t.z0],[t.x0,i,t.z1],[e,a,t.z1]],[s,c],Q.skylight),r.face([[e,a,t.z1],[t.x0,i,t.z1],[t.x1,i,t.z1],[e,a,t.z1]],[o,c],Q.metal),r.face([[e,a,t.z0],[t.x1,i,t.z0],[t.x0,i,t.z0],[e,a,t.z0]],[o,c],Q.metal)}}function e5({kit:e},t,n,r){let i=r.whole(2,3),a=.42,o=t.placeEitherWay(r.range(6,14),i*a,.5);if(!o)return;let s=b3(o)>x3(o);for(let t=0;t<i;t++){let i=r.range(.09,.15),c=(t+.5)*a,l=n+.14+i,u={color:r.pick(hx)};s?e.beam([o.x0,l,o.z0+c],[o.x1,l,o.z0+c],i,u,6):e.beam([o.x0+c,l,o.z0],[o.x0+c,l,o.z1],i,u,6)}}function t5({kit:e},t,n,r){let i=r.range(1.2,1.7),a=t.place(i*2,i*2);if(!a)return;let[o,s]=[S3(a),C3(a)],c=1.3,l=r.range(1.9,2.5),u=i*.66;for(let[t,r]of[[-1,-1],[1,-1],[1,1],[-1,1]])e.beam([o+t*u,n,s+r*u],[o+t*u,n+c,s+r*u],.08,Q.darkMetal,4);e.cylinder(o,s,i,n+c,n+c+l,Q.ribbed,{sides:14,cap:!1}),e.cylinder(o,s,i*1.05,n+c+l,n+c+l+.45,Q.metal,{sides:14,topRadius:.1,cap:!1})}function n5({kit:e},t,n,r,i){let a=i.whole(1,4),o=t.placeEitherWay(a*.8,.4);if(!o)return;let s=b3(o)>x3(o);for(let t=0;t<a;t++){let a=Math.min(r-.2,i.range(3,7)),c=(t+.5)*.8,[l,u]=s?[o.x0+c,o.z0+.2]:[o.x0+.2,o.z0+c];e.beam([l,n,u],[l,n+a,u],.045,Q.darkMetal,4),e.beam([l-.35,n+a*.75,u],[l+.35,n+a*.75,u],.03,Q.darkMetal,3)}}function r5({kit:e},t,n,r){let i=r.range(.6,1.1),a=t.place(i*2,i*2);if(!a)return;let[o,s]=[S3(a),C3(a)],c=n+i+.5;e.beam([o,n,s],[o,c,s],.07,Q.darkMetal,4);let l=[.32,.6,.73],u=i*.4;e.taper([o,c,s],[o+l[0]*u,c+l[1]*u,s+l[2]*u],i*.2,i,mx,12,px)}function i5({kit:e},t,n,r=px){let i=1.05,a=[[t.x0,t.z0],[t.x1,t.z0],[t.x1,t.z1],[t.x0,t.z1]];a.forEach(([t,o],s)=>{let[c,l]=a[(s+1)%4],u=Math.max(1,Math.round(Math.hypot(c-t,l-o)/2.2));for(let a=0;a<u;a++){let[s,d]=[t+(c-t)*a/u,o+(l-o)*a/u];e.beam([s,n,d],[s,n+i,d],.035,r,3)}for(let a of[i,i*.5])e.beam([t,n+a,o],[c,n+a,l],.035,r,3)})}var a5={slab:.24,stepped:.28,slant:.16,round:.12,twin:.1,portal:.1};function o5(e,t,n,r,i){let a=d6(r.weighted(i.facades),r,i.storey),o=r.weighted(a5),{kit:s}=e,c=S3(t),l=C3(t),u=b3(t),d=x3(t),f=i.from??-96,p=n-f;switch(o){case`round`:{let e=Math.min(u,d)/2;s.cylinder(c,l,e,f,n,a.facade,{sides:20,cap:!1}),s.cylinder(c,l,e*.72,n,n+p*.06,a.trim,{sides:16,cap:!1});break}case`slant`:{let i=n-p*r.range(.1,.22);e.walls(t,f,i,a.facade);let o=r.pick([0,Math.PI/2,Math.PI,-Math.PI/2]),[m,h]=o===0||o===Math.PI?[u,d]:[d,u];s.ramp({x:c,z:l,w:m,d:h,y0:i,y1:n,yaw:o},i+.5,{side:a.facade,top:a.trim});break}case`stepped`:{let i=t,o=f;for(let t of[.62,.84,1]){let n=f+p*t;e.block(i,o,n,a.facade,a.trim),o=n,i=w3(i,u*.13,d*.13)}r.chance(.6)&&s.beam([c,n,l],[c,n+p*.2,l],.02*u,{color:Z.mist},5);break}case`twin`:{let r=u*.38;e.block({...t,x1:t.x0+r},f,n,a.facade,a.trim),e.block({...t,x0:t.x1-r},f,n-p*.07,a.facade,a.trim),e.block(y3(t.x0+r,t.x1-r,l-d*.2,l+d*.2),n-p*.4,n-p*.34,a.trim);break}case`portal`:{let r=u*.28,i=n-p*.14;e.walls({...t,x1:t.x0+r},f,i,a.facade),e.walls({...t,x0:t.x1-r},f,i,a.facade),e.block(t,i,n,a.facade,a.trim);break}case`slab`:e.block(t,f,n,a.facade,a.trim),e.block(w3(t,u*.16,d*.16),n,n+p*.035,a.trim)}}var s5=.9,c5=.95,l5=.42,u5=4,d5={ribbon:.3,bands:.16,punched:.28,glass:.1,grid:.08,dark:.08},f5={glass:.5,bands:.2,ribbon:.14,grid:.08,dark:.08};function p5(e,t){let n=fx.at(S3(t),C3(t),3),r=t.tier===`low`?1.35:1,i=d6(n.weighted(d5),n,r),a=g5(e,t,t.roof,t.ceiling,i);if(t.tower===void 0){vx(e,a,n);return}let o=e=>Math.min(e*.72,n.range(25,36));o5(e,T3(S3(t),C3(t),o(b3(t)),o(x3(t))),t.tower,n,{facades:f5,storey:r,from:t.roof})}function m5(e,t,n){let r=fx.at(S3(n),C3(n),3),i=d6(r.weighted(d5),r);if(n.highlight){let{highlight:a}=n,o=g5(e,n,n.roof,n.ceiling,i);a.crane?function(e,t,n,r){let i=o6(e,w3(r,1.2),t.roof,3);c6(e.kit,r.x0+5,r.z1-5,i,n)}(e,n,a.crane,o.area):_x(e,o,r,dx(t,a,n,o.area,n.roof));return}let a=Math.max(b3(n),x3(n)),o=Math.min(b3(n),x3(n)),s=r.weighted({plain:.3,stepped:a>24?.36:0,penthouse:o>17?.34:0}),c=r.weighted({none:.84,storey:.05,awnings:.11});if(s===`stepped`){let[t,a]=v5(n,r.range(.36,.64),r.chance(.5));h5(e,t,n.roof,n.ceiling,i,r),h5(e,a,n.roof-r.range(4,12),n.ceiling,i,r)}else if(s===`penthouse`){let t=n.roof-u5,a=g5(e,n,t,n.ceiling,i),o=w3(n,r.range(2.6,4.6),r.range(2.6,4.6));_5(e,o,t,n,r),_x(e,{...a,ceiling:t+1.6},r,[o])}else h5(e,n,n.roof,n.ceiling,i,r);let l=(s===`penthouse`?n.roof-u5:n.roof)-s5;c===`storey`&&function(e,t,n,r){e.walls(w3(t,-.09),n-3.7,n,{color:Z.orange,pattern:X.punched,a:r.range(2,3),b:3.7,seed:r.whole(1,90)})}(e,n,l,r),c===`awnings`&&y5(e,n,l,r)}function h5(e,t,n,r,i,a){_x(e,g5(e,t,n,r,i),a)}function g5(e,t,n,r,i,a=-96){e.walls(t,a,n-s5+.1,i.facade),e.rim(w3(t,-.14),n-s5,n,n+c5,l5,i.trim,i.upstand,i.trim);let o=w3(t,.27999999999999997);return e.deck(o,n,{...Q.roof,seed:Math.round(t.x0*7)%50}),{area:o,y:n,ceiling:r}}function _5(e,t,n,r,i){let a=i.weighted({glass:.4,dark:.26,orange:.14,pale:.2}),o={glass:{color:Z.glass,pattern:X.curtain,a:1.9,b:u5,seed:i.whole(1,90)},dark:{color:2898503,pattern:X.ribbon,a:2.2,b:u5,seed:i.whole(1,90)},orange:{color:Z.orange,pattern:X.punched,a:2.4,b:u5,seed:i.whole(1,90)},pale:{color:Z.white,pattern:X.punched,a:2.4,b:u5,seed:i.whole(1,90)}},s=.35,c=n+u5;e.walls(t,n,c-s,o[a]);let l=w3(t,-.9);e.block(l,c-s,c,Q.plaster,{...Q.roof,seed:i.whole(1,40)}),i.chance(.4)&&i5(e,w3(l,.3),c),_x(e,{area:w3(l,.4),y:c,ceiling:r.ceiling},i)}function v5(e,t,n){let r=e.x0+b3(e)*t,i=e.z0+x3(e)*t,a=b3(e)>x3(e)?[{...e,x1:r},{...e,x0:r}]:[{...e,z1:i},{...e,z0:i}];return n?[a[1],a[0]]:a}function y5(e,t,n,r){let i={color:r.chance(.75)?Z.orange:Z.blue},a=1.3,o=.75,{x0:s,x1:c,z0:l,z1:u}=t,{kit:d,viewers:f}=e;for(let e=r.whole(1,2);e>0;e--){let t=n-.2-(e-1)*3.7,r=t-o,p=Math.hypot(a,o);f.z1>u&&d.face([[s,t,u],[s,r,u+a],[c,r,u+a],[c,t,u]],[c-s,p],i),f.z0<l&&d.face([[c,t,l],[c,r,l-a],[s,r,l-a],[s,t,l]],[c-s,p],i),f.x0<s&&d.face([[s,t,l],[s-a,r,l],[s-a,r,u],[s,t,u]],[u-l,p],i),f.x1>c&&d.face([[c,t,u],[c+a,r,u],[c+a,r,l],[c,t,l]],[u-l,p],i)}}var b5=17,x5=21,S5=12,C5=-28.5,w5=1.5,T5=1.2,E5=.012,e7=class{roofs;extent;cables;lookouts;landmark;constructor(e){let t=(e,t)=>Math.abs(e-t)<.05;this.roofs=e.site.footprints.map(({minX:n,maxX:r,minZ:i,maxZ:a})=>({plot:y3(n,r,i,a),top:Math.max(...e.site.collision.solids.filter(e=>t(e.minX,n)&&t(e.maxX,r)&&t(e.minZ,i)&&t(e.maxZ,a)).map(e=>e.top))}));let n=this.roofs.map(e=>e.plot);this.extent=y3(Math.min(...n.map(e=>e.x0)),Math.max(...n.map(e=>e.x1)),Math.min(...n.map(e=>e.z0)),Math.max(...n.map(e=>e.z1))),this.cables=e.ziplines,this.landmark=e.landmark,this.lookouts=[e.sections.start,e.sections.vents].map(e=>{let{x:t,z:n}=e.at(0,10);return this.roofs.find(({plot:e})=>t>e.x0&&t<e.x1&&n>e.z0&&n<e.z1)})}distance(e){let t=1/0;for(let n of this.roofs)t=Math.min(t,E3(e,n.plot));return Math.min(t,this.cableGap(e))}levelNear(e){let t=1/0,n=0;for(let r of this.roofs){let i=E3(e,r.plot);i>=t||(t=i,n=r.top)}return n}isTooClose(e,t=7){return this.roofs.some(n=>e6(e,n.plot,t))}ceiling(e){let t=1/0;for(let n of this.roofs)E3(e,n.plot)<b5&&(t=Math.min(t,n.top-x5));return this.cableGap(e)<S5&&(t=Math.min(t,C5)),Math.min(t,this.sightLimit(e),this.shadeLimit(e))}cableGap(e){let t=1/0;for(let{ax:n,az:r,bx:i,bz:a,length:o}of this.cables){let s=Math.ceil(o/2);for(let o=0;o<=s;o++){let c=n+(i-n)*o/s,l=r+(a-r)*o/s;t=Math.min(t,E3(e,y3(c,c,l,l)))}}return t}sightLimit(e){let{landmark:t}=this,n=(e,t)=>{let n=[[t.x0,t.z0],[t.x1,t.z0],[t.x0,t.z1],[t.x1,t.z1]].map(([t,n])=>Math.atan2(n-e.z,e.x-t));return[Math.min(...n),Math.max(...n)]},r=1/0;for(let{plot:i}of this.lookouts){let a=Math.hypot(Math.max(t.x-i.x0,t.x-i.x1),Math.max(i.z1-t.z,i.z0-t.z)),o=E3(e,y3(t.x,t.x,t.z,t.z));if(e.x0<t.x&&o<a){let[s,c]=n(t,i),[l,u]=n(t,y3(e.x0,Math.min(e.x1,t.x-1),e.z0,e.z1));l<c+.012&&u>s-.012&&(r=Math.min(r,w5+(1-o/a)*(t.y+2-w5)-T5))}let s={x:(i.x0+i.x1)/2,z:(i.z0+i.z1)/2},c=Math.atan2(t.x-s.x,s.z-t.z),l={x:(e.x0+e.x1)/2-s.x,z:s.z-(e.z0+e.z1)/2},u=Math.hypot(l.x,l.z);Math.abs(Math.atan2(l.x,l.z)-c)<.16&&u>Math.hypot(t.x-s.x,t.z-s.z)&&(r=Math.min(r,w5+u*E5))}return r}shadeLimit(e){let t=-uy.x/uy.y,n=-uy.z/uy.y,r=1/0;for(let{plot:i,top:a}of this.roofs){let o=0,s=1/0;for(let[r,a,c,l,u]of[[i.x0,i.x1,e.x0,e.x1,t],[i.z0,i.z1,e.z0,e.z1,n]]){let e=[(r-l)/u,(a-c)/u];o=Math.max(o,Math.min(...e)),s=Math.min(s,Math.max(...e))}o<s&&(r=Math.min(r,a+o))}return r}},t7=130,n7=380,r7=5.6,i7=210,a7=[y3(23,54.5,-30,22),y3(23,54.5,-74,-33.5),y3(24,54.5,-113.5,-78),y3(23.5,53,-166,-132),y3(57,82.5,-160,-132),y3(87,112,-166,-132),y3(42,67,-238,-204.5),y3(42,66,-286,-243),y3(42,70,-320,-291),y3(42,82,-350,-327.5),y3(138,152,-402,-374),y3(138,175,-449,-417),y3(180.5,221,-449,-416.5),y3(226,273,-449,-416.5),y3(278,330,-449,-419)];function o7(e,t){let n=e.filter(e=>!t.isTooClose(e,0)),r=[];for(let e of[...a7,...n]){let n=fx.at(S3(e),C3(e),1),i=t.distance(e),a=i<t7?42:i<n7?48:62,o=a7.includes(e)?0:n.range(.6,2.2);for(let i of s7(w3(e,o),n,a))r.push(c7(i,t))}return r}function s7(e,t,n){let r=b3(e)>=x3(e),i=r?b3(e):x3(e);if(i<=n)return[e];let a=t.chance(.35)?0:t.range(2.4,5.5),o=(i-a)*t.range(.38,.62),[s,c]=r?[{...e,x1:e.x0+o},{...e,x0:e.x0+o+a}]:[{...e,z1:e.z0+o},{...e,z0:e.z0+o+a}];return[...s7(s,t,n),...s7(c,t,n)]}function c7(e,t){let n=fx.at(S3(e),C3(e),2),r=t.distance(e),i=t.ceiling(e),a=cx(e),o=a?.roof??(r<t7?function(e,t){let n=t.weighted({below:.6,level:.26,above:.14});return n===`below`?e-t.range(6,30):e+(n===`level`?t.range(-5,3):t.range(6,24))}(t.levelNear(e),n):l7(e,r,n)),s=Math.max(-86,Math.min(o,i-r7)),c=n.range(26,74)+r*.055,l=!a&&r>i7&&n.chance(.05)&&c<i;return{...e,distance:r,ceiling:i,highlight:a,roof:l?Math.min(s,-44):s,tower:l?c:void 0,tier:r<t7||a?`near`:r<n7?`mid`:`low`}}function l7(e,t,n){let r=S3(e),i=C3(e),a=-30+(Math.sin(r*.011+1.3)*Math.cos(i*.013-.4)+.5*Math.sin(r*.027-i*.019))*15+n.range(-15,15);return n.chance(.13)&&t>170?a+n.range(20,52):a}var u7=class{kit;viewers;constructor(e,t){this.kit=e,this.viewers=t}west(e,t,n,r,i,a){this.viewers.x0>=e||this.kit.face([[e,i,t],[e,r,t],[e,r,n],[e,i,n]],[n-t,i-r],v3(a,n-t))}east(e,t,n,r,i,a){this.viewers.x1<=e||this.kit.face([[e,i,n],[e,r,n],[e,r,t],[e,i,t]],[n-t,i-r],v3(a,n-t))}north(e,t,n,r,i,a){this.viewers.z0>=e||this.kit.face([[n,i,e],[n,r,e],[t,r,e],[t,i,e]],[n-t,i-r],v3(a,n-t))}south(e,t,n,r,i,a){this.viewers.z1<=e||this.kit.face([[t,i,e],[t,r,e],[n,r,e],[n,i,e]],[n-t,i-r],v3(a,n-t))}walls(e,t,n,r){this.west(e.x0,e.z0,e.z1,t,n,r),this.east(e.x1,e.z0,e.z1,t,n,r),this.north(e.z0,e.x0,e.x1,t,n,r),this.south(e.z1,e.x0,e.x1,t,n,r)}deck(e,t,n){t>=this.viewers.top||this.kit.face([[e.x0,t,e.z0],[e.x0,t,e.z1],[e.x1,t,e.z1],[e.x1,t,e.z0]],[b3(e),x3(e)],n)}block(e,t,n,r,i=r){this.walls(e,t,n,r),this.deck(e,n,i)}rim(e,t,n,r,i,a,o,s){if(this.walls(e,t,r,a),r>=this.viewers.top)return;let c=w3(e,i);this.east(c.x0,c.z0,c.z1,n,r,o),this.west(c.x1,c.z0,c.z1,n,r,o),this.south(c.z0,c.x0,c.x1,n,r,o),this.north(c.z1,c.x0,c.x1,n,r,o);let{kit:l}=this;l.face([[e.x0,r,e.z0],[e.x0,r,e.z1],[c.x0,r,c.z1],[c.x0,r,c.z0]],[i,x3(e)],s),l.face([[c.x1,r,c.z0],[c.x1,r,c.z1],[e.x1,r,e.z1],[e.x1,r,e.z0]],[i,x3(e)],s),l.face([[e.x0,r,e.z0],[c.x0,r,c.z0],[c.x1,r,c.z0],[e.x1,r,e.z0]],[b3(e),i],s),l.face([[c.x0,r,c.z1],[e.x0,r,e.z1],[e.x1,r,e.z1],[c.x1,r,c.z1]],[b3(e),i],s)}},d7=y3(-590,1e3,-1e3,470),f7=(e,t,n,r)=>({near:e,far:t,from:n,to:r}),p7=(e,t,n=d7.z0,r=d7.z1)=>f7(e,t,n,r),m7=(e,t,n=d7.x0,r=d7.x1)=>f7(e,t,n,r),h7=[p7(-516,-496),p7(-422,-400),p7(-324,-304),p7(-230,-208),p7(-138,-118),p7(-44,-22),p7(56,76,-130),p7(20,40,d7.z0,-202),p7(114,136),p7(222,242,-372),p7(232,252,d7.z0,-451),p7(332,354),p7(430,450),p7(524,546),p7(620,640),p7(716,738),p7(812,832),p7(906,928)],g7=[m7(380,400),m7(290,310),m7(200,222),m7(112,132),m7(24,44),m7(-58,-40,d7.x0,-22),m7(-58,-40,56),m7(-130,-115),m7(-222,-202,d7.x0,40),m7(-222,-202,114),m7(-292,-274,d7.x0,40),m7(-292,-274,114),m7(-372,-352),m7(-473,-451),m7(-561,-541),m7(-653,-631),m7(-743,-723),m7(-835,-813),m7(-925,-905)],_7={color:5989486},v7={color:5989486,pattern:X.street},y7={color:0x9aa4ae,pattern:X.panel,a:2.4,b:2.4},b7=260,x7=(e,t)=>t.near<e.to&&t.far>e.from&&e.near<t.to&&e.far>t.from;function S7(e,t){let n=[],r=e.from;for(let i of t.filter(t=>x7(e,t)).sort((e,t)=>e.near-t.near))i.near>r&&n.push([r,i.near]),r=Math.max(r,i.far);return e.to>r&&n.push([r,e.to]),n}function C7(){let e=[...new Set([d7.x0,d7.x1,...h7.flatMap(e=>[e.near,e.far])])].sort((e,t)=>e-t),t=[...new Set([d7.z0,d7.z1,...g7.flatMap(e=>[e.near,e.far])])].sort((e,t)=>e-t),n=(e,t)=>h7.some(n=>e>n.near&&e<n.far&&t>n.from&&t<n.to)||g7.some(n=>t>n.near&&t<n.far&&e>n.from&&e<n.to),r=[],i=new Map;for(let a=0;a+1<t.length;a++){let o=t[a],s=t[a+1],c=new Map;for(let t=0;t+1<e.length;t++){if(n((e[t]+e[t+1])/2,(o+s)/2))continue;let a=t;for(;t+2<e.length&&!n((e[t+1]+e[t+2])/2,(o+s)/2);)t++;let l=`${a},${t}`,u=i.get(l)??y3(e[a],e[t+1],o,s);u.z1=s,i.has(l)||r.push(u),c.set(l,u)}i=c}return r}function w7(e,t,n,r){let i=t.x1-t.x0,a=t.z1-t.z0;r===`x`?e.face([[t.x0,-96,t.z0],[t.x0,-96,t.z1],[t.x1,-96,t.z1],[t.x1,-96,t.z0]],[i,a],n):e.face([[t.x0,-96,t.z1],[t.x1,-96,t.z1],[t.x1,-96,t.z0],[t.x0,-96,t.z0]],[a,i],n)}function T7(e,t){for(let t of h7){for(let[n,r]of S7(t,g7)){let i=Math.ceil((r-n)/b7);for(let a=0;a<i;a++){let o=e=>n+(r-n)*e/i;w7(e,y3(t.near,t.far,o(a),o(a+1)),v7,`x`)}}for(let n of g7)x7(t,n)&&w7(e,y3(t.near,t.far,n.near,n.far),_7,`x`)}for(let t of g7)for(let[n,r]of S7(t,h7))w7(e,y3(n,r,t.near,t.far),v7,`z`);for(let n of t)w7(e,n,y7,`x`)}var E7=[{x:-170,z:-1330,reach:300,count:17,peak:250},{x:1240,z:-640,reach:230,count:12,peak:200},{x:1500,z:-90,reach:260,count:13,peak:215},{x:-1080,z:-560,reach:260,count:13,peak:210},{x:-820,z:620,reach:240,count:10,peak:170},{x:260,z:1020,reach:280,count:13,peak:200},{x:1150,z:700,reach:220,count:9,peak:160}],e9=2600,t9={facades:{bands:.4,ribbon:.2,glass:.24,dark:.08,punched:.08},storey:2};function n9(e,t){let n=[d7];for(let t of E7)r9(e,t,n);i9(e,t,n);let r=3100,{x0:i,x1:a,z0:o,z1:s}=d7,c={color:8226705};for(let t of[y3(-3100,r,-3100,o),y3(-3100,r,s,r),y3(-3100,i,o,s),y3(a,r,o,s)])e.deck(t,-96,c)}function r9(e,t,n){let r=fx.at(t.x,t.z,7);for(let i=0,a=0;i<t.count&&a<t.count*12;a++){let a=Math.sqrt((i+.5)/t.count),o=i*2.39996+r.range(-.4,.4),s=T3(t.x+Math.cos(o)*a*t.reach,t.z+Math.sin(o)*a*t.reach,r.range(34,58),r.range(34,58));n.some(e=>e6(s,e,8))||(n.push(s),o5(e,s,t.peak*(1-.72*a)*r.range(.8,1.08)+20,r,t9),i++)}}function i9(e,t,n){let r={x:(t.extent.x0+t.extent.x1)/2,z:(t.extent.z0+t.extent.z1)/2},i=[Z.white,Z.chalk,0xd3dde6,Z.mist].map((e,t)=>({color:e,pattern:X.ribbon,a:6,b:6.4,seed:t}));for(let a=780;a<e9;a*=1.13){let o=a*.075+36,s=Math.floor(Math.PI*2*a/o);for(let c=0;c<s;c++){let l=(c+.5)/s*Math.PI*2,u=fx.at(a,c,11),d=a*u.range(.96,1.08),f=T3(r.x+Math.cos(l)*d,r.z+Math.sin(l)*d,o*u.range(.55,.85),o*u.range(.5,.8));if(n.some(e=>e6(f,e,4)))continue;let p=u.chance(.14)?u.range(8,46):u.range(-52,4),m=Math.min(p,t.ceiling(f));e.block(f,-96,m,u.pick(i),{color:Z.white})}}}var a9=[1.7,5.1],o9=4.05,s9=260,c9=14,l9=[Z.white,Z.white,Z.white,Z.chalk,Z.steel,Z.steel,Z.slate,Z.ink,Z.blue,Z.yellow,Z.orange],u9=class{extent;moving=[];parked=[];mesh=null;constructor(e){this.extent=e;for(let t of h7)t.far<e.x0-s9||t.near>e.x1+s9||t.from===d7.z0&&t.to===d7.z1&&this.drive(t);for(let t of g7)t.far>e.z0-s9&&t.near<e.z1+s9&&this.park(t)}drive(e){let t=(e.near+e.far)/2;for(let n of[-1,1])for(let r of a9){let i=fx.at(e.near,n*r*10,21),a=r===a9[0]?13:10.5;for(let e=d7.z0+i.range(8,40);e<d7.z1-8;e+=i.range(11,90))this.moving.push(d9(i,{x:t-n*r,z:e,heading:n,speed:a,sideways:!1}))}}park(e){let{extent:t}=this,n=Math.max(e.from,t.x0-s9),r=Math.min(e.to,t.x1+s9);for(let t of[e.near+o9,e.far-o9]){let i=fx.at(t,e.from,22);for(let e=n+6;e<r-6;e+=i.chance(.72)?6:i.range(9,24))h7.some(n=>e>n.near-9&&e<n.far+9&&t>n.from&&t<n.to)||this.parked.push(d9(i,{x:e,z:t,heading:0,speed:0,sideways:!0}))}}build(e){let t=f9(),n=p9(t,e,this.parked);n.matrixAutoUpdate=!1,this.mesh=p9(t,e,this.moving),this.mesh.instanceMatrix.setUsage(wi);for(let e of[n,this.mesh])e.userData.moving=!0,e.frustumCulled=!1,e.receiveShadow=!0;return[n,this.mesh]}update(e){if(!this.mesh)return;let{array:t}=this.mesh.instanceMatrix,n=d7.z1-d7.z0;this.moving.forEach(({z:r,heading:i,speed:a},o)=>{let s=((r-d7.z0+i*a*e)%n+n)%n,c=Math.min(s,n-s);t[o*16+13]=-96-2.4*Math.max(0,1-c/c9),t[o*16+14]=d7.z0+s}),this.mesh.instanceMatrix.needsUpdate=!0}};function d9(e,t){let n=e.chance(.16);return{...t,van:n,paint:n?e.pick([Z.white,Z.white,Z.chalk,Z.orange]):e.pick(l9)}}function f9(){let e={color:0xffffff},t={x:50,z:50},n=new i3(100);return n.box({...t,w:1.84,d:4.5,y0:.22,y1:.92},{side:e}),n.box({x:t.x,z:t.z+.2,w:1.6,d:2.5,y0:.92,y1:1.5},{side:{color:Z.ink},top:e}),n.build()[0].translate(-t.x,0,-t.z)}function p9(e,t,n){let r=new ef(e,t,n.length),i=new ys,a=new G;return n.forEach((e,t)=>{i.position.set(e.x,-96,e.z),i.rotation.y=e.sideways?Math.PI/2:e.heading>0?Math.PI:0,e.van?i.scale.set(1.12,1.55,1.3):i.scale.setScalar(1),i.updateMatrix(),r.setMatrixAt(t,i.matrix),r.setColorAt(t,a.setHex(e.paint))}),r}var m9=9;function h9(e){let t=new e7(e),n={...w3(t.extent,-10),top:m9},r=new u7(new i3(140),n),i=new u7(new i3(290),n),a=new u7(new i3(1100),n),o=new g3(new d3(r.kit),0,0,0),s=C7();T7(i.kit,s);for(let e of o7(s,t))e.tier===`near`?m5(r,o,e):p5(i,e);n9(a,t);let c=new u9(t.extent);return{kit:r.kit,shadowKit:o.site.shadowKit,signs:o.site.signs,flags:o.site.flags,objects:e=>[...[...i.kit.build(),...a.kit.build()].map(t=>{let n=new td(t,e);return n.castShadow=!0,n.receiveShadow=!0,n.matrixAutoUpdate=!1,n}),...c.build(e)],update:e=>c.update(e)}}var g9=`
attribute vec4 aSurface;
attribute vec2 aFace;
varying vec2 vMetres;
varying vec3 vWorld;
flat varying vec4 vSurface;
flat varying vec2 vFace;
flat varying vec3 vFaceNormal;
`,_9=`
vMetres = uv;
vSurface = aSurface;
vFace = aFace;
vec4 cityWorld = vec4(transformed, 1.0);
vec3 cityNormal = objectNormal;
#ifdef USE_INSTANCING
  cityWorld = instanceMatrix * cityWorld;
  cityNormal = mat3(instanceMatrix) * cityNormal;
#endif
vWorld = (modelMatrix * cityWorld).xyz;
vFaceNormal = normalize(mat3(modelMatrix) * cityNormal);
`,v9=`
varying vec2 vMetres;
varying vec3 vWorld;
flat varying vec4 vSurface;
flat varying vec2 vFace;
flat varying vec3 vFaceNormal;
uniform sampler2D uNoise;
${fy}

float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

/**
 * Share of the pixel covered by a repeating bar that is on between lo and hi of
 * each period. This is the exact average, so bars fade to grey instead of
 * flickering once they get thinner than a pixel.
 */
float bars(float x, float lo, float hi) {
  float w = max(fwidth(x), 1e-4);
  float a = x - 0.5 * w;
  float b = x + 0.5 * w;
  float on = hi - lo;
  float ia = floor(a) * on + clamp(fract(a) - lo, 0.0, on);
  float ib = floor(b) * on + clamp(fract(b) - lo, 0.0, on);
  return clamp((ib - ia) / w, 0.0, 1.0);
}

/** A line of the given width centred on every multiple of the period. */
float lines(float x, float period, float width) {
  float half_ = 0.5 * width / period;
  return bars(x / period + 0.5, 0.5 - half_, 0.5 + half_);
}

/** Soft-edged step that is always about a pixel wide. */
float edge(float x) {
  return clamp(x / max(fwidth(x), 1e-4) + 0.5, 0.0, 1.0);
}

/** What a pane of glass mirrors: sky above, a hazy band of rooftops below. */
vec3 mirrored(vec3 dir) {
  vec3 sky = skyWithClouds(normalize(vec3(dir.x, max(dir.y, 0.012), dir.z)), 2.5);
  float azimuth = atan(dir.z, dir.x);
  float skyline = 0.05 + 0.10 * texture2D(uNoise, vec2(azimuth * 1.9, 0.37)).r + 0.07 * texture2D(uNoise, vec2(azimuth * 6.0, 0.71)).g;
  vec3 city = mix(vec3(0.30, 0.44, 0.58), vec3(0.075, 0.150, 0.250), clamp(-dir.y * 2.2 + 0.15, 0.0, 1.0));
  return mix(city, sky, smoothstep(-0.02, 0.03, dir.y - skyline));
}
`,y9=`
int cityPattern = int(vSurface.x + 0.5);
vec2 m = vMetres;
vec2 pitch = vSurface.yz;
float seed = vSurface.w;
vec3 base = diffuseColor.rgb;
float glass = 0.0;
float cityRough = 0.88;
float relief = 0.0;          // Slope along u, for ribs and joints.
vec3 paneTilt = vec3(0.0);
float glassShade = 1.0;
// Dirt is laid out in world metres, so it runs on across joints between boxes.
vec2 onFace = abs(vFaceNormal.y) > 0.5 ? vWorld.xz : vec2(dot(vWorld.xz, vec2(-vFaceNormal.z, vFaceNormal.x)), vWorld.y);
vec3 grime = texture2D(uNoise, onFace * 0.021).rgb;
vec3 fineGrime = texture2D(uNoise, onFace * 0.17).rgb;
base *= 1.0 - 0.05 * (grime.r - 0.35) - 0.035 * (fineGrime.g - 0.5);

if (cityPattern == ${X.roof}) {
  float row = floor(m.x / pitch.x);
  float seam = lines(m.x, pitch.x, 0.022);
  float weld = bars(m.x / pitch.x, 0.0, 0.05);
  float cross_ = lines(m.y + hash21(vec2(row, seed)) * pitch.y, pitch.y, 0.022);
  float sheet = hash21(vec2(row, floor((m.y + hash21(vec2(row, seed)) * pitch.y) / pitch.y) + seed * 7.0));
  base *= 1.0 - 0.055 * sheet;
  base *= 1.0 - 0.38 * max(seam, cross_) - 0.03 * weld;
  // Here and there a repair: a square of newer membrane welded over the old one.
  vec2 plot = m / vec2(4.3, 5.1);
  vec2 plotId = floor(plot) + seed * 3.0;
  float repair = step(0.70, hash21(plotId + 11.3));
  vec2 patchHalf = 0.28 + 0.42 * vec2(hash21(plotId + 2.7), hash21(plotId + 5.9));
  vec2 patchAt = (fract(plot) - 0.25 - 0.5 * vec2(hash21(plotId + 8.1), hash21(plotId + 4.3))) * vec2(4.3, 5.1);
  vec2 patchEdge = patchHalf - abs(patchAt);
  float patchArea = edge(patchEdge.x) * edge(patchEdge.y) * repair;
  float patchRim = patchArea * (1.0 - edge(patchEdge.x - 0.03) * edge(patchEdge.y - 0.03));
  base *= 1.0 - 0.05 * patchArea - 0.16 * patchRim;
  float stain = smoothstep(0.50, 0.80, grime.g) * 0.13 + smoothstep(0.58, 0.85, fineGrime.r) * 0.07;
  base = mix(base, base * vec3(0.76, 0.81, 0.87), stain * 2.0);
  cityRough = 0.80;
} else if (cityPattern == ${X.ribbon} || cityPattern == ${X.punched} || cityPattern == ${X.curtain}) {
  float bay = m.x / pitch.x;
  float storey = m.y / pitch.y;
  vec2 cell = vec2(floor(bay), floor(storey));
  float chance = hash21(cell + seed * 13.7);
  vec2 inside;
  if (cityPattern == ${X.ribbon}) {
    glass = bars(storey, 0.30, 0.80) * (1.0 - lines(m.x, pitch.x, 0.11));
    float margin = min(1.0, vFace.x * 0.06);
    glass *= edge(m.x - margin) * edge(vFace.x - margin - m.x);
    inside = vec2(fract(bay), (fract(storey) - 0.30) / 0.50);
    base *= 1.0 - 0.10 * lines(m.y - 0.80 * pitch.y, pitch.y, 0.10) - 0.05 * lines(m.x, pitch.x * 2.0, 0.03);
  } else if (cityPattern == ${X.punched}) {
    glass = bars(storey, 0.28, 0.74) * bars(bay, 0.20, 0.80);
    inside = vec2((fract(bay) - 0.20) / 0.60, (fract(storey) - 0.28) / 0.46);
    base *= 1.0 - 0.16 * bars(storey, 0.74, 0.79) * bars(bay, 0.17, 0.83);
    base *= 1.0 - 0.06 * lines(m.y, pitch.y, 0.04);
  } else {
    glass = (1.0 - lines(m.x, pitch.x, 0.07)) * (1.0 - lines(m.y, pitch.y, 0.09));
    float spandrel = bars(storey, 0.80, 1.0);
    inside = vec2(fract(bay), fract(storey));
    glassShade = mix(1.0, 0.70, spandrel);
    // The curtain wall's own colour tints the glass; its frame is pale metal.
    base = mix(vec3(0.62, 0.68, 0.74), base, 0.15);
    vec2 wobble = vec2(hash21(cell + 3.1 + seed), hash21(cell + 7.7 + seed)) - 0.5;
    paneTilt = vec3(wobble.x, wobble.y, wobble.x) * 0.030;
  }
  // Glazing sits back in the wall: the head and one jamb throw a shadow on it.
  float detailFade = 1.0 - smoothstep(0.25, 0.9, fwidth(storey) + fwidth(bay));
  if (cityPattern != ${X.curtain}) {
    float recess = max(1.0 - smoothstep(0.0, 0.32, inside.y), 1.0 - smoothstep(0.0, 0.12, inside.x));
    glassShade *= 1.0 - 0.55 * recess * detailFade;
    // Some rooms have their blinds down.
    float blind = step(0.72, chance) * step(inside.y, 0.35 + 0.6 * fract(chance * 17.0));
    base = mix(base, vec3(0.55, 0.60, 0.64), glass * blind * 0.8 * detailFade);
    glass *= 1.0 - 0.62 * blind * detailFade;
  }
} else if (cityPattern == ${X.ribbed}) {
  float wave = m.x / pitch.x;
  float fade = 1.0 - smoothstep(0.15, 0.5, fwidth(wave));
  relief = 0.55 * sin(wave * 6.2831853) * fade;
  base *= 1.0 - 0.10 * bars(wave, 0.40, 0.60);
  cityRough = 0.55;
} else if (cityPattern == ${X.louver}) {
  float slat = m.y / pitch.x;
  float inset = edge(m.x - 0.09) * edge(vFace.x - 0.09 - m.x) * edge(m.y - 0.09) * edge(vFace.y - 0.09 - m.y);
  // Two or three pixels per slat are too few to stay put as the view moves: even them out before that.
  float gap = mix(bars(slat, 0.0, 0.42), 0.42, smoothstep(0.25, 0.50, fwidth(slat)));
  base *= 1.0 - inset * (0.72 * gap + 0.10);
  cityRough = 0.6;
} else if (cityPattern == ${X.skylight}) {
  float frame = max(lines(m.x, pitch.x, 0.08), lines(m.y, pitch.x, 0.08));
  float rim = 1.0 - edge(m.x - 0.07) * edge(vFace.x - 0.07 - m.x) * edge(m.y - 0.07) * edge(vFace.y - 0.07 - m.y);
  glass = 1.0 - max(frame, rim);
  vec2 cell = floor(m / pitch.x);
  vec2 wobble = vec2(hash21(cell + seed), hash21(cell + 5.0 + seed)) - 0.5;
  paneTilt = vec3(wobble.x, 0.0, wobble.y) * 0.035;
  cityRough = 0.5;
} else if (cityPattern == ${X.chevron}) {
  float alongFace = pitch.y == 0.0 ? -m.y : m.x * pitch.y;
  float acrossFace = pitch.y == 0.0 ? abs(m.x - 0.5 * vFace.x) : abs(m.y - 0.5 * vFace.y);
  float mask = bars((alongFace + acrossFace) / pitch.x, 0.0, 0.52);
  base = mix(vec3(0.90, 0.92, 0.94), base, mask);
  cityRough = 0.62;
} else if (cityPattern == ${X.panel}) {
  vec2 grid = vec2(m.x / pitch.x, m.y / pitch.y);
  float joint = max(lines(m.x, pitch.x, 0.035), lines(m.y, pitch.y, 0.035));
  base *= 1.0 - 0.05 * hash21(floor(grid) + seed);
  base *= 1.0 - 0.42 * joint;
} else if (cityPattern == ${X.parapet}) {
  float fromFoot = vFace.y - m.y;
  base *= 1.0 - 0.30 * lines(m.x, pitch.x, 0.025) * edge(fromFoot - 0.13);
  base *= 1.0 - 0.10 * smoothstep(0.45, 0.10, fromFoot);
  base = mix(vec3(0.085, 0.115, 0.155), base, edge(fromFoot - 0.12));
} else if (cityPattern == ${X.fan}) {
  vec2 p = m - 0.5 * vFace;
  float radius = length(p) / (0.5 * vFace.x);
  float blades = 0.5 + 0.5 * sin(atan(p.y, p.x) * 7.0 + radius * 5.0);
  float rings = bars(radius * 7.0, 0.0, 0.28);
  float well = edge(0.90 - radius) * edge(radius - 0.16);
  float fade = 1.0 - smoothstep(0.02, 0.12, fwidth(radius));
  base = mix(base, mix(vec3(0.030, 0.040, 0.050), vec3(0.10, 0.12, 0.14), blades * fade), well);
  base = mix(base, vec3(0.42, 0.46, 0.50), rings * well * 0.55);
  cityRough = 0.55;
} else if (cityPattern == ${X.street}) {
  // u runs across the road: pavement, kerb, lanes, a double line down the middle.
  float side = min(m.x, vFace.x - m.x);
  float half_ = 0.5 * vFace.x;
  float pavement = 1.0 - edge(side - 3.0);
  base *= 0.90 + 0.20 * fineGrime.b;
  float dashes = lines(m.x - half_, 3.4, 0.16) * bars(m.y / 7.0, 0.0, 0.45) * edge(abs(m.x - half_) - 1.0) * edge(side - 4.4);
  float middle = max(lines(abs(m.x - half_) - 0.22, 1000.0, 0.13), 0.0);
  float ends = min(m.y, vFace.y - m.y);
  float crossing = bars(m.x / 1.1, 0.0, 0.5) * edge(ends - 1.2) * edge(4.6 - ends) * edge(side - 3.4);
  float paint = max(max(dashes, middle) * edge(ends - 6.0), crossing);
  base = mix(base, vec3(0.72, 0.75, 0.78), paint * 0.85);
  base = mix(base, vec3(0.46, 0.49, 0.52) * (1.0 - 0.18 * max(lines(m.x, 1.5, 0.05), lines(m.y, 1.5, 0.05))), pavement);
}

vec3 cityU = dFdx(vWorld) * dFdy(m.y) - dFdy(vWorld) * dFdx(m.y);
cityU = dot(cityU, cityU) > 1e-12 ? normalize(cityU) : vec3(1.0, 0.0, 0.0);
vec3 toEye = normalize(cameraPosition - vWorld);
vec3 paneNormal = normalize(vFaceNormal + paneTilt);
float facing = clamp(dot(toEye, paneNormal), 0.0, 1.0);
float fresnel = 0.10 + 0.90 * pow(1.0 - facing, 4.0);
vec3 glassTint = cityPattern == ${X.curtain} || cityPattern == ${X.skylight}
  ? mix(vec3(0.020, 0.055, 0.100), vec3(0.030, 0.110, 0.190), 0.6)
  : vec3(0.014, 0.028, 0.050);
float mirrorAmount = cityPattern == ${X.curtain} ? 0.42 + 0.58 * fresnel : fresnel;
vec3 glassLight = glass > 0.001 ? (glassTint + mirrored(reflect(-toEye, paneNormal)) * mirrorAmount) * glassShade : vec3(0.0);
diffuseColor.rgb = mix(base, vec3(0.012), glass);
`,b9=256;function x9(){let e=1234567,t=()=>(e=Math.imul(e,1664525)+0x3c6ef35f>>>0)/4294967296,n=new Float32Array(b9*b9*3);for(let e=0;e<3;e++){let r=.5;for(let i=4;i<=128;i*=2){let a=Float32Array.from({length:i*i},t),o=(e,t)=>a[t%i*i+e%i];for(let t=0;t<b9;t++)for(let a=0;a<b9;a++){let s=a/b9*i,c=t/b9*i,l=Math.floor(s),u=Math.floor(c),d=(s-l)**2*(3-2*(s-l)),f=(c-u)**2*(3-2*(c-u)),p=o(l,u)+(o(l+1,u)-o(l,u))*d,m=o(l,u+1)+(o(l+1,u+1)-o(l,u+1))*d,h=(t*b9+a)*3+e;n[h]=n[h]+(p+(m-p)*f)*r}r*=.55}}let r=new Uint8Array(b9*b9*4);for(let e=0;e<b9*b9;e++){for(let t=0;t<3;t++){let i=(n[e*3+t]-.25)*1.9;r[e*4+t]=Math.round(255*Math.min(1,Math.max(0,i)))}r[e*4+3]=255}let i=new hd(r,b9,b9);return i.wrapS=St,i.wrapT=St,i.magFilter=tn,i.minFilter=rn,i.generateMipmaps=!0,i.anisotropy=4,i.needsUpdate=!0,i}function S9(){let e=new ep({vertexColors:!0,roughness:.9,metalness:0,shadowSide:0}),t={value:x9()};return e.onBeforeCompile=e=>{Object.assign(e.uniforms,dy,xb,{uNoise:t}),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
${g9}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
${_9}`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
${v9}`).replace(`#include <shadowmap_pars_fragment>`,`#include <shadowmap_pars_fragment>
${Tb}`).replace(`#include <color_fragment>`,`#include <color_fragment>
${y9}`).replace(`#include <roughnessmap_fragment>`,`float roughnessFactor = mix(cityRough, 0.12, glass);`).replace(`#include <normal_fragment_begin>`,`#include <normal_fragment_begin>
        if (relief != 0.0) normal = normalize(normal + relief * mat3(viewMatrix) * cityU);`).replace(`#include <emissivemap_fragment>`,`totalEmissiveRadiance += glassLight * glass;`).replace(`#include <lights_fragment_begin>`,K.lights_fragment_begin.replace(`getDirectionalLightInfo( directionalLight, directLight );`,`getDirectionalLightInfo( directionalLight, directLight );
        directLight.color *= farShadow(vWorld, vFaceNormal);`)).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
        // Little sky reaches the bottom of a street.
        reflectedLight.indirectDiffuse *= mix(0.30, 1.0, smoothstep(-94.0, -6.0, vWorld.y));`).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
        gl_FragColor.rgb = applyHaze(gl_FragColor.rgb, vWorld, cameraPosition);`)},e}var C9=.62,w9=22,T9=8,E9=Math.atan2(.8,.6),eS=14,tS=Math.PI*(3-Math.sqrt(5)),nS=`
uniform float uFlagTime;
/** Where in its ripple the flag starts, how fast it flutters, and how many seconds late gusts arrive. */
attribute vec3 aFlutter;

vec3 cloth(vec2 at) {
  float t = uFlagTime - aFlutter.z;
  // Gusts are two slow swells that never quite line up. The ripple runs on their sum over
  // time, so it quickens and slackens with them without ever skipping.
  float gust = 0.55 + 0.27 * sin(0.61 * t) + 0.18 * sin(1.43 * t + 1.7);
  float blown = 0.55 * t - 0.443 * cos(0.61 * t) - 0.126 * cos(1.43 * t + 1.7);
  float run = aFlutter.x - aFlutter.y * (3.6 * t + 8.0 * blown);

  float s = at.x;
  float size = mix(0.085, 0.140, gust);
  // Pinned at the pole, free at the fly.
  float swing = size * s * (1.4 - 0.4 * s);
  // Its weight hangs from the top corner of the hoist, so the folds slant down from there.
  float fold = 7.4 * s + 3.4 * at.y + run;
  float side = swing * (sin(fold) + 0.28 * sin(15.5 * s - 5.0 * at.y + 1.9 * run));
  side += s * 0.10 * sin(0.83 * t + aFlutter.x);

  // Cloth does not stretch: the deeper it folds, the closer the fly is drawn to the pole.
  float bend = 7.4 * size;
  float drawnIn = 0.10 * bend * bend * s * s * s + 0.92 * swing * swing * sin(2.0 * fold);
  float sag = mix(0.34, 0.12, gust) * s * (0.4 + 0.6 * s);
  return vec3(s - drawnIn, at.y - sag, side);
}
`,rS=`
${nS}
uniform vec3 uSunDirection;
varying vec3 vWorld;
varying vec3 vSunSide;
/** Position on the cloth: hoist to fly, bottom to top, both 0 to 1. */
varying vec2 vCloth;
`,iS=`
vec3 clothHere = cloth(position.xy);
vec3 objectNormal = normalize(cross(
  cloth(position.xy + vec2(0.01, 0.0)) - clothHere,
  cloth(position.xy + vec2(0.0, 0.01)) - clothHere));
`,aS=`
vec3 transformed = clothHere;
vCloth = vec2(position.x, position.y / ${C9.toFixed(2)} + 0.5);
vWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
// Whichever face the sun falls on. Shadows are looked up from there, or the cloth would shade its own back.
vSunSide = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
if (dot(vSunSide, uSunDirection) < 0.0) vSunSide = -vSunSide;
`,oS=`
varying vec3 vWorld;
varying vec3 vSunSide;
varying vec2 vCloth;
${fy}

/** Soft-edged step that is always about a pixel wide. */
float edge(float x) {
  return clamp(x / max(fwidth(x), 1e-4) + 0.5, 0.0, 1.0);
}
`,sS=`
vec2 fromEdge = min(vCloth, 1.0 - vCloth) * vec2(1.0, ${C9.toFixed(2)});
float hem = 1.0 - edge(min(fromEdge.x, fromEdge.y) - 0.022);
float canvas = 1.0 - edge(vCloth.x - 0.05);
diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.10 * hem), vec3(0.80), canvas);
// How much light gets through: little where the cloth is doubled, less through canvas.
float sheer = 0.95 * (1.0 - 0.45 * max(hem, canvas));
`,cS=`
#include <lights_fragment_end>
float through = max(0.0, 0.34 - dot(geometryNormal, directLight.direction)) / 1.34;
vec3 dyed = diffuseColor.rgb * sheer * RECIPROCAL_PI;
reflectedLight.directDiffuse += dyed * directLight.color * through;
reflectedLight.indirectDiffuse += dyed * getHemisphereLightIrradiance(hemisphereLights[0], -geometryNormal) * 0.6;
`;function lS(e){let t=new ep({roughness:.78,side:2});t.onBeforeCompile=t=>{Object.assign(t.uniforms,dy,xb,{uFlagTime:e}),t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
${rS}`).replace(`#include <beginnormal_vertex>`,iS).replace(`#include <begin_vertex>`,aS).replace(`#include <shadowmap_vertex>`,K.shadowmap_vertex.replace(`transformNormalByInverseViewMatrix( transformedNormal, viewMatrix )`,`vSunSide`)),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
${oS}`).replace(`#include <shadowmap_pars_fragment>`,`#include <shadowmap_pars_fragment>
${Tb}`).replace(`#include <color_fragment>`,`#include <color_fragment>
${sS}`).replace(`#include <lights_fragment_begin>`,K.lights_fragment_begin.replace(`getDirectionalLightInfo( directionalLight, directLight );`,`getDirectionalLightInfo( directionalLight, directLight );
        directLight.color *= farShadow(vWorld, vSunSide);`)).replace(`#include <lights_fragment_end>`,cS).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
        gl_FragColor.rgb = applyHaze(gl_FragColor.rgb, vWorld, cameraPosition);`)};let n=new tp({side:2});return n.onBeforeCompile=t=>{t.uniforms.uFlagTime=e,t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
${nS}`).replace(`#include <begin_vertex>`,`vec3 transformed = cloth(position.xy);`)},{cloth:t,shadow:n}}function uS(e){if(e.length===0)return{object:new bs,update:()=>{}};let t={value:0},n=lS(t),r=new hf(1,C9,w9,T9).translate(.5,0,0),i=new ef(r,n.cloth,e.length),a=new Float32Array(e.length*3),o=new ys,s=new G;return e.forEach(({x:e,y:t,z:n,size:r,color:c},l)=>{let u=l*tS;o.position.set(e,t,n),o.rotation.y=E9+.13*Math.sin(u*3.1),o.scale.setScalar(r),o.updateMatrix(),i.setMatrixAt(l,o.matrix),i.setColorAt(l,s.setHex(c));let d=1.3/r*(1+.12*Math.sin(u*1.7));a.set([u%(Math.PI*2),d,(e*.6-n*.8)/eS],l*3)}),r.setAttribute(`aFlutter`,new yd(a,3)),i.customDepthMaterial=n.shadow,i.castShadow=!0,i.receiveShadow=!0,i.frustumCulled=!1,{object:i,update:e=>{t.value=e}}}var dS=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,fS=class{renderer;options;rush=0;fade=0;quad;flatCamera=new am;sceneTarget;occlusionTargets=[];bloomTargets=[];width=0;height=0;occlusion=pS(`
uniform highp sampler2D tDepth;
uniform mat4 uInverseProjection;
uniform vec2 uProjection;

const float RADIUS = 1.15;
const int SAMPLES = 11;

/** Ordered pattern that repeats every four pixels, which the blur below cancels out exactly. */
float ordered2(vec2 p) {
  p = floor(p);
  return fract(p.x * 0.5 + p.y * p.y * 0.75);
}
float ordered4(vec2 p) {
  return ordered2(p * 0.5) * 0.25 + ordered2(p);
}

vec3 viewAt(ivec2 pixel, ivec2 size) {
  pixel = clamp(pixel, ivec2(0), size - 1);
  vec3 screen = vec3((vec2(pixel) + 0.5) / vec2(size), texelFetch(tDepth, pixel, 0).r);
  vec4 p = uInverseProjection * vec4(screen * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}

/** Of the two neighbours on an axis, use the one on the same surface. */
vec3 slope(vec3 centre, ivec2 pixel, ivec2 offset, ivec2 size) {
  vec3 ahead = viewAt(pixel + offset, size) - centre;
  vec3 behind = centre - viewAt(pixel - offset, size);
  return abs(ahead.z) < abs(behind.z) ? ahead : behind;
}

void main() {
  ivec2 size = textureSize(tDepth, 0);
  ivec2 pixel = ivec2(gl_FragCoord.xy) * 2 + 1;
  vec3 p = viewAt(pixel, size);
  float fade = 1.0 - smoothstep(70.0, 130.0, -p.z);
  if (fade <= 0.0) {
    gl_FragColor = vec4(1.0);
    return;
  }
  vec3 normal = normalize(cross(slope(p, pixel, ivec2(1, 0), size), slope(p, pixel, ivec2(0, 1), size)));
  vec2 reach = min(vec2(0.16), uProjection * RADIUS * 0.5 / -p.z) * vec2(size);
  float turn = 6.2831853 * ordered4(gl_FragCoord.xy);
  float jitter = ordered4(gl_FragCoord.yx + vec2(1.0, 2.0));
  float bias = 0.012 + 0.0012 * -p.z;
  float sum = 0.0;
  for (int i = 0; i < SAMPLES; i++) {
    float t = (float(i) + 0.05 + 0.9 * jitter) / float(SAMPLES);
    float angle = float(i) * 2.3999632 + turn;
    vec3 v = viewAt(pixel + ivec2(round(vec2(cos(angle), sin(angle)) * t * reach)), size) - p;
    float dd = dot(v, v);
    float falloff = max(0.0, 1.0 - dd / (RADIUS * RADIUS));
    sum += falloff * max(0.0, dot(v, normal) - bias) / (sqrt(dd) + 0.02);
  }
  float open = clamp(1.0 - sum * 2.3 / float(SAMPLES), 0.0, 1.0);
  gl_FragColor = vec4(mix(1.0, open, fade));
}
`,{tDepth:null,uInverseProjection:new W,uProjection:new V});occlusionBlur=pS(`
uniform sampler2D tOcclusion;
uniform highp sampler2D tDepth;
/** Along x or along y. */
uniform ivec2 uAxis;
uniform vec2 uClip;

/** For a pixel of the half-size image, the same full-size one the occlusion was worked out for. */
float inverseDepth(ivec2 pixel) {
  float z = texelFetch(tDepth, clamp(pixel * 2 + 1, ivec2(0), textureSize(tDepth, 0) - 1), 0).r * 2.0 - 1.0;
  return (uClip.y + uClip.x - z * (uClip.y - uClip.x)) / (2.0 * uClip.x * uClip.y);
}

void main() {
  ivec2 pixel = ivec2(gl_FragCoord.xy);
  ivec2 last = textureSize(tOcclusion, 0) - 1;
  float centre = inverseDepth(pixel);
  float ahead = inverseDepth(pixel + uAxis) - centre;
  float behind = centre - inverseDepth(pixel - uAxis);
  float slope = abs(ahead) < abs(behind) ? ahead : behind;
  float total = texelFetch(tOcclusion, pixel, 0).r * 4.0;
  float weight = 4.0;
  for (int i = -3; i <= 3; i++) {
    if (i == 0) continue;
    ivec2 at = clamp(pixel + uAxis * i, ivec2(0), last);
    float off = abs(inverseDepth(at) - centre - slope * float(i)) / centre;
    float w = (4.0 - abs(float(i))) * exp(-off * 40.0);
    total += texelFetch(tOcclusion, at, 0).r * w;
    weight += w;
  }
  gl_FragColor = vec4(total / weight);
}
`,{tOcclusion:null,tDepth:null,uAxis:new V,uClip:new V});bloomDown=pS(`
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uThreshold;

vec3 fetch(vec2 offset) {
  vec3 c = min(textureLod(tSource, vUv + offset * uTexel, 0.0).rgb, vec3(12.0));
  if (uThreshold > 0.0) {
    float peak = max(c.r, max(c.g, c.b));
    c *= max(0.0, peak - uThreshold) / max(peak, 1e-4);
  }
  return c;
}

void main() {
  vec3 sum = fetch(vec2(0.0)) * 0.25;
  sum += (fetch(vec2(-1.0, -1.0)) + fetch(vec2(1.0, -1.0)) + fetch(vec2(-1.0, 1.0)) + fetch(vec2(1.0, 1.0))) * 0.125;
  sum += (fetch(vec2(-2.0, 0.0)) + fetch(vec2(2.0, 0.0)) + fetch(vec2(0.0, -2.0)) + fetch(vec2(0.0, 2.0))) * 0.0625;
  gl_FragColor = vec4(sum, 1.0);
}
`,{tSource:null,uTexel:new V,uThreshold:0});bloomUp=pS(`
varying vec2 vUv;
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uStrength;
void main() {
  vec3 sum = textureLod(tSource, vUv, 0.0).rgb * 0.25;
  sum += (textureLod(tSource, vUv + uTexel * vec2(-1.0, 0.0), 0.0).rgb + textureLod(tSource, vUv + uTexel * vec2(1.0, 0.0), 0.0).rgb
        + textureLod(tSource, vUv + uTexel * vec2(0.0, -1.0), 0.0).rgb + textureLod(tSource, vUv + uTexel * vec2(0.0, 1.0), 0.0).rgb) * 0.125;
  sum += (textureLod(tSource, vUv + uTexel, 0.0).rgb + textureLod(tSource, vUv - uTexel, 0.0).rgb
        + textureLod(tSource, vUv + uTexel * vec2(-1.0, 1.0), 0.0).rgb + textureLod(tSource, vUv + uTexel * vec2(1.0, -1.0), 0.0).rgb) * 0.0625;
  gl_FragColor = vec4(sum * uStrength, 1.0);
}
`,{tSource:null,uTexel:new V,uStrength:1});composite=pS(`
varying vec2 vUv;
uniform sampler2D tScene;
uniform sampler2D tOcclusion;
uniform sampler2D tBloom;
uniform float uOcclusion;
uniform float uBloom;
uniform float uRush;
uniform float uFade;
uniform float uAspect;

vec3 sceneAt(vec2 uv) {
  vec3 color = textureLod(tScene, uv, 0.0).rgb;
  if (uOcclusion > 0.0) {
    float open = mix(1.0, textureLod(tOcclusion, uv, 0.0).r, uOcclusion);
    // Occluded light is mostly skylight, so creases go blue rather than grey.
    color *= mix(vec3(0.200, 0.300, 0.460), vec3(1.0), open);
  }
  return color;
}

/** Straight up to a point, then a soft shoulder. Keeps reds red and the sky blue. */
vec3 toneCurve(vec3 x) {
  const float knee = 0.70;
  vec3 over = max(x - knee, 0.0);
  vec3 shoulder = knee + (1.0 - knee) * (1.0 - exp(-over / (1.0 - knee) * 0.92));
  return mix(x, shoulder, step(knee, x));
}

void main() {
  vec2 fromCentre = vUv - 0.5;
  float edgeAmount = smoothstep(0.24, 0.78, length(fromCentre * vec2(min(uAspect, 1.8) * 0.72, 1.0)));
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));

  vec3 color;
  float smear = uRush * edgeAmount * 0.058;
  if (smear > 0.0008) {
    color = vec3(0.0);
    for (int i = 0; i < 12; i++) {
      color += sceneAt(vUv - fromCentre * smear * ((float(i) + noise) / 12.0));
    }
    color /= 12.0;
  } else {
    color = sceneAt(vUv);
  }

  if (uBloom > 0.0) color += textureLod(tBloom, vUv, 0.0).rgb * uBloom;

  // Gentle contrast around mid-grey, then a little extra colour.
  color *= 1.04;
  color = pow(max(color, 0.0) / 0.42, vec3(1.10)) * 0.42;
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = max(mix(vec3(luma), color, 1.10), 0.0);
  color = toneCurve(color);

  color *= 1.0 - 0.16 * smoothstep(0.42, 0.98, length(fromCentre * vec2(1.25, 1.0)));
  color = mix(color, vec3(0.93, 0.96, 1.0), uFade);

  color = mix(color * 12.92, 1.055 * pow(max(color, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, color));
  gl_FragColor = vec4(color + (noise - 0.5) / 255.0, 1.0);
}
`,{tScene:null,tOcclusion:null,tBloom:null,uOcclusion:0,uBloom:0,uRush:0,uFade:0,uAspect:1});constructor(e,t){this.renderer=e,this.options=t,this.bloomUp.blending=2,this.bloomUp.transparent=!0;let n=new Tl;n.setAttribute(`position`,new dl([-1,-1,0,3,-1,0,-1,3,0],3)),this.quad=new td(n,this.composite),this.quad.frustumCulled=!1}configure(e){this.options=e;let{width:t,height:n}=this;this.width=0,this.resize(t,n)}resize(e,t){if(e===this.width&&t===this.height||(this.width=e,this.height=t,this.releaseTargets(),e<1||t<1))return;let n=new uf(e,t,un);if(this.sceneTarget=new mo(e,t,{type:fn,samples:this.options.samples,depthTexture:n}),this.options.occlusion){let n=[Math.ceil(e/2),Math.ceil(t/2)];this.occlusionTargets=[0,1].map(()=>new mo(...n,{format:Cn,type:an,depthBuffer:!1}))}if(this.options.bloom)for(let n=1;n<=5;n++)this.bloomTargets.push(new mo(Math.max(2,e>>n),Math.max(2,t>>n),{type:fn,depthBuffer:!1}))}render(e,t){if(this.width<1)return;let{renderer:n,sceneTarget:r,composite:i}=this;n.setRenderTarget(r),n.render(e,t);let a=i.uniforms;a.tScene.value=r.texture,a.uOcclusion.value=+!!this.renderOcclusion(t),a.uBloom.value=this.renderBloom()?.55:0,a.uRush.value=this.rush,a.uFade.value=this.fade,a.uAspect.value=this.width/this.height,this.draw(i,null)}dispose(){this.releaseTargets(),this.quad.geometry.dispose();for(let e of[this.occlusion,this.occlusionBlur,this.bloomDown,this.bloomUp,this.composite])e.dispose()}renderOcclusion(e){let[t,n]=this.occlusionTargets;if(!t||!n)return!1;let r=this.sceneTarget.depthTexture,{uniforms:i}=this.occlusion;i.tDepth.value=r,i.uInverseProjection.value.copy(e.projectionMatrixInverse),i.uProjection.value.set(e.projectionMatrix.elements[0],e.projectionMatrix.elements[5]),this.draw(this.occlusion,t);let a=this.occlusionBlur.uniforms;return a.tDepth.value=r,a.uClip.value.set(e.near,e.far),a.tOcclusion.value=t.texture,a.uAxis.value.set(1,0),this.draw(this.occlusionBlur,n),a.tOcclusion.value=n.texture,a.uAxis.value.set(0,1),this.draw(this.occlusionBlur,t),this.composite.uniforms.tOcclusion.value=t.texture,!0}renderBloom(){let e=this.bloomTargets;if(e.length===0)return!1;let t=this.sceneTarget;e.forEach((e,n)=>{let{uniforms:r}=this.bloomDown;r.tSource.value=t.texture,r.uTexel.value.set(1/t.width,1/t.height),r.uThreshold.value=n===0?1.02:0,this.draw(this.bloomDown,e),t=e});for(let t=e.length-1;t>0;t--){let n=e[t],{uniforms:r}=this.bloomUp;r.tSource.value=n.texture,r.uTexel.value.set(1/n.width,1/n.height),r.uStrength.value=.85,this.draw(this.bloomUp,e[t-1])}return this.composite.uniforms.tBloom.value=e[0].texture,!0}draw(e,t){let{renderer:n}=this;this.quad.material=e;let{autoClear:r}=n;n.autoClear=!1,n.setRenderTarget(t),n.render(this.quad,this.flatCamera),n.autoClear=r}releaseTargets(){this.sceneTarget?.depthTexture?.dispose(),this.sceneTarget?.dispose();for(let e of[...this.occlusionTargets,...this.bloomTargets])e.dispose();this.occlusionTargets=[],this.bloomTargets=[]}};function pS(e,t){let n={};for(let[e,r]of Object.entries(t))n[e]={value:r};return new Tf({vertexShader:dS,fragmentShader:e,uniforms:n,depthTest:!1,depthWrite:!1,toneMapped:!1})}var mS=96,hS=4096,gS=1024,_S=16,vS=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,yS=`
varying vec2 vUv;
uniform float uSlice;

vec3 hash3(vec3 p) {
  uvec3 q = uvec3(ivec3(p) + 1024);
  q = q * 1664525u + 1013904223u;
  q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
  q ^= q >> 16u;
  q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
  return vec3(q) / 4294967295.0;
}

/** Closeness to the nearest of a set of scattered points: 1 at a point, falling to 0. */
float cells(vec3 p, float period) {
  p *= period;
  vec3 base = floor(p);
  vec3 f = p - base;
  float nearest = 1.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 offset = vec3(x, y, z);
    vec3 d = offset + hash3(mod(base + offset, period)) - f;
    nearest = min(nearest, dot(d, d));
  }
  return 1.0 - sqrt(nearest);
}

float gradientNoise(vec3 p, float period) {
  p *= period;
  vec3 i = floor(p);
  vec3 f = p - i;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float corner[8];
  for (int k = 0; k < 8; k++) {
    vec3 o = vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
    corner[k] = dot(hash3(mod(i + o, period) + 57.0) * 2.0 - 1.0, f - o);
  }
  return mix(mix(mix(corner[0], corner[1], u.x), mix(corner[2], corner[3], u.x), u.y),
             mix(mix(corner[4], corner[5], u.x), mix(corner[6], corner[7], u.x), u.y), u.z);
}

void main() {
  vec3 p = vec3(vUv, uSlice);
  float smooth_ = 0.0;
  float weight = 0.62;
  float period = 4.0;
  for (int i = 0; i < 4; i++) {
    smooth_ += gradientNoise(p, period) * weight;
    weight *= 0.5;
    period *= 2.0;
  }
  smooth_ = clamp(smooth_ * 0.85 + 0.5, 0.0, 1.0);
  float lumps = cells(p, 5.0) * 0.625 + cells(p, 10.0) * 0.25 + cells(p, 20.0) * 0.125;
  float shape = clamp((smooth_ - (lumps - 1.0)) / (2.0 - lumps), 0.0, 1.0);
  float detail = cells(p, 9.0) * 0.58 + cells(p, 18.0) * 0.28 + cells(p, 36.0) * 0.14;
  gl_FragColor = vec4(shape, detail, 0.0, 1.0);
}
`,bS=`
precision highp sampler3D;
varying vec2 vUv;
uniform sampler3D uVolume;
uniform vec3 uSunDirection;

// Kilometres.
const float EARTH = 6371.0;
const float BASE = 1.15;
const float TOP = 3.9;
const float FARTHEST = 62.0;

float remap(float x, float a, float b) { return clamp((x - a) / (b - a), 0.0, 1.0); }

/** Distance along a ray from the ground to a shell at the given height. */
float shell(float up, float height) {
  float b = EARTH * up;
  return -b + sqrt(b * b + height * (2.0 * EARTH + height));
}

float altitude(vec3 p) { return length(p + vec3(0.0, EARTH, 0.0)) - EARTH; }

float density(vec3 p, bool fine) {
  float h = (altitude(p) - BASE) / (TOP - BASE);
  if (h <= 0.0 || h >= 1.0) return 0.0;
  // Where clouds gather: broad banks with clear air between them.
  float bank = textureLod(uVolume, vec3(p.xz * 0.029 + vec2(0.12, 0.83), 0.35), 0.0).r;
  float patches = textureLod(uVolume, vec3(p.xz * 0.084 + vec2(0.35, 0.67), 0.75), 0.0).r;
  // More of them further out, so they gather into banks along the horizon.
  float gather = 0.045 * smoothstep(9.0, 34.0, length(p.xz));
  float cover = remap(bank * 0.62 + patches * 0.38 + gather, 0.655, 0.795);
  if (cover <= 0.0) return 0.0;
  // Flat bases, and tops that rise higher where the bank is thicker.
  float profile = smoothstep(0.0, 0.055, h) * (1.0 - smoothstep(0.12 + 0.30 * cover, 0.34 + 0.66 * cover, h));
  float shape = textureLod(uVolume, p * vec3(0.150, 0.185, 0.150), 0.0).r;
  float d = remap(shape * profile, 1.0 - 0.80 * cover, 1.0) * cover;
  if (d <= 0.0 || !fine) return d;
  float detail = textureLod(uVolume, p * 0.72, 0.0).g * 0.7 + textureLod(uVolume, p * 1.9, 0.0).g * 0.3;
  return remap(d, (1.0 - detail) * 0.52 * (1.0 - d * 0.6), 1.0);
}

void main() {
  float azimuth = (vUv.x - 0.5) * 6.2831853;
  float elevation = max(vUv.y * vUv.y, 0.00002) * 1.5707963;
  vec3 dir = vec3(cos(elevation) * cos(azimuth), sin(elevation), cos(elevation) * sin(azimuth));
  float start = shell(dir.y, BASE);
  float end = min(shell(dir.y, TOP), FARTHEST);
  float clear_ = 1.0;
  float light = 0.0;
  float reach = 0.0;
  if (start < end) {
    float toSun = dot(dir, uSunDirection);
    // Long strides through clear air, short ones inside cloud, where the detail is.
    float stride = (end - start) / 150.0;
    float t = start;
    int emptySteps = 9;
    for (int i = 0; i < 340; i++) {
      if (t > end || clear_ < 0.01) break;
      vec3 p = dir * t;
      bool inside = emptySteps < 9;
      float d = density(p, inside);
      if (!inside) {
        // Something ahead: back up to where the last long stride began and look closely.
        if (d > 0.0) { emptySteps = 0; t = max(start, t - stride); } else t += stride;
        continue;
      }
      float fineStep = max(0.028, t * 0.0034);
      t += fineStep;
      if (d <= 0.0) { emptySteps++; continue; }
      emptySteps = 0;
      float depth = 0.0;
      float hop = 0.07;
      vec3 q = p;
      for (int k = 0; k < 6; k++) {
        q += uSunDirection * hop;
        depth += density(q, k < 3) * hop;
        hop *= 1.65;
      }
      float h = clamp((altitude(p) - BASE) / (TOP - BASE), 0.0, 1.0);
      // Direct sun, light scattered around inside the cloud, and skylight from above.
      float direct = exp(-depth * 9.0) * 0.70 + exp(-depth * 2.0) * 0.30;
      float bright = direct * (0.80 + 0.20 * pow(max(toSun, 0.0), 3.0)) + 0.16 * smoothstep(0.0, 0.7, h);
      float passed = exp(-d * fineStep * 15.0);
      light += clear_ * (1.0 - passed) * bright;
      reach += clear_ * (1.0 - passed) * t;
      clear_ *= passed;
    }
  }
  float cover = 1.0 - clear_;
  float air = cover > 0.0 ? 1.0 - exp(-reach / cover / 34.0) : 0.0;
  gl_FragColor = vec4(cover, cover > 0.0 ? clamp(light / cover, 0.0, 1.0) : 0.0, air, 1.0);
}
`;function xS(e){let t=new Tl;t.setAttribute(`position`,new dl([-1,-1,0,3,-1,0,-1,3,0],3));let n=new am,r=e.getRenderTarget(),{autoClear:i}=e;e.autoClear=!1;let a=new _o(mS,mS,mS,{format:Tn,type:an,depthBuffer:!1,minFilter:tn,magFilter:tn,wrapS:St,wrapT:St});a.texture.wrapR=St;let o=new Tf({vertexShader:vS,fragmentShader:yS,uniforms:{uSlice:{value:0}},depthTest:!1,depthWrite:!1}),s=new td(t,o);s.frustumCulled=!1;for(let t=0;t<mS;t++)o.uniforms.uSlice.value=(t+.5)/mS,e.setRenderTarget(a,t),e.render(s,n);let c=new mo(hS,gS,{type:an,depthBuffer:!1,generateMipmaps:!1,minFilter:rn,magFilter:tn,wrapS:St,wrapT:Ct}),l=new Tf({vertexShader:vS,fragmentShader:bS,depthTest:!1,depthWrite:!1,uniforms:{uVolume:{value:a.texture},uSunDirection:{value:uy}}});s.material=l,c.scissorTest=!0;let u=hS/_S;for(let t=0;t<_S;t++)c.scissor.set(t*u,0,u,gS),c.texture.generateMipmaps=t===15,e.setRenderTarget(c),e.render(s,n);return e.setRenderTarget(r),e.autoClear=i,a.dispose(),o.dispose(),l.dispose(),t.dispose(),c.texture}var SS=`
varying vec3 vDirection;
void main() {
  vDirection = position;
  vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  // Pin the dome to the far plane so it only fills pixels nothing else covered.
  gl_Position = clip.xyww;
}
`,CS=`
varying vec3 vDirection;
${fy}
void main() {
  vec3 dir = normalize(vDirection);
  vec3 color = skyWithClouds(vec3(dir.x, max(dir.y, 0.0), dir.z), 0.0);
  color = mix(color, HAZE_COLOR, smoothstep(0.02, -0.05, dir.y));
  float toSun = max(dot(dir, uSunDirection), 0.0);
  color += vec3(9.0, 8.2, 6.6) * smoothstep(0.99955, 0.99985, toSun);
  gl_FragColor = vec4(color, 1.0);
}
`;function wS(e){dy.uClouds.value?.dispose(),dy.uClouds.value=xS(e)}function TS(){let e=new Tf({vertexShader:SS,fragmentShader:CS,uniforms:dy,side:1,depthWrite:!1}),t=new td(new gf(1,48,32),e);return t.frustumCulled=!1,t.renderOrder=1e3,t}var ES={high:{samples:4,occlusion:!0,bloom:!0,shadowSize:2048,maxPixels:3686400},medium:{samples:4,occlusion:!0,bloom:!0,shadowSize:1536,maxPixels:144e4},low:{samples:2,occlusion:!1,bloom:!1,shadowSize:1024,maxPixels:921600}},eC=[`high`,`medium`,`low`],tC=11,nC=1/48,rC=class{canvas;scene=new tc;camera=new lm(60,16/9,.06,5e3);gl;pipeline;shadows;outline;animated=[];active=`high`;suggested=`high`;requested=null;automatic=!0;settleTime=0;slowTime=0;pace=0;firstPace=0;constructor(e,t){this.canvas=e,this.gl=new ly({canvas:e,antialias:!1,depth:!1,stencil:!1,powerPreference:`high-performance`}),this.gl.toneMapping=0,this.gl.shadowMap.enabled=!0,this.gl.shadowMap.type=1,this.gl.info.autoReset=!1,this.pipeline=new fS(this.gl,ES.high),this.shadows=new Sb(ES.high.shadowSize),this.scene.add(this.shadows.light,this.shadows.light.target),this.scene.add(new wp(8369407,0xb9c4d0,1.55));let n=S9(),r=h9(t);for(let e of[...t.site.kit.build(),...r.kit.build()]){let t=new td(e,n);t.castShadow=!0,t.receiveShadow=!0,t.matrixAutoUpdate=!1,this.addFixed(t)}for(let e of[...t.site.shadowKit.build(),...r.shadowKit.build()]){let t=new td(e,n);t.layers.set(1),this.scene.add(t)}let i=iC(.045);for(let e of t.site.wires.build()){let t=new td(e,n);t.castShadow=!0,t.customDepthMaterial=i,this.scene.add(t)}for(let e of r.objects(n))e.userData.moving?this.scene.add(e):this.addFixed(e);this.addFixed(d8([...t.site.signs,...r.signs]));let a=uS([...t.site.flags,...r.flags]);this.scene.add(TS(),a.object),this.animated.push(r,a),this.outline=aC(t),this.bake(),e.addEventListener(`webglcontextrestored`,()=>this.bake()),this.resize()}get stats(){return{triangles:this.gl.info.render.triangles,calls:this.gl.info.render.calls,quality:this.active}}setQuality(e){e!==this.requested&&(this.requested=e,this.automatic=e===`auto`,this.firstPace=0,this.activate(e===`auto`?this.suggested:e))}resize(){let{clientWidth:e,clientHeight:t}=this.canvas,n=Math.max(1,e),r=Math.max(1,t),{maxPixels:i}=ES[this.active],a=Math.min(window.devicePixelRatio||1,Math.sqrt(i/(n*r)));this.gl.setPixelRatio(a),this.gl.setSize(n,r,!1),this.pipeline.resize(this.canvas.width,this.canvas.height),this.camera.aspect=n/r,this.camera.updateProjectionMatrix()}async warmUp(){await this.compileEverything();let e=this.active;for(let e of eC)if(this.suggested=e,this.activate(e),this.timeFrames()<tC)break;this.automatic||this.activate(e)}async compileEverything(){let e=[];this.scene.traverse(t=>{let{visible:n,frustumCulled:r}=t;e.push({object:t,visible:n,frustumCulled:r}),Object.assign(t,{visible:!0,frustumCulled:!1})}),await this.gl.compileAsync(this.scene,this.camera),this.render({dt:0,time:0,yaw:this.camera.rotation.y,rush:1,fade:0});for(let{object:t,...n}of e)Object.assign(t,n)}timeFrames(){let e=this.gl.getContext(),t=new Uint8Array(4),n=1/0;for(let r=0;r<5;r++){let r=performance.now();this.render({dt:0,time:0,yaw:this.camera.rotation.y,rush:1,fade:0}),e.readPixels(0,0,1,1,e.RGBA,e.UNSIGNED_BYTE,t),n=Math.min(n,performance.now()-r)}return n}render(e){this.gl.info.reset();for(let t of this.animated)t.update(e.time);this.shadows.follow(this.camera.position,e.yaw),this.pipeline.rush=e.rush,this.pipeline.fade=e.fade,this.pipeline.render(this.scene,this.camera),this.automatic&&this.adapt(e.dt)}dispose(){this.pipeline.dispose(),this.shadows.dispose(),this.scene.traverse(e=>{if(e instanceof td){e.geometry.dispose();for(let t of[e.material].flat())t.dispose()}}),this.gl.dispose()}addFixed(e){e.traverse(e=>e.layers.enable(1)),this.scene.add(e)}bake(){wS(this.gl),this.shadows.bake(this.gl,this.scene,this.outline)}adapt(e){if(this.settleTime+=e,this.settleTime<2||e<=0||e>.25||(this.pace=this.pace>0?this.pace+(e-this.pace)*.03:e,this.slowTime=e>nC?this.slowTime+e:Math.max(0,this.slowTime-e*1.5),this.slowTime<1.5))return;let t=eC[eC.indexOf(this.active)+1];t?(this.firstPace||=this.pace,this.activate(t)):(this.automatic=!1,this.firstPace>0&&this.pace>this.firstPace*.9&&this.activate(this.suggested))}activate(e){this.settleTime=0,this.slowTime=0,this.pace=0,e!==this.active&&(this.active=e,this.shadows.setMapSize(ES[e].shadowSize),this.resize(),this.pipeline.configure(ES[e]))}};function iC(e){let t=new tp;return t.onBeforeCompile=t=>{t.vertexShader=t.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
transformed += normal * ${e.toFixed(3)};`)},t}function aC({site:e,landmark:t}){return e.footprints.flatMap(({minX:e,maxX:n,minZ:r,maxZ:i})=>[0,t.y].flatMap(t=>[new H(e,t,r),new H(n,t,r),new H(e,t,i),new H(n,t,i)]))}var oC=`halyard.settings`,sC={sensitivity:1,invertY:!1,fov:96,reduceMotion:!1,volume:.8,quality:`auto`,fullscreen:!0},cC=class{data;listeners=new Set;constructor(){this.data={...sC},window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches&&(this.data.reduceMotion=!0);let e=uC(oC);e&&typeof e==`object`&&this.adopt(e)}set(e,t){this.data[e]=t,dC(oC,this.data);for(let e of this.listeners)e(this.data)}observe(e){this.listeners.add(e),e(this.data)}adopt(e){let{data:t}=this;t.sensitivity=lC(e.sensitivity,.2,3,t.sensitivity),t.fov=lC(e.fov,80,115,t.fov),t.volume=lC(e.volume,0,1,t.volume),typeof e.invertY==`boolean`&&(t.invertY=e.invertY),typeof e.reduceMotion==`boolean`&&(t.reduceMotion=e.reduceMotion),typeof e.fullscreen==`boolean`&&(t.fullscreen=e.fullscreen),[`auto`,`high`,`medium`,`low`].includes(e.quality)&&(t.quality=e.quality)}};function lC(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?Math.min(n,Math.max(t,e)):r}function uC(e){try{let t=window.localStorage.getItem(e);return t===null?null:JSON.parse(t)}catch{return null}}function dC(e,t){try{window.localStorage.setItem(e,JSON.stringify(t))}catch{}}var fC=`halyard.best`,pC=class{phase=`menu`;time=0;clockRunning=!1;falls=0;best;splits=[];constructor(){this.best=mC(uC(fC))}startRun(){this.phase=`playing`,this.time=0,this.clockRunning=!1,this.falls=0,this.splits=[]}tick(e){this.clockRunning&&(this.time+=e)}split(e){this.splits[e]=this.time;let t=this.best?.splits[e];return typeof t==`number`?this.time-t:null}finish(e){this.phase=`finished`,this.clockRunning=!1;let t=this.best?.time??null,n=this.best?.splits??[],r=e.flatMap((e,t)=>{let r=this.splits[t];if(r===void 0)return[];let i=n[t];return[{name:e,time:r,delta:i?r-i:null}]}),i=t===null||this.time<t;return i&&(this.best={time:this.time,splits:Array.from(this.splits,e=>e??0)},dC(fC,this.best)),{time:this.time,best:this.best.time,isNewBest:i,delta:t===null?null:this.time-t,falls:this.falls,splits:r}}};function mC(e){if(!e||typeof e!=`object`)return null;let{time:t,splits:n}=e;return typeof t!=`number`||!Number.isFinite(t)||t<=0?null:{time:t,splits:Array.isArray(n)?n.filter(e=>typeof e==`number`):[]}}function hC(e){let t=Math.floor(Math.max(0,e)*100+1e-6),n=Math.floor(t/6e3),r=t%6e3;return`${n}:${String(Math.floor(r/100)).padStart(2,`0`)}.${String(r%100).padStart(2,`0`)}`}function $(e,t=``,...n){let r=document.createElement(e);return t&&(r.className=t),r.append(...n),r}function gC(...e){return $(`span`,`line`,...e)}function _C(e){let t=document.createElement(`div`);return t.innerHTML=e,t.firstElementChild}var vC=0;function yC(e){return vC+=1,`${e}-${vC}`}var bC={CTRL:`C`};function xC(e){let t=$(`span`,`keys`),n=e.every(e=>e.length===1);return e.forEach((e,r)=>{r>0&&!n&&t.append(CC(`+`)),t.append(SC(e));let i=bC[e];i&&t.append(CC(`/`),SC(i))}),t}function SC(e){return $(`kbd`,`key`,gC(e))}function CC(e){return $(`span`,`keys-join line`,e)}function wC(e){return $(`span`,e>0?`line is-behind`:`line`,`${e<0?`−`:`+`}${Math.abs(e).toFixed(2)}`)}var TC={vault:`Vault`,zipline:`Grab`},EC=2600,ew=.995,tw=.96,nw=6,rw=12,iw=class{root=$(`div`,`hud`);clock=$(`div`,`clock pointed`);momentum=$(`div`,`momentum`);momentumFlag=_C(`<svg class="momentum-flag" viewBox="0 0 28 17"><path class="momentum-cloth" d="M0 0 28 8.5 0 17"/></svg>`);prompt=$(`div`,`plate prompt`);hint=$(`div`,`plate hint`);checkpoint=$(`div`,`checkpoint pointed`);shownTime=``;shownMomentum=-1;shownWind=-1;full=!1;shownPrompt=null;shownHint=null;constructor(e){this.clock.setAttribute(`role`,`timer`),this.clock.setAttribute(`aria-label`,`Run time`),this.momentum.setAttribute(`aria-hidden`,`true`),this.hint.setAttribute(`role`,`status`),this.checkpoint.setAttribute(`role`,`status`),this.momentum.append($(`div`,`momentum-line`),this.momentumFlag),this.root.append($(`div`,`instruments`,this.clock,this.momentum),$(`div`,`crosshair`),this.prompt,this.hint,this.checkpoint),e.append(this.root),this.reset(),this.setVisible(!1)}setVisible(e){this.root.hidden=!e}setTime(e){let t=hC(e);if(t!==this.shownTime){if(t.length!==this.shownTime.length)this.clock.replaceChildren(...[...t].map(e=>$(`span`,/\d/.test(e)?`line figure`:`line`,e)));else for(let e=0;e<t.length;e++)t[e]!==this.shownTime[e]&&(this.clock.children[e].firstChild.nodeValue=t[e]);this.shownTime=t}}setMomentum(e,t){let{style:n}=this.momentumFlag;if(Math.abs(e-this.shownMomentum)>=.001){this.shownMomentum=e,n.setProperty(`--raised`,e.toFixed(3));let t=e>=(this.full?tw:ew);t!==this.full&&(this.full=t,this.momentum.classList.toggle(`is-full`,t))}let r=Math.round(Math.min(1,t/nw)*rw)/rw;r!==this.shownWind&&(this.shownWind=r,n.setProperty(`--wind`,r.toFixed(3)))}setHint(e){if(aw(e,this.shownHint)||(this.shownHint=e,this.hint.classList.toggle(`is-shown`,e!==null),!e))return;let{keys:t,text:n}=e;this.hint.replaceChildren(...t.length?[xC(t)]:[],gC(n.charAt(0).toUpperCase()+n.slice(1)))}setPrompt(e){e!==this.shownPrompt&&(this.shownPrompt=e,this.prompt.classList.toggle(`is-shown`,e!==null),e&&this.prompt.replaceChildren(xC([`E`]),gC(TC[e])))}showCheckpoint(e,t,n,r){this.clearCheckpoint(),this.checkpoint.replaceChildren($(`span`,`checkpoint-count`,gC($(`span`,`unseen`,`Checkpoint `),`${t}/${n}`)),$(`strong`,`line`,e),...r===null?[]:[wC(r)]);let i={opacity:0,transform:`translateY(var(--drift))`},a={opacity:1,transform:`none`};this.checkpoint.animate([{...i,easing:`ease-out`},{...a,offset:.07},{...a,offset:.92,easing:`ease-in`},i],EC)}rehearse(){this.setVisible(!0),this.root.setAttribute(`aria-hidden`,`true`),this.setHint({keys:[`SHIFT`,`SPACE`],text:`sprint`}),this.setPrompt(`vault`),this.showCheckpoint(`Start`,0,0,1)}reset(){this.root.removeAttribute(`aria-hidden`),this.clearCheckpoint(),this.setHint(null),this.setPrompt(null),this.setTime(0),this.setMomentum(0,0)}clearCheckpoint(){for(let e of this.checkpoint.getAnimations())e.cancel()}};function aw(e,t){return e===t?!0:!e||!t?!1:e.text===t.text&&e.keys.length===t.keys.length&&e.keys.every((e,n)=>e===t.keys[n])}function ow(e,t){let n=$(`button`,`row`,gC(e));return n.type=`button`,n.addEventListener(`click`,t),{element:n,focus:e=>n.focus(e),press:()=>n.click()}}function sw(e){let{min:t,max:n,step:r}=e,i=uw(e.help),a=$(`label`,`line`,e.label),o=$(`input`,`slider`);o.id=a.htmlFor=yC(`setting`),o.type=`range`,o.min=String(t),o.max=String(n),o.step=String(r),o.setAttribute(`aria-describedby`,i.id);let s=$(`span`,`line row-value`);return s.setAttribute(`aria-hidden`,`true`),o.addEventListener(`input`,()=>e.write(o.valueAsNumber)),{element:$(`div`,`row row--setting`,a,o,s),help:i,focus:e=>o.focus(e),sync:()=>{let r=e.read();o.valueAsNumber=r,o.style.setProperty(`--fill`,String((r-t)/(n-t))),o.setAttribute(`aria-valuetext`,e.speak(r)),s.textContent=e.show(r)}}}function cw(e){let t=uw(e.help),[n,r]=[$(`span`,`line option`,`Off`),$(`span`,`line option`,`On`)],i=$(`span`,`options`,n,r);i.setAttribute(`aria-hidden`,`true`);let a=$(`button`,`row row--setting`,gC(e.label),i);return a.type=`button`,a.setAttribute(`role`,`switch`),a.setAttribute(`aria-describedby`,t.id),a.addEventListener(`click`,({target:t})=>{let i=t===r||t!==n&&!e.read();i!==e.read()&&e.write(i)}),{element:a,help:t,focus:e=>a.focus(e),press:()=>a.click(),nudge:t=>{e.read()!==t>0&&a.click()},sync:()=>{let t=e.read();a.setAttribute(`aria-checked`,String(t)),n.classList.toggle(`is-chosen`,!t),r.classList.toggle(`is-chosen`,t)}}}function lw(e){let t=uw(e.help),n=gC(e.label);n.id=yC(`setting`);let r=e.choices.map(([r,i])=>{let a=$(`input`,`option-input`);return a.type=`radio`,a.name=n.id,a.value=r,a.setAttribute(`aria-describedby`,t.id),a.addEventListener(`change`,()=>e.write(r)),{value:r,radio:a,option:$(`label`,`line option`,a,i)}}),i=()=>Math.max(0,r.findIndex(({value:t})=>t===e.read())),a=e=>{let{radio:t}=r[e];t.focus(),t.click()},o=$(`div`,`row row--setting`,n,$(`span`,`options`,...r.map(({option:e})=>e)));return o.setAttribute(`role`,`radiogroup`),o.setAttribute(`aria-labelledby`,n.id),{element:o,help:t,focus:e=>r[i()].radio.focus(e),press:()=>a((i()+1)%r.length),nudge:e=>{let t=i()+e;t>=0&&t<r.length&&a(t)},sync:()=>{let e=i();r.forEach(({radio:t,option:n},r)=>{t.checked=r===e,n.classList.toggle(`is-chosen`,r===e)})}}}function uw(e){let t=$(`p`,`help`,e);return t.id=yC(`help`),t.hidden=!0,t}function dw(e,t,n,...r){t.id=yC(`heading`);let i=$(`section`,`screen screen--${e}`,t,...r);return i.setAttribute(`aria-labelledby`,t.id),e!==`title`&&(i.setAttribute(`role`,`dialog`),i.setAttribute(`aria-modal`,`true`)),i.hidden=!0,{name:e,element:i,rows:n}}function fw(e){return $(`h2`,`heading line`,e)}function pw(...e){return $(`div`,`rows`,...e.map(e=>e.element))}var mw=[[[`W`,`A`,`S`,`D`],`Move`],[[`MOUSE`],`Look`],[[`SHIFT`],`Sprint, hold`],[[`SPACE`],`Jump, hold for height`],[[`CTRL`],`Slide, hold to stay low`],[[`E`],`Vault and grab`],[[`R`],`Last checkpoint`],[[`ESC`],`Pause`]],hw=[[`Land in a slide.`,`Hold slide while you fall and even a big drop costs no speed.`],[`Jump off walls.`,`Running along one carries you, jumping off it takes you further.`],[`Press E early.`,`A moment before the obstacle is soon enough.`],[`Stay fast.`,`Unbroken running builds momentum, and momentum raises your top speed.`]];function gw(e){let t=$(`dl`,`key-map`,...mw.map(([e,t])=>$(`div`,`key-map-line`,$(`dt`,``,xC(e)),$(`dd`,``,gC(t))))),n=$(`ul`,`tips`,...hw.map(([e,t])=>$(`li`,``,$(`strong`,``,e),` ${t}`))),r=ow(`Back`,e);return dw(`controls`,fw(`Controls`),[r],$(`div`,`columns`,t,n),pw(r))}var _w={0:[74,`M37 0C59 0 74 13 74 36V64C74 87 59 100 37 100S0 87 0 64V36C0 13 15 0 37 0ZM37 20C28.5 20 24 25.5 24 36V64C24 74.5 28.5 80 37 80S50 74.5 50 64V36C50 25.5 45.5 20 37 20Z`],1:[46,`M22 0H46V100H22V27L0 40V14Z`],2:[72,`M36 0C58 0 71 11 71 30 71 41 66 49 55 58L28 80H72V100H0V81L38 49C44 44 47 38 47 31 47 24 43 20 36 20 28 20 24 24.5 24 33H0C0 12 14 0 36 0Z`],3:[72,`M36 0C58 0 71 10 71 28 71 38 66 45 57 49 67 53 72 61 72 71 72 90 58 100 36 100 15 100 1 90 0 71H24C24.5 77 28.5 80 36 80 44 80 48 76.5 48 69.5 48 62.5 44 59 35 59H25V40H35C43 40 47 36.5 47 30 47 23.5 43.5 20 36 20 29 20 25 23 25 28H1C2 10 16 0 36 0Z`],4:[77,`M42 0H64V60H77V80H64V100H40V80H0V61ZM40 60V30L20 60Z`],5:[71,`M6 0H66V20H28L27 36C31 33 36 32 42 32 60 32 71 45 71 65 71 88 58 100 36 100 14 100 1 90 0 71H24C25 77 29 80 35.5 80 43.5 80 47 75 47 66 47 56.5 43 52 35.5 52 30.5 52 27 54 25.5 57H3Z`],6:[73,`M38 0H65L43 36C61 37 73 49 73 67 73 88 59 100 36.5 100S0 88 0 67C0 58 3 51 8 43ZM36.5 56C28.5 56 24 60 24 68S28.5 80 36.5 80 49 76 49 68 44.5 56 36.5 56Z`],7:[70,`M0 0H70V20L40 100H14L44 21H0Z`],8:[74,`M37 0C58 0 70 10 70 27 70 37 65 44 57 48 68 52 74 60 74 71 74 90 60 100 37 100S0 90 0 71C0 60 6 52 17 48 9 44 4 37 4 27 4 10 16 0 37 0ZM37 19C30.5 19 27.5 22.5 27.5 29S30.5 39.5 37 39.5 46.5 35.5 46.5 29 43.5 19 37 19ZM37 58C28.5 58 24 62 24 69.5S28.5 81 37 81 50 77 50 69.5 45.5 58 37 58Z`],9:[73,`M35 100H8L30 64C12 63 0 51 0 33 0 12 14 0 36.5 0S73 12 73 33C73 42 70 49 65 57ZM36.5 44C44.5 44 49 40 49 32S44.5 20 36.5 20 24 24 24 32 28.5 44 36.5 44Z`],":":[32,`M4 24H28V48H4ZM4 76H28V100H4Z`],".":[32,`M4 76H28V100H4Z`]},vw=100,yw=9;function bw(e){let t=0,n=``;for(let r of e){let[e,i]=_w[r];n+=`<path transform="translate(${t})" d="${i}"/>`,t+=e+yw}let r=t-yw;return{art:_C(`<svg class="result-time" viewBox="0 0 ${r} ${vw}" aria-hidden="true">${n}</svg>`),aspect:r/vw}}function xw(e,t){let n=$(`p`,`result`);n.id=yC(`result`);let r=$(`dl`,`facts`),i=$(`ol`,`splits`);i.setAttribute(`aria-label`,`Checkpoint times`);let a=[ow(`Restart`,e),ow(`Quit to title`,t)],o=dw(`finish`,fw(`LEVEL COMPLETE`),a,n,r,i,pw(...a));return o.element.setAttribute(`aria-describedby`,n.id),{screen:o,fill(e){let{best:t,isNewBest:a,delta:o,falls:s}=e,c=hC(e.time),{art:l,aspect:u}=bw(c);return n.replaceChildren(l,$(`span`,`unseen`,`Time ${c}${a?`, a new best`:``}`)),r.replaceChildren(Sw(`Best`,gC(hC(t)))),o!==null&&r.append(Sw(a?`On previous best`:`To best`,wC(o))),r.append(Sw(`Falls`,gC(String(s)))),i.hidden=e.splits.length===0,i.replaceChildren(...e.splits.map(e=>$(`li`,`split`,gC(e.name),gC(hC(e.time)),e.delta===null?``:wC(e.delta)))),u}}}function Sw(e,t){return $(`div`,`fact`,$(`dt`,`line`,e),$(`dd`,``,t))}function Cw(){return document.body.classList.contains(`ready`)}function ww(e){let t=new MutationObserver(()=>{Cw()&&(t.disconnect(),e())});t.observe(document.body,{attributeFilter:[`class`]})}function Tw(){let e=document.querySelector(`.loading-hoist`);return`${getComputedStyle(e).transform} ${getComputedStyle(e.firstElementChild).transform}`}var Ew=165,eT=100,tT=7,nT=.85,rT=2400,iT=4,aT=16,oT={start:13,length:88},sT=class{element;ripple;still=!1;constructor(e){let t=_C(`<svg class="pennant" viewBox="0 0 ${Ew} ${eT}"><path d="M0 0 ${Ew} ${eT/2} 0 ${eT}"/><text class="pennant-words" x="${oT.start}" y="${eT/2}" textLength="${oT.length}" lengthAdjust="spacingAndGlyphs">${e}</text></svg>`);this.element=$(`div`,`flag-cloth`,t),this.element.setAttribute(`aria-hidden`,`true`);let[n,r]=t.children;this.ripple=[cT(n,e=>({d:`path("${dT(e)}")`})),cT(r,e=>({transform:`skewY(${uT(e).toFixed(2)}deg)`}))]}setStill(e){this.still=e;for(let t of this.ripple)e?t.cancel():t.play()}hoist(e,t){this.still||this.element.animate([{transform:e},{transform:`none`}],{duration:t,easing:`cubic-bezier(0.16, 1, 0.3, 1)`})}};function cT(e,t){let n=Array.from({length:17},(e,n)=>t(n/aT));return e.animate(n,{duration:rT,iterations:1/0})}function lT(e,t){let n=e/Ew;return tT*n*Math.sin(2*Math.PI*(nT*(n-1)-t))}function uT(e){let t=oT.start+oT.length;return Math.atan(lT(t,e)/t)*180/Math.PI}function dT(e){let t=Ew/iT,n=(t,n)=>eT/2*(1+n*(1-t/Ew))+lT(t,e),r=(e,t,r)=>{let i=(t-e)/3,a=e=>(n(e+.5,r)-n(e-.5,r))*i;return`C${[e+i,n(e,r)+a(e),t-i,n(t,r)-a(t),t,n(t,r)].map(e=>e.toFixed(2)).join(` `)}`},i=`M0 0`;for(let e=0;e<iT;e++)i+=r(e*t,(e+1)*t,-1);for(let e=iT;e>0;e--)i+=r(e*t,(e-1)*t,1);return`${i}Z`}function fT(e,t,n){let{data:r}=e,i=[sw({label:`Mouse sensitivity`,min:.2,max:3,step:.05,help:`How far the view turns when you move the mouse.`,read:()=>r.sensitivity,write:t=>e.set(`sensitivity`,t),show:e=>e.toFixed(2),speak:e=>`${e.toFixed(2)} times`}),cw({label:`Invert vertical look`,help:`Pull the mouse back to look up.`,read:()=>r.invertY,write:n=>{t(),e.set(`invertY`,n)}}),sw({label:`Field of view`,min:80,max:115,step:1,help:`A wider view shows more of the roofs and feels faster.`,read:()=>r.fov,write:t=>e.set(`fov`,t),show:e=>`${Math.round(e)}°`,speak:e=>`${Math.round(e)} degrees`}),cw({label:`Reduce camera motion`,help:`Turns head bob, tilt, landing dips and speed blur right down.`,read:()=>r.reduceMotion,write:n=>{t(),e.set(`reduceMotion`,n)}}),sw({label:`Volume`,min:0,max:1,step:.05,help:`Footsteps, wind and everything else.`,read:()=>r.volume,write:t=>e.set(`volume`,t),show:e=>`${Math.round(e*100)}%`,speak:e=>`${Math.round(e*100)} percent`}),lw({label:`Graphics quality`,help:`Auto picks a level for this computer and steps down if frames stay slow.`,choices:[[`auto`,`Auto`],[`high`,`High`],[`medium`,`Medium`],[`low`,`Low`]],read:()=>r.quality,write:n=>{t(),e.set(`quality`,n)}}),cw({label:`Fullscreen`,help:`Fills the screen while you run. In Chrome and Edge it also keeps Ctrl+W from closing the tab.`,read:()=>r.fullscreen,write:n=>{t(),e.set(`fullscreen`,n)}})];e.observe(()=>{for(let e of i)e.sync?.()});let a=ow(`Back`,n);return dw(`settings`,fw(`Settings`),[...i,a],pw(...i),$(`div`,`helps`,...i.map(e=>e.help)),pw(a))}function pT(e,t){let n=window.matchMedia(`(prefers-reduced-motion: reduce)`),r=()=>t(n.matches||e.data.reduceMotion);n.addEventListener(`change`,r),e.observe(r)}var mT=240,hT=300,gT=class{parent;actions;root=$(`div`,`menu`);strip=$(`div`,`strip-flag pointed`);pennant=new sT(`NEW BEST`);screens;finish;best=$(`p`,`best line`);notice=$(`p`,`notice`);current=null;active=0;trail=[];pressedHere=new Set;openedAt=0;leaving=0;constructor(e,t,n){this.parent=e,this.actions=n,this.finish=xw(this.press(()=>n.start()),this.press(()=>n.quit())),this.screens={title:this.createTitle(),pause:this.createPause(),controls:gw(this.press(()=>this.back())),settings:fT(t,()=>n.click(),this.press(()=>this.back())),finish:this.finish.screen},this.notice.setAttribute(`role`,`alert`),this.root.append($(`div`,`menu-sheet`),$(`div`,`menu-page`,$(`div`,`menu-content`,$(`div`,`strip`,this.strip),$(`div`,`flag`,this.pennant.element),...Object.values(this.screens).map(e=>e.element))),$(`div`,`menu-mast`)),this.root.hidden=!0,e.append(this.root),pT(t,t=>{e.classList.toggle(`is-still`,t),this.pennant.setStill(t)}),ww(()=>this.takeOver()),this.root.addEventListener(`focusin`,this.onFocusIn),this.root.addEventListener(`pointermove`,this.onPointerMove),this.root.addEventListener(`mousedown`,this.onMouseDown),window.addEventListener(`keydown`,this.onKeyDown),window.addEventListener(`keyup`,this.onKeyUp),window.addEventListener(`resize`,()=>this.placeStrip())}showTitle(e){this.best.hidden=e===null,e!==null&&this.best.replaceChildren(`Best `,$(`strong`,``,hC(e))),this.trail.length=0,this.show(this.screens.title)}showPause(e=``){this.notice.textContent=e,this.notice.hidden=e===``,this.trail.length=0,this.show(this.screens.pause)}showFinish(e){this.root.style.setProperty(`--time-aspect`,String(this.finish.fill(e))),this.root.classList.toggle(`is-best`,e.isNewBest),this.trail.length=0,this.show(this.screens.finish),e.isNewBest&&this.pennant.hoist(`translateY(100vh)`,1100)}hide(){this.current&&(this.current=null,this.root.classList.remove(`is-open`),this.root.inert=!0,this.parent.classList.remove(`has-menu`),this.leaving=window.setTimeout(()=>{this.root.hidden=!0},mT))}createTitle(){let e=$(`h1`,`word-heading`,_C(`<svg class="word" aria-hidden="true"><use href="#halyard"/></svg>`),$(`span`,`unseen`,`HALYARD`)),t=[ow(`Start Game`,this.press(()=>this.actions.start())),ow(`Controls`,this.press(()=>this.enter(`controls`))),ow(`Settings`,this.press(()=>this.enter(`settings`)))];return dw(`title`,e,t,$(`p`,`tagline line`,`Red marks the way.`),pw(...t),this.best)}createPause(){let e=[ow(`Resume`,this.press(()=>this.actions.resume())),ow(`Last checkpoint`,this.press(()=>this.actions.retry())),ow(`Restart run`,this.press(()=>this.actions.start())),ow(`Controls`,this.press(()=>this.enter(`controls`))),ow(`Settings`,this.press(()=>this.enter(`settings`))),ow(`Quit to title`,this.press(()=>this.actions.quit()))];return dw(`pause`,fw(`Paused`),e,this.notice,pw(...e))}press(e){return()=>{this.actions.click(),e()}}enter(e){this.current&&this.trail.push({screen:this.current,row:this.active}),this.show(this.screens[e])}back(){let e=this.trail.pop();e&&this.show(e.screen,e.row)}show(e,t=0){let n=!this.current;this.current=e,this.pressedHere.clear(),this.root.dataset.screen=e.name;for(let{element:t}of Object.values(this.screens))t.hidden=t!==e.element;n&&(window.clearTimeout(this.leaving),this.openedAt=performance.now(),this.root.hidden=!1,this.root.inert=!Cw(),this.parent.classList.add(`has-menu`),Cw()&&this.root.offsetWidth,this.root.classList.add(`is-open`)),this.activate(t),e.rows[t].focus()}takeOver(){this.root.isConnected&&(this.pennant.hoist(Tw(),800),this.root.inert=!1,this.current?.rows[this.active].focus())}activate(e){this.current&&(this.active=e,this.current.rows.forEach((t,n)=>{t.element.classList.toggle(`is-active`,n===e),t.help&&(t.help.hidden=n!==e)}),this.placeStrip())}placeStrip(){let e=this.current?.rows[this.active];e&&(this.strip.style.setProperty(`--top`,`${e.element.offsetTop}px`),this.strip.style.setProperty(`--height`,`${e.element.offsetHeight}px`))}rowAt(e){return this.current?.rows.findIndex(({element:t})=>e instanceof Node&&t.contains(e))??-1}onFocusIn=e=>{let t=this.rowAt(e.target);t>=0&&t!==this.active&&this.activate(t)};onPointerMove=e=>{if(e.buttons!==0||e.movementX===0&&e.movementY===0)return;let t=this.rowAt(e.target);t<0||t===this.active||(this.activate(t),this.current?.rows[t]?.focus({preventScroll:!0}))};onMouseDown=e=>{e.target.closest(`button, input, label`)||e.preventDefault()};onKeyDown=e=>{let{current:t}=this;if(!t||this.root.inert||e.ctrlKey||e.metaKey||e.altKey)return;let{code:n,key:r,repeat:i}=e;if(!i)this.pressedHere.add(n);else if(!this.pressedHere.has(n)){e.preventDefault();return}let a=t.rows[this.active];if(r===`Enter`||r===` `)e.preventDefault(),!i&&performance.now()-this.openedAt>hT&&a.press?.();else if(r===`Escape`)!i&&this.trail.length>0&&this.press(()=>this.back())();else if(r===`ArrowUp`||r===`ArrowDown`){e.preventDefault();let n=t.rows.length,a=this.active+(r===`ArrowDown`?1:-1);if(i&&(a<0||a>=n))return;this.activate((a+n)%n),t.rows[this.active].focus()}else(r===`ArrowLeft`||r===`ArrowRight`)&&a.nudge&&(e.preventDefault(),a.nudge(r===`ArrowRight`?1:-1))};onKeyUp=e=>{this.current&&e.key===` `&&e.preventDefault()}},_T=class{y;x;z;cos;sin;hr;hf;constructor(e,t,n,r){this.y=r;let i=e.at((t[0]+t[1])/2,(n[0]+n[1])/2);this.x=i.x,this.z=i.z,this.cos=Math.cos(e.yaw),this.sin=Math.sin(e.yaw),this.hr=(t[1]-t[0])/2,this.hf=(n[1]-n[0])/2}contains(e,t,n){if(t<this.y[0]||t>this.y[1])return!1;let r=e-this.x,i=n-this.z;return Math.abs(r*this.cos-i*this.sin)<=this.hr&&Math.abs(r*this.sin+i*this.cos)<=this.hf}},vT=class{list;reached=0;constructor(e){this.list=e}get index(){return this.reached}get current(){return this.list[this.reached]}reset(){this.reached=0}set(e){this.reached=Math.min(this.list.length-1,Math.max(0,e))}update(e,t,n){for(let r=this.list.length-1;r>this.reached;r--)if(this.list[r].zone.contains(e,t,n))return this.reached=r,!0;return!1}},yT={ribbon:{color:Z.white,pattern:X.ribbon,a:1.7,b:3.6,seed:1},ribbonCool:{color:Z.chalk,pattern:X.ribbon,a:2.4,b:3.9,seed:2},punched:{color:Z.white,pattern:X.punched,a:2.6,b:3.4,seed:3},punchedTight:{color:Z.chalk,pattern:X.punched,a:1.9,b:3.2,seed:4},curtain:{color:Z.glass,pattern:X.curtain,a:1.5,b:3.7,seed:5},panel:{color:Z.white,pattern:X.panel,a:3.2,b:2.8,seed:6}},bT=[-200,200];function xT(){let e=new d3,t=[],n=[],r=(e,n,r,i,a,o,s,c=[r,i+1])=>{let{x:l,z:u}=e.at(r,i),d=e.yaw-Math.atan2(c[0]-r,c[1]-i);t.push({name:n,x:l,y:a,z:u,yaw:d,zone:new _T(e,o.r,o.f,[a-1.5,a+7]),fallY:s})},i=(e,t,r,i,a,o=bT)=>{n.push({zone:new _T(e,t,r,o),keys:i,text:a})},a=new g3(e,0,0,0);CT(a,r,i),wT(a,r,i);let o=new g3(e,6,-184,-Math.PI/2);ET(o,r,i);let s=new g3(e,92,-184,0);eE(s,r,i);let c=new g3(e,172,-398,-Math.PI/2);oE(s,c,r,i);let l=lE(c,r,i),u=c.at(8,142);return{site:e,collision:e.collision,ziplines:e.ziplines,checkpoints:t,hints:n,finish:l,sections:{start:a,vents:o,walls:s,home:c},landmark:{x:u.x,y:-20.4,z:u.z}}}function ST(e,t,n,r){e.marking(t,[n-1.7,n-.02],r,Q.redChevron)}function CT(e,t,n){e.building({r:[-12,12],f:[-13,54],top:0,facade:yT.ribbon,edges:{front:`lip`}}),v8(e,[-2.8,2.8],[-12.4,-7],0,3.1,{red:!0}),t(e,`Start`,0,-4,0,{r:[-12,12],f:[-13,20]},-13),n(e,[-12,12],[-13,3],[`W`,`A`,`S`,`D`],`move`),n(e,[-12,12],[3,9.5],[`SHIFT`],`hold to sprint`),y8(e,[-11.6,11.6],17,0,Q.red,.62),n(e,[-12,12],[9.5,17.5],[`SPACE`],`jump`),b8(e,[-11.6,11.6],[30,31.8],0,1.18,1.9),n(e,[-12,12],[21,31],[`CTRL`],`hold to slide`),x8(e,[-4.5,4.5],[42,42.7],0,1);for(let t of[-1,1]){let n=t<0?[-11.6,-4.5]:[4.5,11.6];e.block({r:n,f:[41,44.4],y:[0,2.5],finish:{side:Q.louver,top:Q.metal,bevel:.06},solid:{surface:`metal`}}),e.block({r:[n[0]-.05,n[1]+.05],f:[40.9,44.5],y:[2.5,2.66],finish:{side:Q.plaster,bottom:!0},solid:!1})}n(e,[-12,12],[33,42.5],[`E`],`vault`),ST(e,[-2.2,2.2],54,0),n(e,[-12,12],[46,57],[`SHIFT`,`SPACE`],`sprint and jump the gap`),e.flag(-3.4,53.4,0,3.4),e.flag(3.4,53.4,0,3.4),_8(e,[4.4,9.4],[20.5,27],0),_8(e,[-9.4,-4.4],[20.5,27],0),h8(e,-9.4,3,0,4),C8(e,8.6,1.5,0),m8(e,9.2,10,0),g8(e,-7.2,12.4,0),g8(e,-8.4,35.5,0),g8(e,8.2,36.5,0,1.1),ix(e,-10.6,51,0,[4.6,6.2,3.4]),m8(e,9.6,49.5,0),T8(e,[-.8,.8],[-6.8,16],0),T8(e,[-.8,.8],[18,29.6],0),T8(e,[-.8,.8],[32.2,41.6],0),T8(e,[-.8,.8],[43.2,52],0),E8(e,[-8.3,5.8],[-8.3,16.2],0),E8(e,[6.4,10],[8.2,10],0),tx(e,5.6,14,0),tx(e,-5.4,47.4,0),ex(e,7.4,52.6,0),rx(e,10.2,5.4,0,.6,2.4),ax(e,0,-7.6,3.3,7.2,2.75,`halyard`,0,.7)}function wT(e,t,n){e.building({r:[-9,8],f:[57.2,74.5],top:-.7,facade:yT.punched,edges:{front:`lip`,back:`lip`}}),t(e,`Rooftops`,0,60,-.7,{r:[-9,8],f:[57,74]},-14),h8(e,-7,65.5,-.7,3),g8(e,6.4,62,-.7),tx(e,5.6,67.6,-.7),E8(e,[-5.4,58],[-5.4,73.4],-.7),ST(e,[-1.6,2.8],74.5,-.7),e.flag(3.8,74,-.7,3.2),e.flag(-2.6,74,-.7,3.2),e.building({r:[-6,11],f:[79.4,95],top:-1.4,facade:yT.ribbonCool,edges:{front:`lip`,back:`lip`}}),_8(e,[5.5,9.5],[83,90],-1.4),m8(e,-4.4,86,-1.4),m8(e,-4.4,88,-1.4),rx(e,-4.6,91.6,-1.4,.7,-.9),ST(e,[.4,5],95,-1.4),n(e,[-6,11],[80,96],[`SHIFT`,`SPACE`],`hold sprint and jump`),e.flag(6,94.5,-1.4,3.2),e.building({r:[-3,14],f:[100.6,115],top:-1.4,facade:yT.punchedTight,edges:{front:`rail`,back:`lip`},gaps:{front:[5.7,7.5]}}),v8(e,[-2.6,1.4],[106,111.4],-1.4,2.9,{red:!1,door:`back`}),C8(e,11.4,105.5,-1.4,1.3,2.2),TT(e,6.6,1.7,[114.6,130.4],-1.4),n(e,[-3,14],[103,116],[],`take the bridge`),e.building({r:[-1,15],f:[130,144],top:-1.4,facade:yT.ribbon,edges:{front:`lip`,back:`rail`},gaps:{back:[5.7,7.5]}}),h8(e,12.6,136,-1.4,3),g8(e,1.4,134,-1.4),E8(e,[10.8,131],[10.8,143],-1.4),ex(e,11.6,141.6,-1.4),ST(e,[4,9],144,-1.4),e.building({r:[-3,15],f:[148.2,166],top:.8,facade:yT.curtain,edges:{front:`lip`,back:`open`}}),e.block({r:[2.4,10.6],f:[148.02,148.2],y:[.36,.83],finish:{side:Q.red,top:Q.red,bevel:.02},solid:!1}),n(e,[-1,15],[133,149],[`SHIFT`,`SPACE`],`jump and hold W to climb the ledge`),m8(e,-1.2,153,.8),m8(e,-1.2,155,.8),tx(e,.6,160.4,.8),T8(e,[5.4,7],[149.6,160.6],.8),ix(e,13,152,.8,[5.2,3.8]),ax(e,12.2,160,.8,7,3,`orbital`,Math.PI*.62,1.4),S8(e,[4.6,7.8],[161.6,165.5],.8,1.05,{up:9.4,forward:10.8}),e.flag(3.6,165.2,.8,3.6),e.flag(8.8,165.2,.8,3.6),n(e,[-3,15],[152,167],[`SPACE`],`jump off the red ramp`)}function TT(e,t,n,r,i){let a=n/2;e.block({r:[t-a,t+a],f:r,y:[i-.16,i+.02],finish:{side:Q.red,top:{color:Z.red,pattern:X.ribbed,a:.42},bottom:Q.darkMetal},solid:{surface:`metal`}});let o=Math.round((r[1]-r[0])/2),s=(r[1]-r[0])/o;for(let n of[-1,1]){let c=t+n*(a-.05);e.beam([c,i-1.15,r[0]],[c,i-1.15,r[1]],.07,Q.red,6);for(let t=0;t<o;t++){let n=r[0]+s*t,a=t%2==0;e.beam([c,a?i-.1:i-1.15,n],[c,a?i-1.15:i-.1,n+s],.045,Q.red,5)}e.block({r:[Math.min(c,c-n*.06),Math.max(c,c-n*.06)],f:r,y:[i,i+.1],finish:{side:Q.red},solid:!1})}}function ET(e,t,n){e.building({r:[-9.6,9.6],f:[-13,52],top:0,facade:yT.punched,edges:{front:`lip`,right:`open`}}),e.edge(`wall`,[9.28,9.6],[9,52],0),t(e,`Vent line`,0,3,0,{r:[-9.6,9.6],f:[-13,13]},-14),e.marking([-1.2,1.2],[-3,1.8],0,Q.redChevron),n(e,[-9.6,9.6],[-13,2],[],`turn right`),v8(e,[-8.8,-4.6],[-11.6,-6],0,3,{red:!1}),h8(e,-8,3,0,3),ix(e,-8.2,-3.5,0,[6.4,4.2,5.2]),T8(e,[-.8,.8],[2,14.4],0),T8(e,[-.8,.8],[17.4,24.4],0),T8(e,[-.8,.8],[28.6,33.4],0),T8(e,[-.8,.8],[35.4,39.8],0),E8(e,[-6.4,7],[-6.4,14.6],0),tx(e,6.6,11.4,0),rx(e,-8.2,8.8,0,.75,-1.1);let r=[-9.28,9.28];b8(e,r,[15,16.8],0,1.16,2),n(e,[-9.6,9.6],[6,17],[`CTRL`],`hold to slide under the ducts`),b8(e,r,[25,28],0,1.16,1.7,{red:!0}),g8(e,6.8,20.6,0),g8(e,-6.8,20.6,0),y8(e,r,34.4,0,Q.red,.62),b8(e,r,[40.5,45.5],0,1.18,1.3),h8(e,7.6,49.4,0,1),h8(e,-7.6,49.4,0,1);let i=-5.2,a={...yT.curtain,b:3.05};e.ramp([-5,5],[52,70],-29.2,0,i,{side:a,top:{...Q.skylight,color:Z.glass,a:1.25}},{surface:`glass`}),e.registerFootprint([-5,5],[52,70]),e.building({r:[-5,5],f:[70,73],top:i,facade:a,edges:{left:`open`,right:`open`,front:`open`,back:`open`}});for(let t of[-1,1]){let n=t<0?[-5.3,-5]:[5,5.3];e.ramp(n,[52,70],-6.2,.42,-4.78,{side:Q.red,top:Q.red},{wallRun:!1,vault:!1})}let o=e=>0+-5.2*(e-52)/18;e.block({r:[-5.3,5.3],f:[60.6,61.4],y:[o(61)+1.35,o(61)+2.3],finish:{side:Q.red,bottom:!0,bevel:.05},solid:{surface:`metal`,wallRun:!1}}),n(e,[-9.6,9.6],[47,62],[`CTRL`],`hold to slide down the glass`),ST(e,[-2.4,2.4],73,i)}function eE(e,t,n){e.building({r:[-7.2,11],f:[-9,14],top:-5.6,facade:yT.ribbon,edges:{left:`open`,front:`lip`}}),t(e,`Long wall`,3.2-nE,3.4,-5.6,{r:[-7.2,11],f:[-9,14]},-21),T8(e,[-6.6,1],[-.8,.8],-5.6),e.marking([1.2,3.6],[-1.8,3],-5.6,Q.redChevron),n(e,[-9,11],[-9,2],[],`turn left`),T8(e,[1.6,3.2],[3.2,9.6],-5.6),h8(e,9,3,-5.6,3),E8(e,[7.6,-7.6],[7.6,5],-5.6),g8(e,8.6,-5.4,-5.6),v8(e,[4.6,9.4],[8.4,13],-5.6,2.9,{red:!1,door:`back`}),aE(e,`right`,3.2,[14,33.5],[-46,3.4],[-4.6,-2.2],12,-5.6),n(e,[-7.2,11],[2,15],[`SHIFT`,`SPACE`],`jump at the red wall and hold W`),n(e,[-6,6],[21,29],[`SPACE`],`jump off the wall`,[-6.3,4]);let r=3.2+m3;e.building({r:[-9,r],f:[30.5,47],top:-6.2,facade:yT.punched,edges:{front:`lip`,back:`lip`,right:`open`}}),tE(e,[3.2,r],[33.5,44],[-6.2,-2.2]),e.edge(`wall`,[3.2,r],[44,47],-6.2),t(e,`Crosswind`,-1.6,34,-6.2,{r:[-9,3.2],f:[30.5,47]},-21,[-4.9+nE,47]),m8(e,-7.2,35,-6.2),m8(e,-7.2,37,-6.2),tx(e,1.6,42,-6.2),E8(e,[-5.6,31],[-5.6,45.6],-6.2),rx(e,-7.6,40.6,-6.2,.7,-.7),aE(e,`left`,-4.9,[47,66.5],[-46,2.4],[-5.2,-2.8],12,-6.2),n(e,[-9,3.2],[38,48],[`SHIFT`,`SPACE`],`jump at the red wall and hold W`),n(e,[-6,6],[52,61],[`SPACE`],`jump off the wall`,[-6.9,4]);let i=-4.9-m3;e.building({r:[i,9],f:[62.5,86],top:-6.8,facade:yT.ribbonCool,edges:{front:`lip`,back:`lip`,left:`open`}}),tE(e,[i,-4.9],[66.5,77],[-6.8,-2.8]),e.edge(`wall`,[i,-4.9],[77,86],-6.8)}function tE(e,t,n,r){e.block({r:t,f:n,y:r,finish:{side:Q.parapet,top:Q.coping,bevel:.03},solid:{wallRun:!1,vault:!1,mantle:!1}})}var nE=.8,rE=4.4,iE=.3;function aE(e,t,n,r,i,a,o,s){let c=t===`right`,l=(e,t)=>c?[n+e,n+t]:[n-t,n-e],u=l(0,o);e.collider(u,r,i);let d=(t,n,r,i)=>{e.block({r:t,f:n,y:r,finish:i,solid:!1})},f={color:Z.red,pattern:X.chevron,a:2.4,b:c?-1:1},p=s===void 0?r[0]:r[0]-rE;if(d(u,r,[i[0],a[0]],{side:yT.panel}),d(l(0,iE),[p,r[1]],a,{side:yT.panel,[c?`left`:`right`]:f}),d(l(iE,o),r,a,{side:yT.panel}),d(u,r,[a[1],i[1]],{side:yT.panel,top:Q.roof}),e.block({r:[u[0]-.12,u[1]+.12],f:[r[0]-.12,r[1]+.12],y:[i[1],i[1]+.3],finish:{side:Q.plaster,bottom:!0,bevel:.04},solid:{wallRun:!1}}),e.registerFootprint(u,r),s===void 0)return;let m=[p,r[0]],h=a[1]+.14;d(l(0,iE),m,[s,a[0]],{side:Q.plaster}),d(l(-.04,.33999999999999997),[p-.04,r[0]],[a[1],h],{side:Q.plaster,top:Q.coping,bottom:!0,bevel:.03}),e.collider(l(0,iE),m,[s,h],{wallRun:!1,vault:!1,mantle:!1}),e.marking(l(-1.35,-.25),[p+.4,r[0]-.02],s,Q.redChevron)}function oE(e,t,n,r){let i=-1.8;x8(e,[-4.9,8.68],[73,73.8],-6.8,1.05),g8(e,6.8,78.5,-6.8),m8(e,7,69,-6.8),ST(e,[-1.8,2.6],86,-6.8),e.flag(3.6,85.4,-6.8,3.2),e.building({r:[-6.6,7],f:[91.6,113],top:-7.6,facade:yT.punchedTight,edges:{front:`lip`,back:`lip`}}),n(e,`Crossing`,0,93.6,-7.6,{r:[-6.6,7],f:[91.6,113]},-23,[2.0999999999999996,113]),b8(e,[-6.28,6.68],[99.5,101.7],-7.6,1.18,1.8),m8(e,-5,106.5,-7.6),tx(e,5,96.6,-7.6),T8(e,[1.3,2.9],[102.4,108.4],-7.6),r(e,[-6.6,7],[102,114],[`SHIFT`,`SPACE`],`right wall, then left wall`),r(e,[-6,6],[118,127],[`SPACE`],`jump to the left wall`,[-7.6,4]),aE(e,`right`,2.9,[113,126],[-46,1.2],[-6.6,-4.2],11,-7.6),aE(e,`left`,i,[119.5,135.5],[-46,.2],[-7.2,-4.8],11);let a=i-m3;e.building({r:[a,14],f:[132.5,160],top:-9,facade:yT.ribbon,edges:{front:`rail`,back:`lip`,left:`open`}}),tE(e,[a,i],[135.5,145],[-9,-4.8]),e.edge(`wall`,[a,i],[145,160],-9),n(e,`Cable`,3,137.6,-9,{r:[i,14],f:[132.5,154]},-23,[5.7,145]),h8(e,12,138,-9,3),e.block({r:[i,13.68],f:[145,160],y:[-9,-6.9],finish:{side:Q.wall,top:Q.roof,bevel:.03}}),e.block({r:[2,9.4],f:[144.82,145],y:[-7.34,-6.87],finish:{side:Q.red,top:Q.red,bevel:.02},solid:!1}),r(e,[-2.2,14],[135,146],[`SPACE`],`climb`),sE(e,[4,7.4],[148.6,154],-6.9,-4.4),e.block({r:[2.2,9.2],f:[154,159.6],y:[-6.9,-4.4],finish:{side:Q.ribbed,top:Q.roof,bevel:.03}}),e.railing([2.3,154.2],[2.3,157.6],-4.4,Z.red),e.railing([2.3,157.6],[5.75,158.9],-4.4,Z.red),e.railing([9.1,154.2],[9.1,156.4],-4.4,Z.red),h8(e,12,152,-6.9,3),g8(e,.4,150,-6.9),ex(e,1.2,156.4,-6.9),function(e,t,n,r,i,a){let o=e.zipline(t,{section:r,at:i}),s=Math.atan2(-o.dx,-o.dz);cE(new g3(e.site,o.ax,o.az,s),n,o.ay),cE(new g3(r.site,o.bx,o.bz,s),a,o.by)}(e,[6.9,-1.55,157.9],-4.4,t,[0,-13.6,-1],-16.4),r(e,[4.9,10],[152,161],[`E`],`grab the cable`,[-5.5,4]),r(e,[-2.2,14],[147,160],[],`up the stairs to the cable`,[-7.2,4])}function sE(e,t,n,r,i){let a=Math.round((i-r)/.2);for(let o=0;o<a;o++){let s=n[0]+(n[1]-n[0])*o/a;e.block({r:t,f:[s,n[1]],y:[r+(i-r)*o/a,r+(i-r)*(o+1)/a],finish:{side:Q.plaster,top:Q.coping},solid:!1})}let o=e.at((t[0]+t[1])/2,(n[0]+n[1])/2);e.site.collision.addRamp(o.x,o.z,t[1]-t[0],n[1]-n[0],r-.5,r+.04,i,{yaw:e.yaw});for(let a of t){e.beam([a,r+1,n[0]],[a,i+1,n[1]],.036,Q.red,6);for(let t=0;t<=3;t++){let o=t/3,s=r+(i-r)*o;e.beam([a,s,n[0]+(n[1]-n[0])*o],[a,s+1,n[0]+(n[1]-n[0])*o],.03,Q.red,5)}}}function cE(e,t,n){let r=n+1.25;for(let i of[-1,1]){let a=i*1.5;e.block({r:[a-.11,a+.11],f:[-.11,.11],y:[t,r],finish:{side:Q.red}}),e.block({r:[a-.3,a+.3],f:[-.3,.3],y:[t,t+.1],finish:{side:Q.red},solid:!1}),e.beam([a,r-.35,0],[a+i*.55,t,-1.5],.06,Q.red,6),e.beam([i*.2,n+.62,0],[0,n,0],.035,Q.ink,6)}for(let t of[r,n+.62])e.beam([-1.7,t,0],[1.7,t,0],.09,Q.red,8)}function lE(e,t,n){e.building({r:[-10,10],f:[-12,24],top:-16.4,facade:yT.ribbon,edges:{back:`open`,left:`open`,right:`open`,front:`lip`}}),e.edge(`wall`,[-10,-9.68],[6,24],-16.4),e.edge(`wall`,[9.68,10],[6,24],-16.4),t(e,`Homeward`,0,5,-16.4,{r:[-10,10],f:[-12,24]},-32),y8(e,[-9.68,9.68],14.5,-16.4,Q.red,.62),_8(e,[-8.8,-4.8],[-10.6,-3.6],-16.4),g8(e,-7.4,.6,-16.4),h8(e,-7.6,9.4,-16.4,2),g8(e,7.6,9,-16.4),T8(e,[-.8,.8],[6,13.6],-16.4),T8(e,[-.8,.8],[15.6,22.2],-16.4),tx(e,6.4,19.4,-16.4),ST(e,[-2.2,2.2],24,-16.4),n(e,[-10,10],[2,12],[`SHIFT`],`final sprint`),e.building({r:[-7,9],f:[29.6,48],top:-17.2,facade:yT.curtain,edges:{back:`lip`,front:`lip`}}),b8(e,[-6.68,8.68],[38,40.2],-17.2,1.18,1.7),_8(e,[4.9,7.9],[31.4,36.6],-17.2),m8(e,-5.2,43.6,-17.2),m8(e,-5.2,45.6,-17.2),g8(e,7,44,-17.2),T8(e,[.4,2],[30.4,37.8],-17.2),T8(e,[.4,2],[40.4,46.2],-17.2),ST(e,[-1,3.4],48,-17.2),e.flag(4.4,47.4,-17.2,3.2),e.building({r:[-9,8],f:[54,72],top:-18.2,facade:yT.punched,edges:{back:`lip`,front:`lip`}}),x8(e,[-8.68,7.68],[62.5,63.3],-18.2,1.05),h8(e,-7,57.5,-18.2,2),m8(e,6,68.6,-18.2),ST(e,[-2.6,1.8],72,-18.2),e.flag(-3.6,71.4,-18.2,3.2),e.building({r:[-8,9],f:[77.8,97],top:-18.9,facade:yT.ribbonCool,edges:{back:`lip`,front:`open`}}),_8(e,[-6,-2.4],[82,90],-18.9),m8(e,7,84,-18.9),S8(e,[-1.2,2.4],[92.6,96.5],-18.9,1.05,{up:9.4,forward:11}),e.flag(-2.2,96.2,-18.9,3.6),e.flag(3.4,96.2,-18.9,3.6),e.building({r:[-12,14],f:[106,148],top:-20.4,facade:yT.punched,edges:{back:`lip`}}),e.marking([-1.8,3],[108,122],-20.4,{color:Z.red}),ox(e,[-3.6,4.8],122,-20.4,4.6);for(let t of[-7,8.2])e.flag(t,122,-20.4,5.2,Z.red,1.7),e.flag(t,116,-20.4,5.2,Z.red,1.7);return w8(e,8,142,-20.4,74,4.2),v8(e,[-9,-3.6],[138,144.6],-20.4,3.2,{door:`back`,red:!0}),h8(e,-10,128,-20.4,3),rx(e,-10,134,-20.4,.9,-.8),tx(e,11,128,-20.4),new _T(e,[-12,14],[121,148],[-21,-12])}var uE=1/120,dE=.1,fE=.16,pE=.4,mE=1.1,hE=class{canvas;settings=new cC;state=new pC;level=xT();player=new yt(this.level.collision,this.level.ziplines);checkpoints=new vT(this.level.checkpoints);renderer;input;view;body=new t3;audio=new ie;hud;menu;autopilot=null;ready=!1;intent=ct();request=0;accumulator=0;lastFrame=0;clock=0;previous={x:0,y:0,z:0,stride:0};strafe=0;respawnIn=-1;fade=0;finishIn=-1;waitingForMouse=!1;constructor(e,t){this.canvas=e,this.renderer=new rC(e,this.level),this.renderer.scene.add(this.body.object),this.view=new ge(this.renderer.camera),this.input=new ue(e),this.input.onPointerLost=()=>this.pause(),this.hud=new iw(t),this.menu=new gT(t,this.settings,{start:()=>void this.beginRun(),resume:()=>void this.resume(),retry:()=>{this.respawn(),this.resume()},quit:()=>this.toTitle(),click:()=>{this.audio.unlock(),this.audio.click()}}),this.settings.observe(e=>{this.input.sensitivity=e.sensitivity,this.input.invertY=e.invertY,this.view.baseFov=e.fov,this.view.motion=e.reduceMotion?.12:1,this.audio.setVolume(e.volume),this.renderer.setQuality(e.quality)}),window.addEventListener(`resize`,()=>this.renderer.resize()),e.addEventListener(`webglcontextlost`,()=>this.pause(`The graphics driver restarted. Press Resume to carry on.`)),document.addEventListener(`visibilitychange`,()=>{document.hidden&&this.pause()}),window.addEventListener(`beforeunload`,e=>{this.state.phase===`playing`&&this.state.time>0&&e.preventDefault()})}async start(){this.toTitle(),this.placeTitleCamera(),this.hud.rehearse(),await this.renderer.warmUp(),this.hud.reset(),this.hud.setVisible(!1),this.lastFrame=performance.now(),this.ready=!0,this.request=requestAnimationFrame(this.frame)}dispose(){cancelAnimationFrame(this.request),this.ready=!1,this.audio.dispose(),this.renderer.dispose()}toTitle(){this.state.phase=`menu`,this.respawnIn=-1,this.fade=0,this.input.enabled=!1,this.input.releasePointer(),this.leaveFullscreen(),this.hud.setVisible(!1),this.checkpoints.reset(),this.menu.showTitle(this.state.best?.time??null)}async beginRun(){this.checkpoints.reset(),this.state.startRun(),this.hud.reset(),this.respawn(),await this.takeControl()}async resume(){this.state.phase!==`finished`&&(this.player.commitJump(),await this.takeControl())}pause(e=``){this.state.phase===`playing`&&(this.state.phase=`paused`,this.input.enabled=!1,this.input.releasePointer(),this.menu.showPause(e))}async takeControl(){this.menu.hide(),this.hud.setVisible(!0),this.input.forgetPresses(),this.input.enabled=!0,this.state.phase=`playing`,this.waitingForMouse=!0,this.canvas.focus({preventScroll:!0}),await this.enterFullscreen();let e=await this.input.lockPointer();this.waitingForMouse=!1,this.state.phase===`playing`?e||this.pause(`The browser did not hand over the mouse. Press Resume to try again.`):this.input.releasePointer()}respawn(){let{current:e,index:t}=this.checkpoints;this.player.spawn(e.x,e.y,e.z),this.input.look(e.yaw),this.view.reset(),this.body.reset(),this.rememberPosition(),this.accumulator=0,this.respawnIn=-1,this.finishIn=-1,t===0&&this.state.startRun()}async enterFullscreen(){if(this.settings.data.fullscreen&&!document.fullscreenElement)try{await document.documentElement.requestFullscreen({navigationUI:`hide`}),await navigator.keyboard?.lock?.([`ControlLeft`,`ControlRight`,`KeyW`,`KeyA`,`KeyS`,`KeyD`,`KeyC`,`KeyE`,`KeyR`,`Space`,`ShiftLeft`])}catch{}}leaveFullscreen(){document.fullscreenElement&&document.exitFullscreen().catch(()=>{})}frame=e=>{this.request=requestAnimationFrame(this.frame);let t=Math.max(0,(e-this.lastFrame)/1e3);this.lastFrame=e,this.advance(t)};advance(e){let t=Math.min(dE,e);this.clock+=t;let{phase:n}=this.state,r=n===`playing`&&!this.waitingForMouse||n===`finished`;r&&this.simulate(t),n===`menu`?this.placeTitleCamera():this.placeRunnerCamera(r?t:0),this.updateFade(t),this.updateOverlay();let{body:i}=this.player;this.audio.update(t,{mode:i.mode,momentum:i.momentum,surface:i.ground?.surface??null,active:r,speed:i.mode===`zipline`||i.mode===`air`?Math.hypot(i.vx,i.vy,i.vz):i.speed}),this.renderer.render({dt:e,time:this.clock,yaw:this.renderer.camera.rotation.y,rush:n===`menu`||this.settings.data.reduceMotion?0:this.view.rush,fade:this.fade})}simulate(e){for(this.accumulator+=e;this.accumulator>=uE;)this.accumulator-=uE,this.rememberPosition(),this.step()}step(){let{player:e,state:t,intent:n}=this,{body:r}=e;if(t.phase===`finished`)Object.assign(n,ct(this.input.yaw));else if(this.input.sample(n),this.autopilot?.(n,uE),this.input.take(`restart`)){this.respawn();return}this.strafe=n.strafe;let{stepOffset:i}=r;e.step(n,uE),this.previous.y-=r.stepOffset-i;for(let t of e.events)this.react(t);if(e.events.length=0,t.phase===`finished`)this.finishIn-=uE,this.finishIn<=0&&this.finishIn>-.008333333333333333&&this.showResults();else{if(!t.clockRunning&&r.speed>.5&&(t.clockRunning=!0),t.tick(uE),this.checkpoints.update(r.x,r.y,r.z)){let{index:e,list:n,current:r}=this.checkpoints;this.hud.showCheckpoint(r.name,e,n.length-1,t.split(e)),this.audio.checkpoint(e)}this.respawnIn<0&&r.y<this.checkpoints.current.fallY?(this.respawnIn=fE,t.falls++,this.audio.fall()):this.respawnIn>=0&&(this.respawnIn-=uE,this.respawnIn<0&&this.respawn()),this.level.finish.contains(r.x,r.y,r.z)&&this.completeRun()}}completeRun(){this.summary=this.state.finish(this.level.checkpoints.map(({name:e})=>e)),this.finishIn=mE,this.hud.setTime(this.summary.time),this.input.enabled=!1,this.audio.finish(this.summary.isNewBest)}summary=null;showResults(){this.summary&&(this.input.releasePointer(),this.hud.setVisible(!1),this.menu.showFinish(this.summary))}react(e){this.view.handle(e),this.body.handle(e),this.audio.handle(e)}rememberPosition(){let{x:e,y:t,z:n,stride:r}=this.player.body;this.previous.x=e,this.previous.y=t,this.previous.z=n,this.previous.stride=r}placeRunnerCamera(e){let{body:t}=this.player,n=this.accumulator/uE,r=this.previous.x+(t.x-this.previous.x)*n,i=this.previous.y+(t.y-this.previous.y)*n,a=this.previous.z+(t.z-this.previous.z)*n,o=Math.min(t.stride,this.previous.stride+(t.stride-this.previous.stride)*n),{yaw:s,pitch:c}=this.input,{collision:l}=this.level,u=l.ceiling(r,a,.3,i+.6)-i,d=l.ground(r,a,.3,i-3,i+.1),f=d?Math.max(0,i-d.height):1/0;this.view.update({dt:e,body:t,x:r,y:i,z:a,stride:o,yaw:s,pitch:c,strafe:this.strafe,headroom:u}),this.body.object.visible=!0,this.body.update({dt:e,body:t,camera:this.renderer.camera,x:r,y:i,z:a,stride:o,yaw:s,pitch:c,clearance:f})}placeTitleCamera(){let{camera:e}=this.renderer,t=this.clock*.05;e.position.set(6.8+Math.sin(t)*2.4,6.3+Math.sin(t*.7)*.6,-59+Math.cos(t)*2),e.rotation.set(-.06+Math.sin(t*.9)*.012,.3+Math.sin(t*.6)*.05,0),Math.abs(e.fov-50)>.01&&(e.fov=50,e.updateProjectionMatrix()),this.body.object.visible=!1}updateFade(e){this.fade=this.respawnIn>=0?Math.min(1,this.fade+e/fE):Math.max(0,this.fade-e/pE)}updateOverlay(){if(this.state.phase!==`playing`)return;let{hud:e,player:t}=this,{body:n}=t;e.setTime(this.state.time),e.setMomentum(n.momentum,n.speed);let r=this.level.hints.find(({zone:e})=>e.contains(n.x,n.y,n.z));e.setHint(n.mode===`zipline`?null:r??null),e.setPrompt(t.prompt(this.input.yaw))}},gE=document.querySelector(`#view`),_E=document.querySelector(`#ui`);(async function(){await new Promise(e=>{requestAnimationFrame(()=>window.setTimeout(e)),window.setTimeout(e,200)});try{let e=new hE(gE,_E);window.addEventListener(`pagehide`,t=>{t.persisted||e.dispose()}),await e.start()}catch(e){console.error(e);let t=document.createElement(`p`);t.className=`fatal`,t.textContent=`HALYARD needs WebGL 2. Try a recent version of Chrome, Edge or Firefox with hardware acceleration turned on.`,_E.replaceChildren(t)}document.body.classList.add(`ready`)})();