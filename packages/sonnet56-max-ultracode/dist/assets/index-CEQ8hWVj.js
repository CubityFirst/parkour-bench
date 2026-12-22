(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=`attached`,t=1e3,n=1001,r=1002,i=1003,a=1004,o=1005,s=1006,c=1007,l=1008,u=1009,d=1010,f=1011,p=1012,m=1013,h=1014,g=1015,_=1016,v=1017,y=1018,b=1020,x=35902,S=35899,C=1021,w=1022,T=1023,E=1026,D=1027,O=1028,k=1029,A=1030,ee=1031,te=1033,ne=33776,j=33777,re=33778,M=33779,N=35840,P=35841,ie=35842,ae=35843,oe=36196,se=37492,ce=37496,le=37488,ue=37489,de=37490,fe=37491,pe=37808,me=37809,he=37810,ge=37811,_e=37812,ve=37813,ye=37814,be=37815,xe=37816,Se=37817,Ce=37818,we=37819,Te=37820,Ee=37821,et=36492,tt=36494,nt=36495,rt=36283,it=36284,at=36285,ot=36286,st=2300,F=2301,ct=2302,lt=2303,ut=2400,I=2401,dt=2402,L=3200,ft=`srgb`,pt=`srgb-linear`,mt=`linear`,ht=`srgb`,gt=7680,_t=35044,vt=2e3;function yt(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function bt(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function xt(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function St(){let e=xt(`canvas`);return e.style.display=`block`,e}var Ct={};function wt(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function Tt(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function R(...e){e=Tt(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function z(...e){e=Tt(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function Et(...e){let t=e.join(` `);t in Ct||(Ct[t]=!0,R(...e))}function en(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var tn={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},nn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},rn=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),an=1234567,on=Math.PI/180,sn=180/Math.PI;function cn(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(rn[e&255]+rn[e>>8&255]+rn[e>>16&255]+rn[e>>24&255]+`-`+rn[t&255]+rn[t>>8&255]+`-`+rn[t>>16&15|64]+rn[t>>24&255]+`-`+rn[n&63|128]+rn[n>>8&255]+`-`+rn[n>>16&255]+rn[n>>24&255]+rn[r&255]+rn[r>>8&255]+rn[r>>16&255]+rn[r>>24&255]).toLowerCase()}function ln(e,t,n){return Math.max(t,Math.min(n,e))}function un(e,t){return(e%t+t)%t}function dn(e,t,n){return(1-n)*e+n*t}function fn(e){return 2**Math.floor(Math.log2(e))}function pn(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function mn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=pn(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function hn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=pn(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var gn={DEG2RAD:on,RAD2DEG:sn,generateUUID:cn,clamp:ln,euclideanModulo:un,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:dn,damp:function(e,t,n,r){return dn(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(un(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(an=e);let t=an+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*on},radToDeg:function(e){return e*sn},isPowerOfTwo:function(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log2(e))},floorPowerOfTwo:fn,setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:R(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:hn,denormalize:mn},B=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ln(this.x,e.x,t.x),this.y=ln(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ln(this.x,e,t),this.y=ln(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ln(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ln(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},_n=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:R(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ln(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},V=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(yn.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(yn.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ln(this.x,e.x,t.x),this.y=ln(this.y,e.y,t.y),this.z=ln(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ln(this.x,e,t),this.y=ln(this.y,e,t),this.z=ln(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ln(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return vn.copy(this).projectOnVector(e),this.sub(vn)}reflect(e){return this.sub(vn.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(ln(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},vn=new V,yn=new _n,H=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return Et(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(bn.makeScale(e,t)),this}rotate(e){return Et(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(bn.makeRotation(-e)),this}translate(e,t){return Et(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(bn.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},bn=new H,xn=new H().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Sn=new H().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),Cn=function(){let e={enabled:!0,workingColorSpace:pt,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=wn(e.r),e.g=wn(e.g),e.b=wn(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=Tn(e.r),e.g=Tn(e.g),e.b=Tn(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?mt:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[pt]:{primaries:t,whitePoint:r,transfer:mt,toXYZ:xn,fromXYZ:Sn,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:ft},outputColorSpaceConfig:{drawingBufferColorSpace:ft}},[ft]:{primaries:t,whitePoint:r,transfer:ht,toXYZ:xn,fromXYZ:Sn,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:ft}}}),e}();function wn(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function Tn(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var En,er=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{En===void 0&&(En=xt(`canvas`)),En.width=e.width,En.height=e.height;let t=En.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=En}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=xt(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=wn(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(wn(t[e]/255)*255):t[e]=wn(t[e]);return{data:t,width:e.width,height:e.height}}return R(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},tr=0,nr=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:tr++}),this.uuid=cn(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(rr(r[t].image)):e.push(rr(r[t]))}else e=rr(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function rr(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?er.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(R(`Texture: Unable to serialize Texture.`),{})}var ir=0,ar=new V,or=class e extends nn{constructor(t=e.DEFAULT_IMAGE,r=e.DEFAULT_MAPPING,i=n,a=n,o=s,c=l,d=T,f=u,p=e.DEFAULT_ANISOTROPY,m=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:ir++}),this.uuid=cn(),this.name=``,this.source=new nr(t),this.mipmaps=[],this.mapping=r,this.channel=0,this.wrapS=i,this.wrapT=a,this.magFilter=o,this.minFilter=c,this.anisotropy=p,this.format=d,this.internalFormat=null,this.type=f,this.offset=new B(0,0),this.repeat=new B(1,1),this.center=new B(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new H,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=m,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(ar).x}get height(){return this.source.getSize(ar).y}get depth(){return this.source.getSize(ar).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){R(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?R(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case t:e.x-=Math.floor(e.x);break;case n:e.x=e.x<0?0:1;break;case r:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case t:e.y-=Math.floor(e.y);break;case n:e.y=e.y<0?0:1;break;case r:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};or.DEFAULT_IMAGE=null,or.DEFAULT_MAPPING=300,or.DEFAULT_ANISOTROPY=1;var sr=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=ln(e.w,-1,1);this.w=2*Math.acos(t);let n=Math.sqrt(1-t*t);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ln(this.x,e.x,t.x),this.y=ln(this.y,e.y,t.y),this.z=ln(this.z,e.z,t.z),this.w=ln(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ln(this.x,e,t),this.y=ln(this.y,e,t),this.z=ln(this.z,e,t),this.w=ln(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(ln(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},cr=class extends nn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:s,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new sr(0,0,e,t),this.scissorTest=!1,this.viewport=new sr(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new or({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:s,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++){let i=this.textures[r],a=i.images?i.images[0]:i.image;a.width=e,a.height=t,a.depth=n,i.isData3DTexture!==!0&&(i.isArrayTexture=a.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=n),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new nr(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},lr=class extends cr{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},ur=class extends or{constructor(e=null,t=1,r=1,a=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:r,depth:a},this.magFilter=i,this.minFilter=i,this.wrapR=n,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},dr=class extends or{constructor(e=null,t=1,r=1,a=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:r,depth:a},this.magFilter=i,this.minFilter=i,this.wrapR=n,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},U=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/fr.setFromMatrixColumn(e,0).length(),i=1/fr.setFromMatrixColumn(e,1).length(),a=1/fr.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(mr,e,hr)}lookAt(e,t,n){let r=this.elements;return vr.subVectors(e,t),vr.lengthSq()===0&&(vr.z=1),vr.normalize(),gr.crossVectors(n,vr),gr.lengthSq()===0&&(Math.abs(n.z)===1?vr.x+=1e-4:vr.z+=1e-4,vr.normalize(),gr.crossVectors(n,vr)),gr.normalize(),_r.crossVectors(vr,gr),r[0]=gr.x,r[4]=_r.x,r[8]=vr.x,r[1]=gr.y,r[5]=_r.y,r[9]=vr.y,r[2]=gr.z,r[6]=_r.z,r[10]=vr.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],ee=r[10],te=r[14],ne=r[3],j=r[7],re=r[11],M=r[15];return i[0]=a*x+o*T+s*k+c*ne,i[4]=a*S+o*E+s*A+c*j,i[8]=a*C+o*D+s*ee+c*re,i[12]=a*w+o*O+s*te+c*M,i[1]=l*x+u*T+d*k+f*ne,i[5]=l*S+u*E+d*A+f*j,i[9]=l*C+u*D+d*ee+f*re,i[13]=l*w+u*O+d*te+f*M,i[2]=p*x+m*T+h*k+g*ne,i[6]=p*S+m*E+h*A+g*j,i[10]=p*C+m*D+h*ee+g*re,i[14]=p*w+m*O+h*te+g*M,i[3]=_*x+v*T+y*k+b*ne,i[7]=_*S+v*E+y*A+b*j,i[11]=_*C+v*D+y*ee+b*re,i[15]=_*w+v*O+y*te+b*M,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=fr.set(r[0],r[1],r[2]).length(),o=fr.set(r[4],r[5],r[6]).length(),s=fr.set(r[8],r[9],r[10]).length();i<0&&(a=-a),pr.copy(this);let c=1/a,l=1/o,u=1/s;return pr.elements[0]*=c,pr.elements[1]*=c,pr.elements[2]*=c,pr.elements[4]*=l,pr.elements[5]*=l,pr.elements[6]*=l,pr.elements[8]*=u,pr.elements[9]*=u,pr.elements[10]*=u,t.setFromRotationMatrix(pr),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=vt,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=vt,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},fr=new V,pr=new U,mr=new V(0,0,0),hr=new V(1,1,1),gr=new V,_r=new V,vr=new V,yr=new U,br=new _n,xr=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(ln(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-ln(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(ln(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-ln(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(ln(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-ln(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:R(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return yr.makeRotationFromQuaternion(e),this.setFromRotationMatrix(yr,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return br.setFromEuler(this),this.setFromQuaternion(br,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};xr.DEFAULT_ORDER=`XYZ`;var Sr=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},Cr=0,wr=new V,Tr=new _n,Er=new U,ei=new V,ti=new V,ni=new V,ri=new _n,ii=new V(1,0,0),ai=new V(0,1,0),oi=new V(0,0,1),si={type:`added`},ci={type:`removed`},li={type:`childadded`,child:null},ui={type:`childremoved`,child:null},di=!0,fi=!0,pi=class e extends nn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Cr++}),this.uuid=cn(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new V,n=new xr,r=new _n,i=new V(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new U},normalMatrix:{value:new H}}),this.matrix=new U,this.matrixWorld=new U,this.matrixAutoUpdate=di,this.matrixWorldAutoUpdate=fi,this.matrixWorldNeedsUpdate=!1,this.layers=new Sr,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Tr.setFromAxisAngle(e,t),this.quaternion.multiply(Tr),this}rotateOnWorldAxis(e,t){return Tr.setFromAxisAngle(e,t),this.quaternion.premultiply(Tr),this}rotateX(e){return this.rotateOnAxis(ii,e)}rotateY(e){return this.rotateOnAxis(ai,e)}rotateZ(e){return this.rotateOnAxis(oi,e)}translateOnAxis(e,t){return wr.copy(e).applyQuaternion(this.quaternion),this.position.add(wr.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ii,e)}translateY(e){return this.translateOnAxis(ai,e)}translateZ(e){return this.translateOnAxis(oi,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Er.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?ei.copy(e):ei.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),ti.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Er.lookAt(ti,ei,this.up):Er.lookAt(ei,ti,this.up),this.quaternion.setFromRotationMatrix(Er),r&&(Er.extractRotation(r.matrixWorld),Tr.setFromRotationMatrix(Er),this.quaternion.premultiply(Tr.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(z(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(si),li.child=e,this.dispatchEvent(li),li.child=null):z(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(ci),ui.child=e,this.dispatchEvent(ui),ui.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Er.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Er.multiply(e.parent.matrixWorld)),e.applyMatrix4(Er),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(si),li.child=e,this.dispatchEvent(li),li.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ti,e,ni),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ti,ri,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}return n}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return Et(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),di}static set DEFAULT_MATRIX_AUTO_UPDATE(e){Et(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),di=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return Et(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),fi}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){Et(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),fi=e}};pi.DEFAULT_UP=new V(0,1,0);var mi=class extends pi{constructor(){super(),this.isGroup=!0,this.type=`Group`}},hi={type:`move`},gi=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new mi,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new mi,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new V,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new V),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new mi,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new V,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new V,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(hi)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new mi;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},_i={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},vi={h:0,s:0,l:0},yi={h:0,s:0,l:0};function bi(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var W=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=ft){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Cn.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=Cn.workingColorSpace){return this.r=e,this.g=t,this.b=n,Cn.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=Cn.workingColorSpace){if(e=un(e,1),t=ln(t,0,1),n=ln(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=bi(i,r,e+1/3),this.g=bi(i,r,e),this.b=bi(i,r,e-1/3)}return Cn.colorSpaceToWorking(this,r),this}setStyle(e,t=ft){function n(t){t!==void 0&&parseFloat(t)<1&&R(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:R(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);R(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=ft){let n=_i[e.toLowerCase()];return n===void 0?R(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=wn(e.r),this.g=wn(e.g),this.b=wn(e.b),this}copyLinearToSRGB(e){return this.r=Tn(e.r),this.g=Tn(e.g),this.b=Tn(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=ft){return Cn.workingToColorSpace(xi.copy(this),e),Math.round(ln(xi.r*255,0,255))*65536+Math.round(ln(xi.g*255,0,255))*256+Math.round(ln(xi.b*255,0,255))}getHexString(e=ft){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Cn.workingColorSpace){Cn.workingToColorSpace(xi.copy(this),t);let n=xi.r,r=xi.g,i=xi.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=Cn.workingColorSpace){return Cn.workingToColorSpace(xi.copy(this),t),e.r=xi.r,e.g=xi.g,e.b=xi.b,e}getStyle(e=ft){Cn.workingToColorSpace(xi.copy(this),e);let t=xi.r,n=xi.g,r=xi.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(vi),this.setHSL(vi.h+e,vi.s+t,vi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(vi),e.getHSL(yi),vi.s===0&&(vi.h=yi.h),yi.s===0&&(yi.h=vi.h);let n=dn(vi.h,yi.h,t),r=dn(vi.s,yi.s,t),i=dn(vi.l,yi.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},xi=new W;W.NAMES=_i;var Si=class e{constructor(e,t=1,n=1e3){this.isFog=!0,this.name=``,this.color=new W(e),this.near=t,this.far=n}clone(){return new e(this.color,this.near,this.far)}toJSON(){return{type:`Fog`,name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},Ci=class extends pi{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new xr,this.environmentIntensity=1,this.environmentRotation=new xr,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},wi=new V,Ti=new V,Ei=new V,ea=new V,ta=new V,na=new V,ra=new V,ia=new V,aa=new V,oa=new V,sa=new sr,ca=new sr,la=new sr,ua=class e{constructor(e=new V,t=new V,n=new V){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),wi.subVectors(e,t),r.cross(wi);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){wi.subVectors(r,t),Ti.subVectors(n,t),Ei.subVectors(e,t);let a=wi.dot(wi),o=wi.dot(Ti),s=wi.dot(Ei),c=Ti.dot(Ti),l=Ti.dot(Ei),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,ea)!==null&&ea.x>=0&&ea.y>=0&&ea.x+ea.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,ea)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,ea.x),s.addScaledVector(a,ea.y),s.addScaledVector(o,ea.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return sa.setScalar(0),ca.setScalar(0),la.setScalar(0),sa.fromBufferAttribute(e,t),ca.fromBufferAttribute(e,n),la.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(sa,i.x),a.addScaledVector(ca,i.y),a.addScaledVector(la,i.z),a}static isFrontFacing(e,t,n,r){return wi.subVectors(n,t),Ti.subVectors(e,t),wi.cross(Ti).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return wi.subVectors(this.c,this.b),Ti.subVectors(this.a,this.b),wi.cross(Ti).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;ta.subVectors(r,n),na.subVectors(i,n),ia.subVectors(e,n);let s=ta.dot(ia),c=na.dot(ia);if(s<=0&&c<=0)return t.copy(n);aa.subVectors(e,r);let l=ta.dot(aa),u=na.dot(aa);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(ta,a);oa.subVectors(e,i);let f=ta.dot(oa),p=na.dot(oa);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(na,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return ra.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(ra,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(ta,a).addScaledVector(na,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},da=class{constructor(e=new V(1/0,1/0,1/0),t=new V(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(pa.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(pa.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=pa.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,pa):pa.fromBufferAttribute(r,t),pa.applyMatrix4(e.matrixWorld),this.expandByPoint(pa);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),ma.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),ma.copy(e.boundingBox)),ma.applyMatrix4(e.matrixWorld),this.union(ma)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return!e.isEmpty()&&(this.clampPoint(e.center,pa),pa.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(xa),Sa.subVectors(this.max,xa),ha.subVectors(e.a,xa),ga.subVectors(e.b,xa),_a.subVectors(e.c,xa),!Ea(Ta,ha,ga,_a,Sa)))return!1;va.subVectors(ga,ha),ya.subVectors(_a,ga),ba.subVectors(ha,_a);let t=[0,-va.z,va.y,0,-ya.z,ya.y,0,-ba.z,ba.y,va.z,0,-va.x,ya.z,0,-ya.x,ba.z,0,-ba.x,-va.y,va.x,0,-ya.y,ya.x,0,-ba.y,ba.x,0];return Ea(t,ha,ga,_a,Sa)?(Ca.crossVectors(va,ya),t=[Ca.x,Ca.y,Ca.z],Ea(t,ha,ga,_a,Sa)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,pa).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(pa).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(fa[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),fa[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),fa[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),fa[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),fa[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),fa[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),fa[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),fa[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(fa)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},fa=[new V,new V,new V,new V,new V,new V,new V,new V],pa=new V,ma=new da,ha=new V,ga=new V,_a=new V,va=new V,ya=new V,ba=new V,xa=new V,Sa=new V,Ca=new V,wa=new V,Ta=[1,0,0,0,1,0,0,0,1];function Ea(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){wa.fromArray(e,a);let o=i.x*Math.abs(wa.x)+i.y*Math.abs(wa.y)+i.z*Math.abs(wa.z),s=t.dot(wa),c=n.dot(wa),l=r.dot(wa);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var eo=new V,to=new B,no=0,ro=class extends nn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:no++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=_t,this.updateRanges=[],this.gpuType=g,this.version=0,this._normalizationScale=e===void 0?void 0:pn(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)to.fromBufferAttribute(this,t),to.applyMatrix3(e),this.setXY(t,to.x,to.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)eo.fromBufferAttribute(this,t),eo.applyMatrix3(e),this.setXYZ(t,eo.x,eo.y,eo.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)eo.fromBufferAttribute(this,t),eo.applyMatrix4(e),this.setXYZ(t,eo.x,eo.y,eo.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)eo.fromBufferAttribute(this,t),eo.applyNormalMatrix(e),this.setXYZ(t,eo.x,eo.y,eo.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)eo.fromBufferAttribute(this,t),eo.transformDirection(e),this.setXYZ(t,eo.x,eo.y,eo.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?mn(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?hn(e,this.array):Math.round(e*t)}},io=class extends ro{constructor(e,t,n){super(new Uint16Array(e),t,n)}},ao=class extends ro{constructor(e,t,n){super(new Uint32Array(e),t,n)}},oo=class extends ro{constructor(e,t,n){super(new Float32Array(e),t,n)}},so=new da,co=new V,lo=new V,uo=class{constructor(e=new V,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?so.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;co.subVectors(e,this.center);let t=co.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(co,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(lo.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(co.copy(e.center).add(lo)),this.expandByPoint(co.copy(e.center).sub(lo))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},fo=0,po=new U,mo=new pi,ho=new V,go=new da,_o=new da,vo=new V,yo=new V,bo=new V,xo=class e extends nn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:fo++}),this.uuid=cn(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(yt(e)?ao:io)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new H().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return po.makeRotationFromQuaternion(e),this.applyMatrix4(po),this}rotateX(e){return po.makeRotationX(e),this.applyMatrix4(po),this}rotateY(e){return po.makeRotationY(e),this.applyMatrix4(po),this}rotateZ(e){return po.makeRotationZ(e),this.applyMatrix4(po),this}translate(e,t,n){return po.makeTranslation(e,t,n),this.applyMatrix4(po),this}scale(e,t,n){return po.makeScale(e,t,n),this.applyMatrix4(po),this}lookAt(e){return mo.lookAt(e),mo.updateMatrix(),this.applyMatrix4(mo.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ho).negate(),this.translate(ho.x,ho.y,ho.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new oo(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&R(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new da);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)z(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new V(-1/0,-1/0,-1/0),new V(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];go.setFromBufferAttribute(n),this.morphTargetsRelative?(yo.addVectors(this.boundingBox.min,go.min),bo.addVectors(this.boundingBox.max,go.max),this.boundingBox.expandByPoint(yo),this.boundingBox.expandByPoint(bo)):(this.boundingBox.expandByPoint(go.min),this.boundingBox.expandByPoint(go.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&z(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new uo);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)z(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new V,1/0);else if(e){let n=this.boundingSphere.center;if(go.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];_o.setFromBufferAttribute(n),this.morphTargetsRelative?(yo.addVectors(go.min,_o.min),bo.addVectors(go.max,_o.max),go.expandByPoint(yo),go.expandByPoint(bo)):(go.expandByPoint(_o.min),go.expandByPoint(_o.max))}go.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)vo.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(vo));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)vo.fromBufferAttribute(a,t),o&&(ho.fromBufferAttribute(e,t),vo.add(ho)),r=Math.max(r,n.distanceToSquared(vo))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&z(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){z(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new ro(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new V,s[e]=new V;let l=new V,u=new V,d=new V,f=new B,p=new B,m=new B,h=new V,g=new V;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=Math.min(e.count,r+i);t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new V,b=new V,x=new V,S=new V;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),y.lengthSq()===0&&(Math.abs(S.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(S,y).normalize()),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new ro(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new V,i=new V,a=new V,o=new V,s=new V,c=new V,l=new V,u=new V;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)vo.fromBufferAttribute(e,t),vo.normalize(),e.setXYZ(t,vo.x,vo.y,vo.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new ro(a,r,i)}if(this.index===null)return R(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},So=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e===void 0?0:e.length/t,this.usage=_t,this.updateRanges=[],this.version=0,this.uuid=cn()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let r=0,i=this.stride;r<i;r++)this.array[e+r]=t.array[n+r];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Co(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),r=new this.constructor(n,this.stride);return r.setUsage(this.usage),r}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=Co(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function Co(e){return e.buffer._uuid===void 0&&(e.buffer._uuid=cn()),e.byteOffset===0&&e.byteLength===e.buffer.byteLength?e.buffer._uuid:e.buffer._uuid+`:`+e.byteOffset+`:`+e.byteLength}var wo=new V,To=class e{constructor(e,t,n,r=!1){this.isInterleavedBufferAttribute=!0,this.name=``,this.data=e,this.itemSize=t,this.offset=n,this.normalized=r,this._normalizationScale=e===void 0?void 0:pn(e.array)}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)wo.fromBufferAttribute(this,t),wo.applyMatrix4(e),this.setXYZ(t,wo.x,wo.y,wo.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)wo.fromBufferAttribute(this,t),wo.applyNormalMatrix(e),this.setXYZ(t,wo.x,wo.y,wo.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)wo.fromBufferAttribute(this,t),wo.transformDirection(e),this.setXYZ(t,wo.x,wo.y,wo.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this.data.array[e+3]=i,this}clone(t){if(t===void 0){wt(`InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return new ro(new this.array.constructor(e),this.itemSize,this.normalized)}return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new e(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){wt(`InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t===void 0?mn(e,this.data.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?hn(e,this.data.array):Math.round(e*t)}},Eo=new V,es=new V,ts=new H,ns=class{constructor(e=new V(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=Eo.subVectors(n,t).cross(es.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(Eo),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||ts.getNormalMatrix(e),r=this.coplanarPoint(Eo).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},rs=0,is=class extends nn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:rs++}),this.uuid=cn(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new W(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=gt,this.stencilZFail=gt,this.stencilZPass=gt,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){R(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?R(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new W().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new ns().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new B().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new B().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},as=class extends is{constructor(e){super(),this.isSpriteMaterial=!0,this.type=`SpriteMaterial`,this.color=new W(0xffffff),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},os,ss=new V,cs=new V,ls=new V,us=new B,ds=new B,fs=new U,ps=new V,ms=new V,hs=new V,gs=new B,_s=new B,vs=new B,ys=class extends pi{constructor(e=new as){if(super(),this.isSprite=!0,this.type=`Sprite`,os===void 0){os=new xo;let e=new So(new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),5);os.setIndex([0,1,2,0,2,3]),os.setAttribute(`position`,new To(e,3,0,!1)),os.setAttribute(`uv`,new To(e,2,3,!1))}this.geometry=os,this.material=e,this.center=new B(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&z(`Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.`),cs.setFromMatrixScale(this.matrixWorld),fs.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),ls.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&cs.multiplyScalar(-ls.z);let n=this.material.rotation,r,i;n!==0&&(i=Math.cos(n),r=Math.sin(n));let a=this.center;bs(ps.set(-.5,-.5,0),ls,a,cs,r,i),bs(ms.set(.5,-.5,0),ls,a,cs,r,i),bs(hs.set(.5,.5,0),ls,a,cs,r,i),gs.set(0,0),_s.set(1,0),vs.set(1,1);let o=e.ray.intersectTriangle(ps,ms,hs,!1,ss);if(o===null&&(bs(ms.set(-.5,.5,0),ls,a,cs,r,i),_s.set(0,1),(o=e.ray.intersectTriangle(ps,hs,ms,!1,ss))===null))return;let s=e.ray.origin.distanceTo(ss);s<e.near||s>e.far||t.push({distance:s,point:ss.clone(),uv:ua.getInterpolation(ss,ps,ms,hs,gs,_s,vs,new B),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this.count=e.count,this}toJSON(e){let t=super.toJSON(e);return t.object.center=this.center.toArray(),t.object.count=this.count,t}};function bs(e,t,n,r,i,a){us.subVectors(e,n).addScalar(.5).multiply(r),i===void 0?ds.copy(us):(ds.x=a*us.x-i*us.y,ds.y=i*us.x+a*us.y),e.copy(t),e.x+=ds.x,e.y+=ds.y,e.applyMatrix4(fs)}var xs=new V,Ss=new V,Cs=new V,ws=new V,Ts=class{constructor(e=new V,t=new V(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,xs)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=xs.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(xs.copy(this.origin).addScaledVector(this.direction,t),xs.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){Ss.copy(e).add(t).multiplyScalar(.5),Cs.copy(t).sub(e).normalize(),ws.copy(this.origin).sub(Ss);let i=e.distanceTo(t)*.5,a=-this.direction.dot(Cs),o=ws.dot(this.direction),s=-ws.dot(Cs),c=ws.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(Ss).addScaledVector(Cs,d),f}intersectSphere(e,t){if(e.radius<0)return null;xs.subVectors(e.center,this.origin);let n=xs.dot(this.direction),r=xs.dot(xs)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,xs)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,ee,te,ne;if(y>=b&&y>=x?(w=s,D=u,A=p,ne=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,ee=_,te=v):(S=l,C=c,T=f,E=d,O=h,k=m,ee=v,te=_)):b>=x?(w=c,D=d,A=m,ne=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,ee=v,te=g):(S=s,C=l,T=u,E=f,O=p,k=h,ee=g,te=v)):(w=l,D=f,A=h,ne=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,ee=g,te=_):(S=c,C=s,T=d,E=u,O=m,k=p,ee=_,te=g)),w===0)return null;let j=S/w,re=C/w,M=1/w,N=T-j*D,P=E-re*D,ie=O-j*A,ae=k-re*A,oe=ee-j*ne,se=te-re*ne,ce=oe*ae-se*ie,le=N*se-P*oe,ue=ie*P-ae*N;if(r){if(ce<0||le<0||ue<0)return null}else if((ce<0||le<0||ue<0)&&(ce>0||le>0||ue>0))return null;let de=ce+le+ue;if(de===0)return null;let fe=M*(ce*D+le*A+ue*ne);return(de>0?fe<0:fe>0)?null:this.at(fe/de,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Es=class extends is{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new W(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new xr,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},ec=new U,tc=new Ts,nc=new uo,rc=new V,ic=new V,ac=new V,oc=new V,sc=new V,cc=new V,lc=new V,uc=new B,dc=new B,fc=new B,pc=new sr,mc=new sr,hc=new V,gc=new V,_c=class extends pi{constructor(e=new xo,t=new Es){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){return this.getVertexAttribute(`position`,e,t)}getVertexAttribute(e,t,n){let r=this.geometry,i=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;n.fromBufferAttribute(i,t);let s=this.morphTargetInfluences;if(a&&s){mc.setScalar(0);for(let e=0,r=a.length;e<r;e++){let r=s[e];r!==0&&(pc.fromBufferAttribute(a[e],t),o?mc.addScaledVector(pc,r):mc.addScaledVector(pc.sub(n),r))}n.add(mc)}return n}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),nc.copy(n.boundingSphere),nc.applyMatrix4(i),tc.copy(e.ray).recast(e.near),nc.containsPoint(tc.origin)===!1&&(tc.intersectSphere(nc,rc)===null||tc.origin.distanceToSquared(rc)>(e.far-e.near)**2)||(ec.copy(i).invert(),tc.copy(e.ray).applyMatrix4(ec),(n.boundingBox===null||tc.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,tc)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=yc(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=yc(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=yc(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=yc(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function vc(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;gc.copy(s),gc.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(gc);return c<n.near||c>n.far?null:{distance:c,point:gc.clone(),object:e}}function yc(e,t,n,r,i,a,o,s,c,l){e.getVertexAttribute(`position`,s,ic),e.getVertexAttribute(`position`,c,ac),e.getVertexAttribute(`position`,l,oc);let u=vc(e,t,n,r,ic,ac,oc,hc);if(u){let t=new V;ua.getBarycoord(hc,ic,ac,oc,t),i&&(e.getVertexAttribute(`uv`,s,uc),e.getVertexAttribute(`uv`,c,dc),e.getVertexAttribute(`uv`,l,fc),u.uv=new B().addScaledVector(uc,t.x).addScaledVector(dc,t.y).addScaledVector(fc,t.z)),a&&(e.getVertexAttribute(`uv1`,s,uc),e.getVertexAttribute(`uv1`,c,dc),e.getVertexAttribute(`uv1`,l,fc),u.uv1=new B().addScaledVector(uc,t.x).addScaledVector(dc,t.y).addScaledVector(fc,t.z)),o&&(e.getVertexAttribute(`normal`,s,sc),e.getVertexAttribute(`normal`,c,cc),e.getVertexAttribute(`normal`,l,lc),u.normal=new V().addScaledVector(sc,t.x).addScaledVector(cc,t.y).addScaledVector(lc,t.z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let n={a:s,b:c,c:l,normal:new V,materialIndex:0};ua.getNormal(ic,ac,oc,n.normal),u.face=n,u.barycoord=t}return u}var bc=new sr,xc=new sr,Sc=new sr,Cc=new sr,wc=new sr,Tc=new V,Ec=new uo,el=new U,tl=new Ts,nl=class extends _c{constructor(t,n){super(t,n),this.isSkinnedMesh=!0,this.type=`SkinnedMesh`,this.bindMode=e,this.bindMatrix=new U,this.bindMatrixInverse=new U,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new da),this.boundingBox.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,Tc),this.boundingBox.expandByPoint(Tc)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new uo),this.boundingSphere.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,Tc),this.boundingSphere.expandByPoint(Tc)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}raycast(e,t){let n=this.material,r=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ec.copy(this.boundingSphere),Ec.applyMatrix4(r),e.ray.intersectsSphere(Ec)!==!1&&(el.copy(r).invert(),tl.copy(e.ray).applyMatrix4(el),this.boundingBox===null||tl.intersectsBox(this.boundingBox)!==!1)&&this._computeIntersections(e,t,tl))}getVertexAttribute(e,t,n){return super.getVertexAttribute(e,t,n),e===`position`?this.applyBoneTransform(t,n):(e===`normal`||e===`tangent`)&&(wc.set(n.x,n.y,n.z,0),this.applyBoneTransform(t,wc),n.x=wc.x,n.y=wc.y,n.z=wc.z),n}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new sr,t=this.geometry.attributes.skinWeight;for(let n=0,r=t.count;n<r;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r===1/0?e.set(1,0,0,0):e.multiplyScalar(r),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===`attached`?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===`detached`?this.bindMatrixInverse.copy(this.bindMatrix).invert():R(`SkinnedMesh: Unrecognized bindMode: `+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,r=this.geometry;xc.fromBufferAttribute(r.attributes.skinIndex,e),Sc.fromBufferAttribute(r.attributes.skinWeight,e),t.isVector4?(bc.copy(t),t.set(0,0,0,0)):(bc.set(t.x,t.y,t.z,1),t.set(0,0,0)),bc.applyMatrix4(this.bindMatrix);for(let e=0;e<4;e++){let r=Sc.getComponent(e);if(r!==0){let i=xc.getComponent(e);Cc.copy(bc).applyMatrix4(n.boneInverses[i]).applyMatrix4(n.bones[i].matrixWorld),t.addScaledVector(Cc,r)}}return t.isVector4&&(t.w=bc.w),t.applyMatrix4(this.bindMatrixInverse)}},rl=class extends pi{constructor(){super(),this.isBone=!0,this.type=`Bone`}},il=class extends or{constructor(e=null,t=1,n=1,r,a,o,s,c,l=i,u=i,d,f){super(null,o,s,c,l,u,r,a,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},al=new U,ol=new U,sl=class e{constructor(e=[],t=[]){this.uuid=cn(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){R(`Skeleton: Number of inverse bone matrices does not match amount of bones.`),this.boneInverses=[];for(let e=0,t=this.bones.length;e<t;e++)this.boneInverses.push(new U)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let t=new U;this.bones[e]&&t.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(t)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&t.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&(t.parent&&t.parent.isBone?(t.matrix.copy(t.parent.matrixWorld).invert(),t.matrix.multiply(t.matrixWorld)):t.matrix.copy(t.matrixWorld),t.matrix.decompose(t.position,t.quaternion,t.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,r=this.boneTexture;for(let r=0,i=e.length;r<i;r++){let i=e[r]?e[r].matrixWorld:ol;al.multiplyMatrices(i,t[r]),al.toArray(n,r*16)}r!==null&&(r.needsUpdate=!0)}clone(){return new e(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new il(t,e,e,T,g);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let n=this.bones[t];if(n.name===e)return n}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,r=e.bones.length;n<r;n++){let r=e.bones[n],i=t[r];i===void 0&&(R(`Skeleton: No bone found with UUID:`,r),i=new rl),this.bones.push(i),this.boneInverses.push(new U().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:`Skeleton`,generator:`Skeleton.toJSON`},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let r=0,i=t.length;r<i;r++){let i=t[r];e.bones.push(i.uuid);let a=n[r];e.boneInverses.push(a.toArray())}return e}},cl=class extends ro{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},ll=new U,ul=new U,dl=[],fl=new da,pl=new U,ml=new _c,hl=new uo,gl=class extends _c{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new cl(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,pl)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new da),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ll),fl.copy(e.boundingBox).applyMatrix4(ll),this.boundingBox.union(fl)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new uo),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ll),hl.copy(e.boundingSphere).applyMatrix4(ll),this.boundingSphere.union(hl)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(ml.geometry=this.geometry,ml.material=this.material,ml.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),hl.copy(this.boundingSphere),hl.applyMatrix4(n),e.ray.intersectsSphere(hl)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,ll),ul.multiplyMatrices(n,ll),ml.matrixWorld=ul,ml.raycast(e,dl);for(let e=0,n=dl.length;e<n;e++){let n=dl[e];n.instanceId=i,n.object=this,t.push(n)}dl.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new cl(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new il(new Float32Array(r*this.count),r,this.count,O,g));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},_l=new uo,vl=new B(.5,.5),yl=new V,bl=class{constructor(e=new ns,t=new ns,n=new ns,r=new ns,i=new ns,a=new ns){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=vt,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),_l.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),_l.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(_l)}intersectsSprite(e){return _l.center.set(0,0,0),_l.radius=.7071067811865476+vl.distanceTo(e.center),_l.applyMatrix4(e.matrixWorld),this.intersectsSphere(_l)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(yl.x=r.normal.x>0?e.max.x:e.min.x,yl.y=r.normal.y>0?e.max.y:e.min.y,yl.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(yl)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},xl=new U,Sl=class e{constructor(){this.coordinateSystem=vt,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];xl.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new bl),n[e].setFromProjectionMatrix(xl,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new bl),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},Cl=class extends or{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},wl=class extends or{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Tl=class extends or{constructor(e,t,n=h,r,a,o,s=i,c=i,l,u=E,d=1){if(u!==1026&&u!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:d},r,a,o,s,c,u,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new nr(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},El=class extends Tl{constructor(e,t=h,n=301,r,a,o=i,s=i,c,l=E){let u={width:e,height:e,depth:1},d=[u,u,u,u,u,u];super(e,e,t,n,r,a,o,s,c,l),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},eu=class extends or{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},tu=class e extends xo{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new oo(c,3)),this.setAttribute(`normal`,new oo(l,3)),this.setAttribute(`uv`,new oo(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new V;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},nu=class e extends xo{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new V,_=new V,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new oo(u,3)),this.setAttribute(`normal`,new oo(d,3)),this.setAttribute(`uv`,new oo(f,2));function _(n){let i=p,a=new B,m=new V,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},ru=class e extends xo{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new oo(p,3)),this.setAttribute(`normal`,new oo(m,3)),this.setAttribute(`uv`,new oo(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},iu=class e extends xo{constructor(e=.5,t=1,n=32,r=1,i=0,a=Math.PI*2){super(),this.type=`RingGeometry`,this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:r,thetaStart:i,thetaLength:a},n=Math.max(3,n),r=Math.max(1,r);let o=[],s=[],c=[],l=[],u=e,d=(t-e)/r,f=new V,p=new B;for(let e=0;e<=r;e++){for(let e=0;e<=n;e++){let r=i+e/n*a;f.x=u*Math.cos(r),f.y=u*Math.sin(r),s.push(f.x,f.y,f.z),c.push(0,0,1),p.x=(f.x/t+1)/2,p.y=(f.y/t+1)/2,l.push(p.x,p.y)}u+=d}for(let e=0;e<r;e++){let t=e*(n+1);for(let e=0;e<n;e++){let r=e+t,i=r,a=r+n+1,s=r+n+2,c=r+1;o.push(i,a,c),o.push(a,s,c)}}this.setIndex(o),this.setAttribute(`position`,new oo(s,3)),this.setAttribute(`normal`,new oo(c,3)),this.setAttribute(`uv`,new oo(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}},au=class e extends xo{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new V,d=new V,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new oo(p,3)),this.setAttribute(`normal`,new oo(m,3)),this.setAttribute(`uv`,new oo(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},ou=class e extends xo{constructor(e=1,t=.4,n=12,r=48,i=Math.PI*2,a=0,o=Math.PI*2){super(),this.type=`TorusGeometry`,this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:r,arc:i,thetaStart:a,thetaLength:o},n=Math.floor(n),r=Math.floor(r);let s=[],c=[],l=[],u=[],d=new V,f=new V,p=new V;for(let s=0;s<=n;s++){let m=a+s/n*o;for(let a=0;a<=r;a++){let o=a/r*i;f.x=(e+t*Math.cos(m))*Math.cos(o),f.y=(e+t*Math.cos(m))*Math.sin(o),f.z=t*Math.sin(m),c.push(f.x,f.y,f.z),d.x=e*Math.cos(o),d.y=e*Math.sin(o),p.subVectors(f,d).normalize(),l.push(p.x,p.y,p.z),u.push(a/r),u.push(s/n)}}for(let e=1;e<=n;e++)for(let t=1;t<=r;t++){let n=(r+1)*e+t-1,i=(r+1)*(e-1)+t-1,a=(r+1)*(e-1)+t,o=(r+1)*e+t;s.push(n,i,o),s.push(i,a,o)}this.setIndex(s),this.setAttribute(`position`,new oo(c,3)),this.setAttribute(`normal`,new oo(l,3)),this.setAttribute(`uv`,new oo(u,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc,t.thetaStart,t.thetaLength)}};function su(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(lu(i))i.isRenderTargetTexture?(R(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(lu(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function cu(e){let t={};for(let n=0;n<e.length;n++){let r=su(e[n]);for(let e in r)t[e]=r[e]}return t}function lu(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function uu(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function du(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Cn.workingColorSpace}var fu={clone:su,merge:cu},pu=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,mu=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,hu=class extends is{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=pu,this.fragmentShader=mu,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=su(e.uniforms),this.uniformsGroups=uu(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new W().setHex(r.value);break;case`v2`:this.uniforms[n].value=new B().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new V().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new sr().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new H().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new U().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},gu=class extends hu{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},_u=class extends is{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new W(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new W(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new B(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new xr,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},vu=class extends is{constructor(e){super(),this.isMeshPhongMaterial=!0,this.type=`MeshPhongMaterial`,this.color=new W(0xffffff),this.specular=new W(1118481),this.shininess=30,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new W(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new B(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new xr,this.combine=0,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.specular.copy(e.specular),this.shininess=e.shininess,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},yu=class extends is{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=L,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},bu=class extends is{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function xu(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function Su(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var Cu=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},wu=class extends Cu{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ut,endingEnd:ut}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case I:i=e,o=2*t-n;break;case dt:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case I:a=e,s=2*n-t;break;case dt:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},Tu=class extends Cu{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},Eu=class extends Cu{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},ed=class extends Cu{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=rd(n,t,g,y,r);i[p]=td(x,o,_,b,m)}return i}};function td(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function nd(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function rd(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=td(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=nd(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var id=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=xu(t,this.TimeBufferType),this.values=xu(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:xu(e.times,Array),values:xu(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),Su(e.settings)&&(n.settings={inTangents:xu(e.settings.inTangents,Array),outTangents:xu(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Eu(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Tu(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new wu(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new ed(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case st:t=this.InterpolantFactoryMethodDiscrete;break;case F:t=this.InterpolantFactoryMethodLinear;break;case ct:t=this.InterpolantFactoryMethodSmooth;break;case lt:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return R(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return st;case this.InterpolantFactoryMethodLinear:return F;case this.InterpolantFactoryMethodSmooth:return ct;case this.InterpolantFactoryMethodBezier:return lt}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;Su(this.settings)&&(ad(this.settings.inTangents,e),ad(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;Su(this.settings)&&(od(this.settings.inTangents,e),od(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(z(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(z(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){z(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){z(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&bt(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){z(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===ct,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,Su(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function ad(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function od(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}id.prototype.ValueTypeName=``,id.prototype.TimeBufferType=Float32Array,id.prototype.ValueBufferType=Float32Array,id.prototype.DefaultInterpolation=F;var sd=class extends id{constructor(e,t,n){super(e,t,n)}};sd.prototype.ValueTypeName=`bool`,sd.prototype.ValueBufferType=Array,sd.prototype.DefaultInterpolation=st,sd.prototype.InterpolantFactoryMethodLinear=void 0,sd.prototype.InterpolantFactoryMethodSmooth=void 0;var cd=class extends id{constructor(e,t,n,r){super(e,t,n,r)}};cd.prototype.ValueTypeName=`color`;var ld=class extends id{constructor(e,t,n,r){super(e,t,n,r)}};ld.prototype.ValueTypeName=`number`;var ud=class extends Cu{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)_n.slerpFlat(i,0,a,c-o,a,c,s);return i}},dd=class extends id{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new ud(this.times,this.values,this.getValueSize(),e)}};dd.prototype.ValueTypeName=`quaternion`,dd.prototype.InterpolantFactoryMethodSmooth=void 0;var fd=class extends id{constructor(e,t,n){super(e,t,n)}};fd.prototype.ValueTypeName=`string`,fd.prototype.ValueBufferType=Array,fd.prototype.DefaultInterpolation=st,fd.prototype.InterpolantFactoryMethodLinear=void 0,fd.prototype.InterpolantFactoryMethodSmooth=void 0;var pd=class extends id{constructor(e,t,n,r){super(e,t,n,r)}};pd.prototype.ValueTypeName=`vector`;var md=class extends pi{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new W(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},hd=class extends md{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(pi.DEFAULT_UP),this.updateMatrix(),this.groundColor=new W(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},gd=new U,_d=new V,vd=new V,yd=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new B(512,512),this.mapType=u,this.map=null,this.mapPass=null,this.matrix=new U,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new bl,this._frameExtents=new B(1,1),this._viewportCount=1,this._viewports=[new sr(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;_d.setFromMatrixPosition(e.matrixWorld),t.position.copy(_d),vd.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(vd),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){gd.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(gd,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(gd)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},bd=new V,xd=new _n,Sd=new V,Cd=class extends pi{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new U,this.projectionMatrix=new U,this.projectionMatrixInverse=new U,this.coordinateSystem=vt,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(bd,xd,Sd),Sd.x===1&&Sd.y===1&&Sd.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(bd,xd,Sd.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){let r=super.updateWorldMatrix(e,t,n);return this.matrixWorld.decompose(bd,xd,Sd),Sd.x===1&&Sd.y===1&&Sd.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(bd,xd,Sd.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},wd=new V,Td=new B,Ed=new B,ef=class extends Cd{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=sn*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(on*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return sn*2*Math.atan(Math.tan(on*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){wd.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(wd.x,wd.y).multiplyScalar(-e/wd.z),wd.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(wd.x,wd.y).multiplyScalar(-e/wd.z)}getViewSize(e,t){return this.getViewBounds(e,Td,Ed),t.subVectors(Ed,Td)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(on*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},tf=class extends Cd{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},nf=class extends yd{constructor(){super(new tf(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},rf=class extends md{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(pi.DEFAULT_UP),this.updateMatrix(),this.target=new pi,this.shadow=new nf}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},af=class extends xo{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type=`InstancedBufferGeometry`,this.instanceCount=1/0}copy(e){return super.copy(e),this.instanceCount=e.instanceCount,this}toJSON(){let e=super.toJSON();return e.instanceCount=this.instanceCount,e.isInstancedBufferGeometry=!0,e}},of=-90,sf=1,cf=class extends pi{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new ef(of,sf,e,t);r.layers=this.layers,this.add(r);let i=new ef(of,sf,e,t);i.layers=this.layers,this.add(i);let a=new ef(of,sf,e,t);a.layers=this.layers,this.add(a);let o=new ef(of,sf,e,t);o.layers=this.layers,this.add(o);let s=new ef(of,sf,e,t);s.layers=this.layers,this.add(s);let c=new ef(of,sf,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},lf=class extends ef{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},uf=RegExp(`[\\[\\]\\.:\\/]`,`g`),df=`[^\\[\\]\\.:\\/]`,ff=`((?:WC+[\\/:])*)`.replace(`WC`,df),pf=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,df),mf=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,df),hf=RegExp(`^`+ff+`([^\\[\\]:\\/]+)?`+pf+mf+`$`),gf=[`material`,`materials`,`bones`,`map`],_f=[`__proto__`,`constructor`,`prototype`],vf=class{constructor(e,t,n){let r=n||yf.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},yf=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(uf,``)}static parseTrackName(e){let t=hf.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);gf.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){R(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(_f.includes(r)||_f.includes(n.objectIndex)||_f.includes(i)||_f.includes(a)){z(`PropertyBinding: Can not bind to unsafe property for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){z(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){z(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){z(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){z(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){z(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){z(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){z(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){z(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){z(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){z(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(o[a]===void 0){z(`PropertyBinding: Trying to update property index for track: `+this.path+` but it wasn't found.`,t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};yf.Composite=vf,yf.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},yf.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},yf.prototype.GetterByBindingType=[yf.prototype._getValue_direct,yf.prototype._getValue_array,yf.prototype._getValue_arrayElement,yf.prototype._getValue_toArray],yf.prototype.SetterByBindingTypeAndVersioning=[[yf.prototype._setValue_direct,yf.prototype._setValue_direct_setNeedsUpdate,yf.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[yf.prototype._setValue_array,yf.prototype._setValue_array_setNeedsUpdate,yf.prototype._setValue_array_setMatrixWorldNeedsUpdate],[yf.prototype._setValue_arrayElement,yf.prototype._setValue_arrayElement_setNeedsUpdate,yf.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[yf.prototype._setValue_fromArray,yf.prototype._setValue_fromArray_setNeedsUpdate,yf.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}};function bf(e,t,n,r){let i=xf(r);switch(n){case C:return e*t;case O:case k:return e*t/i.components*i.byteLength;case A:case ee:return e*t*2/i.components*i.byteLength;case w:return e*t*3/i.components*i.byteLength;case T:case te:return e*t*4/i.components*i.byteLength;case ne:case j:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case re:case M:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case P:case ae:return Math.max(e,16)*Math.max(t,8)/4;case N:case ie:return Math.max(e,8)*Math.max(t,8)/2;case oe:case se:case le:case ue:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case ce:case de:case fe:case pe:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case me:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case he:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case ge:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case _e:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case ve:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case ye:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case be:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case xe:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Se:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case Ce:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case we:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Te:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Ee:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case et:case tt:case nt:return Math.ceil(e/4)*Math.ceil(t/4)*16;case rt:case it:return Math.ceil(e/4)*Math.ceil(t/4)*8;case at:case ot:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function xf(e){switch(e){case u:case d:return{byteLength:1,components:1};case p:case f:case _:return{byteLength:2,components:1};case v:case y:return{byteLength:2,components:4};case h:case m:case g:return{byteLength:4,components:1};case x:case S:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`188`}})),typeof window<`u`&&(window.__THREE__?R(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`188`);function Sf(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function Cf(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let a=n.array,o=n.updateRanges;if(e.bindBuffer(r,t),o.length===0)e.bufferSubData(r,0,a);else{o.sort(i);let t=0;for(let e=1;e<o.length;e++){let n=o[t],r=o[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,o[t]=r)}o.length=t+1;for(let t=0,n=o.length;t<n;t++){let n=o[t];e.bufferSubData(r,n.start*a.BYTES_PER_ELEMENT,a,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e,t){return e.start-t.start}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}}}var wf={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},Tf=class extends lr{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new Cl(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new tu(5,5,5),i=new hu({name:`CubemapFromEquirect`,uniforms:su(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new _c(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=s),new cf(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},Ef=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new cf(1,10,null),this._boxMesh=new _c(new tu(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let n;return e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=rp(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=np(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=e,this.render(t,0,n),t}render(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=rp(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=np(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function ep(e,t,n){return new Tf(e,{minFilter:l,generateMipmaps:t,type:_,colorSpace:pt,depthBuffer:n})}function tp(e,t,n){return new hu({name:e,uniforms:t,vertexShader:wf.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function np(e){return tp(e+`EquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function rp(e){return tp(e+`CubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var ip=256,ap=256,op=512,sp=class{constructor(e){this._cubeMapGenerator=new Ef(e,`BackgroundBlur`),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,n=null){let r=t*9-1,i=(r<0?Math.max(r+1,0):2**r)/64,a=Math.min(Math.max(fn(6/i),16),ip),o=Math.min(2*a,ap),c=2/o,l=2/a,u=Math.max(Math.sqrt(Math.max(i*i-l*l/3-c*c/6,0)),.25*l);n!==null&&n.width!==a&&(n.dispose(),n=null),n===null&&(n=ep(a,!1,!1),n.texture.minFilter=s);let d=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=cp());let f=this._blurMaterial.uniforms;return f.envMap.value=d.texture,f.falloff.value=-.5/(u*u),f.level.value=Math.log2(d.width/o),f.sourceSize.value=o,f.radius.value=a>16?Math.ceil(4*u/c):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,n=e.mapping===301||e.mapping===302?t[0].width||t[0].image.width:t.width/8,r=Math.min(Math.max(fn(n),ap),op);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=ep(r,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}};function cp(){return tp(`BackgroundBlur`,{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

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
	`)}var G={common:{diffuse:{value:new W(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new H},alphaMap:{value:null},alphaMapTransform:{value:new H},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new H}},envmap:{envMap:{value:null},envMapRotation:{value:new H},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new H}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new H}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new H},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new H},normalScale:{value:new B(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new H},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new H}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new H}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new H}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new W(0xffffff)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new W(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new H},alphaTest:{value:0},uvTransform:{value:new H}},sprite:{diffuse:{value:new W(0xffffff)},opacity:{value:1},center:{value:new B(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new H},alphaMap:{value:null},alphaMapTransform:{value:new H},alphaTest:{value:0}}},lp={basic:{uniforms:cu([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.fog]),vertexShader:wf.meshbasic_vert,fragmentShader:wf.meshbasic_frag},lambert:{uniforms:cu([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.fog,G.lights,{emissive:{value:new W(0)},envMapIntensity:{value:1}}]),vertexShader:wf.meshlambert_vert,fragmentShader:wf.meshlambert_frag},phong:{uniforms:cu([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.fog,G.lights,{emissive:{value:new W(0)},specular:{value:new W(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:wf.meshphong_vert,fragmentShader:wf.meshphong_frag},standard:{uniforms:cu([G.common,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.roughnessmap,G.metalnessmap,G.fog,G.lights,{emissive:{value:new W(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:wf.meshphysical_vert,fragmentShader:wf.meshphysical_frag},toon:{uniforms:cu([G.common,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.gradientmap,G.fog,G.lights,{emissive:{value:new W(0)}}]),vertexShader:wf.meshtoon_vert,fragmentShader:wf.meshtoon_frag},matcap:{uniforms:cu([G.common,G.bumpmap,G.normalmap,G.displacementmap,G.fog,{matcap:{value:null}}]),vertexShader:wf.meshmatcap_vert,fragmentShader:wf.meshmatcap_frag},points:{uniforms:cu([G.points,G.fog]),vertexShader:wf.points_vert,fragmentShader:wf.points_frag},dashed:{uniforms:cu([G.common,G.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:wf.linedashed_vert,fragmentShader:wf.linedashed_frag},depth:{uniforms:cu([G.common,G.displacementmap]),vertexShader:wf.depth_vert,fragmentShader:wf.depth_frag},normal:{uniforms:cu([G.common,G.bumpmap,G.normalmap,G.displacementmap,{opacity:{value:1}}]),vertexShader:wf.meshnormal_vert,fragmentShader:wf.meshnormal_frag},sprite:{uniforms:cu([G.sprite,G.fog]),vertexShader:wf.sprite_vert,fragmentShader:wf.sprite_frag},background:{uniforms:{uvTransform:{value:new H},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:wf.background_vert,fragmentShader:wf.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new H}},vertexShader:wf.backgroundCube_vert,fragmentShader:wf.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:wf.cube_vert,fragmentShader:wf.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:wf.equirect_vert,fragmentShader:wf.equirect_frag},distance:{uniforms:cu([G.common,G.displacementmap,{referencePosition:{value:new V},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:wf.distance_vert,fragmentShader:wf.distance_frag},shadow:{uniforms:cu([G.lights,G.fog,{color:{value:new W(0)},opacity:{value:1}}]),vertexShader:wf.shadow_vert,fragmentShader:wf.shadow_frag}};lp.physical={uniforms:cu([lp.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new H},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new H},clearcoatNormalScale:{value:new B(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new H},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new H},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new H},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new H},sheen:{value:0},sheenColor:{value:new W(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new H},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new H},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new H},transmissionSamplerSize:{value:new B},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new H},attenuationDistance:{value:0},attenuationColor:{value:new W(0)},specularColor:{value:new W(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new H},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new H},anisotropyVector:{value:new B},anisotropyMap:{value:null},anisotropyMapTransform:{value:new H}}]),vertexShader:wf.meshphysical_vert,fragmentShader:wf.meshphysical_frag};var up={r:0,b:0,g:0},dp=new U,fp=new H;fp.set(-1,0,0,0,1,0,0,0,1);function pp(e,t,n,r,i,a){let o=new W(0),s=i===!0?0:1,c,l,u=null,d=0,f=null,p=new WeakMap,m=null;function h(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=n.mapping;n=(r===301||r===302||r===303||r===304)&&e.backgroundBlurriness>0&&n.isPMREMTexture===!1?g(e):t.get(n)}return n}function g(t){let n=t.background,r=p.get(t);r===void 0&&(r={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){r.texture.removeEventListener(`dispose`,r.onTextureDispose),r.texture=null,r.renderTarget.dispose(),r.renderTarget=null}},p.set(t,r));let i=t.backgroundBlurriness;if(r.texture!==n||r.version!==n.pmremVersion||r.blurriness!==i){let t=n.image;if(!(t&&(n.isCubeTexture===!0?t.length===6&&t.includes(void 0)===!1:t.height>0)))return null;m===null&&(m=new sp(e)),r.renderTarget=m.fromTexture(n,i,r.renderTarget),r.texture!==n&&(r.texture!==null&&r.texture.removeEventListener(`dispose`,r.onTextureDispose),n.addEventListener(`dispose`,r.onTextureDispose),r.texture=n),r.version=n.pmremVersion,r.blurriness=i}return r.renderTarget.texture}function _(t,r){t.getRGB(up,du(e)),n.buffers.color.setClear(up.r,up.g,up.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,_(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,_(o,s)},render:function(t){let r=!1,i=h(t);i===null?_(o,s):i&&i.isColor&&(_(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=h(n);i&&i.isCubeTexture?(l===void 0&&(l=new _c(new tu(1,1,1),new hu({name:`BackgroundCubeMaterial`,uniforms:su(lp.backgroundCube.uniforms),vertexShader:lp.backgroundCube.vertexShader,fragmentShader:lp.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(dp.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(fp),l.material.toneMapped=Cn.getTransfer(i.colorSpace)!==ht,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new _c(new ru(2,2),new hu({name:`BackgroundMaterial`,uniforms:su(lp.background.uniforms),vertexShader:lp.background.vertexShader,fragmentShader:lp.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=Cn.getTransfer(i.colorSpace)!==ht,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),p=new WeakMap,m!==null&&(m.dispose(),m=null)}}}function mp(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=u(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,l=s[c];l===void 0&&(l={},s[c]=l);let d=l[i.id];d===void 0&&(d={},l[i.id]=d);let f=d[o];return f===void 0&&(f=u(e.createVertexArray()),d[o]=f),f}function u(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function d(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function f(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function p(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function m(e){h(e,0)}function h(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function g(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function _(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function v(n,r,i,a){p();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}g()}function y(){b(),o=!0,a!==i&&(a=i,s(a.object))}function b(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,r,i,c,u){let p=!1,m=l(n,c,i,r);a!==m&&(a=m,s(a.object)),(p=d(n,c,i,u))&&f(n,c,i,u),u!==null&&t.update(u,e.ELEMENT_ARRAY_BUFFER),(p||o)&&(o=!1,v(n,r,i,c),u!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(u).buffer))},reset:y,resetDefaultState:b,dispose:function(){y();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:p,enableAttribute:m,disableUnusedAttributes:g}}function hp(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function gp(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(R(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&R(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&R(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function _p(e){let t=this,n=null,r=0,i=!1,a=!1,o=new ns,s=new H,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var vp=256,yp=3,bp=20,xp=256,Sp=16,Cp=3,wp=new V,Tp=new W,Ep=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new Ef(e,`PMREM`),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=wp}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(Tp));let h=new cf(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(vp,fn(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?vp:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=ep(e,!1,!1),n=Math.log2(e)-yp;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=ep(t,!0,e)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=em(),this._integrationMaterial=tm());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/Sp);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-Cp)a.roughness.value=s,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(xp*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=nm());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._cubeMapGenerator.render(e,0,n),r.envMap.value=e.texture,this._cubeMapGenerator.render(i,0,n)}};function em(){return tp(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${xp}u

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
	`)}function tm(){return tp(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Sp}},`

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
	`)}function nm(){return tp(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${bp}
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
	`)}function rm(e){let t=new WeakMap,n=new WeakMap,r=null;function i(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return o(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new Tf(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,c),o(i.texture,n.mapping)}return null}}}return n}function a(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new Ep(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||o&&c&&s(c)?(r===null&&(r=new Ep(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,l),i.texture):null}}}return t}function o(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function s(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function c(e){let n=e.target;n.removeEventListener(`dispose`,c);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function l(e){let t=e.target;t.removeEventListener(`dispose`,l);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(e,t=!1){return e==null?null:t?a(e):i(e)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function im(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Et(`WebGLRenderer: `+e+` extension not supported.`),t}}}function am(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.count-1:n.count,s=new(r.count>=65535?ao:io)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function om(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function sm(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:z(`WebGLInfo: Unknown draw mode:`,r)}}}}function cm(e,t,n){let r=new WeakMap,i=new sr;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),_=new ur(h,p,m,u);_.type=g,_.needsUpdate=!0;let v=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*v;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:_,size:new B(p,m)},r.set(o,d);function y(){_.dispose(),r.delete(o),o.removeEventListener(`dispose`,y)}o.addEventListener(`dispose`,y)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function lm(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var um={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function dm(e,t,n,r,i,a){let o=new lr(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new xo;u.setAttribute(`position`,new oo([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new oo([0,2,0,0,2,0],2));let d=new gu({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new _c(u,d),p=new tf(-1,1,1,-1,0,1),m=null,h=null,g=!1,v,y=null,x=[],S=!1,C=performance.now();this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<x.length;n++){let r=x[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){x=e,S=x.length>0&&x[0].isRenderPass===!0;let t=o.width,n=o.height;x.length>0&&s===null&&(s=new lr(t,n,{type:_,depthBuffer:!1,stencilBuffer:!1}),c=new lr(t,n,{type:_,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&x.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new Tl(t,n),a===!0&&(l.format=D,l.type=b)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<x.length;e++){let i=x[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&x.length===0)return!1;if(y=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return S===!1&&e.setRenderTarget(o),v=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return S},this.end=function(e){e.toneMapping=v,g=!0;let t=performance.now(),n=(t-C)/1e3;C=t;let r=o,i=s;for(let t=0;t<x.length;t++){let a=x[t];a.enabled!==!1&&(a.render(e,i,r,n),a.needsSwap!==!1&&(r=i,i=i===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},Cn.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=um[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(y),e.render(f,p),y=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var fm=new or,pm=new Tl(1,1),mm=new El(1),hm=new ur,gm=new dr,_m=new Cl,vm=[],ym=[],bm=new Float32Array(16),xm=new Float32Array(9),Sm=new Float32Array(4);function Cm(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=vm[i];if(a===void 0&&(a=new Float32Array(i),vm[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function wm(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function Tm(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function Em(e,t){let n=ym[t];n===void 0&&(n=new Int32Array(t),ym[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function eh(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function th(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(wm(n,t))return;e.uniform2fv(this.addr,t),Tm(n,t)}}function nh(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(wm(n,t))return;e.uniform3fv(this.addr,t),Tm(n,t)}}function rh(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(wm(n,t))return;e.uniform4fv(this.addr,t),Tm(n,t)}}function ih(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(wm(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Tm(n,t)}else{if(wm(n,r))return;Sm.set(r),e.uniformMatrix2fv(this.addr,!1,Sm),Tm(n,r)}}function ah(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(wm(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Tm(n,t)}else{if(wm(n,r))return;xm.set(r),e.uniformMatrix3fv(this.addr,!1,xm),Tm(n,r)}}function oh(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(wm(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Tm(n,t)}else{if(wm(n,r))return;bm.set(r),e.uniformMatrix4fv(this.addr,!1,bm),Tm(n,r)}}function sh(e,t){let n=this.cache;t=Number(t),n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function ch(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(wm(n,t))return;e.uniform2iv(this.addr,t),Tm(n,t)}}function lh(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(wm(n,t))return;e.uniform3iv(this.addr,t),Tm(n,t)}}function uh(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(wm(n,t))return;e.uniform4iv(this.addr,t),Tm(n,t)}}function dh(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function fh(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(wm(n,t))return;e.uniform2uiv(this.addr,t),Tm(n,t)}}function ph(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(wm(n,t))return;e.uniform3uiv(this.addr,t),Tm(n,t)}}function mh(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(wm(n,t))return;e.uniform4uiv(this.addr,t),Tm(n,t)}}function hh(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function gh(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?hh(pm):fm,n.setTexture2D(t||a,i)}function _h(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||gm,i)}function vh(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?hh(mm):_m,n.setTextureCube(t||a,i)}function yh(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||hm,i)}function bh(e){switch(e){case 5126:return eh;case 35664:return th;case 35665:return nh;case 35666:return rh;case 35674:return ih;case 35675:return ah;case 35676:return oh;case 5124:case 35670:return sh;case 35667:case 35671:return ch;case 35668:case 35672:return lh;case 35669:case 35673:return uh;case 5125:return dh;case 36294:return fh;case 36295:return ph;case 36296:return mh;case 35678:case 36198:case 36298:case 36306:case 35682:return gh;case 35679:case 36299:case 36307:return _h;case 35680:case 36300:case 36308:case 36293:return vh;case 36289:case 36303:case 36311:case 36292:return yh}}function xh(e,t){e.uniform1fv(this.addr,t)}function Sh(e,t){let n=Cm(t,this.size,2);e.uniform2fv(this.addr,n)}function Ch(e,t){let n=Cm(t,this.size,3);e.uniform3fv(this.addr,n)}function wh(e,t){let n=Cm(t,this.size,4);e.uniform4fv(this.addr,n)}function Th(e,t){let n=Cm(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function Eh(e,t){let n=Cm(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function eg(e,t){let n=Cm(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function tg(e,t){e.uniform1iv(this.addr,t)}function ng(e,t){e.uniform2iv(this.addr,t)}function rg(e,t){e.uniform3iv(this.addr,t)}function ig(e,t){e.uniform4iv(this.addr,t)}function ag(e,t){e.uniform1uiv(this.addr,t)}function og(e,t){e.uniform2uiv(this.addr,t)}function sg(e,t){e.uniform3uiv(this.addr,t)}function cg(e,t){e.uniform4uiv(this.addr,t)}function lg(e,t,n){let r=this.cache,i=t.length,a=Em(n,i),o;wm(r,a)||(e.uniform1iv(this.addr,a),Tm(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?hh(pm):fm;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function ug(e,t,n){let r=this.cache,i=t.length,a=Em(n,i);wm(r,a)||(e.uniform1iv(this.addr,a),Tm(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||gm,a[e])}function dg(e,t,n){let r=this.cache,i=t.length,a=Em(n,i),o;wm(r,a)||(e.uniform1iv(this.addr,a),Tm(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?hh(mm):_m;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function fg(e,t,n){let r=this.cache,i=t.length,a=Em(n,i);wm(r,a)||(e.uniform1iv(this.addr,a),Tm(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||hm,a[e])}function pg(e){switch(e){case 5126:return xh;case 35664:return Sh;case 35665:return Ch;case 35666:return wh;case 35674:return Th;case 35675:return Eh;case 35676:return eg;case 5124:case 35670:return tg;case 35667:case 35671:return ng;case 35668:case 35672:return rg;case 35669:case 35673:return ig;case 5125:return ag;case 36294:return og;case 36295:return sg;case 36296:return cg;case 35678:case 36198:case 36298:case 36306:case 35682:return lg;case 35679:case 36299:case 36307:return ug;case 35680:case 36300:case 36308:case 36293:return dg;case 36289:case 36303:case 36311:case 36292:return fg}}var mg=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=bh(t.type)}},hg=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=pg(t.type)}},gg=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},_g=/(\w+)(\])?(\[|\.)?/g;function vg(e,t){e.seq.push(t),e.map[t.id]=t}function yg(e,t,n){let r=e.name,i=r.length;for(_g.lastIndex=0;;){let a=_g.exec(r),o=_g.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){vg(n,l===void 0?new mg(s,e,t):new hg(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new gg(s),vg(n,e)),n=e}}}var bg=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);yg(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function xg(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var Sg=37297,Cg=0;function wg(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var Tg=new H;function Eg(e){Cn._getMatrix(Tg,Cn.workingColorSpace,e);let t=`mat3( ${Tg.elements.map(e=>e.toFixed(4))} )`;switch(Cn.getTransfer(e)){case mt:return[t,`LinearTransferOETF`];case ht:return[t,`sRGBTransferOETF`];default:return R(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function e_(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+wg(e.getShaderSource(t),r)}return i}var t_={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},n_=new V;function r_(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function i_(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function a_(e){return e!==``}function o_(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function s_(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var c_=/^[ \t]*#include +<([\w\d./]+)>/gm;function l_(e){return e.replace(c_,u_)}function u_(e,t){let n=wf[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return l_(n)}var d_=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function f_(e){return e.replace(d_,p_)}function p_(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function m_(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var h_={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},g_={302:`ENVMAP_MODE_REFRACTION`},__={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function v_(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return h_[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:g_[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:__[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(a_).join(`
`),p=r_(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(a_).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(a_).join(`
`)).length>0&&(g+=`
`)):(h=[m_(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(a_).join(`
`),g=[m_(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:wf.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=t_[t];return n===void 0?(R(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,wf.colorspace_pars_fragment,function(e,t){let n=Eg(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(Cn.getLuminanceCoefficients(n_),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${n_.x.toFixed(4)}, ${n_.y.toFixed(4)}, ${n_.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(a_).join(`
`)),o=l_(o),o=o_(o,n),o=s_(o,n),s=l_(s),s=o_(s,n),s=s_(s,n),o=f_(o),s=f_(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=xg(i,i.VERTEX_SHADER,v),x=xg(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=e_(i,b,`vertex`),n=e_(i,x,`fragment`);z(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):R(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new bg(i,m),w=i_(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,Sg)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Cg++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var y_=0,b_=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new x_(e),t.set(e,n)),n}},x_=class{constructor(e){this.id=y_++,this.code=e,this.usedTimes=0}};function S_(e,t,n,r,i,a){let o=new Sr,s=new b_,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function h(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&R(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=lp[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let ee=e.getRenderTarget(),te=e.state.buffers.depth.getReversed(),ne=m.isInstancedMesh===!0,j=m.isBatchedMesh===!0,re=!!i.map,M=!!i.matcap,N=!!x,P=N&&x.isPMREMTexture===!0,ie=!!i.aoMap,ae=!!i.lightMap,oe=!!i.bumpMap&&i.wireframe===!1,se=!!i.normalMap,ce=!!i.displacementMap,le=!!i.emissiveMap,ue=!!i.metalnessMap,de=!!i.roughnessMap,fe=i.anisotropy>0,pe=i.clearcoat>0,me=i.diffuseRoughness>0,he=i.dispersion>0,ge=i.retroreflectivity>0,_e=i.iridescence>0,ve=i.sheen>0,ye=i.transmission>0,be=fe&&!!i.anisotropyMap,xe=pe&&!!i.clearcoatMap,Se=pe&&!!i.clearcoatNormalMap,Ce=pe&&!!i.clearcoatRoughnessMap,we=me&&!!i.diffuseRoughnessMap,Te=_e&&!!i.iridescenceMap,Ee=_e&&!!i.iridescenceThicknessMap,et=ve&&!!i.sheenColorMap,tt=ve&&!!i.sheenRoughnessMap,nt=!!i.specularMap,rt=!!i.specularColorMap,it=!!i.specularIntensityMap,at=ye&&!!i.transmissionMap,ot=ye&&!!i.thicknessMap,st=!!i.gradientMap,F=!!i.alphaMap,ct=i.alphaTest>0,lt=!!i.alphaHash,ut=!!i.extensions,I=0;i.toneMapped&&(ee===null||ee.isXRRenderTarget===!0)&&(I=e.toneMapping);let dt=P?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,L={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:j,batchingColor:j&&m._colorsTexture!==null,instancing:ne,instancingColor:ne&&m.instanceColor!==null,instancingMorph:ne&&m.morphTexture!==null,outputColorSpace:ee===null?e.outputColorSpace:ee.isXRRenderTarget===!0?ee.texture.colorSpace:Cn.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:re,matcap:M,envMap:N,envMapMode:N&&x.mapping,envMapPMREM:P,envMapMaxLod:P?dt.length-1:null,envMapSize:P?dt[0].width:null,aoMap:ie,lightMap:ae,bumpMap:oe,normalMap:se,displacementMap:ce,emissiveMap:le,normalMapObjectSpace:se&&i.normalMapType===1,normalMapTangentSpace:se&&i.normalMapType===0,packedNormalMap:se&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:ue,roughnessMap:de,anisotropy:fe,anisotropyMap:be,clearcoat:pe,clearcoatMap:xe,clearcoatNormalMap:Se,clearcoatRoughnessMap:Ce,diffuseRoughness:me,diffuseRoughnessMap:we,dispersion:he,retroreflection:ge,iridescence:_e,iridescenceMap:Te,iridescenceThicknessMap:Ee,sheen:ve,sheenColorMap:et,sheenRoughnessMap:tt,specularMap:nt,specularColorMap:rt,specularIntensityMap:it,transmission:ye,transmissionMap:at,thicknessMap:ot,gradientMap:st,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:F,alphaTest:ct,alphaHash:lt,combine:i.combine,mapUv:re&&p(i.map.channel),aoMapUv:ie&&p(i.aoMap.channel),lightMapUv:ae&&p(i.lightMap.channel),bumpMapUv:oe&&p(i.bumpMap.channel),normalMapUv:se&&p(i.normalMap.channel),displacementMapUv:ce&&p(i.displacementMap.channel),emissiveMapUv:le&&p(i.emissiveMap.channel),metalnessMapUv:ue&&p(i.metalnessMap.channel),roughnessMapUv:de&&p(i.roughnessMap.channel),anisotropyMapUv:be&&p(i.anisotropyMap.channel),clearcoatMapUv:xe&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Se&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Ce&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:we&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Te&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Ee&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:et&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:tt&&p(i.sheenRoughnessMap.channel),specularMapUv:nt&&p(i.specularMap.channel),specularColorMapUv:rt&&p(i.specularColorMap.channel),specularIntensityMapUv:it&&p(i.specularIntensityMap.channel),transmissionMapUv:at&&p(i.transmissionMap.channel),thicknessMapUv:ot&&p(i.thicknessMap.channel),alphaMapUv:F&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(se||fe),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(re||F),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&se===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:te,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:I,decodeVideoTexture:re&&i.map.isVideoTexture===!0&&Cn.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:le&&i.emissiveMap.isVideoTexture===!0&&Cn.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:ut&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(ut&&i.extensions.multiDraw===!0||j)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return L.vertexUv1s=c.has(1),L.vertexUv2s=c.has(2),L.vertexUv3s=c.has(3),c.clear(),L},getProgramCacheKey:function(e){let t=[];if(e.shaderID?t.push(e.shaderID):(t.push(e.customVertexShaderID),t.push(e.customFragmentShaderID)),e.defines!==void 0)for(let n in e.defines)t.push(n),t.push(e.defines[n]);return e.isRawShaderMaterial===!1&&(m(t,e),h(t,e)),t.push(e.customProgramCacheKey),t.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=lp[t];n=fu.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new v_(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function C_(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function w_(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function T_(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function E_(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||w_),r.length>1&&r.sort(t||T_),i.length>1&&i.sort(t||T_)}}}function e1(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new E_,e.set(t,[i])):n>=r.length?(i=new E_,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function t1(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new V,color:new W};break;case`SpotLight`:n={position:new V,direction:new V,color:new W,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new V,color:new W,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new V,skyColor:new W,groundColor:new W};break;case`RectAreaLight`:n={color:new W,position:new V,halfWidth:new V,halfHeight:new V}}return e[t.id]=n,n}}}function n1(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new B};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new B,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var r1=0;function i1(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function a1(e){let t=new t1,n=n1(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new V,a=new U,o=new U;return{setup:function(i){let a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0;i.sort(i1);for(let e=0,x=i.length;e<x;e++){let x=i[e],S=x.color,C=x.intensity,w=x.distance,T=null;if(x.shadow&&x.shadow.map&&(T=x.shadow.map.texture.format===1030?x.shadow.map.texture:x.shadow.map.depthTexture||x.shadow.map.texture),x.isAmbientLight)a+=S.r*C,o+=S.g*C,s+=S.b*C;else if(x.isSunLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(x.isDirectionalLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=x.shadow.matrix,g++}r.directional[d]=e,d++}else if(x.isSpotLight){let e=t.get(x);e.position.setFromMatrixPosition(x.matrixWorld),e.color.copy(S).multiplyScalar(C),e.distance=w,e.coneCos=Math.cos(x.angle),e.penumbraCos=Math.cos(x.angle*(1-x.penumbra)),e.decay=x.decay,r.spot[p]=e;let i=x.shadow;if(x.map&&(r.spotLightMap[y]=x.map,y++,i.updateMatrices(x),x.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,x.castShadow){let e=n.get(x);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(x.isRectAreaLight){let e=t.get(x);e.color.copy(S).multiplyScalar(C),e.halfWidth.set(x.width*.5,0,0),e.halfHeight.set(0,x.height*.5,0),r.rectArea[m]=e,m++}else if(x.isPointLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),e.distance=x.distance,e.decay=x.decay,x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=x.shadow.matrix,_++}r.point[f]=e,f++}else if(x.isHemisphereLight){let e=t.get(x);e.skyColor.copy(x.color).multiplyScalar(C),e.groundColor.copy(x.groundColor).multiplyScalar(C),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=G.LTC_FLOAT_1,r.rectAreaLTC2=G.LTC_FLOAT_2):(r.rectAreaLTC1=G.LTC_HALF_1,r.rectAreaLTC2=G.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let x=r.hash;(x.sunLength!==c||x.directionalLength!==d||x.pointLength!==f||x.spotLength!==p||x.rectAreaLength!==m||x.hemiLength!==h||x.numSunShadows!==l||x.numDirectionalShadows!==g||x.numPointShadows!==_||x.numSpotShadows!==v||x.numSpotMaps!==y)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,x.sunLength=c,x.directionalLength=d,x.pointLength=f,x.spotLength=p,x.rectAreaLength=m,x.hemiLength=h,x.numSunShadows=l,x.numDirectionalShadows=g,x.numPointShadows=_,x.numSpotShadows=v,x.numSpotMaps=y,r.version=r1++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function o1(e){let t=new a1(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function s1(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new o1(e),t.set(n,[a])):r>=i.length?(a=new o1(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var c1=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,l1=`uniform sampler2D shadow_pass;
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
}`,u1=[new V(1,0,0),new V(-1,0,0),new V(0,1,0),new V(0,-1,0),new V(0,0,1),new V(0,0,-1)],d1=[new V(0,-1,0),new V(0,-1,0),new V(0,0,1),new V(0,0,-1),new V(0,-1,0),new V(0,-1,0)],f1=new U,p1=new V,m1=new V;function h1(e,t,n){let r=new bl,a=new B,o=new B,c=new sr,l=new yu,u=new bu,d={},f=n.maxTextureSize,p={0:1,1:0,2:2},m=new hu({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new B},radius:{value:4}},vertexShader:c1,fragmentShader:l1}),v=m.clone();v.defines.HORIZONTAL_PASS=1;let y=new xo;y.setAttribute(`position`,new ro(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let b=new _c(y,m),x=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let S=this.type;this.render=function(t,n,l){if(x.enabled===!1||x.autoUpdate===!1&&x.needsUpdate===!1||t.length===0)return;this.type===2&&(R(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let u=e.getRenderTarget(),d=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),m=e.state;m.setBlending(0),m.buffers.depth.getReversed()===!0?m.buffers.color.setClear(0,0,0,0):m.buffers.color.setClear(1,1,1,1),m.buffers.depth.setTest(!0),m.setScissorTest(!1);let v=S!==this.type;v&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let u=0,d=t.length;u<d;u++){let d=t[u],p=d.shadow;if(p===void 0){R(`WebGLShadowMap:`,d,`has no shadow.`);continue}if(p.autoUpdate===!1&&p.needsUpdate===!1)continue;a.copy(p.mapSize);let y=p.getFrameExtents();a.multiply(y),o.copy(p.mapSize),(a.x>f||a.y>f)&&(a.x>f&&(o.x=Math.floor(f/y.x),a.x=o.x*y.x,p.mapSize.x=o.x),a.y>f&&(o.y=Math.floor(f/y.y),a.y=o.y*y.y,p.mapSize.y=o.y));let b=e.state.buffers.depth.getReversed();if(p.camera._reversedDepth=b,p.map===null||v===!0){if(p.map!==null&&(p.map.depthTexture!==null&&(p.map.depthTexture.dispose(),p.map.depthTexture=null),p.map.dispose()),this.type===3){if(d.isPointLight){R(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}p.map=new lr(a.x,a.y,{format:A,type:_,minFilter:s,magFilter:s,generateMipmaps:!1}),p.map.texture.name=d.name+`.shadowMap`,p.map.depthTexture=new Tl(a.x,a.y,g),p.map.depthTexture.name=d.name+`.shadowMapDepth`,p.map.depthTexture.format=E,p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=i,p.map.depthTexture.magFilter=i}else d.isPointLight?(p.map=new Tf(a.x),p.map.depthTexture=new El(a.x,h)):(p.map=new lr(a.x,a.y),p.map.depthTexture=new Tl(a.x,a.y,h)),p.map.depthTexture.name=d.name+`.shadowMap`,p.map.depthTexture.format=E,this.type===1?(p.map.depthTexture.compareFunction=b?518:515,p.map.depthTexture.minFilter=s,p.map.depthTexture.magFilter=s):(p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=i,p.map.depthTexture.magFilter=i);p.camera.updateProjectionMatrix()}p.map.isWebGLCubeRenderTarget!==!0&&(p.map.width!==a.x||p.map.height!==a.y)&&p.map.setSize(a.x,a.y);let x=p.map.isWebGLCubeRenderTarget?6:p.getViewportCount();d.isPointLight!==!0&&p.updateMatrices(d,l);let S=p.camera.layers.mask&0xfffffffe?p.camera.layers:l.layers;for(let t=0;t<x;t++){let i=p.getCamera(t);if(d.isPointLight){let e=p.camera,n=p.matrix,r=d.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),p1.setFromMatrixPosition(d.matrixWorld),e.position.copy(p1),m1.copy(e.position),m1.add(u1[t]),e.up.copy(d1[t]),e.lookAt(m1),e.updateMatrixWorld(),n.makeTranslation(-p1.x,-p1.y,-p1.z),f1.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),p._frustum.setFromProjectionMatrix(f1,e.coordinateSystem,e.reversedDepth)}if(p.map.isWebGLCubeRenderTarget)e.setRenderTarget(p.map,t),e.clear();else{t===0&&(e.setRenderTarget(p.map),e.clear());let n=p.getViewport(t);c.set(o.x*n.x,o.y*n.y,o.x*n.z,o.y*n.w),m.viewport(c)}r=p.getFrustum(t),T(n,l,i,d,S,this.type)}p.isPointLightShadow!==!0&&this.type===3&&C(p,l),p.needsUpdate=!1}S=this.type,x.needsUpdate=!1,e.setRenderTarget(u,d,p)};function C(n,r){let i=t.update(b);m.defines.VSM_SAMPLES!==n.blurSamples&&(m.defines.VSM_SAMPLES=n.blurSamples,v.defines.VSM_SAMPLES=n.blurSamples,m.needsUpdate=!0,v.needsUpdate=!0),n.mapPass===null?n.mapPass=new lr(a.x,a.y,{format:A,type:_}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),m.uniforms.shadow_pass.value=n.map.depthTexture,m.uniforms.resolution.value.set(n.map.width,n.map.height),m.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,i,m,b,null),v.uniforms.shadow_pass.value=n.mapPass.texture,v.uniforms.resolution.value.set(n.map.width,n.map.height),v.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,i,v,b,null)}function w(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?u:l,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=d[e];r===void 0&&(r={},d[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,D)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?p[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function T(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=w(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=w(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)T(l[e],i,a,o,s,c)}function D(e){e.target.removeEventListener(`dispose`,D);for(let t in d){let n=d[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function g1(e,t){let n=new function(){let t=!1,n=new sr,r=null,i=new sr(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?oe(e.DEPTH_TEST):se(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=tn[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?oe(e.STENCIL_TEST):se(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new W(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,ee=0,te=e.getParameter(e.VERSION);te.indexOf(`WebGL`)===-1?te.indexOf(`OpenGL ES`)!==-1&&(ee=parseFloat(/^OpenGL ES (\d)/.exec(te)[1]),A=ee>=2):(ee=parseFloat(/^WebGL (\d)/.exec(te)[1]),A=ee>=1);let ne=null,j={},re=e.getParameter(e.SCISSOR_BOX),M=e.getParameter(e.VIEWPORT),N=new sr().fromArray(re),P=new sr().fromArray(M);function ie(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ae={};ae[e.TEXTURE_2D]=ie(e.TEXTURE_2D,e.TEXTURE_2D,1),ae[e.TEXTURE_CUBE_MAP]=ie(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ae[e.TEXTURE_2D_ARRAY]=ie(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ae[e.TEXTURE_3D]=ie(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),oe(e.DEPTH_TEST),r.setFunc(3),de(!1),fe(1),oe(e.CULL_FACE),ue(0);function oe(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function se(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let ce={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ce[103]=e.MIN,ce[104]=e.MAX;let le={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function ue(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(se(e.BLEND),p=!1);else if(p===!1&&(oe(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:z(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:z(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:z(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:z(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(ce[n],ce[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(le[r],le[i],le[o],le[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function de(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function fe(t){t===0?se(e.CULL_FACE):(oe(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function pe(t,n,i){t?(oe(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):se(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:oe,disable:se,bindFramebuffer:function(t,n){return t===e.FRAMEBUFFER?l[e.DRAW_FRAMEBUFFER]===n&&l[e.READ_FRAMEBUFFER]===n?!1:(e.bindFramebuffer(e.FRAMEBUFFER,n),l[e.DRAW_FRAMEBUFFER]=n,l[e.READ_FRAMEBUFFER]=n,!0):l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,!0)},getBoundFramebuffer:function(t){return t===e.FRAMEBUFFER&&(t=e.DRAW_FRAMEBUFFER),l[t]||null},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:ue,setMaterial:function(t,a){t.side===2?se(e.CULL_FACE):oe(e.CULL_FACE);let o=t.side===1;a&&(o=!o),de(o),t.blending===1&&t.transparent===!1?ue(0):ue(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),pe(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?oe(e.SAMPLE_ALPHA_TO_COVERAGE):se(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:de,setCullFace:fe,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:pe,setScissorTest:function(t){t?oe(e.SCISSOR_TEST):se(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),ne!==t&&(e.activeTexture(t),ne=t)},bindTexture:function(t,n,r){r===void 0&&(r=ne===null?e.TEXTURE0+k-1:ne);let i=j[r];i===void 0&&(i={type:void 0,texture:void 0},j[r]=i),(i.type!==t||i.texture!==n)&&(ne!==r&&(e.activeTexture(r),ne=r),e.bindTexture(t,n||ae[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=j[ne];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){z(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){z(`WebGLState:`,e)}},scissor:function(t){N.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),N.copy(t))},viewport:function(t){P.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),P.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},ne=null,j={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new W(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,N.set(0,0,e.canvas.width,e.canvas.height),P.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function _1(e,u,d,f,p,m,h){let g=u.has(`WEBGL_multisampled_render_to_texture`)?u.get(`WEBGL_multisampled_render_to_texture`):null,_=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),v=new B,y=new WeakMap,b=new Set,x,S=new WeakMap,C=new Set,w=new FinalizationRegistry(e=>C.delete(e)),T=!1;try{T=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function E(e,t){return T?new OffscreenCanvas(e,t):xt(`canvas`)}function O(e,t,n){let r=1,i=rt(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);x===void 0&&(x=E(n,a));let o=t?E(n,a):x;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),R(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&R(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function k(e){return e.type===1015&&(u.has(`OES_texture_float_linear`)===!1||u.has(`EXT_color_buffer_float`)===!1)?!1:e.generateMipmaps}function A(t){e.generateMipmap(t)}function ee(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function te(t,n,r,i,a,o=!1){if(t!==null){if(e[t]!==void 0)return e[t];R(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+t+`'`)}let s;i&&((s=u.get(`EXT_texture_norm16`))||R(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let c=n;if(n===e.RED&&(r===e.FLOAT&&(c=e.R32F),r===e.HALF_FLOAT&&(c=e.R16F),r===e.UNSIGNED_BYTE&&(c=e.R8),r===e.UNSIGNED_SHORT&&s&&(c=s.R16_EXT),r===e.SHORT&&s&&(c=s.R16_SNORM_EXT)),n===e.RED_INTEGER&&(r===e.UNSIGNED_BYTE&&(c=e.R8UI),r===e.UNSIGNED_SHORT&&(c=e.R16UI),r===e.UNSIGNED_INT&&(c=e.R32UI),r===e.BYTE&&(c=e.R8I),r===e.SHORT&&(c=e.R16I),r===e.INT&&(c=e.R32I)),n===e.RG&&(r===e.FLOAT&&(c=e.RG32F),r===e.HALF_FLOAT&&(c=e.RG16F),r===e.UNSIGNED_BYTE&&(c=e.RG8),r===e.UNSIGNED_SHORT&&s&&(c=s.RG16_EXT),r===e.SHORT&&s&&(c=s.RG16_SNORM_EXT)),n===e.RG_INTEGER&&(r===e.UNSIGNED_BYTE&&(c=e.RG8UI),r===e.UNSIGNED_SHORT&&(c=e.RG16UI),r===e.UNSIGNED_INT&&(c=e.RG32UI),r===e.BYTE&&(c=e.RG8I),r===e.SHORT&&(c=e.RG16I),r===e.INT&&(c=e.RG32I)),n===e.RGB_INTEGER&&(r===e.UNSIGNED_BYTE&&(c=e.RGB8UI),r===e.UNSIGNED_SHORT&&(c=e.RGB16UI),r===e.UNSIGNED_INT&&(c=e.RGB32UI),r===e.BYTE&&(c=e.RGB8I),r===e.SHORT&&(c=e.RGB16I),r===e.INT&&(c=e.RGB32I)),n===e.RGBA_INTEGER&&(r===e.UNSIGNED_BYTE&&(c=e.RGBA8UI),r===e.UNSIGNED_SHORT&&(c=e.RGBA16UI),r===e.UNSIGNED_INT&&(c=e.RGBA32UI),r===e.BYTE&&(c=e.RGBA8I),r===e.SHORT&&(c=e.RGBA16I),r===e.INT&&(c=e.RGBA32I)),n===e.RGB&&(r===e.UNSIGNED_SHORT&&s&&(c=s.RGB16_EXT),r===e.SHORT&&s&&(c=s.RGB16_SNORM_EXT),r===e.UNSIGNED_INT_5_9_9_9_REV&&(c=e.RGB9_E5),r===e.UNSIGNED_INT_10F_11F_11F_REV&&(c=e.R11F_G11F_B10F)),n===e.RGBA){let t=o?mt:Cn.getTransfer(a);r===e.FLOAT&&(c=e.RGBA32F),r===e.HALF_FLOAT&&(c=e.RGBA16F),r===e.UNSIGNED_BYTE&&(c=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),r===e.UNSIGNED_SHORT&&s&&(c=s.RGBA16_EXT),r===e.SHORT&&s&&(c=s.RGBA16_SNORM_EXT),r===e.UNSIGNED_SHORT_4_4_4_4&&(c=e.RGBA4),r===e.UNSIGNED_SHORT_5_5_5_1&&(c=e.RGB5_A1)}return(c===e.R16F||c===e.R32F||c===e.RG16F||c===e.RG32F||c===e.RGBA16F||c===e.RGBA32F)&&u.get(`EXT_color_buffer_float`),c}function ne(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,R(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function j(e,t){return k(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function re(e){let t=new WeakRef(e);f.get(e).__ref=t,C.add(t),w.register(e,t,t)}function M(e){let t=f.get(e).__ref;t!==void 0&&(C.delete(t),w.unregister(t))}function N(e){ie(e.target)}function P(e){ae(e.target)}function ie(e){e.removeEventListener(`dispose`,N),M(e),oe(e),e.isVideoTexture&&y.delete(e),e.isHTMLTexture&&b.delete(e)}function ae(e){e.removeEventListener(`dispose`,P),M(e),ce(e)}function oe(e){let t=f.get(e);if(t.__webglInit===void 0)return;let n=e.source,r=S.get(n);if(r){let i=r[t.__cacheKey];i.usedTimes--,i.usedTimes===0&&se(e),Object.keys(r).length===0&&S.delete(n)}f.remove(e)}function se(t){let n=f.get(t);e.deleteTexture(n.__webglTexture);let r=t.source,i=S.get(r);delete i[n.__cacheKey],h.memory.textures--}function ce(t){let n=f.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let r=t.depthTexture;if(r&&r.renderTarget===t&&ie(r),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let i=t.textures;for(let t=0,n=i.length;t<n;t++){let n=f.get(i[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),h.memory.textures--),f.remove(i[t])}f.remove(t)}let le=0;function ue(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function de(t,n){let r=f.get(t);if(t.isVideoTexture&&function(e){let t=h.render.frame;y.get(e)!==t&&(y.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&r.__version!==t.version){let e=t.image;if(e===null)R(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)R(`WebGLRenderer: Texture marked for update but image is incomplete`);else{be(r,t,n);return}}else t.isExternalTexture&&(r.__webglTexture=t.sourceTexture?t.sourceTexture:null);d.bindTexture(e.TEXTURE_2D,r.__webglTexture,e.TEXTURE0+n)}function fe(t,n){let r=f.get(t);t.version>0&&r.__version!==t.version?xe(r,t,n):d.bindTexture(e.TEXTURE_CUBE_MAP,r.__webglTexture,e.TEXTURE0+n)}let pe={[t]:e.REPEAT,[n]:e.CLAMP_TO_EDGE,[r]:e.MIRRORED_REPEAT},me={[i]:e.NEAREST,[a]:e.NEAREST_MIPMAP_NEAREST,[o]:e.NEAREST_MIPMAP_LINEAR,[s]:e.LINEAR,[c]:e.LINEAR_MIPMAP_NEAREST,[l]:e.LINEAR_MIPMAP_LINEAR},he={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ge(t,n){let r=n.magFilter,o=n.minFilter;if(n.type===1015&&n.format!==1026&&n.format!==1027&&u.has(`OES_texture_float_linear`)===!1&&((r!==1003||o!==1003&&o!==1004)&&Et(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.`),r=i,o=o!==1003&&o!==1006&&n.mipmaps.length>0?a:i),e.texParameteri(t,e.TEXTURE_WRAP_S,pe[n.wrapS]),e.texParameteri(t,e.TEXTURE_WRAP_T,pe[n.wrapT]),(t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY)&&e.texParameteri(t,e.TEXTURE_WRAP_R,pe[n.wrapR]),e.texParameteri(t,e.TEXTURE_MAG_FILTER,me[r]),e.texParameteri(t,e.TEXTURE_MIN_FILTER,me[o]),n.compareFunction&&(e.texParameteri(t,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(t,e.TEXTURE_COMPARE_FUNC,he[n.compareFunction])),u.has(`EXT_texture_filter_anisotropic`)===!0){if(n.magFilter===1003||n.minFilter!==1005&&n.minFilter!==1008||n.type===1015&&u.has(`OES_texture_float_linear`)===!1)return;if(n.anisotropy>1||f.get(n).__currentAnisotropy){let r=u.get(`EXT_texture_filter_anisotropic`);e.texParameterf(t,r.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(n.anisotropy,p.getMaxAnisotropy())),f.get(n).__currentAnisotropy=n.anisotropy}}}function _e(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,N),re(n));let i=n.source,a=S.get(i);a===void 0&&(a={},S.set(i,a));let o=ue(n);if(o!==t.__cacheKey){a[o]===void 0&&(a[o]={texture:e.createTexture(),usedTimes:0},h.memory.textures++,r=!0),a[o].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&se(n)),t.__cacheKey=o,t.__webglTexture=a[o].texture}return r}function ve(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ye(t,n,r,i){let a=t.updateRanges;if(a.length===0)d.texSubImage2D(e.TEXTURE_2D,0,0,0,n.width,n.height,r,i,n.data);else{a.sort((e,t)=>e.start-t.start);let o=0;for(let e=1;e<a.length;e++){let t=a[o],r=a[e],i=t.start+t.count,s=ve(r.start,n.width,4),c=ve(t.start,n.width,4);r.start<=i+1&&s===c&&ve(r.start+r.count-1,n.width,4)===s?t.count=Math.max(t.count,r.start+r.count-t.start):(++o,a[o]=r)}a.length=o+1;let s=d.getParameter(e.UNPACK_ROW_LENGTH),c=d.getParameter(e.UNPACK_SKIP_PIXELS),l=d.getParameter(e.UNPACK_SKIP_ROWS);d.pixelStorei(e.UNPACK_ROW_LENGTH,n.width);for(let t=0,o=a.length;t<o;t++){let o=a[t],s=Math.floor(o.start/4),c=Math.ceil(o.count/4),l=s%n.width,u=Math.floor(s/n.width),f=c;d.pixelStorei(e.UNPACK_SKIP_PIXELS,l),d.pixelStorei(e.UNPACK_SKIP_ROWS,u),d.texSubImage2D(e.TEXTURE_2D,0,l,u,f,1,r,i,n.data)}t.clearUpdateRanges(),d.pixelStorei(e.UNPACK_ROW_LENGTH,s),d.pixelStorei(e.UNPACK_SKIP_PIXELS,c),d.pixelStorei(e.UNPACK_SKIP_ROWS,l)}}function be(t,n,r){let i=e.TEXTURE_2D;(n.isDataArrayTexture||n.isCompressedArrayTexture)&&(i=e.TEXTURE_2D_ARRAY),n.isData3DTexture&&(i=e.TEXTURE_3D);let a=_e(t,n),o=n.source;d.bindTexture(i,t.__webglTexture,e.TEXTURE0+r);let s=f.get(o);if(o.version!==s.__version||a===!0){if(d.activeTexture(e.TEXTURE0+r),!(typeof ImageBitmap<`u`&&n.image instanceof ImageBitmap)){let t=Cn.getPrimaries(Cn.workingColorSpace),r=n.colorSpace===``?null:Cn.getPrimaries(n.colorSpace),i=n.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;d.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,n.flipY),d.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,n.premultiplyAlpha),d.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}d.pixelStorei(e.UNPACK_ALIGNMENT,n.unpackAlignment);let c=O(n.image,!1,p.maxTextureSize);c=nt(n,c);let l=m.convert(n.format,n.colorSpace),u=m.convert(n.type),f=te(n.internalFormat,l,u,n.normalized,n.colorSpace,n.isVideoTexture);ge(i,n);let h,g=n.mipmaps,_=n.isVideoTexture!==!0,v=s.__version===void 0||a===!0,y=o.dataReady,x=j(n,c);if(n.isDepthTexture)f=ne(n.format===D,n.type),v&&(_?d.texStorage2D(e.TEXTURE_2D,1,f,c.width,c.height):d.texImage2D(e.TEXTURE_2D,0,f,c.width,c.height,0,l,u,null));else if(n.isDataTexture){if(g.length>0){_&&v&&d.texStorage2D(e.TEXTURE_2D,x,f,g[0].width,g[0].height);for(let t=0,n=g.length;t<n;t++)h=g[t],_?y&&d.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,l,u,h.data):d.texImage2D(e.TEXTURE_2D,t,f,h.width,h.height,0,l,u,h.data);n.generateMipmaps=!1}else _?(v&&d.texStorage2D(e.TEXTURE_2D,x,f,c.width,c.height),y&&ye(n,c,l,u)):d.texImage2D(e.TEXTURE_2D,0,f,c.width,c.height,0,l,u,c.data)}else if(n.isCompressedTexture){if(n.isCompressedArrayTexture){_&&v&&d.texStorage3D(e.TEXTURE_2D_ARRAY,x,f,g[0].width,g[0].height,c.depth);for(let t=0,r=g.length;t<r;t++)if(h=g[t],n.format!==1023){if(l!==null){if(_){if(y){if(n.layerUpdates.size>0){let r=bf(h.width,h.height,n.format,n.type);for(let i of n.layerUpdates){let n=h.data.subarray(i*r/h.data.BYTES_PER_ELEMENT,(i+1)*r/h.data.BYTES_PER_ELEMENT);d.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,i,h.width,h.height,1,l,n)}}else d.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,h.width,h.height,c.depth,l,h.data)}}else d.compressedTexImage3D(e.TEXTURE_2D_ARRAY,t,f,h.width,h.height,c.depth,0,h.data,0,0)}else R(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?y&&d.texSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,h.width,h.height,c.depth,l,u,h.data):d.texImage3D(e.TEXTURE_2D_ARRAY,t,f,h.width,h.height,c.depth,0,l,u,h.data);n.layerUpdates.size>0&&n.clearLayerUpdates()}else{_&&v&&d.texStorage2D(e.TEXTURE_2D,x,f,g[0].width,g[0].height);for(let t=0,r=g.length;t<r;t++)h=g[t],n.format===1023?_?y&&d.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,l,u,h.data):d.texImage2D(e.TEXTURE_2D,t,f,h.width,h.height,0,l,u,h.data):l===null?R(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?y&&d.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,l,h.data):d.compressedTexImage2D(e.TEXTURE_2D,t,f,h.width,h.height,0,h.data)}}else if(n.isDataArrayTexture){if(_){if(v&&d.texStorage3D(e.TEXTURE_2D_ARRAY,x,f,c.width,c.height,c.depth),y){if(n.layerUpdates.size>0){let t=bf(c.width,c.height,n.format,n.type);for(let r of n.layerUpdates){let n=c.data.subarray(r*t/c.data.BYTES_PER_ELEMENT,(r+1)*t/c.data.BYTES_PER_ELEMENT);d.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,r,c.width,c.height,1,l,u,n)}n.clearLayerUpdates()}else d.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,c.width,c.height,c.depth,l,u,c.data)}}else d.texImage3D(e.TEXTURE_2D_ARRAY,0,f,c.width,c.height,c.depth,0,l,u,c.data)}else if(n.isData3DTexture)_?(v&&d.texStorage3D(e.TEXTURE_3D,x,f,c.width,c.height,c.depth),y&&d.texSubImage3D(e.TEXTURE_3D,0,0,0,0,c.width,c.height,c.depth,l,u,c.data)):d.texImage3D(e.TEXTURE_3D,0,f,c.width,c.height,c.depth,0,l,u,c.data);else if(n.isFramebufferTexture){if(v){if(_)d.texStorage2D(e.TEXTURE_2D,x,f,c.width,c.height);else{let t=c.width,n=c.height;for(let r=0;r<x;r++)d.texImage2D(e.TEXTURE_2D,r,f,t,n,0,l,u,null),t>>=1,n>>=1}}}else if(n.isHTMLTexture){if(typeof e.texElementSubImage2D==`function`){let r=e.canvas,i;if(r.getAttribute(`content`)!==`drawable`&&r.setAttribute(`content`,`drawable`),c.hasAttribute(`drawable`)||c.setAttribute(`drawable`,``),c.parentNode!==r){r.appendChild(c),b.add(n),r.onpaint=e=>{let t=e.changedElements;for(let e of b)t.includes(e.image)&&(e.needsUpdate=!0)},r.requestPaint();return}try{i=r.getElementImageDefaultSize(c)}catch(e){if(e.name!==`InvalidStateError`)throw e;r.requestPaint();return}let a=Math.ceil(i.width),o=Math.ceil(i.height);if(a===0||o===0)return;(v||t.__width!==a||t.__height!==o)&&(d.texImage2D(e.TEXTURE_2D,0,e.RGBA8,a,o,0,e.RGBA,e.UNSIGNED_BYTE,null),t.__width=a,t.__height=o),e.texElementSubImage2D(e.TEXTURE_2D,0,0,0,c,{width:a,height:o}),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&v){let t=rt(g[0]);d.texStorage2D(e.TEXTURE_2D,x,f,t.width,t.height)}for(let t=0,n=g.length;t<n;t++)h=g[t],_?y&&d.texSubImage2D(e.TEXTURE_2D,t,0,0,l,u,h):d.texImage2D(e.TEXTURE_2D,t,f,l,u,h);n.generateMipmaps=!1}else if(_){if(v){let t=rt(c);d.texStorage2D(e.TEXTURE_2D,x,f,t.width,t.height)}y&&d.texSubImage2D(e.TEXTURE_2D,0,0,0,l,u,c)}else d.texImage2D(e.TEXTURE_2D,0,f,l,u,c);k(n)&&n.mipmapsAutoUpdate===!0&&A(i),s.__version=o.version,n.onUpdate&&n.onUpdate(n)}t.__version=n.version}function xe(t,n,r){if(n.image.length!==6)return;let i=_e(t,n),a=n.source;d.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+r);let o=f.get(a);if(a.version!==o.__version||i===!0){d.activeTexture(e.TEXTURE0+r);let t=Cn.getPrimaries(Cn.workingColorSpace),s=n.colorSpace===``?null:Cn.getPrimaries(n.colorSpace),c=n.colorSpace===``||t===s?e.NONE:e.BROWSER_DEFAULT_WEBGL;d.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,n.flipY),d.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,n.premultiplyAlpha),d.pixelStorei(e.UNPACK_ALIGNMENT,n.unpackAlignment),d.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,c);let l=n.isCompressedTexture||n.image[0].isCompressedTexture,u=n.image[0]&&n.image[0].isDataTexture,f=[];for(let e=0;e<6;e++)!l&&!u?f[e]=O(n.image[e],!0,p.maxCubemapSize):f[e]=u?n.image[e].image:n.image[e],f[e]=nt(n,f[e]);let h=f[0],g=m.convert(n.format,n.colorSpace),_=m.convert(n.type),v=te(n.internalFormat,g,_,n.normalized,n.colorSpace),y=n.isVideoTexture!==!0,b=o.__version===void 0||i===!0,x=a.dataReady,S=j(n,h),C;if(ge(e.TEXTURE_CUBE_MAP,n),n.isDepthTexture){if(v=ne(n.format===D,n.type),b){if(y)d.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(l){y&&b&&d.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,h.width,h.height);for(let t=0;t<6;t++){C=f[t].mipmaps;for(let r=0;r<C.length;r++){let i=C[r];n.format===1023?y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,g,_,i.data):g===null?R(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?x&&d.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):d.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,i.data)}}}else{if(C=n.mipmaps,y&&b){C.length>0&&S++;let t=rt(f[0]);d.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,t.width,t.height)}for(let t=0;t<6;t++)if(u){y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,f[t].width,f[t].height,g,_,f[t].data):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,f[t].width,f[t].height,0,g,_,f[t].data);for(let n=0;n<C.length;n++){let r=C[n].image[t].image;y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,0,0,r.width,r.height,g,_,r.data):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,v,r.width,r.height,0,g,_,r.data)}}else{y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,f[t]):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,f[t]);for(let n=0;n<C.length;n++){let r=C[n];y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,0,0,g,_,r.image[t]):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,v,g,_,r.image[t])}}}k(n)&&n.mipmapsAutoUpdate===!0&&A(e.TEXTURE_CUBE_MAP),o.__version=a.version,n.onUpdate&&n.onUpdate(n)}t.__version=n.version}function Se(t,n,r,i,a,o){let s=m.convert(r.format,r.colorSpace),c=m.convert(r.type),l=te(r.internalFormat,s,c,r.normalized,r.colorSpace),u=f.get(n),p=f.get(r);if(p.__renderTarget=n,!u.__hasExternalTextures){let t=Math.max(1,n.width>>o),r=Math.max(1,n.height>>o);a===e.TEXTURE_3D||a===e.TEXTURE_2D_ARRAY?d.texImage3D(a,o,l,t,r,n.depth,0,s,c,null):d.texImage2D(a,o,l,t,r,0,s,c,null)}d.bindFramebuffer(e.FRAMEBUFFER,t),tt(n)?g.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,i,a,p.__webglTexture,0,et(n)):(a===e.TEXTURE_2D||a>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&a<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,i,a,p.__webglTexture,o),d.bindFramebuffer(e.FRAMEBUFFER,null)}function Ce(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=ne(n.stencilBuffer,a),s=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;tt(n)?g.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,et(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,et(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,s,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let a=t[i],o=m.convert(a.format,a.colorSpace),s=m.convert(a.type),c=te(a.internalFormat,o,s,a.normalized,a.colorSpace);tt(n)?g.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,et(n),c,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,et(n),c,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,c,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function we(t,n,r){let i=n.isWebGLCubeRenderTarget===!0;if(d.bindFramebuffer(e.FRAMEBUFFER,t),!(n.depthTexture&&n.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let a=f.get(n.depthTexture);a.__renderTarget=n;let o=i?n.depthTexture.image[0]:n.depthTexture.image;a.__webglTexture&&o.width===n.width&&o.height===n.height||(o.width=n.width,o.height=n.height,n.depthTexture.needsUpdate=!0),i?fe(n.depthTexture,0):de(n.depthTexture,0);let s=a.__webglTexture,c=et(n),l=i?e.TEXTURE_CUBE_MAP_POSITIVE_X+r:e.TEXTURE_2D,u=n.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(n.depthTexture.format===1026)tt(n)?g.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,u,l,s,0,c):e.framebufferTexture2D(e.FRAMEBUFFER,u,l,s,0);else if(n.depthTexture.format===1027)tt(n)?g.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,u,l,s,0,c):e.framebufferTexture2D(e.FRAMEBUFFER,u,l,s,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function Te(t){let n=f.get(t),r=t.isWebGLCubeRenderTarget===!0;if(n.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(n.__depthDisposeCallback&&n.__depthDisposeCallback(),e){let t=()=>{delete n.__boundDepthTexture,delete n.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),n.__depthDisposeCallback=t}n.__boundDepthTexture=e}if(t.depthTexture&&!n.__autoAllocateDepthBuffer){if(r)for(let e=0;e<6;e++)we(n.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?we(n.__webglFramebuffer[0],t,0):we(n.__webglFramebuffer,t,0)}else if(r){n.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(d.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer[r]),n.__webglDepthbuffer[r]===void 0)n.__webglDepthbuffer[r]=e.createRenderbuffer(),Ce(n.__webglDepthbuffer[r],t,!1);else{let i=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=n.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,i,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?d.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer[0]):d.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer),n.__webglDepthbuffer===void 0)n.__webglDepthbuffer=e.createRenderbuffer(),Ce(n.__webglDepthbuffer,t,!1);else{let r=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,i=n.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,i),e.framebufferRenderbuffer(e.FRAMEBUFFER,r,e.RENDERBUFFER,i)}d.bindFramebuffer(e.FRAMEBUFFER,null)}let Ee=[];function et(e){return Math.min(p.maxSamples,e.samples)}function tt(e){let t=f.get(e);return e.samples>0&&u.has(`WEBGL_multisampled_render_to_texture`)===!0&&t.__useRenderToTexture!==!1}function nt(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(Cn.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&R(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):z(`WebGLTextures: Unsupported texture color space:`,n)),t}function rt(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(v.width=e.naturalWidth||e.width,v.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(v.width=e.displayWidth,v.height=e.displayHeight):(v.width=e.width,v.height=e.height),v}this.allocateTextureUnit=function(){let e=le;return e>=p.maxTextures&&R(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+p.maxTextures),le+=1,e},this.resetTextureUnits=function(){le=0},this.getTextureUnits=function(){return le},this.setTextureUnits=function(e){le=e},this.setTexture2D=de,this.setTexture2DArray=function(t,n){let r=f.get(t);t.isRenderTargetTexture===!1&&t.version>0&&r.__version!==t.version?be(r,t,n):(t.isExternalTexture&&(r.__webglTexture=t.sourceTexture?t.sourceTexture:null),d.bindTexture(e.TEXTURE_2D_ARRAY,r.__webglTexture,e.TEXTURE0+n))},this.setTexture3D=function(t,n){let r=f.get(t);t.isRenderTargetTexture===!1&&t.version>0&&r.__version!==t.version?be(r,t,n):d.bindTexture(e.TEXTURE_3D,r.__webglTexture,e.TEXTURE0+n)},this.setTextureCube=fe,this.rebindTextures=function(t,n,r){let i=f.get(t);n!==void 0&&Se(i.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),r!==void 0&&Te(t)},this.setupRenderTarget=function(t){let n=t.texture,r=f.get(t),i=f.get(n);t.addEventListener(`dispose`,P),re(t);let a=t.textures,o=t.isWebGLCubeRenderTarget===!0,s=a.length>1;if(s||(i.__webglTexture===void 0&&(i.__webglTexture=e.createTexture()),i.__version=n.version,h.memory.textures++),o){r.__webglFramebuffer=[];for(let t=0;t<6;t++)if(n.mipmaps.length>0){r.__webglFramebuffer[t]=[];for(let i=0;i<n.mipmaps.length;i++)r.__webglFramebuffer[t][i]=e.createFramebuffer()}else r.__webglFramebuffer[t]=e.createFramebuffer()}else{if(n.mipmaps.length>0){r.__webglFramebuffer=[];for(let t=0;t<n.mipmaps.length;t++)r.__webglFramebuffer[t]=e.createFramebuffer()}else r.__webglFramebuffer=e.createFramebuffer();if(s)for(let t=0,n=a.length;t<n;t++){let n=f.get(a[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),h.memory.textures++)}if(t.samples>0&&tt(t)===!1){r.__webglMultisampledFramebuffer=e.createFramebuffer(),r.__webglColorRenderbuffer=[],d.bindFramebuffer(e.FRAMEBUFFER,r.__webglMultisampledFramebuffer);for(let n=0;n<a.length;n++){let i=a[n];r.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,r.__webglColorRenderbuffer[n]);let o=m.convert(i.format,i.colorSpace),s=m.convert(i.type),c=te(i.internalFormat,o,s,i.normalized,i.colorSpace,t.isXRRenderTarget===!0),l=et(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,l,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,r.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(r.__webglDepthRenderbuffer=e.createRenderbuffer(),Ce(r.__webglDepthRenderbuffer,t,!0)),d.bindFramebuffer(e.FRAMEBUFFER,null)}}if(o){d.bindTexture(e.TEXTURE_CUBE_MAP,i.__webglTexture),ge(e.TEXTURE_CUBE_MAP,n);for(let i=0;i<6;i++)if(n.mipmaps.length>0)for(let a=0;a<n.mipmaps.length;a++)Se(r.__webglFramebuffer[i][a],t,n,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+i,a);else Se(r.__webglFramebuffer[i],t,n,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+i,0);k(n)?A(e.TEXTURE_CUBE_MAP):n.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,n.mipmaps.length-1),d.unbindTexture()}else if(s){for(let n=0,i=a.length;n<i;n++){let i=a[n],o=f.get(i),s=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(s=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),d.bindTexture(s,o.__webglTexture),ge(s,i),Se(r.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0+n,s,0),k(i)&&A(s)}d.unbindTexture()}else{let a=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(a=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),d.bindTexture(a,i.__webglTexture),ge(a,n),n.mipmaps.length>0)for(let i=0;i<n.mipmaps.length;i++)Se(r.__webglFramebuffer[i],t,n,e.COLOR_ATTACHMENT0,a,i);else Se(r.__webglFramebuffer,t,n,e.COLOR_ATTACHMENT0,a,0);k(n)?A(a):n.mipmaps.length>0&&e.texParameteri(a,e.TEXTURE_MAX_LEVEL,n.mipmaps.length-1),d.unbindTexture()}t.depthBuffer&&Te(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let n=0,r=t.length;n<r;n++){let r=t[n];if(k(r)&&r.mipmapsAutoUpdate===!0){let t=ee(e),n=f.get(r).__webglTexture;d.bindTexture(t,n),A(t),d.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(tt(t)===!1){let n=t.textures,r=t.width,i=t.height,a=e.COLOR_BUFFER_BIT,o=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,s=f.get(t),c=n.length>1;if(c)for(let t=0;t<n.length;t++)d.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),d.bindFramebuffer(e.FRAMEBUFFER,s.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);d.bindFramebuffer(e.READ_FRAMEBUFFER,s.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?d.bindFramebuffer(e.DRAW_FRAMEBUFFER,s.__webglFramebuffer[0]):d.bindFramebuffer(e.DRAW_FRAMEBUFFER,s.__webglFramebuffer);for(let l=0;l<n.length;l++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(a|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(a|=e.STENCIL_BUFFER_BIT)),c){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,s.__webglColorRenderbuffer[l]);let t=f.get(n[l]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,r,i,0,0,r,i,a,e.NEAREST),_===!0&&(Ee.length=0,Ee.push(e.COLOR_ATTACHMENT0+l),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&Ee.push(o),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Ee))}if(d.bindFramebuffer(e.READ_FRAMEBUFFER,null),d.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),c)for(let t=0;t<n.length;t++){d.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,s.__webglColorRenderbuffer[t]);let r=f.get(n[t]).__webglTexture;d.bindFramebuffer(e.FRAMEBUFFER,s.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,r,0)}d.bindFramebuffer(e.DRAW_FRAMEBUFFER,s.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&_){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=Te,this.setupFrameBufferTexture=Se,this.useMultisampledRTT=tt,this.dispose=function(){for(let e of C){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?ae(t):ie(t))}C.clear(),b.clear()}}function v1(e,t){return{convert:function(n,r=``){let i,a=Cn.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var y1=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,b1=`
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

}`,x1=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new eu(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new hu({vertexShader:y1,fragmentShader:b1,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new _c(new ru(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},S1=class extends nn{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,d=null,f=null,p=null,m=null,g=typeof XRWebGLBinding<`u`,_=new x1,v={},y=t.getContextAttributes(),x=null,S=null,C=[],w=[],O=new B,k=null,A=null,ee=new ef;ee.viewport=new sr;let te=new ef;te.viewport=new sr;let ne=[ee,te],j=new lf,re=null,M=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=C[e];return t===void 0&&(t=new gi,C[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=C[e];return t===void 0&&(t=new gi,C[e]=t),t.getGripSpace()},this.getHand=function(e){let t=C[e];return t===void 0&&(t=new gi,C[e]=t),t.getHandSpace()};function N(e){let t=w.indexOf(e.inputSource);if(t===-1)return;let n=C[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function P(){r.removeEventListener(`select`,N),r.removeEventListener(`selectstart`,N),r.removeEventListener(`selectend`,N),r.removeEventListener(`squeeze`,N),r.removeEventListener(`squeezestart`,N),r.removeEventListener(`squeezeend`,N),r.removeEventListener(`end`,P),r.removeEventListener(`inputsourceschange`,ie);for(let e=0;e<C.length;e++){let t=w[e];t!==null&&(w[e]=null,C[e].disconnect(t))}re=null,M=null,_.reset();for(let e in v)delete v[e];if(e.setRenderTarget(x),p=null,f=null,d=null,r=null,S=null,ce.stop(),n.isPresenting=!1,e.setPixelRatio(k),e.setSize(O.width,O.height,!1),A!==null){let e=A.camera;e.fov=A.fov,e.zoom=A.zoom,e.updateProjectionMatrix(),A=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&R(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&R(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return f===null?p:f},this.getBinding=function(){return d===null&&g&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return m},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(x=e.getRenderTarget(),r.addEventListener(`select`,N),r.addEventListener(`selectstart`,N),r.addEventListener(`selectend`,N),r.addEventListener(`squeeze`,N),r.addEventListener(`squeezestart`,N),r.addEventListener(`squeezeend`,N),r.addEventListener(`end`,P),r.addEventListener(`inputsourceschange`,ie),y.xrCompatible!==!0&&await t.makeXRCompatible(),k=e.getPixelRatio(),e.getSize(O),g&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;y.depth&&(o=y.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=y.stencil?D:E,a=y.stencil?b:h);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};d=this.getBinding(),f=d.createProjectionLayer(s),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),S=new lr(f.textureWidth,f.textureHeight,{format:T,type:u,depthTexture:new Tl(f.textureWidth,f.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:y.stencil,colorSpace:e.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let n={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:i};p=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),S=new lr(p.framebufferWidth,p.framebufferHeight,{format:T,type:u,colorSpace:e.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ce.setContext(r),ce.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function ie(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=w.indexOf(n);r>=0&&(w[r]=null,C[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=w.indexOf(n);if(r===-1){for(let e=0;e<C.length;e++)if(e>=w.length){w.push(n),r=e;break}else if(w[e]===null){w[e]=n,r=e;break}if(r===-1)break}let i=C[r];i&&i.connect(n)}}function ae(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;_.texture!==null&&(_.depthNear>0&&(t=_.depthNear),_.depthFar>0&&(n=_.depthFar)),j.near=te.near=ee.near=t,j.far=te.far=ee.far=n,(re!==j.near||M!==j.far)&&(r.updateRenderState({depthNear:j.near,depthFar:j.far}),re=j.near,M=j.far),j.layers.mask=e.layers.mask|6,ee.layers.mask=j.layers.mask&-5,te.layers.mask=j.layers.mask&-3;let i=e.parent,a=j.cameras;ae(j,i);for(let e=0;e<a.length;e++)ae(a[e],i);j.projectionMatrix.copy(ee.projectionMatrix),j.projectionMatrixInverse.copy(ee.projectionMatrixInverse),A===null&&e.isPerspectiveCamera&&(A={camera:e,fov:e.fov,zoom:e.zoom}),oe(e,j,i)};function oe(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=sn*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return j},this.getFoveation=function(){if(f!==null||p!==null)return s},this.setFoveation=function(e){s=e,f!==null&&(f.fixedFoveation=e),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=e)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(j)},this.getCameraTexture=function(e){return v[e]};let se=null,ce=new Sf;ce.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),m=i,l!==null){let t=l.views;p!==null&&(e.setRenderTargetFramebuffer(S,p.framebuffer),e.setRenderTarget(S));let i=!1;t.length!==j.cameras.length&&(j.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(p!==null)a=p.getViewport(r);else{let t=d.getViewSubImage(f,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(S,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(S))}let o=ne[n];o===void 0&&(o=new ef,o.layers.enable(n),o.viewport=new sr,ne[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(j.matrix.copy(o.matrix),j.matrix.decompose(j.position,j.quaternion,j.scale)),i===!0&&j.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&g){d=n.getBinding();let e=d.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&_.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&g){e.state.unbindTexture(),d=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=v[n];e||(e=new eu,v[n]=e);let t=d.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<C.length;e++){let t=w[e],n=C[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}se&&se(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),m=null}),this.setAnimationLoop=function(e){se=e},this.dispose=function(){}}},C1=new U,w1=new H;w1.set(-1,0,0,0,1,0,0,0,1);function T1(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(C1.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(w1),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function i(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function a(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function o(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function s(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,du(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,c,l,u,d){c.isNodeMaterial?c.uniformsNeedUpdate=!1:c.isMeshBasicMaterial?r(e,c):c.isMeshLambertMaterial?(r(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshToonMaterial?(r(e,c),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,c)):c.isMeshPhongMaterial?(r(e,c),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshStandardMaterial?(r(e,c),o(e,c),c.isMeshPhysicalMaterial&&s(e,c,d)):c.isMeshMatcapMaterial?(r(e,c),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,c)):c.isMeshDepthMaterial?r(e,c):c.isMeshDistanceMaterial?(r(e,c),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,c)):c.isMeshNormalMaterial?r(e,c):c.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,c),c.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,c)):c.isPointsMaterial?i(e,c,l,u):c.isSpriteMaterial?a(e,c):c.isShadowMaterial?(e.color.value.copy(c.color),e.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}}}function E1(e,t,n,r){let i={},a={};function o(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)s(t[n],e,n,a);else s(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function s(t,n,r,i){if(l(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=f(i,!0);c(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else c(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function c(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function l(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)u(i[n],e,n)===!0&&(t=!0);return t}return u(i,r,a)}function u(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function d(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=f(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function f(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?R(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):R(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function p(t){let n=t.target;n.removeEventListener(`dispose`,p),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(d(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,p));let l=s.program;r.updateUBOMapping(n,l);let u=t.render.frame;a[n.id]!==u&&(o(n),a[n.id]=u)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var e0=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),t0=null;function n0(){return t0===null&&(t0=new il(e0,16,16,A,_),t0.name=`DFG_LUT`,t0.minFilter=s,t0.magFilter=s,t0.wrapS=n,t0.wrapT=n,t0.generateMipmaps=!1,t0.needsUpdate=!0),t0}var r0=class{constructor(e={}){let{canvas:t=St(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:d=`default`,failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:m=!1,outputBufferType:g=u}=e;this.isWebGLRenderer=!0;let x;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);x=n.getContextAttributes().alpha}else x=a;let S=g,C=new Set([te,ee,k]),w=new Set([u,h,p,b,v,y]),T=new Uint32Array(4),E=new Int32Array(4),D={textures:[],min:[],max:[],resolution:[],intensity:[]},O=null,A=null,ne=[],j=[],re=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let M=this,N=!1,P=null,ie=null,ae=null,oe=null;this._outputColorSpace=ft;let se=0,ce=0,le=null,ue=-1,de=null,fe=new sr,pe=new sr,me=null,he=new W(0),ge=0,_e=t.width,ve=t.height,ye=1,be=null,xe=null,Se=new sr(0,0,_e,ve),Ce=new sr(0,0,_e,ve),we=!1,Te=new bl,Ee=new Sl,et=!1,tt=!1,nt=new U,rt=new V,it=new sr,at={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ot=!1;function st(){return le===null?ye:1}let F=n;function ct(e,n){return t.getContext(e,n)}let lt,ut,I,dt,L,pt,mt,ht,gt,_t,yt,bt,xt,Ct,Tt,Et,tn,nn,rn,an,on,sn,cn;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:d,failIfMajorPerformanceCaveat:f};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r188`),t.addEventListener(`webglcontextlost`,dn,!1),t.addEventListener(`webglcontextrestored`,fn,!1),t.addEventListener(`webglcontextcreationerror`,pn,!1),F===null){let t=`webgl2`;if((F=ct(t,e))===null)throw ct(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}ln()}catch(e){throw t.removeEventListener(`webglcontextlost`,dn,!1),t.removeEventListener(`webglcontextrestored`,fn,!1),t.removeEventListener(`webglcontextcreationerror`,pn,!1),z(`WebGLRenderer: `+e.message),e}function ln(){lt=new im(F),lt.init(),on=new v1(F,lt),ut=new gp(F,lt,e,on),I=new g1(F,lt),ut.reversedDepthBuffer&&m&&I.buffers.depth.setReversed(!0),ie=F.createFramebuffer(),ae=F.createFramebuffer(),oe=F.createFramebuffer(),dt=new sm(F),L=new C_,pt=new _1(F,lt,I,L,ut,on,dt),mt=new rm(M),ht=new Cf(F),sn=new mp(F,ht),gt=new am(F,ht,dt,sn),_t=new lm(F,gt,ht,sn,dt),nn=new cm(F,ut,pt),Tt=new _p(L),yt=new S_(M,mt,lt,ut,sn,Tt),bt=new T1(M,L),xt=new e1,Ct=new s1(lt),tn=new pp(M,mt,I,_t,x,s),Et=new h1(M,_t,ut),cn=new E1(F,dt,ut,I),rn=new hp(F,lt,dt),an=new om(F,lt,dt),dt.programs=yt.programs,M.capabilities=ut,M.extensions=lt,M.properties=L,M.renderLists=xt,M.shadowMap=Et,M.state=I,M.info=dt}S!==1009&&(re=new dm(S,t.width,t.height,o,r,i));let un=new S1(M,F);this.xr=un,this.getContext=function(){return F},this.getContextAttributes=function(){return F.getContextAttributes()},this.forceContextLoss=function(){let e=lt.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=lt.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return ye},this.setPixelRatio=function(e){e!==void 0&&e!==ye&&(ye=e,this.setSize(_e,ve,!1))},this.getSize=function(e){return e.set(_e,ve)},this.setSize=function(e,n,r=!0){un.isPresenting?R(`WebGLRenderer: Can't change size while VR device is presenting.`):(_e=e,ve=n,t.width=Math.floor(e*ye),t.height=Math.floor(n*ye),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),re!==null&&re.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(_e*ye,ve*ye).floor()},this.setDrawingBufferSize=function(e,n,r){_e=e,ve=n,ye=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),re!==null&&re.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(S===1009)z(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){R(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}re.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(fe)},this.getViewport=function(e){return e.copy(Se)},this.setViewport=function(e,t,n,r){e.isVector4?Se.set(e.x,e.y,e.z,e.w):Se.set(e,t,n,r),I.viewport(fe.copy(Se).multiplyScalar(st()).round())},this.getScissor=function(e){return e.copy(Ce)},this.setScissor=function(e,t,n,r){e.isVector4?Ce.set(e.x,e.y,e.z,e.w):Ce.set(e,t,n,r),I.scissor(pe.copy(Ce).multiplyScalar(st()).round())},this.getScissorTest=function(){return we},this.setScissorTest=function(e){I.setScissorTest(we=e)},this.setOpaqueSort=function(e){be=e},this.setTransparentSort=function(e){xe=e},this.getClearColor=function(e){return e.copy(tn.getClearColor())},this.setClearColor=function(){tn.setClearColor(...arguments)},this.getClearAlpha=function(){return tn.getClearAlpha()},this.setClearAlpha=function(){tn.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(le!==null){let t=le.texture.format;e=C.has(t)}if(e){let e=le.texture.type,t=w.has(e),n=tn.getClearColor(),r=tn.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(T[0]=i,T[1]=a,T[2]=o,T[3]=r,F.clearBufferuiv(F.COLOR,0,T)):(E[0]=i,E[1]=a,E[2]=o,E[3]=r,F.clearBufferiv(F.COLOR,0,E))}else r|=F.COLOR_BUFFER_BIT}t&&(r|=F.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=F.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&F.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),P=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,dn,!1),t.removeEventListener(`webglcontextrestored`,fn,!1),t.removeEventListener(`webglcontextcreationerror`,pn,!1),re!==null&&re.dispose(),tn.dispose(),xt.dispose(),Ct.dispose(),pt.dispose(),L.dispose(),mt.dispose(),_t.dispose(),gt.dispose(),sn.dispose(),cn.dispose(),yt.dispose(),un.dispose(),un.removeEventListener(`sessionstart`,B),un.removeEventListener(`sessionend`,_n),vn.stop()};function dn(e){e.preventDefault(),wt(`WebGLRenderer: Context Lost.`),N=!0}function fn(){wt(`WebGLRenderer: Context Restored.`),N=!1;let e=dt.autoReset,t=Et.enabled,n=Et.autoUpdate,r=Et.needsUpdate,i=Et.type;ln(),dt.autoReset=e,Et.enabled=t,Et.autoUpdate=n,Et.needsUpdate=r,Et.type=i}function pn(e){z(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function mn(e){let t=e.target;t.removeEventListener(`dispose`,mn),function(e){(function(e){let t=L.get(e).programs;t!==void 0&&(t.forEach(function(e){yt.releaseProgram(e)}),e.isShaderMaterial||e.isNodeMaterial)&&yt.releaseShaderCache(e)})(e),L.remove(e)}(t)}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=at);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=nr(e,t,n,r,i);I.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=gt.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;sn.setup(i,r,s,n,c);let h,g=rn;if(c!==null&&(h=ht.get(c),(g=an).setIndex(h)),i.isMesh)r.wireframe===!0?(I.setLineWidth(r.wireframeLinewidth*st()),g.setMode(F.LINES)):g.setMode(F.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),I.setLineWidth(e*st()),i.isLineSegments?g.setMode(F.LINES):i.isLineLoop?g.setMode(F.LINE_LOOP):g.setMode(F.LINE_STRIP)}else i.isPoints?g.setMode(F.POINTS):i.isSprite&&g.setMode(F.TRIANGLES);if(i.isBatchedMesh){if(lt.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?ht.get(c).bytesPerElement:1,o=L.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(F,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function hn(e,t,n,r){P!==null&&e.isNodeMaterial&&P.setObject(r,e),et===!0&&Tt.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Tn(e,t,r),e.side=0,e.needsUpdate=!0,Tn(e,t,r),e.side=2):Tn(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),P!==null&&P.renderStart(e,t,n),A=Ct.get(n),A.init(t),j.push(A),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(A.pushLight(e),e.castShadow&&A.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(A.pushLight(e),e.castShadow&&A.pushShadow(e))}),A.setupLights(),P!==null&&P.updateLights(A.state.lightsArray),tt=this.localClippingEnabled,(et=Tt.init(this.clippingPlanes,tt))===!0&&Tt.setGlobalState(this.clippingPlanes,t),P!==null&&Et.render(A.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];hn(o,n,t,e),r.add(o)}else hn(i,n,t,e),r.add(i)}}),A=j.pop(),P!==null&&P.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=L.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}lt.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let gn=null;function B(){vn.stop()}function _n(){vn.start()}let vn=new Sf;vn.setAnimationLoop(function(e){gn&&gn(e)}),typeof self<`u`&&vn.setContext(self),this.setAnimationLoop=function(e){gn=e,un.setAnimationLoop(e),e===null?vn.stop():vn.start()},un.addEventListener(`sessionstart`,B),un.addEventListener(`sessionend`,_n),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){z(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(N===!0)return;P!==null&&P.renderStart(e,t);let n=un.enabled===!0&&un.isPresenting===!0,r=re!==null&&(le===null||n)&&re.begin(M,le);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),un.enabled===!0&&un.isPresenting===!0&&(re===null||re.isCompositing()===!1)&&(un.cameraAutoUpdate===!0&&un.updateCamera(t),t=un.getCamera()),e.isScene===!0&&e.onBeforeRender(M,e,t,le),A=Ct.get(e,j.length),A.init(t),A.state.textureUnits=pt.getTextureUnits(),j.push(A),nt.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?Ee.setFromArrayCamera(t):Te.setFromProjectionMatrix(nt,vt,t.reversedDepth),tt=this.localClippingEnabled,et=Tt.init(this.clippingPlanes,tt),O=xt.get(e,ne.length),O.init(),ne.push(O),this.info.render.frame++,un.enabled===!0&&un.isPresenting===!0){let e=M.xr.getDepthSensingMesh();e!==null&&yn(e,t,-1/0,M.sortObjects)}yn(e,t,0,M.sortObjects),O.finish(),P!==null&&P.updateLights(A.state.lightsArray),M.sortObjects===!0&&O.sort(be,xe),(ot=un.enabled===!1||un.isPresenting===!1||un.hasDepthSensing()===!1)&&tn.addToRenderList(O,e),this.info.autoReset===!0&&this.info.reset(),et===!0&&Tt.beginShadows();let i=A.state.shadowsArray;if(Et.render(i,e,t),et===!0&&Tt.endShadows(),(r&&re.hasRenderPass())===!1){let n=O.opaque,r=O.transmissive;if(A.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)bn(n,r,e,i[t]);ot&&tn.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];H(O,e,n,n.viewport)}}else r.length>0&&bn(n,r,e,t),ot&&tn.render(e),H(O,e,t)}le!==null&&ce===0&&(pt.updateMultisampleRenderTarget(le),pt.updateRenderTargetMipmap(le)),r&&re.end(M),e.isScene===!0&&e.onAfterRender(M,e,t),sn.resetDefaultState(),ue=-1,de=null,j.pop(),j.length>0?(A=j[j.length-1],pt.setTextureUnits(A.state.textureUnits),et===!0&&Tt.setGlobalState(M.clippingPlanes,A.state.camera)):A=null,ne.pop(),O=ne.length>0?ne[ne.length-1]:null,P!==null&&P.renderEnd()};function yn(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)A.pushLight(e),e.castShadow&&A.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?Ee:Te;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&it.setFromMatrixPosition(e.matrixWorld).applyMatrix4(nt);let i=_t.update(e),a=e.material;a.visible&&O.push(e,i,a,n,it.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?Ee:Te;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=_t.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),it.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),it.copy(e.boundingSphere.center)),it.applyMatrix4(e.matrixWorld).applyMatrix4(nt)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&O.push(e,i,c,n,it.z,s,t)}}else a.visible&&O.push(e,i,a,n,it.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)yn(i[e],t,n,r)}function H(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;A.setupLightsView(n),et===!0&&Tt.setGlobalState(M.clippingPlanes,n),r&&I.viewport(fe.copy(r)),i.length>0&&xn(i,t,n),a.length>0&&xn(a,t,n),o.length>0&&xn(o,t,n),I.buffers.depth.setTest(!0),I.buffers.depth.setMask(!0),I.buffers.color.setMask(!0),I.setPolygonOffset(!1)}function bn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(A.state.transmissionRenderTarget[r.id]===void 0){let e=lt.has(`EXT_color_buffer_half_float`)||lt.has(`EXT_color_buffer_float`);A.state.transmissionRenderTarget[r.id]=new lr(1,1,{generateMipmaps:!0,type:e?_:u,minFilter:l,samples:Math.max(4,ut.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Cn.workingColorSpace})}let a=A.state.transmissionRenderTarget[r.id],o=r.viewport||fe;a.setSize(o.z*M.transmissionResolutionScale,o.w*M.transmissionResolutionScale);let s=M.getRenderTarget(),c=M.getActiveCubeFace(),d=M.getActiveMipmapLevel();M.setRenderTarget(a),M.getClearColor(he),(ge=M.getClearAlpha())<1&&M.setClearColor(0xffffff,.5),M.clear(),ot&&tn.render(n);let f=M.toneMapping;M.toneMapping=0;let p=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),A.setupLightsView(r),et===!0&&Tt.setGlobalState(M.clippingPlanes,r),xn(e,n,r),pt.updateMultisampleRenderTarget(a),pt.updateRenderTargetMipmap(a),lt.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,Sn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(pt.updateMultisampleRenderTarget(a),pt.updateRenderTargetMipmap(a))}M.setRenderTarget(s,c,d),M.setClearColor(he,ge),p!==void 0&&(r.viewport=p),M.toneMapping=f}function xn(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&Sn(o,t,n,s,l,c)}}function Sn(e,t,n,r,i,a){P!==null&&i.isNodeMaterial&&P.setObject(e,i),e.onBeforeRender(M,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(M,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,M.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,M.renderBufferDirect(n,t,r,i,e,a),i.side=2):M.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(M,t,n,r,i,a)}function wn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Tn(e,t,n){t.isScene!==!0&&(t=at);let r=L.get(e),i=A.state.lights,a=A.state.shadowsArray,o=i.state.version,s=yt.getParameters(e,i.state,a,t,n,A.state.lightProbeGridArray),c=yt.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=mt.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,mn),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return tr(e,s),d}else s.uniforms=yt.getUniforms(e),P!==null&&e.isNodeMaterial&&P.build(e,n,s),e.onBeforeCompile(s,M),d=yt.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Tt.uniform),tr(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=wn(A.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function En(e,t,n,r,i){let a=L.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Tn(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function er(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=bg.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function tr(e,t){let n=L.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function nr(e,t,n,r,i){t.isScene!==!0&&(t=at),pt.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=le===null?M.outputColorSpace:le.isXRRenderTarget===!0?le.texture.colorSpace:Cn.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=mt.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(le===null||le.isXRRenderTarget===!0)&&(h=M.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=L.get(r),y=A.state.lights;if(et===!0&&(tt===!0||e!==de)){let t=e===de&&r.id===ue;Tt.setState(r,e,t)}let b=!1,x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Tt.numPlanes||v.numIntersection!==Tt.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===wn(A.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(x=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;(b===!0||x===!0)&&(S=x===!0?En(r,t,i,s,h):Tn(r,t,i),P&&r.isNodeMaterial&&P.onUpdateProgram(r,S,v));let C=!1,w=!1,T=!1,E=S.getUniforms(),O=v.uniforms;if(I.useProgram(S.program)&&(T=w=C=!0),r.id!==ue&&(ue=r.id,w=!0),C||de!==e){I.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),E.setValue(F,`projectionMatrix`,e.projectionMatrix),E.setValue(F,`viewMatrix`,e.matrixWorldInverse);let t=E.map.cameraPosition;t!==void 0&&t.setValue(F,rt.setFromMatrixPosition(e.matrixWorld)),ut.logarithmicDepthBuffer&&E.setValue(F,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&E.setValue(F,`isOrthographic`,e.isOrthographicCamera===!0),de!==e&&(de=e,T=w=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&E.setValue(F,`sunShadowMap`,y.state.sunShadowMap,pt),y.state.directionalShadowMap.length>0&&E.setValue(F,`directionalShadowMap`,y.state.directionalShadowMap,pt),y.state.spotShadowMap.length>0&&E.setValue(F,`spotShadowMap`,y.state.spotShadowMap,pt),y.state.pointShadowMap.length>0&&E.setValue(F,`pointShadowMap`,y.state.pointShadowMap,pt)),i.isSkinnedMesh){E.setOptional(F,i,`bindMatrix`),E.setOptional(F,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),E.setValue(F,`boneTexture`,e.boneTexture,pt))}i.isBatchedMesh&&(E.setOptional(F,i,`batchingTexture`),E.setValue(F,`batchingTexture`,i._matricesTexture,pt),E.setOptional(F,i,`batchingIdTexture`),E.setValue(F,`batchingIdTexture`,i._indirectTexture,pt),E.setOptional(F,i,`batchingColorTexture`),i._colorsTexture!==null&&E.setValue(F,`batchingColorTexture`,i._colorsTexture,pt));let k=n.morphAttributes;if((k.position!==void 0||k.normal!==void 0||k.color!==void 0)&&nn.update(i,n,S),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,E.setValue(F,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(O.envMapIntensity.value=t.environmentIntensity),O.dfgLUT!==void 0&&(O.dfgLUT.value=n0()),w){if(E.setValue(F,`toneMappingExposure`,M.toneMappingExposure),v.needsLights&&rr(O,T),a&&r.fog===!0&&bt.refreshFogUniforms(O,a),bt.refreshMaterialUniforms(O,r,ye,ve,A.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=D,t=0;for(let n of A.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,e.intensity[t]=n.intensity,t++);for(let n in e)e[n].length=t;O.probesSH.value=e.textures,O.probesMin.value=e.min,O.probesMax.value=e.max,O.probesResolution.value=e.resolution,O.probesIntensity.value=e.intensity}bg.upload(F,er(v),O,pt)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(bg.upload(F,er(v),O,pt),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&E.setValue(F,`center`,i.center),E.setValue(F,`modelViewMatrix`,i.modelViewMatrix),E.setValue(F,`normalMatrix`,i.normalMatrix),E.setValue(F,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];cn.update(n,S),cn.bind(n,S)}}return S}function rr(e,t){e.ambientLightColor.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}this.getActiveCubeFace=function(){return se},this.getActiveMipmapLevel=function(){return ce},this.getRenderTarget=function(){return le},this.setRenderTargetTextures=function(e,t,n){let r=L.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),L.get(e.texture).__webglTexture=t,L.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=L.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){le=e,se=t,ce=n;let r=null,i=!1,a=!1;if(e){let o=L.get(e);if(o.__useDefaultFramebuffer!==void 0){I.bindFramebuffer(F.FRAMEBUFFER,o.__webglFramebuffer),fe.copy(e.viewport),pe.copy(e.scissor),me=e.scissorTest,I.viewport(fe),I.scissor(pe),I.setScissorTest(me),ue=-1;return}if(o.__webglFramebuffer===void 0)pt.setupRenderTarget(e);else if(o.__hasExternalTextures)pt.rebindTextures(e,L.get(e.texture).__webglTexture,L.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&L.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);pt.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=L.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&pt.useMultisampledRTT(e)===!1?L.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,fe.copy(e.viewport),pe.copy(e.scissor),me=e.scissorTest}else fe.copy(Se).multiplyScalar(ye).round(),pe.copy(Ce).multiplyScalar(ye).round(),me=we;if(n!==0&&(r=ie),I.bindFramebuffer(F.FRAMEBUFFER,r)&&I.drawBuffers(e,r),I.viewport(fe),I.scissor(pe),I.setScissorTest(me),i){let r=L.get(e.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=L.get(e.textures[t]);F.framebufferTextureLayer(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=L.get(e.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,t.__webglTexture,n)}ue=-1};function ir(e){let t=L.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=ut.textureFormatReadable(e.format),t.__typeReadable=ut.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){z(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=L.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){let o=I.getBoundFramebuffer(F.READ_FRAMEBUFFER);I.bindFramebuffer(F.READ_FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+s);let u=ir(o);if(u.__formatReadable===!1){z(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){z(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&F.readPixels(t,n,r,i,on.convert(c),on.convert(l),a)}finally{I.bindFramebuffer(F.READ_FRAMEBUFFER,o)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=L.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){let o=I.getBoundFramebuffer(F.READ_FRAMEBUFFER);I.bindFramebuffer(F.READ_FRAMEBUFFER,c);let l=e.textures[s],u=l.format,d=l.type;e.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+s);let f=ir(l);if(f.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(f.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let p=F.createBuffer();F.bindBuffer(F.PIXEL_PACK_BUFFER,p),F.bufferData(F.PIXEL_PACK_BUFFER,a.byteLength,F.STREAM_READ),F.readPixels(t,n,r,i,on.convert(u),on.convert(d),0),F.bindBuffer(F.PIXEL_PACK_BUFFER,null),I.bindFramebuffer(F.READ_FRAMEBUFFER,o);let m=F.fenceSync(F.SYNC_GPU_COMMANDS_COMPLETE,0);return F.flush(),await en(F,m,4),F.bindBuffer(F.PIXEL_PACK_BUFFER,p),F.getBufferSubData(F.PIXEL_PACK_BUFFER,0,a),F.bindBuffer(F.PIXEL_PACK_BUFFER,null),F.deleteBuffer(p),F.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;pt.setTexture2D(e,0),I.activeTexture(F.TEXTURE0),F.copyTexSubImage2D(F.TEXTURE_2D,n,0,0,o,s,i,a),I.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(e.width*t),s=Math.floor(e.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=on.convert(t.format),_=on.convert(t.type),v;t.isData3DTexture?(pt.setTexture3D(t,0),v=F.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(pt.setTexture2DArray(t,0),v=F.TEXTURE_2D_ARRAY):(pt.setTexture2D(t,0),v=F.TEXTURE_2D),I.activeTexture(F.TEXTURE0),I.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,t.flipY),I.pixelStorei(F.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),I.pixelStorei(F.UNPACK_ALIGNMENT,t.unpackAlignment);let y=I.getParameter(F.UNPACK_ROW_LENGTH),b=I.getParameter(F.UNPACK_IMAGE_HEIGHT),x=I.getParameter(F.UNPACK_SKIP_PIXELS),S=I.getParameter(F.UNPACK_SKIP_ROWS),C=I.getParameter(F.UNPACK_SKIP_IMAGES);I.pixelStorei(F.UNPACK_ROW_LENGTH,h.width),I.pixelStorei(F.UNPACK_IMAGE_HEIGHT,h.height),I.pixelStorei(F.UNPACK_SKIP_PIXELS,l),I.pixelStorei(F.UNPACK_SKIP_ROWS,u),I.pixelStorei(F.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=L.get(e),r=L.get(t),h=L.get(n.__renderTarget),g=L.get(r.__renderTarget);I.bindFramebuffer(F.READ_FRAMEBUFFER,h.__webglFramebuffer),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,L.get(e).__webglTexture,i,d+n),F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,L.get(t).__webglTexture,a,m+n)),F.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,F.DEPTH_BUFFER_BIT,F.NEAREST);I.bindFramebuffer(F.READ_FRAMEBUFFER,null),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||L.has(e)){let n=L.get(e),r=L.get(t);I.bindFramebuffer(F.READ_FRAMEBUFFER,ae),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,oe);for(let e=0;e<c;e++)w?F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):F.framebufferTexture2D(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,n.__webglTexture,i),T?F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):F.framebufferTexture2D(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,r.__webglTexture,a),i===0?T?F.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):F.copyTexSubImage2D(v,a,f,p,l,u,o,s):F.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,F.COLOR_BUFFER_BIT,F.NEAREST);I.bindFramebuffer(F.READ_FRAMEBUFFER,null),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?F.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?F.compressedTexSubImage3D(v,a,f,p,m,h.width,h.height,c,g,h.data):F.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?F.texSubImage2D(F.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?F.compressedTexSubImage2D(F.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):F.texSubImage2D(F.TEXTURE_2D,a,f,p,o,s,g,_,h);I.pixelStorei(F.UNPACK_ROW_LENGTH,y),I.pixelStorei(F.UNPACK_IMAGE_HEIGHT,b),I.pixelStorei(F.UNPACK_SKIP_PIXELS,x),I.pixelStorei(F.UNPACK_SKIP_ROWS,S),I.pixelStorei(F.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&F.generateMipmap(v),I.unbindTexture()},this.initRenderTarget=function(e){L.get(e).__webglFramebuffer===void 0&&pt.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?pt.setTextureCube(e,0):e.isData3DTexture?pt.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?pt.setTexture2DArray(e,0):pt.setTexture2D(e,0),I.unbindTexture()},this.resetState=function(){se=0,ce=0,le=null,I.reset(),sn.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return vt}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Cn._getDrawingBufferColorSpace(e),t.unpackColorSpace=Cn._getUnpackColorSpace()}},i0={sensitivity:1,cameraMotion:`full`,masterVolume:.8,musicVolume:.5,effects:`high`},a0=`vermilion-line.settings`,o0=`vermilion-line.best`,s0=e=>{try{return window.localStorage.getItem(e)}catch{return null}},c0=(e,t)=>{try{window.localStorage.setItem(e,t)}catch{}},l0=(e,t,n=0,r=1)=>typeof e==`number`&&Number.isFinite(e)?Math.min(r,Math.max(n,e)):t;function u0(){let e={};try{let t=JSON.parse(s0(a0)??`{}`);typeof t==`object`&&t&&(e=t)}catch{}let t=window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches??!1,n=e.cameraMotion;return{sensitivity:l0(e.sensitivity,i0.sensitivity,.2,3),cameraMotion:n===`full`||n===`reduced`?n:t?`reduced`:`full`,masterVolume:l0(e.masterVolume,i0.masterVolume),musicVolume:l0(e.musicVolume,i0.musicVolume),effects:e.effects===`low`?`low`:`high`}}function d0(e){c0(a0,JSON.stringify(e))}function f0(){let e=Number(s0(o0));return Number.isFinite(e)&&e>0?e:null}function p0(e){c0(o0,String(e))}function m0(e){let t=Math.max(0,Math.floor(e*100)),n=Math.floor(t/6e3),r=t%6e3/100;return`${String(n).padStart(2,`0`)}:${r.toFixed(2).padStart(5,`0`)}`}var h0=(e=0,t=0,n=0)=>({x:e,y:t,z:n}),g0=e=>({x:e.x,y:e.y,z:e.z}),_0=(e,t)=>(e.x=t.x,e.y=t.y,e.z=t.z,e),v0=(e,t,n)=>e<t?t:e>n?n:e,y0=e=>v0(e,0,1),b0=(e,t,n)=>e+(t-e)*n,x0=(e,t,n,r)=>b0(e,t,1-Math.exp(-n*r)),S0=e=>e*e,C0=e=>1-(1-e)*(1-e),w0=e=>-(Math.cos(Math.PI*e)-1)/2,T0=e=>e*e*(3-2*e),E0=e=>({x:-Math.sin(e),z:-Math.cos(e)}),ev=e=>({x:Math.cos(e),z:-Math.sin(e)}),tv=e=>{let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}},nv=e=>440*2**((e-69)/12),rv=(e,t)=>{for(let n=0;n<e.length;n++)e[n]=t()*2-1},iv=(e,t)=>{let n=0,r=0,i=0,a=0,o=0,s=0,c=0;for(let l=0;l<e.length;l++){let u=t()*2-1;n=.99886*n+u*.0555179,r=.99332*r+u*.0750759,i=.969*i+u*.153852,a=.8665*a+u*.3104856,o=.55*o+u*.5329522,s=-.7616*s-u*.016898,e[l]=(n+r+i+a+o+s+c+u*.5362)*.11,c=u*.115926}},av=(e,t)=>{let n=0;for(let r=0;r<e.length;r++)n=(n+.02*(t()*2-1))/1.02,e[r]=n*3.5},ov=(e,t,n)=>{let r=0,i=0,a=1,o=0;for(let s=0;s<e.length;s++)o>=a&&(r=i,i=t()**2.2,a=Math.floor(n*(.002+t()*.009)),o=0),e[s]=r+(i-r)*(o/a),o++};function sv(e,t,n,r){let i=e.sampleRate,a=Math.floor(i*t),o=Math.floor(i*.05),s=new Float32Array(a+o);n(s,r,i);let c=e.createBuffer(1,a,i),l=c.getChannelData(0);l.set(s.subarray(0,a));for(let e=0;e<o;e++){let t=e/o;l[e]=s[e]*Math.sin(t*Math.PI/2)+s[a+e]*Math.cos(t*Math.PI/2)}return c}var cv=new WeakMap;function lv(e){let t=cv.get(e);if(t)return t;let n=tv(24301),r={white:sv(e,2,rv,n),pink:sv(e,3,iv,n),brown:sv(e,4,av,n),grit:sv(e,2,ov,n)};return cv.set(e,r),r}function uv(e,t){let n=e.sampleRate,r=Math.floor(n*t),i=Math.floor(n*.014),a=e.createBuffer(2,r,n),o=tv(31249);for(let e=0;e<2;e++){let t=a.getChannelData(e),n=0;for(let e=i;e<r;e++){let a=(e-i)/(r-i);n+=(.65-.5*a)*(o()*2-1-n),t[e]=n*(1-a)**3}}return a}function dv(e=.72,t=.97){let n=2049,r=new Float32Array(n),i=t-e;for(let t=0;t<n;t++){let n=t/2048*2-1,a=Math.abs(n),o=a<=e?a:e+i*Math.tanh((a-e)/i);r[t]=Math.sign(n)*o}return r}var fv=class{param;time;value;constructor(e,t,n){this.param=e,this.time=n,this.value=t,e.value=t}to(e,t,n=this.time){Math.abs(e-this.value)>Math.abs(this.value)*.008+1e-4&&(this.value=e,this.param.setTargetAtTime(e,t,n))}},pv=(e,t)=>{e.connect(t)},mv=class{ctx;nodes=[];sources=[];constructor(e){this.ctx=e}gain(e,t){let n=this.ctx.createGain();return n.gain.value=e,pv(n,t),this.nodes.push(n),n}filter(e,t,n,r){let i=this.ctx.createBiquadFilter();return i.type=e,i.frequency.value=t,i.Q.value=n,i.connect(r),this.nodes.push(i),i}pan(e,t){let n=this.ctx.createStereoPanner();return n.pan.value=e,n.connect(t),this.nodes.push(n),n}noise(e,t,n=0,r=1){let i=this.ctx.createBufferSource();return i.buffer=e,i.loop=!0,i.playbackRate.value=r,pv(i,t),i.start(0,n%e.duration),this.sources.push(i),i}oscillator(e,t,n){let r=this.ctx.createOscillator();return r.type=e,r.frequency.value=t,pv(r,n),r.start(0),this.sources.push(r),r}dispose(){for(let e of this.sources){try{e.stop()}catch{}e.disconnect()}for(let e of this.nodes)e.disconnect();this.sources.length=0,this.nodes.length=0}},hv=class{rig;windLevel;windCutoff;whistleLevel;whistlePitch;slideLevel;slideTone;slideGrain;wallLevel;wallTone;wallPan;wallSide=1;zipLevel;zipPitch;zipOvertone;zipCutoff;zipHiss;zipWheel;constructor(e,t,n){let r=new mv(e);this.rig=r;let i=r.gain(0,n),a=r.gain(1,i);r.oscillator(`sine`,.37,r.gain(.16,a.gain)),r.oscillator(`sine`,1.13,r.gain(.09,a.gain));let o=r.filter(`lowpass`,420,.5,a),s=r.filter(`highpass`,90,.5,o);r.noise(t.pink,r.pan(-.55,s),.2),r.noise(t.pink,r.pan(.55,s),1.7,1.06),this.windLevel=new fv(i.gain,0,.12),this.windCutoff=new fv(o.frequency,420,.18);let c=r.gain(0,n),l=r.filter(`bandpass`,1500,7,c);r.noise(t.white,l,.6),this.whistleLevel=new fv(c.gain,0,.14),this.whistlePitch=new fv(l.frequency,1500,.2);let u=r.gain(0,n),d=r.gain(.28,u),f=r.filter(`bandpass`,2e3,.7,d);r.noise(t.white,f,.9),this.slideGrain=new fv(r.noise(t.grit,r.gain(1.35,d.gain),.1).playbackRate,1,.1),r.noise(t.brown,r.filter(`lowpass`,240,.7,r.gain(.85,u)),2.2),this.slideLevel=new fv(u.gain,0,.045),this.slideTone=new fv(f.frequency,2e3,.08),this.wallPan=r.pan(.6,n);let p=r.gain(0,this.wallPan),m=r.gain(.55,p),h=r.filter(`bandpass`,1e3,.7,m);r.noise(t.pink,h,1.1,1.1),r.noise(t.grit,r.gain(.75,m.gain),1.3,.8),this.wallLevel=new fv(p.gain,0,.05),this.wallTone=new fv(h.frequency,1e3,.1);let g=r.gain(0,n),_=r.gain(.8,g),v=r.filter(`lowpass`,1400,1.2,_);this.zipPitch=new fv(r.oscillator(`sawtooth`,200,r.gain(.22,v)).frequency,200,.06),this.zipOvertone=new fv(r.oscillator(`triangle`,402,r.gain(.24,v)).frequency,402,.06),this.zipWheel=new fv(r.oscillator(`sine`,22,r.gain(.2,_.gain)).frequency,22,.1);let y=r.filter(`bandpass`,3200,2.6,r.gain(.5,g));r.noise(t.white,y,1.4),this.zipLevel=new fv(g.gain,0,.06),this.zipCutoff=new fv(v.frequency,1400,.08),this.zipHiss=new fv(y.frequency,3200,.08)}setWallSide(e,t){e!==this.wallSide&&(this.wallSide=e,this.wallPan.pan.setTargetAtTime(e*.6,t,.02))}update(e,t){let{speed:n,fallSpeed:r,state:i,paused:a}=e,o=+!a,s=y0((n-4)/6.5),c=y0((n-10.5)/8.5),l=y0((r-9)/24),u=i===`air`?l:0,d=.15*s**1.6+.08*c+.62*u**1.15;this.windLevel.to(o*d,t,a?.05:.12),this.windCutoff.to(420+850*s+700*c+2300*u,t),this.whistleLevel.to(o*.075*u*u,t),this.whistlePitch.to(1500+1300*u,t);let f=i===`slide`&&n>.6,p=y0(n/10);this.slideLevel.to(f?o*(.028+.084*p):0,t,f&&!a?.035:.08),this.slideTone.to(950+95*n,t),this.slideGrain.to(.65+.7*p,t);let m=i===`wallrun`;this.wallLevel.to(m?o*(.17+.17*s):0,t,m&&!a?.06:.07),this.wallTone.to(800+60*n,t);let h=i===`zipline`,g=y0((n-8)/11),_=70+n*17;this.zipLevel.to(h?o*(.105+.072*g):0,t,h&&!a?.07:.08),this.zipPitch.to(_,t),this.zipOvertone.to(_*2.01,t),this.zipCutoff.to(700+n*95,t),this.zipHiss.to(1600+n*190,t),this.zipWheel.to(6+n*1.7,t)}dispose(){this.rig.dispose()}},gv=class{rig;kit;nextBird=4;nextSwell=11;constructor(e,t,n,r){let i=new mv(e);this.rig=i,this.kit=r;let a=i.gain(.058,n),o=i.filter(`lowpass`,360,.4,a);i.noise(t.brown,i.pan(-.7,o),.3),i.noise(t.brown,i.pan(.7,o),2.6,.93),i.oscillator(`sine`,.061,i.gain(.018,a.gain));let s=i.gain(.019,n),c=i.filter(`bandpass`,750,.45,s);i.noise(t.pink,i.pan(-.5,c),.8,.9),i.noise(t.pink,i.pan(.5,c),2.1,.95),i.oscillator(`sine`,.043,i.gain(.008,s.gain))}update(e,t){e>=this.nextBird&&(this.nextBird=e+9+this.kit.random()*13,t||this.bird(e+.05)),e>=this.nextSwell&&(this.nextSwell=e+20+this.kit.random()*26,t||this.swell(e+.05))}dispose(){this.rig.dispose()}bird(e){let t=this.kit,n=t.voice(1,e,{pan:t.random()*1.6-.8,wet:.6});if(!n)return;let r=2+Math.floor(t.random()*3),i=3100*t.vary(.2);for(let a=0;a<r;a++){let r=e+a*(.11+t.random()*.05),o=n.gain(0);o.gain.setValueAtTime(0,r),o.gain.linearRampToValueAtTime(.0095,r+.012),o.gain.exponentialRampToValueAtTime(1e-4,r+.075);let s=n.oscillator(`sine`,i,r,r+.09,o);s.frequency.setValueAtTime(i,r),s.frequency.exponentialRampToValueAtTime(i*(1.18+t.random()*.14),r+.075)}}swell(e){let t=this.kit,n=t.random()<.5?-1:1,r=t.voice(0,e,{wet:.4});if(!r)return;let i=5+t.random()*3,a=r.pan(n*.7);a.pan.setValueAtTime(n*.7,e),a.pan.linearRampToValueAtTime(-n*.5,e+i);let o=r.gain(0,a);o.gain.setValueAtTime(0,e),o.gain.linearRampToValueAtTime(.034,e+i*.45),o.gain.linearRampToValueAtTime(0,e+i);let s=r.filter(`lowpass`,420,.6,o);s.frequency.setValueAtTime(260,e),s.frequency.linearRampToValueAtTime(640,e+i*.5),s.frequency.linearRampToValueAtTime(300,e+i),r.noise(t.noise.pink,e,i,s,.8)}},_v=.4,vv=.607,yv=1.26,bv=.75,xv=e=>{let t=Math.min(1,Math.max(0,e));return t*t};function Sv(e,t,n){let r=[],i=e=>(r.push(e),e),a=(t,n)=>{let r=i(e.createGain());return r.gain.value=t,r.connect(n),r},o=a(xv(t),e.destination),s=i(e.createWaveShaper());s.curve=dv(),s.connect(o);let c=a(vv/_v*yv,s),l=i(e.createDynamicsCompressor());l.threshold.value=-10,l.knee.value=6,l.ratio.value=12,l.attack.value=.003,l.release.value=.2,l.connect(c);let u=a(_v,l),d=a(1,u),f=a(1,u),p=a(1,f),m=a(1,u),h=a(1,m),g=a(1,u),_=i(e.createBiquadFilter());_.type=`lowpass`,_.frequency.value=18e3,_.Q.value=.4,_.connect(g);let v=a(1,_),y=a(xv(n)*bv,v),b=a(1,y),x=i(e.createConvolver());x.buffer=uv(e,1.7);let S=a(.9,u);x.connect(S);let C=a(1,x),w=a(xv(n)*bv,x),T=a(1,w),E=a(1,T);return{sfx:d,loops:p,ambience:h,music:b,sfxReverb:C,musicReverb:E,setVolumes(e,t,n){o.gain.setTargetAtTime(xv(e),n,.03),y.gain.setTargetAtTime(xv(t)*bv,n,.03),w.gain.setTargetAtTime(xv(t)*bv,n,.03)},setPaused(e,t){f.gain.setTargetAtTime(+!e,t,e?.05:.08),m.gain.setTargetAtTime(e?.6:1,t,.3),_.frequency.setTargetAtTime(e?2600:18e3,t,.25),g.gain.setTargetAtTime(e?.6:1,t,.3),T.gain.setTargetAtTime(e?.35:1,t,.3)},duckMusic(e,t,n){for(let r of[v,E])r.gain.cancelScheduledValues(t),r.gain.setTargetAtTime(e,t,.07),r.gain.setTargetAtTime(1,t+n,.55)},dispose(){for(let e of r)e.disconnect()}}}var Cv=class{ctx;noise;random;outputs;limit;voices=[];constructor(e,t,n,r=24,i=Math.random){this.ctx=e,this.noise=t,this.outputs=n,this.limit=r,this.random=i}get active(){return this.voices.length}vary(e){return 1+(this.random()*2-1)*e}voice(e,t,n={}){if(this.prune(t),this.voices.length>=this.limit){let n=0;for(let e=1;e<this.voices.length;e++)this.voices[e].priority<this.voices[n].priority&&(n=e);if(this.voices[n].priority>e)return null;this.voices[n].kill(t),this.voices.splice(n,1)}let r=new wv(this,e,t,this.outputs,n);return this.voices.push(r),r}stopAll(e){for(let t of this.voices)t.kill(e);this.voices.length=0}forget(e){let t=this.voices.indexOf(e);t>=0&&this.voices.splice(t,1)}prune(e){for(let t=this.voices.length-1;t>=0;t--)this.voices[t].end<e&&this.voices.splice(t,1)}},wv=class{kit;priority;input;end;nodes=[];sources=[];playing=0;constructor(e,t,n,r,i){this.kit=e,this.priority=t,this.end=n;let a=e.ctx;this.input=a.createGain(),this.input.gain.value=i.level??1,this.nodes.push(this.input);let o=this.input;if(i.pan){let e=this.pan(i.pan,r.dry);this.input.connect(e),o=e}else this.input.connect(r.dry);i.wet&&o.connect(this.gain(i.wet,r.reverb))}gain(e,t=this.input){let n=this.kit.ctx.createGain();return n.gain.value=e,n.connect(t),this.nodes.push(n),n}filter(e,t,n,r=this.input){let i=this.kit.ctx.createBiquadFilter();return i.type=e,i.frequency.value=t,i.Q.value=n,i.connect(r),this.nodes.push(i),i}pan(e,t=this.input){let n=this.kit.ctx.createStereoPanner();return n.pan.value=e,n.connect(t),this.nodes.push(n),n}oscillator(e,t,n,r,i){let a=this.kit.ctx.createOscillator();return a.type=e,a.frequency.value=t,a.connect(i),a.start(n),this.track(a,r),a}noise(e,t,n,r,i=1){let a=this.kit.ctx.createBufferSource();return a.buffer=e,a.loop=!0,a.playbackRate.value=i,a.connect(r),a.start(t,this.kit.random()*(e.duration-.05)),this.track(a,t+n),a}kill(e){this.input.gain.cancelScheduledValues(e),this.input.gain.setTargetAtTime(0,e,.008);for(let t of this.sources)t.stop(e+.05);this.end=Math.min(this.end,e+.05)}track(e,t){e.stop(t),this.end=Math.max(this.end,t),this.sources.push(e),this.playing++,e.onended=()=>{--this.playing===0&&this.release()}}release(){for(let e of this.sources)e.disconnect();for(let e of this.nodes)e.disconnect();this.kit.forget(this)}},Tv=.15625,Ev=32,ey=[{root:38,pad:[54,57,61,64],pluck:[74,76,78,81,85,86]},{root:35,pad:[54,57,62,64],pluck:[71,74,76,78,81,83]},{root:43,pad:[59,62,66,69],pluck:[71,74,78,81,83,86]},{root:45,pad:[59,62,64,67],pluck:[74,76,79,81,83,86]},{root:42,pad:[57,62,64,69],pluck:[74,76,78,81,86,88]},{root:43,pad:[57,59,62,66],pluck:[74,78,81,83,86,90]},{root:40,pad:[55,59,62,66],pluck:[71,74,76,79,83,86]},{root:45,pad:[55,59,62,64],pluck:[69,74,76,79,81,85]}],ty=[0,2,3,4,6,7,8,10,11,12,14],ny=class{ctx;kit;wave;echoIn;nodes=[];step=0;nextTime=-1;motif=[];motifChord=-1;constructor(e,t,n,r){this.ctx=e,this.kit=new Cv(e,t,{dry:n,reverb:r},48,tv(49374));let i=[0,1,.34,.16,.07,.045,.02,.012];this.wave=e.createPeriodicWave(new Float32Array(i.length),new Float32Array(i));let a=e.createGain(),o=e.createDelay(1.5);o.delayTime.value=Tv*3;let s=e.createBiquadFilter();s.type=`lowpass`,s.frequency.value=2300;let c=e.createGain();c.gain.value=.36;let l=e.createGain();l.gain.value=.42,a.connect(o),o.connect(s),s.connect(c),c.connect(o),s.connect(l),l.connect(n),l.connect(r),this.echoIn=a,this.nodes.push(a,o,s,c,l)}schedule(e,t,n){if(this.nextTime<0)this.nextTime=e+.1;else if(this.nextTime<e){let t=Math.ceil((e-this.nextTime)/Tv);this.step+=t,this.nextTime+=t*Tv,this.motifChord=-1}for(;this.nextTime<e+t;)this.playStep(this.step,this.nextTime,n),this.step++,this.nextTime+=Tv}dispose(){this.kit.stopAll(this.ctx.currentTime);for(let e of this.nodes)e.disconnect()}playStep(e,t,n){let r=Math.floor(e/Ev),i=ey[r%ey.length],a=Math.floor(r/ey.length),o=e%Ev,s=e%16;o===0?(this.pad(i,t,n),this.writeMotif(r,i,n)):this.motifChord!==r&&this.writeMotif(r,i,n);for(let e of this.motif)e.step===o&&this.pluck(e.note,t,e.accent*(.85+.3*n));a%3==2&&r%ey.length<2||(s===0||s===8?this.thump(t,.048+.04*n):(s===4||s===12)&&n>.45&&this.thump(t,.048*n)),s%4==2?this.shaker(t,.012+.026*n):s%2==1&&n>.7&&this.shaker(t,.015*n),s===0?this.bass(i.root,t,.052,Tv*13):n>.55&&s%2==0&&s!==14&&this.bass(i.root+(s===8?12:0),t,.034*n,Tv*1.4)}writeMotif(e,t,n){this.motifChord=e,this.motif=[];let r=tv(37120+e*31);if(e%ey.length===0&&Math.floor(e/ey.length)%2==1||r()<.14)return;let i=3+Math.floor(r()*2)+ +(n>.6),a=[...ty],o=[],s=Math.floor(r()*t.pluck.length);for(let e=0;e<i;e++)o.push({step:a.splice(Math.floor(r()*a.length),1)[0],note:0,accent:.6+r()*.4});o.sort((e,t)=>e.step-t.step);let c=t.pluck.length-1;for(let e of o){e.note=t.pluck[s];let n=s+(r()<.5?-1:1)*(r()<.65?1:2);n<0&&(n=-n),n>c&&(n=2*c-n),s=n}this.motif.push(...o);for(let e of o){if(r()<.3)continue;let n=r()<.25?t.pluck[Math.floor(r()*t.pluck.length)]:e.note;this.motif.push({step:e.step+16,note:n,accent:e.accent*.75})}}pad(e,t,n){let r=this.kit.voice(5,t,{wet:.55});if(!r)return;let i=Ev*Tv,a=r.gain(0);a.gain.setValueAtTime(0,t),a.gain.linearRampToValueAtTime(1,t+1.3),a.gain.setTargetAtTime(0,t+i,.7);let o=1600+1900*n,s=r.filter(`lowpass`,o,.4,a);s.frequency.setValueAtTime(o*.72,t),s.frequency.linearRampToValueAtTime(o,t+i*.6);let c=t+i+3;e.pad.forEach((e,n)=>{let i=r.pan((n%2==0?-1:1)*(.3+.12*n),s);for(let n of[-5,6]){let a=r.oscillator(`sine`,nv(e),t,c,r.gain(.029,i));a.setPeriodicWave(this.wave),a.detune.value=n}});let l=r.gain(.0105+.004*n,a);e.pad.slice(1).forEach((e,n)=>{let i=r.oscillator(`sine`,nv(e+12),t,c,r.pan((n-1)*.75,l));i.detune.value=4-n*4});let u=r.gain(.011,a);r.noise(this.kit.noise.pink,t,8,r.filter(`highpass`,5200,.5,u))}pluck(e,t,n){let r=this.kit.voice(3,t,{pan:(this.kit.random()-.5)*1.1,wet:.45});r&&(r.input.connect(r.gain(.55,this.echoIn)),this.ping(r,nv(e),t,.14*n,.7,`triangle`),this.ping(r,nv(e)*2,t,.03*n,.25,`sine`))}ping(e,t,n,r,i,a){let o=e.gain(0);o.gain.setValueAtTime(0,n),o.gain.linearRampToValueAtTime(r,n+.006),o.gain.exponentialRampToValueAtTime(1e-4,n+i),e.oscillator(a,t,n,n+i+.02,o)}thump(e,t){let n=this.kit.voice(2,e);if(!n)return;let r=n.gain(0);r.gain.setValueAtTime(0,e),r.gain.linearRampToValueAtTime(t,e+.008),r.gain.exponentialRampToValueAtTime(1e-4,e+.24);let i=n.oscillator(`sine`,92,e,e+.26,r);i.frequency.setValueAtTime(92,e),i.frequency.exponentialRampToValueAtTime(46,e+.12)}shaker(e,t){let n=this.kit.voice(1,e,{pan:.25,wet:.2});if(!n)return;let r=n.gain(0);r.gain.setValueAtTime(0,e),r.gain.linearRampToValueAtTime(t,e+.008),r.gain.exponentialRampToValueAtTime(1e-4,e+.06),n.noise(this.kit.noise.white,e,.07,n.filter(`highpass`,7200,.7,r))}bass(e,t,n,r){let i=this.kit.voice(4,t,{wet:.06});if(!i)return;let a=i.gain(0);a.gain.setValueAtTime(0,t),a.gain.linearRampToValueAtTime(n,t+.02),a.gain.setTargetAtTime(0,t+r*.55,r*.2);let o=i.filter(`lowpass`,420,.5,a);i.oscillator(`sine`,nv(e),t,t+r+.3,a),i.oscillator(`triangle`,nv(e+12),t,t+r+.3,o)}},ry={step:1.12,jump:2.3,springboard:1.6,softLand:2.6,mediumLand:2.2,hardLand:1.7,roll:1.9,slide:2.2,wall:2.4,vault:1.5,mantle:1.9,zip:1,zipRelease:1.3,bonk:1.6,fall:1,respawn:.85,checkpoint:1.25,finish:1.4,ui:1};function iy(e,t){let{at:n,gain:r,attack:i=.002,decay:a,into:o}=t,s=e.gain(0,o);return s.gain.setValueAtTime(0,n),s.gain.linearRampToValueAtTime(r,n+i),s.gain.exponentialRampToValueAtTime(1e-4,n+i+a),s}function K(e,t){let n=(t.attack??.002)+t.decay,r=e.filter(t.type,t.freq,t.q??.8,iy(e,t));t.to!==void 0&&(r.frequency.setValueAtTime(t.freq,t.at),r.frequency.exponentialRampToValueAtTime(t.to,t.at+n)),e.noise(t.buffer??e.kit.noise.white,t.at,n+.01,r)}function ay(e,t){let n=(t.attack??.002)+t.decay,r=e.oscillator(t.wave??`sine`,t.freq,t.at,t.at+n+.01,iy(e,t));t.to!==void 0&&(r.frequency.setValueAtTime(t.freq,t.at),r.frequency.exponentialRampToValueAtTime(t.to,t.at+n))}function oy(e,t,n,r,i=820,a=2100){let{kit:o}=e,s=n*o.vary(.3),c=r*o.vary(.2),l=o.vary(.14);K(e,{at:t,type:`bandpass`,freq:i*l,q:3,gain:s,attack:.025,decay:c}),K(e,{at:t,type:`bandpass`,freq:a*l*o.vary(.08),q:4,gain:s*.55,attack:.018,decay:c*.75})}function sy(e,t,n,r){K(e,{at:t,type:`lowpass`,freq:2400,q:.7,gain:n,decay:.05,into:r}),K(e,{at:t,type:`highpass`,freq:3800,q:.7,gain:n*.25,decay:.018,into:r}),ay(e,{at:t,freq:170,to:95,gain:n*.7,decay:.075,into:r})}function cy(e,t,n,r,i,a){let o=y0((n-3)/7.5),s=(.55+.45*o)*e.vary(.16),c=(r<0?.92:1.08)*e.vary(.07),l=.85+.3*o,u=e.voice(1,t,{pan:i===`wall`?a*.55:r*.16,wet:i===`metal`?.1:.035,level:ry.step});u&&(i===`metal`?(ay(u,{at:t,freq:150*c,to:78,gain:.15*s,decay:.07}),(r<0?[318,547,911,1389]:[352,604,1003,1512]).forEach((e,n)=>{ay(u,{at:t,freq:e*c,gain:(.06-n*.011)*s,attack:.001,decay:.16-n*.025})}),K(u,{at:t,type:`bandpass`,freq:2700*c*l,q:2.2,gain:.17*s,decay:.022})):i===`wall`?(K(u,{at:t,type:`bandpass`,freq:1250*c*l,q:.9,gain:.3*s,attack:.005,decay:.075}),K(u,{at:t+.012,type:`highpass`,freq:3200,gain:.05*s,attack:.008,decay:.05}),ay(u,{at:t,freq:210*c,to:120,gain:.1*s,decay:.045})):(ay(u,{at:t,freq:135*c,to:55,gain:.2*s,decay:.07}),K(u,{at:t,type:`bandpass`,freq:1800*c*l*e.vary(.18),q:1.1*e.vary(.3),gain:.4*s,decay:.045*e.vary(.3)}),K(u,{at:t+.006,type:`lowpass`,freq:850*c,gain:.26*s,decay:.055,buffer:e.noise.pink}),K(u,{at:t,type:`highpass`,freq:4800,gain:.07*s*l*e.vary(.5),decay:.022}),e.random()<.3&&K(u,{at:t+.02,type:`bandpass`,freq:3e3*e.vary(.3),q:1.4,gain:.14*s,attack:.006,decay:.04,buffer:e.noise.grit})))}function ly(e,t,n,r){let i=e.voice(3,t,{pan:n===`wall`?r*.45:0,wet:.08,level:n===`springboard`?ry.springboard:ry.jump});if(!i)return;let a=e.noise.pink;if(n===`wall`)sy(i,t,.45),K(i,{at:t+.02,type:`bandpass`,freq:480*e.vary(.1),to:2300,q:1.1,gain:.55,attack:.07,decay:.3,buffer:a}),K(i,{at:t+.02,type:`highpass`,freq:2500,gain:.05,attack:.08,decay:.22}),oy(i,t+.01,.15,.13,900,2400);else if(n===`springboard`)ay(i,{at:t,freq:120,to:58,gain:.45,decay:.16}),ay(i,{at:t,freq:262,to:190,gain:.14,decay:.2,wave:`triangle`}),K(i,{at:t,type:`bandpass`,freq:2100,q:2,gain:.2,decay:.05}),K(i,{at:t+.02,type:`bandpass`,freq:520,to:3100,q:1,gain:.6,attack:.14,decay:.42,buffer:a}),ay(i,{at:t+.02,freq:nv(69),to:nv(81),gain:.07,attack:.05,decay:.3}),oy(i,t+.02,.2,.18,760,1900);else{let r=n===`coyote`?.75:1,o=n===`zip`;o?(ay(i,{at:t,freq:2350,gain:.09,decay:.05}),K(i,{at:t,type:`highpass`,freq:4e3,gain:.12,decay:.02})):(ay(i,{at:t,freq:112*e.vary(.08),to:68,gain:.2*r,decay:.06}),K(i,{at:t,type:`lowpass`,freq:900,gain:.18*r,decay:.04})),K(i,{at:t+.012,type:`bandpass`,freq:520*e.vary(.12),to:o?2100:1500,q:1,gain:(o?.5:.36)*r,attack:.055,decay:o?.3:.2,buffer:a}),oy(i,t+.015,.12*r,.11),n===`slide`&&K(i,{at:t,type:`bandpass`,freq:2600,q:1,gain:.2,attack:.004,decay:.09})}}function uy(e,t,n,r){let i=y0((n-4)/16),a={soft:ry.softLand,medium:ry.mediumLand,hard:ry.hardLand,roll:ry.roll},o=e.voice(3,t,{wet:r===`hard`?.14:.05,level:a[r]});if(!o)return;let s=e.noise.pink;if(r===`roll`){K(o,{at:t,type:`bandpass`,freq:750,to:1900,q:.8,gain:.34,attack:.16,decay:.34,buffer:s});for(let[n,r,i]of[[0,1,112],[.13,.72,92],[.29,.55,126]])ay(o,{at:t+n,freq:i*e.vary(.06),to:46,gain:.42*r,decay:.1}),K(o,{at:t+n,type:`lowpass`,freq:1100,gain:.3*r,decay:.07,buffer:s}),K(o,{at:t+n,type:`bandpass`,freq:450*e.vary(.15),q:1,gain:.4*r,decay:.075}),K(o,{at:t+n+.01,type:`bandpass`,freq:2500*e.vary(.2),q:1.2,gain:.11*r,decay:.05});ay(o,{at:t+.3,freq:nv(74),to:nv(81),gain:.05,attack:.04,decay:.2})}else if(r===`hard`){ay(o,{at:t,freq:92,to:32,gain:.66,decay:.3}),ay(o,{at:t,freq:205,to:82,gain:.45,decay:.13,wave:`triangle`}),K(o,{at:t,type:`lowpass`,freq:900,gain:.7,decay:.2}),K(o,{at:t,type:`bandpass`,freq:460,q:1.1,gain:.85,decay:.13}),K(o,{at:t,type:`bandpass`,freq:1500,q:.9,gain:.7,decay:.08});for(let n=0;n<4;n++)K(o,{at:t+.02+n*.028*e.vary(.3),type:`highpass`,freq:3e3+n*600,gain:.09-n*.017,decay:.022});K(o,{at:t+.04,type:`bandpass`,freq:900,q:.8,gain:.16,attack:.03,decay:.28,buffer:s}),oy(o,t+.05,.34,.24,540,1250)}else{let n=+(r===`medium`),a=(.42+.58*i+.12*n)*e.vary(.1);ay(o,{at:t,freq:(105-n*14)*e.vary(.06),to:42,gain:.44*a,decay:.09+i*.08}),ay(o,{at:t,freq:215-n*25,to:110,gain:.2*a,decay:.07,wave:`triangle`}),K(o,{at:t,type:`lowpass`,freq:1300-i*500,gain:.55*a,decay:.07+i*.05}),K(o,{at:t,type:`bandpass`,freq:430*e.vary(.1),q:1,gain:.55*a,decay:.08+i*.04}),K(o,{at:t,type:`bandpass`,freq:2100*e.vary(.12),q:1,gain:.42*a,decay:.045}),K(o,{at:t+.035,type:`bandpass`,freq:1700*e.vary(.12),q:1.1,gain:.17*a,decay:.04}),ay(o,{at:t+.035,freq:120,to:58,gain:.2*a,decay:.06}),(n||i>.3)&&(K(o,{at:t+.02,type:`bandpass`,freq:1100,to:600,q:.8,gain:.14,attack:.02,decay:.16,buffer:s}),oy(o,t+.04,.1+i*.12,.13,640,1500))}}function dy(e,t){let n=e.voice(2,t,{wet:.05,level:ry.slide});n&&(K(n,{at:t,type:`bandpass`,freq:750,to:2700,q:1,gain:.34,attack:.03,decay:.17,buffer:e.noise.pink}),ay(n,{at:t,freq:100,to:52,gain:.24,decay:.09}),K(n,{at:t,type:`lowpass`,freq:1400,gain:.26,decay:.05}))}function fy(e,t){let n=e.voice(2,t,{wet:.03,level:ry.slide});n&&(K(n,{at:t,type:`bandpass`,freq:1900,to:900,q:.9,gain:.17,attack:.015,decay:.12,buffer:e.noise.pink}),ay(n,{at:t+.05,freq:125*e.vary(.08),to:60,gain:.15,decay:.06}))}function py(e,t,n){let r=e.voice(3,t,{pan:n*.55,wet:.08,level:ry.wall});r&&(sy(r,t,.4),K(r,{at:t+.02,type:`bandpass`,freq:600,to:1700,q:1,gain:.22,attack:.07,decay:.19,buffer:e.noise.pink}))}function my(e,t,n){let r=e.voice(2,t,{pan:n*.45,wet:.05,level:ry.wall});r&&(K(r,{at:t,type:`bandpass`,freq:1700*e.vary(.1),q:.9,gain:.2,attack:.004,decay:.07}),ay(r,{at:t,freq:150,to:90,gain:.1,decay:.05}))}function hy(e,t,n){let r=e.voice(3,t,{wet:.07,level:ry.vault});r&&(sy(r,t,.46),K(r,{at:t+.02,type:`bandpass`,freq:560,to:1900,q:.9,gain:.36,attack:n*.48,decay:n*.52,buffer:e.noise.pink}),K(r,{at:t+n*.2,type:`highpass`,freq:3e3,gain:.045,attack:n*.3,decay:n*.4}),oy(r,t+n*.1,.1,.12),K(r,{at:t+n*.9,type:`bandpass`,freq:1600*e.vary(.1),q:1.1,gain:.22,decay:.045}),ay(r,{at:t+n*.9,freq:118,to:56,gain:.24,decay:.07}))}function gy(e,t,n){let r=e.voice(3,t,{wet:.08,level:ry.mantle});r&&(sy(r,t,.4,r.pan(-.35)),sy(r,t+.04,.34,r.pan(.35)),K(r,{at:t+.05,type:`bandpass`,freq:380,to:1150,q:1,gain:.34,attack:n*.42,decay:n*.38,buffer:e.noise.pink}),K(r,{at:t+n*.18,type:`bandpass`,freq:2900,q:2.5,gain:.07,attack:.04,decay:n*.35,buffer:e.noise.grit}),oy(r,t+n*.16,.2,n*.45,600,1500),ay(r,{at:t+n*.66,freq:108,to:52,gain:.28,decay:.09}),K(r,{at:t+n*.66,type:`lowpass`,freq:1200,gain:.18,decay:.06}),K(r,{at:t+n*.95,type:`bandpass`,freq:1800*e.vary(.1),q:1.1,gain:.2,decay:.045}),ay(r,{at:t+n*.95,freq:128,to:60,gain:.16,decay:.06}))}function _y(e,t){let n=e.voice(3,t,{wet:.16,level:ry.zip});if(n){K(n,{at:t,type:`highpass`,freq:4500,gain:.3,attack:.001,decay:.018});for(let[r,i,a]of[[1130,.13,.28],[1785,.085,.22],[2640,.06,.15],[3390,.035,.1]])ay(n,{at:t,freq:r*e.vary(.012),gain:i,attack:.001,decay:a});ay(n,{at:t,freq:135,to:80,gain:.3,decay:.09}),K(n,{at:t+.03,type:`bandpass`,freq:600,to:2200,q:1,gain:.24,attack:.1,decay:.24,buffer:e.noise.pink})}}function vy(e,t){let n=e.voice(2,t,{wet:.12,level:ry.zipRelease});n&&(K(n,{at:t,type:`highpass`,freq:3800,gain:.2,attack:.001,decay:.016}),ay(n,{at:t,freq:1480,gain:.07,decay:.09}),ay(n,{at:t,freq:2290,gain:.04,decay:.06}),K(n,{at:t,type:`bandpass`,freq:1700,to:500,q:.9,gain:.18,attack:.03,decay:.18,buffer:e.noise.pink}))}function yy(e,t,n){let r=y0((n-6)/5),i=e.voice(4,t,{wet:.09,level:ry.bonk});i&&(ay(i,{at:t,freq:102,to:36,gain:.5+.22*r,decay:.2}),ay(i,{at:t,freq:224,to:98,gain:.36,decay:.11,wave:`triangle`}),K(i,{at:t,type:`bandpass`,freq:520,q:1.2,gain:.75+.2*r,decay:.09}),K(i,{at:t,type:`lowpass`,freq:640,gain:.55+.2*r,decay:.12}),K(i,{at:t,type:`bandpass`,freq:1550,q:1.2,gain:.55,decay:.045}),oy(i,t+.04,.24,.17,520,1100))}function by(e,t){let n=e.voice(6,t,{wet:.3,level:ry.fall});n&&(K(n,{at:t,type:`bandpass`,freq:2600,to:230,q:1.3,gain:.55,attack:.09,decay:.55,buffer:e.noise.pink}),ay(n,{at:t,freq:440,to:98,gain:.13,attack:.05,decay:.55,wave:`triangle`}),ay(n,{at:t+.03,freq:330,to:73,gain:.09,attack:.05,decay:.5}))}function xy(e,t){let n=e.voice(6,t,{wet:.45,level:ry.respawn});n&&(K(n,{at:t,type:`bandpass`,freq:500,to:3600,q:1.4,gain:.22,attack:.2,decay:.2,buffer:e.noise.pink}),Sy(n,t+.16,nv(69),.11,.55),Sy(n,t+.25,nv(76),.085,.65))}function Sy(e,t,n,r,i){for(let[a,o,s]of[[1,1,1],[2,.34,.62],[3.01,.16,.42],[4.19,.09,.24]])ay(e,{at:t,freq:n*a,gain:r*o,attack:.0035,decay:i*s})}var Cy=[0,2,4,5,7,9,11,12];function wy(e,t,n){let r=e.voice(8,t,{wet:.4,level:ry.checkpoint});if(!r)return;let i=74+Cy[Math.max(0,n-1)%Cy.length];K(r,{at:t,type:`bandpass`,freq:1400,to:5200,q:1.2,gain:.12,attack:.13,decay:.2}),[0,4,7,12].forEach((e,n)=>{Sy(r,t+n*.075,nv(i+e),.21-n*.022,.95+n*.12)})}function Ty(e,t,n){let r=e.voice(9,t,{wet:.5,level:ry.finish});if(!r)return;ay(r,{at:t,freq:128,to:44,gain:.5,decay:.34}),K(r,{at:t,type:`highpass`,freq:4200,gain:.13,attack:.04,decay:1.5}),K(r,{at:t,type:`bandpass`,freq:500,to:3400,q:.9,gain:.2,attack:.38,decay:.5,buffer:e.noise.pink}),[62,66,69,74,78,81].forEach((e,n)=>Sy(r,t+.05+n*.095,nv(e),.14,1.1+n*.1));let i=t+.62;[50,57,62,66,69,76].forEach((e,t)=>{let n=r.pan((t%2==0?-1:1)*.35);ay(r,{at:i,freq:nv(e),gain:.085,attack:.12,decay:2.5,wave:`triangle`,into:n}),ay(r,{at:i,freq:nv(e)*1.004,gain:.045,attack:.16,decay:2.2,into:n})}),Sy(r,i,nv(86),.17,1.9),n&&[86,90,93,98].forEach((e,t)=>Sy(r,i+.3+t*.11,nv(e),.07,.7))}function Ey(e,t){let n=e.voice(2,t,{level:ry.ui});n&&ay(n,{at:t,freq:1750,to:1900,gain:.05,attack:.002,decay:.028})}function e2(e,t){let n=e.voice(2,t,{wet:.08,level:ry.ui});n&&(K(n,{at:t,type:`highpass`,freq:3500,gain:.07,decay:.012}),ay(n,{at:t,freq:nv(81),gain:.16,attack:.002,decay:.06,wave:`triangle`}),ay(n,{at:t+.035,freq:nv(86),gain:.14,attack:.002,decay:.09}))}var t2=.35,n2=class{mixer;kit;loops;ambience;ambienceKit;soundtrack;ctx;wallSide=1;paused=!1;drive=0;lastAt=-1;lastHover=-1;constructor(e,t={}){this.ctx=e;let n=t.random??Math.random,r=lv(e);this.mixer=Sv(e,t.master??i0.masterVolume,t.musicVolume??i0.musicVolume),this.kit=new Cv(e,r,{dry:this.mixer.sfx,reverb:this.mixer.sfxReverb},24,n),this.loops=new hv(e,r,this.mixer.loops),t.ambience===!1?(this.ambience=null,this.ambienceKit=null):(this.ambienceKit=new Cv(e,r,{dry:this.mixer.ambience,reverb:this.mixer.sfxReverb},4,n),this.ambience=new gv(e,r,this.mixer.ambience,this.ambienceKit)),this.soundtrack=t.music===!1?null:new ny(e,r,this.mixer.music,this.mixer.musicReverb)}get voices(){return this.kit.active}setVolumes(e,t,n){this.mixer.setVolumes(e,t,n)}handle(e,t){let n=this.kit;switch(e.type){case`step`:cy(n,t,e.speed,e.foot,e.surface,this.wallSide);break;case`jump`:ly(n,t,e.kind,this.wallSide);break;case`land`:uy(n,t,e.impact,e.kind);break;case`slideStart`:dy(n,t);break;case`slideEnd`:fy(n,t);break;case`wallRunStart`:this.wallSide=e.side,this.loops.setWallSide(e.side,t),py(n,t,e.side);break;case`wallRunEnd`:my(n,t,this.wallSide);break;case`vault`:hy(n,t,e.duration);break;case`mantle`:gy(n,t,e.duration);break;case`zipStart`:_y(n,t);break;case`zipEnd`:vy(n,t);break;case`bonk`:yy(n,t,e.speed);break;case`fall`:by(n,t),this.mixer.duckMusic(.45,t,1.1);break;case`respawn`:xy(n,t);break;case`checkpoint`:wy(n,t,e.index),this.mixer.duckMusic(.5,t,1);break;case`finish`:Ty(n,t,e.isNewBest),this.mixer.duckMusic(.25,t,3)}}ui(e,t){e===`click`?e2(this.kit,t):t-this.lastHover>.05&&(this.lastHover=t,Ey(this.kit,t))}update(e,t){let n=this.lastAt<0?0:Math.min(.1,Math.max(0,t-this.lastAt));if(this.lastAt=t,e.paused!==this.paused&&(this.paused=e.paused,this.mixer.setPaused(e.paused,t)),this.loops.update(e,t),this.ambience?.update(t,e.paused),this.soundtrack){let r=e.state===`zipline`,i=e.paused?0:r?1:y0((e.speed-5.5)/4.5),a=i>this.drive?.7:.35;this.drive+=(i-this.drive)*(1-Math.exp(-a*n)),this.soundtrack.schedule(t,t2,this.drive)}}dispose(){this.kit.stopAll(this.ctx.currentTime),this.ambienceKit?.stopAll(this.ctx.currentTime),this.loops.dispose(),this.ambience?.dispose(),this.soundtrack?.dispose(),this.mixer.dispose()}},r2=.005,i2=class{context=null;engine=null;master=i0.masterVolume;music=i0.musicVolume;abort=new AbortController;closed=!1;warned=!1;unlock(){if(!this.closed)try{this.context||this.create();let e=this.context;e&&e.state!==`running`&&e.state!==`closed`&&!document.hidden&&e.resume().catch(()=>{})}catch(e){console.warn(`Audio is unavailable`,e),this.teardown(),this.closed=!0}}applySettings(e){this.master=e.masterVolume,this.music=e.musicVolume,this.engine&&this.context&&this.engine.setVolumes(this.master,this.music,this.context.currentTime)}handleEvent(e){this.play(r2,(t,n)=>t.handle(e,n))}update(e,t){this.play(0,(e,n)=>e.update(t,n))}ui(e){this.play(r2,(t,n)=>t.ui(e,n))}dispose(){this.closed=!0,this.abort.abort(),this.teardown()}play(e,t){let n=this.context,r=this.engine;if(r&&n?.state===`running`)try{t(r,n.currentTime+e)}catch(e){this.warned||console.warn(`Audio glitch (further ones are silent)`,e),this.warned=!0}}create(){let e=window.AudioContext??window.webkitAudioContext;if(!e)return;let t=new e({latencyHint:`interactive`});this.context=t,this.engine=new n2(t,{master:this.master,musicVolume:this.music}),document.addEventListener(`visibilitychange`,()=>{document.hidden?t.suspend().catch(()=>{}):t.resume().catch(()=>{})},{signal:this.abort.signal})}teardown(){try{this.engine?.dispose(),this.context?.close().catch(()=>{})}catch{}this.engine=null,this.context=null}},a2=()=>({moveForward:0,moveStrafe:0,sprint:!1,jumpHeld:!1,jumpPressed:!1,slideHeld:!1,slidePressed:!1,usePressed:!1}),o2={forward:[`KeyW`,`ArrowUp`],back:[`KeyS`,`ArrowDown`],left:[`KeyA`,`ArrowLeft`],right:[`KeyD`,`ArrowRight`],sprint:[`ShiftLeft`,`ShiftRight`],jump:[`Space`],slide:[`KeyC`,`ControlLeft`,`ControlRight`],use:[`KeyE`],restart:[`KeyR`],pause:[`KeyP`],fullscreen:[`KeyF`]},s2=600,c2=class{target;callbacks;held=new Set;jumpPressed=!1;slidePressed=!1;usePressed=!1;mouseX=0;mouseY=0;abort=new AbortController;rawUnsupported=!1;promised=!1;capturing=!1;constructor(e,t){this.target=e,this.callbacks=t;let n=this.abort.signal;window.addEventListener(`keydown`,e=>this.onKeyDown(e),{signal:n}),window.addEventListener(`keyup`,e=>this.onKeyUp(e),{signal:n}),window.addEventListener(`blur`,()=>this.releaseAll(),{signal:n}),document.addEventListener(`mousemove`,e=>this.onMouseMove(e),{signal:n}),document.addEventListener(`pointerlockchange`,()=>{this.locked||this.releaseAll(),this.callbacks.onLockChange(this.locked)},{signal:n}),document.addEventListener(`pointerlockerror`,()=>{this.promised||this.callbacks.onLockError()},{signal:n})}get locked(){return document.pointerLockElement===this.target}requestLock(){this.locked?this.callbacks.onLockChange(!0):this.sendLockRequest(!this.rawUnsupported)}sendLockRequest(e){try{let t=e?{unadjustedMovement:!0}:void 0,n=this.target.requestPointerLock(t);this.promised=n!==void 0,n?.catch(t=>{e&&t?.name===`NotSupportedError`?(this.rawUnsupported=!0,this.sendLockRequest(!1)):this.callbacks.onLockError()})}catch{e?this.sendLockRequest(!1):this.callbacks.onLockError()}}exitLock(){this.locked&&document.exitPointerLock()}consumeMouse(){let e={dx:this.mouseX,dy:this.mouseY};return this.mouseX=0,this.mouseY=0,e}poll(){let e=a2();return e.moveForward=+!!this.any(o2.forward)-!!this.any(o2.back),e.moveStrafe=+!!this.any(o2.right)-!!this.any(o2.left),e.sprint=this.any(o2.sprint),e.jumpHeld=this.any(o2.jump),e.slideHeld=this.any(o2.slide),e.jumpPressed=this.jumpPressed,e.slidePressed=this.slidePressed,e.usePressed=this.usePressed,this.jumpPressed=this.slidePressed=this.usePressed=!1,e}get strafe(){return+!!this.any(o2.right)-!!this.any(o2.left)}releaseAll(){this.held.clear(),this.jumpPressed=this.slidePressed=this.usePressed=!1,this.mouseX=this.mouseY=0}dispose(){this.abort.abort()}any(e){return e.some(e=>this.held.has(e))}onKeyDown(e){let t=e.code,n=e=>e.includes(t),r=Object.values(o2).some(e=>n(e));this.capturing&&(r||e.ctrlKey)&&e.preventDefault(),e.repeat||(!e.ctrlKey&&!e.metaKey&&!e.altKey&&n(o2.fullscreen)&&this.callbacks.onCommand(`fullscreen`),this.capturing&&(this.held.add(t),n(o2.jump)&&(this.jumpPressed=!0),n(o2.slide)&&(this.slidePressed=!0),n(o2.use)&&(this.usePressed=!0),n(o2.restart)&&this.callbacks.onCommand(`restart`),n(o2.pause)&&this.callbacks.onCommand(`pause`)))}onKeyUp(e){this.held.delete(e.code)}onMouseMove(e){this.locked&&(Math.abs(e.movementX)>s2||Math.abs(e.movementY)>s2||(this.mouseX+=e.movementX,this.mouseY+=e.movementY))}},l2=new W,u2=new V,d2=class{position=[];color=[];bone=[];index=[];group=[];groups=0;loft(e,t,n,r={}){let{capStart:i=!0,capEnd:a=!0,mirror:o=!1,matrix:s}=r,c=++this.groups,l=this.position.length/3;for(let r of t){let t=2/(r.n??2);l2.setHex(r.color);for(let i=0;i<n;i++){let a=i/n*Math.PI*2,l=Math.cos(a),u=Math.sin(a),d=r.wrinkle?1+r.wrinkle*Math.sin(3*a+r.z*61)*Math.cos(2*a-r.z*37):1;u2.set((r.cx??0)+r.rx*d*Math.sign(l)*Math.abs(l)**t,(r.cy??0)+r.ry*d*Math.sign(u)*Math.abs(u)**t,r.z),this.push(u2,s,o,l2,e,c)}}for(let e=0;e+1<t.length;e++){let t=l+e*n,r=t+n;for(let e=0;e<n;e++){let i=(e+1)%n;this.triangle(t+e,t+i,r+e,o),this.triangle(t+i,r+i,r+e,o)}}let u=(t,r,i)=>{l2.setHex(t.color);let a=this.position.length/3;u2.set(t.cx??0,t.cy??0,t.z),this.push(u2,s,o,l2,e,c);for(let e=0;e<n;e++){let t=(e+1)%n;i?this.triangle(a,r+e,r+t,o):this.triangle(a,r+t,r+e,o)}};i&&u(t[0],l,!1),a&&u(t[t.length-1],l+(t.length-1)*n,!0)}box(e,t,n,r,i={}){let a=n[0]/2,o=n[1]/2,s=n[2]/2,c=e=>[t[0]+(e&1?a:-a),t[1]+(e&2?o:-o),t[2]+(e&4?s:-s)],l=[[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]];l2.setHex(r);for(let t of l){let n=this.position.length/3,r=++this.groups;for(let n of t)u2.set(...c(n)),this.push(u2,i.matrix,i.mirror??!1,l2,e,r);this.triangle(n,n+1,n+2,i.mirror??!1),this.triangle(n,n+2,n+3,i.mirror??!1)}}build(){let e=this.position.length/3,t=this.normals(e),n=new Uint16Array(e*4),r=new Float32Array(e*4);for(let t=0;t<e;t++)n[t*4]=this.bone[t],r[t*4]=1;let i=new xo;return i.setAttribute(`position`,new oo(this.position,3)),i.setAttribute(`normal`,new oo(t,3)),i.setAttribute(`color`,new oo(this.color,3)),i.setAttribute(`skinIndex`,new ro(n,4)),i.setAttribute(`skinWeight`,new ro(r,4)),i.setIndex(this.index),i}push(e,t,n,r,i,a){t&&e.applyMatrix4(t),this.position.push(n?-e.x:e.x,e.y,e.z),this.color.push(r.r,r.g,r.b),this.bone.push(i),this.group.push(a)}triangle(e,t,n,r){r?this.index.push(e,n,t):this.index.push(e,t,n)}normals(e){let t=new Float32Array(e*3),n=this.position,r=new V,i=new V;for(let e=0;e<this.index.length;e+=3){let[a,o,s]=[this.index[e],this.index[e+1],this.index[e+2]];r.set(n[o*3]-n[a*3],n[o*3+1]-n[a*3+1],n[o*3+2]-n[a*3+2]),i.set(n[s*3]-n[a*3],n[s*3+1]-n[a*3+1],n[s*3+2]-n[a*3+2]),r.cross(i);for(let e of[a,o,s])t[e*3]+=r.x,t[e*3+1]+=r.y,t[e*3+2]+=r.z}let a=new Map,o=e=>`${this.group[e]}:${Math.round(n[e*3]*2e4)}:${Math.round(n[e*3+1]*2e4)}:${Math.round(n[e*3+2]*2e4)}`;for(let n=0;n<e;n++){let e=o(n),r=a.get(e)??[0,0,0];r[0]+=t[n*3],r[1]+=t[n*3+1],r[2]+=t[n*3+2],a.set(e,r)}let s=new Float32Array(e*3);for(let t=0;t<e;t++){let[e,n,r]=a.get(o(t)),i=Math.hypot(e,n,r)||1;s[t*3]=e/i,s[t*3+1]=n/i,s[t*3+2]=r/i}return s}},f2={upperArm:.29,forearm:.265,thigh:.44,shin:.43,ankle:.094,torso:.39,hipWidth:.095},p2={torso:0,arm:[1,14],leg:[27,30],count:33},m2={upper:0,fore:1,hand:2,finger:3,thumb:11,thumbTip:12},h2={thigh:0,shin:1,foot:2},g2=[{x:.0295,z:.091,a:.04,b:.035,r:.0108},{x:.0098,z:.094,a:.044,b:.038,r:.011},{x:-.01,z:.091,a:.041,b:.036,r:.0106},{x:-.0288,z:.085,a:.032,b:.03,r:.0094}],_2={base:[.029,-.007,.024],direction:[.66,-.2,.72],back:[.45,.89,.05],a:.04,b:.031},q={jacket:6644320,jacketPanel:7631214,jacketDark:4604995,glove:2762534,glovePad:4407359,skin:0xc98d69,skinShade:0xb47a5a,trouser:4933703,trouserPanel:5657426,trouserDark:3749687,shoe:0xf6f4f1,shoeShade:0xdfdcd8,shoeDark:4012862,lace:0xb5b3b1,red:0xe5341a,redDeep:0xc4250f,bag:5657169},J=(e,t,n,r,i={})=>({z:e,rx:t,ry:n,color:r,...i});function v2(e,t){e.loft(t,[J(-.045,.02,.02,q.jacket),J(-.028,.042,.042,q.jacket),J(0,.052,.05,q.jacket),J(.08,.048,.047,q.jacket,{wrinkle:.02}),J(.17,.043,.043,q.jacket,{wrinkle:.035}),J(.245,.0415,.0415,q.jacket,{wrinkle:.07}),J(.29,.041,.042,q.jacket,{wrinkle:.04}),J(.315,.027,.029,q.jacket)],14)}function y2(e,t,n){e.loft(n,[J(-.028,.024,.025,q.jacket),J(-.012,.039,.041,q.jacket),J(.02,.0425,.043,q.jacket,{wrinkle:.06}),J(.055,.0415,.041,q.jacket,{wrinkle:.075}),J(.1,.039,.0372,q.jacket,{wrinkle:.03}),J(.15,.0368,.0338,q.jacket),J(.198,.0342,.0298,q.jacket,{wrinkle:.035}),J(.226,.0322,.027,q.jacket),J(.226,.0356,.0302,q.jacketDark),J(.258,.0336,.027,q.jacketDark),J(.262,.028,.021,q.jacketDark)],14),t.loft(n,[J(.162,.0368,.0336,0xffffff),J(.1635,.0382,.035,0xffffff),J(.1765,.037,.0335,0xffffff),J(.178,.0356,.032,0xffffff)],14)}function b2(e,t,n){let r=t+m2.hand;e.loft(r,[J(-.022,.026,.019,q.glove),J(-.012,.0328,.0255,q.glove,{n:2.4}),J(0,.0345,.0262,q.glove,{n:2.6}),J(.016,.0332,.0236,q.glove,{n:2.8})],14,{mirror:n}),e.loft(r,[J(-.008,.0352,.0272,q.glovePad,{n:2.6}),J(.006,.0358,.0276,q.glovePad,{n:2.6})],14,{mirror:n}),e.box(r,[-.022,.0268,-.001],[.011,.004,.012],q.red,{mirror:n}),e.loft(r,[J(.008,.031,.022,q.glove,{n:2.6}),J(.034,.04,.022,q.glove,{n:3}),J(.064,.044,.019,q.glove,{n:3.2}),J(.087,.0435,.0155,q.glove,{n:3.2}),J(.097,.04,.0115,q.glove,{n:3})],16,{mirror:n}),e.loft(r,[J(.063,.026,.0035,q.glovePad,{cy:.0178,n:3}),J(.072,.036,.0055,q.glovePad,{cy:.0172,n:3}),J(.09,.035,.005,q.glovePad,{cy:.0128,n:3}),J(.095,.022,.003,q.glovePad,{cy:.0105,n:3})],12,{mirror:n}),e.loft(r,[J(.008,.012,.012,q.glove,{cx:.018,cy:-.008}),J(.03,.0185,.0165,q.glove,{cx:.028,cy:-.008}),J(.055,.012,.011,q.glove,{cx:.031,cy:-.004})],10,{mirror:n});for(let r=0;r<g2.length;r++){let i=g2[r],a=t+m2.finger+r*2,o=i.a*.52;e.loft(a,[J(-.008,i.r*.9,i.r*.85,q.glove,{n:2.3}),J(o,i.r*1.04,i.r*.98,q.glove,{n:2.3}),J(o+.0025,i.r*1.07,+i.r,q.glovePad,{n:2.3}),J(o+.0025,i.r*.9,i.r*.86,q.skin,{n:2.2}),J(i.a,i.r*.9,i.r*.86,q.skin,{n:2.2}),J(i.a+.005,i.r*.6,i.r*.6,q.skin)],8,{mirror:n,capStart:!1}),e.loft(a+1,[J(-.005,i.r*.72,i.r*.72,q.skinShade),J(.003,i.r*.9,i.r*.84,q.skinShade,{n:2.2}),J(i.b*.55,i.r*.8,i.r*.72,q.skin,{n:2.2}),J(i.b-.006,i.r*.76,i.r*.66,q.skin,{n:2.2}),J(i.b,i.r*.45,i.r*.4,q.skin)],8,{mirror:n})}e.loft(t+m2.thumb,[J(-.014,.0125,.012,q.glove),J(.008,.0156,.0146,q.glove),J(.028,.0132,.0128,q.glove),J(.03,.0137,.0132,q.glovePad),J(.03,.0112,.0108,q.skin),J(_2.a,.0112,.0106,q.skin),J(_2.a+.006,.007,.007,q.skin)],9,{capStart:!1}),e.loft(t+m2.thumbTip,[J(-.005,.008,.008,q.skinShade),J(.004,.0112,.0102,q.skinShade),J(.018,.0102,.0086,q.skin),J(_2.b-.005,.009,.0072,q.skin),J(_2.b,.005,.004,q.skin)],9)}function x2(e,t){e.loft(t,[J(-.045,.048,.048,q.trouser),J(0,.087,.089,q.trouser),J(.1,.089,.091,q.trouser,{wrinkle:.02}),J(.2,.081,.083,q.trouser),J(.3,.07,.073,q.trouser,{wrinkle:.025}),J(.38,.064,.067,q.trouserPanel,{wrinkle:.06}),J(.44,.061,.065,q.trouserPanel,{wrinkle:.02}),J(.475,.038,.042,q.trouserPanel)],14)}function S2(e,t){e.loft(t,[J(-.035,.037,.041,q.trouserPanel),J(0,.061,.066,q.trouserPanel),J(.055,.062,.065,q.trouserPanel,{wrinkle:.055}),J(.1,.061,.064,q.trouser,{cy:-.004,wrinkle:.02}),J(.18,.059,.063,q.trouser,{cy:-.007}),J(.29,.048,.051,q.trouser,{cy:-.003}),J(.36,.044,.047,q.trouser,{wrinkle:.06}),J(.375,.052,.055,q.trouserDark),J(.415,.048,.052,q.trouserDark),J(.424,.035,.038,q.trouserDark)],14)}var C2={x:1.14,y:1.1,z:1.1};function w2(e,t,n){let r={mirror:n,matrix:new U().makeScale(C2.x,C2.y,C2.z)},i=-f2.ankle/C2.y,a=(e,t,n,r,a)=>J(e,t,(n-(i+r))/2,a,{cy:(n+i+r)/2,n:4});e.loft(t,[a(-.082,.03,-.056,.012,q.red),a(-.068,.05,-.05,.002,q.red),a(-.03,.055,-.052,0,q.red),a(.03,.05,-.06,.004,q.red),a(.1,.058,-.062,0,q.red),a(.155,.054,-.06,.001,q.red),a(.19,.04,-.056,.008,q.red),a(.204,.018,-.056,.016,q.red)],16,r),e.box(t,[0,i-.002,.11],[.07,.006,.09],q.redDeep,r),e.box(t,[0,i-.002,-.04],[.07,.006,.055],q.redDeep,r);let o=(e,t,n,r,i=2.4)=>{let a=-.058;return J(e,t,(n-a)/2,r,{cy:(n+a)/2,n:i})};e.loft(t,[o(-.074,.03,-.006,q.shoe),o(-.06,.044,.024,q.shoe),o(-.02,.05,.022,q.shoe),o(.02,.0505,.026,q.shoe),o(.055,.0515,.006,q.shoe),o(.095,.053,-.012,q.shoe),o(.135,.052,-.026,q.shoe),o(.135,.0522,-.0258,q.shoeShade),o(.17,.046,-.033,q.shoeShade),o(.19,.03,-.043,q.shoeShade)],18,r),e.loft(t,[J(-.056,.036,.007,q.shoeDark,{cy:.023}),J(-.03,.047,.012,q.shoeDark,{cy:.022}),J(.02,.043,.012,q.shoeDark,{cy:.022}),J(.036,.028,.006,q.shoeDark,{cy:.02})],12,r);for(let n=0;n<4;n++){let i=.048+n*.022,a=[.0125,.0015,-.0072,-.016][n];e.box(t,[0,a,i],[.05,.006,.009],q.lace,r)}e.box(t,[0,-.013,-.0725],[.022,.026,.008],q.red,r);for(let n of[-1,1])e.box(t,[n*.0505,-.033,.006],[.004,.012,.062],q.shoeDark,r),e.box(t,[n*.05,-.022,-.036],[.004,.026,.03],q.red,r)}function T2(e){let t=p2.torso,n=new U().makeRotationX(Math.PI/2),r=(e,t,n,r,i={})=>J(e,t,n,r,{n:2.6,...i});e.loft(t,[r(-.03,.07,.045,q.jacketDark),r(0,.15,.072,q.jacket),r(.055,.184,.092,q.jacket),r(.13,.158,.098,q.jacket,{wrinkle:.025}),r(.22,.135,.087,q.jacket,{wrinkle:.04}),r(.29,.133,.087,q.jacket,{wrinkle:.05}),r(.3,.14,.094,q.jacketDark),r(.33,.138,.092,q.jacketDark),r(.332,.122,.08,q.trouserDark),r(.35,.125,.082,q.trouser),r(.4,.14,.092,q.trouser),r(.45,.1,.07,q.trouser)],18,{matrix:n}),e.box(t,[0,-.15,.0975],[.006,.23,.004],q.glovePad),e.box(t,[.07,-.1,.092],[.07,.05,.006],q.jacketPanel),e.box(t,[-.07,-.1,.092],[.07,.05,.006],q.jacketPanel);let i=new V(.115,-.01,.08),a=new V(-.125,-.315,.088),o=new U,s=a.clone().sub(i),c=s.length();s.normalize();let l=new V(0,0,1).addScaledVector(s,-s.z).normalize(),u=l.clone().cross(s);o.makeBasis(u,l,s).setPosition(i),e.loft(t,[J(0,.017,.006,q.red,{n:4,cy:.004}),J(c*.33,.018,.0065,q.red,{n:4,cy:.022}),J(c*.66,.018,.0065,q.red,{n:4,cy:.018}),J(c,.017,.006,q.redDeep,{n:4,cy:.008})],8,{matrix:o});let d=new U().makeRotationY(-.35).setPosition(-.142,-.37,.028);e.loft(t,[J(-.052,.028,.05,q.bag,{n:4}),J(-.035,.044,.066,q.bag,{n:4}),J(.035,.044,.066,q.bag,{n:4}),J(.052,.028,.05,q.bag,{n:4})],14,{matrix:d}),e.box(t,[-.188,-.352,.042],[.008,.042,.05],q.red)}function E2(){let e=new d2,t=new d2;T2(e);for(let n=0;n<2;n++){let r=p2.arm[n],i=p2.leg[n];v2(e,r+m2.upper),y2(e,t,r+m2.fore),b2(e,r,n===0),x2(e,i+h2.thigh),S2(e,i+h2.shin),w2(e,i+h2.foot,n===0)}return{main:e.build(),band:t.build()}}var Y={shoulder:0,wrist:3,fingers:6,back:9,pole:12,curl:15,thumb:16,spread:17,elbow:18,elbowWeight:21},e4={hip:0,ankle:3,toe:6,up:9,knee:12},t4={chest:74,up:77,forward:80},n4=t4.forward+3,r4=Math.PI*2,i4=e=>Math.atan2(Math.sin(e),Math.cos(e)),a4=(e,t,n)=>e+(t-e)*n,o4=(e,t,n)=>T0(v0((e-t)/(n-t),0,1)),s4=new class{data=new Float32Array(n4);c;rx=1;rz=0;fx=0;fz=-1;sin=0;cos=1;begin(e,t){e.fill(0),this.data=e,this.c=t,this.heading(t.yaw),this.tilt(0)}heading(e){this.fx=-Math.sin(e),this.fz=-Math.cos(e),this.rx=-this.fz,this.rz=this.fx}tilt(e){this.sin=Math.sin(e),this.cos=Math.cos(e)}put(e,t,n,r){this.data[e]=t,this.data[e+1]=n,this.data[e+2]=r}dir(e,t,n,r){let i=n*this.cos+r*this.sin,a=r*this.cos-n*this.sin;this.put(e,this.rx*t+this.fx*a,i,this.rz*t+this.fz*a)}eye(e,t,n,r){this.dir(e,t,n,r),this.data[e]+=this.c.eyeX,this.data[e+1]+=this.c.eyeY,this.data[e+2]+=this.c.eyeZ}feet(e,t,n,r){this.put(e,this.rx*t+this.fx*r,n,this.rz*t+this.fz*r)}shoulder(e,t,n,r){this.eye(e*22+Y.shoulder,t,n,r)}elbow(e,t,n,r){this.eye(e*22+Y.elbow,t,n,r),this.data[e*22+Y.elbowWeight]=1}hand(e,t,n,r){let i=e*22;this.data[i+Y.curl]=t,this.data[i+Y.thumb]=n,this.data[i+Y.spread]=r}torso(e,t,n,r,i,a){let o=this.sin,s=this.cos;this.tilt(0);let c=Math.hypot(r,i,a),l=r/c,u=i/c,d=a/c,f=o4(-this.c.pitch,.6,1.5)*.12;this.eye(t4.chest,e,t,n-f),this.dir(t4.up,l,u,d),this.dir(t4.forward,0,-d,u);let p=this.data;for(let e=0;e<2;e++){let t=44+e*15+e4.hip,n=(e===0?-1:1)*f2.hipWidth;p[t]=p[t4.chest]-p[t4.up]*f2.torso+this.rx*n,p[t+1]=p[t4.chest+1]-p[t4.up+1]*f2.torso,p[t+2]=p[t4.chest+2]-p[t4.up+2]*f2.torso+this.rz*n}this.sin=o,this.cos=s}leg(e,t,n,r,i,a,o,s,c){let l=44+e*15;this.feet(l+e4.ankle,t,n,r);let u=Math.sin(i),d=Math.cos(i);this.put(l+e4.toe,this.rx*a+this.fx*d,u,this.rz*a+this.fz*d),this.put(l+e4.up,-this.fx*u,d,-this.fz*u),this.put(l+e4.knee,this.rx*o+this.fx*c,s,this.rz*o+this.fz*c)}rollShoe(e,t){let n=44+e*15+e4.up;this.data[n]+=this.rx*t,this.data[n+2]+=this.rz*t}};function c4(e,t,n){let r=0;for(;r<t.length-2&&e>t[r+1];)r++;return b0(n[r],n[r+1],T0(v0((e-t[r])/(t[r+1]-t[r]),0,1)))}var l4={t:[0,.3,.66,1],right:[.29,.235,.28,.34],up:[-.45,-.36,-.43,-.68],forward:[.34,.54,.42,.08]},u4={t:[0,.3,.55,.8,1],shift:[0,.12,.23,.14,0],up:[.12,.52,.84,.5,f2.ankle],forward:[-.14,.3,.68,.62,.14]},d4=2.05;function f4(e,t,n){s4.begin(e,t);for(let e=0;e<2;e++){let t=e===0?-1:1,r=e*22;s4.eye(r+Y.wrist,t*(n?.52:.66),n?-.6:.22,n?.04:-.06),s4.shoulder(e,t*.22,n?-.27:-.24,-.08),s4.elbow(e,t*(n?.5:.54),n?-.39:-.08,n?-.12:-.14),s4.dir(r+Y.fingers,t*(n?.1:.7),n?-.8:.6,n?.6:.3),s4.dir(r+Y.back,t,.2,0),s4.dir(r+Y.pole,t,-.2,-.8),s4.hand(e,.9,.3,.25)}}var p4={ground:function(e,t){let n=o4(t.speed,4.6,9),r=v0(t.speed/5.2,0,1),i=r4*t.cycle,a=Math.sin(t.time*1.7)*.004*(1-r)*t.motion,o=t.pitch*(t.pitch>0?.85:.1)*n,s=o4(-t.pitch,.35,1.3);for(let c=0;c<2;c++){let l=c===0?-1:1,u=Math.cos(i+(c===0?0:Math.PI)),d=t.motion<1,f=v0((d?.58:.5)+.5*u*(d?.3:1),0,1),p=Math.sin(f*Math.PI)*.02;e.tilt(o);let m=.035+.11*r*u*t.motion-s*.07,h=l*(a4(.27,a4(.38,.325,f),n)+s*n*.07),g=a4(-.76+a,a4(-.47,-.235,f)+p,n)-t.dip*.7+t.lift*.45-s*n*.17,_=a4(m,a4(.22,.5,f)-s*.2,n)+t.lift*.3,v=c*22;e.eye(v+Y.wrist,h,g,_),e.shoulder(c,l*.195,-.265+a-t.dip*.4-s*.06,-.09+.05*u*n*t.motion-s*.1),e.dir(v+Y.fingers,-l*.26*n,a4(-1,.05+.45*f,n),a4(.14,1,n)),e.dir(v+Y.back,l,a4(0,.45,n),a4(.18,-.1,n)),e.dir(v+Y.pole,l*a4(.45,.8,n),a4(0,-.45,n),-.75),e.hand(c,a4(.75,2.55,n),a4(.3,.85,n),a4(.15,0,n))}e.tilt(0);let c=Math.cos(i)*.025*n*t.motion;e.heading(t.yaw+(t.legYaw-t.yaw)*.5+c),e.torso(0,-.3-t.dip*.5+a,-.155,0,1,.04+.07*n+t.dip*1.6),e.heading(t.legYaw);let l=.2*r+.22*n,u=.07*r+.21*n;for(let n=0;n<2;n++){let a=n===0?-1:1,o=i+(n===1?0:Math.PI);t.backward&&(o=-o);let s=u*v0(-Math.sin(o)+Math.max(0,-Math.cos(o))*.3,0,1),c=(1-r)*(n===0?.08:-.01),d=-.01+l*Math.cos(o)+c;e.leg(n,a*.115,f2.ankle+s,d,-v0(s*3.4,0,.95),a*.1,a*.08,.1,1)}},air:function(e,t){let n=o4(t.airTime,.15,.75),r=o4(-t.verticalSpeed,9,20),i=1-o4(-t.verticalSpeed,2,13)*.55,a=t.pitch*(t.pitch>0?.85:.4);for(let i=0;i<2;i++){let o=i===0?-1:1,s=o===t.airLead?-.03:.025,c=Math.sin(t.time*8.5+i*2.4)*.03*r*t.motion,l=i*22;e.tilt(a),e.eye(l+Y.wrist,o*(.37+r*.11),-.315-n*.065+t.lift*.6+r*.1+c-t.dip,.42+s-r*.07),e.shoulder(i,o*.21,-.24,-.05),e.dir(l+Y.fingers,-o*.05,.2+r*.4,1),e.dir(l+Y.back,o*.5,1,-.25),e.dir(l+Y.pole,o,-.45,-.35),e.hand(i,.75-r*.4,.25,.35+r*.4)}e.tilt(0),e.torso(0,-.3,-.16,0,1,.1),e.heading(t.legYaw);for(let n=0;n<2;n++){let a=n===0?-1:1,o=a===t.airLead,s=Math.sin(t.time*7+n*Math.PI)*.09*r*t.motion;e.leg(n,a*.125,f2.ankle+(o?.34:.22)*i,(o?.2:-.24)+s,o?-.25:-.7,a*.08,a*.14,.2,1)}},slide:function(e,t){let n=Math.sin(t.time*31)*.0035*t.motion;e.tilt(t.pitch*.15),e.eye(Y.wrist,-.45,-.35+n,.45),e.shoulder(0,-.22,-.23,-.08),e.dir(Y.fingers,-.45,-.22,.85),e.dir(Y.back,-.15,1,.3),e.dir(Y.pole,-1,.35,-.3),e.hand(0,.3,.1,.55),e.tilt(t.pitch*.4),e.eye(22+Y.wrist,.33,-.43-n,.3),e.shoulder(1,.22,-.24,-.1),e.dir(22+Y.fingers,-.35,.25,.9),e.dir(22+Y.back,.8,.55,-.2),e.dir(22+Y.pole,1,-.3,-.5),e.hand(1,1.5,.45,.1),e.tilt(0),e.heading(t.legYaw),e.torso(0,-.25+n,-.37,0,.62,-.79),e.leg(1,.13,.27+n,.8,.95,.1,.12,1,.1),e.leg(0,-.19,.17-n,.6,.8,-.35,-.65,.75,.1)},crouch:function(e,t){let n=v0(t.speed/3,0,1),r=r4*t.cycle;for(let i=0;i<2;i++){let a=i===0?-1:1,o=Math.cos(r+(i===0?0:Math.PI))*n*t.motion,s=i*22;e.tilt(0),e.eye(s+Y.wrist,a*.27,-.46+o*.02,.24+o*.09),e.shoulder(i,a*.2,-.24,-.04),e.dir(s+Y.fingers,-a*.2,-.55,1),e.dir(s+Y.back,a*.6,.8,.3),e.dir(s+Y.pole,a,0,-.6),e.hand(i,1.1,.4,.15)}e.torso(0,-.26,-.08,0,.66,.75),e.heading(t.legYaw);for(let i=0;i<2;i++){let a=i===0?-1:1,o=r+(i===1?0:Math.PI);t.backward&&(o=-o);let s=.09*n*v0(-Math.sin(o),0,1),c=i===0?.06:-.08;e.leg(i,a*.16,f2.ankle+s,.04+.17*n*Math.cos(o)+c*(1-n),-s*3,a*.18,a*.35,.35,1)}},wallrun:function(e,t){let n=t.wallSide,r=+(n===1),i=1-r,a=r4*t.cycle,o=Math.sin(a*2)*t.motion;e.heading(t.wallYaw);let s=r*22;e.feet(s+Y.wrist,n*.322,t.eyeY-.25+o*.018,.4+Math.cos(a)*.05*t.motion),e.shoulder(r,n*.19,-.25,-.02),e.dir(s+Y.fingers,n*.04,.62,.79),e.dir(s+Y.back,-n,.12,0),e.dir(s+Y.pole,-n*.25,-1,-.35),e.hand(r,.14,.05,.5),e.heading(t.yaw),e.tilt(t.pitch*(t.pitch>0?.8:.4));let c=i*22,l=Math.cos(a)*t.motion;e.eye(c+Y.wrist,-n*.35,-.34+l*.05,.36+l*.09),e.shoulder(i,-n*.21,-.25,-.04),e.dir(c+Y.fingers,n*.15,.2,1),e.dir(c+Y.back,-n,.7,-.1),e.dir(c+Y.pole,-n,-.25,-.5),e.hand(i,1.3,.4,.2),e.tilt(0),e.heading(t.wallYaw),e.torso(-n*.04,-.3,-.15,-n*.24,1,.08);for(let t=0;t<2;t++){let i=t===r,o=a+(t===1?0:Math.PI),s=.22*v0(-Math.sin(o),0,1);e.leg(t,n*(i?.25:.1),(i?.3:.15)+s,.04+.36*Math.cos(o),-s*3,0,-n*.1,.25,1),e.rollShoe(t,-n*(i?.75:.45))}},vault:function(e,t){let n=t.vaultU;e.tilt(t.pitch*.6);for(let t=0;t<2;t++){let r=t===0?-1:1,i=t*22,a=v0(n+(t===0?.03:-.03),0,1);e.eye(i+Y.wrist,r*c4(a,l4.t,l4.right),c4(a,l4.t,l4.up),c4(a,l4.t,l4.forward)),e.shoulder(t,r*.21,-.24,-.05),e.dir(i+Y.fingers,-r*.2,-.22,1),e.dir(i+Y.back,r*.1,1,.3),e.dir(i+Y.pole,r,.35,-.45),e.hand(t,.3,.1,.45)}e.tilt(0);let r=Math.sin(v0(n*1.15,0,1)*Math.PI);e.torso(0,-.33,-.2+r*.06,0,.85,.55-r*.95),e.heading(t.legYaw);for(let t=0;t<2;t++){let r=t===0?-1:1,i=v0(n+(t===0?-.04:.04),0,1);e.leg(t,c4(i,u4.t,u4.shift)+r*.11,c4(i,u4.t,u4.up),c4(i,u4.t,u4.forward),Math.sin(i*Math.PI)*.35,.1,.25,1,.45)}},mantle:function(e,t){let n=t.mantleU,r=o4(n,0,.14),i=o4(n,.56,.95),a=v0(t.ledgeHeight+.015-t.eyeY,-.4,.03),o=v0(t.ledgeAhead,.4,.6),s=o4(Math.abs(i4(t.yaw-t.mantleYaw)),.6,1.3);e.heading(t.mantleYaw);for(let t=0;t<2;t++){let n=t===0?-1:1,c=t*22;e.eye(c+Y.wrist,n*a4(a4(.3,.24,r),.3,i),a4(a4(-.42,a,r),-.64,i)-s*.45,a4(a4(.3,o,r),.2,i)),e.shoulder(t,n*.21,-.23-i*.04-s*.3,-.05),e.dir(c+Y.fingers,-n*.12,.05,1),e.dir(c+Y.back,n*.08,1,.12),e.dir(c+Y.pole,n,a4(-.55,.7,i),a4(-.35,-.8,i)),e.hand(t,.75-i*.45,.25,.3)}e.torso(0,-.31,-.19,0,.86,.51);let c=o4(n,.5,.82),l=o4(n,.84,1);for(let r=0;r<2;r++){let i=r===0?-1:1,a=Math.sin(n*16+r*Math.PI)*.07*(1-c)*t.motion,o=r===1,s=a4(a4(-.06+a,o?.3:.08,c),f2.ankle,l),u=a4(a4(-.04,o?.04:-.22,c),.02,l);e.leg(r,i*a4(.13,o?.2:.12,c),s,u,a4(-.5,0,l),i*.1,i*(o?.5:.1),.2,1)}},zipline:function(e,t){let n=Math.sin(t.time*2.7)*t.motion,r=i4(t.yaw-t.zipYaw),i=o4(Math.abs(r),.6,1.5),a=t.zipYaw+a4(v0(r,-.45,.45),r,i),o=Math.hypot(1,t.zipSlope),s=o4(t.pitch,.05,.5);for(let c=0;c<2;c++){let l=c===0?-1:1,u=c*22;e.heading(t.zipYaw);let d=a4(c===1?.3:.2,c===1?.62:.52,s),f=d4+d*t.zipSlope/o,p=d/o,m=-l*.34,h=.92,g=.2,_=l*.92,v=.38;e.feet(u+Y.wrist,_*.025-m*.074,f+v*.025-h*.074,p-g*.074),e.dir(u+Y.fingers,m,h,g),e.dir(u+Y.back,_,v,0),e.dir(u+Y.pole,l,.3,-.15),e.hand(c,2.85,.95,0),e.heading(a),e.shoulder(c,l*.3,-.24,-.1);let y=o4(-l*r,.15,.7),b=s*(1-y)*(1-i);e.heading(t.yaw),e.elbow(c,l*a4(a4(a4(.47,.34,y),.6,i),.27,b),a4(a4(a4(.2+n*.008*l,.5,y),-.12,i),.06,b),a4(a4(a4(.14,.16,y),-.2,i),.3,b))}e.heading(a),e.torso(0,-.29,-.15,0,1,-.2),e.heading(t.zipYaw);for(let r=0;r<2;r++){let i=r===0?-1:1,a=r===1;e.leg(r,i*(a?.12:.15)+n*.012,t.eyeY-(a?.43:.49)+Math.sin(t.time*2.1+r)*.012*t.motion,(a?.74:.66)+n*.028,a?.8:.65,i*.12,i*.18,1,.15)}}};function m4(e,t,n){s4.begin(t,n),p4[e](s4,n)}var h4=1.22,g4=1.08,_4=new V,v4=new V,y4=new V,b4=new V,x4=new V,S4=new V,C4=new V,w4=new V,T4=new V,E4=new V,e3=new V,t3=new V,n3=new U,r3=new _n,i3=new V(1,0,0),a3=(e,t,n)=>e.set(t[n],t[n+1],t[n+2]);function o3(e,t,n){t3.copy(t).normalize(),e3.copy(n).addScaledVector(t3,-n.dot(t3)),e3.lengthSq()<1e-8&&e3.set(0,1,0).addScaledVector(t3,-t3.y),e3.lengthSq()<1e-8&&e3.set(1,0,0),e3.normalize(),E4.crossVectors(e3,t3),e.setFromRotationMatrix(n3.makeBasis(E4,e3,t3))}function s3(e,t,n,r,i,a){w4.subVectors(t,e);let o=w4.length();o<1e-5?w4.set(0,-1,0):w4.divideScalar(o);let s=Math.min(a,Math.max(1,o/(n+r))),c=n*s,l=r*s;o=Math.min(c+l-1e-4,Math.max(Math.abs(c-l)+.03,o));let u=gn.clamp((c*c+o*o-l*l)/(2*c*o),-1,1);return T4.copy(i).addScaledVector(w4,-i.dot(w4)),T4.lengthSq()<1e-8&&T4.set(0,0,1).addScaledVector(w4,-w4.z),T4.normalize(),y4.copy(e).addScaledVector(w4,c*u).addScaledVector(T4,c*Math.sqrt(1-u*u)),b4.copy(e).addScaledVector(w4,o),s}var c3=class{group=new mi;bones=[];geometries=[];materials=[];skeleton;thumbRest=[new _n,new _n];constructor(){for(let e=0;e<p2.count;e++)this.bones.push(new rl);this.buildHierarchy();let{main:e,band:t}=E2(),n=new _u({vertexColors:!0,roughness:.82,metalness:0}),r=new _u({color:0xeef2f7,roughness:.28,metalness:.15,emissive:0x9aa4b4,emissiveIntensity:.55});this.geometries.push(e,t),this.materials.push(n,r),this.skeleton=new sl(this.bones,this.bones.map(()=>new U));let i=new U;for(let e=0;e<2;e++){let t=new nl(this.geometries[e],this.materials[e]);t.bind(this.skeleton,i),t.frustumCulled=!1,this.group.add(t)}}apply(e,t){for(let n=0;n<2;n++)this.applyArm(e,t,n);for(let n=0;n<2;n++)this.applyLeg(e,t,n);this.applyTorso(e,t)}dispose(){for(let e of this.geometries)e.dispose();for(let e of this.materials)e.dispose();this.skeleton.dispose(),this.group.clear()}buildHierarchy(){let e=this.bones;this.group.add(e[p2.torso]);for(let t=0;t<2;t++){let n=t===0?-1:1,r=p2.arm[t],i=p2.leg[t];this.group.add(e[r+m2.upper],e[r+m2.fore],e[r+m2.hand]),this.group.add(e[i+h2.thigh],e[i+h2.shin],e[i+h2.foot]);let a=e[r+m2.hand];for(let t=0;t<g2.length;t++){let i=e[r+m2.finger+t*2],o=e[r+m2.finger+t*2+1];i.position.set(g2[t].x*n,0,g2[t].z),o.position.set(0,0,g2[t].a),i.add(o),a.add(i)}let o=e[r+m2.thumb];o.position.set(_2.base[0]*n,_2.base[1],_2.base[2]),t3.set(_2.direction[0]*n,_2.direction[1],_2.direction[2]),e3.set(_2.back[0]*n,_2.back[1],_2.back[2]);let s=e[r+m2.thumbTip];s.position.set(0,0,_2.a),o.add(s),a.add(o),o3(this.thumbRest[t],w4.copy(t3),T4.copy(e3))}}applyArm(e,t,n){let r=n*22,i=p2.arm[n];a3(_4,e,r+Y.shoulder).add(t),a3(v4,e,r+Y.wrist).add(t),a3(x4,e,r+Y.pole),a3(S4,e,r+Y.fingers),a3(C4,e,r+Y.back);let a=s3(_4,v4,f2.upperArm,f2.forearm,x4,h4),o=a,s=e[r+Y.elbowWeight];s>.001&&(y4.lerp(a3(w4,e,r+Y.elbow).divideScalar(s).add(t),s*s*s),b4.lerp(v4,s),a=y4.distanceTo(_4)/f2.upperArm,o=b4.distanceTo(y4)/f2.forearm);let c=1-.1*s,l=this.bones[i+m2.upper];l.position.copy(_4),l.scale.set(c,c,a),o3(l.quaternion,w4.subVectors(y4,_4),x4);let u=this.bones[i+m2.fore];u.position.copy(y4),u.scale.set(c,c,o),o3(u.quaternion,w4.subVectors(b4,y4),C4);let d=this.bones[i+m2.hand];d.position.copy(b4),o3(d.quaternion,S4,C4);let f=e[r+Y.curl],p=e[r+Y.spread]*(n===0?-1:1),m=e[r+Y.thumb];for(let e=0;e<g2.length;e++){let t=f*(.9+e*.07);this.bones[i+m2.finger+e*2].rotation.set(t*.48,p*(.2-e*.14),0,`YXZ`),this.bones[i+m2.finger+e*2+1].rotation.x=t*.56}r3.setFromAxisAngle(i3,m*.55),this.bones[i+m2.thumb].quaternion.copy(this.thumbRest[n]).multiply(r3),this.bones[i+m2.thumbTip].rotation.x=m*.7}applyLeg(e,t,n){let r=44+n*15,i=p2.leg[n];a3(_4,e,r+e4.hip).add(t),a3(v4,e,r+e4.ankle).add(t),a3(x4,e,r+e4.knee);let a=s3(_4,v4,f2.thigh,f2.shin,x4,g4),o=this.bones[i+h2.thigh];o.position.copy(_4),o.scale.z=a,o3(o.quaternion,w4.subVectors(y4,_4),x4);let s=this.bones[i+h2.shin];s.position.copy(y4),s.scale.z=a,o3(s.quaternion,w4.subVectors(b4,y4),x4);let c=this.bones[i+h2.foot];c.position.copy(b4),a3(S4,e,r+e4.toe),a3(C4,e,r+e4.up),o3(c.quaternion,S4,C4)}applyTorso(e,t){let n=this.bones[p2.torso];a3(n.position,e,t4.chest).add(t),a3(e3,e,t4.up).normalize(),a3(t3,e,t4.forward),t3.addScaledVector(e3,-t3.dot(e3)).normalize(),E4.crossVectors(e3,t3),n.quaternion.setFromRotationMatrix(n3.makeBasis(E4,e3,t3))}},X={halfWidth:.35,standHeight:1.8,crouchHeight:.9,eyeHeight:1.62,crouchEyeHeight:.72,walkSpeed:5.2,sprintSpeed:8.4,flowBonus:2.1,crouchSpeed:3,backpedalScale:.8,accelLow:48,accelHigh:13,friction:36,overspeedFriction:5,turnRate:13,reverseBrake:46,airTurnRate:2.6,airAccel:14,airControlSpeed:6,airBrake:9,jumpVelocity:8.4,springboardVelocity:11.8,gravityRise:24,gravityFall:30,jumpCutScale:2.2,terminalVelocity:42,coyoteTime:.12,jumpBufferTime:.14,stepHeight:.4,slideMinSpeed:5.6,slideBoost:1.3,slideBoostCooldown:1.1,slideFriction:4.2,slideTurnRate:1.7,slideMinTime:.42,slideMaxTime:1.5,slideEndSpeed:3.2,slideBufferTime:.3,wallRunMinSpeed:5.5,wallRunDuration:1.75,wallRunEarlyGravity:3.5,wallRunLateGravity:9,wallRunLateAfter:1,wallRunReach:.9,wallRunLimit:3,wallJumpPush:6,wallJumpUp:8,wallCoyoteTime:.18,wallJumpDelay:.28,springboardRunUp:4.5,vaultMinHeight:.42,vaultMaxHeight:1.35,vaultMaxDepth:2.4,vaultReach:1,mantleMinHeight:.4,mantleMaxHeight:2.2,mantleReach:.45,walkOffGrace:.8,hardLandingSpeed:16.5,hardLandingStun:.35,killFall:11,zipGrabRadius:1.35,zipHang:2.05,zipMinSpeed:9,zipMaxSpeed:19,zipBoost:5},l3=[`ground`,`air`,`slide`,`crouch`,`wallrun`,`vault`,`mantle`,`zipline`],u3={ground:13,air:10,slide:15,crouch:12,wallrun:14,vault:24,mantle:22,zipline:16},d3=Math.PI/2,f3=.14,p3=.18,m3=.42,h3=class{value=0;velocity=0;step(e){let t=Math.max(1,Math.ceil(e*120)),n=e/t;for(let e=0;e<t;e++)this.velocity+=(-150*this.value-17*this.velocity)*n,this.value+=this.velocity*n}reset(){this.value=this.velocity=0}},g3=class{root=new mi;rig=new c3;weights=new Float32Array(l3.length);blended=new Float32Array(n4);scratch=new Float32Array(n4);swung=new Float32Array(n4);hanging=new Float32Array(n4);lastFeet=new V;mantleStart=new V;liftSpring=new h3;dipSpring=new h3;lastState=null;needsSnap=!0;moveX=0;moveZ=-1;legOffset=0;mantleTop=0;sinceZip=1/0;context={yaw:0,pitch:0,eyeX:0,eyeY:1.62,eyeZ:0,speed:0,verticalSpeed:0,cycle:0,time:0,motion:1,lift:0,dip:0,legYaw:0,backward:!1,airTime:0,airLead:1,wallSide:1,wallYaw:0,vaultU:0,mantleU:0,ledgeHeight:0,ledgeAhead:.5,mantleYaw:0,zipYaw:0,zipSlope:-.19};constructor(){this.root.name=`first-person-body`,this.root.add(this.rig.group),this.rig.group.visible=!1}handleEvent(e){switch(e.type){case`jump`:this.liftSpring.velocity+=e.kind===`ground`||e.kind===`coyote`||e.kind===`slide`?1.5:2.2;break;case`land`:{let t=v0(e.impact/16,.15,1.3);this.dipSpring.velocity+=t*(e.kind===`hard`?2.6:e.kind===`roll`?2.2:1.5);break}case`bonk`:this.liftSpring.velocity+=2.4;break;case`wallRunStart`:this.context.wallSide=e.side;break;case`respawn`:this.needsSnap=!0}}update(e){let t=v0(e.dt,0,.1),{feet:n,pose:r}=e,i=this.context,a=n.x-this.lastFeet.x,o=n.y-this.lastFeet.y,s=n.z-this.lastFeet.z,c=this.needsSnap||Math.hypot(a,o,s)>4;c&&this.reset(e);let l=e.state!==this.lastState;i.yaw=r.yaw,i.pitch=r.pitch,i.eyeX=r.x-n.x,i.eyeY=r.y-n.y,i.eyeZ=r.z-n.z,i.speed=e.speed,i.verticalSpeed=e.verticalSpeed,i.time=e.time,i.motion=e.reduceMotion?.35:1,!c&&t>1e-4&&this.trackDirection(a/t,s/t,t),this.trackStride(e),this.trackAir(e,l,t),this.trackActions(e,l,c),this.trackHips(e,t,c),this.liftSpring.step(t),this.dipSpring.step(t),i.lift=this.liftSpring.value*(e.reduceMotion?.35:1),i.dip=this.dipSpring.value*(e.reduceMotion?.4:1),this.blend(e.state,t,c),this.trackRelease(e.state,t),this.rig.apply(this.blended,n),this.rig.group.visible=!0,this.lastState=e.state,this.lastFeet.set(n.x,n.y,n.z)}dispose(){this.rig.dispose(),this.root.clear(),this.root.removeFromParent()}reset(e){this.needsSnap=!1,this.liftSpring.reset(),this.dipSpring.reset(),this.lastState=null,this.lastFeet.set(e.feet.x,e.feet.y,e.feet.z),this.moveX=-Math.sin(e.pose.yaw),this.moveZ=-Math.cos(e.pose.yaw),this.legOffset=0,this.sinceZip=1/0;let t=this.context;t.airTime=+(e.state===`air`),t.cycle=0}trackDirection(e,t,n){let r=Math.hypot(e,t);if(r<.8)return;let i=1-Math.exp(-18*n);this.moveX+=(e/r-this.moveX)*i,this.moveZ+=(t/r-this.moveZ)*i}trackStride(e){(e.state===`ground`||e.state===`wallrun`||e.state===`crouch`)&&e.speed>.8&&(this.context.cycle=((e.foot===1?0:1)+e.stridePhase)/2)}trackAir(e,t,n){let r=this.context;e.state===`air`&&(t&&(r.airTime=0,r.airLead=Math.cos(r.cycle*Math.PI*2)>=0?1:-1),r.airTime+=n)}trackActions(e,t,n){let r=this.context,i=Math.atan2(-this.moveX,-this.moveZ);if(e.state===`wallrun`&&(e.wallSide!==0&&(r.wallSide=e.wallSide),r.wallYaw=Math.round(i/d3)*d3),e.state===`vault`?r.vaultU=e.actionProgress:this.lastState===`vault`&&(r.vaultU=1),e.state===`mantle`){let i=e.actionProgress;if(t){this.mantleStart.copy(n?e.feet:this.lastFeet),this.mantleTop=this.mantleStart.y+1.4;let t=Math.round(e.pose.yaw/d3)*d3;r.mantleYaw=this.lastState===`wallrun`?r.wallYaw:Math.abs(i4(e.pose.yaw-t))<.6?t:e.pose.yaw}if(i>.08&&i<.56){let t=this.mantleStart.y+(e.feet.y-this.mantleStart.y)/C0(i/.6);this.mantleTop=v0(t-.05,this.mantleStart.y+.4,this.mantleStart.y+X.mantleMaxHeight+X.stepHeight)}r.mantleU=i}else this.lastState===`mantle`&&(r.mantleU=1);if((e.state===`mantle`||r.mantleU>0)&&(r.ledgeHeight=this.mantleTop-e.feet.y,r.ledgeAhead=.62-((e.feet.x-this.mantleStart.x)*-Math.sin(r.mantleYaw)+(e.feet.z-this.mantleStart.z)*-Math.cos(r.mantleYaw))),e.state===`zipline`){let n=v0(e.verticalSpeed/Math.max(e.speed,1),-.6,.3);t?(r.zipYaw=e.pose.yaw,r.zipSlope=n):(r.zipYaw=i4(r.zipYaw+i4(i-r.zipYaw)*(1-Math.exp(-9*e.dt))),r.zipSlope=x0(r.zipSlope,n,9,e.dt))}}trackHips(e,t,n){let r=this.context,i=0;if(r.backward=!1,e.speed>1&&(e.state===`ground`||e.state===`crouch`||e.state===`slide`||e.state===`air`)){i=i4(Math.atan2(-this.moveX,-this.moveZ)-e.pose.yaw),e.state!==`slide`&&Math.abs(i)>1.95&&(r.backward=!0,i=i4(i-Math.PI));let t=e.state===`slide`?1.5:.6;i=v0(i,-t,t)}this.legOffset=n?i:x0(this.legOffset,i,10,t),r.legYaw=e.pose.yaw+this.legOffset}trackRelease(e,t){if(e===`zipline`?this.sinceZip=1/0:this.lastState===`zipline`&&(this.sinceZip=0),this.sinceZip+=t,this.sinceZip>=m3)return;let n=T0(v0(this.sinceZip/f3,0,1)),r=T0(v0((this.sinceZip-p3)/.24,0,1));m4(`zipline`,this.scratch,this.context),f4(this.swung,this.context,!1),f4(this.hanging,this.context,!0);for(let e=0;e<44;e++){let t=b0(b0(this.scratch[e],this.swung[e],n),b0(this.swung[e],this.hanging[e],n),n);this.blended[e]=b0(t,this.blended[e],r)}}blend(e,t,n){let r=0;this.blended.fill(0);for(let i=0;i<l3.length;i++){let a=l3[i],o=+(a===e);this.weights[i]=n?o:x0(this.weights[i],o,u3[e],t);let s=this.weights[i];if(!(s<.002)){m4(a,this.scratch,this.context);for(let e=0;e<n4;e++)this.blended[e]+=this.scratch[e]*s;r+=s}}let i=r>0?1/r:0;for(let e=0;e<n4;e++)this.blended[e]*=i}},_3=.0022,v3=89*Math.PI/180,y3=11,b3=class{yaw=0;pitch=0;eye=X.eyeHeight;roll=0;fov=68;bobWeight=0;dip=0;dipVelocity=0;nod=0;nodVelocity=0;lastFeetY=null;rollTime=1;reset(e){this.yaw=e,this.pitch=0,this.eye=X.eyeHeight,this.roll=0,this.fov=68,this.bobWeight=0,this.dip=this.dipVelocity=this.nod=this.nodVelocity=0,this.lastFeetY=null,this.rollTime=1}look(e,t,n){this.yaw-=e*_3*n,this.pitch=v0(this.pitch-t*_3*n,-v3,v3),this.yaw=Math.atan2(Math.sin(this.yaw),Math.cos(this.yaw))}handleEvent(e){if(e.type===`land`){let t=v0((e.impact-5)/18,0,1);e.kind===`roll`&&(this.rollTime=0),this.dipVelocity-=1.1+t*(e.kind===`hard`?3.4:2.2),this.nodVelocity-=e.kind===`hard`?1.3:t*.55}else e.type===`jump`?this.dipVelocity-=e.kind===`springboard`?1.4:.55:e.type===`bonk`&&(this.nodVelocity+=.6)}update(e,t){let n=t.reduceMotion,r=+!n,i=X.eyeHeight;if(t.state===`vault`?i=1.3:t.state===`mantle`?i=1.15:t.height<X.standHeight-.01&&(i=X.crouchEyeHeight),this.eye=x0(this.eye,i,t.lowCeiling&&i===X.crouchEyeHeight?40:16,e),this.lastFeetY!==null&&t.state!==`vault`&&t.state!==`mantle`){let e=t.feet.y-this.lastFeetY;e>.08&&e<=X.stepHeight+.01&&(t.state===`ground`||t.state===`slide`)&&(this.dip-=e)}this.lastFeetY=t.feet.y;let a=2*Math.sqrt(190)*.82,o=Math.max(1,Math.ceil(e/(1/120))),s=e/o;for(let e=0;e<o;e++)this.dipVelocity+=(-190*this.dip-a*this.dipVelocity)*s,this.dip+=this.dipVelocity*s,this.nodVelocity+=(-190*this.nod-a*this.nodVelocity)*s,this.nod+=this.nodVelocity*s;let c=n?.3:1,l=t.state===`ground`&&t.speed>1.2;this.bobWeight=x0(this.bobWeight,l?v0(t.speed/X.sprintSpeed,0,1.15):0,9,e);let u=-Math.abs(Math.sin(t.stridePhase*Math.PI))*.062*this.bobWeight*r+.028*this.bobWeight*r,d=Math.sin(t.stridePhase*Math.PI)*t.foot*.024*this.bobWeight*r,f=-t.strafe*.02*r*(t.state===`ground`||t.state===`air`);t.wallSide!==0&&(f=-t.wallSide*(n?.04:.17)),t.state===`slide`&&(f+=.045*r),t.state===`vault`&&(f+=Math.sin(t.actionProgress*Math.PI)*.1*r),this.roll=x0(this.roll,f,10,e);let p=this.nod*c*.5;t.state===`vault`&&(p-=Math.sin(t.actionProgress*Math.PI)*(n?.03:.12)),t.state===`mantle`&&(p-=Math.sin(t.actionProgress*Math.PI)*(n?.04:.17)),this.rollTime<1&&(this.rollTime=Math.min(1,this.rollTime+e/.55),p-=Math.sin(this.rollTime*Math.PI)*(n?.08:.55));let m=68+v0((t.speed-X.walkSpeed)/(X.sprintSpeed+X.flowBonus-X.walkSpeed),0,1.25)*y3*(n?.25:1);t.state===`zipline`&&(m+=n?2:6),this.fov=x0(this.fov,m,5,e);let h=Math.cos(this.yaw),g=-Math.sin(this.yaw);return{x:t.feet.x+h*d,y:t.feet.y+this.eye+u+b0(0,this.dip,c),z:t.feet.z+g*d,yaw:this.yaw,pitch:v0(this.pitch+p,-v3,v3),roll:this.roll,fov:this.fov}}},x3=[[.08,.085,.4,.23],[-.66,.15,.2,.11],[-1.3,.08,.5,.28],[-1.9,.23,.2,.1],[-2.45,.09,.4,.2],[-3.05,.26,.22,.12],[2.55,.08,.44,.23],[1.95,.17,.26,.14],[1.22,.07,.42,.21],[.7,.24,.17,.09],[-.25,.4,.13,.065],[-2.05,.48,.18,.085],[1.5,.58,.15,.07]],S3=x3.length;function C3(e=3){let t=tv(e),n=[],r=[];for(let[e,i,a,o]of x3){n.push(new sr(e,i,a,o));for(let e=0;e<8;e++){let n=e/7*2-1+(t()-.5)*.14,s=1-.62*n*n,c=Math.max(a/8*1.7,o*(.34+t()*.2)*s);r.push(new sr(n*a*.86,i+c*.35+t()*o*.14*s,c,0))}let s=(t()-.5)*.7;for(let e=0;e<3;e++){let n=s+(e-1)*.3+(t()-.5)*.18,c=o*(.27+t()*.2)*(e===1?1.25:1);r.push(new sr(n*a,i+o*(.42+t()*.18)*(e===1?1.15:.85),c,0))}}return{banks:n,lobes:r}}var w3={skyZenith:new W(`#1560c4`),skyMid:new W(`#429bee`),skyHorizon:new W(`#cde5fb`),skyGround:new W(`#bdc7d4`),sun:new W(`#ffefc6`),cloudLight:new W(`#ffffff`),cloudShade:new W(`#a9c3e8`),hemiSky:new W(`#e2ebfb`),hemiGround:new W(`#c4c6cc`)},T3=`
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,E3=`
uniform vec3 uSunDirection;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uGround;
uniform vec3 uSunColor;
uniform vec3 uCloudLight;
uniform vec3 uCloudShade;
uniform float uSunDisk;
uniform float uSkyline;
uniform vec4 uBanks[BANK_COUNT];
uniform vec4 uLobes[BANK_COUNT * LOBES_PER_BANK];
varying vec3 vDirection;

const float PI_ = 3.14159265;

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash13(i + vec3(0, 0, 0)), hash13(i + vec3(1, 0, 0)), f.x),
        mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x),
        mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

float fbm(vec3 p) {
  float amplitude = 0.5;
  float total = 0.0;
  for (int i = 0; i < 4; i++) {
    total += amplitude * valueNoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    amplitude *= 0.5;
  }
  return total;
}

struct Cloud {
  float thickness; // > 0 inside the cloud
  vec3 normal;     // x right, y up, z toward the viewer
  float rise;      // 0 at the base, 1 at the top of the bank
};

/** Merge the lobes of every bank near direction (azimuth, elevation) with a soft maximum. */
Cloud cumulus(float azimuth, float elevation, float ragged) {
  Cloud cloud = Cloud(-1.0, vec3(0.0, 0.0, 1.0), 0.0);
  float weightSum = 0.0;
  vec3 normalSum = vec3(0.0);
  float best = -1.0;
  for (int b = 0; b < BANK_COUNT; b++) {
    vec4 bank = uBanks[b];
    float dx = mod(azimuth - bank.x + PI_, 2.0 * PI_) - PI_;
    float squash = cos(elevation);
    if (abs(dx) * squash > bank.z * 1.4 || elevation < bank.y - 0.02 || elevation > bank.y + bank.w * 1.6) continue;
    // Each bank is shaped on its own, so one bank's flat base cannot slice a slot through another.
    float bankBest = -1.0;
    float bankRise = 0.0;
    float bankWeight = 0.0;
    vec3 bankNormal = vec3(0.0);
    for (int i = 0; i < LOBES_PER_BANK; i++) {
      vec4 lobe = uLobes[b * LOBES_PER_BANK + i];
      vec2 offset = vec2((dx - lobe.x) * squash, elevation - lobe.y) / lobe.z;
      float d = length(offset) + ragged;
      float inside = (1.0 - d) * lobe.z;
      if (inside <= -0.02) continue;
      float dome = sqrt(max(0.0, 1.0 - min(d * d, 1.0)));
      float w = exp(min(inside + dome * lobe.z * 0.6, 0.4) * 110.0);
      bankWeight += w;
      bankNormal += w * vec3(offset, dome + 0.15);
      if (inside > bankBest) {
        bankBest = inside;
        bankRise = clamp((elevation - bank.y) / bank.w, 0.0, 1.0);
      }
    }
    // Flat bottom.
    float clipped = min(bankBest, (elevation - bank.y) * 0.9 + 0.004);
    if (clipped > best) {
      best = clipped;
      cloud.rise = bankRise;
    }
    if (clipped > -0.02) {
      weightSum += bankWeight;
      normalSum += bankNormal;
    }
  }
  cloud.thickness = best;
  if (weightSum > 0.0) cloud.normal = normalize(normalSum / weightSum);
  return cloud;
}

void main() {
  vec3 d = normalize(vDirection);
  float h = clamp(d.y, 0.0, 1.0);

  vec3 color = mix(uHorizon, uMid, smoothstep(0.0, 0.3, h));
  color = mix(color, uZenith, smoothstep(0.18, 0.85, h));

  float towardSun = max(dot(d, uSunDirection), 0.0);
  // A wide, soft glow washes the sky paler around the sun.
  color = mix(color, vec3(0.74, 0.86, 1.0), pow(towardSun, 6.0) * 0.55);
  color += uSunColor * pow(towardSun, 48.0) * 0.3;

  // Thin, stretched cirrus high up.
  if (d.y > 0.1) {
    vec3 q = vec3(d.x * 2.1 + d.z * 0.9, d.y * 6.0, d.z * 1.1 - d.x * 0.6) * 1.9;
    float wisps = smoothstep(0.52, 0.82, fbm(q + valueNoise(q * 0.8) * 1.4));
    color = mix(color, uCloudLight, wisps * 0.18 * smoothstep(0.1, 0.4, d.y));
  }

  // Cumulus banks.
  if (d.y > -0.005 && d.y < 0.75) {
    float azimuth = atan(d.x, -d.z);
    float elevation = asin(clamp(d.y, -1.0, 1.0));
    // Cauliflower edges: rounded noise at two sizes pushes each lobe's outline in and out.
    float ragged = (valueNoise(d * 30.0) - 0.5) * 0.55 + (valueNoise(d * 78.0) - 0.5) * 0.22;
    Cloud cloud = cumulus(azimuth, elevation, ragged);
    float density = smoothstep(-0.003, 0.012, cloud.thickness);
    if (density > 0.001) {
      // The sun is high, so light each lobe mostly from above, leaning toward the sun's side.
      float sunSide = sin(atan(uSunDirection.x, -uSunDirection.z) - azimuth);
      vec3 light = normalize(vec3(sunSide * 0.45, 0.85, 0.4));
      float diffuse = dot(cloud.normal, light) * 0.5 + 0.5;
      float grain = valueNoise(d * 55.0) - 0.5;
      float lit = clamp(diffuse * 0.82 + cloud.rise * 0.55 - 0.2 + grain * 0.14, 0.0, 1.0);
      vec3 shaded = mix(uCloudShade, uCloudLight * 1.06, smoothstep(0.2, 0.95, lit));
      // Bright fringes on thin edges, warmer toward the sun.
      shaded += uSunColor * (0.04 + pow(towardSun, 8.0) * 0.4) * (1.0 - smoothstep(0.0, 0.03, cloud.thickness));
      color = mix(color, shaded, density * smoothstep(0.0, 0.05, d.y) * 0.97);
    }
  }

  // Haze thickens toward the horizon.
  color = mix(color, uHorizon, (1.0 - smoothstep(0.0, 0.09, d.y)) * 0.8);

  float disk = smoothstep(0.99962, 0.9998, dot(d, uSunDirection));
  color += uSunColor * uSunDisk * (disk * 18.0 + pow(towardSun, 900.0) * 2.2);

  if (d.y < 0.0) {
    color = mix(uHorizon, uGround, smoothstep(0.0, 0.22, -d.y));
  }

  // A faint city silhouette so glass has something to reflect besides sky.
  if (uSkyline > 0.5 && d.y < 0.16 && d.y > -0.12) {
    float around = atan(d.z, d.x) * 34.0;
    float cell = floor(around);
    float top = 0.012 + pow(hash13(vec3(cell, 4.0, 1.0)), 2.5) * 0.14;
    float gap = step(0.08, fract(around));
    if (d.y < top && gap > 0.5) {
      vec3 silhouette = mix(uGround * 0.78, uHorizon, hash13(vec3(cell, 9.0, 2.0)) * 0.5);
      color = mix(color, silhouette, 0.62);
    }
  }

  gl_FragColor = vec4(color, 1.0);
}
`;function e6(e){let t=C3();return new hu({name:`VermilionSky`,defines:{BANK_COUNT:S3,LOBES_PER_BANK:11},vertexShader:T3,fragmentShader:E3,side:1,depthWrite:!1,depthTest:!1,fog:!1,uniforms:{uSunDirection:{value:e.sunDirection.clone()},uZenith:{value:w3.skyZenith.clone()},uMid:{value:w3.skyMid.clone()},uHorizon:{value:w3.skyHorizon.clone()},uGround:{value:w3.skyGround.clone()},uSunColor:{value:w3.sun.clone()},uCloudLight:{value:w3.cloudLight.clone()},uCloudShade:{value:w3.cloudShade.clone()},uSunDisk:{value:+!!e.sunDisk},uSkyline:{value:+!!e.skyline},uBanks:{value:t.banks},uLobes:{value:t.lobes}}})}var t6=(e,t,n)=>{let r=new Tf(t,{type:_,generateMipmaps:!1,minFilter:s,magFilter:s}),i=new au(10,32,16),a=e6(n),o=new Ci,c=new _c(i,a);return c.frustumCulled=!1,o.add(c),new cf(.1,100,r).update(e,o),i.dispose(),a.dispose(),r};function n6(e,t){let n=t6(e,768,{sunDirection:t,sunDisk:!0,skyline:!1}),r=t6(e,256,{sunDirection:t,sunDisk:!1,skyline:!0}),i=new Ep(e),a=i.fromCubemap(r.texture);return i.dispose(),r.dispose(),{background:n.texture,environment:a.texture,dispose(){n.dispose(),a.dispose()}}}var r6=1,i6=3.5,a6=.48,o6={high:{size:2048,half:56,radius:1.2},low:{size:1024,half:34,radius:1}},s6=130,c6=290,l6=class{sunDirection=new V(.36,.8,.48).normalize();renderer;scene;sun=new rf(w3.sun,i6);fill=new rf(0xdde9ff,.7);hemisphere=new hd(w3.hemiSky,w3.hemiGround,.95);sky;fog=new Si(w3.skyHorizon.clone(),100,920);overlayLights=[];overlays=[];shadow=o6.high;lightRight=new V;lightUp=new V;snapped=new V;rebake=()=>{this.sky=n6(this.renderer,this.sunDirection),this.scene.background=this.sky.background,this.scene.environment=this.sky.environment;for(let e of this.overlays)e.environment=this.sky.environment};constructor(e,t){this.renderer=e,this.scene=t,e.outputColorSpace=ft,e.toneMapping=7,e.toneMappingExposure=r6,e.shadowMap.enabled=!0,e.shadowMap.type=1,this.sky=n6(e,this.sunDirection),t.background=this.sky.background,t.environment=this.sky.environment,t.environmentIntensity=a6,t.fog=this.fog,this.lightRight.crossVectors(pi.DEFAULT_UP,this.sunDirection).normalize(),this.lightUp.crossVectors(this.sunDirection,this.lightRight).normalize(),this.fill.position.set(-.78,.34,-.52),this.configureShadow(),t.add(this.sun,this.sun.target,this.fill,this.hemisphere),this.update(new V(0,24,0)),e.domElement.addEventListener(`webglcontextrestored`,this.rebake)}addOverlayLights(e){let t=new rf(w3.sun,i6*.92);t.position.copy(this.sunDirection);let n=this.fill.clone(),r=this.hemisphere.clone();e.add(t,n,r),e.environment=this.sky.environment,e.environmentIntensity=a6,this.overlayLights.push(t,n,r),this.overlays.push(e)}update(e){let t=this.shadow.half*2/this.shadow.size,n=e.dot(this.lightRight),r=e.dot(this.lightUp);this.snapped.copy(e).addScaledVector(this.lightRight,Math.round(n/t)*t-n).addScaledVector(this.lightUp,Math.round(r/t)*t-r),this.sun.target.position.copy(this.snapped),this.sun.position.copy(this.snapped).addScaledVector(this.sunDirection,s6),this.sun.target.updateMatrixWorld()}setQuality(e){this.shadow=o6[e],this.configureShadow(),this.fog.color.copy(w3.skyHorizon),e===`low`&&u6(this.fog.color,r6)}dispose(){this.renderer.domElement.removeEventListener(`webglcontextrestored`,this.rebake),this.sun.shadow.map?.dispose(),this.sun.shadow.map=null,this.scene.remove(this.sun,this.sun.target,this.fill,this.hemisphere);for(let e of this.overlayLights)e.removeFromParent();this.overlayLights.length=0;for(let e of this.overlays)e.environment=null;this.overlays.length=0,this.scene.background=null,this.scene.environment=null,this.scene.fog=null,this.sky.dispose(),this.renderer.toneMapping=0}configureShadow(){let{size:e,half:t,radius:n}=this.shadow,r=this.sun;r.castShadow=!0;let i=r.shadow;i.mapSize.x!==e&&(i.mapSize.set(e,e),i.map?.dispose(),i.map=null),i.radius=n,i.bias=-2e-5,i.normalBias=.008;let a=i.camera;a.left=a.bottom=-t,a.right=a.top=t,a.near=1,a.far=c6,a.updateProjectionMatrix()}};function u6(e,t){e.multiplyScalar(t);let n=Math.min(e.r,e.g,e.b),r=n<.08?n-6.25*n*n:.04;e.setRGB(e.r-r,e.g-r,e.b-r);let i=Math.max(e.r,e.g,e.b),a=.76;if(i<a)return;let o=.24,s=1-o*o/(i+o-a);e.multiplyScalar(s/i);let c=1-1/(.15*(i-s)+1);e.setRGB(e.r+(s-e.r)*c,e.g+(s-e.g)*c,e.b+(s-e.b)*c)}var d6=`
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,f6=`
uniform sampler2D tInput;
uniform vec2 uTexel;
uniform float uThreshold;
uniform float uKnee;
varying vec2 vUv;

vec3 tap(vec2 offset) {
  return min(texture2D(tInput, vUv + offset * uTexel).rgb, vec3(8.0));
}

void main() {
  vec3 color = (tap(vec2(-1.0, -1.0)) + tap(vec2(1.0, -1.0)) + tap(vec2(-1.0, 1.0)) + tap(vec2(1.0, 1.0))) * 0.25;
  float brightness = max(color.r, max(color.g, color.b));
  float soft = clamp(brightness - uThreshold + uKnee, 0.0, 2.0 * uKnee);
  soft = soft * soft / (4.0 * uKnee + 1e-4);
  float contribution = max(soft, brightness - uThreshold) / max(brightness, 1e-4);
  gl_FragColor = vec4(color * contribution, 1.0);
}
`,p6=`
uniform sampler2D tInput;
uniform vec2 uDirection;
varying vec2 vUv;

void main() {
  vec3 sum = texture2D(tInput, vUv).rgb * 0.227027;
  sum += texture2D(tInput, vUv + uDirection * 1.384615).rgb * 0.316216;
  sum += texture2D(tInput, vUv - uDirection * 1.384615).rgb * 0.316216;
  sum += texture2D(tInput, vUv + uDirection * 3.230769).rgb * 0.070270;
  sum += texture2D(tInput, vUv - uDirection * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(sum, 1.0);
}
`,m6=`
uniform sampler2D tScene;
uniform sampler2D tBloomNear;
uniform sampler2D tBloomWide;
uniform float uBlur;
uniform float uAspect;
uniform float uBloom;
uniform float uVignette;
uniform float uSaturation;
uniform float uContrast;
varying vec2 vUv;

float noise(vec2 pixel) {
  return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
}

void main() {
  vec2 fromCentre = vUv - 0.5;
  // 0 at the centre, 1 in the corners.
  float radius = length(fromCentre * vec2(uAspect, 1.0)) / length(vec2(uAspect, 1.0) * 0.5);

  vec3 color = texture2D(tScene, vUv).rgb;

  // Speed streaks: only toward the edges, so the point being run at stays sharp.
  float strength = uBlur * smoothstep(0.34, 1.0, radius);
  if (strength > 0.002) {
    float jitter = noise(gl_FragCoord.xy);
    vec3 sum = color;
    for (int i = 1; i < 11; i++) {
      float t = (float(i) - jitter) / 10.0;
      sum += texture2D(tScene, vUv - fromCentre * t * strength * 0.072).rgb;
    }
    color = sum / 11.0;
  }

  vec3 bloom = texture2D(tBloomNear, vUv).rgb * 0.55 + texture2D(tBloomWide, vUv).rgb * 0.75;
  color += bloom * uBloom;

  color *= 1.0 - uVignette * smoothstep(0.42, 1.12, radius);

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>

  // Mild grade in display space: a touch of contrast and saturation, shadows leaning blue.
  vec3 graded = gl_FragColor.rgb;
  float luma = dot(graded, vec3(0.2126, 0.7152, 0.0722));
  graded = mix(vec3(luma), graded, uSaturation);
  graded = (graded - 0.5) * uContrast + 0.5;
  graded += vec3(-0.008, 0.001, 0.014) * (1.0 - smoothstep(0.1, 0.75, luma));
  graded += (noise(gl_FragCoord.xy + 17.0) - 0.5) / 255.0;
  gl_FragColor.rgb = clamp(graded, 0.0, 1.0);
}
`,h6=(e,t)=>new lr(1,1,{type:_,samples:e,depthBuffer:t,stencilBuffer:!1,generateMipmaps:!1,minFilter:s,magFilter:s}),g6=class{enabled=!0;renderer;sceneTarget=h6(4,!0);nearA=h6(0,!1);nearB=h6(0,!1);wideA=h6(0,!1);wideB=h6(0,!1);quad;quadScene=new Ci;quadCamera=new tf(-1,1,1,-1,0,1);bright;blur;composite;width=1;height=1;supported;constructor(e){this.renderer=e,this.supported=e.extensions.has(`EXT_color_buffer_float`)||e.extensions.has(`EXT_color_buffer_half_float`),this.sceneTarget.samples=Math.min(4,e.capabilities.maxSamples);let t=new xo;t.setAttribute(`position`,new ro(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),this.bright=new hu({name:`BloomBright`,vertexShader:d6,fragmentShader:f6,uniforms:{tInput:{value:null},uTexel:{value:new B},uThreshold:{value:1.05},uKnee:{value:.45}},depthTest:!1,depthWrite:!1}),this.blur=new hu({name:`BloomBlur`,vertexShader:d6,fragmentShader:p6,uniforms:{tInput:{value:null},uDirection:{value:new B}},depthTest:!1,depthWrite:!1}),this.composite=new hu({name:`Composite`,vertexShader:d6,fragmentShader:m6,uniforms:{tScene:{value:this.sceneTarget.texture},tBloomNear:{value:this.nearA.texture},tBloomWide:{value:this.wideA.texture},uBlur:{value:0},uAspect:{value:16/9},uBloom:{value:.32},uVignette:{value:.2},uSaturation:{value:1.07},uContrast:{value:1.045}},depthTest:!1,depthWrite:!1}),this.quad=new _c(t,this.composite),this.quad.frustumCulled=!1,this.quadScene.add(this.quad);let n=e.getSize(new B);this.setSize(n.x||1,n.y||1,e.getPixelRatio())}setSize(e,t,n){this.width=Math.max(1,Math.floor(e*n)),this.height=Math.max(1,Math.floor(t*n)),this.sceneTarget.setSize(this.width,this.height);let r=Math.max(1,this.width>>2),i=Math.max(1,this.height>>2);this.nearA.setSize(r,i),this.nearB.setSize(r,i);let a=Math.max(1,r>>1),o=Math.max(1,i>>1);this.wideA.setSize(a,o),this.wideB.setSize(a,o)}render(e,t,n,r,i){let a=this.renderer,o=a.getRenderTarget(),s=a.autoClear,c=a.info.autoReset;a.info.autoReset=!1,a.info.reset(),a.autoClear=!0,this.enabled&&this.supported?(a.setRenderTarget(this.sceneTarget),a.render(e,t),this.bloom(),this.compose(i,o)):(a.setRenderTarget(o),a.render(e,t)),a.autoClear=!1,a.clearDepth(),a.render(n,r),a.setRenderTarget(o),a.autoClear=s,a.info.autoReset=c}dispose(){this.sceneTarget.dispose(),this.nearA.dispose(),this.nearB.dispose(),this.wideA.dispose(),this.wideB.dispose(),this.quad.geometry.dispose(),this.bright.dispose(),this.blur.dispose(),this.composite.dispose()}bloom(){this.bright.uniforms.tInput.value=this.sceneTarget.texture,this.bright.uniforms.uTexel.value.set(1/this.width,1/this.height),this.draw(this.bright,this.nearA),this.blurPass(this.nearA,this.nearB),this.blur.uniforms.tInput.value=this.nearA.texture,this.blur.uniforms.uDirection.value.set(0,0),this.draw(this.blur,this.wideA),this.blurPass(this.wideA,this.wideB)}blurPass(e,t){let n=this.blur.uniforms;n.tInput.value=e.texture,n.uDirection.value.set(1/e.width,0),this.draw(this.blur,t),n.tInput.value=t.texture,n.uDirection.value.set(0,1/e.height),this.draw(this.blur,e)}compose(e,t){let n=this.composite.uniforms,r=e.reduceMotion?0:gn.smoothstep(e.speed,.3,1);n.uBlur.value=r,n.uAspect.value=this.width/this.height,this.draw(this.composite,t)}draw(e,t){this.quad.material=e,this.renderer.setRenderTarget(t),this.renderer.render(this.quadScene,this.quadCamera)}};function Z(e,t=``,...n){let r=document.createElement(e);t&&(r.className=t);for(let e of n)e!=null&&e!==!1&&r.append(e);return r}var _6=e=>Z(`kbd`,`key`,e);function v6(e){let t=[],n=e.split(/\[([^\]]+)\]/);for(let e=0;e<n.length;e++){let r=n[e];r&&t.push(e%2==1?_6(r):document.createTextNode(r))}return t}var y6=`http://www.w3.org/2000/svg`;function b6(e){let t=document.createElementNS(y6,`svg`);t.setAttribute(`class`,e),t.setAttribute(`viewBox`,`0 0 24 24`),t.setAttribute(`aria-hidden`,`true`),t.setAttribute(`focusable`,`false`);let n=document.createElementNS(y6,`path`);return n.setAttribute(`d`,`M4 12h15M13 5l7 7-7 7`),t.appendChild(n),t}var x6={vault:`Vault`,climb:`Climb`,zipline:`Grab cable`},S6=`[Space] leap off`,C6=`[Space] leap off  ·  [C] drop`,w6=2.5,T6=.25,E6=2.8,eb=1.1,tb=.3,nb=.45,rb=.28;function ib(e,t){e.classList.remove(t),e.offsetWidth,e.classList.add(t)}var ab=class{element;flash;fade;fadeCaption;vignette;crosshair;sectionCount;sectionName;ticks;clock;timeText;clockNote;toast;toastEyebrow;toastTitle;toastTime;toastSplit;tag;tagText;prompt;hint;flow;flowFill;lastCentis=-1;lastBest=null;lastIdle=null;lastSection=``;lastIndex=-1;lastCount=-1;lastPrompt=null;lastHint=null;lastFlow=-1;fadeLevel=0;fadeTarget=0;fadeInRate=1/nb;toastLeft=0;tagLeft=0;hintLeft=0;handsLeft=0;introPending=!0;constructor(e){this.fadeCaption=Z(`p`,`hud-fade-caption`,`Back to the last checkpoint`),this.fade=Z(`div`,`hud-fade`,this.fadeCaption),this.vignette=Z(`div`,`hud-vignette`),this.crosshair=Z(`div`,`hud-crosshair`),this.sectionCount=document.createTextNode(``),this.sectionName=document.createTextNode(``),this.ticks=Z(`div`,`hud-ticks`);let t=Z(`div`,`hud-chip hud-progress`,Z(`span`,`hud-eyebrow`,this.sectionCount),Z(`strong`,`hud-section`,this.sectionName),this.ticks);this.timeText=document.createTextNode(`00:00.00`),this.clockNote=document.createTextNode(``),this.clock=Z(`div`,`hud-chip hud-clock`,Z(`span`,`hud-time`,this.timeText),Z(`span`,`hud-note`,this.clockNote)),this.toastEyebrow=document.createTextNode(``),this.toastTitle=document.createTextNode(``),this.toastTime=document.createTextNode(``),this.toastSplit=document.createTextNode(``),this.toast=Z(`div`,`hud-toast`,Z(`span`,`hud-toast-eyebrow`,this.toastEyebrow),Z(`strong`,`hud-toast-title`,this.toastTitle),Z(`span`,`hud-toast-meta`,Z(`span`,`hud-toast-time`,this.toastTime),Z(`span`,`hud-toast-split`,this.toastSplit))),this.toast.setAttribute(`role`,`status`),this.tagText=document.createTextNode(``),this.tag=Z(`div`,`hud-tag`,this.tagText),this.prompt=Z(`div`,`hud-chip hud-prompt`),this.hint=Z(`div`,`hud-chip hud-hint`),this.flowFill=Z(`i`,`hud-flow-fill`),this.flow=Z(`div`,`hud-flow`,Z(`div`,`hud-flow-track`,this.flowFill),Z(`span`,`hud-flow-label`,`Momentum`)),this.element=Z(`div`,`hud`,this.vignette,this.crosshair,this.tag,this.prompt,this.hint,this.flow,this.fade,t,this.clock,this.toast),this.element.hidden=!0,this.flash=Z(`div`,`hud-flash`),this.flash.hidden=!0,this.flash.addEventListener(`animationend`,e=>{e.target===this.flash&&(this.flash.hidden=!0)}),e.append(this.element,this.flash),this.reset()}show(){this.element.hidden=!1}hide(){this.element.hidden=!0}reset(){this.fadeLevel=0,this.fadeTarget=0,this.applyFade(),this.toastLeft=0,this.tagLeft=0,this.toast.classList.remove(`is-visible`),this.tag.classList.remove(`is-visible`),this.vignette.classList.remove(`is-hit`),this.prompt.classList.remove(`is-visible`),this.clearHint(),this.handsLeft=0,this.hint.classList.remove(`is-aside`),this.crosshair.classList.remove(`is-ready`),this.flow.classList.remove(`is-visible`,`is-full`),this.flash.hidden=!0,this.introPending=!0,this.lastCentis=-1,this.lastBest=null,this.lastIdle=null,this.lastSection=``,this.lastIndex=-1,this.lastCount=-1,this.lastPrompt=null,this.lastFlow=-1}update(e,t){this.updateClock(e),this.updateProgress(e),this.updatePrompt(e.prompt),this.updateHint(e,t),this.updateFlow(e.flow),this.updateTimers(t),this.introPending&&(this.introPending=!1,e.checkpointIndex===0&&e.time<.5&&this.showToast(`New delivery`,`Reach the Beacon`,`Follow the vermilion`,``))}handleEvent(e){switch(e.type){case`checkpoint`:{let t=Math.max(e.index,this.lastCount-1);this.showToast(`Checkpoint ${e.index} of ${t}`,e.name,m0(e.time),`Split ${m0(e.split)}`);break}case`fall`:this.fadeTarget=1,this.fadeCaption.hidden=!1,this.toastLeft=0,this.toast.classList.remove(`is-visible`);break;case`respawn`:{this.clearHint();let e=this.fadeTarget===1;this.fadeCaption.hidden=!e,this.fadeLevel=1,this.fadeTarget=0,this.fadeInRate=1/(e?nb:rb),this.applyFade();break}case`land`:e.kind===`roll`?this.showTag(`Roll`):e.kind===`hard`&&(this.showTag(`Hard landing`),ib(this.vignette,`is-hit`));break;case`bonk`:ib(this.vignette,`is-hit`);break;case`finish`:this.clearHint(),this.flash.hidden=!1,ib(this.flash,`is-active`)}}dispose(){this.element.remove(),this.flash.remove()}updateClock(e){let t=Math.floor(e.time*100);t!==this.lastCentis&&(this.lastCentis=t,this.timeText.nodeValue=m0(e.time));let n=!e.running&&e.time===0;(n!==this.lastIdle||e.best!==this.lastBest)&&(this.lastIdle=n,this.lastBest=e.best,this.clock.classList.toggle(`is-idle`,n),this.clockNote.nodeValue=n?`Starts when you move`:e.best===null?``:`Best ${m0(e.best)}`)}updateProgress(e){e.sectionName!==this.lastSection&&(this.lastSection=e.sectionName,this.sectionName.nodeValue=e.sectionName);let{checkpointIndex:t,checkpointCount:n}=e;if(n!==this.lastCount&&(this.lastCount=n,this.lastIndex=-1,this.ticks.replaceChildren(...Array.from({length:n},()=>Z(`i`)))),t!==this.lastIndex){this.lastIndex=t,this.sectionCount.nodeValue=`Section ${t+1} of ${n}`;for(let e=0;e<this.ticks.children.length;e++){let n=this.ticks.children[e];n.classList.toggle(`is-done`,e<t),n.classList.toggle(`is-current`,e===t)}}}updatePrompt(e){e!==this.lastPrompt&&(this.lastPrompt=e,e&&this.prompt.replaceChildren(_6(`E`),Z(`span`,``,x6[e])),this.prompt.classList.toggle(`is-visible`,e!==null),this.crosshair.classList.toggle(`is-ready`,e!==null))}updateHint(e,t){let n=e.state===`vault`||e.state===`mantle`;this.handsLeft=n?T6:Math.max(0,this.handsLeft-t);let r=this.handsLeft>0;this.hint.classList.toggle(`is-aside`,r),r||(this.hintLeft=Math.max(0,this.hintLeft-t)),e.state===`mantle`&&(this.hintLeft=0);let i=e.state===`zipline`,a=i?e.dropSafe?C6:S6:e.hint;a!==this.lastHint&&(a===null&&this.hintLeft>0||(this.lastHint=a,a&&this.hint.replaceChildren(...v6(a)),this.hint.classList.toggle(`is-visible`,a!==null),this.hintLeft=a&&!i?w6:0))}clearHint(){this.lastHint=null,this.hintLeft=0,this.hint.classList.remove(`is-visible`)}updateFlow(e){let t=Math.round(Math.min(1,Math.max(0,e))*100);t!==this.lastFlow&&(this.lastFlow=t,this.flowFill.style.transform=`scaleX(${t/100})`,this.flow.classList.toggle(`is-visible`,t>4),this.flow.classList.toggle(`is-full`,t>=100))}updateTimers(e){this.toastLeft>0&&(this.toastLeft-=e,this.toastLeft<=0&&this.toast.classList.remove(`is-visible`)),this.tagLeft>0&&(this.tagLeft-=e,this.tagLeft<=0&&this.tag.classList.remove(`is-visible`)),this.fadeLevel!==this.fadeTarget&&(this.fadeLevel=this.fadeTarget>this.fadeLevel?Math.min(this.fadeTarget,this.fadeLevel+e/tb):Math.max(this.fadeTarget,this.fadeLevel-e*this.fadeInRate),this.applyFade())}applyFade(){let e=this.fadeLevel;this.fade.hidden=e<=0,this.fade.style.opacity=e.toFixed(3)}showToast(e,t,n,r){this.toastEyebrow.nodeValue=e,this.toastTitle.nodeValue=t,this.toastTime.nodeValue=n,this.toastSplit.nodeValue=r,this.toastLeft=E6,ib(this.toast,`is-visible`)}showTag(e){this.tagText.nodeValue=e,this.tagLeft=eb,ib(this.tag,`is-visible`)}},ob=[[`[W] [A] [S] [D]`,`Move`],[`Mouse`,`Look`],[`[Shift]`,`Sprint`],[`[Space]`,`Jump — hold to go higher`],[`[C] or [Ctrl]`,`Slide`],[`[E]`,`Vault / interact`],[`[R]`,`Restart from checkpoint`],[`[Esc] or [P]`,`Pause`],[`[F]`,`Fullscreen`]],sb=[[`Wall run`,`Jump alongside a red wall while sprinting and hold [W]. [Space] kicks off.`],[`Ledge grab`,`Jump at a ledge while holding [W] and you pull yourself up.`],[`Zipline`,`Jump into the cable, or press [E] beneath it. [Space] leaps off; [C] drops, so wait for a roof below.`],[`Springboard`,`Sprint over a red ramp and it launches you.`],[`Roll`,`Press or hold [C] as you come down from a big drop to keep your speed.`]];function cb(){let e=Z(`ul`,`bindings`);for(let[t,n]of ob)e.append(Z(`li`,``,Z(`span`,`bindings-keys`,...v6(t)),Z(`span`,`bindings-action`,n)));let t=Z(`ul`,`techniques`);for(let[e,n]of sb)t.append(Z(`li`,``,Z(`strong`,``,e),Z(`p`,``,...v6(n))));return Z(`div`,`controls`,Z(`div`,`controls-column`,Z(`h3`,`subhead`,`Keys`),e),Z(`div`,`controls-column`,Z(`h3`,`subhead`,`Techniques`),t),Z(`p`,`controls-warning`,...v6(`[Ctrl]+[W] is a browser shortcut that closes the tab, so [C] is the safe slide key. Fullscreen ([F]) lets the game capture Ctrl+W.`)))}var lb=0;function ub(e,t,n,r,i,a){let o=`setting-${++lb}`,s=Z(`input`,`slider`);s.type=`range`,s.id=o,s.min=String(t.min),s.max=String(t.max),s.step=String(t.step),s.value=String(n);let c=Z(`label`,`setting-name`,e);c.htmlFor=o;let l=Z(`output`,`setting-value`);l.htmlFor.add(o);let u=()=>{let e=s.valueAsNumber;s.style.setProperty(`--fill`,String((e-t.min)/(t.max-t.min))),l.textContent=r(e),s.setAttribute(`aria-valuetext`,l.textContent)};return u(),s.addEventListener(`input`,()=>{u(),i(Math.round(s.valueAsNumber*100)/100),a.onChange()}),s.addEventListener(`change`,()=>a.onUiSound(`hover`)),Z(`div`,`setting`,c,s,l)}function db(e,t,n,r,i){let a=`segmented-${++lb}`,o=Z(`div`,`segmented`);o.setAttribute(`role`,`radiogroup`),o.setAttribute(`aria-label`,e);for(let e of t){let t=Z(`input`);t.type=`radio`,t.name=a,t.value=e.value,t.checked=e.value===n,t.addEventListener(`change`,()=>{t.checked&&(i.onUiSound(`click`),r(e.value),i.onChange())});let s=Z(`label`,`segment`,t,Z(`span`,``,e.label));s.addEventListener(`pointerenter`,()=>i.onUiSound(`hover`)),o.append(s)}return Z(`div`,`setting setting--choice`,Z(`span`,`setting-name`,e),o)}function fb(e,t){let n=e=>`${Math.round(e*100)}%`;return Z(`div`,`settings`,Z(`h3`,`subhead`,`Settings`),ub(`Mouse sensitivity`,{min:.2,max:3,step:.05},e.sensitivity,e=>`${e.toFixed(2)}×`,t=>e.sensitivity=t,t),db(`Camera motion`,[{value:`full`,label:`Full`},{value:`reduced`,label:`Reduced`}],e.cameraMotion,t=>e.cameraMotion=t,t),ub(`Master volume`,{min:0,max:1,step:.05},e.masterVolume,n,t=>e.masterVolume=t,t),ub(`Music volume`,{min:0,max:1,step:.05},e.musicVolume,n,t=>e.musicVolume=t,t),db(`Effects`,[{value:`high`,label:`High`},{value:`low`,label:`Low`}],e.effects,t=>e.effects=t,t))}var pb=600,mb=4500,hb={main:`Main menu`,pause:`Paused`,finish:`Level complete`,controls:`Controls`},gb=class{screen=null;element;callbacks;settings;hooks;abort=new AbortController;best=null;pauseInfo={time:0,sectionName:``};back=null;armed=null;shownAt=0;noticeElement=null;noticeTimer=0;constructor(e,t,n){this.callbacks=n,this.settings=t,this.hooks={onChange:()=>this.callbacks.onSettingsChange(this.settings),onUiSound:e=>this.callbacks.onUiSound(e)},this.element=Z(`div`,`menu`),this.element.hidden=!0,e.appendChild(this.element);let r=this.abort.signal;document.addEventListener(`keydown`,e=>this.onKeyDown(e),{signal:r}),document.addEventListener(`keyup`,e=>{e.key===`Tab`&&this.focusedButton()&&this.callbacks.onUiSound(`hover`)},{signal:r})}showMain(e){this.screen=`main`,this.best=e,this.renderMain(`start`)}showPause(e){this.screen=`pause`,this.pauseInfo=e,this.renderPause(`resume`)}showFinish(e){this.screen=`finish`,this.renderFinish(e)}hide(){this.screen=null,this.back=null,this.armed=null,this.clearNotice(),this.element.hidden=!0,delete this.element.dataset.screen,this.element.replaceChildren()}notice(e){if(!this.screen)return;this.clearNotice();let t=Z(`p`,`menu-notice`,e);t.setAttribute(`role`,`alert`),this.element.append(t),this.noticeElement=t,this.noticeTimer=window.setTimeout(()=>this.clearNotice(),mb)}dispose(){this.abort.abort(),this.clearNotice(),this.element.remove()}renderMain(e){let t=this.button(`Start Game`,()=>this.callbacks.onStart(),{primary:!0}),n=this.button(`Controls`,()=>this.openControls(()=>this.renderMain(`controls`))),r=this.best!==null&&Z(`p`,`best`,Z(`span`,`eyebrow`,`Best time`),Z(`strong`,``,m0(this.best)));this.present(`main`,Z(`section`,`menu-lead`,Z(`header`,`brand`,Z(`p`,`eyebrow`,`Courier run · Halden Reach`),Z(`h1`,`title`,Z(`span`,``,`Vermilion`),` `,Z(`span`,`title-accent`,`Line`)),Z(`div`,`brand-line`),Z(`p`,`subtitle`,`Cross the rooftops. Deliver the parcel to the Beacon.`)),Z(`nav`,`actions`,t,n),r),Z(`aside`,`card card--settings`,fb(this.settings,this.hooks)),Z(`p`,`menu-footnote`,...v6(`[F] Fullscreen   [Esc] Pause`))),this.focus(e===`start`?t:n)}renderPause(e){let t=this.button(`Resume`,()=>this.callbacks.onResume(),{primary:!0}),n=this.button(`Restart from checkpoint`,()=>this.callbacks.onRestartCheckpoint(),{key:`R`}),r=this.button(`Restart level`,()=>this.callbacks.onRestartLevel()),i=this.button(`Controls`,()=>this.openControls(()=>this.renderPause(`controls`))),a=this.button(`Main menu`,()=>this.callbacks.onMainMenu()),{time:o,sectionName:s}=this.pauseInfo;this.present(`pause`,Z(`div`,`card card--pause`,Z(`header`,`card-header`,Z(`div`,``,Z(`p`,`eyebrow`,`Paused`),Z(`h2`,`heading`,s)),Z(`div`,`card-time`,Z(`span`,`eyebrow`,`Run time`),Z(`strong`,``,m0(o)))),Z(`div`,`pause-grid`,Z(`nav`,`actions`,t,n,r,i,a),Z(`div`,`pause-settings`,fb(this.settings,this.hooks))))),this.focus(e===`resume`?t:i)}renderFinish(e){let t=this.button(`Restart`,()=>this.callbacks.onRestartLevel(),{primary:!0}),n=this.button(`Main menu`,()=>this.callbacks.onMainMenu()),r=`First delivery. That is the time to beat.`;if(e.previousBest!==null){let t=(Math.floor(e.time*100)-Math.floor(e.previousBest*100))/100;r=t<0?`${(-t).toFixed(2)} s faster than your previous best`:`${t.toFixed(2)} s behind your best`}let i=Z(`ol`,`splits`);for(let t of e.splits)i.append(Z(`li`,``,Z(`span`,`splits-name`,t.name),Z(`span`,`splits-time`,m0(t.seconds))));this.present(`finish`,Z(`div`,`card card--finish`,Z(`header`,`finish-header`,Z(`p`,`eyebrow`,`Parcel delivered to the Beacon`),Z(`h2`,`finish-title`,`LEVEL COMPLETE`)),Z(`div`,`finish-grid`,Z(`div`,`finish-summary`,Z(`span`,`eyebrow`,`Your time`),Z(`strong`,`finish-time`,m0(e.time)),Z(`p`,e.isNewBest?`finish-compare is-better`:`finish-compare`,r),Z(`div`,`stat`,Z(`span`,`eyebrow`,`Best time`),Z(`strong`,``,m0(e.best)),e.isNewBest&&Z(`span`,`badge`,`New best`)),Z(`div`,`stat`,Z(`span`,`eyebrow`,`Falls`),Z(`strong`,``,String(e.falls)))),Z(`div`,`finish-splits`,Z(`h3`,`subhead`,`Splits`),i)),Z(`nav`,`actions actions--row`,t,n))),this.focus(t)}openControls(e){let t=()=>{this.back=null,e()},n=this.button(`Back`,t,{key:`Esc`});this.present(`controls`,Z(`div`,`card card--controls`,Z(`header`,`card-header`,Z(`div`,``,Z(`p`,`eyebrow`,`How to run`),Z(`h2`,`heading`,`Controls`)),n),cb())),this.back=t,this.focus(n)}present(e,...t){this.back=null,this.armed=null,this.clearNotice(),this.shownAt=performance.now(),this.element.className=`menu menu--${e}`,this.element.dataset.screen=this.screen??``,this.element.setAttribute(`role`,`dialog`),this.element.setAttribute(`aria-label`,hb[e]),this.element.replaceChildren(Z(`div`,`menu-scrim`),...t),this.element.hidden=!1,this.element.scrollTop=0}button(e,t,n={}){let r=Z(`button`,n.primary?`button button--primary`:`button`,Z(`span`,`button-label`,e));r.type=`button`,n.key?r.append(_6(n.key)):n.primary&&r.append(b6(`button-arrow`)),r.addEventListener(`pointerenter`,()=>this.callbacks.onUiSound(`hover`));let i=!1;return r.addEventListener(`keydown`,e=>{(e.key===`Enter`||e.key===` `)&&(e.repeat||(i=this.screen===`finish`&&performance.now()-this.shownAt<pb),i||e.repeat?e.preventDefault():this.armed=r)}),r.addEventListener(`keyup`,e=>{i&&e.key===` `&&e.preventDefault()}),r.addEventListener(`click`,e=>{e.isTrusted&&e.detail===0&&this.armed!==r&&performance.now()-this.shownAt<pb||(this.armed=null,this.callbacks.onUiSound(`click`),t())}),r}focus(e){e.focus({preventScroll:!0})}focusedButton(){let e=document.activeElement;return e instanceof HTMLButtonElement&&this.element.contains(e)?e:null}onKeyDown(e){if(!(!this.screen||e.ctrlKey||e.metaKey||e.altKey)){if(e.code===`Escape`&&this.back)e.preventDefault(),this.back();else if(e.code===`ArrowUp`||e.code===`ArrowDown`){let t=this.focusedButton();if(!t)return;let n=Array.from(this.element.querySelectorAll(`button`)),r=e.code===`ArrowDown`?1:-1,i=n[(n.indexOf(t)+r+n.length)%n.length];e.preventDefault(),i!==t&&(this.focus(i),this.callbacks.onUiSound(`hover`))}else this.screen!==`pause`||this.back||e.repeat||e.code!==`KeyP`&&e.code!==`KeyR`||(e.preventDefault(),e.stopPropagation(),this.callbacks.onUiSound(`click`),e.code===`KeyP`?this.callbacks.onResume():this.callbacks.onRestartCheckpoint())}}clearNotice(){window.clearTimeout(this.noticeTimer),this.noticeElement?.remove(),this.noticeElement=null}},_b=(e,t)=>t.x>=e.min.x&&t.x<=e.max.x&&t.y>=e.min.y&&t.y<=e.max.y&&t.z>=e.min.z&&t.z<=e.max.z,vb=class{list;currentIndex=0;constructor(e){this.list=e}get current(){return this.list[this.currentIndex]}get index(){return this.currentIndex}reset(){this.currentIndex=0}update(e){for(let t=this.list.length-1;t>this.currentIndex;t--)if(_b(this.list[t].trigger,e))return this.currentIndex=t,this.list[t];return null}};function yb(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new xo;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=bb(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=bb(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function bb(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;let c=s.isInterleavedBufferAttribute?g:s.gpuType;if(i===-1&&(i=c),i!==c)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new ro(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}new Int32Array(new Float64Array(1).buffer);var xb=4,Sb=3,Cb=512,wb=256,Tb=11,Eb=`"Helvetica Neue", "Segoe UI", Arial, sans-serif`,e8=(e,t)=>{e.fillStyle=t,e.fillRect(0,0,Cb,wb)},t8=(e,t,n,r,i,a,o=800)=>{e.fillStyle=a,e.font=`${o} ${i}px ${Eb}`,e.textBaseline=`alphabetic`,e.fillText(t,n,r,Cb-n-18)},n8=[e=>{e8(e,`#f2860d`),e.fillStyle=`#ffd9a3`,e.beginPath(),e.arc(414,76,40,0,Math.PI*2),e.fill(),e.fillStyle=`#ffffff`,e.beginPath(),e.moveTo(286,232),e.lineTo(384,96),e.lineTo(432,164),e.lineTo(458,134),e.lineTo(512,214),e.lineTo(512,232),e.fill(),t8(e,`HIGHLINE`,34,112,66,`#ffffff`),t8(e,`climbing hall`,36,160,34,`#fff2df`,600),t8(e,`open late`,36,206,30,`#7c3d00`,700)},e=>{e8(e,`#1257a8`),e.fillStyle=`#ffffff`;for(let t=0;t<4;t++)e.beginPath(),e.moveTo(300+t*24,40+t*40),e.lineTo(512,20+t*40),e.lineTo(512,40+t*40),e.lineTo(320+t*24,62+t*40),e.fill();t8(e,`NORTHWIND`,34,122,62,`#ffffff`),t8(e,`AIR`,34,188,62,`#9fd0ff`),t8(e,`over the Reach in nine minutes`,34,230,24,`#cfe6ff`,500)},e=>{e8(e,`#f4f6f8`),e.strokeStyle=`#101820`,e.lineWidth=22,e.beginPath(),e.arc(104,128,62,.3,Math.PI*1.85),e.stroke(),e.fillStyle=`#f2860d`,e.beginPath(),e.arc(104,128,20,0,Math.PI*2),e.fill(),t8(e,`LUMEN`,196,140,80,`#101820`),t8(e,`light for late shifts`,200,188,32,`#56606e`,500)},e=>{e8(e,`#ef6a14`),e.fillStyle=`#ffffff`,e.beginPath(),e.moveTo(108,34),e.lineTo(178,118),e.lineTo(108,222),e.lineTo(38,118),e.closePath(),e.fill(),e.strokeStyle=`#ef6a14`,e.lineWidth=7,e.beginPath(),e.moveTo(108,34),e.lineTo(108,222),e.moveTo(38,118),e.lineTo(178,118),e.stroke(),t8(e,`KITE & CO`,208,134,64,`#ffffff`),t8(e,`parcels by rooftop`,212,180,32,`#ffe9d6`,500)},e=>{e8(e,`#0d2b4e`),e.fillStyle=`#e8eef6`;for(let t=0;t<4;t++)e.fillRect(34+t*40,78,22,110);e.fillRect(24,58,162,16),e.fillRect(24,192,162,16),t8(e,`PILLAR`,214,124,72,`#ffffff`),t8(e,`savings bank`,218,172,40,`#8fb8e8`,500)},e=>{e8(e,`#0b7f8c`);for(let t=0;t<5;t++){e.strokeStyle=`rgba(255,255,255,${.16+t*.08})`,e.lineWidth=10,e.beginPath();for(let n=0;n<=512;n+=16)e.lineTo(n,160+t*20+Math.sin(n/44+t)*9);e.stroke()}t8(e,`HALDEN WATER`,34,98,56,`#ffffff`),t8(e,`straight from the hills`,36,138,30,`#d5f4f6`,500)},e=>{e8(e,`#f4f6f8`),e.fillStyle=`#f2860d`;for(let t=0;t<6;t++)e.fillRect(t*96,0,48,34);for(let t=0;t<6;t++)e.fillRect(t*96+48,222,48,34);t8(e,`LINE SEVEN`,40,128,74,`#101820`),t8(e,`a train every four minutes`,44,176,32,`#c95f00`,600)},e=>{e8(e,`#14324f`),e.fillStyle=`#ffb12a`,e.fillRect(0,196,512,60),t8(e,`MOSS & MAPLE`,34,104,56,`#ffffff`),t8(e,`coffee on every corner`,36,152,32,`#a9c6e0`,500),t8(e,`OPEN FROM FIVE`,36,240,34,`#14324f`)},e=>{e8(e,`#eef1f5`),e.fillStyle=`#1b6ed0`,e.fillRect(0,0,150,256),e.fillStyle=`#ffffff`,e.fillRect(58,44,34,150),e.fillRect(40,60,70,14),e.fillRect(46,194,58,20),t8(e,`HALDEN`,184,108,66,`#14324f`),t8(e,`TRANSIT`,184,174,66,`#1b6ed0`),t8(e,`ride the whole city`,186,214,26,`#56606e`,500)}];function r8(e){e8(e,`#8a94a5`);let t=(t,n,r,i)=>{e.beginPath(),e.moveTo(t,n),e.lineTo(r,i),e.stroke()};e.strokeStyle=`#6a7486`,e.lineWidth=7;for(let e=0;e<Cb;e+=128)t(e,0,e+128,wb),t(e+128,0,e,wb);e.strokeStyle=`#4c5668`,e.lineWidth=12;for(let e=0;e<=Cb;e+=128)t(e,0,e,wb);for(let e=0;e<=wb;e+=wb/2)t(0,e,Cb,e)}function i8(){let e=document.createElement(`canvas`);e.width=xb*Cb,e.height=Sb*wb;let t=e.getContext(`2d`);for(let e=0;e<12;e++){t.save(),t.translate(e%xb*Cb,Math.floor(e/xb)*wb),t.beginPath(),t.rect(0,0,Cb,wb),t.clip();let n=n8[e];n?(n(t),t.strokeStyle=`rgba(20,28,40,0.55)`,t.lineWidth=10,t.strokeRect(0,0,Cb,wb)):e===Tb&&r8(t),t.restore()}let n=new wl(e);return n.colorSpace=ft,n.anisotropy=8,n}function a8(e,t,n){let r=n%xb,i=Math.floor(n/xb),a=(r*Cb+2)/(xb*Cb),o=((r+1)*Cb-2)/(xb*Cb),s=1-((i+1)*wb-2)/(Sb*wb),c=1-(i*wb+2)/(Sb*wb);for(let n=t*4;n<t*4+4;n++)e.setXY(n,a+e.getX(n)*(o-a),s+e.getY(n)*(c-s))}function o8(e){if(e.length===0)return null;let t=i8(),n=e.map(e=>{let t=new tu(e.width,e.height,.3),n=t.getAttribute(`uv`);for(let t=0;t<6;t++)a8(n,t,t===4?e.art%n8.length:Tb);return t.rotateY(e.yaw).translate(e.x,e.y,e.z),t}),r=yb(n,!1);for(let e of n)e.dispose();let i=new _c(r,new _u({map:t,roughness:.6,metalness:0,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.22}));return i.castShadow=!0,i.matrixAutoUpdate=!1,i}var s8=12,c8={cell:44,street:11,originX:6,originZ:19},l8={ribbon:0,curtain:1,punched:2,smoked:3,banded:4,plain:5},u8=[1,1,1],d8=(e,t)=>e.x0<t.x1&&e.x1>t.x0&&e.z0<t.z1&&e.z1>t.z0,f8=(e,t)=>e.x0<=t.x0&&e.x1>=t.x1&&e.z0<=t.z0&&e.z1>=t.z1,p8=(e,t,n,r)=>({x0:e-n,x1:e+n,z0:t-r,z1:t+r}),m8=(e,t,n)=>Math.hypot(Math.max(e.x0-t,0,t-e.x1),Math.max(e.z0-n,0,n-e.z1));function h8(e,t=16){let n=e.solids.filter(e=>e.kind!==`barrier`).map(e=>({x0:e.min.x-t,x1:e.max.x+t,z0:e.min.z-t,z1:e.max.z+t}));for(let r of e.ziplines)n.push({x0:Math.min(r.from.x,r.to.x)-t,x1:Math.max(r.from.x,r.to.x)+t,z0:Math.min(r.from.z,r.to.z)-t,z1:Math.max(r.from.z,r.to.z)+t});for(let r of e.props)r.type===`beacon`&&n.push(p8(r.pos.x,r.pos.z,s8+t,s8+t));return n.filter((e,t)=>!n.some((n,r)=>r!==t&&f8(n,e)&&(r<t||!f8(e,n))))}function g8(e,t,n){let r={...e};for(let e=0;e<8;e++){let e=t.find(e=>d8(r,e));if(!e)return r;let i=[{...r,x1:Math.min(r.x1,e.x0)},{...r,x0:Math.max(r.x0,e.x1)},{...r,z1:Math.min(r.z1,e.z0)},{...r,z0:Math.max(r.z0,e.z1)}].filter(e=>e.x1-e.x0>=n&&e.z1-e.z0>=n);if(i.length===0)return null;i.sort((e,t)=>(t.x1-t.x0)*(t.z1-t.z0)-(e.x1-e.x0)*(e.z1-e.z0)),r=i[0]}return null}var _8=(e,t,n,r,i,a)=>{let o=i-n,s=a-r,c=Math.max(0,Math.min(1,((e-n)*o+(t-r)*s)/(o*o+s*s||1)));return Math.hypot(e-n-o*c,t-r-s*c)};function v8(e,t,n){let r=0,i=.985;for(let[a,o,s,c]of[[e.x,t.x-e.x,n.x0,n.x1],[e.y,t.y-e.y,n.y0,n.y1],[e.z,t.z-e.z,n.z0,n.z1]]){if(Math.abs(o)<1e-6){if(a<s||a>c)return!1;continue}let e=(s-a)/o,t=(c-a)/o;if(r=Math.max(r,Math.min(e,t)),i=Math.min(i,Math.max(e,t)),r>i)return!1}return!0}function y8(e,t){let n=tv(t*7919+17),r=(e,t)=>e+n()*(t-e),i=e=>e[Math.floor(n()*e.length)],a=e=>n()<e,o=e.streetY,s=h8(e),c=e.solids.filter(e=>e.kind===`building`).map(e=>({x0:e.min.x,x1:e.max.x,z0:e.min.z,z1:e.max.z,top:e.max.y})),l=e.props.find(e=>e.type===`beacon`),u=l&&l.type===`beacon`?{x:l.pos.x,z:l.pos.z}:null,d=e.checkpoints[0]?.spawn??{x:0,y:24,z:0},f=c.reduce((e,t)=>({x0:Math.min(e.x0,t.x0),x1:Math.max(e.x1,t.x1),z0:Math.min(e.z0,t.z0),z1:Math.max(e.z1,t.z1)}),{x0:1/0,x1:-1/0,z0:1/0,z1:-1/0}),p=(f.x0+f.x1)/2,m=(f.z0+f.z1)/2,h={blocks:[],skyline:[],towers:[],parapets:[],units:[],tanks:[],masts:[],huts:[],slabs:[],flags:[],billboards:[],cranes:[],steam:[],flocks:[],streetY:o,exclusions:s,beacon:u},g=(e,t)=>c.reduce((n,r)=>Math.min(n,m8(r,e,t)),1/0),_=(e,t,n)=>{let r=1/0,i=1/0,a=16;for(let o of c){let s=m8(o,e,t);s<n&&(r=Math.min(r,o.top)),s<i&&(i=s,a=o.top)}return Number.isFinite(r)?r:a},v=(e,t)=>{if(!u)return 1/0;let n=u.x+(u.x-d.x)*1.4,r=u.z+(u.z-d.z)*1.4;return _8(e,t,d.x,d.z,n,r)<48?24:e<f.x1&&e>u.x-520&&Math.abs(t-u.z)<62?22:1/0},y=[{x:p-40,z:m-560,r:190,lift:80},{x:p-430,z:m-250,r:170,lift:60},{x:p+470,z:m-40,r:190,lift:70},{x:p+260,z:m+430,r:170,lift:55},{x:p-250,z:m+360,r:150,lift:40}],b=(e,t)=>y.reduce((n,r)=>n+r.lift*Math.exp(-((e-r.x)**2+(t-r.z)**2)/(r.r*r.r)),0),x=e=>{let t=r(.9,1.04);if(e===l8.curtain)return[t*r(.9,1.05),t,t*r(1,1.08)];let n=r(-.025,.035);return[t+n,t,t-n*.6]},S=()=>{let e=n();return e<.34?l8.ribbon:e<.56?l8.curtain:e<.78?l8.punched:e<.9?l8.smoked:l8.banded},C=()=>{let e=n();return e<.45?l8.curtain:e<.74?l8.ribbon:e<.86?l8.punched:e<.96?l8.smoked:l8.banded},w=[[.86,.88,.92],[.62,.66,.72],[.95,.95,.95],[.42,.46,.53]],T=e=>{let t=.55,n=.34,r=e.y1,i=[.93,.94,.96];h.parapets.push({x:e.x,y:r,z:e.z-e.d/2+n/2,sx:e.w,sy:t,sz:n,yaw:0,color:i}),h.parapets.push({x:e.x,y:r,z:e.z+e.d/2-n/2,sx:e.w,sy:t,sz:n,yaw:0,color:i}),h.parapets.push({x:e.x-e.w/2+n/2,y:r,z:e.z,sx:n,sy:t,sz:e.d-n*2,yaw:0,color:i}),h.parapets.push({x:e.x+e.w/2-n/2,y:r,z:e.z,sx:n,sy:t,sz:e.d-n*2,yaw:0,color:i})},E=(e,t)=>{let o=t<80,c=[],l={x0:e.x-e.w/2+1.1,x1:e.x+e.w/2-1.1,z0:e.z-e.d/2+1.1,z1:e.z+e.d/2-1.1},u=(e,t)=>{if(l.x1-l.x0<e||l.z1-l.z0<t)return null;for(let n=0;n<6;n++){let n=r(l.x0+e/2,l.x1-e/2),i=r(l.z0+t/2,l.z1-t/2),a=p8(n,i,e/2+.3,t/2+.3);if(!c.some(e=>d8(e,a)))return c.push(a),{x:n,z:i}}return null},d=e.y1;if(a(o?.55:.4)){let e=r(3,5.5),t=r(3,5),n=r(2.6,3.6),a=u(e,t);a&&h.huts.push({x:a.x,y:d,z:a.z,sx:e,sy:n,sz:t,yaw:i([0,Math.PI/2,Math.PI,-Math.PI/2]),color:u8})}if(a(o?.3:.16)){let e=r(1.4,2.4),t=u(e*2,e*2);t&&h.tanks.push({x:t.x,y:d,z:t.z,sx:e,sy:e*r(.95,1.3),sz:e,yaw:r(0,6.28),color:i(w)})}let f=Math.min(o?9:4,Math.floor(e.w*e.d/(o?55:110))+1);for(let e=0;e<f;e++){let e=r(1.5,3.4),t=r(1.4,2.8),n=r(.8,1.7),s=u(e,t);s&&h.units.push({x:s.x,y:d,z:s.z,sx:e,sy:n,sz:t,yaw:a(.5)?0:Math.PI/2,color:i(w),near:o})}if(o&&a(.5)){let t=e.w>e.d,n=r(.45,.8)*((t?e.w:e.d)-2.4),a=u(t?n:.9,t?.9:n);a&&h.slabs.push({x:a.x,y:d,z:a.z,sx:t?n:.9,sy:r(.45,.8),sz:t?.9:n,yaw:0,color:i(w)})}if(o&&a(.28)){let e=2+Math.floor(n()*3),t=u(7,e*1.7);if(t)for(let n=0;n<e;n++)h.slabs.push({x:t.x,y:d+.35,z:t.z-(e-1)*.85+n*1.7,sx:6.6,sy:.12,sz:1.1,yaw:0,color:[.11,.19,.36]})}if(a(o?.3:.18)){let e=u(1.2,1.2);e&&h.masts.push({x:e.x,y:d,z:e.z,sx:1,sy:r(5,13),sz:1,yaw:r(0,3.14),color:a(.35)?[.86,.16,.08]:[.8,.83,.88]})}if(o&&h.units.length>0&&a(.2)){let e=h.units[h.units.length-1],t=r(.8,1.4),n={x0:e.x-2,x1:e.x+6*t,z0:e.z-2,z1:e.z+3*t};e.y===d&&!s.some(e=>d8(e,n))&&h.steam.push({x:e.x,y:e.y+e.sy,z:e.z,scale:t})}},D=(e,t,n)=>{let i=n!==0,a=i?e.w:e.d,o=Math.min(5,Math.floor(a/4.2));if(o<2)return;let s=(a-2.4)/(o-1);for(let c=0;c<o;c++){let o=-a/2+1.2+s*c;h.flags.push({x:e.x+(i?o:t*e.w/2-t*.4),y:e.y1,z:e.z+(i?n*e.d/2-n*.4:o),sx:1,sy:r(3.4,4.6),sz:1,yaw:.35+r(-.12,.12),color:[1,.36,.015]})}},O=(e,t)=>{let n=1/0,r=0,i=1;for(let a of c){let o=Math.max(a.x0,Math.min(e,a.x1)),s=Math.max(a.z0,Math.min(t,a.z1)),c=Math.hypot(o-e,s-t);c<n&&(n=c,r=o-e,i=s-t)}return Math.abs(r)>Math.abs(i)?{nx:Math.sign(r),nz:0}:{nx:0,nz:Math.sign(i)||1}},{cell:k,street:A,originX:ee,originZ:te}=c8,ne={i:Math.floor((p-760-ee)/k),k:Math.floor((m-760-te)/k)},j={i:Math.ceil((p+760-ee)/k),k:Math.ceil((m+760-te)/k)};for(let e=ne.i;e<=j.i;e++)for(let t=ne.k;t<=j.k;t++){let i={x0:ee+e*k+A/2,x1:ee+(e+1)*k-A/2,z0:te+t*k+A/2,z1:te+(t+1)*k-A/2},c=(i.x0+i.x1)/2,l=(i.z0+i.z1)/2,u=Math.hypot(c-p,l-m);if(u>760)continue;let d=g(c,l);if(d>120&&a(u>480?.2:.07))continue;let f=[],y=d<150?n():.3+n()*.7,w=1.6,ne=i.x0+(i.x1-i.x0)*r(.4,.6),j=i.z0+(i.z1-i.z0)*r(.4,.6);if(y<.34&&d<170)f.push({x0:i.x0,x1:ne-w/2,z0:i.z0,z1:j-w/2},{x0:ne+w/2,x1:i.x1,z0:i.z0,z1:j-w/2},{x0:i.x0,x1:ne-w/2,z0:j+w/2,z1:i.z1},{x0:ne+w/2,x1:i.x1,z0:j+w/2,z1:i.z1});else if(y<.55)f.push({...i,x1:ne-w/2},{...i,x0:ne+w/2});else if(y<.72)f.push({...i,z1:j-w/2},{...i,z0:j+w/2});else{let e=r(0,2.5);f.push({x0:i.x0+e,x1:i.x1-e,z0:i.z0+e,z1:i.z1-e})}for(let e of f){let t=g8(e,s,7.5);if(!t)continue;let i=t.x1-t.x0,c=t.z1-t.z0,l=(t.x0+t.x1)/2,u=(t.z0+t.z1)/2,d=g(l,u),f=d>190,p,m;if(d<75)p=_(l,u,55)-6.5-r(0,1)**1.25*22,m=S();else if(d<190){let e=(d-75)/115;p=o+r(16,44)+e*r(0,14)+b(l,u)*.4,d>115&&a(.09)&&(p=o+r(62,92)),m=S()}else p=o+r(22,62)+r(0,1)**2*30+b(l,u)*r(.35,1.25),a(.07)&&(p+=r(25,55)),m=C();p=Math.min(p,v(l,u)-r(0,5)),p=Math.max(p,o+5.5);let y={x:l,z:u,w:i,d:c,y0:o,y1:p,style:m,seed:n()*97,tint:x(m)},w=f?h.skyline:h.blocks,k=p-o;if(k>42&&a(.45)&&i>11&&c>11){let e=o+k*r(.68,.84);w.push({...y,y1:e});let t=r(.62,.8),n={...y,w:i*t,d:c*t,y0:e,seed:y.seed+3};w.push(n),k>80&&a(.5)&&h.masts.push({x:l,y:p,z:u,sx:2.2,sy:r(12,26),sz:2.2,yaw:0,color:[.82,.85,.9]})}else w.push(y);if(d<190&&p<60&&(T(k>42&&w[w.length-1].y0>o?w[w.length-1]:y),d<135&&E(w[w.length-1],d),d<70&&a(.34))){let e=O(l,u);D(w[w.length-1],e.nx,e.nz)}}}let re=(e,t)=>{if(d8(p8(e,t,34,34),{...f})||v(e,t)<1/0)return null;let n=p8(e,t,24,24),r=e=>e.filter(e=>!d8(n,p8(e.x,e.z,e.w/2,e.d/2)));return h.skyline=r(h.skyline),h.blocks=r(h.blocks),{x:e,z:t,top:e=>o+e}},M=(e,t,r,i,a,o,s,c)=>{e.push({x:t,z:r,w:i,d:a,y0:o,y1:s,style:c,seed:n()*97,tint:x(c)})},N=re(p+150,m-400);N&&(M(h.towers,N.x,N.z,32,32,o,N.top(150),l8.curtain),M(h.towers,N.x,N.z,35,35,N.top(100),N.top(104),l8.plain),M(h.towers,N.x,N.z,35,35,N.top(150),N.top(154),l8.plain),M(h.towers,N.x,N.z,18,18,N.top(154),N.top(172),l8.ribbon),h.masts.push({x:N.x,y:N.top(172),z:N.z,sx:3,sy:34,sz:3,yaw:0,color:[.86,.16,.08]}));let P=re(p-300,m-470);if(P){for(let[e,t,n]of[[40,0,70],[31,70,130],[22,130,176],[13,176,206]])M(h.skyline,P.x,P.z,e,e,P.top(t),P.top(n),l8.punched);h.masts.push({x:P.x,y:P.top(206),z:P.z,sx:3,sy:40,sz:3,yaw:0,color:[.82,.85,.9]})}let ie=re(p+430,m-250);ie&&(M(h.skyline,ie.x,ie.z-17,24,14,o,ie.top(160),l8.curtain),M(h.skyline,ie.x,ie.z+17,24,14,o,ie.top(142),l8.curtain),M(h.skyline,ie.x,ie.z,8,22,ie.top(92),ie.top(100),l8.plain));let ae=re(p-440,m+80);ae&&(M(h.skyline,ae.x,ae.z,20,52,o,ae.top(132),l8.ribbon),M(h.skyline,ae.x,ae.z,14,40,ae.top(132),ae.top(144),l8.smoked));let oe=re(p+120,m+470);oe&&(M(h.towers,oe.x,oe.z,22,22,o,oe.top(138),l8.smoked),M(h.towers,oe.x,oe.z,12,12,oe.top(138),oe.top(184),l8.curtain),h.masts.push({x:oe.x,y:oe.top(184),z:oe.z,sx:2.4,sy:30,sz:2.4,yaw:0,color:[.82,.85,.9]}));let se=re(p-360,m-190);se&&(M(h.towers,se.x,se.z,24,24,o,se.top(96),l8.ribbon),M(h.towers,se.x,se.z,27,27,se.top(96),se.top(101),l8.plain));let ce=new Set,le=e=>({x0:e.min.x,x1:e.max.x,y0:e.min.y,y1:e.max.y,z0:e.min.z,z1:e.max.z}),ue=e.solids.filter(e=>e.kind!==`barrier`).map(le),de=e.solids.filter(e=>e.kind===`billboard`).map(le),fe=e=>({x0:e.x-e.w/2,x1:e.x+e.w/2,y0:e.y0,y1:e.y1,z0:e.z-e.d/2,z1:e.z+e.d/2}),pe=e=>{let t=Math.abs(Math.sin(e.yaw))>.7,n=t?.3:e.width/2,r=t?e.width/2:.3;return{x0:e.x-n,x1:e.x+n,y0:e.y-e.height/2,y1:e.y+e.height/2,z0:e.z-r,z1:e.z+r}},me=(e,t,n)=>!ue.some(n=>v8(e,t,n))&&!h.blocks.some(r=>r!==n&&v8(e,t,fe(r)))&&!h.billboards.some(n=>v8(e,t,pe(n))),he=[{x:0,z:-5,dx:.5,dz:-1},{x:0,z:-68,dx:-.8,dz:-.6},{x:0,z:-122,dx:.8,dz:-.6},{x:-5,z:-155,dx:-.5,dz:-.87},{x:55,z:-156,dx:1,dz:.3},{x:111,z:-160,dx:.45,dz:-.9},{x:111,z:-225,dx:-.3,dz:-1},{x:60,z:-271,dx:-1,dz:.35},{x:20,z:-271,dx:-.9,dz:-.45}],ge=e=>({x:e.x,y:_(e.x,e.z,.5)+1.62,z:e.z}),_e=e=>[-.46,0,.46].map(t=>({x:e.x+t*Math.cos(e.yaw)*e.width,y:e.y,z:e.z-t*Math.sin(e.yaw)*e.width})),ve=e=>he.some(t=>{let n=ge(t),r=e.x-n.x,i=e.z-n.z;return(r*t.dx+i*t.dz)/(Math.hypot(r,i)*Math.hypot(t.dx,t.dz))<.6?!1:_e(e).some(e=>de.some(t=>v8(n,e,t)))}),ye=e=>h.billboards.some(t=>Math.hypot(t.x-e.x,t.z-e.z)<45||_e(t).some(n=>v8(ge(he[t.art]),n,pe(e)))),be=(e,t,n)=>{let r=t.x-e.x,i=t.z-e.z,a=Math.abs(r)/e.w>Math.abs(i)/e.d,o=a?Math.sign(r):0,s=a?0:Math.sign(i),c=Math.min(18,(a?e.d:e.w)*.94),l=c*.5;return{x:e.x+o*(e.w/2-.6),y:e.y1+n+l/2,z:e.z+s*(e.d/2-.6),yaw:Math.atan2(o,s),width:c,height:l,art:0}};he.forEach((e,t)=>{let n=Math.hypot(e.dx,e.dz),r=ge(e),i=null,a=0,s=-1/0;for(let t of h.blocks){if(ce.has(t)||t.y0>o||Math.min(t.w,t.d)<8.5)continue;let c=t.x-r.x,l=t.z-r.z,u=Math.hypot(c,l);if(u<36||u>170)continue;let d=(c*e.dx+l*e.dz)/(u*n);if(!(d<.72))for(let e of[1.2,6,11]){let n=be(t,r,e);if(n.y<r.y-u*.2||n.y>r.y+u*.22||!_e(n).every(e=>me(r,e,t))||ve(n)||ye(n))continue;let o=me(r,{x:n.x,y:n.y-n.height*.4,z:n.z},t),f=-(c*Math.sin(n.yaw)+l*Math.cos(n.yaw))/u,p=d*2.5+f*1.5+n.width/14-u/110-e/16+(o?.8:0);p>s&&(i=t,a=e,s=p)}}if(!i)return;ce.add(i);let c=i,l={...be(c,r,a),art:t};h.billboards.push(l);let{x:u,z:d,width:f,height:p}=l,m=Math.round(Math.sin(l.yaw)),g=Math.round(Math.cos(l.yaw)),_=m!==0;for(let e of[-.36,.36])h.slabs.push({x:u-m*.45+(_?0:e*f),y:c.y1,z:d-g*.45+(_?e*f:0),sx:.4,sy:a+p*.8,sz:.4,yaw:0,color:[.3,.33,.4]});let v=p8(u,d,_?2.2:f/2+.5,_?f/2+.5:2.2),y=e=>e.filter(e=>Math.abs(e.y-c.y1)>1||!d8(v,p8(e.x,e.z,e.sx/2,e.sz/2)));h.units=y(h.units),h.huts=y(h.huts),h.tanks=y(h.tanks),h.flags=y(h.flags)});for(let e of[{x:-156,z:-118,height:82},{x:210,z:-102,height:94},{x:58,z:-372,height:76},{x:-128,z:-22,height:98},{x:205,z:-300,height:88},{x:-215,z:-365,height:104}]){if(s.some(t=>d8(t,p8(e.x,e.z,4,4))))continue;let t=Math.atan2(e.x-p,e.z-m)+r(-.5,.5),n=r(30,42);h.cranes.push({x:e.x,z:e.z,height:e.height,yaw:t,jib:n});let i=p8(e.x,e.z,6,6),a=e=>e.filter(e=>!d8(i,p8(e.x,e.z,e.w/2,e.d/2)));h.blocks=a(h.blocks),h.skyline=a(h.skyline);let o=e=>e.filter(e=>!d8(i,p8(e.x,e.z,e.sx/2,e.sz/2)));h.parapets=o(h.parapets),h.units=o(h.units),h.huts=o(h.huts),h.tanks=o(h.tanks),h.masts=o(h.masts),h.slabs=o(h.slabs),h.flags=o(h.flags)}return h.flocks.push({x:-70,y:44,z:-120,radius:34,count:14},{x:205,y:56,z:-330,radius:45,count:12},{x:30,y:72,z:-405,radius:60,count:10}),h}function b8(e,t,n,r){let i=t===`box`?new tu(1,1,1):new nu(.5,.5,1,32,1),a=new gl(i,n,e.length),o=new Float32Array(e.length*4),s=new Float32Array(e.length*3),c=new U,l=t===`drum`?10:0;return e.forEach((e,t)=>{let n=e.y1-e.y0;c.makeScale(e.w,n,e.d),c.setPosition(e.x,e.y0+n/2,e.z),a.setMatrixAt(t,c),o.set([e.style+l,e.seed,0,0],t*4),s.set(e.tint,t*3)}),i.setAttribute(`aFacade`,new cl(o,4)),i.setAttribute(`aTint`,new cl(s,3)),a.instanceMatrix.needsUpdate=!0,a.computeBoundingSphere(),a.castShadow=r.cast,a.receiveShadow=r.receive,a.matrixAutoUpdate=!1,a}function x8(e,t){let n=e.getAttribute(`position`).count,r=new Float32Array(n*3);for(let e=0;e<n;e++)r.set(t,e*3);return e.setAttribute(`color`,new ro(r,3)),e}var S8=(e,t,n,r,i,a,o)=>x8(new tu(e,t,n).translate(r,i,a),o),C8=(e,t,n,r,i,a,o,s=16)=>x8(new nu(e,t,n,s).translate(r,i,a),o);function w8(e,t,n,r){let i=new V().subVectors(t,e),a=new tu(n,i.length(),n);return a.applyQuaternion(new _n().setFromUnitVectors(pi.DEFAULT_UP,i.normalize())),a.translate((e.x+t.x)/2,(e.y+t.y)/2,(e.z+t.z)/2),x8(a,r)}function T8(e){let t=e.map(e=>e.index?e.toNonIndexed():e),n=yb(t,!1);for(let t of e)t.dispose();for(let e of t)e.dispose();return n}var E8=[.9,.92,.96],ex=[.11,.13,.18],tx=[.36,.4,.47],nx=()=>S8(1,1,1,0,.5,0,[1,1,1]);function rx(e){let t=[S8(1,.94,1,0,.47,0,E8),S8(.88,.05,.86,0,.965,0,ex)];if(e){for(let e of[-.21,.21])t.push(C8(.18,.18,.07,e,1,0,tx,8));for(let e=0;e<3;e++)t.push(S8(.76,.06,.02,0,.3+e*.19,.505,ex));t.push(S8(.08,.5,1.04,-.5,.45,0,tx))}return T8(t)}function ix(){let e=[];for(let t of[-.68,.68])for(let n of[-.68,.68])e.push(S8(.13,.95,.13,t,.475,n,ex));return e.push(S8(1.7,.1,1.7,0,.93,0,tx),C8(1,1,1.55,0,1.75,0,E8,14),C8(1.025,1.025,.09,0,1.35,0,tx,14),C8(1.025,1.025,.09,0,2.1,0,tx,14),C8(.08,1.1,.5,0,2.775,0,tx,14)),T8(e)}function ax(){let e=[1,1,1],t=[C8(.045,.1,1,0,.5,0,e,6)];for(let[n,r]of[[.55,1.25],[.72,.95],[.89,.65]])t.push(S8(r,.008,.07,0,n,0,e),S8(.06,.05,.06,-r/2,n+.02,0,e),S8(.06,.05,.06,r/2,n+.02,0,e));return t.push(S8(.16,.012,.16,0,1.006,0,[1,.25,.2])),T8(t)}function ox(){return T8([S8(1,.94,1,0,.47,0,E8),S8(1.08,.07,1.08,0,.975,0,[.95,.96,.98]),S8(.3,.64,.02,.1,.32,.506,tx),S8(.34,.04,.06,.1,.67,.52,ex),C8(.05,.05,.22,-.28,1.12,-.2,tx,8)])}function sx(e,t,n,r){let i=new gl(e,t,n.length),a=new U,o=new V,s=new _n,c=new V,l=new W;return n.forEach((e,t)=>{o.set(e.x,e.y,e.z),s.setFromAxisAngle(pi.DEFAULT_UP,e.yaw),c.set(e.sx,e.sy,e.sz),i.setMatrixAt(t,a.compose(o,s,c)),i.setColorAt(t,l.setRGB(e.color[0],e.color[1],e.color[2]))}),i.instanceMatrix.needsUpdate=!0,i.computeBoundingSphere(),i.castShadow=r,i.receiveShadow=r,i.matrixAutoUpdate=!1,i}function cx(e){let t=new _u({vertexColors:!0,roughness:.78,metalness:.04});return[sx(nx(),t,e.parapets,!0),sx(rx(!0),t,e.units.filter(e=>e.near),!0),sx(rx(!1),t,e.units.filter(e=>!e.near),!1),sx(ix(),t,e.tanks,!0),sx(ax(),t,e.masts,!1),sx(ox(),t,e.huts,!0),sx(nx(),t,e.slabs,!0)].filter(e=>e.count>0)}var lx=[.66,.035,.012],ux=[.86,.87,.9],dx=[.13,.15,.2],fx=36,px=(e,t,n)=>new V(e,t,n),mx=e=>Math.floor(e/9)%2==0?lx:ux;function hx(e,t){let n=[],r=1.25,i=[[-1.25,-1.25],[r,-1.25],[r,r],[-1.25,r]];for(let t=0;t<e.height;t+=3){let r=Math.min(e.height,t+3),a=mx(e.height-t);for(let e=0;e<4;e++){let[o,s]=i[e],[c,l]=i[(e+1)%4];n.push(w8(px(o,t,s),px(o,r,s),.24,a)),n.push(w8(px(o,r,s),px(c,r,l),.12,a));let u=Math.floor(t/3)%2==0;n.push(w8(px(u?o:c,t,u?s:l),px(u?c:o,r,u?l:s),.11,a))}}n.push(S8(4.4,.8,4.4,0,.4,0,dx));for(let r of n)r.translate(e.x,t,e.z);return n}function gx(){let e=[];for(let t=0;t<fx;t+=3){let n=Math.min(fx,t+3),r=mx(t);e.push(w8(px(-.8,0,t),px(-.8,0,n),.18,r)),e.push(w8(px(.8,0,t),px(.8,0,n),.18,r)),e.push(w8(px(0,1.5,t),px(0,1.5,n),.18,r)),e.push(w8(px(-.8,0,t),px(.8,0,t),.1,r));for(let i of[-.8,.8])e.push(w8(px(i,0,t),px(0,1.5,(t+n)/2),.1,r)),e.push(w8(px(0,1.5,(t+n)/2),px(i,0,n),.1,r))}return e.push(S8(1.9,.3,12,0,0,-6,lx),S8(2.2,2.2,3.2,0,-.9,-10.6,dx),S8(2.2,2.1,2.3,1.45,-1.3,1.2,ux),S8(2.24,.9,1.4,1.46,-1,1.75,dx),w8(px(0,0,-.6),px(0,7.5,0),.34,lx),w8(px(0,0,.9),px(0,7.5,0),.2,lx),w8(px(0,7.5,0),px(0,1.5,fx*.72),.09,dx),w8(px(0,7.5,0),px(0,.2,-11),.09,dx),S8(1.5,.4,1.1,0,-.3,fx*.6,dx),w8(px(0,-.4,fx*.6),px(0,-17,fx*.6),.07,dx),S8(.8,1.1,.8,0,-17.4,fx*.6,lx)),T8(e)}function _x(e,t){if(e.length===0)return{meshes:[],update:()=>{}};let n=new _u({vertexColors:!0,roughness:.6,metalness:.1}),r=new _c(T8(e.flatMap(e=>hx(e,t))),n);r.matrixAutoUpdate=!1;let i=new gl(gx(),n.clone(),e.length);i.frustumCulled=!1;let a=new U,o=new V,s=new _n,c=new V,l=n=>{for(let r=0;r<e.length;r++){let l=e[r];o.set(l.x,t+l.height,l.z),s.setFromAxisAngle(pi.DEFAULT_UP,l.yaw+Math.sin(n*.045+r*2.1)*.22),c.set(1,1,l.jib/fx),i.setMatrixAt(r,a.compose(o,s,c))}i.instanceMatrix.needsUpdate=!0};return l(0),{meshes:[r,i],update:l}}var vx=`
attribute vec4 aFacade;
attribute vec3 aTint;
varying vec3 vFacadeWorld;
varying vec3 vFacadeNormal;
varying vec3 vFacadeTint;
varying vec4 vFacade;
varying vec4 vRoof;
varying float vAboveBase;
`,yx=`
{
  mat4 cityMatrix = modelMatrix * instanceMatrix;
  vec3 boxSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vFacadeWorld = (cityMatrix * vec4(transformed, 1.0)).xyz;
  vFacadeNormal = normalize(mat3(cityMatrix) * objectNormal);
  vFacade = vec4(aFacade.xy, boxSize.y, 0.0);
  vFacadeTint = aTint;
  vRoof = vec4(position.x * boxSize.x, position.z * boxSize.z, 0.5 * boxSize.x, 0.5 * boxSize.z);
  vAboveBase = (position.y + 0.5) * boxSize.y;
}
`,bx=`
uniform float uStreetY;
uniform vec3 uDepthHaze;
varying vec3 vFacadeWorld;
varying vec3 vFacadeNormal;
varying vec3 vFacadeTint;
varying vec4 vFacade;
varying vec4 vRoof;
varying float vAboveBase;

float cityHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float cityNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cityHash(i), cityHash(i + vec2(1.0, 0.0)), f.x),
             mix(cityHash(i + vec2(0.0, 1.0)), cityHash(i + vec2(1.0, 1.0)), f.x), f.y);
}

/** Integral of a periodic pulse that is 1 on [lo, hi] of every period. */
float pulseSum(float x, float period, float lo, float hi) {
  float n = floor(x / period);
  return n * (hi - lo) + clamp(x - n * period - lo, 0.0, hi - lo);
}

/** Fraction of a filter of width w centred on x that the pulse covers: antialiasing without mipmaps. */
float pulse(float x, float w, float period, float lo, float hi) {
  return (pulseSum(x + 0.5 * w, period, lo, hi) - pulseSum(x - 0.5 * w, period, lo, hi)) / w;
}
`,xx=`
float facadeGlass = 0.0;
float facadeHaze = 0.0;
{
  vec3 n = normalize(vFacadeNormal);
  float style = floor(vFacade.x + 0.5);
  bool cylinder = style >= 10.0;
  if (cylinder) style -= 10.0;
  float seed = vFacade.y;
  float height = vFacade.z;
  float above = vFacadeWorld.y - uStreetY;

  // Position along the wall (metres) and its pixel footprint, computed for every face so the
  // derivatives stay well defined.
  float u = cylinder ? atan(n.z, n.x) * vRoof.z : dot(vFacadeWorld.xz, vec2(-n.z, n.x));
  u += seed * 5.3;
  float v = above;
  float fu = clamp(fwidth(u), 1e-4, 40.0);
  float fv = clamp(fwidth(v), 1e-4, 40.0);
  vec2 roofPos = vRoof.xy;
  vec2 roofWidth = max(fwidth(vRoof.xy), vec2(1e-3));

  vec3 base = vec3(0.8, 0.82, 0.86);
  float rough = 0.85;
  float metal = 0.0;

  if (n.y > 0.5) {
    // Rooftop: pale membrane with panel seams, tar patches, a raised rim and a gutter.
    float mottling = cityNoise(vFacadeWorld.xz * 0.21 + seed) * 0.65 + cityNoise(vFacadeWorld.xz * 1.3) * 0.35;
    base = mix(vec3(0.57, 0.61, 0.68), vec3(0.74, 0.76, 0.8), mottling);
    float seam = max(pulse(vFacadeWorld.x, roofWidth.x, 3.4, 0.0, 0.07), pulse(vFacadeWorld.z, roofWidth.y, 3.4, 0.0, 0.07));
    base *= 1.0 - seam * 0.22;
    vec2 patchCell = floor((vFacadeWorld.xz + seed) / 4.6);
    float patchHash = cityHash(patchCell);
    base = mix(base, vec3(0.3, 0.34, 0.42), step(0.9, patchHash) * 0.55);
    float edge = cylinder ? vRoof.z - length(vRoof.xy) : min(vRoof.z - abs(roofPos.x), vRoof.w - abs(roofPos.y));
    float soften = max(roofWidth.x, roofWidth.y);
    float rim = 1.0 - smoothstep(0.5 - soften, 0.5 + soften, edge);
    float gutter = smoothstep(0.5 - soften, 0.5 + soften, edge) * (1.0 - smoothstep(1.0 - soften, 1.0 + soften, edge));
    base = mix(base, base * 0.7, gutter);
    base = mix(base, vec3(0.86, 0.88, 0.92), rim);
    if (style > 4.5) base = vec3(0.84, 0.86, 0.9);
    rough = 0.9;
  } else if (n.y < -0.5) {
    base = vec3(0.2, 0.23, 0.3);
  } else {
    vec3 wall = vec3(0.8, 0.82, 0.855);
    vec3 glass = vec3(0.04, 0.085, 0.17);
    float glassMetal = 0.55;
    float glassRough = 0.12;
    float cover = 0.0;
    vec2 module = vec2(1.6, 3.7);
    float shade = 0.0;

    if (style < 0.5) {
      // Ribbon windows: long dark bands between white spandrels, split by thin mullions.
      module = vec2(1.55, 3.7);
      cover = pulse(v, fv, module.y, 1.05, 2.9) * (1.0 - pulse(u, fu, module.x, 0.0, 0.09));
      shade = pulse(v, fv, module.y, 0.82, 1.05) + pulse(v, fv, module.y, 2.9, 3.0);
    } else if (style < 1.5) {
      // Curtain wall: blue glass from edge to edge, pale transoms and a few white ribs.
      module = vec2(1.85, 3.5);
      float frame = max(pulse(v, fv, module.y, 0.0, 0.22), pulse(u, fu, module.x, 0.0, 0.09));
      float rib = pulse(u, fu, module.x * 4.0, 0.0, 0.4);
      cover = (1.0 - frame) * (1.0 - rib);
      wall = vec3(0.52, 0.62, 0.76);
      wall = mix(wall, vec3(0.86, 0.89, 0.93), rib);
      glass = vec3(0.055, 0.155, 0.33);
      glassMetal = 0.86;
      glassRough = 0.07;
    } else if (style < 2.5) {
      // Punched windows: a white frame grid with deep square openings.
      module = vec2(2.3, 3.5);
      float acrossU = pulse(u, fu, module.x, 0.45, 1.9);
      cover = acrossU * pulse(v, fv, module.y, 0.95, 2.75);
      shade = acrossU * pulse(v, fv, module.y, 2.75, 2.98) * 1.4;
      wall = vec3(0.82, 0.83, 0.85);
    } else if (style < 3.5) {
      // Smoked glass crossed by white floor slabs and fins.
      module = vec2(1.4, 3.6);
      float slab = pulse(v, fv, module.y, 0.0, 0.34);
      float fin = pulse(u, fu, 5.6, 0.0, 0.34);
      cover = (1.0 - slab) * (1.0 - fin) * (1.0 - pulse(u, fu, module.x, 0.0, 0.05));
      glass = vec3(0.018, 0.04, 0.085);
      glassMetal = 0.72;
      glassRough = 0.09;
      wall = vec3(0.83, 0.85, 0.89);
    } else if (style < 4.5) {
      // Banded: ribbon windows with an orange floor every so often.
      module = vec2(2.4, 3.7);
      cover = pulse(v, fv, module.y, 1.05, 2.8) * (1.0 - pulse(u, fu, module.x, 0.0, 0.16));
      float band = pulse(v + seed * 3.7, fv, module.y * 4.0, 0.0, 1.05);
      wall = mix(wall, vec3(0.92, 0.28, 0.015), band);
      cover *= 1.0 - band;
    } else {
      // Plain panels (machine rooms, collars).
      cover = 0.0;
      wall *= 1.0 - 0.1 * max(pulse(u, fu, 2.4, 0.0, 0.05), pulse(v, fv, 1.8, 0.0, 0.05));
    }

    // Some windows are brighter (blinds, reflections of neighbours) where they are big enough to see.
    float detail = 1.0 - smoothstep(0.1, 0.45, max(fu / module.x, fv / module.y));
    if (detail > 0.0 && style < 4.5) {
      vec2 cell = vec2(floor(u / module.x), floor(v / module.y));
      float h = cityHash(cell + seed * 1.7);
      glass = mix(glass, glass * 1.7 + vec3(0.1, 0.14, 0.19), step(0.86, h) * 0.6 * detail);
      glass *= 1.0 + (cityHash(cell.yx + 9.1) - 0.5) * 0.3 * detail;
    }
    wall *= 1.0 - clamp(shade, 0.0, 1.0) * 0.34;
    // A little weathering so big white walls are not flat.
    wall *= 0.95 + 0.09 * cityNoise(vec2(u * 0.09, v * 0.05) + seed);

    // White cornice under the roof line.
    float cornice = clamp((vAboveBase - (height - 0.75)) / fv + 0.5, 0.0, 1.0);
    cover *= 1.0 - cornice;
    wall = mix(wall, vec3(0.88, 0.9, 0.93), cornice);

    // Street level: taller, darker shopfronts between columns.
    float lobby = 1.0 - smoothstep(4.6, 5.0, above);
    wall = mix(wall, wall * 0.62, lobby);
    cover = mix(cover, 1.0 - pulse(u, fu, 4.4, 0.0, 0.9), lobby);

    base = mix(wall * vFacadeTint, glass * vFacadeTint, cover);
    rough = mix(0.82, glassRough, cover);
    metal = mix(0.0, glassMetal, cover);
    facadeGlass = cover;
  }

  // Depth cue: the canyons between buildings sink into a cool shade.
  float light = smoothstep(-4.0, 36.0, above);
  base *= mix(vec3(0.46, 0.56, 0.78), vec3(1.0), light);
  facadeHaze = (1.0 - light) * 0.3;

  diffuseColor.rgb = base;
  roughnessFactor = rough;
  metalnessFactor = metal;
}
`;function Sx(e){let t=new _u({color:0xffffff,roughness:.85,metalness:0});return t.onBeforeCompile=t=>{t.uniforms.uStreetY={value:e},t.uniforms.uDepthHaze={value:new W(9417952)},t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
${vx}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
${yx}`),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
${bx}`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
${xx}`).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
reflectedLight.indirectSpecular *= 1.0 + facadeGlass * 0.85;`).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
gl_FragColor.rgb = mix(gl_FragColor.rgb, uDepthHaze, facadeHaze);`)},t.customProgramCacheKey=()=>`vermilion-facade`,t}var Cx=()=>fu.clone(G.fog),wx=`
attribute vec4 aOrbit;  // centre xyz, radius
attribute vec3 aMotion; // angular speed, phase, height offset
uniform float uTime;
#include <fog_pars_vertex>
void main() {
  float angle = aMotion.y * 6.2831 + uTime * aMotion.x;
  vec3 centre = aOrbit.xyz + vec3(cos(angle) * aOrbit.w, aMotion.z + sin(angle * 2.0 + aMotion.y * 9.0) * 1.6, sin(angle) * aOrbit.w);
  // Forward is the tangent of the circle.
  float turn = sign(aMotion.x);
  vec3 forward = vec3(-sin(angle), 0.0, cos(angle)) * turn;
  vec3 right = vec3(-forward.z, 0.0, forward.x);
  float glide = smoothstep(-0.2, 0.5, sin(uTime * 0.7 + aMotion.y * 30.0));
  float flap = sin(uTime * 7.0 + aMotion.y * 40.0) * 0.55 * glide + 0.12;
  vec3 local = position;
  local.y += abs(local.x) * flap;
  vec3 world = centre + right * local.x + vec3(0.0, local.y, 0.0) + forward * local.z;
  vec4 mvPosition = viewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`,Tx=`
#include <fog_pars_fragment>
void main() {
  gl_FragColor = vec4(0.09, 0.12, 0.2, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`,Ex=`
attribute vec4 aSource; // position xyz, size
attribute vec2 aPuff;   // phase, sway seed
uniform float uTime;
varying vec2 vCorner;
varying float vAge;
varying float vSeed;
#include <fog_pars_vertex>
void main() {
  float age = fract(uTime * 0.16 + aPuff.x);
  vec3 centre = aSource.xyz;
  centre.y += 0.3 + age * 6.5 * aSource.w;
  centre.x += age * age * 4.5 * aSource.w + sin(age * 7.0 + aPuff.y * 20.0) * 0.35 * age;
  centre.z += age * age * 1.5 * aSource.w;
  float size = mix(0.7, 3.6, sqrt(age)) * aSource.w;
  vec4 mvPosition = viewMatrix * vec4(centre, 1.0);
  mvPosition.xy += position.xy * size;
  gl_Position = projectionMatrix * mvPosition;
  vCorner = position.xy * 2.0;
  vAge = age;
  vSeed = aPuff.y;
  #include <fog_vertex>
}
`,e5=`
varying vec2 vCorner;
varying float vAge;
varying float vSeed;
#include <fog_pars_fragment>
void main() {
  float wobble = sin(vCorner.x * 5.0 + vSeed * 30.0) * sin(vCorner.y * 4.0 + vSeed * 11.0) * 0.16;
  float falloff = 1.0 - smoothstep(0.35, 1.0, length(vCorner) + wobble);
  float alpha = falloff * smoothstep(0.0, 0.14, vAge) * (1.0 - vAge) * 0.5;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(mix(vec3(0.72, 0.79, 0.92), vec3(0.95, 0.97, 1.0), 0.5 + vCorner.y * 0.5), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;function t5(e,t,n){let r=e.flocks.reduce((e,t)=>e+t.count,0);if(r===0)return null;let i=tv(n+101),a=new af;a.setAttribute(`position`,new oo([0,0,.35,-.8,0,-.1,0,0,-.12,0,0,.35,0,0,-.12,.8,0,-.1,-.07,0,-.1,.07,0,-.1,0,0,-.45],3));let o=new Float32Array(r*4),s=new Float32Array(r*3),c=0;for(let t of e.flocks){let e=i()<.5?-1:1,n=i();for(let r=0;r<t.count;r++)o.set([t.x+(i()-.5)*9,t.y,t.z+(i()-.5)*9,t.radius+(i()-.5)*8],c*4),s.set([e*(6.5/t.radius)*(.94+i()*.12),n+(i()-.5)*.09,(i()-.5)*6],c*3),c++}a.setAttribute(`aOrbit`,new cl(o,4)),a.setAttribute(`aMotion`,new cl(s,3)),a.instanceCount=r;let l=new _c(a,new hu({name:`CityBirds`,vertexShader:wx,fragmentShader:Tx,uniforms:{...Cx(),uTime:t},fog:!0,side:2}));return l.frustumCulled=!1,l}function n5(e,t,n){let r=e.steam.slice(0,14);if(r.length===0)return null;let i=tv(n+202),a=new af;a.setAttribute(`position`,new oo([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),a.setIndex([0,1,2,0,2,3]);let o=new Float32Array(r.length*12*4),s=new Float32Array(r.length*12*2),c=0;for(let e of r){let t=i();for(let n=0;n<12;n++)o.set([e.x,e.y,e.z,e.scale],c*4),s.set([t+n/12,i()],c*2),c++}a.setAttribute(`aSource`,new cl(o,4)),a.setAttribute(`aPuff`,new cl(s,2)),a.instanceCount=c;let l=new _c(a,new hu({name:`CitySteam`,vertexShader:Ex,fragmentShader:e5,uniforms:{...Cx(),uTime:t},fog:!0,transparent:!0,depthWrite:!1}));return l.frustumCulled=!1,l}function r5(e,t){let n={value:0};return{meshes:[t5(e,n,t),n5(e,n,t)].filter(e=>e!==null),time:n}}var i5=[.98,.33,.012],a5=10;function o5(){let e=T8([S8(.07,1,.07,0,.5,0,[.62,.66,.72]),S8(.12,.03,.12,0,1.01,0,[.62,.66,.72])]);e.setAttribute(`aCloth`,new ro(new Float32Array(e.getAttribute(`position`).count),1));let t=new ru(1.7,1,a5,1).toNonIndexed(),n=t.getAttribute(`position`),r=new Float32Array(n.count);for(let e=0;e<n.count;e++){let t=n.getX(e)/1.7+.5,i=n.getY(e)>0;r[e]=t;let a=i?.99-t*.085:.7+t*.11;n.setXYZ(e,.04+t*1.7,a,0)}return t.computeVertexNormals(),t.setAttribute(`aCloth`,new ro(r,1)),t.deleteAttribute(`uv`),x8(t,i5),e.deleteAttribute(`uv`),T8([e,t])}function s5(e){let t={value:0},n=new _u({vertexColors:!0,roughness:.7,side:2,emissive:2755584});n.onBeforeCompile=e=>{e.uniforms.uTime=t,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute float aCloth;
uniform float uTime;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        float phase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 0.9;
        transformed.z += sin(aCloth * 7.0 - uTime * 6.3 + phase) * 0.24 * aCloth + sin(aCloth * 3.0 - uTime * 2.1 + phase) * 0.2 * aCloth;
        transformed.y += sin(aCloth * 5.0 - uTime * 4.6 + phase) * 0.018 * aCloth - aCloth * aCloth * 0.02;`)},n.customProgramCacheKey=()=>`vermilion-pennant`;let r=new gl(o5(),n,e.length),i=new U,a=new V,o=new _n,s=new V;return e.forEach((e,t)=>{a.set(e.x,e.y,e.z),o.setFromAxisAngle(pi.DEFAULT_UP,e.yaw),s.set(e.sx,e.sy,e.sz),r.setMatrixAt(t,i.compose(a,o,s))}),r.instanceMatrix.needsUpdate=!0,r.computeBoundingSphere(),r.matrixAutoUpdate=!1,{mesh:r,time:t}}var c5=`
uniform float uTime;
uniform vec4 uGrid; // cell, street width, origin x, origin z
uniform vec3 uDepthHaze;
varying vec3 vStreetWorld;

float streetHash(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

/** Antialiased "inside the interval" test. */
float inside(float x, float lo, float hi, float w) {
  return clamp((x - lo) / w + 0.5, 0.0, 1.0) * clamp((hi - x) / w + 0.5, 0.0, 1.0);
}

/**
 * Cars on one road. p.x is across the road (from its centre line), p.y along it.
 * Returns colour in rgb and coverage in a.
 */
vec4 traffic(vec2 p, float road, float w) {
  float side = p.x < 0.0 ? -1.0 : 1.0;
  float speed = 7.0 + streetHash(vec3(road, side, 3.0)) * 5.0;
  float spacing = 17.0;
  float s = (p.y * side - uTime * speed) / spacing;
  float id = floor(s);
  float seed = streetHash(vec3(id, road, side));
  if (seed < 0.42) return vec4(0.0);
  float along = (fract(s) - 0.5) * spacing + (seed - 0.7) * 7.0;
  float across = abs(p.x) - 1.75;
  float body = inside(along, -2.2, 2.2, w) * inside(across, -0.95, 0.95, w);
  if (body <= 0.0) {
    // Soft shadow beside the car.
    float shade = inside(along, -2.2, 2.6, w * 2.0) * inside(across, -0.6, 1.4, w * 2.0);
    return vec4(0.02, 0.03, 0.06, shade * 0.45);
  }
  float pick = streetHash(vec3(id, road, side + 7.0));
  vec3 paint = pick < 0.46 ? vec3(0.82, 0.84, 0.88)
    : pick < 0.66 ? vec3(0.07, 0.09, 0.14)
    : pick < 0.78 ? vec3(0.16, 0.34, 0.68)
    : pick < 0.89 ? vec3(0.95, 0.55, 0.03)
    : vec3(0.62, 0.05, 0.02);
  float glass = inside(along, -0.9, 1.1, w) * inside(across, -0.78, 0.78, w);
  paint = mix(paint, vec3(0.05, 0.09, 0.16), glass * 0.8);
  return vec4(paint, body);
}
`,l5=`
{
  float cell = uGrid.x;
  float half_ = uGrid.y * 0.5;
  vec2 world = vStreetWorld.xz;
  float w = max(max(fwidth(world.x), fwidth(world.y)), 0.02);
  float detail = 1.0 - smoothstep(0.9, 3.0, w);

  // Offsets from the nearest road centre line in each direction.
  vec2 local = world - uGrid.zw;
  vec2 line = floor(local / cell + 0.5);
  vec2 off = local - line * cell;
  vec2 dist = abs(off);

  vec3 plaza = vec3(0.52, 0.56, 0.63);
  float slab = step(0.5, streetHash(vec3(floor(world / 3.0), 1.0)));
  plaza *= 0.95 + 0.08 * slab * detail;
  vec3 color = plaza;

  // Pavement then asphalt, for the road running along z (distance in x) and along x (distance in z).
  float pavement = max(1.0 - clamp((dist.x - half_) / w + 0.5, 0.0, 1.0), 1.0 - clamp((dist.y - half_) / w + 0.5, 0.0, 1.0));
  color = mix(color, vec3(0.44, 0.47, 0.54), pavement);
  float roadX = 1.0 - clamp((dist.x - 3.7) / w + 0.5, 0.0, 1.0);
  float roadZ = 1.0 - clamp((dist.y - 3.7) / w + 0.5, 0.0, 1.0);
  float road = max(roadX, roadZ);
  color = mix(color, vec3(0.085, 0.105, 0.16), road);

  float crossing = 0.0;
  float junction = roadX * roadZ;
  if (detail > 0.0) {
    // Dashed centre lines and crossings ahead of each junction.
    float dashX = inside(dist.x, -0.14, 0.14, w) * step(fract(world.y / 6.0), 0.55);
    float dashZ = inside(dist.y, -0.14, 0.14, w) * step(fract(world.x / 6.0), 0.55);
    float paint = max(dashX * roadX * step(half_ + 4.0, dist.y), dashZ * roadZ * step(half_ + 4.0, dist.x));
    float zebraX = inside(dist.y, half_ + 0.5, half_ + 3.4, w) * roadX * step(fract(off.x / 1.1), 0.55);
    float zebraZ = inside(dist.x, half_ + 0.5, half_ + 3.4, w) * roadZ * step(fract(off.y / 1.1), 0.55);
    crossing = max(zebraX, zebraZ);
    color = mix(color, vec3(0.78, 0.8, 0.85), max(paint, crossing) * detail);

    if (roadX > 0.0 && junction < 0.5) {
      vec4 car = traffic(vec2(off.x, world.y), line.x * 2.0, w);
      color = mix(color, car.rgb, car.a * detail);
    }
    if (roadZ > 0.0 && junction < 0.5) {
      vec4 car = traffic(vec2(off.y, world.x), line.y * 2.0 + 1.0, w);
      color = mix(color, car.rgb, car.a * detail);
    }
  }
  diffuseColor.rgb = color * vec3(0.72, 0.8, 0.98);
}
`;function u5(e){let t={value:0},n=new ru(4200,4200,1,1).rotateX(-Math.PI/2),r=new _u({color:0xffffff,roughness:.95,metalness:0});r.onBeforeCompile=e=>{e.uniforms.uTime=t,e.uniforms.uGrid={value:new sr(c8.cell,c8.street,c8.originX,c8.originZ)},e.uniforms.uDepthHaze={value:new W(9417952)},e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vStreetWorld;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vStreetWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
${c5}`).replace(`#include <color_fragment>`,`#include <color_fragment>
${l5}`).replace(`#include <opaque_fragment>`,`#include <opaque_fragment>
gl_FragColor.rgb = mix(gl_FragColor.rgb, uDepthHaze, 0.3);`)},r.customProgramCacheKey=()=>`vermilion-street`;let i=new _c(n,r);return i.position.y=e,i.updateMatrix(),i.matrixAutoUpdate=!1,i.receiveShadow=!0,i.frustumCulled=!1,{mesh:i,time:t}}var d5=class{group=new mi;clocks=[];slew;buildingDepth=new yu;clutterDepth=new yu;constructor(e,t=7){this.group.name=`city`;let n=y8(e,t),r=Sx(n.streetY),i={cast:!0,receive:!0},a={cast:!1,receive:!1},o=u5(n.streetY),s=s5(n.flags),c=r5(n,t),l=_x(n.cranes,n.streetY),u=o8(n.billboards),d=b8(n.blocks,`box`,r,i),f=cx(n);d.customDepthMaterial=this.buildingDepth;for(let e of f)e.customDepthMaterial=this.clutterDepth;this.group.add(d,b8(n.skyline,`box`,r,a),b8(n.towers,`drum`,r,a),...f,s.mesh,...l.meshes,...c.meshes,o.mesh),u&&this.group.add(u),this.clocks.push(o.time,s.time,c.time),this.slew=e=>l.update(e)}update(e,t){for(let t of this.clocks)t.value=e;this.slew(e)}dispose(){let e=new Set,t=new Set;this.group.traverse(n=>{if(n instanceof _c){e.add(n.geometry);for(let e of Array.isArray(n.material)?n.material:[n.material])t.add(e);n instanceof gl&&n.dispose()}});for(let t of e)t.dispose();this.buildingDepth.dispose(),this.clutterDepth.dispose();for(let e of t)e instanceof _u&&e.map?.dispose(),e.dispose();this.group.clear(),this.group.removeFromParent()}},f5=-30,p5=-Math.PI/2,m5=Math.PI/2,h5=0;function g5(){let e=[],t=[],n=[],r=(t,n,r,i,a,o,s,c=`white`,l={})=>{e.push({id:e.length,kind:t,min:h0(Math.min(n,r),Math.min(i,a),Math.min(o,s)),max:h0(Math.max(n,r),Math.max(i,a),Math.max(o,s)),color:c,...l})},i=(e,t,n,r,i,a)=>({min:h0(Math.min(e,t),Math.min(n,r),Math.min(i,a)),max:h0(Math.max(e,t),Math.max(n,r),Math.max(i,a))}),a=(e,t,n,i,a,o,s=[`north`,`south`,`east`,`west`])=>{r(`building`,e,t,f5,a,n,i,`white`,{variant:o});let c=.24,l=.3;for(let o of s)o===`north`&&r(`parapet`,e,t,a,a+c,n,n+l),o===`south`&&r(`parapet`,e,t,a,a+c,i-l,i),o===`west`&&r(`parapet`,e,e+l,a,a+c,n+l,i-l),o===`east`&&r(`parapet`,t-l,t,a,a+c,n+l,i-l)},o=(e,t,n,i,a,o)=>{let s=a+1.15;r(`gate`,e,t,s,a+5.2,n,i,`white`,{noMantle:!0,noVault:!0});let c=.4;o===`x`?(r(`post`,e,e+c,a,s,n,i,`gray`,{noMantle:!0,noVault:!0}),r(`post`,t-c,t,a,s,n,i,`gray`,{noMantle:!0,noVault:!0})):(r(`post`,e,t,a,s,n,n+c,`gray`,{noMantle:!0,noVault:!0}),r(`post`,e,t,a,s,i-c,i,`gray`,{noMantle:!0,noVault:!0}))},s=(e,t,n,i,a,o,s=`gray`)=>{r(`unit`,e,t,a,a+o,n,i,s)},c=(e,t,n,i,a)=>{r(`rail`,e,t,a,a+1.05,n,i,`gray`,{noVault:!0,noMantle:!0})},l=(e,n,r,i,a=`orange`)=>{t.push({type:`flag`,pos:h0(e,n,r),yaw:i,height:3.2,color:a})},u=(e,n,r,i,a=4.5,o=.55)=>{t.push({type:`stripe`,pos:h0(e,n,r),yaw:i,length:a,width:o})},d=(e,n,r,i,a=2.4)=>{t.push({type:`arrow`,pos:h0(e,n,r),yaw:i,size:a})},f=(e,n,r,i)=>{t.push({type:`pipe`,from:h0(...e),to:h0(...n),radius:r,color:i})},p=(e,n,r,i,a=`red`)=>{t.push({type:`antenna`,pos:h0(e,n,r),height:i,color:a})},m=(e,n,r,i,a)=>{t.push({type:`grate`,pos:h0(e,n,r),width:i,depth:a})},h=(e,n,r,i=.5)=>{t.push({type:`vent`,pos:h0(e,n,r),size:i})},g=(e,n,r,i)=>{t.push({type:`lipTrim`,pos:h0((e+n)/2,r,i),yaw:h5,length:n-e})};a(-13,13,-60,10,24,0),r(`stairhouse`,-4,4,24,27.2,7,10,`white`,{face:`north`,noVault:!0}),s(-12,-8,-11,-7,24,1.3),s(8.5,12,-30.5,-27,24,1.1),s(-12,-9.5,-52,-47,24,1.2),r(`duct`,-13,13,24,24.85,-22.6,-22,`red`),o(-13,13,-40,-38.6,24,`x`),u(-2.6,24,-34,h5,5),u(2.6,24,-34,h5,5),u(0,24,-55,h5,7,.9),d(0,24,-49,h5),m(4.5,24,-6,2.4,2.4),m(-5,24,-32,1.8,1.8),h(6,24,-16),h(-7,24,-44,.6),f([-12.4,24.3,6],[-12.4,24.3,-36],.16,`red`),f([12.4,24.3,-2],[12.4,24.3,-36],.12,`gray`),p(10.5,24,7,7),l(-10,24,-58.5,h5),l(10,24,-58.5,h5),a(-11,11,-88,-63.5,24,1),s(-9,-4.5,-81,-77,24,1.4),s(4,9,-74.5,-71,24,1.2),r(`stairhouse`,8,11,24,26.8,-68,-64.5,`white`,{face:`west`,noVault:!0}),u(0,24,-84.5,h5,6,.9),g(-11,11,24.24,-88.03),d(0,24,-78,h5),h(-6,24,-68),a(-9,9,-113,-93,22.5,2),s(-2,2,-104,-102.5,22.5,1,`red`),c(-9,-8.85,-110,-96,22.5),c(8.85,9,-110,-96,22.5),u(0,22.5,-109.5,h5,6,.9),l(-7.5,22.5,-94.5,h5,`red`),l(7.5,22.5,-94.5,h5,`red`),m(-4.5,22.5,-99,2,2),a(-10,10,-137,-118,23.2,3),s(-9,-5,-128,-124,23.2,1.6),s(5,9,-133,-130,23.2,1),c(-10,-9.85,-135,-121,23.2),c(9.85,10,-135,-121,23.2),u(0,23.2,-133.5,h5,6,.9),g(-10,10,23.44,-137.03),l(-8.5,23.2,-120,h5,`red`),l(8.5,23.2,-120,h5,`red`),p(-8,23.2,-122,6,`gray`),f([9.4,23.5,-120],[9.4,23.5,-134],.14,`red`),a(-11,11,-170,-143,21.5,0,[`south`,`west`]),r(`billboard`,-11,11,21.5,27.6,-171.2,-170,`white`,{face:`south`,variant:0,noMantle:!0,noVault:!0}),r(`stairhouse`,-11,-7.5,21.5,24.4,-170,-165,`white`,{face:`east`,noVault:!0}),s(-10.5,-7,-150,-146.5,21.5,1.3),d(0,21.5,-152,h5,2.2),d(1.5,21.5,-156.8,p5,3),u(7.5,21.5,-156.75,p5,6,.9),l(-9.5,21.5,-144.5,h5,`red`),l(9.5,21.5,-144.5,h5,`red`),r(`ledge`,11,15.5,20.62,21,-158.1,-155.4,`gray`,{noMantle:!0});for(let e of[-158.1,-155.4])f([10.6,21.9,e],[15.9,21.4,e],.07,`red`),n.push(e);a(15.5,84,-168,-146,20.5,1,[`north`,`west`]),o(26,27.5,-168,-146,20.5,`z`),r(`duct`,34,34.8,20.5,21.35,-168,-146,`red`),o(42,49,-168,-146,20.5,`z`),o(58,59.5,-168,-146,20.5,`z`),s(52,54.5,-168,-161,20.5,1.2),s(52,54.5,-151,-146,20.5,1.2),s(65,69,-168,-164,20.5,1.4),c(61,84,-168,-167.85,20.5),u(20,20.5,-157,p5,5),u(39,20.5,-157,p5,4),d(31,20.5,-157,p5),d(55.5,20.5,-156,p5),m(63,20.5,-163,2.2,2.2),h(30,20.5,-165,.6),h(37,20.5,-149,.5),f([16,20.8,-167.4],[25,20.8,-167.4],.18,`red`),f([28,20.8,-167.4],[41,20.8,-167.4],.18,`gray`),p(18,20.5,-166,8),r(`wall`,80,102,f5,27,-146,-144.8,`red`,{runnable:!0,noMantle:!0,noVault:!0}),t.push({type:`wallArrow`,pos:h0(83,21.4,-146),yaw:p5,face:`north`,size:1.1}),t.push({type:`wallArrow`,pos:h0(91,21.4,-146),yaw:p5,face:`north`,size:1.1}),u(78,20.5,-147.2,-Math.PI/2-.12,8,.6),d(72,20.5,-148.3,-Math.PI/2-.2,2.4),a(97.5,124,-172,-146,20,2,[`south`]),r(`billboard`,124,125.2,20,26.2,-172,-146,`white`,{face:`west`,variant:1,noMantle:!0,noVault:!0}),s(99,103,-172,-168,20,1.5),s(118,122.5,-151,-147,20,1.2),l(99,20,-147.5,p5,`red`),l(99,20,-170.5,p5,`red`),d(111,20,-163,h5,3),u(111,20,-168.5,h5,5,.9),h(121,20,-166,.6),a(102,120,-206,-176.5,19,3,[`south`,`east`]),r(`duct`,102,120,19,20.05,-186.6,-186,`red`),o(102,120,-197,-195,19,`x`),d(108,19,-200,.35,2.4),u(102.85,19,-202,h5,5,.6),h(116,19,-181),m(115,19,-191,2,2),r(`wall`,100.8,102,f5,25.5,-224,-201.5,`red`,{runnable:!0,noMantle:!0,noVault:!0}),t.push({type:`wallArrow`,pos:h0(102,21.2,-204),yaw:h5,face:`east`,size:1.8}),t.push({type:`wallArrow`,pos:h0(102,21.2,-214),yaw:h5,face:`east`,size:1.8}),a(102,122,-236,-219.5,18.5,0,[`east`]),r(`duct`,102,122,18.5,19.45,-228.6,-228,`red`),l(120.5,18.5,-221,h5,`red`),a(102,122,-252,-236,20.7,1,[`east`,`west`]),r(`ledge`,102,122,20.5,20.7,-236.25,-236,`red`),o(102,122,-245,-243.5,20.7,`x`),u(112,20.7,-249.5,h5,4,.9),g(102,122,20.7,-252.055),p(120,20.7,-250,7),h(105,20.7,-240),a(100,124,-285,-257,15.5,2,[`south`,`east`]),r(`billboard`,100,124,15.5,22,-286.2,-285,`white`,{face:`south`,variant:2,noMantle:!0,noVault:!0}),r(`stairhouse`,120,124,15.5,18.6,-263,-258,`white`,{face:`west`,noVault:!0}),s(118,122,-283,-279,15.5,1.3),d(112,15.5,-266,h5,2.2),d(108.5,15.5,-271,m5,3),u(103.5,15.5,-271,m5,6,.9),m(117,15.5,-275,2.4,2.4),a(73,95,-283,-259,15,3),r(`duct`,85,85.7,15,15.85,-283,-259,`red`),r(`duct`,78.2,78.9,15,15.85,-283,-259,`red`),u(76,15,-271,m5,4.5,.9),l(93.5,15,-260.5,m5,`red`),l(93.5,15,-281.5,m5,`red`),h(90,15,-263,.6),p(92,15,-281,6,`gray`),a(45,68.5,-282,-260,15.6,0),s(58,62,-282,-277,15.6,1.5),s(57,60,-264,-260,15.6,1.1),t.push({type:`springboard`,pos:h0(46.6,15.6,-271),yaw:m5,width:5,length:3}),u(53,15.6,-271,m5,6,.7),d(58,15.6,-271,m5),l(66.5,15.6,-261.5,m5,`red`),l(66.5,15.6,-280.5,m5,`red`),a(14,37.5,-283,-259,16.8,1,[`north`,`south`,`east`]),t.push({type:`cableAnchor`,pos:h0(15.6,16.8,-271),yaw:m5,height:2.5}),d(27,16.8,-271,m5,3),u(22,16.8,-271,m5,6,.9),s(30,34,-283,-278,16.8,1.3),s(24,27,-263,-259,16.8,1),l(36,16.8,-261,m5,`red`),l(36,16.8,-281,m5,`red`),a(-52,-16,-286,-256,9.5,2),t.push({type:`cableAnchor`,pos:h0(-22,9.5,-271),yaw:m5,height:2.5}),t.push({type:`finishGate`,pos:h0(-40,9.5,-271),yaw:m5,width:14}),u(-30,9.5,-271,m5,10,1.4),d(-34,9.5,-271,m5,3.4),s(-51,-46,-285,-280,9.5,2.2),s(-30,-26,-261,-257,9.5,1.3),l(-40,9.5,-262.5,m5,`red`),l(-40,9.5,-279.5,m5,`red`),p(-50,9.5,-258,9),t.push({type:`beacon`,pos:h0(-86,f5,-271),height:118});let _=[{id:0,from:h0(15.6,19.3,-271),to:h0(-22,12,-271)}],v=[i(45,48.6,15.5,16.4,-273.5,-268.5)],y=[{index:0,name:`Warm-Up`,spawn:h0(0,24,4.5),yaw:h5,trigger:i(-4,4,23.5,29,0,7)},{index:1,name:`Rooftops`,spawn:h0(0,24,-66),yaw:h5,trigger:i(-11,11,23.5,30,-73,-63.5)},{index:2,name:`Ductworks`,spawn:h0(-3,21.5,-156.75),yaw:p5,trigger:i(-11,20,20,28,-170,-143)},{index:3,name:`The Span`,spawn:h0(62.5,20.5,-155),yaw:p5,trigger:i(60.5,68,20,27,-168,-146)},{index:4,name:`Gauntlet`,spawn:h0(111,20,-155),yaw:h5,trigger:i(97.5,124,19.5,27,-172,-146)},{index:5,name:`Last Delivery`,spawn:h0(113,15.5,-271),yaw:m5,trigger:i(73,124,14.5,22,-285,-257)}],b=(e,t,n,r,a,o,s,c=.5)=>({id:e,volume:i(t,n,r-c,r+5,a,o),text:s}),x=[b(`move`,-13,13,24,-4,7,`[W][A][S][D] Move  ·  Mouse to look`),b(`sprint`,-13,13,24,-13,-4,`Hold [Shift] to sprint`),b(`obstacle`,-13,13,24,-21.9,-13,`[Space] to jump the red duct, or [E] to vault it`),b(`slide`,-13,13,24,-38.6,-29,`Sprint, then hold [C] to slide under`),b(`gap`,-13,13,24,-60,-46,`Sprint and [Space] across the gap`),b(`takeoff`,-11,11,24,-88,-79,`Red paint marks the take-off`),b(`turn`,-11,11,21.5,-168,-146,`Follow the red arrows`),b(`tunnel`,36,42,20.5,-168,-146,`A slide keeps your speed. Stay low`),b(`wall`,68,84,20.5,-168,-146,`Sprint along the red wall, [Space] near the edge, keep holding [W]`),b(`walljump`,100,118,19,-206.5,-188,`Wall run again: hug the red wall, [Space] at the edge, hold [W]`),b(`climb`,102,122,18.5,-236,-229,`[Space] at the red ledge and pull yourself up`),b(`roll`,102,122,20.7,-265,-245,`Jump, then hold [C] in the air to roll on landing`,5.7),b(`ducts`,74,96,15,-283,-259,`[E] vaults the ducts, then [Space] over the gap behind them`),b(`springboard`,48.6,62,15.6,-282,-260,`Sprint over the red ramp to launch`),b(`zipline`,14,33,16.8,-283,-259,`Jump into the cable, or press [E] beneath it`)];for(let e of n)for(let t=0;t<5;t++){let n=11+t*.9,i=21.9-.5*(n+.45-10.6)/5.3+.07;r(`barrier`,n,n+.9,21,i,e-.07,e+.07,`red`,{noMantle:!0,noVault:!0})}return{name:`Courier Run 07`,solids:e,props:t,ziplines:_,springboards:v,checkpoints:y,finish:i(-44,-38.5,9,16,-286,-256),hints:x,streetY:f5}}var _5={roof:12,concrete:4,sheet:1.6,louvre:.8,wallRun:4.8,grating:.8,hazardU:1.2,hazardV:.6,facadeU:12,facadeV:14.4},v5=`"Segoe UI", "Helvetica Neue", Arial, sans-serif`,y5=`"Arial Black", "Segoe UI Black", "Segoe UI", Arial, sans-serif`,b5=(e,t)=>{let n=document.createElement(`canvas`);return n.width=e,n.height=t,[n,n.getContext(`2d`)]},x5=(e,n=!0,r=!0,i=8)=>{let a=new wl(e);return n&&(a.colorSpace=ft),r&&(a.wrapS=a.wrapT=t),a.anisotropy=i,a},S5=(e,t,n,r,i)=>{let a=e.getImageData(0,0,t,n),o=a.data;for(let e=0;e<o.length;e+=4){let t=(i()-.5)*r;o[e]+=t,o[e+1]+=t,o[e+2]+=t}e.putImageData(a,0,0)},C5=(e,t,n,r,i,a,o)=>{for(let s of[-t,0,t])for(let c of[-t,0,t]){let l=n+s,u=r+c;if(l+i<0||l-i>t||u+i<0||u-i>t)continue;let d=e.createRadialGradient(l,u,0,l,u,i);d.addColorStop(0,`rgba(${a},${o})`),d.addColorStop(1,`rgba(${a},0)`),e.fillStyle=d,e.fillRect(l-i,u-i,i*2,i*2)}};function w5(){let e=1024,t=tv(11),[n,r]=b5(e,e);r.fillStyle=`#e7e9ec`,r.fillRect(0,0,e,e);for(let e=0;e<4;e++)for(let n=0;n<4;n++){let i=t()-.5;r.fillStyle=i>0?`rgba(255,255,255,${i*.16})`:`rgba(116,128,148,${-i*.11})`,r.fillRect(e*256,n*256,256,256)}for(let n=0;n<60;n++){let n=24+t()*130,i=t()>.28;C5(r,e,t()*e,t()*e,n,i?`96,108,128`:`255,255,255`,.03+t()*.07)}S5(r,e,e,18,t);for(let n=0;n<2600;n++){r.fillStyle=t()>.55?`rgba(255,255,255,${.3+t()*.4})`:`rgba(88,98,116,${.12+t()*.22})`;let n=1+t()*2.4;r.fillRect(t()*e,t()*e,n,n)}let i=(e,t,n,i)=>{r.fillStyle=`rgba(100,110,128,0.34)`,r.fillRect(e,t,n,i),r.fillStyle=`rgba(255,255,255,0.75)`,n>i?r.fillRect(e,t+i,n,2):r.fillRect(e+n,t,2,i)};for(let t=0;t<4;t++)i(0,t*256,e,3);for(let t=0;t<4;t++){let n=t%2*256;for(let r=0;r<2;r++)i((n+r*256*2+128)%e,t*256+3,3,253)}for(let t=0;t<4;t++)for(let n=20;n<e;n+=64)r.fillStyle=`rgba(96,108,128,0.45)`,r.beginPath(),r.arc(n,t*256+12,2.6,0,Math.PI*2),r.fill(),r.fillStyle=`rgba(255,255,255,0.8)`,r.fillRect(n-1.5,t*256+8.6,3,1.4);for(let n=0;n<22;n++){let n=t()*e,i=t()*e;r.strokeStyle=`rgba(72,80,96,${.07+t()*.1})`,r.lineWidth=1.5+t()*3,r.lineCap=`round`,r.beginPath(),r.moveTo(n,i),r.quadraticCurveTo(n+(t()-.5)*70,i+(t()-.5)*70,n+(t()-.5)*120,i+(t()-.5)*120),r.stroke()}for(let e=0;e<5;e++){let e=60+t()*884,n=60+t()*884,i=50+t()*90,a=40+t()*60;r.fillStyle=`rgba(150,160,176,0.16)`,r.fillRect(e,n,i,a),r.strokeStyle=`rgba(110,120,138,0.22)`,r.lineWidth=2,r.strokeRect(e,n,i,a)}for(let n=0;n<4;n++){let n=90+t()*844,i=90+t()*844;C5(r,e,n,i,34,`70,80,96`,.14),r.fillStyle=`rgba(62,70,84,0.55)`,r.beginPath(),r.arc(n,i,7,0,Math.PI*2),r.fill(),r.strokeStyle=`rgba(255,255,255,0.7)`,r.lineWidth=2,r.beginPath(),r.arc(n,i,10,0,Math.PI*2),r.stroke()}return n}var T5=.25;function E5(){let[e,t]=b5(1024,1024),[n,r]=b5(256,256);return{canvas:e,orm:n,surface:{g:t,o:r,rect(e,n,i,a,o,s,c){t.fillStyle=o,t.fillRect(e,n,i,a),r.fillStyle=`rgb(255,${Math.round(s*255)},${Math.round(c*255)})`,r.fillRect(e*T5,n*T5,Math.max(1,i*T5),Math.max(1,a*T5))}}}}var e7=(e,t,n,r,i)=>{let a=e.createLinearGradient(0,t,0,t+n);return a.addColorStop(0,r),a.addColorStop(1,i),a},t7=(e,t,n,r,i,a,o)=>{let s=e.createLinearGradient(t,n+i,t+r,n),c=.2+o()*.6;s.addColorStop(Math.max(0,c-.22),`rgba(255,255,255,0)`),s.addColorStop(c,`rgba(236,246,255,${a})`),s.addColorStop(Math.min(1,c+.22),`rgba(255,255,255,0)`),e.fillStyle=s,e.fillRect(t,n,r,i)};function n7(e){let{canvas:t,orm:n,surface:r}=E5(),{g:i}=r;for(let t=0;t<4;t++){let n=t*256;for(let t=0;t<8;t++){let a=t*128,o=46+e()*14+(e()>.85?10:0),s=207+e()*9;r.rect(a,n,128,196,e7(i,n,196,`hsl(${s},52%,${o+10}%)`,`hsl(${s+4},50%,${o-9}%)`),.06,.48),t7(i,a,n,128,196,.1+e()*.16,e),r.rect(a,n+196,128,60,`hsl(${s+2},30%,${36+e()*6}%)`,.22,.38)}r.rect(0,n,1024,6,`#dbe2ea`,.35,.6),r.rect(0,n+6,1024,5,`rgba(18,34,54,0.42)`,.3,.4),r.rect(0,n+196,1024,4,`#b9c4d1`,.35,.6)}for(let e=0;e<8;e++){let t=e*128,n=e%2==0?9:4;r.rect(t,0,n,1024,`#ccd5df`,.32,.62),r.rect(t+n,0,3,1024,`rgba(14,28,48,0.4)`,.3,.4)}return{canvas:t,orm:n}}function r7(e){let{canvas:t,orm:n,surface:r}=E5(),{g:i}=r;r.rect(0,0,1024,1024,`#e9ebee`,.86,0),S5(i,1024,1024,10,e);for(let t=0;t<4;t++){let n=t*256;r.rect(0,n+58,1024,134,e7(i,n+58,134,`#64809f`,`#314b6b`),.07,.5);for(let t=0;t<16;t++){let a=t*64;e()>.62&&r.rect(a,n+58,64,134,`rgba(150,190,230,${.1+e()*.2})`,.07,.5),e()>.86&&r.rect(a+4,n+62,56,40+e()*45,`rgba(226,232,238,0.82)`,.6,.05),t7(i,a,n+58,64,134,.14*e(),e),r.rect(a,n+58,t%4==0?7:3,134,`#c6ced8`,.4,.55)}r.rect(0,n+58,1024,15,`rgba(12,24,42,0.55)`,.4,.2),r.rect(0,n+42,1024,10,`#f7f8fa`,.8,0),r.rect(0,n+52,1024,6,`rgba(96,108,128,0.45)`,.8,0),r.rect(0,n+192,1024,9,`#fbfcfd`,.7,0),r.rect(0,n+201,1024,9,`rgba(92,104,126,0.34)`,.85,0),r.rect(0,n+14,1024,3,`rgba(110,122,142,0.3)`,.86,0)}return{canvas:t,orm:n}}function i7(e){let{canvas:t,orm:n,surface:r}=E5(),{g:i}=r;r.rect(0,0,1024,1024,`#eceef1`,.84,0),S5(i,1024,1024,9,e);for(let t=0;t<4;t++){let n=t*256;r.rect(0,n,1024,12,`#f8f9fb`,.8,0),r.rect(0,n+12,1024,7,`rgba(100,112,134,0.3)`,.85,0);for(let t=0;t<8;t++){let a=t*128+20,o=n+46,s=42+e()*14;if(r.rect(a,o,88,166,e7(i,o,166,`hsl(208,42%,${s+12}%)`,`hsl(214,44%,${s-12}%)`),.08,.46),t7(i,a,o,88,166,.22*e(),e),e()>.72){let t=40+e()*70;r.rect(a,o,88,t,`#d9dee4`,.7,.05);for(let e=8;e<t;e+=10)r.rect(a,o+e,88,2,`rgba(90,100,120,0.35)`,.7,.05)}r.rect(a+44-2,o,4,166,`#c3ccd6`,.45,.5),r.rect(a,o,88,13,`rgba(10,22,40,0.55)`,.5,.2),r.rect(a,o,9,166,`rgba(10,22,40,0.4)`,.5,.2),r.rect(a-7,o+166,102,9,`#ffffff`,.7,0),r.rect(a-7,o+166+9,102,8,`rgba(90,102,124,0.38)`,.85,0)}}for(let e=0;e<4;e++)r.rect(e*256,0,6,1024,`rgba(112,124,146,0.24)`,.85,0);return{canvas:t,orm:n}}function a7(e){let{canvas:t,orm:n,surface:r}=E5(),{g:i}=r;for(let t=0;t<4;t++){let n=t*256;for(let t=0;t<8;t++){let a=t*128,o=40+e()*14;r.rect(a,n,128,256,e7(i,n,256,`hsl(206,38%,${o+14}%)`,`hsl(214,42%,${o-6}%)`),.07,.48),t7(i,a,n,128,256,.2*e(),e),r.rect(a,n+214,128,42,`hsl(210,18%,${58+e()*6}%)`,.35,.2)}r.rect(0,n+210,1024,6,`#eef2f6`,.6,.1),r.rect(0,n,1024,4,`#c9d3de`,.4,.5),r.rect(0,n+4,1024,3,`rgba(12,26,46,0.35)`,.4,.3)}for(let e=0;e<8;e++){let t=e*128,n=i.createLinearGradient(t,0,t+30,0);n.addColorStop(0,`#ffffff`),n.addColorStop(.55,`#eef0f3`),n.addColorStop(1,`#c2c8d0`),r.rect(t,0,30,1024,n,.62,.05),r.rect(t+30,0,16,1024,`rgba(14,30,52,0.36)`,.3,.3)}return{canvas:t,orm:n}}function o7(){let e=tv(23),[t,n]=b5(512,512);n.fillStyle=`#e5e7ea`,n.fillRect(0,0,512,512);for(let t=0;t<40;t++)C5(n,512,e()*512,e()*512,20+e()*80,e()>.3?`110,122,142`:`255,255,255`,.02+e()*.06);S5(n,512,512,13,e);for(let e=0;e<2;e++)n.fillStyle=`rgba(92,102,122,0.4)`,n.fillRect(e*256,0,3,512),n.fillRect(0,e*256,512,3),n.fillStyle=`rgba(255,255,255,0.85)`,n.fillRect(e*256+3,0,2,512),n.fillRect(0,e*256+3,512,2);for(let t=0;t<2;t++)for(let r=0;r<2;r++){for(let[e,i]of[[26,26],[230,26],[26,230],[230,230]])n.fillStyle=`rgba(92,102,122,0.4)`,n.beginPath(),n.arc(t*256+e,r*256+i,3.4,0,Math.PI*2),n.fill();for(let i=0;i<5;i++){let i=t*256+14+e()*228,a=r*256+5,o=30+e()*120;n.fillStyle=e7(n,a,o,`rgba(96,108,128,0.14)`,`rgba(96,108,128,0)`),n.fillRect(i,a,2+e()*6,o)}}return t}function s7(){let e=tv(31),[t,n]=b5(512,512);n.fillStyle=`#dfe3e8`,n.fillRect(0,0,512,512);let r=(e,t,r)=>{n.fillStyle=r?`rgba(255,255,255,${t})`:`rgba(80,92,112,${t})`,n.beginPath(),n.moveTo(e[0][0],e[0][1]);for(let[t,r]of e.slice(1))n.lineTo(t,r);n.closePath(),n.fill()};r([[0,0],[512,0],[256,256]],.11,!0),r([[512,0],[512,512],[256,256]],.014,!1),r([[512,512],[0,512],[256,256]],.03,!1),r([[0,512],[0,0],[256,256]],.035,!0),n.strokeStyle=`rgba(100,112,132,0.1)`,n.lineWidth=2,n.beginPath(),n.moveTo(22,22),n.lineTo(490,490),n.moveTo(490,22),n.lineTo(22,490),n.stroke(),S5(n,512,512,12,e);for(let t=0;t<18;t++)C5(n,512,e()*512,e()*512,30+e()*80,e()>.5?`255,255,255`:`96,108,128`,.05+e()*.08);n.fillStyle=`rgba(120,132,152,0.28)`,n.fillRect(0,0,512,22),n.fillRect(0,0,22,512),n.fillStyle=`rgba(255,255,255,0.7)`,n.fillRect(22,22,490,3),n.fillRect(22,22,3,490),n.fillStyle=`rgba(70,82,102,0.55)`,n.fillRect(0,0,512,4),n.fillRect(0,0,4,512),n.fillRect(25,509,512,3),n.fillRect(509,25,3,512);for(let e=0;e<6;e++){let t=40+e*88;for(let[e,r]of[[t,12],[12,t]])n.fillStyle=`rgba(60,72,92,0.55)`,n.beginPath(),n.arc(e+1,r+1.5,5,0,Math.PI*2),n.fill(),n.fillStyle=`#f4f6f9`,n.beginPath(),n.arc(e,r,3.6,0,Math.PI*2),n.fill()}return t}function c7(){let[e,t]=b5(256,256);for(let e=0;e<8;e++){let n=e*32;t.fillStyle=e7(t,n,32,`#f2f4f6`,`#9aa1aa`),t.fillRect(0,n,256,32),t.fillStyle=`#4b525c`,t.fillRect(0,n+32-7,256,6),t.fillStyle=`#ffffff`,t.fillRect(0,n,256,2)}return e}function l7(){let e=1024,t=tv(41),[n,r]=b5(e,e);r.fillStyle=`#d5220c`,r.fillRect(0,0,e,e);for(let e=0;e<4;e++){let n=e%2*256;for(let i=-1;i<2;i++){let a=i*512+n,o=e*256,s=t()-.5;r.fillStyle=s>0?`rgba(255,150,120,${s*.2})`:`rgba(100,0,0,${-s*.24})`,r.fillRect(a,o,512,256),r.fillStyle=e7(r,o,256,`rgba(255,190,170,0.16)`,`rgba(120,0,0,0.12)`),r.fillRect(a,o,512,256),r.fillStyle=`#8c190b`,r.fillRect(a,o,512,4),r.fillRect(a,o,4,256),r.fillStyle=`rgba(255,190,165,0.8)`,r.fillRect(a+4,o+4,508,2),r.fillRect(a+4,o+4,2,252);for(let[e,t]of[[22,22],[490,22],[22,234],[490,234]])r.fillStyle=`#8c190b`,r.beginPath(),r.arc(a+e,o+t+1.5,5.5,0,Math.PI*2),r.fill(),r.fillStyle=`#ff6a4c`,r.beginPath(),r.arc(a+e,o+t-.5,4.2,0,Math.PI*2),r.fill()}}S5(r,e,e,9,t);for(let n=0;n<150;n++)r.fillStyle=`rgba(${t()>.5?`255,170,150`:`110,0,0`},${.05+t()*.08})`,r.fillRect(t()*e,t()*e,30+t()*160,1+t()*1.5);return r.fillStyle=`rgba(255,236,226,0.92)`,r.fillRect(0,0,e,14),r.fillStyle=`#8c190b`,r.fillRect(0,14,e,8),r.fillStyle=`rgba(255,236,226,0.75)`,r.fillRect(0,34,e,5),n}function u7(){let e=tv(57),[t,n]=b5(512,512);n.fillStyle=`#2a2f37`,n.fillRect(0,0,512,512);for(let e=0;e<4;e++)for(let t=0;t<4;t++){let r=e*128,i=t*128;n.fillStyle=`#12151a`,n.fillRect(r+15,i+15,98,98);let a=n.createRadialGradient(r+64,i+64,4,r+64,i+64,57.6);a.addColorStop(0,`rgba(178,190,204,0.55)`),a.addColorStop(1,`rgba(60,70,84,0.2)`),n.fillStyle=a,n.fillRect(r+20,i+20,88,88),n.fillStyle=`rgba(14,16,20,0.7)`;for(let e=r+24;e<r+128-22;e+=10)n.fillRect(e,i+20,4,88);for(let e=i+24;e<i+128-22;e+=10)n.fillRect(r+20,e,88,4);n.fillStyle=`rgba(190,202,216,0.75)`,n.fillRect(r+8,i+8,112,3),n.fillRect(r+8,i+8,3,112),n.fillStyle=`rgba(0,0,0,0.55)`,n.fillRect(r+8,i+128-11,112,3),n.fillRect(r+128-11,i+8,3,112)}return S5(n,512,512,16,e),t}function d7(){let[e,t]=b5(512,256);t.fillStyle=`#f6f6f4`,t.fillRect(0,0,512,256),t.fillStyle=`#e42c14`;for(let e=-2;e<4;e++){let n=e*256;t.beginPath(),t.moveTo(n,0),t.lineTo(n+133.12,0),t.lineTo(n+133.12-256,256),t.lineTo(n-256,256),t.closePath(),t.fill()}return e}var f7=1024,p7=(e,t,n,r)=>{let i=1.5;return{u0:(e+i)/f7,u1:(e+n-i)/f7,v0:1-(t+r-i)/f7,v1:1-(t+i)/f7}},m7=(e,t,n,r,i,a,o)=>{e.fillStyle=o;let s=r*.36,c=r*.24;for(let o=0;o<i;o++){let i=t+o*(s+c*.85);e.beginPath();let l=a===1?i+s+c:i,u=a===1?i:i+s+c;e.moveTo(u,n),e.lineTo(u+c*a,n),e.lineTo(l,n+r/2),e.lineTo(u+c*a,n+r),e.lineTo(u,n+r),e.lineTo(l-c*a,n+r/2),e.closePath(),e.fill()}},h7=(e,t,n,r,i,a,o,s=900)=>{let c=i;e.font=`${s} ${c}px ${o}`;let l=e.measureText(t).width;l>a&&(c=Math.floor(c*a/l)),e.font=`${s} ${c}px ${o}`,e.fillText(t,n,r)};function g7(e,t,n){let r=e.createLinearGradient(0,0,t,n);r.addColorStop(0,`#f25c00`),r.addColorStop(.6,`#fb8500`),r.addColorStop(1,`#ffab12`),e.fillStyle=r,e.fillRect(0,0,t,n);let i=n*.62,a=n*.55;e.fillStyle=`rgba(255,240,205,0.28)`;for(let t=0;t<18;t++){let r=t/18*Math.PI*2;e.beginPath(),e.moveTo(i,a),e.arc(i,a,n*1.5,r,r+.12),e.closePath(),e.fill()}e.fillStyle=`#fff4d6`,e.beginPath(),e.arc(i,a,n*.27,0,Math.PI*2),e.fill(),e.fillStyle=`#ffb21f`,e.beginPath(),e.arc(i,a,n*.19,0,Math.PI*2),e.fill(),e.fillStyle=`#ffffff`,e.textBaseline=`middle`,e.textAlign=`left`,h7(e,`SOLSTICE`,n*1.14,n*.43,n*.52,t*.43,y5),e.fillStyle=`#5a2200`,h7(e,`sparkling citrus  ·  stay bright`,n*1.16,n*.79,n*.14,t*.43,v5,700),m7(e,t*.75,n*.22,n*.56,3,1,`#ffffff`)}function _7(e,t,n){let r=e.createLinearGradient(0,0,0,n);r.addColorStop(0,`#0d3b7a`),r.addColorStop(1,`#0a7c9c`),e.fillStyle=r,e.fillRect(0,0,t,n),e.lineWidth=n*.05;for(let r=0;r<4;r++){e.strokeStyle=`rgba(190,240,255,${.16+r*.07})`,e.beginPath();for(let i=0;i<=t;i+=8){let t=n*(.62+r*.1)+Math.sin(i/(n*.34)+r*1.7)*n*.055;i===0?e.moveTo(i,t):e.lineTo(i,t)}e.stroke()}m7(e,t*.045,n*.2,n*.55,3,-1,`#ffffff`),e.textBaseline=`middle`,e.textAlign=`left`,e.fillStyle=`#ffffff`,h7(e,`TIDEWAY`,t*.37,n*.36,n*.46,t*.34,y5),e.fillStyle=`#ffd23f`,h7(e,`FERRIES`,t*.37,n*.69,n*.19,t*.3,v5,800),e.fillStyle=`#ffffff`,h7(e,`Harbour to Beacon`,t*.74,n*.34,n*.13,t*.23,v5,700),h7(e,`in nine minutes`,t*.74,n*.52,n*.13,t*.23,v5,700)}function v7(e,t,n){e.fillStyle=`#f4f6f8`,e.fillRect(0,0,t,n),e.fillStyle=`#10243d`,e.fillRect(t*.62,0,t*.38,n),e.fillStyle=`#12a5a0`,e.beginPath(),e.moveTo(t*.6,0),e.lineTo(t*.66,0),e.lineTo(t*.56,n),e.lineTo(t*.5,n),e.closePath(),e.fill(),m7(e,t*.035,n*.22,n*.56,2,-1,`#10243d`),e.textBaseline=`middle`,e.textAlign=`left`,e.fillStyle=`#10243d`,h7(e,`FEATHERLITE`,t*.2,n*.4,n*.34,t*.33,y5),e.fillStyle=`#0c7a76`,h7(e,`RUNNERS`,t*.2,n*.7,n*.17,t*.25,v5,800),e.save(),e.translate(t*.82,n*.56),e.scale(n/260,n/260),e.fillStyle=`#ffffff`,e.beginPath(),e.moveTo(-120,30),e.quadraticCurveTo(-112,-52,-62,-50),e.quadraticCurveTo(-22,-46,-4,-20),e.quadraticCurveTo(46,8,112,16),e.quadraticCurveTo(142,22,138,44),e.lineTo(-118,48),e.closePath(),e.fill(),e.fillStyle=`#12a5a0`,e.fillRect(-122,44,262,18),e.strokeStyle=`#10243d`,e.lineWidth=9,e.beginPath(),e.moveTo(-86,20),e.quadraticCurveTo(-28,26,58,-6),e.stroke(),e.restore(),e.fillStyle=`#ffffff`,h7(e,`every roof is a road`,t*.645,n*.16,n*.12,t*.33,v5,700)}function y7(e,t,n){e.fillStyle=`#d61c05`,e.fillRect(0,0,t,n);let r=n/4;e.fillStyle=`#ffffff`;for(let n of[0,t-r*4])for(let t=0;t<4;t++)for(let i=0;i<4;i++)(t+i)%2==0&&e.fillRect(n+t*r,i*r,r,r);e.textAlign=`center`,e.textBaseline=`middle`,e.fillStyle=`#ffffff`,h7(e,`FINISH`,t*.5,n*.47,n*.86,t*.32,y5),e.fillStyle=`#ffe1da`,h7(e,`VERMILION LINE`,t*.235,n*.5,n*.3,t*.2,v5,800),h7(e,`VERMILION LINE`,t*.765,n*.5,n*.3,t*.2,v5,800)}function b7(e,t,n){e.fillStyle=`#f5f6f8`,e.fillRect(0,0,t,n),e.strokeStyle=`#e42c14`,e.lineWidth=n*.12,e.strokeRect(e.lineWidth/2,e.lineWidth/2,t-e.lineWidth,n-e.lineWidth),e.textAlign=`center`,e.textBaseline=`middle`,e.fillStyle=`#e42c14`,h7(e,`SLIDE`,t*.4,n*.53,n*.62,t*.52,y5);for(let r=0;r<2;r++){let i=t*.79,a=n*(.22+r*.26);e.beginPath(),e.moveTo(i-n*.3,a),e.lineTo(i-n*.18,a),e.lineTo(i,a+n*.16),e.lineTo(i+n*.18,a),e.lineTo(i+n*.3,a),e.lineTo(i,a+n*.28),e.closePath(),e.fill()}}function x7(){let[e,t]=b5(512,512),n=512/144;t.fillStyle=`#dfe2e6`,t.fillRect(0,0,512,512),t.strokeStyle=`rgba(92,104,124,0.55)`,t.lineWidth=2.4*n,t.strokeRect(1.2*n,1.2*n,512-2.4*n,512-2.4*n),t.fillStyle=`#7d8794`;for(let e of[9*n,512-9*n])for(let r of[9*n,512-9*n])t.beginPath(),t.arc(e,r,3*n,0,Math.PI*2),t.fill();t.fillStyle=`#20252c`,t.beginPath(),t.arc(256,256,256-4*n,0,Math.PI*2),t.fill(),t.fillStyle=`#4a525d`;for(let e=0;e<6;e++){let n=e/6*Math.PI*2;t.beginPath(),t.moveTo(256,256),t.quadraticCurveTo(256+Math.cos(n)*256*.9,256+Math.sin(n)*256*.9,256+Math.cos(n+.75)*256*.78,256+Math.sin(n+.75)*256*.78),t.closePath(),t.fill()}t.strokeStyle=`#aab2bd`,t.lineWidth=2.4*n;for(let e=61.44;e<256-6*n;e+=35.84)t.beginPath(),t.arc(256,256,e,0,Math.PI*2),t.stroke();for(let e=0;e<4;e++){let r=e/4*Math.PI;t.beginPath(),t.moveTo(256+Math.cos(r)*(256-5*n),256+Math.sin(r)*(256-5*n)),t.lineTo(256-Math.cos(r)*(256-5*n),256-Math.sin(r)*(256-5*n)),t.stroke()}return t.fillStyle=`#c9cfd7`,t.beginPath(),t.arc(256,256,43.52,0,Math.PI*2),t.fill(),t.strokeStyle=`#f1f3f5`,t.lineWidth=6*n,t.beginPath(),t.arc(256,256,256-6*n,0,Math.PI*2),t.stroke(),e}function S7(e,t,n){e.fillStyle=`#232a33`,e.fillRect(0,0,t,n),e.strokeStyle=`#f4f5f6`,e.lineWidth=5,e.strokeRect(8,8,t-16,n-16),e.fillStyle=`#f4f5f6`,e.textAlign=`center`,e.textBaseline=`middle`,h7(e,`HALDEN 07`,t/2,n*.42,n*.34,t-30,v5,800),e.fillStyle=`#ff6a50`,h7(e,`ROOF ACCESS`,t/2,n*.73,n*.17,t-30,v5,700)}function C7(){let[e,t]=b5(f7,f7);t.fillStyle=`#d7dade`,t.fillRect(0,0,f7,f7);let n=(e,n,r,i,a)=>(t.save(),t.translate(e,n),t.beginPath(),t.rect(0,0,r,i),t.clip(),a(t,r,i),t.restore(),p7(e,n,r,i)),r=[n(0,0,1024,256,g7),n(0,256,1024,256,_7),n(0,512,1024,256,v7)],i=n(0,768,1024,112,y7),a=n(0,880,384,144,b7),o=n(528,880,192,144,S7);return{map:x5(e,!0,!1),billboards:r,finish:i,slide:a,plate:o}}function w7(){let[e,t]=b5(64,64),n=t.createImageData(64,64);for(let e=0;e<64;e++)for(let t=0;t<64;t++){let r=Math.hypot(t+.5-32,e+.5-32)/32,i=Math.max(0,1-r)**1.5,a=(e*64+t)*4;n.data[a]=n.data[a+1]=n.data[a+2]=255,n.data[a+3]=Math.round(i*255)}return t.putImageData(n,0,0),e}function T7(){let e=[n7,r7,i7,a7].map((e,t)=>{let{canvas:n,orm:r}=e(tv(101+t));return{map:x5(n),orm:x5(r,!1)}});return{roof:x5(w5(),!0,!0,16),facades:e,concrete:x5(o7()),sheet:x5(s7()),louvre:x5(c7()),wallRun:x5(l7()),grating:x5(u7(),!0,!0,16),hazard:x5(d7()),signs:C7(),fan:x5(x7(),!0,!1),softShadow:x5(w7(),!1,!1,2),glow:x5(function(){let[e,t]=b5(128,128),n=t.createRadialGradient(64,64,0,64,64,64);return n.addColorStop(0,`rgba(255,255,255,1)`),n.addColorStop(.18,`rgba(255,230,220,0.85)`),n.addColorStop(.45,`rgba(255,120,90,0.25)`),n.addColorStop(1,`rgba(255,60,30,0)`),t.fillStyle=n,t.fillRect(0,0,128,128),e}(),!0,!1,1),fade:x5(function(){let[e,t]=b5(8,128),n=t.createLinearGradient(0,0,0,128);return n.addColorStop(0,`rgba(255,255,255,0)`),n.addColorStop(.6,`rgba(255,255,255,0.28)`),n.addColorStop(1,`rgba(255,255,255,1)`),t.fillStyle=n,t.fillRect(0,0,8,128),e}(),!1,!1,1)}}function E7(e){let t=[e.roof,e.concrete,e.sheet,e.louvre,e.wallRun,e.grating,e.hazard,e.signs.map,e.fan,e.softShadow,e.glow,e.fade];for(let n of e.facades)t.push(n.map,n.orm);for(let e of t)e.dispose()}var Q={vermilion:new W(`#e0240b`),vermilionDeep:new W(`#a51a09`),orange:new W(`#ff8a1c`),white:new W(`#f3f4f6`),cap:new W(`#fbfcfd`),offWhite:new W(`#dde0e5`),lightGray:new W(`#c3c8cf`),gray:new W(`#8d95a0`),steel:new W(`#aab2bd`),darkGray:new W(`#4a515c`),dark:new W(`#252a33`),cable:new W(`#161a20`),sky:new W(`#8fc4f5`)},e9=(e,t)=>{e.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <fog_fragment>`,`#ifdef USE_FOG
        #ifdef FOG_EXP2
          float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
        #else
          float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
        #endif
        gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor * ${t.toFixed(3)} );
      #endif`)},e.customProgramCacheKey=()=>`reduced-fog-${t}`},t9=(e,t)=>{e.onBeforeCompile=e=>{e.uniforms.uFlagTime=t,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
        uniform float uFlagTime;
        attribute vec2 aFlag;
        attribute vec3 aWave;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        float along = aFlag.x;
        float ripple = sin(along * 7.5 - uFlagTime * 8.0 + aFlag.y) * 0.17
          + sin(along * 13.0 - uFlagTime * 12.3 + aFlag.y * 2.0) * 0.05;
        transformed += aWave * ripple * along;
        transformed.y += sin(along * 5.0 - uFlagTime * 6.0 + aFlag.y) * 0.05 * along - along * along * 0.09;`)},e.customProgramCacheKey=()=>`rippling-cloth`},n9=(e,t)=>{e.onBeforeCompile=e=>{e.uniforms.uLensClear=t,e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uLensClear;`).replace(`#include <clipping_planes_fragment>`,`#include <clipping_planes_fragment>
if (length(vViewPosition) < uLensClear) discard;`)},e.customProgramCacheKey=()=>`clear-of-lens`};function r9(){let e=T7(),t=e=>new _u({vertexColors:!0,...e}),n=t({map:e.roof,roughness:.9,metalness:0}),r=e.facades.map(e=>t({map:e.map,roughnessMap:e.orm,metalnessMap:e.orm,roughness:1,metalness:1})),i=t({roughness:.78,metalness:0}),a=t({map:e.concrete,roughness:.82,metalness:0}),o=t({roughness:.4,metalness:.5}),s=t({map:e.sheet,roughness:.46,metalness:.28}),c=t({roughness:.32,metalness:.02}),l=t({map:e.louvre,roughness:.48,metalness:.3}),u=t({map:e.wallRun,roughness:.4,metalness:.02}),d=t({map:e.grating,roughness:.52,metalness:.45}),f=t({map:e.hazard,roughness:.46,metalness:0}),p=t({map:e.signs.map,roughness:.55,metalness:0,emissive:new W(0xffffff),emissiveMap:e.signs.map,emissiveIntensity:.07,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),m=t({map:e.fan,roughness:.5,metalness:.2,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),h=new vu({vertexColors:!0,specular:new W(2763306),shininess:60,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),g=new Es({color:0,map:e.softShadow,vertexColors:!0,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),_={value:0},v=t({roughness:.6,metalness:0,side:2,flatShading:!0});t9(v,_);let y={value:0},b=t({roughness:.4,metalness:.5}),x=t({roughness:.32,metalness:.02});n9(b,y),n9(x,y);let S=new Es({color:Q.vermilion.clone().multiplyScalar(1.6)}),C=new Es({color:new W(`#4aa6ee`)}),w=new Es({color:new W(`#4aa6ee`),transparent:!0,opacity:0,depthWrite:!1,side:2,forceSinglePass:!0}),T=new Es({color:Q.vermilion,map:e.fade,transparent:!0,opacity:.42,depthWrite:!1,side:2,forceSinglePass:!0}),E=t({roughness:.62,metalness:.1,emissive:new W(`#ff2a12`),emissiveIntensity:.02});e9(E,.34);let D=new Es({color:new W(`#ff4a2a`),fog:!1}),O=new as({map:e.glow,color:new W(`#ff5a38`),transparent:!0,depthWrite:!1,fog:!1}),k=new Es({color:new W(`#ff3b1f`),map:e.fade,transparent:!0,opacity:.2,depthWrite:!1,fog:!1,side:2,forceSinglePass:!0});return{textures:e,roof:n,facades:r,matte:i,concrete:a,metal:o,sheet:s,gloss:c,louvre:l,wallRun:u,grating:d,hazard:f,signs:p,fan:m,paint:h,shadow:g,cable:b,cableGrip:x,lensClear:y,flag:v,flagTime:_,markerPending:S,markerReached:C,markerBurst:w,finishCurtain:T,beacon:E,beaconLamp:D,beaconGlow:O,beaconBeam:k,all:[n,...r,i,a,o,s,c,l,u,d,f,p,m,h,g,b,x,v,S,C,w,T,E,D,O,k]}}function i9(e){for(let t of e.all)t.dispose();E7(e.textures)}var a9=[`east`,`west`,`top`,`bottom`,`south`,`north`],o9={south:{normal:[0,0,1],right:[1,0,0],up:[0,1,0]},north:{normal:[0,0,-1],right:[-1,0,0],up:[0,1,0]},east:{normal:[1,0,0],right:[0,0,-1],up:[0,1,0]},west:{normal:[-1,0,0],right:[0,0,1],up:[0,1,0]},top:{normal:[0,1,0],right:[1,0,0],up:[0,0,-1]},bottom:{normal:[0,-1,0],right:[1,0,0],up:[0,0,1]}},s9=(e,t,n,r,i,a)=>({min:{x:e,y:t,z:n},max:{x:r,y:i,z:a}});function c9(e,t){let{min:n,max:r}=e;switch(t){case`south`:return[[n.x,n.y,r.z],[r.x,n.y,r.z],[r.x,r.y,r.z],[n.x,r.y,r.z]];case`north`:return[[r.x,n.y,n.z],[n.x,n.y,n.z],[n.x,r.y,n.z],[r.x,r.y,n.z]];case`east`:return[[r.x,n.y,r.z],[r.x,n.y,n.z],[r.x,r.y,n.z],[r.x,r.y,r.z]];case`west`:return[[n.x,n.y,n.z],[n.x,n.y,r.z],[n.x,r.y,r.z],[n.x,r.y,n.z]];case`top`:return[[n.x,r.y,r.z],[r.x,r.y,r.z],[r.x,r.y,n.z],[n.x,r.y,n.z]];default:return[[n.x,n.y,n.z],[r.x,n.y,n.z],[r.x,n.y,r.z],[n.x,n.y,r.z]]}}var l9=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2];function u9(e,t,n,r,i={}){let{normal:a,right:o,up:s}=o9[n],c=c9(t,n),l=i.tile,u=i.offset??[0,0],d=e=>l?[l9(e,o)/l[0]+u[0],l9(e,s)/l[1]+u[1]]:[0,0],f=i.shade??1,p=i.base,m=n!==`top`&&n!==`bottom`,h=t.max.y-t.min.y;if(p&&m&&h>p.height+.02){let[n,i,o,s]=c,l=t.min.y+p.height,u=[n[0],l,n[2]],m=[i[0],l,i[2]];e.polygon([n,i,m,u],a,r,{uvs:[d(n),d(i),d(m),d(u)],shades:[p.shade*f,p.shade*f,f,f]}),e.polygon([u,m,o,s],a,r,{uvs:[d(u),d(m),d(o),d(s)],shades:[f,f,f,f]});return}let g=p&&m?p.shade*f:f;e.polygon(c,a,r,{uvs:c.map(d),shades:p&&m?[g,g,f,f]:[f,f,f,f]})}function d9(e,t,n,r={}){let i=r.skip??[`bottom`];for(let a of a9)i.includes(a)||u9(e,t,a,a===`top`&&r.topColor?r.topColor:n,r)}function f9(e,t,n,r,i,a,o){let s=(e,o,s)=>[t.x+n.x*a[0]*e+r.x*a[1]*o+i.x*a[2]*s,t.y+n.y*a[0]*e+r.y*a[1]*o+i.y*a[2]*s,t.z+n.z*a[0]*e+r.z*a[1]*o+i.z*a[2]*s],c=(t,n,r)=>{e.polygon(r,[t.x*n,t.y*n,t.z*n],o)};c(n,1,[s(1,-1,-1),s(1,1,-1),s(1,1,1),s(1,-1,1)]),c(n,-1,[s(-1,-1,-1),s(-1,1,-1),s(-1,1,1),s(-1,-1,1)]),c(r,1,[s(-1,1,-1),s(1,1,-1),s(1,1,1),s(-1,1,1)]),c(r,-1,[s(-1,-1,-1),s(1,-1,-1),s(1,-1,1),s(-1,-1,1)]),c(i,1,[s(-1,-1,1),s(1,-1,1),s(1,1,1),s(-1,1,1)]),c(i,-1,[s(-1,-1,-1),s(1,-1,-1),s(1,1,-1),s(-1,1,-1)])}var p9=new V(0,1,0);function m9(e,t,n,r,i){let a=new V().subVectors(n,t),o=a.length();if(o<1e-4)return;a.divideScalar(o);let s=Math.abs(a.y)>.99?new V(1,0,0):p9,c=new V().crossVectors(a,s).normalize(),l=new V().crossVectors(c,a).normalize();f9(e,new V().addVectors(t,n).multiplyScalar(.5),c,l,a,[r/2,r/2,o/2],i)}var h9=new Map,g9=(e,t,n)=>{let r=`${e}:${t.toFixed(3)}:${n}`,i=h9.get(r);return i||(i=new nu(t,1,1,e,1,n),h9.set(r,i)),i},_9=new U,v9=new _n,y9=new V,b9=new V,x9=new V;function S9(e,t,n,r,i,a={}){x9.subVectors(n,t);let o=x9.length();o<1e-4||(x9.divideScalar(o),v9.setFromUnitVectors(p9,x9),b9.addVectors(t,n).multiplyScalar(.5),y9.set(r,o,r),_9.compose(b9,v9,y9),e.add(g9(a.segments??10,a.taper??1,a.open??!1),_9,i))}var C9=null;function w9(e,t,n,r,i){C9??=new ou(1,.06,5,40),v9.setFromAxisAngle(new V(1,0,0),Math.PI/2),y9.set(n,n,r/.06),_9.compose(t,v9,y9),e.add(C9,_9,i)}function T9(){for(let e of h9.values())e.dispose();h9.clear(),C9?.dispose(),C9=null}var $=(e,t,n)=>new V(e,t,n);function E9(e,t){let n=$(t.from.x,t.from.y,t.from.z),r=$(t.to.x,t.to.y,t.to.z),i=new V().subVectors(r,n),a=i.length();if(a<.5)return;i.divideScalar(a);let o=e=>n.clone().addScaledVector(i,e),s=e.batches.cable,c=e.batches.cableGrip;S9(s,n,r,.034,Q.cable,{segments:8,open:!0}),S9(c,o(.55),o(2.35),.052,Q.vermilion,{segments:10}),S9(c,o(.5),o(.58),.072,Q.vermilionDeep,{segments:10}),S9(c,o(2.32),o(2.4),.072,Q.vermilionDeep,{segments:10});for(let e of[.04,a-.04])S9(s,o(e-.09),o(e+.09),.08,Q.lightGray,{segments:10});S9(s,o(a-1.45),o(a-.9),.058,Q.steel,{segments:10}),S9(s,o(a-1.52),o(a-1.45),.075,Q.darkGray,{segments:10}),S9(s,o(a-.9),o(a-.83),.075,Q.darkGray,{segments:10})}var eS=.55,tS=.03,nS=.34,rS=.055,iS=.07,aS=.24,oS=(e,t)=>{let n=(e,t)=>{let n=Math.sin(e*127.1+t*311.7)*43758.5453;return n-Math.floor(n)},r=Math.floor(e),i=Math.floor(t),a=e-r,o=t-i,s=a*a*(3-2*a),c=o*o*(3-2*o),l=n(r,i)+(n(r+1,i)-n(r,i))*s;return l+(n(r,i+1)+(n(r+1,i+1)-n(r,i+1))*s-l)*c},sS=[new W(1,1,1),new W(.95,.98,1.02),new W(1.03,1,.97),new W(.98,1,1)];function cS(e,t,n,r,i){let a=`facade${(t.variant??0)%4}`,o=e.batches[a],{min:s,max:c}=t,l=n===`south`||n===`north`,[u,d,f,p]=c9(s9(l?s.x+eS:s.x,s.y,l?s.z:s.z+eS,l?c.x-eS:c.x,r,l?c.z:c.z-eS),n),m=n===`south`?[0,0,1]:n===`north`?[0,0,-1]:n===`east`?[1,0,0]:[-1,0,0],h=n===`south`?[1,0,0]:n===`north`?[-1,0,0]:n===`east`?[0,0,-1]:[0,0,1],g=e=>e[0]*h[0]+e[2]*h[2],_=(g(u)+g(d))/2,v=e=>[(g(e)-_)/_5.facadeU+.5,(e[1]-t.max.y)/_5.facadeV+1],y=Math.max(s.y,t.max.y-22),b=(e,t)=>[e[0],t,e[2]],x=b(u,y),S=b(d,y);o.polygon([u,d,S,x],m,i,{uvs:[v(u),v(d),v(S),v(x)],shades:[.5,.5,1,1]}),o.polygon([x,S,f,p],m,i,{uvs:[v(x),v(S),v(f),v(p)]})}function lS(e,t,n){let{min:r,max:i}=t,a=Math.max(r.y,t.max.y-22),o=[[r.x-tS,r.x+eS,r.z-tS,r.z+eS],[i.x-eS,i.x+tS,r.z-tS,r.z+eS],[r.x-tS,r.x+eS,i.z-eS,i.z+tS],[i.x-eS,i.x+tS,i.z-eS,i.z+tS]],s=Q.offWhite;for(let[t,i,c,l]of o)for(let o of[`east`,`west`,`south`,`north`]){let[u,d,f,p]=c9(s9(t,r.y,c,i,a,l),o),m=o===`south`?[0,0,1]:o===`north`?[0,0,-1]:o===`east`?[1,0,0]:[-1,0,0];e.batches.concrete.polygon([u,d,f,p],m,s,{uvs:[uS(u,o),uS(d,o),uS(f,o),uS(p,o)],shades:[.55,.55,1,1]}),u9(e.batches.concrete,s9(t,a,c,i,n,l),o,s,{tile:[_5.concrete,_5.concrete]})}}var uS=(e,t)=>[(t===`south`||t===`north`?e[0]:e[2])/_5.concrete,e[1]/_5.concrete];function dS(e,t){let{min:n,max:r}=t,i=rS,a=r.y,o=r.y-nS,s=[[s9(n.x-i,o,n.z-i,r.x+i,a,n.z),[`top`,`bottom`,`north`,`east`,`west`]],[s9(n.x-i,o,r.z,r.x+i,a,r.z+i),[`top`,`bottom`,`south`,`east`,`west`]],[s9(n.x-i,o,n.z,n.x,a,r.z),[`top`,`bottom`,`west`]],[s9(r.x,o,n.z,r.x+i,a,r.z),[`top`,`bottom`,`east`]]];for(let[t,n]of s)for(let r of n)u9(e.batches.matte,t,r,r===`bottom`?Q.gray:r===`top`?Q.cap:Q.offWhite);let c=s9(n.x,o-iS,n.z,r.x,o,r.z);for(let t of[`east`,`west`,`south`,`north`])u9(e.batches.matte,c,t,Q.darkGray)}function fS(e,t,n,r,i){let{min:a,max:o}=t,s=o.y,c=[0,1,0],l=(t,n,r,a)=>{e.batches.matte.polygon([[t,s,r],[n,s,r],[n,s,a],[t,s,a]],c,i)};l(a.x+r,o.x-r,a.z+r,a.z+n),l(a.x+r,o.x-r,o.z-n,o.z-r),l(a.x+r,a.x+n,a.z+n,o.z-n),l(o.x-n,o.x-r,a.z+n,o.z-n)}function pS(e,t){let n=.3,r=t.min.x+n,i=t.max.x-n,a=t.min.z+n,o=t.max.z-n,s=t.max.y,c=Math.max(1,Math.round((i-r)/2.5)),l=Math.max(1,Math.round((o-a)/2.5)),u=[0,1,0],d=new W,f=(e,t)=>{let n=oS(e*.13,t*.13)*.65+oS(e*.41+7,t*.41)*.35,s=Math.min(e-r,i-e,t-a,o-t);return .9+n*.12-Math.max(0,1-s/1.2)*.05};d.setRGB(1,1,1);for(let t=0;t<c;t++){let n=r+(i-r)*t/c,p=r+(i-r)*(t+1)/c;for(let t=0;t<l;t++){let r=a+(o-a)*t/l,i=a+(o-a)*(t+1)/l,c=[[n,s,r],[p,s,r],[p,s,i],[n,s,i]];e.batches.roof.polygon(c,u,d,{uvs:c.map(e=>[e[0]/_5.roof,-e[2]/_5.roof]),shades:c.map(e=>f(e[0],e[2]))})}}}function mS(e,t){let n=t.max.y-nS-iS,r=sS[t.id*7%sS.length];for(let i of[`east`,`west`,`south`,`north`])cS(e,t,i,n,r);lS(e,t,n),dS(e,t),fS(e,t,aS,0,Q.cap),fS(e,t,.3,aS,Q.gray),pS(e,t)}var hS=class{colorSize;positions=[];normals=[];uvs=[];colors=[];constructor(e=3){this.colorSize=e}get triangles(){return this.positions.length/9}push(e,t,n,r,i,a){this.positions.push(e[0],e[1],e[2]),this.normals.push(t[0],t[1],t[2]),this.uvs.push(n[0],n[1]),this.colors.push(r.r*i,r.g*i,r.b*i),this.colorSize===4&&this.colors.push(a)}polygon(e,t,n,r={}){if(e.length<3)return;let i=0,a=0,o=0;for(let t=0;t<e.length;t++){let n=e[t],r=e[(t+1)%e.length];i+=(n[1]-r[1])*(n[2]+r[2]),a+=(n[2]-r[2])*(n[0]+r[0]),o+=(n[0]-r[0])*(n[1]+r[1])}let s=i*t[0]+a*t[1]+o*t[2]<0,{uvs:c,shades:l,alphas:u}=r,d=r=>{this.push(e[r],t,c?c[r]:[0,0],n,l?l[r]:1,u?u[r]:1)};for(let t=1;t+1<e.length;t++)d(0),d(s?t+1:t),d(s?t:t+1)}add(e,t,n,r){let i=e.getAttribute(`position`),a=e.getAttribute(`normal`),o=e.getAttribute(`uv`),s=e.getIndex(),c=new H().getNormalMatrix(t),l=new V,u=new V,d=s?s.count:i.count;for(let e=0;e<d;e++){let d=s?s.getX(e):e;l.fromBufferAttribute(i,d).applyMatrix4(t),u.fromBufferAttribute(a,d).applyMatrix3(c).normalize(),this.push([l.x,l.y,l.z],[u.x,u.y,u.z],o?[o.getX(d),o.getY(d)]:[0,0],n,r?r(l.y):1,1)}}build(){if(this.positions.length===0)return null;let e=new xo;return e.setAttribute(`position`,new oo(this.positions,3)),e.setAttribute(`normal`,new oo(this.normals,3)),e.setAttribute(`uv`,new oo(this.uvs,2)),e.setAttribute(`color`,new oo(this.colors,this.colorSize)),e.computeBoundingSphere(),e}},gS=[`roof`,`facade0`,`facade1`,`facade2`,`facade3`,`matte`,`concrete`,`metal`,`sheet`,`gloss`,`louvre`,`wallRun`,`grating`,`hazard`,`signs`,`fan`,`paint`,`shadow`,`cable`,`cableGrip`],_S=class{level;materials;batches;rng=tv(2026);drawn;constructor(e,t){this.level=e,this.materials=t,this.drawn=e.solids.filter(e=>e.kind!==`barrier`);let n={};for(let e of gS)n[e]=new hS(e===`shadow`?4:3);this.batches=n}supportUnder(e,t,n,r=2){let i=null;for(let a of this.drawn)e<a.min.x-.001||e>a.max.x+.001||t<a.min.z-.001||t>a.max.z+.001||a.max.y>n+.02||a.max.y<n-r||(!i||a.max.y>i.max.y)&&(i=a);return i}surfaceAt(e,t,n){let r=null;for(let i of this.drawn)Math.abs(i.max.y-n)>.05||e<i.min.x-.001||e>i.max.x+.001||t<i.min.z-.001||t>i.max.z+.001||r&&i.kind!==`building`||(r=i);return r}blocked(e,t,n,r=0,i){return this.drawn.some(a=>a!==i&&e>a.min.x-r&&e<a.max.x+r&&t>a.min.y&&t<a.max.y&&n>a.min.z-r&&n<a.max.z+r)}},vS=.008,yS=.012,bS=(e,t,n)=>({x:e.x+(t.x-e.x)*n,z:e.z+(t.z-e.z)*n,u:e.u+(t.u-e.u)*n,v:e.v+(t.v-e.v)*n,a:e.a+(t.a-e.a)*n}),xS=(e,t)=>{let n=[];for(let r=0;r<e.length;r++){let i=e[r],a=e[(r+1)%e.length],o=t(i),s=t(a);o>=0&&n.push(i),o>=0!=s>=0&&n.push(bS(i,a,o/(o-s)))}return n},SS=(e,t,n,r,i)=>{let a=xS(e,e=>e.x-t);return a=xS(a,e=>n-e.x),a=xS(a,e=>e.z-r),xS(a,e=>i-e.z)},CS=new W(1,1,1),wS=[0,1,0];function TS(e,t,n,r,i,a=vS){let o=t.map(([e,t])=>({x:e,z:t,u:0,v:0,a:1}));i&&(o=SS(o,i.min.x,i.max.x,i.min.z,i.max.z)),o.length<3||e.batches.paint.polygon(o.map(e=>[e.x,n+a,e.z]),wS,r)}function ES(e,t,n,r,i,a){let{x0:o,x1:s,z0:c,z1:l}=t,u=(e,t,n,i)=>({x:e,z:t,u:n,v:i,a:r}),d=[o-i,o,s,s+i],f=[c-i,c,l,l+i],p=[1,.5,.5,1];for(let t=0;t<3;t++)for(let r=0;r<3;r++){let i=t===0?p[0]:.5,o=t===2?p[3]:.5,s=r===0?1:.5,c=r===2?1:.5,l=[u(d[t],f[r],i,s),u(d[t+1],f[r],o,s),u(d[t+1],f[r+1],o,c),u(d[t],f[r+1],i,c)];a&&(l=SS(l,a.min.x,a.max.x,a.min.z,a.max.z)),l.length<3||e.batches.shadow.polygon(l.map(e=>[e.x,n+yS,e.z]),wS,CS,{uvs:l.map(e=>[e.u,e.v]),alphas:l.map(e=>e.a)})}}function eC(e,t){let n=E0(t.yaw),r=ev(t.yaw),i=e.surfaceAt(t.pos.x,t.pos.z,t.pos.y),a=(a,o,s,c,l,u)=>{let d=(e,i)=>[t.pos.x+n.x*e+r.x*i,t.pos.z+n.z*e+r.z*i];TS(e,[d(a,s),d(o,s),d(o,c),d(a,c)],t.pos.y,l,i,u)},o=t.length/2,s=t.width/2;a(-o,o,-s,s,Q.vermilionDeep,vS),a(-o+.06,o-.06,-s+.06,s-.06,Q.vermilion,.01),t.width>.75&&a(-o+.5,o-.5,-.035,.035,Q.white,.012)}var tC=.1;function nC(e,t){let n=E0(t.yaw),r=ev(t.yaw),i=t.length/2,a=(e,i)=>[t.pos.x-n.x*e+r.x*i,t.pos.z-n.z*e+r.z*i];TS(e,[a(0,-i),a(0,i),a(tC,i),a(tC,-i)],t.pos.y,Q.vermilion,null)}function rC(e,t){let n=E0(t.yaw),r=ev(t.yaw),i=e.surfaceAt(t.pos.x,t.pos.z,t.pos.y),a=t.size,o=a*.36,s=a*.3,c=a*.15,l=(e,i)=>[t.pos.x+n.x*e+r.x*i,t.pos.z+n.z*e+r.z*i];for(let n=0;n<3;n++){let r=-a/2+s+n*((a-s)/2),u=r-s;TS(e,[l(r,0),l(u,o),l(u+c,o),l(r+c,0)],t.pos.y,Q.vermilion,i),TS(e,[l(r+c,0),l(u+c,-o),l(u,-o),l(r,0)],t.pos.y,Q.vermilion,i)}}var iC={north:[0,0,-1],south:[0,0,1],east:[1,0,0],west:[-1,0,0]};function aC(e,t){let n=iC[t.face],r=E0(t.yaw),i=e.level.solids.find(e=>{let r=t.pos.x-n[0]*.05,i=t.pos.y,a=t.pos.z-n[2]*.05;return r>=e.min.x&&r<=e.max.x&&i>=e.min.y&&i<=e.max.y&&a>=e.min.z&&a<=e.max.z})?.color===`red`?Q.white:Q.vermilion,a=t.size,o=a*.38,s=a*.3,c=a*.16,l=.012,u=(e,i)=>[t.pos.x+r.x*e+n[0]*l,t.pos.y+i,t.pos.z+r.z*e+n[2]*l],d=[n[0],n[1],n[2]];for(let t=0;t<3;t++){let n=-a/2+s+t*((a-s)/2),r=n-s;e.batches.paint.polygon([u(n,0),u(r,o),u(r+c,o),u(n+c,0)],d,i),e.batches.paint.polygon([u(n+c,0),u(r+c,-o),u(r,-o),u(n,0)],d,i)}}function oC(e,t,n,r){let i=e.surfaceAt(t.x,t.z,t.y);if(!i)return;let a=E0(n),o=ev(n),s=.32,c=e=>{let n=[r];return Math.abs(o.x)>.5?n.push(e*o.x>0?i.max.x-s-t.x:t.x-i.min.x-s):n.push(e*o.z>0?i.max.z-s-t.z:t.z-i.min.z-s),Math.max(0,Math.min(...n))},l=.5,u=-c(-1),d=c(1),f=Math.ceil((d-u)/l),p=(e,n)=>[t.x+a.x*e+o.x*n,t.z+a.z*e+o.z*n];for(let n=0;n<f;n++){let r=u+n*l,a=Math.min(d,r+l);for(let o=0;o<4;o++){let s=-1+o*l,c=(n+o)%2==0?Q.vermilion:Q.cap;TS(e,[p(s,r),p(s+l,r),p(s+l,a),p(s,a)],t.y,c,i)}}}var sC=16,cC=1.65;function lC(e,t){if(t.length===0)return null;let n=[],r=[],i=[],a=[],o=[],s=new V(0,1,0);t.forEach((t,c)=>{let{x:l,y:u,z:d}=t.pos,f=u+t.height;S9(e.batches.metal,$(l,u,d),$(l,f+.06,d),.032,Q.lightGray,{segments:8}),S9(e.batches.metal,$(l,u,d),$(l,u+.05,d),.12,Q.darkGray,{segments:10}),S9(e.batches.gloss,$(l,f+.06,d),$(l,f+.14,d),.05,Q.vermilion,{segments:8});let p=ev(t.yaw),m=new V(p.x,0,p.z).applyAxisAngle(s,(c*37%7-3)*.09),h=new V().crossVectors(m,s).normalize(),g=c*2.399%(Math.PI*2),_=t.color===`red`?Q.vermilion:Q.orange,v=(e,t)=>{let n=f-.02-e*.2,r=f-.86+e*.46;return new V(l,0,d).addScaledVector(m,.033+e*cC).setY(t===1?n:r)},y=(e,t)=>{let s=v(e,t);n.push(s.x,s.y,s.z),r.push(h.x,h.y,h.z);let c=e<1/sC?.62:1;i.push(_.r*c,_.g*c,_.b*c),a.push(e,g),o.push(h.x,h.y,h.z)};for(let e=0;e<sC;e++){let t=e/sC,n=(e+1)/sC;y(t,0),y(n,0),y(n,1),y(t,0),y(n,1),y(t,1)}});let c=new xo;c.setAttribute(`position`,new oo(n,3)),c.setAttribute(`normal`,new oo(r,3)),c.setAttribute(`color`,new oo(i,3)),c.setAttribute(`aFlag`,new oo(a,2)),c.setAttribute(`aWave`,new oo(o,3)),c.computeBoundingSphere(),c.boundingSphere&&(c.boundingSphere.radius+=.5);let l=new _c(c,e.materials.flag);return l.name=`flags`,l.receiveShadow=!1,l}var uC=2.4,dC=class{group=new mi;glow;lamp;lampColor=new W(`#ff4a2a`);ctx;geometries=[];constructor(e,t){this.ctx=e;let{x:n,y:r,z:i}=t.pos,a=t.height,o=new hS,s=Q.vermilion,c=Q.cap,l=r+a*.8,u=e=>gn.lerp(10.5,2,(e-r)/(l-r)),d=(e,t,n,r)=>S9(o,e,t,n,r,{segments:5,open:!0});for(let e=0;e<9;e++){let t=r+(l-r)*e/9,a=r+(l-r)*(e+1)/9,f=u(t),p=u(a),m=e%2==0?s:c,h=(e,t,r)=>{let a=e===1||e===2?1:-1,o=e>=2?1:-1;return $(n+a*r,t,i+o*r)},g=gn.lerp(.9,.5,e/9);for(let e=0;e<4;e++){let n=(e+1)%4;d(h(e,t,f),h(e,a,p),g,m),d(h(e,t,f),h(n,t,f),g*.5,m),d(h(e,t,f),h(n,a,p),g*.34,m),d(h(n,t,f),h(e,a,p),g*.34,m)}S9(o,$(n,t,i),$(n,a,i),gn.lerp(2.1,1.2,e/9),m,{segments:10,open:!0})}let f=r+a;for(let e=0;e<7;e++){let t=l+(f-l)*e/7,r=l+(f-l)*(e+1)/7,a=gn.lerp(1.25,.35,e/7);S9(o,$(n,t,i),$(n,r,i),a,e%2==0?c:s,{segments:10,taper:.9})}let p=(e,t)=>{S9(o,$(n,e,i),$(n,e+1,i),t,c,{segments:20}),S9(o,$(n,e+1,i),$(n,e+1.55,i),t*.92,s,{segments:20,open:!0}),S9(o,$(n,e-2.6,i),$(n,e,i),t*.35,s,{segments:10,taper:2.4,open:!0});for(let r=0;r<6;r++){let a=r/6*Math.PI*2+.4,l=n+Math.cos(a)*t*1.04,u=i+Math.sin(a)*t*1.04;S9(o,$(l,e+.4,u),$(l+Math.cos(a)*.6,e+.4,u+Math.sin(a)*.6),t*.2,c,{segments:10,taper:.7}),d($(l,e+1,u),$(l,e+4.2+r%2*1.6,u),.14,r%2?s:c)}};p(r+a*.52,8.4),p(l-.5,5.4),d($(n,f,i),$(n,f+5,i),.22,s);for(let[e,t]of[[1,0],[-1,0],[0,1],[0,-1]])m9(o,$(n,f-3,i),$(n+e*2.6,f-3,i+t*2.6),.28,c);let m=o.build();if(m){this.geometries.push(m);let t=new _c(m,e.materials.beacon);t.name=`beacon`,this.group.add(t)}let h=new au(1.25,16,12);this.geometries.push(h),this.lamp=new _c(h,e.materials.beaconLamp),this.lamp.position.set(n,f+.6,i),this.group.add(this.lamp),this.glow=new ys(e.materials.beaconGlow),this.glow.position.copy(this.lamp.position),this.glow.scale.setScalar(18),this.group.add(this.glow);let g=new nu(2.6,.7,66,16,1,!0);this.geometries.push(g);let _=new _c(g,e.materials.beaconBeam);_.position.set(n,f+34,i),this.group.add(_)}update(e){let t=e%uC/uC,n=+(t<.1||t>.18&&t<.28);this.ctx.materials.beaconLamp.color.copy(this.lampColor).multiplyScalar(.55+n*1.6),this.ctx.materials.beaconGlow.opacity=.38+n*.62,this.glow.scale.setScalar(12+n*16)}dispose(){for(let e of this.geometries)e.dispose()}},fC=1.08,pC=1.1,mC=class{group=new mi;ctx;markers=[];burst;geometries=[];reached=-1;burstAge=pC;pendingBase=Q.vermilion.clone();constructor(e,t){this.ctx=e;for(let e of t)this.addMarker(e);let n=new iu(1.2,1.45,48);n.rotateX(-Math.PI/2),this.geometries.push(n),this.burst=new _c(n,e.materials.markerBurst),this.burst.visible=!1,this.group.add(this.burst)}addMarker(e){let{spawn:t,yaw:n,trigger:r}=e,i=ev(n),a=E0(n),o=t.y,s=[],c=(e,t,n,r)=>{e.rotateX(-Math.PI/2),e.translate(t,n,r),s.push(e)};c(new iu(.98,1.1,48),t.x,o+.018,t.z),c(new iu(.62,.66,40),t.x,o+.018,t.z);let l=new xo,u=(e,n)=>[t.x+a.x*e+i.x*n,o+.019,t.z+a.z*e+i.z*n],d=u(1.46,0),f=u(1.2,-.3),p=u(1.2,.3);l.setAttribute(`position`,new oo([...d,...f,...p],3)),l.setAttribute(`normal`,new oo([0,1,0,0,1,0,0,1,0],3)),l.setAttribute(`uv`,new oo([0,0,0,0,0,0],2)),l.setIndex([0,1,2]),s.push(l);let m=Math.abs(i.x)>.5?Math.min(r.max.x-t.x,t.x-r.min.x):Math.min(r.max.z-t.z,t.z-r.min.z);for(let e of[-1,1]){let n=Math.max(1.6,Math.min(m-.65,12.5)),r=t.x,a=t.z,c=!1;for(;n>=1.4;n-=.4)if(r=t.x+i.x*n*e,a=t.z+i.z*n*e,!this.ctx.blocked(r,o+.5,a,.25)&&this.ctx.surfaceAt(r,a,o)){c=!0;break}if(!c)continue;S9(this.ctx.batches.metal,$(r,o,a),$(r,o+.035,a),.16,Q.darkGray,{segments:14}),S9(this.ctx.batches.metal,$(r,o,a),$(r,o+fC,a),.042,Q.lightGray,{segments:8}),S9(this.ctx.batches.metal,$(r,o+fC+.3,a),$(r,o+fC+.34,a),.085,Q.darkGray,{segments:14});let l=new nu(.07,.07,.3,14);l.translate(r,o+fC+.15,a),s.push(l)}let h=yb(s.map(e=>e.index?e.toNonIndexed():e),!1);for(let e of s)e.dispose();if(!h)return;this.geometries.push(h);let g=new _c(h,this.ctx.materials.markerPending);g.name=`checkpoint-${e.index}`,this.group.add(g),this.markers.push({index:e.index,mesh:g,center:$(t.x,o+.05,t.z)})}update(e,t,n){let r=this.ctx.materials;if(n!==this.reached){let e=n>this.reached&&this.reached>=0;this.reached=n;for(let t of this.markers){let i=t.index<=n;t.mesh.material=i?r.markerReached:r.markerPending,e&&t.index===n&&(this.burst.position.copy(t.center),this.burstAge=0)}}if(r.markerPending.color.copy(this.pendingBase).multiplyScalar(1.25+.55*Math.sin(e*3.2)),this.burstAge<pC){this.burstAge+=t;let e=Math.min(1,this.burstAge/pC);this.burst.visible=e<1,this.burst.scale.setScalar(1+e*2),r.markerBurst.opacity=(1-e)*.9}}dispose(){for(let e of this.geometries)e.dispose()}},hC=class{mesh;ctx;constructor(e,t){this.ctx=e;let n=new ru(t.width-.8,3.6);this.mesh=new _c(n,e.materials.finishCurtain);let r=E0(t.yaw);this.mesh.position.set(t.pos.x,t.pos.y+1.8,t.pos.z),this.mesh.rotation.y=Math.atan2(r.x,r.z),this.mesh.name=`finish-curtain`}update(e,t){this.ctx.materials.finishCurtain.opacity=t?.7:.24+.07*Math.sin(e*2.1)}dispose(){this.mesh.geometry.dispose()}},gC=e=>{let t=E0(e);return $(t.x,0,t.z)},_C=e=>{let t=ev(e);return $(t.x,0,t.z)},vC=$(0,1,0),yC={red:{batch:`gloss`,color:Q.vermilion},gray:{batch:`metal`,color:Q.steel},white:{batch:`matte`,color:Q.cap},dark:{batch:`metal`,color:Q.darkGray}};function bC(e,t){let{batch:n,color:r}=yC[t.color],i=e.batches[n],a=$(t.from.x,t.from.y,t.from.z),o=$(t.to.x,t.to.y,t.to.z),s=new V().subVectors(o,a),c=s.length();if(c<.01)return;s.divideScalar(c);let l=t.radius;S9(i,a,o,l,r,{segments:12});let u=(e,t,n,r,o=i)=>{let c=a.clone().addScaledVector(s,e);S9(o,c.clone().addScaledVector(s,-n/2),c.clone().addScaledVector(s,n/2),t,r,{segments:12})},d=r.clone().multiplyScalar(.78);u(.05,l*1.34,.1,d),u(c-.05,l*1.34,.1,d);let f=Math.floor(c/3);for(let e=1;e<=f;e++)u(c*e/(f+1),l*1.22,.07,d);let p=Math.max(2,Math.round(c/2.6)+1);for(let t=0;t<p;t++){let n=.35+(c-.7)*t/(p-1),r=a.clone().addScaledVector(s,n),i=e.supportUnder(r.x,r.z,r.y-l,1.6);if(!i)continue;let o=i.max.y;r.y-l-o<.01||(d9(e.batches.metal,s9(r.x-.04,o,r.z-.04,r.x+.04,r.y-l,r.z+.04),Q.darkGray),d9(e.batches.metal,s9(r.x-.11,o,r.z-.11,r.x+.11,o+.025,r.z+.11),Q.darkGray),u(n,l+.022,.09,Q.steel,e.batches.metal))}for(let t of[a,o]){let n=e.supportUnder(t.x,t.z,t.y,.8);!n||t.y-n.max.y>.7||(S9(i,$(t.x,n.max.y,t.z),t,l,r,{segments:12}),S9(i,$(t.x,n.max.y,t.z),$(t.x,n.max.y+.06,t.z),l*1.4,d,{segments:12}))}}function xC(e,t){let{x:n,y:r,z:i}=t.pos,a=t.color===`red`,o=a?e.batches.gloss:e.batches.metal,s=a?Q.vermilion:Q.steel,c=t.height,l=e=>.085-.055*e,u=a?5:1;for(let t=0;t<u;t++){let d=t/u,f=(t+1)/u,p=a&&t%2==1;S9(p?e.batches.matte:o,$(n,r+c*d,i),$(n,r+c*f,i),l(d),p?Q.cap:s,{segments:8,taper:l(f)/l(d)})}for(let[e,t]of[[.55,.6],[.72,.48],[.9,.3]]){S9(o,$(n-t,r+c*e,i),$(n+t,r+c*e,i),.018,s,{segments:6});for(let a of[-t,t])S9(o,$(n+a,r+c*e-.12,i),$(n+a,r+c*e+.2,i),.014,s,{segments:6})}S9(e.batches.gloss,$(n,r+c,i),$(n,r+c+.14,i),.06,Q.vermilion,{segments:8}),S9(e.batches.matte,$(n+.04,r+c*.42,i),$(n+.14,r+c*.42,i+.02),.26,Q.cap,{segments:16,taper:.82}),d9(e.batches.metal,s9(n-.22,r,i-.22,n+.22,r+.04,i+.22),Q.darkGray),d9(e.batches.metal,s9(n-.14,r+.04,i-.14,n+.14,r+.22,i+.14),Q.gray),ES(e,{x0:n-.2,x1:n+.2,z0:i-.2,z1:i+.2},r,.35,.3,e.surfaceAt(n,i,r))}function SC(e,t){let{x:n,y:r,z:i}=t.pos,a=t.width/2,o=t.depth/2,s=.09,c=.036,l=[s9(n-a,r,i-o,n+a,r+c,i-o+s),s9(n-a,r,i+o-s,n+a,r+c,i+o),s9(n-a,r,i-o+s,n-a+s,r+c,i+o-s),s9(n+a-s,r,i-o+s,n+a,r+c,i+o-s)];for(let t of l)d9(e.batches.metal,t,Q.darkGray);let u=s9(n-a+s,r,i-o+s,n+a-s,r+c-.008,i+o-s);u9(e.batches.grating,u,`top`,Q.cap,{tile:[_5.grating,_5.grating]});for(let[t,l]of[[-1,-1],[1,-1],[-1,1],[1,1]]){let u=n+t*(a-s/2),d=i+l*(o-s/2);S9(e.batches.metal,$(u,r+c,d),$(u,r+c+.012,d),.025,Q.lightGray,{segments:8})}ES(e,{x0:n-a,x1:n+a,z0:i-o,z1:i+o},r,.32,.22,e.surfaceAt(n,i,r))}function CC(e,t){let{x:n,y:r,z:i}=t.pos,a=t.size,o=e.batches.metal;S9(o,$(n,r,i),$(n,r+.03,i),a*.46,Q.gray,{segments:16}),S9(o,$(n,r,i),$(n,r+a*.42,i),a*.27,Q.steel,{segments:16}),S9(o,$(n,r+a*.36,i),$(n,r+a*.46,i),a*.52,Q.lightGray,{segments:18}),S9(o,$(n,r+a*.46,i),$(n,r+a*.6,i),a*.4,Q.lightGray,{segments:18,taper:.35}),ES(e,{x0:n-a*.3,x1:n+a*.3,z0:i-a*.3,z1:i+a*.3},r,.4,a*.55,e.surfaceAt(n,i,r))}var wC=.56;function TC(e,t){let n=gC(t.yaw),r=_C(t.yaw),i=t.pos.y,a=t.width/2,o=t.length,s=.014,c=(e,a,s)=>[t.pos.x+n.x*(e-o/2)+r.x*a,i+s,t.pos.z+n.z*(e-o/2)+r.z*a],l=e=>s+.546*e/o,u=new V(-n.x*.546,o,-n.z*.546).normalize(),d=[u.x,u.y,u.z],f=e.batches.gloss;f.polygon([c(0,-a,s),c(0,a,s),c(o,a,wC),c(o,-a,wC)],d,Q.vermilion);let p=[r.x,0,r.z],m=[-r.x,0,-r.z];f.polygon([c(0,a,0),c(o,a,0),c(o,a,wC),c(0,a,s)],p,Q.vermilionDeep),f.polygon([c(0,-a,0),c(o,-a,0),c(o,-a,wC),c(0,-a,s)],m,Q.vermilionDeep);let h=[n.x,0,n.z];f.polygon([c(o,-a,0),c(o,a,0),c(o,a,wC),c(o,-a,wC)],h,Q.vermilionDeep);let g=(e,t)=>{let n=c(e,t,l(e));return[n[0]+u.x*.008,n[1]+u.y*.008,n[2]+u.z*.008]},_=(t,n,r,i,a)=>{e.batches.paint.polygon([g(t,r),g(t,i),g(n,i),g(n,r)],d,a)};_(o-.14,o,-a,a,Q.cap),_(0,o,-a,-a+.08,Q.cap),_(0,o,a-.08,a,Q.cap);let v=Math.min(1.1,a*.55);for(let t=0;t<3;t++){let n=.45+t*.72,r=.17,i=n+.5;e.batches.paint.polygon([g(i,0),g(n,-v),g(n+r,-v),g(i+r,0)],d,Q.cap),e.batches.paint.polygon([g(i+r,0),g(n+r,v),g(n,v),g(i,0)],d,Q.cap)}for(let t of[-a-.02,a+.02])for(let n=1;n<=3;n++){let r=o*n/3.4,i=c(r,t,l(r)-.04),a=c(r,t,0);m9(e.batches.metal,$(...a),$(...i),.07,Q.darkGray)}ES(e,{x0:t.pos.x-Math.abs(n.x)*(o/2)-Math.abs(r.x)*a,x1:t.pos.x+Math.abs(n.x)*(o/2)+Math.abs(r.x)*a,z0:t.pos.z-Math.abs(n.z)*(o/2)-Math.abs(r.z)*a,z1:t.pos.z+Math.abs(n.z)*(o/2)+Math.abs(r.z)*a},i,.2,.32,e.surfaceAt(t.pos.x,t.pos.z,i))}function EC(e,t){let n=_C(t.yaw),r=$(t.pos.x,t.pos.y,t.pos.z),i=t.height+.96,a=(e,t)=>r.clone().addScaledVector(n,e).addScaledVector(vC,t);for(let n of[-1,1]){m9(e.batches.metal,a(n*1.75,0),a(n*.55,i),.15,Q.steel),m9(e.batches.metal,a(n*1.75,0),a(n*1.2,i*.46),.07,Q.gray),m9(e.batches.metal,a(n*1.15,0),a(n*1.19,i*.47),.07,Q.gray),d9(e.batches.matte,s9(a(n*1.75,0).x-.24,t.pos.y,a(n*1.75,0).z-.24,a(n*1.75,0).x+.24,t.pos.y+.06,a(n*1.75,0).z+.24),Q.dark),m9(e.batches.gloss,a(n*1.75,.06),a(n*(1.75-.66/i),.55),.19,Q.vermilion);let r=a(n*1.75,0);ES(e,{x0:r.x-.2,x1:r.x+.2,z0:r.z-.2,z1:r.z+.2},t.pos.y,.4,.35,e.surfaceAt(r.x,r.z,t.pos.y))}m9(e.batches.gloss,a(-.72,i),a(.72,i),.2,Q.vermilion),m9(e.batches.cable,a(0,i-.04),a(0,t.height+.02),.08,Q.darkGray),S9(e.batches.cable,a(-.09,t.height),a(.09,t.height),.085,Q.lightGray,{segments:14})}function ew(e,t){let n=gC(t.yaw),r=_C(t.yaw),i=$(t.pos.x,t.pos.y,t.pos.z),a=t.width/2,o=6.3,s=.26,c=(e,t,a)=>i.clone().addScaledVector(r,e).addScaledVector(n,t).addScaledVector(vC,a),l=e.batches.gloss;for(let i of[-1,1]){let u=i*a;for(let e of[-.26,s])for(let t of[-.26,s])m9(l,c(u+e,t,0),c(u+e,t,o),.08,Q.vermilion);for(let e=0;e<5;e++){let t=.1+e*1.22,n=t+1.22;for(let e of[-.26,s])m9(l,c(u-s,e,t),c(u+s,e,t),.05,Q.vermilion),m9(l,c(u-s,e,t),c(u+s,e,Math.min(n,o)),.045,Q.vermilion);for(let e of[-.26,s])m9(l,c(u+e,-.26,t),c(u+e,s,t),.05,Q.vermilion),m9(l,c(u+e,-.26,t),c(u+e,s,Math.min(n,o)),.045,Q.vermilion)}let d=c(u,0,0);f9(e.batches.matte,$(d.x,d.y+.05,d.z),r,vC,n,[.5,.05,.5],Q.dark),ES(e,{x0:d.x-.5,x1:d.x+.5,z0:d.z-.5,z1:d.z+.5},t.pos.y,.45,.6,e.surfaceAt(d.x,d.z,t.pos.y)),f9(e.batches.matte,c(u,0,6.42),r,vC,n,[.2,.12,.2],Q.cap)}for(let e of[-.14,.14])m9(l,c(-a,e,5.75),c(a,e,5.75),.09,Q.vermilion),m9(l,c(-a,e,6.28),c(a,e,6.28),.09,Q.vermilion);let u=Math.round(t.width/1.1);for(let e=0;e<u;e++){let n=-a+t.width*e/u,r=-a+t.width*(e+1)/u;m9(l,c(n,0,5.75),c((n+r)/2,0,6.28),.05,Q.vermilion),m9(l,c((n+r)/2,0,6.28),c(r,0,5.75),.05,Q.vermilion)}let d=e.materials.textures.signs.finish,f=4.22,p=5.62,m=a-.34,h=[-n.x,0,-n.z],g=[n.x,0,n.z],_=[[d.u0,d.v0],[d.u1,d.v0],[d.u1,d.v1],[d.u0,d.v1]],v=(e,t,n)=>{let r=c(e,t,n);return[r.x,r.y,r.z]};e.batches.signs.polygon([v(-m,-.035,f),v(m,-.035,f),v(m,-.035,p),v(-m,-.035,p)],h,Q.cap,{uvs:_}),e.batches.signs.polygon([v(m,.035,f),v(-m,.035,f),v(-m,.035,p),v(m,.035,p)],g,Q.cap,{uvs:_});for(let t of[4.18,5.66])m9(e.batches.metal,c(-m,0,t),c(m,0,t),.09,Q.darkGray)}var tw=(e,t)=>e.surfaceAt((t.min.x+t.max.x)/2,(t.min.z+t.max.z)/2,t.min.y),nw=(e,t,n,r)=>{let i=tw(e,t);i&&ES(e,{x0:t.min.x,x1:t.max.x,z0:t.min.z,z1:t.max.z},t.min.y,n,r,i)},rw=e=>({x:e.max.x-e.min.x,y:e.max.y-e.min.y,z:e.max.z-e.min.z}),iw=(e,t,n=t)=>s9(e.min.x-t,e.min.y,e.min.z-n,e.max.x+t,e.max.y,e.max.z+n),aw=(e,t,n)=>s9(e.min.x,t,e.min.z,e.max.x,n,e.max.z),ow=(e,t)=>{let{right:n,normal:r}=o9[t],i=[(e.min.x+e.max.x)/2,e.min.y,(e.min.z+e.max.z)/2];return t===`north`?i[2]=e.min.z:t===`south`?i[2]=e.max.z:i[0]=t===`east`?e.max.x:e.min.x,{origin:i,right:n,normal:r}},sw=(e,t,n,r)=>[e.origin[0]+e.right[0]*t+e.normal[0]*r,e.origin[1]+n,e.origin[2]+e.right[2]*t+e.normal[2]*r];function cw(e,t,n,r,i,a,o,s,c,l,u){let d=[sw(n,r,a,s),sw(n,i,a,s),sw(n,i,o,s),sw(n,r,o,s)],f;l?f=[[l.u0,l.v0],[l.u1,l.v0],[l.u1,l.v1],[l.u0,l.v1]]:u&&(f=[[r/u,a/u],[i/u,a/u],[i/u,o/u],[r/u,o/u]]),e.batches[t].polygon(d,n.normal,c,{uvs:f})}function lw(e,t,n,r,i,a,o,s,c,l){let u=sw(n,r,a,s),d=sw(n,i,o,c);d9(e.batches[t],s9(Math.min(u[0],d[0]),Math.min(u[1],d[1]),Math.min(u[2],d[2]),Math.max(u[0],d[0]),Math.max(u[1],d[1]),Math.max(u[2],d[2])),l,{skip:[]})}function uw(e,t){let n=rw(t),r=n.x>=n.z,i=iw(aw(t,t.min.y,t.max.y-.07),r?0:-.02,r?-.02:0);d9(e.batches.matte,i,Q.offWhite,{base:{shade:.8,height:.12}});let a=r?n.x:n.z,o=Math.max(1,Math.round(a/2.2)),s=a/o;for(let n=0;n<o;n++){let i=n*s+(n===0?0:.008),a=(n+1)*s-(n===o-1?0:.008),c=r?s9(t.min.x+i,t.max.y-.07,t.min.z-.03,t.min.x+a,t.max.y,t.max.z+.03):s9(t.min.x-.03,t.max.y-.07,t.min.z+i,t.max.x+.03,t.max.y,t.min.z+a);d9(e.batches.matte,c,Q.cap,{skip:[]})}nw(e,t,.22,.3)}function dw(e,t,n,r,i,a,o,s){let c=e.batches[t],l=(e,t,i)=>r?[n.min.x+e,n.min.y+i,n.min.z+t]:[n.min.x+t,n.min.y+i,n.min.z+e];for(let e=0;e<i.length-1;e++){let[t,n]=i[e],[u,d]=i[e+1],f=u-t,p=d-n,m=Math.hypot(f,p)||1,h=p/m,g=-f/m,_=r?[0,g,h]:[h,g,0];c.polygon([l(a,t,n),l(o,t,n),l(o,u,d),l(a,u,d)],_,s)}let u=r?[1,0,0]:[0,0,1],d=r?[-1,0,0]:[0,0,-1];c.polygon(i.map(([e,t])=>l(a,e,t)),d,s),c.polygon(i.map(([e,t])=>l(o,e,t)),u,s)}function fw(e,t){let n=rw(t),r=n.x>=n.z,i=r?n.x:n.z,a=r?n.z:n.x,o=n.y,s=t.color===`red`,c=s?`gloss`:`metal`,l=s?Q.vermilion:Q.steel,u=Math.min(.075,o/5,a/4),d=.07;dw(e,c,t,r,[[0,d],[a,d],[a,o-u],[a-u,o],[u,o],[0,o-u],[0,d]],.014,i-.014,l);let f=.024,p=[[-.024,.060000000000000005],[a+f,.060000000000000005],[a+f,o-u+f*.4],[a-u+f*.4,o+f],[u-f*.4,o+f],[-.024,o-u+f*.4],[-.024,.060000000000000005]],m=l.clone().multiplyScalar(s?.82:.78),h=Math.floor(i/1.6);for(let n=0;n<=h;n++){let a=Math.min(i-.1,.06+n*((i-.12)/Math.max(1,h)));dw(e,c,t,r,p,a-.04,a+.04,m)}let g=iw(aw(t,t.min.y,t.min.y+d),r?-.03:-.045,r?-.045:-.03);d9(e.batches.matte,g,Q.dark),nw(e,t,.46,.42)}var pw=.62;function mw(e,t,n,r,i){let{right:a}=o9[n],o=(t.min.x+t.max.x)/2*a[0]+(t.min.z+t.max.z)/2*a[2];u9(e.batches.sheet,t,n,r,{tile:[_5.sheet,_5.sheet],offset:[-o/_5.sheet,-i/_5.sheet]})}function hw(e,t){let n=rw(t),r=n.x<n.z,i=r?n.z:n.x,a=r?[`west`,`east`]:[`north`,`south`],o=r?[`north`,`south`]:[`west`,`east`],s=t.min.y,c=t.max.y,l=Q.cap,u=s+pw+.09;u9(e.batches.sheet,t,`bottom`,Q.white,{tile:[_5.sheet,_5.sheet]}),u9(e.batches.matte,t,`top`,Q.lightGray);for(let n of o)mw(e,t,n,Q.white,u);for(let n of a)u9(e.batches.hazard,aw(t,s,s+pw),n,l,{tile:[_5.hazardU,_5.hazardV],offset:[0,-s/_5.hazardV]}),u9(e.batches.matte,aw(t,s+pw,u),n,Q.dark),mw(e,aw(t,u,c),n,Q.white,u);let d=Math.max(1,Math.round(i/9)),f=1.75,p=[];for(let e=0;e<d;e++)p.push(-i/2+i*(e+.5)/d);for(let n of a){let r=ow(t,n);r.origin[1]=s;for(let t of p)lw(e,`matte`,r,t-f/2-.07,t+f/2+.07,.8,1.54,0,.03,Q.darkGray),cw(e,`signs`,r,t-f/2,t+f/2,.85,1.51,.042,l,e.materials.textures.signs.slide);for(let t=0;t<=d;t++){let n=-i/2+i*t/d,a=Math.max(-i/2+1.3,Math.min(i/2-1.3,n));p.some(e=>Math.abs(e-a)<1.975)||(lw(e,`metal`,r,a-1.02,a+1.02,1.78,3.02,0,.022,Q.steel),cw(e,`louvre`,r,a-.92,a+.92,1.88,2.92,.034,Q.white,void 0,_5.louvre))}lw(e,`metal`,r,-i/2+.2,i/2-.2,c-s-.62,c-s-.5,0,.045,Q.darkGray);for(let t of[-i/2+.45,i/2-.45])lw(e,`matte`,r,t-.13,t+.13,.78,1,0,.05,Q.dark),lw(e,`gloss`,r,t-.09,t+.09,.82,.96,.05,.085,Q.vermilion)}let m=_5.sheet*2,h=Math.floor((i/2-.4)/m);for(let n=-h;n<=h;n++){let i=n*m;for(let n of a){let r=ow(t,n);r.origin[1]=s,p.some(e=>Math.abs(e-i)<1.035)||lw(e,`metal`,r,i-.07,i+.07,.71,c-s,0,.034,Q.lightGray)}let o=r?(t.min.z+t.max.z)/2+i:(t.min.x+t.max.x)/2+i,l=r?s9(t.min.x,c-.02,o-.07,t.max.x,c+.034,o+.07):s9(o-.07,c-.02,t.min.z,o+.07,c+.034,t.max.z);d9(e.batches.metal,l,Q.lightGray)}let g=aw(t,c-.14,c);for(let t of[...a,...o]){let r=ow(g,t),i=t===`north`||t===`south`?n.x/2:n.z/2;lw(e,`metal`,r,-i-.02,i+.02,0,.14,0,.032,Q.steel)}for(let n of a){let r=ow(t,n);r.origin[1]=s;let a=i/2;lw(e,`matte`,r,-a,a,0,.05,0,.012,Q.dark)}}function gw(e,t){let n=rw(t),r=n.x>=n.z,i=r?n.x:n.z,a=s9(t.min.x+.006,t.min.y,t.min.z+.006,t.max.x-.006,t.max.y,t.max.z-.006),o=r?[`north`,`south`]:[`west`,`east`],s=r?[`west`,`east`]:[`north`,`south`];for(let t of o)u9(e.batches.sheet,a,t,Q.lightGray,{tile:[_5.sheet,_5.sheet],base:{shade:.7,height:.3}});for(let t of s)u9(e.batches.hazard,a,t,Q.cap,{tile:[_5.hazardU,_5.hazardV]});let c=Math.max(1,Math.round(i/1.2));for(let t of o){let r=ow(a,t),o=i/2-.006;for(let t=0;t<=c;t++){let i=Math.max(-o+.06,Math.min(o-.06,-o+2*o*t/c));lw(e,`metal`,r,i-.055,i+.055,0,n.y,0,.024,Q.steel)}lw(e,`matte`,r,-o,o,0,.1,0,.016,Q.dark),lw(e,`gloss`,r,-o,o,.44,.56,0,.03,Q.vermilion),lw(e,`metal`,r,-o,o,n.y-.07,n.y,0,.028,Q.lightGray)}nw(e,t,.4,.35)}function _w(e,t){let n=rw(t),r=t.color===`red`,i=r?Q.vermilion:Q.lightGray,a=r?`gloss`:`metal`,o=r?Q.vermilion.clone().multiplyScalar(1.45):Q.white,s=t.min.y+.13,c=t.max.y-.1;for(let n of[`east`,`west`,`south`,`north`])u9(e.batches.louvre,aw(t,s,c),n,o,{tile:[_5.louvre,_5.louvre],offset:[0,-s/_5.louvre],base:{shade:.75,height:.2}});d9(e.batches.matte,iw(aw(t,t.min.y,s),-.03),Q.dark),d9(e.batches[a],iw(aw(t,c,t.max.y),.022),i,{skip:[],topColor:r?Q.vermilion:Q.offWhite});let l=[[t.min.x,t.min.z],[t.max.x,t.min.z],[t.min.x,t.max.z],[t.max.x,t.max.z]];for(let[n,r]of l){let o=n===t.min.x?n-.012:n-.09,l=r===t.min.z?r-.012:r-.09;d9(e.batches[a],s9(o,s,l,o+.102,c,l+.102),i)}let u=(r,o)=>{let s=Math.max(0,Math.round(o/1.5)-1),c=ow(t,r);for(let t=1;t<=s;t++){let r=-o/2+o*t/(s+1);lw(e,a,c,r-.035,r+.035,.13,n.y-.1,0,.016,i)}};u(`north`,n.x),u(`south`,n.x),u(`east`,n.z),u(`west`,n.z);let d=ow(t,n.x>=n.z?`south`:`east`),f=(n.x>=n.z?n.x:n.z)*.28;cw(e,`matte`,d,f-.34,f+.34,s-t.min.y+.12,n.y-.22,.02,r?Q.vermilionDeep:Q.offWhite),lw(e,`metal`,d,f+.2,f+.24,n.y*.42,n.y*.62,.02,.05,Q.darkGray);let p=Math.max(n.x,n.z),m=Math.min(n.x,n.z),h=Math.max(1,Math.floor(p/1.8)),g=Math.min(m*.82,p/h*.86,1.7),_=(t.min.x+t.max.x)/2,v=(t.min.z+t.max.z)/2,y=n.x>=n.z;for(let n=0;n<h;n++){let r=-p/2+p*(n+.5)/h,i=_+(y?r:0),a=v+(y?0:r),o=g/2,s=t.max.y+.006;e.batches.fan.polygon([[i-o,s,a+o],[i+o,s,a+o],[i+o,s,a-o],[i-o,s,a-o]],[0,1,0],Q.cap,{uvs:[[0,0],[1,0],[1,1],[0,1]]}),w9(e.batches.metal,$(i,t.max.y+.02,a),o*.95,.028,Q.steel)}let b=r?Q.vermilionDeep:Q.lightGray,x=.05,S=(n,r,i,o)=>d9(e.batches[a],s9(n,t.max.y,r,i,t.max.y+.012,o),b);S(t.min.x+x,t.min.z+x,t.max.x-x,t.min.z+x+.03),S(t.min.x+x,t.max.z-x-.03,t.max.x-x,t.max.z-x),S(t.min.x+x,t.min.z+x+.03,t.min.x+x+.03,t.max.z-x-.03),S(t.max.x-x-.03,t.min.z+x+.03,t.max.x-x,t.max.z-x-.03);for(let e=1;e<h;e++){let n=-p/2+p*e/h;y?S(_+n-.018,t.min.z+x+.03,_+n+.018,t.max.z-x-.03):S(t.min.x+x+.03,v+n-.018,t.max.x-x-.03,v+n+.018)}nw(e,t,.5,.55)}function vw(e,t){let n=t.color===`red`,r=.16,i=.55,a=n?[_5.wallRun,_5.wallRun]:[_5.concrete,_5.concrete],o=n?e.batches.wallRun:e.batches.concrete,s=aw(t,t.min.y+i,t.max.y-r),c=t.max.y-22-s.min.y,l=c>0?{shade:.5,height:c}:void 0;for(let e of[`east`,`west`,`south`,`north`])u9(o,s,e,Q.cap,{tile:a,base:l});d9(e.batches.matte,iw(aw(t,t.max.y-r,t.max.y),.05),Q.cap,{skip:[]}),d9(e.batches.metal,iw(aw(t,t.min.y,t.min.y+i),.04),Q.darkGray,{skip:[]})}function yw(e,t){let n=t.face??`south`,r=rw(t),i=n===`north`||n===`south`,a=i?r.x:r.z,o=r.y,s=ow(t,n),c=.24,l=a/2,u=e.materials.textures.signs.billboards[(t.variant??0)%3];cw(e,`signs`,s,-l+c,l-c,c,o-c,.002,Q.cap,u);let d=(t,n,r,i)=>lw(e,`metal`,s,t,n,r,i,-.02,.07,Q.darkGray);d(-l,l,0,c),d(-l,l,o-c,o),d(-l,-l+c,c,o-c),d(l-c,l,c,o-c);let f=n===`north`?`south`:n===`south`?`north`:n===`east`?`west`:`east`;u9(e.batches.metal,t,f,Q.gray),u9(e.batches.metal,t,`top`,Q.lightGray);let p=i?[`east`,`west`]:[`north`,`south`];for(let n of p)u9(e.batches.metal,t,n,Q.gray);let m=ow(t,f),h=Math.max(2,Math.round(a/3.5));for(let t=0;t<=h;t++){let n=Math.max(-l+.1,Math.min(l-.1,-l+a*t/h));lw(e,`metal`,m,n-.08,n+.08,0,o,0,.09,Q.darkGray)}for(let t of[.4,o/2,o-.5])lw(e,`metal`,m,-l,l,t,t+.14,0,.11,Q.darkGray);let g=Math.max(2,Math.round(a/5));for(let t=0;t<g;t++){let n=-l+a*(t+.5)/g;lw(e,`metal`,s,n-.04,n+.04,o-.02,o+.06,-.1,.45,Q.darkGray),lw(e,`matte`,s,n-.26,n+.26,o-.02,o+.1,.4,.62,Q.cap)}for(let t=0;t<3;t++){let n=-l+a*(.15+t*.35),o=sw(s,n,.05,-(i?r.z:r.x)*.85),c=sw(s,n,-1.6,.02);m9(e.batches.metal,$(...o),$(...c),.12,Q.darkGray)}nw(e,t,.3,.5)}function bw(e,t){let n=t.face??`south`,r=rw(t),i=.18;for(let n of[`east`,`west`,`south`,`north`])u9(e.batches.concrete,aw(t,t.min.y,t.max.y-i),n,Q.white,{tile:[_5.concrete,_5.concrete],offset:[0,-t.min.y/_5.concrete],base:{shade:.68,height:.45}});d9(e.batches.matte,iw(aw(t,t.max.y-i,t.max.y),.07),Q.cap,{skip:[]});let a=ow(t,n),o=1.2,s=2.3;lw(e,`matte`,a,-.69,-.6,0,2.3899999999999997,0,.05,Q.darkGray),lw(e,`matte`,a,o/2,.69,0,2.3899999999999997,0,.05,Q.darkGray),lw(e,`matte`,a,-.6,o/2,s,2.3899999999999997,0,.05,Q.darkGray),cw(e,`gloss`,a,-.6,o/2,.02,s,.012,Q.vermilion);for(let[t,n]of[[.34,1.02],[1.14,2.14]])cw(e,`gloss`,a,-.47,o/2-.13,t,n,.015,Q.vermilionDeep),cw(e,`gloss`,a,-.6+.17,o/2-.17,t+.04,n-.04,.018,Q.vermilion);cw(e,`matte`,a,-.11,.11,1.36,1.94,.022,Q.dark),cw(e,`metal`,a,-.085,-.02,1.4,1.9,.025,Q.steel),lw(e,`metal`,a,o/2-.26,o/2-.1,1.04,1.09,.012,.085,Q.steel),cw(e,`metal`,a,-.52,o/2-.08,.06,.28,.02,Q.steel),lw(e,`matte`,a,-.22,.22,2.54,2.6799999999999997,0,.16,Q.cap);let c=e.materials.textures.signs.plate;cw(e,`signs`,a,.8999999999999999,1.54,1.45,1.93,.02,Q.cap,c),lw(e,`matte`,a,-.72,.72,0,.05,0,.14,Q.lightGray);let l=n===`north`||n===`south`?`east`:`south`,u=n===`north`||n===`south`?`west`:`north`,d=ow(t,l);lw(e,`metal`,d,-.72,.72,1.55,2.35,0,.022,Q.steel),cw(e,`louvre`,d,-.65,.65,1.62,2.28,.032,Q.white,void 0,_5.louvre);let f=ow(t,u);lw(e,`gloss`,f,-.34,-.26,.05,r.y-i,0,.07,Q.vermilion),lw(e,`metal`,f,-.55,-.05,1.1,1.75,0,.1,Q.steel),nw(e,t,.46,.65)}function xw(e,t){let n=rw(t),r=n.x>=n.z,i=r?n.x:n.z,a=(t.min.x+t.max.x)/2,o=(t.min.z+t.max.z)/2,s=(e,n)=>r?$(t.min.x+e,n,o):$(a,n,t.min.z+e),c=Math.max(1,Math.ceil(i/2));for(let n=0;n<=c;n++){let r=.05+(i-.1)*n/c;S9(e.batches.metal,s(r,t.min.y),s(r,t.max.y-.03),.028,Q.steel,{segments:8}),S9(e.batches.metal,s(r,t.min.y),s(r,t.min.y+.03),.07,Q.darkGray,{segments:8})}S9(e.batches.metal,s(.02,t.max.y-.034),s(i-.02,t.max.y-.034),.036,Q.lightGray),S9(e.batches.metal,s(.02,t.min.y+.56),s(i-.02,t.min.y+.56),.02,Q.steel,{segments:8});let l=tw(e,t);l&&ES(e,{x0:t.min.x,x1:t.max.x,z0:t.min.z,z1:t.max.z},t.min.y,.2,.25,l)}function Sw(e,t){let n=new Set,r=(e,t)=>Math.abs(e-t)<.001;for(let i of e.level.solids){if(i.kind!==`building`)continue;let e=t.min.x<i.max.x&&t.max.x>i.min.x,a=t.min.z<i.max.z&&t.max.z>i.min.z;e&&r(t.max.z,i.max.z)&&n.add(`south`),e&&r(t.min.z,i.min.z)&&n.add(`north`),a&&r(t.max.x,i.max.x)&&n.add(`east`),a&&r(t.min.x,i.min.x)&&n.add(`west`)}return n}function Cw(e,t){let n=Sw(e,t),r=rS+.022,i=s9(t.min.x-(n.has(`west`)?r:0),t.min.y,t.min.z-(n.has(`north`)?r:0),t.max.x+(n.has(`east`)?r:0),t.max.y+.006,t.max.z+(n.has(`south`)?r:0));d9(e.batches.gloss,i,Q.vermilion,{skip:[`bottom`]});for(let r of n){if(r===`top`||r===`bottom`)continue;let n=r,i=ow(t,n),a=n===`north`||n===`south`?t.max.x-t.min.x:t.max.z-t.min.z,o=Math.max(1,Math.round(a/6));for(let n=0;n<o;n++){let r=-a/2+a*(n+.5)/o,s=sw(i,r,0,1.2),c=e.supportUnder(s[0],s[2],t.min.y-.1,5);if(!c)continue;let l=t.min.y-c.max.y;if(l<.9)continue;let u=Math.min(.5,(l-.55)/3);for(let n=0;n<3;n++){let a=c.max.y+.25+n*u-t.min.y,o=.015,s=(e,t,n,a,s,c,l,u)=>[sw(i,r+e,t,o),sw(i,r+n,a,o),sw(i,r+s,c,o),sw(i,r+l,u,o)],l=.13;e.batches.paint.polygon(s(-.45,a,-.45,a+l,0,a+.3+l,0,a+.3),i.normal,Q.vermilion),e.batches.paint.polygon(s(0,a+.3,0,a+.3+l,.45,a+l,.45,a),i.normal,Q.vermilion)}}}}function ww(e,t){let n=rw(t),r=n.x>=n.z,i=.14,a=r?s9(t.min.x,t.min.y,t.min.z+i,t.max.x,t.max.y,t.max.z-i):s9(t.min.x+i,t.min.y,t.min.z,t.max.x-i,t.max.y,t.max.z);u9(e.batches.grating,a,`top`,Q.cap,{tile:[_5.grating,_5.grating]}),u9(e.batches.metal,t,`bottom`,Q.darkGray);for(let t of r?[`east`,`west`]:[`north`,`south`])u9(e.batches.metal,a,t,Q.gray);let o=r?[s9(t.min.x,t.min.y,t.min.z,t.max.x,t.max.y,t.min.z+i),s9(t.min.x,t.min.y,t.max.z-i,t.max.x,t.max.y,t.max.z)]:[s9(t.min.x,t.min.y,t.min.z,t.min.x+i,t.max.y,t.max.z),s9(t.max.x-i,t.min.y,t.min.z,t.max.x,t.max.y,t.max.z)];for(let t of o)d9(e.batches.metal,t,Q.steel,{skip:[]}),d9(e.batches.metal,iw(aw(t,t.max.y-.06,t.max.y),.012),Q.lightGray,{skip:[]}),d9(e.batches.metal,iw(aw(t,t.min.y,t.min.y+.06),.012),Q.lightGray,{skip:[]});let s=r?n.x:n.z;for(let i of[.2,.8]){let a=r?t.min.z+n.z*i:t.min.x+n.x*i,o=(e,n)=>r?$(t.min.x+e,n,a):$(a,n,t.min.z+e);m9(e.batches.metal,o(0,t.min.y-1.3),o(s*.42,t.min.y),.13,Q.darkGray),m9(e.batches.metal,o(s,t.min.y-1.3),o(s*.58,t.min.y),.13,Q.darkGray)}}function Tw(e,t){t.color===`red`?Cw(e,t):ww(e,t)}var Ew=class{group=new mi;materials;geometries=[];markers;landmark=null;curtain=null;sinceRide=1/0;constructor(e){this.group.name=`course`,this.materials=r9();let t=new _S(e,this.materials);for(let n of e.solids)this.addSolid(t,n);let n=[];for(let r of e.props)switch(r.type){case`flag`:n.push(r);break;case`pipe`:bC(t,r);break;case`antenna`:xC(t,r);break;case`grate`:SC(t,r);break;case`stripe`:eC(t,r);break;case`arrow`:rC(t,r);break;case`wallArrow`:aC(t,r);break;case`lipTrim`:nC(t,r);break;case`springboard`:TC(t,r);break;case`finishGate`:{ew(t,r);let{min:n,max:i}=e.finish,a=Math.abs(Math.cos(r.yaw))>.5?(i.x-n.x)/2:(i.z-n.z)/2;oC(t,r.pos,r.yaw,a),this.curtain=new hC(t,r);break}case`cableAnchor`:EC(t,r);break;case`beacon`:this.landmark=new dC(t,r);break;case`vent`:CC(t,r)}for(let n of e.ziplines)E9(t,n);let r=lC(t,n);r&&(this.geometries.push(r.geometry),this.group.add(r)),this.markers=new mC(t,e.checkpoints),this.group.add(this.markers.group),this.curtain&&this.group.add(this.curtain.mesh),this.landmark&&this.group.add(this.landmark.group),this.addBatches(t)}update(e,t,n){this.materials.flagTime.value=e,this.sinceRide=n.riding?0:this.sinceRide+t;let r=!n.riding&&this.sinceRide<.8;this.materials.lensClear.value=n.boarding>0?.3+.35*n.boarding:r?.8:0,this.landmark?.update(e),this.markers.update(e,t,n.checkpointIndex),this.curtain?.update(e,n.finished)}dispose(){for(let e of this.geometries)e.dispose();this.markers.dispose(),this.landmark?.dispose(),this.curtain?.dispose(),T9(),i9(this.materials),this.group.clear()}addSolid(e,t){switch(t.kind){case`building`:mS(e,t);break;case`parapet`:uw(e,t);break;case`duct`:fw(e,t);break;case`gate`:hw(e,t);break;case`post`:gw(e,t);break;case`unit`:_w(e,t);break;case`wall`:vw(e,t);break;case`billboard`:yw(e,t);break;case`stairhouse`:bw(e,t);break;case`rail`:xw(e,t);break;case`ledge`:Tw(e,t)}}addBatches(e){let t=this.materials,n={roof:t.roof,facade0:t.facades[0],facade1:t.facades[1],facade2:t.facades[2],facade3:t.facades[3],matte:t.matte,concrete:t.concrete,metal:t.metal,sheet:t.sheet,gloss:t.gloss,louvre:t.louvre,wallRun:t.wallRun,grating:t.grating,hazard:t.hazard,signs:t.signs,fan:t.fan,paint:t.paint,shadow:t.shadow,cable:t.cable,cableGrip:t.cableGrip};for(let t of gS){let r=e.batches[t].build();if(!r)continue;this.geometries.push(r);let i=new _c(r,n[t]);i.name=t,i.castShadow=t!==`roof`&&t!==`paint`&&t!==`shadow`&&t!==`fan`,i.receiveShadow=t!==`shadow`,i.matrixAutoUpdate=!1,this.group.add(i)}}},eT={menu:[`playing`],playing:[`paused`,`finished`,`menu`],paused:[`playing`,`menu`],finished:[`playing`,`menu`]},tT=class{mode=`menu`;pending=null;to(e){return e===this.mode||!eT[this.mode].includes(e)?!1:(this.mode=e,!0)}},nT=1e-4,rT=class{solids;cellSize;cells=new Map;visited;stamp=0;constructor(e,t=8){this.solids=e,this.cellSize=t,this.visited=new Uint32Array(e.length),e.forEach((e,t)=>{this.forEachCell(e.min.x,e.min.z,e.max.x,e.max.z,e=>{let n=this.cells.get(e);n?n.push(t):this.cells.set(e,[t])})})}query(e,t,n,r,i,a){let o=[],s=this.nextStamp();return this.forEachCell(e,n,r,a,c=>{let l=this.cells.get(c);if(l)for(let c of l){if(this.visited[c]===s)continue;this.visited[c]=s;let l=this.solids[c];e<l.max.x-1e-4&&r>l.min.x+1e-4&&t<l.max.y-1e-4&&i>l.min.y+1e-4&&n<l.max.z-1e-4&&a>l.min.z+1e-4&&o.push(l)}}),o}isBlocked(e,t,n,r,i,a){return this.query(e,t,n,r,i,a).length>0}containsPoint(e,t,n){return this.isBlocked(e-nT*2,t-nT*2,n-nT*2,e+nT*2,t+nT*2,n+nT*2)}raycast(e,t,n,r,i,a,o,s){let c=e+r*o,l=t+i*o,u=n+a*o,d=this.query(Math.min(e,c)-.01,Math.min(t,l)-.01,Math.min(n,u)-.01,Math.max(e,c)+.01,Math.max(t,l)+.01,Math.max(n,u)+.01),f=null;for(let c of d){if(s&&!s(c))continue;let l=iT(e,t,n,r,i,a,c.min,c.max);!l||l.enter<0||l.enter>o||(!f||l.enter<f.distance)&&(f={solid:c,distance:l.enter,exit:l.exit})}return f}nextStamp(){return this.stamp+=1,this.stamp===0xffffffff&&(this.visited.fill(0),this.stamp=1),this.stamp}forEachCell(e,t,n,r,i){let a=Math.floor(e/this.cellSize),o=Math.floor(n/this.cellSize),s=Math.floor(t/this.cellSize),c=Math.floor(r/this.cellSize);for(let e=a;e<=o;e++)for(let t=s;t<=c;t++)i((e+2048)*4096+(t+2048))}};function iT(e,t,n,r,i,a,o,s){let c=-1/0,l=1/0,u=[[e,r,o.x,s.x],[t,i,o.y,s.y],[n,a,o.z,s.z]];for(let[e,t,n,r]of u){if(Math.abs(t)<1e-9){if(e<=n||e>=r)return null;continue}let i=(n-e)/t,a=(r-e)/t;if(i>a&&([i,a]=[a,i]),c=Math.max(c,i),l=Math.min(l,a),c>l)return null}return{enter:c,exit:l}}var aT=.2,oT=.04,sT=.32,cT=class{world;position=h0();velocity=h0();height=X.standHeight;grounded=!1;ground=null;constructor(e){this.world=e}reset(e){this.position=g0(e),this.velocity=h0(),this.height=X.standHeight,this.grounded=!1,this.ground=null,this.refreshGround()}isFree(e,t,n,r=this.height){let i=X.halfWidth;return!this.world.isBlocked(e-i,t,n-i,e+i,t+r,n+i)}findGround(e,t,n,r){let i=X.halfWidth,a=this.world.query(e-i,t-r,n-i,e+i,t+nT*2,n+i),o=null;for(let e of a)e.max.y>t+2e-4||(!o||e.max.y>o.top)&&(o={top:e.max.y,solid:e});return o}refreshGround(){if(this.velocity.y>.01){this.grounded=!1,this.ground=null;return}let e=this.findGround(this.position.x,this.position.y,this.position.z,oT);this.grounded=e!==null,this.ground=e?e.solid:null,e&&(this.position.y=e.top)}move(e,t=!0){let n={hitX:0,hitZ:0,hitCeiling:!1,impactSpeed:0,steppedUp:0},r=this.velocity,i=this.grounded,a=Math.max(Math.abs(r.x),Math.abs(r.y),Math.abs(r.z))*e,o=Math.max(1,Math.ceil(a/aT)),s=e/o;for(let e=0;e<o;e++)this.moveHorizontal(`x`,r.x*s,t,n),this.moveHorizontal(`z`,r.z*s,t,n),this.moveVertical(r.y*s,n);if(this.refreshGround(),!this.grounded&&i&&r.y<=0){let e=this.findGround(this.position.x,this.position.y,this.position.z,sT);e&&this.isFree(this.position.x,e.top,this.position.z)&&(this.position.y=e.top,r.y=0,this.grounded=!0,this.ground=e.solid)}return n}moveHorizontal(e,t,n,r){if(t===0)return;let i=this.position,a=i[e];i[e]+=t;let o=X.halfWidth,s=this.world.query(i.x-o,i.y,i.z-o,i.x+o,i.y+this.height,i.z+o);if(s.length!==0){if(n){let e=-1/0;for(let t of s)e=Math.max(e,t.max.y);let t=e-i.y;if(t>0&&t<=X.stepHeight&&this.isFree(i.x,e,i.z)){i.y=e,r.steppedUp+=t,this.velocity.y<0&&(this.velocity.y=0);return}}if(t>0){let t=1/0;for(let n of s)t=Math.min(t,n.min[e]-o);i[e]=Math.max(a,Math.min(i[e],t))}else{let t=-1/0;for(let n of s)t=Math.max(t,n.max[e]+o);i[e]=Math.min(a,Math.max(i[e],t))}this.velocity[e]=0,e===`x`?r.hitX=-Math.sign(t):r.hitZ=-Math.sign(t)}}moveVertical(e,t){if(e===0)return;let n=this.position,r=n.y;n.y+=e;let i=X.halfWidth,a=this.world.query(n.x-i,n.y,n.z-i,n.x+i,n.y+this.height,n.z+i);if(a.length!==0){if(e<0){let e=-1/0;for(let t of a)e=Math.max(e,t.max.y);n.y=Math.min(r,Math.max(n.y,e)),t.impactSpeed=Math.max(t.impactSpeed,-this.velocity.y)}else{let e=1/0;for(let t of a)e=Math.min(e,t.min.y-this.height);n.y=Math.max(r,Math.min(n.y,e)),t.hitCeiling=!0}this.velocity.y=0}}},lT=X.halfWidth;function uT(e,t=X.wallRunReach){let n=e.position,r=e.world.query(n.x-lT-t,n.y+.3,n.z-lT-t,n.x+lT+t,n.y+Math.min(e.height,1.4),n.z+lT+t),i=[];for(let e of r){if(!e.runnable||e.max.y<n.y+1||e.min.y>n.y+.5)continue;let r=n.z>e.min.z-.15&&n.z<e.max.z+.15,a=n.x>e.min.x-.15&&n.x<e.max.x+.15,o=(n,r,a,o,s)=>{s&&n>=-.08&&n<=t&&i.push({solid:e,nx:r,nz:a,gap:n,plane:o})};o(n.x-lT-e.max.x,1,0,e.max.x,r),o(e.min.x-(n.x+lT),-1,0,e.min.x,r),o(n.z-lT-e.max.z,0,1,e.max.z,a),o(e.min.z-(n.z+lT),0,-1,e.min.z,a)}return i.sort((e,t)=>e.gap-t.gap)}var dT=e=>`${e.nx},${e.nz},${e.plane.toFixed(1)}`;function fT(e,t,n,r){let i=e.position,a=X.vaultReach+lT+Math.min(r,12)*.09,o=null;for(let r of[0,-.28,.28]){let s=i.x-n*r,c=i.z+t*r;for(let r of[.45,.8,1.15]){let l=e.world.raycast(s,i.y+r,c,t,0,n,a);l&&(!o||l.distance<o.distance-.01)&&(o={solid:l.solid,distance:l.distance,exit:l.exit,ox:s,oz:c})}}if(!o||o.solid.noVault)return null;let s=o.solid,c=s.max.y-i.y;if(c<X.vaultMinHeight||c>X.vaultMaxHeight)return null;let l=i.x+t*(o.distance+.15),u=i.z+n*(o.distance+.15);if(!e.isFree(l,s.max.y+.02,u,X.crouchHeight))return null;let d=o.exit-o.distance;if(d<=X.vaultMaxDepth){for(let r of[lT+.25,lT+.6,lT+1]){let a=i.x+t*(o.exit+r),c=i.z+n*(o.exit+r),l=e.findGround(a,s.max.y-.05,c,s.max.y-i.y+3.5);if(l&&l.top>i.y+.45)continue;let u=l?l.top:i.y;if(e.isFree(a,u,c,X.standHeight))return{solid:s,to:h0(a,u,c),apexY:s.max.y+.12,onto:!1,grounded:l!==null}}if(d<.9)return null}let f=i.x+t*(o.distance+lT+.3),p=i.z+n*(o.distance+lT+.3),m=s.max.y;return!e.findGround(f,m+.001,p,.05)||!e.isFree(f,m,p,X.crouchHeight)?null:{solid:s,to:h0(f,m,p),apexY:m+.12,onto:!0,grounded:!0}}function pT(e,t,n){let r=e.position,i=X.mantleReach,a=e.world.query(Math.min(r.x,r.x+t*i)-lT-.05,r.y+X.mantleMinHeight,Math.min(r.z,r.z+n*i)-lT-.05,Math.max(r.x,r.x+t*i)+lT+.05,r.y+X.mantleMaxHeight,Math.max(r.z,r.z+n*i)+lT+.05),o=null;for(let e of a){if(e.noMantle)continue;let a=e.max.y-r.y;if(a<X.mantleMinHeight||a>X.mantleMaxHeight)continue;let s=iT(r.x,.5,r.z,t,0,n,{x:e.min.x-lT,y:0,z:e.min.z-lT},{x:e.max.x+lT,y:1,z:e.max.z+lT});if(!s||s.exit<0||s.enter>i||s.enter<-.12)continue;let c=r.x+t*s.enter,l=r.z+n*s.enter,u=Math.abs(c-(e.min.x-lT))<.02||Math.abs(c-(e.max.x+lT))<.02,d=Math.abs(l-(e.min.z-lT))<.02||Math.abs(l-(e.max.z+lT))<.02,f=u&&!d?Math.abs(t):d&&!u?Math.abs(n):1;f<.45||(!o||s.enter<o.distance)&&(o={solid:e,distance:s.enter,normalShare:f})}if(!o)return null;let s=o.solid,c=Math.max(0,o.distance)+v0((2*lT+.06)/o.normalShare,0,1.6),l=r.x+t*c,u=r.z+n*c,d=s.max.y;for(let t of e.world.query(l-lT,d,u-lT,l+lT,d+X.stepHeight,u+lT))!t.noMantle&&t.max.y-s.max.y<=X.stepHeight&&(d=Math.max(d,t.max.y));if(!e.findGround(l,d+.001,u,.05))return null;let f=e.isFree(l,d,u,X.standHeight);if(!f&&!e.isFree(l,d,u,X.crouchHeight)||!e.isFree(r.x,r.y,r.z,d-r.y+X.crouchHeight))return null;if(d>s.max.y){let t=lT-.1;for(let n of[.25,.5,.75]){let i=r.x+(l-r.x)*n,a=r.z+(u-r.z)*n;if(e.world.isBlocked(i-t,d+X.stepHeight,a-t,i+t,d+X.crouchHeight,a+t))return null}}return{solid:s,to:h0(l,d,u),height:d-r.y,distance:Math.max(0,o.distance),crouched:!f}}function mT(e,t){let n=e.position,r=n.x,i=n.y+X.zipHang,a=n.z,o=null;for(let e of t){let t=e.to.x-e.from.x,n=e.to.y-e.from.y,s=e.to.z-e.from.z,c=Math.hypot(t,n,s);if(c<.01)continue;let l=v0(((r-e.from.x)*t+(i-e.from.y)*n+(a-e.from.z)*s)/(c*c),0,1),u=Math.hypot(r-(e.from.x+t*l),i-(e.from.y+n*l),a-(e.from.z+s*l));if(u>X.zipGrabRadius)continue;let d=l*c;d>c-2.5||(!o||u<o.distance)&&(o={line:e,s:d,length:c,distance:u})}return o}var hT=class{physics;level;state=`air`;flow=0;wallSide=0;actionProgress=0;stridePhase=0;foot=1;dead=!1;prompt=null;events=[];coyote=0;jumpBuffer=0;slideBuffer=0;useBuffer=0;slideTime=0;sinceSlide=10;stun=0;airTime=0;jumpActive=!1;springboardGrace=0;sincePress=10;steppedOff=!1;wallTime=0;wallRunCount=0;wallCoyote=0;releasedForward=0;usedWalls=new Set;wallNormal={x:0,z:0};wallTangent={x:0,z:0};wallPlane=0;scripted=null;zip=null;zipCooldown=0;lastGroundY=0;strideDistance=0;promptTimer=0;constructor(e,t){this.physics=new cT(e),this.level=t}get position(){return this.physics.position}get velocity(){return this.physics.velocity}get speed(){return Math.hypot(this.physics.velocity.x,this.physics.velocity.z)}get topSpeed(){return X.sprintSpeed+this.flow*X.flowBonus}get boarding(){return this.state===`zipline`&&this.zip!==null?this.zip.blend:0}get dropSafe(){let e=this.zip;if(!e||e.blend>0)return!1;let t=Math.hypot(e.dir.x,e.dir.z)||1,n=e.dir.x/t,r=e.dir.z/t;return[null,{x:-n,z:-r},{x:-r,z:n},{x:r,z:-n}].every(e=>this.dropLands(e))}drainEvents(){let e=this.events;return this.events=[],e}respawn(e){this.physics.reset(e),this.state=this.physics.grounded?`ground`:`air`,this.flow=0,this.wallSide=0,this.actionProgress=0,this.stridePhase=0,this.strideDistance=0,this.dead=!1,this.prompt=null,this.coyote=this.jumpBuffer=this.slideBuffer=this.useBuffer=0,this.slideTime=this.stun=this.airTime=this.springboardGrace=0,this.sinceSlide=this.sincePress=10,this.jumpActive=!1,this.steppedOff=!1,this.wallTime=this.wallRunCount=this.wallCoyote=this.releasedForward=0,this.usedWalls.clear(),this.scripted=null,this.zip=null,this.zipCooldown=0,this.lastGroundY=e.y,this.events=[{type:`respawn`}]}step(e,t,n){if(!this.dead){switch(this.tickTimers(n),e.jumpPressed&&(this.jumpBuffer=X.jumpBufferTime,this.sincePress=0,this.steppedOff=!1),e.slidePressed&&(this.slideBuffer=X.slideBufferTime),e.usePressed&&(this.useBuffer=.2),this.state){case`ground`:this.stepGround(e,t,n);break;case`air`:this.stepAir(e,t,n);break;case`slide`:this.stepSlide(e,t,n);break;case`crouch`:this.stepCrouch(e,t,n);break;case`wallrun`:this.stepWallRun(e,t,n);break;case`vault`:case`mantle`:this.stepScripted(e,n);break;case`zipline`:this.stepZip(n)}this.updateFlow(e,n),this.updateStride(n),this.updatePrompt(t,n),this.checkFall()}}stepGround(e,t,n){this.useBuffer>0&&this.tryInteract(e,t)||(this.slideBuffer>0?(this.slideBuffer=0,this.speed>=X.slideMinSpeed?(this.startSlide(),this.stepSlide(e,t,n)):(this.enterCrouch(),this.stepCrouch(e,t,n))):(this.applyGroundControl(e,t,n),this.inSpringboard()&&(this.springboardGrace=.18),this.jumpBuffer>0&&this.onSpringboardRunUp()&&(this.jumpBuffer=0),this.tryJump(`ground`)?this.moveAirborne(e,t,n):(this.physics.velocity.y=0,this.moveAndReact(n),this.physics.grounded||this.leaveGround())))}launch(){this.physics.velocity.y=X.springboardVelocity,this.coyote=0,this.springboardGrace=0,this.steppedOff=!1,this.events.push({type:`jump`,kind:`springboard`})}stepAir(e,t,n){this.airTime+=n,this.useBuffer>0&&this.tryInteract(e,t)||(this.jumpBuffer>0&&(this.coyote>0?this.tryJump(`coyote`):this.wallCoyote>0&&this.wallJump(t)),this.physics.height<X.standHeight&&this.canStand()&&(this.physics.height=X.standHeight),this.applyAirControl(e,t,n),this.moveAirborne(e,t,n))}moveAirborne(e,t,n){let r=this.physics.velocity,i=this.jumpActive&&!e.jumpHeld,a=r.y>0?X.gravityRise*(i?X.jumpCutScale:1):X.gravityFall;if(r.y=Math.max(r.y-a*n,-X.terminalVelocity),this.airTime>.08&&this.tryMantle(e,t,n))return;let o=Math.max(0,-r.y),s=this.moveAndReact(n,a);this.physics.grounded?this.land(Math.max(s.impactSpeed,o),e):this.tryWallRun(e)||this.tryZip(!1)}jumpWillClear(e,t,n){let r=this.physics.velocity;if(r.y<=0)return!1;let i=this.physics.position,a=i.y+r.y*r.y/(2*n),o=Math.hypot(e,t)||1;return this.physics.isFree(i.x+e/o*.08,a,i.z+t/o*.08)}stepSlide(e,t,n){if(this.slideTime+=n,this.useBuffer>0&&this.canStand()&&this.tryInteract(e,t))return;let r=this.physics.velocity,i=this.speed;if(i>.1){let a=E0(t),o=ev(t),s=a.x+o.x*e.moveStrafe*.8,c=a.z+o.z*e.moveStrafe*.8,l=Math.hypot(s,c)||1,u=r.x/i,d=r.z/i;s/l*u+c/l*d>0&&([u,d]=_T(u,d,s/l,c/l,X.slideTurnRate*n)),i=Math.max(0,i-X.slideFriction*n),r.x=u*i,r.z=d*i}if(this.inSpringboard()&&(this.springboardGrace=.18),this.jumpBuffer>0&&this.onSpringboardRunUp()&&(this.jumpBuffer=0),this.tryJump(`slide`)){this.moveAirborne(e,t,n);return}if(r.y=0,this.moveAndReact(n),!this.physics.grounded){this.events.push({type:`slideEnd`}),this.sinceSlide=0,this.leaveGround();return}let a=this.canStand()&&(this.slideTime>X.slideMaxTime||!e.slideHeld&&this.slideTime>X.slideMinTime);(this.speed<X.slideEndSpeed||a)&&this.endSlide(e)}stepCrouch(e,t,n){this.jumpBuffer>0&&this.canStand()?(this.tryJump(`ground`),this.moveAirborne(e,t,n)):(this.applyGroundControl(e,t,n,X.crouchSpeed),this.physics.velocity.y=0,this.moveAndReact(n),this.physics.grounded?!e.slideHeld&&this.canStand()&&(this.physics.height=X.standHeight,this.state=`ground`):this.leaveGround())}wishDirection(e,t){let n=E0(t),r=ev(t),i=n.x*e.moveForward+r.x*e.moveStrafe,a=n.z*e.moveForward+r.z*e.moveStrafe,o=Math.hypot(i,a);return o<.001?null:{x:i/o,z:a/o}}applyGroundControl(e,t,n,r){let i=this.physics.velocity,a=this.wishDirection(e,t),o=this.speed;if(!a){let e=Math.max(0,o-X.friction*n),t=o>0?e/o:0;i.x*=t,i.z*=t;return}let s=e.sprint&&e.moveForward>0,c=s?this.topSpeed:X.walkSpeed;e.moveForward<0&&(c*=X.backpedalScale),r!==void 0&&(c=r),this.stun>0&&(c=Math.min(c,X.walkSpeed*.6));let l=this.alongFaceShare(a);l<1&&(c*=l,o=Math.min(o,c));let u=a.x,d=a.z;if(o>.5){let e=i.x/o,t=i.z/o;if(e*a.x+t*a.z<-.35){let r=Math.max(0,o-X.reverseBrake*n);i.x=e*r,i.z=t*r;return}[u,d]=_T(e,t,a.x,a.z,X.turnRate*n)}if(o<c){let e=o<X.walkSpeed?X.accelLow:X.accelHigh;o=Math.min(c,o+e*n)}else{let e=s?X.overspeedFriction:X.friction*.6;o=Math.max(c,o-e*n)}i.x=u*o,i.z=d*o}alongFaceShare(e){let t=this.physics.velocity,n=1;return t.x===0&&e.x!==0&&this.isAgainstFace(Math.sign(e.x),0)&&(n*=Math.abs(e.z)),t.z===0&&e.z!==0&&this.isAgainstFace(0,Math.sign(e.z))&&(n*=Math.abs(e.x)),n}isAgainstFace(e,t){let n=this.physics.position,r=X.halfWidth,i=n.x+e*.002,a=n.z+t*.002;return this.physics.world.query(i-r,n.y+X.stepHeight,a-r,i+r,n.y+this.physics.height,a+r).some(e=>!e.runnable)}applyAirControl(e,t,n){let r=this.wishDirection(e,t);r&&gT(this.physics.velocity,r,n)}moveAndReact(e,t=0){let n=this.physics.velocity,r=n.x,i=n.z,a=this.physics.move(e,!0);return t>0&&(a.hitX!==0||a.hitZ!==0)&&this.jumpWillClear(r,i,t)?(a.hitX!==0&&(n.x=r),a.hitZ!==0&&(n.z=i),a):((a.hitX!==0&&Math.abs(r)>6.5&&Math.abs(r)>Math.abs(i)*1.5||a.hitZ!==0&&Math.abs(i)>6.5&&Math.abs(i)>Math.abs(r)*1.5)&&(this.events.push({type:`bonk`,speed:Math.hypot(r,i)}),this.flow=0),a)}tryJump(e){if(this.jumpBuffer<=0||this.physics.height<X.standHeight&&!this.canStand())return!1;let t=this.state===`slide`,n=this.springboardGrace>0,r=this.physics.velocity;r.y=n?X.springboardVelocity:X.jumpVelocity,t&&(this.events.push({type:`slideEnd`}),this.sinceSlide=0),this.physics.height=X.standHeight,this.physics.grounded=!1,this.physics.ground=null,this.state=`air`,this.jumpBuffer=0,this.coyote=0,this.springboardGrace=0,this.airTime=0,this.jumpActive=!n;let i=n?`springboard`:t?`slide`:e;return this.events.push({type:`jump`,kind:i}),!0}leaveGround(){this.state=`air`,this.airTime=0,this.coyote=X.coyoteTime,this.jumpActive=!1,this.steppedOff=this.sincePress>X.walkOffGrace,this.springboardGrace>0&&this.speed>X.slideMinSpeed&&this.launch()}land(e,t){let n=this.physics.velocity,r=this.airTime;this.jumpActive=!1,this.coyote=0,this.wallCoyote=0,this.airTime=0,this.wallRunCount=0,this.usedWalls.clear();let i=`soft`;e>X.hardLandingSpeed?this.slideBuffer>0||t.slideHeld?(i=`roll`,this.slideBuffer=0,this.flow=Math.min(1,this.flow+.1)):(i=`hard`,n.x*=.45,n.z*=.45,this.flow=0,this.stun=X.hardLandingStun):e>10&&(i=`medium`,n.x*=.96,n.z*=.96),this.state=`ground`,this.canStand()?this.physics.height=X.standHeight:this.enterCrouch(),(r>.12||e>4)&&this.events.push({type:`land`,impact:e,kind:i});let a=t.slideHeld||this.slideBuffer>0;i!==`roll`&&i!==`hard`&&a&&this.speed>=X.slideMinSpeed&&this.state===`ground`&&(this.slideBuffer=0,this.startSlide())}canStand(){let e=this.physics.position;return this.physics.isFree(e.x,e.y,e.z,X.standHeight)}startSlide(){let e=this.physics.velocity,t=this.speed,n=this.sinceSlide>X.slideBoostCooldown?X.slideBoost:0,r=X.sprintSpeed+X.flowBonus+X.slideBoost,i=t>=r?t:Math.min(r,t+n);t>.01&&(e.x*=i/t,e.z*=i/t),this.state=`slide`,this.slideTime=0,this.physics.height=X.crouchHeight,this.events.push({type:`slideStart`})}endSlide(e){this.sinceSlide=0,this.events.push({type:`slideEnd`}),!e.slideHeld&&this.canStand()?(this.physics.height=X.standHeight,this.state=`ground`):this.enterCrouch()}enterCrouch(){this.state=`crouch`,this.physics.height=X.crouchHeight}inSpringboard(){let e=this.physics.position;return this.level.springboards.some(t=>e.x>=t.min.x&&e.x<=t.max.x&&e.z>=t.min.z&&e.z<=t.max.z&&e.y>=t.min.y-.05&&e.y<=t.max.y)}onSpringboardRunUp(){let e=this.speed;if(e<=X.slideMinSpeed)return!1;let t=this.physics.position,n=this.physics.velocity.x/e,r=this.physics.velocity.z/e;return this.level.springboards.some(e=>{if(t.y<e.min.y-.05||t.y>e.max.y)return!1;let i=iT(t.x,0,t.z,n,0,r,{x:e.min.x,y:-1,z:e.min.z},{x:e.max.x,y:1,z:e.max.z});if(!i||i.exit<0||i.enter>X.springboardRunUp)return!1;let a=i.exit+X.halfWidth+.1;return this.physics.findGround(t.x+n*a,t.y,t.z+r*a,1)===null})}tryWallRun(e){if(e.moveForward<=0||this.wallRunCount>=X.wallRunLimit||this.airTime<.07||this.physics.height<X.standHeight)return!1;let t=this.physics.velocity;if(this.speed<X.wallRunMinSpeed||t.y<-13)return!1;for(let e of uT(this.physics)){if(this.usedWalls.has(dT(e)))continue;let n=-e.nz,r=e.nx,i=t.x*n+t.z*r;if(i<0&&(n=-n,r=-r,i=-i),!(i<X.wallRunMinSpeed-.5)&&!(t.x*e.nx+t.z*e.nz>2)&&this.wallContinues(e,n,r,.8))return this.startWallRun(e,n,r,i),!0}return!1}wallContinues(e,t,n,r){let i=this.physics.position,a=e.nx===0?i.x+t*r:e.plane-e.nx*.05,o=e.nz===0?i.z+n*r:e.plane-e.nz*.05;return this.physics.world.containsPoint(a,i.y+1,o)}startWallRun(e,t,n,r){let i=this.physics.velocity,a=v0(r,8,X.sprintSpeed+X.flowBonus+1);i.x=t*a,i.z=n*a,i.y=v0(i.y,1.6,3.2),this.wallSide=-e.nx*-n+-e.nz*t>0?1:-1,this.wallNormal={x:e.nx,z:e.nz},this.wallPlane=e.plane,this.wallTangent={x:t,z:n},this.state=`wallrun`,this.wallTime=0,this.releasedForward=0,this.jumpBuffer=0,this.steppedOff=!1,this.wallRunCount+=1,this.usedWalls.add(dT(e)),this.flow=Math.min(1,this.flow+.15),this.jumpActive=!1,this.events.push({type:`wallRunStart`,side:this.wallSide})}stepWallRun(e,t,n){if(this.wallTime+=n,this.releasedForward=e.moveForward<=0?this.releasedForward+n:0,this.jumpBuffer>0&&this.wallTime>X.wallJumpDelay){this.wallJump(t),this.moveAirborne(e,t,n);return}let r=this.physics.velocity,i=this.wallTangent,a=this.wallNormal,o=r.x*i.x+r.z*i.z;o<this.topSpeed&&(o=Math.min(this.topSpeed,o+5*n)),r.y-=(this.wallTime<X.wallRunLateAfter?X.wallRunEarlyGravity:X.wallRunLateGravity)*n;let s=this.physics.position,c=(a.x===0?(s.z-this.wallPlane)*a.z:(s.x-this.wallPlane)*a.x)-X.halfWidth>.05?5.5:1.5;if(r.x=i.x*o-a.x*c,r.z=i.z*o-a.z*c,this.tryMantle(e,t,n)){this.wallSide=0,this.events.push({type:`wallRunEnd`});return}let l=Math.max(0,-r.y),u=this.physics.move(n,!1);if(r.x=i.x===0?0:r.x,r.z=i.z===0?0:r.z,this.physics.grounded){this.wallSide=0,this.events.push({type:`wallRunEnd`}),this.land(Math.max(u.impactSpeed,l),e);return}let d=i.x!==0&&u.hitX!==0||i.z!==0&&u.hitZ!==0,f=uT(this.physics,X.wallRunReach+.1).some(e=>e.nx===a.x&&e.nz===a.z);(d||!f||this.wallTime>X.wallRunDuration||o<4||this.releasedForward>.25||e.slidePressed)&&(this.wallSide=0,this.state=`air`,this.airTime=.1,this.wallCoyote=d?0:X.wallCoyoteTime,this.events.push({type:`wallRunEnd`}))}wallJump(e){let t=this.physics.velocity,n=this.wallTangent,r=this.wallNormal,i=Math.max(0,t.x*n.x+t.z*n.z),a=n.x*i+r.x*X.wallJumpPush,o=n.z*i+r.z*X.wallJumpPush,s=E0(e),c=s.x*r.x+s.z*r.z;if(c>.2){let e=Math.hypot(a,o),t=Math.min(.6,c*.6);a=b0(a,s.x*e,t),o=b0(o,s.z*e,t);let n=Math.hypot(a,o)||1;a*=e/n,o*=e/n}t.x=a,t.z=o,t.y=X.wallJumpUp,this.state===`wallrun`&&this.events.push({type:`wallRunEnd`}),this.state=`air`,this.wallSide=0,this.wallCoyote=0,this.jumpBuffer=0,this.airTime=0,this.jumpActive=!1,this.events.push({type:`jump`,kind:`wall`})}tryInteract(e,t){if(this.tryZip(!0))return this.useBuffer=0,!0;if(this.state===`air`&&this.steppedOff)return!1;let n=E0(t),r=fT(this.physics,n.x,n.z,this.speed);if(r)return this.useBuffer=0,this.startVault(r,n.x,n.z),!0;let i=pT(this.physics,n.x,n.z);return i&&(e.moveForward>=0||this.state===`air`)?(this.useBuffer=0,this.startMantle(i,n.x,n.z),!0):!1}tryMantle(e,t,n){if(e.moveForward<0||this.steppedOff)return!1;let r=this.physics.velocity,i=this.speed,a=[];this.state===`wallrun`?a.push(this.wallTangent):(i>2&&a.push({x:r.x/i,z:r.z/i}),e.moveForward>0&&a.push(E0(t)));for(let{x:e,z:t}of a){let i=pT(this.physics,e,t);if(!i)continue;let a=Math.max(0,r.x*e+r.z*t);return r.y>0&&this.physics.position.y+r.y*r.y/(2*X.gravityRise)>=i.to.y&&(a<=2||i.distance>a*n*2+.03)?!1:(this.startMantle(i,e,t,a),!0)}return!1}startVault(e,t,n){let r=this.speed,i=e.onto?v0(r*.8,4.5,9):Math.max(r,6.5);this.beginScripted({kind:`vault`,time:0,duration:v0(.5-r*.018,.28,.45),from:g0(this.physics.position),to:g0(e.to),apexY:e.apexY,exitX:t*i,exitZ:n*i,grounded:e.grounded,crouched:e.onto&&!this.physics.isFree(e.to.x,e.to.y,e.to.z,X.standHeight)})}startMantle(e,t,n,r=this.speed){let i=v0(r*.75,3.5,8);this.beginScripted({kind:`mantle`,time:0,duration:.24+e.height*.09,from:g0(this.physics.position),to:g0(e.to),apexY:e.to.y+.05,exitX:t*i,exitZ:n*i,grounded:!0,crouched:e.crouched})}beginScripted(e){this.state===`slide`&&(this.sinceSlide=0,this.events.push({type:`slideEnd`})),this.scripted=e,this.state=e.kind,this.actionProgress=0,this.physics.height=X.crouchHeight,this.physics.grounded=!1,this.physics.ground=null,this.jumpActive=!1,this.wallSide=0,this.flow=Math.min(1,this.flow+.12),this.events.push({type:e.kind,duration:e.duration})}stepScripted(e,t){let n=this.scripted;n.time+=t;let r=Math.min(1,n.time/n.duration);this.actionProgress=r;let i=this.physics.position,{from:a,to:o}=n;if(n.kind===`vault`){let e=.45;i.x=b0(a.x,o.x,r),i.z=b0(a.z,o.z,r),i.y=r<e?b0(a.y,n.apexY,C0(r/e)):b0(n.apexY,o.y,S0((r-e)/.55))}else{let e=.6,t=r<e?r/e*.15:.15+.85*w0((r-e)/.4);i.x=b0(a.x,o.x,t),i.z=b0(a.z,o.z,t),i.y=r<e?b0(a.y,n.apexY,C0(r/e)):b0(n.apexY,o.y,(r-e)/.4)}let s=this.physics.velocity;s.x=n.exitX,s.y=0,s.z=n.exitZ,r<1||(i.x=o.x,i.y=o.y,i.z=o.z,this.scripted=null,this.actionProgress=0,this.physics.height=n.crouched?X.crouchHeight:X.standHeight,this.airTime=.1,this.steppedOff=!1,this.physics.refreshGround(),this.physics.grounded?(this.state=n.crouched?`crouch`:`ground`,this.wallRunCount=0,this.usedWalls.clear(),this.lastGroundY=i.y,this.state===`ground`&&(e.slideHeld||this.slideBuffer>0)&&this.speed>=X.slideMinSpeed&&(this.slideBuffer=0,this.startSlide())):(this.state=`air`,this.coyote=X.coyoteTime))}tryZip(e){if(this.zipCooldown>0||!e&&this.state!==`air`)return!1;let t=mT(this.physics,this.level.ziplines);if(!t)return!1;let{line:n,s:r,length:i}=t,a=h0((n.to.x-n.from.x)/i,(n.to.y-n.from.y)/i,(n.to.z-n.from.z)/i),o=this.physics.velocity,s=this.physics.position,c=v0(o.x*a.x+o.z*a.z,X.zipMinSpeed,X.zipMaxSpeed),l=h0(s.x-(n.from.x+a.x*r),s.y-(n.from.y+a.y*r-X.zipHang),s.z-(n.from.z+a.z*r));return this.state===`slide`&&this.events.push({type:`slideEnd`}),this.zip={line:n,s:r,length:i,speed:c,dir:a,offset:l,blend:1},this.state=`zipline`,this.physics.height=X.standHeight,this.physics.grounded=!1,this.physics.ground=null,this.jumpBuffer=0,this.slideBuffer=0,this.wallSide=0,this.flow=Math.min(1,this.flow+.1),this.events.push({type:`zipStart`}),!0}stepZip(e){let t=this.zip;if(this.jumpBuffer>0){this.jumpBuffer=0,this.releaseZip(`jump`);return}if(this.slideBuffer>0){this.slideBuffer=0,this.releaseZip(`drop`);return}let n=X.gravityFall*Math.max(0,-t.dir.y)*.7+X.zipBoost;t.speed=Math.min(X.zipMaxSpeed,t.speed+n*e),t.s+=t.speed*e,t.blend=Math.max(0,t.blend-e/.22);let r=t.blend*t.blend,i=t.line.from.x+t.dir.x*t.s+t.offset.x*r,a=t.line.from.y+t.dir.y*t.s-X.zipHang+t.offset.y*r,o=t.line.from.z+t.dir.z*t.s+t.offset.z*r;if(!this.physics.isFree(i,a+.05,o,X.crouchHeight)){this.releaseZip(`drop`);return}let s=this.physics.position;s.x=i,s.y=a,s.z=o;let c=this.physics.velocity;c.x=t.dir.x*t.speed,c.y=t.dir.y*t.speed,c.z=t.dir.z*t.speed,this.lastGroundY=a,t.s>=t.length-.7&&this.releaseZip(`end`)}zipExitVelocity(e){let t=this.zip,n=e===`jump`?1:e===`end`?.6:.55,r=e===`jump`?6.5:e===`end`?3:0;return h0(t.dir.x*t.speed*n,r,t.dir.z*t.speed*n)}dropLands(e){let t=new cT(this.physics.world);t.position=g0(this.physics.position),t.velocity=this.zipExitVelocity(`drop`);let n=Math.max(t.position.y-X.killFall,this.level.streetY+2),r=1/120,i=t.velocity;for(;t.position.y>=n;){if(e&&gT(i,e,r),i.y=Math.max(i.y-X.gravityFall*r,-X.terminalVelocity),t.move(r),!t.grounded)continue;let n=t.position;return t.findGround(n.x+i.x*.3,n.y,n.z+i.z*.3,.5)!==null}return!1}releaseZip(e){_0(this.physics.velocity,this.zipExitVelocity(e)),this.zip=null,this.zipCooldown=.7,this.state=`air`,this.airTime=.1,this.jumpActive=!1,this.steppedOff=!1,this.wallRunCount=0,this.usedWalls.clear(),this.events.push({type:`zipEnd`}),e===`jump`&&this.events.push({type:`jump`,kind:`zip`})}tickTimers(e){this.jumpBuffer=Math.max(0,this.jumpBuffer-e),this.slideBuffer=Math.max(0,this.slideBuffer-e),this.useBuffer=Math.max(0,this.useBuffer-e),this.coyote=Math.max(0,this.coyote-e),this.wallCoyote=Math.max(0,this.wallCoyote-e),this.springboardGrace=Math.max(0,this.springboardGrace-e),this.zipCooldown=Math.max(0,this.zipCooldown-e),this.stun=Math.max(0,this.stun-e),this.sinceSlide+=e,this.sincePress+=e}updateFlow(e,t){this.state===`ground`?this.flow=e.sprint&&e.moveForward>0&&this.speed>X.sprintSpeed-.8?Math.min(1,this.flow+t*.3):Math.max(0,this.flow-t*(this.speed<4?1.6:.5)):this.state===`crouch`&&(this.flow=Math.max(0,this.flow-t*1.2))}updateStride(e){let t=this.state===`ground`||this.state===`wallrun`||this.state===`crouch`,n=this.speed;if(!t||n<.8){this.stridePhase*=Math.max(0,1-e*8),this.strideDistance=this.stridePhase;return}let r=v0(1.35+n*.12,1.55,2.6);if(this.strideDistance+=n*e,this.strideDistance>=r){this.strideDistance%=r,this.foot=this.foot===1?-1:1;let e=this.physics.ground?.kind,t=this.state===`wallrun`?`wall`:e===`duct`||e===`gate`||e===`unit`||e===`barrier`?`metal`:`roof`;this.events.push({type:`step`,speed:n,foot:this.foot,surface:t})}this.stridePhase=this.strideDistance/r}updatePrompt(e,t){if(this.promptTimer-=t,this.promptTimer>0||(this.promptTimer=.1,this.prompt=null,this.state!==`ground`&&this.state!==`air`))return;if(this.zipCooldown<=0&&mT(this.physics,this.level.ziplines)){this.prompt=`zipline`;return}if(this.state!==`ground`)return;let n=E0(e),r=fT(this.physics,n.x,n.z,this.speed);r&&(this.prompt=r.onto?`climb`:`vault`)}checkFall(){let e=this.physics.position.y;this.physics.grounded||this.state===`mantle`||this.state===`vault`?this.lastGroundY=e:this.state!==`wallrun`&&this.state!==`zipline`&&(e<this.lastGroundY-X.killFall||e<this.level.streetY+2)&&(this.dead=!0,this.events.push({type:`fall`}))}};function gT(e,t,n){let r=Math.hypot(e.x,e.z);if(r>.5){let i=e.x/r,a=e.z/r;if(i*t.x+a*t.z<-.5){r=Math.max(0,r-X.airBrake*n),e.x=i*r,e.z=a*r;return}let[o,s]=_T(i,a,t.x,t.z,X.airTurnRate*n);e.x=o*r,e.z=s*r}let i=e.x*t.x+e.z*t.z;if(i<X.airControlSpeed){let a=Math.min(X.airAccel*n,X.airControlSpeed-i);e.x+=t.x*a,e.z+=t.z*a;let o=Math.max(r,X.airControlSpeed),s=Math.hypot(e.x,e.z);s>o&&(e.x*=o/s,e.z*=o/s)}}function _T(e,t,n,r,i){let a=v0(Math.atan2(e*r-t*n,e*n+t*r),-i,i),o=Math.cos(a),s=Math.sin(a);return[e*o-t*s,e*s+t*o]}var vT=.6,yT=class{level;world;controller;checkpoints;time=0;running=!1;finished=!1;falls=0;splits=[];best=null;respawnIn=0;events=[];constructor(e){this.level=e,this.world=new rT(e.solids),this.controller=new hT(this.world,e),this.checkpoints=new vb(e.checkpoints),this.restart()}get spawnYaw(){return this.checkpoints.current.yaw}get respawning(){return this.respawnIn>0}restart(){this.checkpoints.reset(),this.time=0,this.running=!1,this.finished=!1,this.falls=0,this.splits=[],this.respawnIn=0,this.controller.respawn(this.checkpoints.current.spawn),this.events=this.controller.drainEvents()}restartFromCheckpoint(){this.finished||(this.respawnIn=0,this.controller.respawn(this.checkpoints.current.spawn),this.events.push(...this.controller.drainEvents()))}step(e,t,n){this.finished||this.advance(e,t,n);let r=this.events;return this.events=[],r}advance(e,t,n){if(!this.running&&(e.moveForward!==0||e.moveStrafe!==0||e.jumpPressed)&&(this.running=!0),this.running&&(this.time+=n),this.respawnIn>0){this.respawnIn-=n,this.respawnIn<=0&&this.restartFromCheckpoint();return}this.controller.step(e,t,n);for(let e of this.controller.drainEvents())this.events.push(e),e.type===`fall`&&(this.falls+=1,this.respawnIn=vT);if(this.controller.dead)return;let r=this.controller.physics.grounded?this.checkpoints.update(this.controller.position):null;if(r){let e=this.splits.slice(0,r.index).reduce((e,t)=>t??e,0);this.splits[r.index]=this.time,this.events.push({type:`checkpoint`,index:r.index,name:r.name,time:this.time,split:this.time-e})}if(_b(this.level.finish,this.controller.position)){this.finished=!0,this.running=!1;let e=this.best===null||this.time<this.best;this.events.push({type:`finish`,time:this.time,best:this.best,isNewBest:e}),e&&(this.best=this.time)}}},bT=1/120,xT=.1,ST=new V(30,20,-150),CT=class{renderer;scene=new Ci;overlayScene=new Ci;camera=new ef(68,1,.05,2500);overlayCamera=new ef(68,1,.02,20);session;state=new tT;settings;input;view=new b3;environment;postfx;levelView;city;body=new g3;audio=new i2;hud;menu;accumulator=0;lastFrame=0;time=0;frameHandle=0;previous;pose;abort=new AbortController;constructor(e,t){this.settings=u0();let n=g5();this.session=new yT(n),this.session.best=f0(),this.previous=g0(this.session.controller.position),this.renderer=new r0({antialias:!0,powerPreference:`high-performance`}),e.appendChild(this.renderer.domElement),this.camera.rotation.order=`YXZ`,this.overlayCamera.rotation.order=`YXZ`,this.environment=new l6(this.renderer,this.scene),this.environment.addOverlayLights(this.overlayScene),this.levelView=new Ew(n),this.city=new d5(n),this.scene.add(this.levelView.group,this.city.group),this.overlayScene.add(this.body.root),this.postfx=new g6(this.renderer),this.hud=new ab(t),this.menu=new gb(t,this.settings,{onStart:()=>this.play(`new`),onResume:()=>this.play(`resume`),onRestartCheckpoint:()=>this.play(`checkpoint`),onRestartLevel:()=>this.play(`new`),onMainMenu:()=>this.openMainMenu(),onSettingsChange:e=>this.applySettings(e,!0),onUiSound:e=>this.audio.ui(e)}),this.input=new c2(this.renderer.domElement,{onLockChange:e=>this.onLockChange(e),onLockError:()=>this.onLockError(),onCommand:e=>this.onCommand(e)});let r=this.abort.signal;window.addEventListener(`resize`,()=>this.resize(),{signal:r}),window.addEventListener(`beforeunload`,e=>this.guardUnload(e),{signal:r}),window.addEventListener(`pointerdown`,()=>this.audio.unlock(),{signal:r}),window.addEventListener(`keydown`,()=>this.audio.unlock(),{signal:r}),document.addEventListener(`visibilitychange`,()=>{document.hidden&&this.state.mode===`playing`&&this.pause()},{signal:r}),this.view.reset(this.session.spawnYaw),this.pose=this.menuPose(),this.applySettings(this.settings,!1),this.resize(),this.menu.showMain(this.session.best)}start(){this.lastFrame=performance.now();let e=t=>{this.frameHandle=requestAnimationFrame(e);let n=v0((t-this.lastFrame)/1e3,0,xT);this.lastFrame=t,this.frame(n)};this.frameHandle=requestAnimationFrame(e)}dispose(){cancelAnimationFrame(this.frameHandle),this.abort.abort(),this.input.dispose(),this.hud.dispose(),this.menu.dispose(),this.audio.dispose(),this.body.dispose(),this.levelView.dispose(),this.city.dispose(),this.environment.dispose(),this.postfx.dispose(),this.renderer.dispose(),this.renderer.domElement.remove()}play(e){this.audio.unlock(),this.state.pending=e,this.input.requestLock()}onLockChange(e){if(e){let e=this.state.pending;if(!e)return;this.state.pending=null,e===`new`?this.beginRun():e===`checkpoint`&&this.restartCheckpoint(),this.state.to(`playing`),this.input.capturing=!0,this.accumulator=0,this.menu.hide(),this.hud.show(),document.activeElement?.blur?.()}else this.state.mode===`playing`&&this.pause()}onLockError(){this.menu.notice(`The browser did not capture the mouse. Click again to continue.`)}pause(){this.state.to(`paused`)&&(this.input.capturing=!1,this.input.releaseAll(),this.input.exitLock(),this.menu.showPause({time:this.session.time,sectionName:this.session.checkpoints.current.name}))}openMainMenu(){this.state.to(`menu`)&&(this.state.pending=null,this.input.capturing=!1,this.input.exitLock(),this.hud.hide(),this.hud.reset(),this.beginRun(),this.menu.showMain(this.session.best))}beginRun(){this.session.restart(),this.hud.reset(),this.view.reset(this.session.spawnYaw),this.previous=g0(this.session.controller.position)}restartCheckpoint(){this.session.restartFromCheckpoint(),this.view.reset(this.session.spawnYaw),this.previous=g0(this.session.controller.position)}onCommand(e){e===`fullscreen`?this.toggleFullscreen():this.state.mode!==`playing`||(e===`restart`?this.restartCheckpoint():e===`pause`&&this.pause())}toggleFullscreen(){let e=navigator.keyboard;document.fullscreenElement?(e?.unlock?.(),document.exitFullscreen().catch(()=>{})):document.documentElement.requestFullscreen?.().then(()=>e?.lock?.([`ControlLeft`,`ControlRight`,`KeyW`,`KeyC`,`Space`])).catch(()=>{})}guardUnload(e){(this.state.mode===`playing`||this.state.mode===`paused`)&&this.session.time>3&&e.preventDefault()}finish(e){e.isNewBest&&p0(e.time);let t=this.session.level.checkpoints,n=[],r=0;for(let i=0;i<t.length;i++){let a=i+1<t.length?this.session.splits[i+1]:e.time;a!==void 0&&(n.push({name:t[i].name,seconds:a-r}),r=a)}this.state.to(`finished`),this.input.capturing=!1,this.input.releaseAll(),this.input.exitLock(),this.hud.hide(),this.menu.showFinish({time:e.time,previousBest:e.best,best:e.isNewBest?e.time:e.best??e.time,isNewBest:e.isNewBest,falls:this.session.falls,splits:n})}applySettings(e,t){t&&d0(e);let n=e.effects===`high`;this.postfx.enabled=n,this.environment.setQuality(e.effects),this.audio.applySettings(e),this.resize()}resize(){let e=window.innerWidth,t=window.innerHeight,n=Math.min(window.devicePixelRatio||1,this.settings.effects===`high`?1.75:1);this.renderer.setPixelRatio(n),this.renderer.setSize(e,t),this.postfx.setSize(e,t,n);for(let n of[this.camera,this.overlayCamera])n.aspect=e/Math.max(1,t),n.updateProjectionMatrix()}frame(e){let t=this.state.mode===`playing`,n=this.state.mode===`paused`;if(n||(this.time+=e),t){let t=this.input.consumeMouse();for(this.view.look(t.dx,t.dy,this.settings.sensitivity),this.accumulator+=e;this.accumulator>=bT&&this.state.mode===`playing`;)this.accumulator-=bT,this.simulate(this.input.poll())}this.render(n?0:e,e)}simulate(e){this.previous=g0(this.session.controller.position);for(let t of this.session.step(e,this.view.yaw,bT))this.dispatch(t)}dispatch(e){this.audio.handleEvent(e),this.view.handleEvent(e),this.body.handleEvent(e),this.hud.handleEvent(e),e.type===`respawn`?(this.view.reset(this.session.spawnYaw),this.previous=g0(this.session.controller.position)):e.type===`finish`&&this.finish(e)}menuPose(){let e=.62+this.time*.018,t={x:30,y:16,z:-150},n=t.x+Math.sin(e)*150,r=t.z+Math.cos(e)*150,i=58+Math.sin(this.time*.07)*6,a=t.x-n,o=t.z-r;return{x:n,y:i,z:r,yaw:Math.atan2(-a,-o),pitch:Math.atan2(t.y-i,Math.hypot(a,o)),roll:0,fov:58}}render(e,t){let n=this.session.controller,r=this.state.mode===`menu`,i=n.position,a=Math.hypot(i.x-this.previous.x,i.y-this.previous.y,i.z-this.previous.z)>2,o=this.state.mode===`playing`&&!a?v0(this.accumulator/bT,0,1):1,s={x:b0(this.previous.x,i.x,o),y:b0(this.previous.y,i.y,o),z:b0(this.previous.z,i.z,o)},c=this.settings.cameraMotion===`reduced`;r?this.pose=this.menuPose():e>0&&(this.pose=this.view.update(e,{feet:s,height:n.physics.height,state:n.state,speed:n.speed,strafe:this.input.strafe,stridePhase:n.stridePhase,foot:n.foot,wallSide:n.wallSide,actionProgress:n.actionProgress,lowCeiling:!n.physics.isFree(i.x,i.y,i.z,X.standHeight),reduceMotion:c}));let l=this.pose;this.camera.position.set(l.x,l.y,l.z),this.camera.rotation.set(l.pitch,l.yaw,l.roll),Math.abs(this.camera.fov-l.fov)>.01&&(this.camera.fov=l.fov,this.camera.updateProjectionMatrix()),this.overlayCamera.position.copy(this.camera.position),this.overlayCamera.rotation.copy(this.camera.rotation),this.overlayCamera.fov!==this.camera.fov&&(this.overlayCamera.fov=this.camera.fov,this.overlayCamera.updateProjectionMatrix());let u=this.state.mode===`finished`;this.body.root.visible=!r&&!u,!r&&e>0&&this.body.update({pose:l,feet:s,state:n.state,speed:n.speed,verticalSpeed:n.velocity.y,stridePhase:n.stridePhase,foot:n.foot,wallSide:n.wallSide,actionProgress:n.actionProgress,dt:e,time:this.time,reduceMotion:c}),this.levelView.update(this.time,e,{checkpointIndex:this.session.checkpoints.index,finished:this.session.finished,riding:n.state===`zipline`,boarding:n.boarding}),this.city.update(this.time,e),this.environment.update(r?ST:this.camera.position);let d=n.state===`zipline`,f=r||u?0:v0(d?n.speed/X.zipMaxSpeed:(n.speed-X.walkSpeed)/(X.sprintSpeed+X.flowBonus-X.walkSpeed),0,1);this.postfx.render(this.scene,this.camera,this.overlayScene,this.overlayCamera,{speed:f,time:this.time,reduceMotion:c}),this.audio.update(t,{speed:r?0:n.speed,fallSpeed:r?0:Math.max(0,-n.velocity.y),state:n.state,paused:this.state.mode!==`playing`}),this.state.mode===`playing`&&this.updateHud(t)}updateHud(e){let t=this.session.controller,n=this.session.checkpoints.current,r=this.session.level.hints.find(e=>_b(e.volume,t.position));this.hud.update({time:this.session.time,running:this.session.running,speed:t.speed,flow:t.flow,state:t.state,sectionName:n.name,checkpointIndex:n.index,checkpointCount:this.session.level.checkpoints.length,prompt:t.prompt,hint:r?r.text:null,dropSafe:t.dropSafe,best:this.session.best},e)}debugApi(){let e=()=>({mode:this.state.mode,time:this.session.time,finished:this.session.finished,falls:this.session.falls,checkpoint:this.session.checkpoints.index,state:this.session.controller.state,speed:this.session.controller.speed,position:{...this.session.controller.position},yaw:this.view.yaw});return{snapshot:e,teleport:(t,n,r,i,a=0)=>(this.session.controller.respawn({x:t,y:n,z:r}),this.session.controller.drainEvents(),this.view.reset(i),this.view.pitch=a,this.previous=g0(this.session.controller.position),e()),advance:(t,n={},r)=>{let i=Math.round(t/bT);for(let e=0;e<i&&this.state.mode===`playing`;e++){let t=e===0;r!==void 0&&(this.view.yaw=r),this.simulate({...a2(),...n,jumpPressed:t&&(n.jumpPressed??!1),slidePressed:t&&(n.slidePressed??!1),usePressed:t&&(n.usePressed??!1)})}return this.accumulator=0,e()},renderInfo:()=>({...this.renderer.info.render,...this.renderer.info.memory})}}},wT=document.getElementById(`app`),TT=document.getElementById(`ui`);try{let e=new CT(wT,TT);e.start(),new URLSearchParams(window.location.search).has(`debug`)&&(window.vermilion=e.debugApi())}catch(e){console.error(e);let t=document.createElement(`p`);t.style.cssText=`position:fixed;inset:0;display:grid;place-content:center;margin:0;padding:2rem;font:16px system-ui;color:#fff;text-align:center`,t.textContent=`VERMILION LINE needs a desktop browser with WebGL 2. `+(e instanceof Error?e.message:``),document.body.appendChild(t)}