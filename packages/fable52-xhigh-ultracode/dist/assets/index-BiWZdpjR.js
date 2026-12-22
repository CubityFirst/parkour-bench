(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=Math.PI/180,t=180/Math.PI,n=100;function r(t){return t===void 0?void 0:t*e}var i=`debug`,a=1e3,o=1001,s=1002,c=1003,l=1004,u=1005,d=1006,f=1007,p=1008,m=1009,h=1010,g=1011,_=1012,v=1013,y=1014,b=1015,x=1016,S=1017,C=1018,w=1020,T=35902,E=35899,D=1021,O=1022,k=1023,A=1026,ee=1027,j=1028,te=1029,M=1030,ne=1031,re=1033,ie=33776,ae=33777,oe=33778,se=33779,ce=35840,le=35841,ue=35842,N=35843,de=36196,fe=37492,pe=37496,me=37488,he=37489,ge=37490,_e=37491,ve=37808,ye=37809,be=37810,xe=37811,Se=37812,Ce=37813,we=37814,Te=37815,Ee=37816,et=37817,tt=37818,nt=37819,rt=37820,it=37821,at=36492,ot=36494,st=36495,ct=36283,P=36284,lt=36285,ut=36286,dt=2300,F=2301,ft=2302,I=2303,pt=2400,mt=2401,ht=2402,gt=3200,_t=`srgb`,vt=`srgb-linear`,yt=`linear`,bt=`srgb`,xt=7680,St=35044,Ct=2e3;function wt(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function Tt(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function Et(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function en(){let e=Et(`canvas`);return e.style.display=`block`,e}var tn={};function nn(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function rn(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function L(...e){e=rn(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function R(...e){e=rn(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function an(...e){let t=e.join(` `);t in tn||(tn[t]=!0,L(...e))}function on(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var sn={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},cn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},ln=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),un=1234567,dn=Math.PI/180,fn=180/Math.PI;function pn(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(ln[e&255]+ln[e>>8&255]+ln[e>>16&255]+ln[e>>24&255]+`-`+ln[t&255]+ln[t>>8&255]+`-`+ln[t>>16&15|64]+ln[t>>24&255]+`-`+ln[n&63|128]+ln[n>>8&255]+`-`+ln[n>>16&255]+ln[n>>24&255]+ln[r&255]+ln[r>>8&255]+ln[r>>16&255]+ln[r>>24&255]).toLowerCase()}function z(e,t,n){return Math.max(t,Math.min(n,e))}function mn(e,t){return(e%t+t)%t}function hn(e,t,n){return(1-n)*e+n*t}function gn(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function _n(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function vn(e,t){if(t.constructor===Float32Array)return e;let n=_n(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function yn(e,t){if(t.constructor===Float32Array)return e;let n=_n(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var B={DEG2RAD:dn,RAD2DEG:fn,generateUUID:pn,clamp:z,euclideanModulo:mn,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:hn,damp:function(e,t,n,r){return hn(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(mn(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(un=e);let t=un+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*dn},radToDeg:function(e){return e*fn},isPowerOfTwo:function(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log(e)/Math.LN2)},floorPowerOfTwo:gn,setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:L(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:yn,denormalize:vn},V=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=z(this.x,e.x,t.x),this.y=z(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=z(this.x,e,t),this.y=z(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(z(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(z(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},bn=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:L(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(z(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},H=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Sn.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Sn.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=z(this.x,e.x,t.x),this.y=z(this.y,e.y,t.y),this.z=z(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=z(this.x,e,t),this.y=z(this.y,e,t),this.z=z(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(z(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return xn.copy(this).projectOnVector(e),this.sub(xn)}reflect(e){return this.sub(xn.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(z(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},xn=new H,Sn=new bn,U=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return an(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(Cn.makeScale(e,t)),this}rotate(e){return an(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(Cn.makeRotation(-e)),this}translate(e,t){return an(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(Cn.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Cn=new U,wn=new U().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Tn=new U().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),En=function(){let e={enabled:!0,workingColorSpace:vt,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=er(e.r),e.g=er(e.g),e.b=er(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=tr(e.r),e.g=tr(e.g),e.b=tr(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?yt:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[vt]:{primaries:t,whitePoint:r,transfer:yt,toXYZ:wn,fromXYZ:Tn,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:_t},outputColorSpaceConfig:{drawingBufferColorSpace:_t}},[_t]:{primaries:t,whitePoint:r,transfer:bt,toXYZ:wn,fromXYZ:Tn,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:_t}}}),e}();function er(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function tr(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var nr,rr=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{nr===void 0&&(nr=Et(`canvas`)),nr.width=e.width,nr.height=e.height;let t=nr.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=nr}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=Et(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=er(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(er(t[e]/255)*255):t[e]=er(t[e]);return{data:t,width:e.width,height:e.height}}return L(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},ir=0,ar=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:ir++}),this.uuid=pn(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(or(r[t].image)):e.push(or(r[t]))}else e=or(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function or(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?rr.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(L(`Texture: Unable to serialize Texture.`),{})}var sr=0,cr=new H,lr=class e extends cn{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=o,i=o,a=d,s=p,c=k,l=m,u=e.DEFAULT_ANISOTROPY,f=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:sr++}),this.uuid=pn(),this.name=``,this.source=new ar(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=s,this.anisotropy=u,this.format=c,this.internalFormat=null,this.type=l,this.offset=new V(0,0),this.repeat=new V(1,1),this.center=new V(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new U,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=f,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(cr).x}get height(){return this.source.getSize(cr).y}get depth(){return this.source.getSize(cr).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){L(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?L(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case a:e.x-=Math.floor(e.x);break;case o:e.x=e.x<0?0:1;break;case s:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case a:e.y-=Math.floor(e.y);break;case o:e.y=e.y<0?0:1;break;case s:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};lr.DEFAULT_IMAGE=null,lr.DEFAULT_MAPPING=300,lr.DEFAULT_ANISOTROPY=1;var ur=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=z(this.x,e.x,t.x),this.y=z(this.y,e.y,t.y),this.z=z(this.z,e.z,t.z),this.w=z(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=z(this.x,e,t),this.y=z(this.y,e,t),this.z=z(this.z,e,t),this.w=z(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(z(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},dr=class extends cn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:d,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new ur(0,0,e,t),this.scissorTest=!1,this.viewport=new ur(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new lr({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:d,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new ar(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},fr=class extends dr{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},pr=class extends lr{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=c,this.minFilter=c,this.wrapR=o,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},mr=class extends lr{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=c,this.minFilter=c,this.wrapR=o,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},hr=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/gr.setFromMatrixColumn(e,0).length(),i=1/gr.setFromMatrixColumn(e,1).length(),a=1/gr.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(vr,e,yr)}lookAt(e,t,n){let r=this.elements;return Sr.subVectors(e,t),Sr.lengthSq()===0&&(Sr.z=1),Sr.normalize(),br.crossVectors(n,Sr),br.lengthSq()===0&&(Math.abs(n.z)===1?Sr.x+=1e-4:Sr.z+=1e-4,Sr.normalize(),br.crossVectors(n,Sr)),br.normalize(),xr.crossVectors(Sr,br),r[0]=br.x,r[4]=xr.x,r[8]=Sr.x,r[1]=br.y,r[5]=xr.y,r[9]=Sr.y,r[2]=br.z,r[6]=xr.z,r[10]=Sr.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],ee=r[10],j=r[14],te=r[3],M=r[7],ne=r[11],re=r[15];return i[0]=a*x+o*T+s*k+c*te,i[4]=a*S+o*E+s*A+c*M,i[8]=a*C+o*D+s*ee+c*ne,i[12]=a*w+o*O+s*j+c*re,i[1]=l*x+u*T+d*k+f*te,i[5]=l*S+u*E+d*A+f*M,i[9]=l*C+u*D+d*ee+f*ne,i[13]=l*w+u*O+d*j+f*re,i[2]=p*x+m*T+h*k+g*te,i[6]=p*S+m*E+h*A+g*M,i[10]=p*C+m*D+h*ee+g*ne,i[14]=p*w+m*O+h*j+g*re,i[3]=_*x+v*T+y*k+b*te,i[7]=_*S+v*E+y*A+b*M,i[11]=_*C+v*D+y*ee+b*ne,i[15]=_*w+v*O+y*j+b*re,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=gr.set(r[0],r[1],r[2]).length(),o=gr.set(r[4],r[5],r[6]).length(),s=gr.set(r[8],r[9],r[10]).length();i<0&&(a=-a),_r.copy(this);let c=1/a,l=1/o,u=1/s;return _r.elements[0]*=c,_r.elements[1]*=c,_r.elements[2]*=c,_r.elements[4]*=l,_r.elements[5]*=l,_r.elements[6]*=l,_r.elements[8]*=u,_r.elements[9]*=u,_r.elements[10]*=u,t.setFromRotationMatrix(_r),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=Ct,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=Ct,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},gr=new H,_r=new hr,vr=new H(0,0,0),yr=new H(1,1,1),br=new H,xr=new H,Sr=new H,Cr=new hr,wr=new bn,Tr=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(z(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-z(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(z(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-z(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(z(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-z(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:L(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Cr.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Cr,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return wr.setFromEuler(this),this.setFromQuaternion(wr,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Tr.DEFAULT_ORDER=`XYZ`;var Er=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},ei=0,ti=new H,ni=new bn,ri=new hr,ii=new H,ai=new H,oi=new H,si=new bn,ci=new H(1,0,0),li=new H(0,1,0),ui=new H(0,0,1),di={type:`added`},fi={type:`removed`},pi={type:`childadded`,child:null},mi={type:`childremoved`,child:null},hi=class e extends cn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ei++}),this.uuid=pn(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new H,n=new Tr,r=new bn,i=new H(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new hr},normalMatrix:{value:new U}}),this.matrix=new hr,this.matrixWorld=new hr,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Er,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return ni.setFromAxisAngle(e,t),this.quaternion.multiply(ni),this}rotateOnWorldAxis(e,t){return ni.setFromAxisAngle(e,t),this.quaternion.premultiply(ni),this}rotateX(e){return this.rotateOnAxis(ci,e)}rotateY(e){return this.rotateOnAxis(li,e)}rotateZ(e){return this.rotateOnAxis(ui,e)}translateOnAxis(e,t){return ti.copy(e).applyQuaternion(this.quaternion),this.position.add(ti.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ci,e)}translateY(e){return this.translateOnAxis(li,e)}translateZ(e){return this.translateOnAxis(ui,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ri.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?ii.copy(e):ii.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),ai.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ri.lookAt(ai,ii,this.up):ri.lookAt(ii,ai,this.up),this.quaternion.setFromRotationMatrix(ri),r&&(ri.extractRotation(r.matrixWorld),ni.setFromRotationMatrix(ri),this.quaternion.premultiply(ni.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(R(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(di),pi.child=e,this.dispatchEvent(pi),pi.child=null):R(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(fi),mi.child=e,this.dispatchEvent(mi),mi.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ri.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ri.multiply(e.parent.matrixWorld)),e.applyMatrix4(ri),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(di),pi.child=e,this.dispatchEvent(pi),pi.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ai,e,oi),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ai,si,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};hi.DEFAULT_UP=new H(0,1,0),hi.DEFAULT_MATRIX_AUTO_UPDATE=!0,hi.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var gi=class extends hi{constructor(){super(),this.isGroup=!0,this.type=`Group`}},_i={type:`move`},vi=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new gi,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new gi,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new H,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new H),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new gi,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new H,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new H,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(_i)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new gi;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},yi={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},bi={h:0,s:0,l:0},xi={h:0,s:0,l:0};function Si(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var W=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=_t){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,En.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=En.workingColorSpace){return this.r=e,this.g=t,this.b=n,En.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=En.workingColorSpace){if(e=mn(e,1),t=z(t,0,1),n=z(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=Si(i,r,e+1/3),this.g=Si(i,r,e),this.b=Si(i,r,e-1/3)}return En.colorSpaceToWorking(this,r),this}setStyle(e,t=_t){function n(t){t!==void 0&&parseFloat(t)<1&&L(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:L(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);L(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=_t){let n=yi[e.toLowerCase()];return n===void 0?L(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=er(e.r),this.g=er(e.g),this.b=er(e.b),this}copyLinearToSRGB(e){return this.r=tr(e.r),this.g=tr(e.g),this.b=tr(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=_t){return En.workingToColorSpace(Ci.copy(this),e),Math.round(z(Ci.r*255,0,255))*65536+Math.round(z(Ci.g*255,0,255))*256+Math.round(z(Ci.b*255,0,255))}getHexString(e=_t){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=En.workingColorSpace){En.workingToColorSpace(Ci.copy(this),t);let n=Ci.r,r=Ci.g,i=Ci.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=En.workingColorSpace){return En.workingToColorSpace(Ci.copy(this),t),e.r=Ci.r,e.g=Ci.g,e.b=Ci.b,e}getStyle(e=_t){En.workingToColorSpace(Ci.copy(this),e);let t=Ci.r,n=Ci.g,r=Ci.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(bi),this.setHSL(bi.h+e,bi.s+t,bi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(bi),e.getHSL(xi);let n=hn(bi.h,xi.h,t),r=hn(bi.s,xi.s,t),i=hn(bi.l,xi.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ci=new W;W.NAMES=yi;var wi=class e{constructor(e,t=25e-5){this.isFogExp2=!0,this.name=``,this.color=new W(e),this.density=t}clone(){return new e(this.color,this.density)}toJSON(){return{type:`FogExp2`,name:this.name,color:this.color.getHex(),density:this.density}}},Ti=class extends hi{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Tr,this.environmentIntensity=1,this.environmentRotation=new Tr,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Ei=new H,ea=new H,ta=new H,na=new H,ra=new H,ia=new H,aa=new H,oa=new H,sa=new H,ca=new H,la=new ur,ua=new ur,da=new ur,fa=class e{constructor(e=new H,t=new H,n=new H){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),Ei.subVectors(e,t),r.cross(Ei);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){Ei.subVectors(r,t),ea.subVectors(n,t),ta.subVectors(e,t);let a=Ei.dot(Ei),o=Ei.dot(ea),s=Ei.dot(ta),c=ea.dot(ea),l=ea.dot(ta),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,na)!==null&&na.x>=0&&na.y>=0&&na.x+na.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,na)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,na.x),s.addScaledVector(a,na.y),s.addScaledVector(o,na.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return la.setScalar(0),ua.setScalar(0),da.setScalar(0),la.fromBufferAttribute(e,t),ua.fromBufferAttribute(e,n),da.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(la,i.x),a.addScaledVector(ua,i.y),a.addScaledVector(da,i.z),a}static isFrontFacing(e,t,n,r){return Ei.subVectors(n,t),ea.subVectors(e,t),Ei.cross(ea).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Ei.subVectors(this.c,this.b),ea.subVectors(this.a,this.b),Ei.cross(ea).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;ra.subVectors(r,n),ia.subVectors(i,n),oa.subVectors(e,n);let s=ra.dot(oa),c=ia.dot(oa);if(s<=0&&c<=0)return t.copy(n);sa.subVectors(e,r);let l=ra.dot(sa),u=ia.dot(sa);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(ra,a);ca.subVectors(e,i);let f=ra.dot(ca),p=ia.dot(ca);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(ia,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return aa.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(aa,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(ra,a).addScaledVector(ia,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},pa=class{constructor(e=new H(1/0,1/0,1/0),t=new H(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(ha.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(ha.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=ha.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,ha):ha.fromBufferAttribute(r,t),ha.applyMatrix4(e.matrixWorld),this.expandByPoint(ha);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),ga.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),ga.copy(e.boundingBox)),ga.applyMatrix4(e.matrixWorld),this.union(ga)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,ha),ha.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(Ca),wa.subVectors(this.max,Ca),_a.subVectors(e.a,Ca),va.subVectors(e.b,Ca),ya.subVectors(e.c,Ca),ba.subVectors(va,_a),xa.subVectors(ya,va),Sa.subVectors(_a,ya);let t=[0,-ba.z,ba.y,0,-xa.z,xa.y,0,-Sa.z,Sa.y,ba.z,0,-ba.x,xa.z,0,-xa.x,Sa.z,0,-Sa.x,-ba.y,ba.x,0,-xa.y,xa.x,0,-Sa.y,Sa.x,0];return!eo(t,_a,va,ya,wa)||(t=[1,0,0,0,1,0,0,0,1],!eo(t,_a,va,ya,wa))?!1:(Ta.crossVectors(ba,xa),t=[Ta.x,Ta.y,Ta.z],eo(t,_a,va,ya,wa))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,ha).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(ha).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(ma[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ma[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ma[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ma[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ma[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ma[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ma[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ma[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ma)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ma=[new H,new H,new H,new H,new H,new H,new H,new H],ha=new H,ga=new pa,_a=new H,va=new H,ya=new H,ba=new H,xa=new H,Sa=new H,Ca=new H,wa=new H,Ta=new H,Ea=new H;function eo(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){Ea.fromArray(e,a);let o=i.x*Math.abs(Ea.x)+i.y*Math.abs(Ea.y)+i.z*Math.abs(Ea.z),s=t.dot(Ea),c=n.dot(Ea),l=r.dot(Ea);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var to=new H,no=new V,ro=0,io=class extends cn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:ro++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=St,this.updateRanges=[],this.gpuType=b,this.version=0,this._normalizationScale=e===void 0?void 0:_n(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)no.fromBufferAttribute(this,t),no.applyMatrix3(e),this.setXY(t,no.x,no.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)to.fromBufferAttribute(this,t),to.applyMatrix3(e),this.setXYZ(t,to.x,to.y,to.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)to.fromBufferAttribute(this,t),to.applyMatrix4(e),this.setXYZ(t,to.x,to.y,to.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)to.fromBufferAttribute(this,t),to.applyNormalMatrix(e),this.setXYZ(t,to.x,to.y,to.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)to.fromBufferAttribute(this,t),to.transformDirection(e),this.setXYZ(t,to.x,to.y,to.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?vn(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?yn(e,this.array):Math.round(e*t)}},ao=class extends io{constructor(e,t,n){super(new Uint16Array(e),t,n)}},oo=class extends io{constructor(e,t,n){super(new Uint32Array(e),t,n)}},so=class extends io{constructor(e,t,n){super(new Float32Array(e),t,n)}},co=new pa,lo=new H,uo=new H,fo=class{constructor(e=new H,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?co.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;lo.subVectors(e,this.center);let t=lo.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(lo,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(uo.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(lo.copy(e.center).add(uo)),this.expandByPoint(lo.copy(e.center).sub(uo))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},po=0,mo=new hr,ho=new hi,go=new H,_o=new pa,vo=new pa,yo=new H,bo=class e extends cn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:po++}),this.uuid=pn(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(wt(e)?oo:ao)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new U().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return mo.makeRotationFromQuaternion(e),this.applyMatrix4(mo),this}rotateX(e){return mo.makeRotationX(e),this.applyMatrix4(mo),this}rotateY(e){return mo.makeRotationY(e),this.applyMatrix4(mo),this}rotateZ(e){return mo.makeRotationZ(e),this.applyMatrix4(mo),this}translate(e,t,n){return mo.makeTranslation(e,t,n),this.applyMatrix4(mo),this}scale(e,t,n){return mo.makeScale(e,t,n),this.applyMatrix4(mo),this}lookAt(e){return ho.lookAt(e),ho.updateMatrix(),this.applyMatrix4(ho.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(go).negate(),this.translate(go.x,go.y,go.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new so(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&L(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new pa);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)R(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new H(-1/0,-1/0,-1/0),new H(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];_o.setFromBufferAttribute(n),this.morphTargetsRelative?(yo.addVectors(this.boundingBox.min,_o.min),this.boundingBox.expandByPoint(yo),yo.addVectors(this.boundingBox.max,_o.max),this.boundingBox.expandByPoint(yo)):(this.boundingBox.expandByPoint(_o.min),this.boundingBox.expandByPoint(_o.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&R(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new fo);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)R(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new H,1/0);else if(e){let n=this.boundingSphere.center;if(_o.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];vo.setFromBufferAttribute(n),this.morphTargetsRelative?(yo.addVectors(_o.min,vo.min),_o.expandByPoint(yo),yo.addVectors(_o.max,vo.max),_o.expandByPoint(yo)):(_o.expandByPoint(vo.min),_o.expandByPoint(vo.max))}_o.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)yo.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(yo));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)yo.fromBufferAttribute(a,t),o&&(go.fromBufferAttribute(e,t),yo.add(go)),r=Math.max(r,n.distanceToSquared(yo))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&R(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){R(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new io(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new H,s[e]=new H;let l=new H,u=new H,d=new H,f=new V,p=new V,m=new V,h=new H,g=new H;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new H,b=new H,x=new H,S=new H;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new io(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new H,i=new H,a=new H,o=new H,s=new H,c=new H,l=new H,u=new H;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)yo.fromBufferAttribute(e,t),yo.normalize(),e.setXYZ(t,yo.x,yo.y,yo.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new io(a,r,i)}if(this.index===null)return L(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},xo=new H,So=new H,Co=new U,wo=class{constructor(e=new H(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=xo.subVectors(n,t).cross(So.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(xo),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||Co.getNormalMatrix(e),r=this.coplanarPoint(xo).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},To=0,Eo=class extends cn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:To++}),this.uuid=pn(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new W(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=xt,this.stencilZFail=xt,this.stencilZPass=xt,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){L(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?L(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new W().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new wo().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new V().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new V().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},es=new H,ts=new H,ns=new H,rs=new H,is=class{constructor(e=new H,t=new H(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,es)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=es.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(es.copy(this.origin).addScaledVector(this.direction,t),es.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){ts.copy(e).add(t).multiplyScalar(.5),ns.copy(t).sub(e).normalize(),rs.copy(this.origin).sub(ts);let i=e.distanceTo(t)*.5,a=-this.direction.dot(ns),o=rs.dot(this.direction),s=-rs.dot(ns),c=rs.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(ts).addScaledVector(ns,d),f}intersectSphere(e,t){if(e.radius<0)return null;es.subVectors(e.center,this.origin);let n=es.dot(this.direction),r=es.dot(es)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,es)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,ee,j,te;if(y>=b&&y>=x?(w=s,D=u,A=p,te=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,ee=_,j=v):(S=l,C=c,T=f,E=d,O=h,k=m,ee=v,j=_)):b>=x?(w=c,D=d,A=m,te=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,ee=v,j=g):(S=s,C=l,T=u,E=f,O=p,k=h,ee=g,j=v)):(w=l,D=f,A=h,te=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,ee=g,j=_):(S=c,C=s,T=d,E=u,O=m,k=p,ee=_,j=g)),w===0)return null;let M=S/w,ne=C/w,re=1/w,ie=T-M*D,ae=E-ne*D,oe=O-M*A,se=k-ne*A,ce=ee-M*te,le=j-ne*te,ue=ce*se-le*oe,N=ie*le-ae*ce,de=oe*ae-se*ie;if(r){if(ue<0||N<0||de<0)return null}else if((ue<0||N<0||de<0)&&(ue>0||N>0||de>0))return null;let fe=ue+N+de;if(fe===0)return null;let pe=re*(ue*D+N*A+de*te);return(fe>0?pe<0:pe>0)?null:this.at(pe/fe,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},as=class extends Eo{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new W(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Tr,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},os=new hr,ss=new is,cs=new fo,ls=new H,us=new H,ds=new H,fs=new H,ps=new H,ms=new H,hs=new H,gs=new H,_s=class extends hi{constructor(e=new bo,t=new as){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){ms.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(ps.fromBufferAttribute(s,e),a?ms.addScaledVector(ps,r):ms.addScaledVector(ps.sub(t),r))}t.add(ms)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),cs.copy(n.boundingSphere),cs.applyMatrix4(i),ss.copy(e.ray).recast(e.near),cs.containsPoint(ss.origin)===!1&&(ss.intersectSphere(cs,ls)===null||ss.origin.distanceToSquared(ls)>(e.far-e.near)**2)||(os.copy(i).invert(),ss.copy(e.ray).applyMatrix4(os),(n.boundingBox===null||ss.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,ss)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=ys(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=ys(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=ys(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=ys(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function vs(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;gs.copy(s),gs.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(gs);return c<n.near||c>n.far?null:{distance:c,point:gs.clone(),object:e}}function ys(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,us),e.getVertexPosition(c,ds),e.getVertexPosition(l,fs);let u=vs(e,t,n,r,us,ds,fs,hs);if(u){let e=new H;fa.getBarycoord(hs,us,ds,fs,e),i&&(u.uv=fa.getInterpolatedAttribute(i,s,c,l,e,new V)),a&&(u.uv1=fa.getInterpolatedAttribute(a,s,c,l,e,new V)),o&&(u.normal=fa.getInterpolatedAttribute(o,s,c,l,e,new H),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new H,materialIndex:0};fa.getNormal(us,ds,fs,t.normal),u.face=t,u.barycoord=e}return u}var bs=class extends lr{constructor(e=null,t=1,n=1,r,i,a,o,s,l=c,u=c,d,f){super(null,a,o,s,l,u,r,i,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},xs=class extends io{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},Ss=new hr,Cs=new hr,ws=[],Ts=new pa,Es=new hr,ec=new _s,tc=new fo,nc=class extends _s{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new xs(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,Es)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new pa),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Ss),Ts.copy(e.boundingBox).applyMatrix4(Ss),this.boundingBox.union(Ts)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new fo),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Ss),tc.copy(e.boundingSphere).applyMatrix4(Ss),this.boundingSphere.union(tc)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(ec.geometry=this.geometry,ec.material=this.material,ec.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),tc.copy(this.boundingSphere),tc.applyMatrix4(n),e.ray.intersectsSphere(tc)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,Ss),Cs.multiplyMatrices(n,Ss),ec.matrixWorld=Cs,ec.raycast(e,ws);for(let e=0,n=ws.length;e<n;e++){let n=ws[e];n.instanceId=i,n.object=this,t.push(n)}ws.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new xs(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new bs(new Float32Array(r*this.count),r,this.count,j,b));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},rc=new fo,ic=new V(.5,.5),ac=new H,oc=class{constructor(e=new wo,t=new wo,n=new wo,r=new wo,i=new wo,a=new wo){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Ct,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),rc.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),rc.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(rc)}intersectsSprite(e){return rc.center.set(0,0,0),rc.radius=.7071067811865476+ic.distanceTo(e.center),rc.applyMatrix4(e.matrixWorld),this.intersectsSphere(rc)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(ac.x=r.normal.x>0?e.max.x:e.min.x,ac.y=r.normal.y>0?e.max.y:e.min.y,ac.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(ac)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},sc=new hr,cc=class e{constructor(){this.coordinateSystem=Ct,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];sc.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new oc),n[e].setFromProjectionMatrix(sc,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new oc),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},lc=class extends lr{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},uc=class extends lr{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},dc=class extends lr{constructor(e,t,n=y,r,i,a,o=c,s=c,l,u=A,d=1){if(u!==1026&&u!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:d},r,i,a,o,s,u,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new ar(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},fc=class extends dc{constructor(e,t=y,n=301,r,i,a=c,o=c,s,l=A){let u={width:e,height:e,depth:1},d=[u,u,u,u,u,u];super(e,e,t,n,r,i,a,o,s,l),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},pc=class extends lr{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},mc=class e extends bo{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new so(c,3)),this.setAttribute(`normal`,new so(l,3)),this.setAttribute(`uv`,new so(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new H;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},hc=class e extends bo{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new H,_=new H,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new so(u,3)),this.setAttribute(`normal`,new so(d,3)),this.setAttribute(`uv`,new so(f,2));function _(n){let i=p,a=new V,m=new H,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},gc=class e extends hc{constructor(e=1,t=1,n=32,r=1,i=!1,a=0,o=Math.PI*2){super(0,e,t,n,r,i,a,o),this.type=`ConeGeometry`,this.parameters={radius:e,height:t,radialSegments:n,heightSegments:r,openEnded:i,thetaStart:a,thetaLength:o}}static fromJSON(t){return new e(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},_c=class e extends bo{constructor(e=[],t=[],n=1,r=0){super(),this.type=`PolyhedronGeometry`,this.parameters={vertices:e,indices:t,radius:n,detail:r};let i=[],a=[];(function(e){let n=new H,r=new H,i=new H;for(let a=0;a<t.length;a+=3)l(t[a+0],n),l(t[a+1],r),l(t[a+2],i),o(n,r,i,e)})(r),function(e){let t=new H;for(let n=0;n<i.length;n+=3)t.x=i[n+0],t.y=i[n+1],t.z=i[n+2],t.normalize().multiplyScalar(e),i[n+0]=t.x,i[n+1]=t.y,i[n+2]=t.z}(n),function(){let e=new H;for(let t=0;t<i.length;t+=3){e.x=i[t+0],e.y=i[t+1],e.z=i[t+2];let n=f(e)/2/Math.PI+.5,r=p(e)/Math.PI+.5;a.push(n,1-r)}u(),s()}(),this.setAttribute(`position`,new so(i,3)),this.setAttribute(`normal`,new so(i.slice(),3)),this.setAttribute(`uv`,new so(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function o(e,t,n,r){let i=r+1,a=[];for(let r=0;r<=i;r++){a[r]=[];let o=e.clone().lerp(n,r/i),s=t.clone().lerp(n,r/i),c=i-r;for(let e=0;e<=c;e++)e===0&&r===i?a[r][e]=o:a[r][e]=o.clone().lerp(s,e/c)}for(let e=0;e<i;e++)for(let t=0;t<2*(i-e)-1;t++){let n=Math.floor(t/2);t%2==0?(c(a[e][n+1]),c(a[e+1][n]),c(a[e][n])):(c(a[e][n+1]),c(a[e+1][n+1]),c(a[e+1][n]))}}function s(){for(let e=0;e<a.length;e+=6){let t=a[e+0],n=a[e+2],r=a[e+4];Math.max(t,n,r)>.9&&Math.min(t,n,r)<.1&&(t<.2&&(a[e+0]+=1),n<.2&&(a[e+2]+=1),r<.2&&(a[e+4]+=1))}}function c(e){i.push(e.x,e.y,e.z)}function l(t,n){let r=t*3;n.x=e[r+0],n.y=e[r+1],n.z=e[r+2]}function u(){let e=new H,t=new H,n=new H,r=new H,o=new V,s=new V,c=new V;for(let l=0,u=0;l<i.length;l+=9,u+=6){e.set(i[l+0],i[l+1],i[l+2]),t.set(i[l+3],i[l+4],i[l+5]),n.set(i[l+6],i[l+7],i[l+8]),o.set(a[u+0],a[u+1]),s.set(a[u+2],a[u+3]),c.set(a[u+4],a[u+5]),r.copy(e).add(t).add(n).divideScalar(3);let p=f(r);d(o,u+0,e,p),d(s,u+2,t,p),d(c,u+4,n,p)}}function d(e,t,n,r){r<0&&e.x===1&&(a[t]=e.x-1),n.x===0&&n.z===0&&(a[t]=r/2/Math.PI+.5)}function f(e){return Math.atan2(e.z,-e.x)}function p(e){return Math.atan2(-e.y,Math.sqrt(e.x*e.x+e.z*e.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.vertices,t.indices,t.radius,t.detail)}},vc=class e extends _c{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,r=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1];super(r,[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type=`IcosahedronGeometry`,this.parameters={radius:e,detail:t}}static fromJSON(t){return new e(t.radius,t.detail)}},yc=class e extends bo{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new so(p,3)),this.setAttribute(`normal`,new so(m,3)),this.setAttribute(`uv`,new so(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}};function bc(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(Sc(i))i.isRenderTargetTexture?(L(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(Sc(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function xc(e){let t={};for(let n=0;n<e.length;n++){let r=bc(e[n]);for(let e in r)t[e]=r[e]}return t}function Sc(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function Cc(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function wc(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:En.workingColorSpace}var Tc={clone:bc,merge:xc},Ec=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,el=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,tl=class extends Eo{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Ec,this.fragmentShader=el,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=bc(e.uniforms),this.uniformsGroups=Cc(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new W().setHex(r.value);break;case`v2`:this.uniforms[n].value=new V().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new H().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new ur().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new U().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new hr().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},nl=class extends tl{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},rl=class extends Eo{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new W(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new W(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new V(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Tr,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},il=class extends Eo{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type=`MeshLambertMaterial`,this.color=new W(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new W(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new V(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Tr,this.combine=0,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},al=class extends Eo{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=gt,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},ol=class extends Eo{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function sl(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function cl(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var ll=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},ul=class extends ll{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:pt,endingEnd:pt}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case mt:i=e,o=2*t-n;break;case ht:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case mt:a=e,s=2*n-t;break;case ht:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},dl=class extends ll{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},fl=class extends ll{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},pl=class extends ll{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=gl(n,t,g,y,r);i[p]=ml(x,o,_,b,m)}return i}};function ml(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function hl(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function gl(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=ml(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=hl(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var _l=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=sl(t,this.TimeBufferType),this.values=sl(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:sl(e.times,Array),values:sl(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),cl(e.settings)&&(n.settings={inTangents:sl(e.settings.inTangents,Array),outTangents:sl(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new fl(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new dl(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new ul(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new pl(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case dt:t=this.InterpolantFactoryMethodDiscrete;break;case F:t=this.InterpolantFactoryMethodLinear;break;case ft:t=this.InterpolantFactoryMethodSmooth;break;case I:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return L(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return dt;case this.InterpolantFactoryMethodLinear:return F;case this.InterpolantFactoryMethodSmooth:return ft;case this.InterpolantFactoryMethodBezier:return I}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;cl(this.settings)&&(vl(this.settings.inTangents,e),vl(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;cl(this.settings)&&(yl(this.settings.inTangents,e),yl(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(R(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(R(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){R(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){R(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&Tt(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){R(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===ft,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,cl(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function vl(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function yl(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}_l.prototype.ValueTypeName=``,_l.prototype.TimeBufferType=Float32Array,_l.prototype.ValueBufferType=Float32Array,_l.prototype.DefaultInterpolation=F;var bl=class extends _l{constructor(e,t,n){super(e,t,n)}};bl.prototype.ValueTypeName=`bool`,bl.prototype.ValueBufferType=Array,bl.prototype.DefaultInterpolation=dt,bl.prototype.InterpolantFactoryMethodLinear=void 0,bl.prototype.InterpolantFactoryMethodSmooth=void 0;var xl=class extends _l{constructor(e,t,n,r){super(e,t,n,r)}};xl.prototype.ValueTypeName=`color`;var Sl=class extends _l{constructor(e,t,n,r){super(e,t,n,r)}};Sl.prototype.ValueTypeName=`number`;var Cl=class extends ll{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)bn.slerpFlat(i,0,a,c-o,a,c,s);return i}},wl=class extends _l{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new Cl(this.times,this.values,this.getValueSize(),e)}};wl.prototype.ValueTypeName=`quaternion`,wl.prototype.InterpolantFactoryMethodSmooth=void 0;var Tl=class extends _l{constructor(e,t,n){super(e,t,n)}};Tl.prototype.ValueTypeName=`string`,Tl.prototype.ValueBufferType=Array,Tl.prototype.DefaultInterpolation=dt,Tl.prototype.InterpolantFactoryMethodLinear=void 0,Tl.prototype.InterpolantFactoryMethodSmooth=void 0;var El=class extends _l{constructor(e,t,n,r){super(e,t,n,r)}};El.prototype.ValueTypeName=`vector`;var eu=class extends hi{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new W(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},tu=class extends eu{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(hi.DEFAULT_UP),this.updateMatrix(),this.groundColor=new W(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},nu=new hr,ru=new H,iu=new H,au=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new V(512,512),this.mapType=m,this.map=null,this.mapPass=null,this.matrix=new hr,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new oc,this._frameExtents=new V(1,1),this._viewportCount=1,this._viewports=[new ur(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;ru.setFromMatrixPosition(e.matrixWorld),t.position.copy(ru),iu.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(iu),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){nu.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(nu,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(nu)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},ou=new H,su=new bn,cu=new H,lu=class extends hi{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new hr,this.projectionMatrix=new hr,this.projectionMatrixInverse=new hr,this.coordinateSystem=Ct,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(ou,su,cu),cu.x===1&&cu.y===1&&cu.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ou,su,cu.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(ou,su,cu),cu.x===1&&cu.y===1&&cu.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ou,su,cu.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},uu=new H,du=new V,fu=new V,pu=class extends lu{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=fn*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(dn*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return fn*2*Math.atan(Math.tan(dn*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){uu.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(uu.x,uu.y).multiplyScalar(-e/uu.z),uu.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(uu.x,uu.y).multiplyScalar(-e/uu.z)}getViewSize(e,t){return this.getViewBounds(e,du,fu),t.subVectors(fu,du)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(dn*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},mu=class extends lu{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},hu=class extends au{constructor(){super(new mu(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},gu=class extends eu{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(hi.DEFAULT_UP),this.updateMatrix(),this.target=new hi,this.shadow=new hu}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},_u=-90,vu=1,yu=class extends hi{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new pu(_u,vu,e,t);r.layers=this.layers,this.add(r);let i=new pu(_u,vu,e,t);i.layers=this.layers,this.add(i);let a=new pu(_u,vu,e,t);a.layers=this.layers,this.add(a);let o=new pu(_u,vu,e,t);o.layers=this.layers,this.add(o);let s=new pu(_u,vu,e,t);s.layers=this.layers,this.add(s);let c=new pu(_u,vu,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},bu=class extends pu{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},xu=RegExp(`[\\[\\]\\.:\\/]`,`g`),Su=`[^\\[\\]\\.:\\/]`,Cu=`((?:WC+[\\/:])*)`.replace(`WC`,Su),wu=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,Su),Tu=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,Su),Eu=RegExp(`^`+Cu+`([^\\[\\]:\\/]+)?`+wu+Tu+`$`),ed=[`material`,`materials`,`bones`,`map`],td=class{constructor(e,t,n){let r=n||nd.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},nd=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(xu,``)}static parseTrackName(e){let t=Eu.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);ed.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){L(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){R(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){R(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){R(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){R(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){R(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){R(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){R(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){R(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){R(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){R(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};nd.Composite=td,nd.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},nd.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},nd.prototype.GetterByBindingType=[nd.prototype._getValue_direct,nd.prototype._getValue_array,nd.prototype._getValue_arrayElement,nd.prototype._getValue_toArray],nd.prototype.SetterByBindingTypeAndVersioning=[[nd.prototype._setValue_direct,nd.prototype._setValue_direct_setNeedsUpdate,nd.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[nd.prototype._setValue_array,nd.prototype._setValue_array_setNeedsUpdate,nd.prototype._setValue_array_setMatrixWorldNeedsUpdate],[nd.prototype._setValue_arrayElement,nd.prototype._setValue_arrayElement_setNeedsUpdate,nd.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[nd.prototype._setValue_fromArray,nd.prototype._setValue_fromArray_setNeedsUpdate,nd.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}};function rd(e,t,n,r){let i=id(r);switch(n){case D:return e*t;case j:case te:return e*t/i.components*i.byteLength;case M:case ne:return e*t*2/i.components*i.byteLength;case O:return e*t*3/i.components*i.byteLength;case k:case re:return e*t*4/i.components*i.byteLength;case ie:case ae:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case oe:case se:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case le:case N:return Math.max(e,16)*Math.max(t,8)/4;case ce:case ue:return Math.max(e,8)*Math.max(t,8)/2;case de:case fe:case me:case he:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case pe:case ge:case _e:case ve:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case ye:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case be:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case xe:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case Se:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case Ce:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case we:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case Te:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case Ee:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case et:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case tt:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case nt:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case rt:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case it:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case at:case ot:case st:return Math.ceil(e/4)*Math.ceil(t/4)*16;case ct:case P:return Math.ceil(e/4)*Math.ceil(t/4)*8;case lt:case ut:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function id(e){switch(e){case m:case h:return{byteLength:1,components:1};case _:case g:case x:return{byteLength:2,components:1};case S:case C:return{byteLength:2,components:4};case y:case v:case b:return{byteLength:4,components:1};case T:case E:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?L(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);function ad(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function od(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}}}var G={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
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
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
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
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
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
		return vec3( texture2D( gradientMap, coord ).r );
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
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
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
#endif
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
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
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
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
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
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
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
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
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
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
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
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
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
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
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
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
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
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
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
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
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
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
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
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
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
			float depth = textureCube( shadowMap, bd3D ).r;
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
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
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
}`},K={common:{diffuse:{value:new W(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new U},alphaMap:{value:null},alphaMapTransform:{value:new U},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new U}},envmap:{envMap:{value:null},envMapRotation:{value:new U},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new U}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new U}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new U},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new U},normalScale:{value:new V(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new U},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new U}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new U}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new U}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new W(0xffffff)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new W(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new U},alphaTest:{value:0},uvTransform:{value:new U}},sprite:{diffuse:{value:new W(0xffffff)},opacity:{value:1},center:{value:new V(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new U},alphaMap:{value:null},alphaMapTransform:{value:new U},alphaTest:{value:0}}},sd={basic:{uniforms:xc([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.fog]),vertexShader:G.meshbasic_vert,fragmentShader:G.meshbasic_frag},lambert:{uniforms:xc([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.fog,K.lights,{emissive:{value:new W(0)},envMapIntensity:{value:1}}]),vertexShader:G.meshlambert_vert,fragmentShader:G.meshlambert_frag},phong:{uniforms:xc([K.common,K.specularmap,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.fog,K.lights,{emissive:{value:new W(0)},specular:{value:new W(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:G.meshphong_vert,fragmentShader:G.meshphong_frag},standard:{uniforms:xc([K.common,K.envmap,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.roughnessmap,K.metalnessmap,K.fog,K.lights,{emissive:{value:new W(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:G.meshphysical_vert,fragmentShader:G.meshphysical_frag},toon:{uniforms:xc([K.common,K.aomap,K.lightmap,K.emissivemap,K.bumpmap,K.normalmap,K.displacementmap,K.gradientmap,K.fog,K.lights,{emissive:{value:new W(0)}}]),vertexShader:G.meshtoon_vert,fragmentShader:G.meshtoon_frag},matcap:{uniforms:xc([K.common,K.bumpmap,K.normalmap,K.displacementmap,K.fog,{matcap:{value:null}}]),vertexShader:G.meshmatcap_vert,fragmentShader:G.meshmatcap_frag},points:{uniforms:xc([K.points,K.fog]),vertexShader:G.points_vert,fragmentShader:G.points_frag},dashed:{uniforms:xc([K.common,K.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:G.linedashed_vert,fragmentShader:G.linedashed_frag},depth:{uniforms:xc([K.common,K.displacementmap]),vertexShader:G.depth_vert,fragmentShader:G.depth_frag},normal:{uniforms:xc([K.common,K.bumpmap,K.normalmap,K.displacementmap,{opacity:{value:1}}]),vertexShader:G.meshnormal_vert,fragmentShader:G.meshnormal_frag},sprite:{uniforms:xc([K.sprite,K.fog]),vertexShader:G.sprite_vert,fragmentShader:G.sprite_frag},background:{uniforms:{uvTransform:{value:new U},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:G.background_vert,fragmentShader:G.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new U}},vertexShader:G.backgroundCube_vert,fragmentShader:G.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:G.cube_vert,fragmentShader:G.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:G.equirect_vert,fragmentShader:G.equirect_frag},distance:{uniforms:xc([K.common,K.displacementmap,{referencePosition:{value:new H},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:G.distance_vert,fragmentShader:G.distance_frag},shadow:{uniforms:xc([K.lights,K.fog,{color:{value:new W(0)},opacity:{value:1}}]),vertexShader:G.shadow_vert,fragmentShader:G.shadow_frag}};sd.physical={uniforms:xc([sd.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new U},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new U},clearcoatNormalScale:{value:new V(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new U},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new U},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new U},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new U},sheen:{value:0},sheenColor:{value:new W(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new U},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new U},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new U},transmissionSamplerSize:{value:new V},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new U},attenuationDistance:{value:0},attenuationColor:{value:new W(0)},specularColor:{value:new W(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new U},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new U},anisotropyVector:{value:new V},anisotropyMap:{value:null},anisotropyMapTransform:{value:new U}}]),vertexShader:G.meshphysical_vert,fragmentShader:G.meshphysical_frag};var cd={r:0,b:0,g:0},ld=new hr,ud=new U;ud.set(-1,0,0,0,1,0,0,0,1);function dd(e,t,n,r,i,a){let o=new W(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t,r){t.getRGB(cd,wc(e)),n.buffers.color.setClear(cd.r,cd.g,cd.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,m(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,m(o,s)},render:function(t){let r=!1,i=p(t);i===null?m(o,s):i&&i.isColor&&(m(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new _s(new mc(1,1,1),new tl({name:`BackgroundCubeMaterial`,uniforms:bc(sd.backgroundCube.uniforms),vertexShader:sd.backgroundCube.vertexShader,fragmentShader:sd.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(ld.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(ud),l.material.toneMapped=En.getTransfer(i.colorSpace)!==bt,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new _s(new yc(2,2),new tl({name:`BackgroundMaterial`,uniforms:bc(sd.background.uniforms),vertexShader:sd.background.vertexShader,fragmentShader:sd.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=En.getTransfer(i.colorSpace)!==bt,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}}}function fd(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=u(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,l=s[c];l===void 0&&(l={},s[c]=l);let d=l[i.id];d===void 0&&(d={},l[i.id]=d);let f=d[o];return f===void 0&&(f=u(e.createVertexArray()),d[o]=f),f}function u(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function d(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function f(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function p(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function m(e){h(e,0)}function h(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function g(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function _(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function v(n,r,i,a){p();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}g()}function y(){b(),o=!0,a!==i&&(a=i,s(a.object))}function b(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,r,i,c,u){let p=!1,m=l(n,c,i,r);a!==m&&(a=m,s(a.object)),(p=d(n,c,i,u))&&f(n,c,i,u),u!==null&&t.update(u,e.ELEMENT_ARRAY_BUFFER),(p||o)&&(o=!1,v(n,r,i,c),u!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(u).buffer))},reset:y,resetDefaultState:b,dispose:function(){y();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:p,enableAttribute:m,disableUnusedAttributes:g}}function pd(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function md(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(L(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&L(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&L(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function hd(e){let t=this,n=null,r=0,i=!1,a=!1,o=new wo,s=new U,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var gd=class extends fr{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new lc(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new mc(5,5,5),i=new tl({name:`CubemapFromEquirect`,uniforms:bc(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new _s(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=d),new yu(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},_d=256,vd=3,yd=20,bd=256,xd=16,Sd=3,Cd=new H,wd=new W,Td=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new yu(1,10,null),this._boxMesh=new _s(new mc(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Cd}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(wd));let h=new yu(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=of(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=af(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(_d,gn(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?_d:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=Ed(e,!1,!1),n=Math.log2(e)-vd;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Ed(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=of()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=af()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=tf(),this._integrationMaterial=nf());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/xd);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-Sd)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(bd*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=rf());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function Ed(e,t,n){return new gd(e,{minFilter:p,generateMipmaps:t,type:x,colorSpace:vt,depthBuffer:n})}function ef(e,t,n){return new tl({name:e,uniforms:t,vertexShader:G.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function tf(){return ef(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${bd}u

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
	`)}function nf(){return ef(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:xd}},`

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
	`)}function rf(){return ef(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${yd}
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
	`)}function af(){return ef(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function of(){return ef(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function sf(e){let t=new WeakMap,n=new WeakMap,r=null;function i(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return o(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new gd(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,c),o(i.texture,n.mapping)}return null}}}return n}function a(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new Td(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||o&&c&&s(c)?(r===null&&(r=new Td(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,l),i.texture):null}}}return t}function o(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function s(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function c(e){let n=e.target;n.removeEventListener(`dispose`,c);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function l(e){let t=e.target;t.removeEventListener(`dispose`,l);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(e,t=!1){return e==null?null:t?a(e):i(e)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function cf(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&an(`WebGLRenderer: `+e+` extension not supported.`),t}}}function lf(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?oo:ao)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function uf(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function df(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:R(`WebGLInfo: Unknown draw mode:`,r)}}}}function ff(e,t,n){let r=new WeakMap,i=new ur;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new pr(h,p,m,u);g.type=b,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new V(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function pf(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var mf={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function hf(e,t,n,r,i,a){let o=new fr(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new bo;u.setAttribute(`position`,new so([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new so([0,2,0,0,2,0],2));let d=new nl({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new _s(u,d),p=new mu(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new fr(t,n,{type:x,depthBuffer:!1,stencilBuffer:!1}),c=new fr(t,n,{type:x,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new dc(t,n),a===!0&&(l.format=ee,l.type=w)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},En.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=mf[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var gf=new lr,_f=new dc(1,1),vf=new fc(1),yf=new pr,bf=new mr,xf=new lc,Sf=[],Cf=[],wf=new Float32Array(16),Tf=new Float32Array(9),Ef=new Float32Array(4);function ep(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=Sf[i];if(a===void 0&&(a=new Float32Array(i),Sf[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function tp(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function np(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function rp(e,t){let n=Cf[t];n===void 0&&(n=new Int32Array(t),Cf[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function ip(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function ap(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(tp(n,t))return;e.uniform2fv(this.addr,t),np(n,t)}}function op(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(tp(n,t))return;e.uniform3fv(this.addr,t),np(n,t)}}function sp(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(tp(n,t))return;e.uniform4fv(this.addr,t),np(n,t)}}function cp(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(tp(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),np(n,t)}else{if(tp(n,r))return;Ef.set(r),e.uniformMatrix2fv(this.addr,!1,Ef),np(n,r)}}function lp(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(tp(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),np(n,t)}else{if(tp(n,r))return;Tf.set(r),e.uniformMatrix3fv(this.addr,!1,Tf),np(n,r)}}function up(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(tp(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),np(n,t)}else{if(tp(n,r))return;wf.set(r),e.uniformMatrix4fv(this.addr,!1,wf),np(n,r)}}function dp(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function fp(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(tp(n,t))return;e.uniform2iv(this.addr,t),np(n,t)}}function pp(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(tp(n,t))return;e.uniform3iv(this.addr,t),np(n,t)}}function mp(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(tp(n,t))return;e.uniform4iv(this.addr,t),np(n,t)}}function hp(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function gp(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(tp(n,t))return;e.uniform2uiv(this.addr,t),np(n,t)}}function _p(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(tp(n,t))return;e.uniform3uiv(this.addr,t),np(n,t)}}function vp(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(tp(n,t))return;e.uniform4uiv(this.addr,t),np(n,t)}}function yp(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function bp(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?yp(_f):gf,n.setTexture2D(t||a,i)}function xp(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||bf,i)}function Sp(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?yp(vf):xf,n.setTextureCube(t||a,i)}function Cp(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||yf,i)}function wp(e){switch(e){case 5126:return ip;case 35664:return ap;case 35665:return op;case 35666:return sp;case 35674:return cp;case 35675:return lp;case 35676:return up;case 5124:case 35670:return dp;case 35667:case 35671:return fp;case 35668:case 35672:return pp;case 35669:case 35673:return mp;case 5125:return hp;case 36294:return gp;case 36295:return _p;case 36296:return vp;case 35678:case 36198:case 36298:case 36306:case 35682:return bp;case 35679:case 36299:case 36307:return xp;case 35680:case 36300:case 36308:case 36293:return Sp;case 36289:case 36303:case 36311:case 36292:return Cp}}function Tp(e,t){e.uniform1fv(this.addr,t)}function Ep(e,t){let n=ep(t,this.size,2);e.uniform2fv(this.addr,n)}function em(e,t){let n=ep(t,this.size,3);e.uniform3fv(this.addr,n)}function tm(e,t){let n=ep(t,this.size,4);e.uniform4fv(this.addr,n)}function nm(e,t){let n=ep(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function rm(e,t){let n=ep(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function im(e,t){let n=ep(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function am(e,t){e.uniform1iv(this.addr,t)}function om(e,t){e.uniform2iv(this.addr,t)}function sm(e,t){e.uniform3iv(this.addr,t)}function cm(e,t){e.uniform4iv(this.addr,t)}function lm(e,t){e.uniform1uiv(this.addr,t)}function um(e,t){e.uniform2uiv(this.addr,t)}function dm(e,t){e.uniform3uiv(this.addr,t)}function fm(e,t){e.uniform4uiv(this.addr,t)}function pm(e,t,n){let r=this.cache,i=t.length,a=rp(n,i),o;tp(r,a)||(e.uniform1iv(this.addr,a),np(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?yp(_f):gf;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function mm(e,t,n){let r=this.cache,i=t.length,a=rp(n,i);tp(r,a)||(e.uniform1iv(this.addr,a),np(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||bf,a[e])}function hm(e,t,n){let r=this.cache,i=t.length,a=rp(n,i),o;tp(r,a)||(e.uniform1iv(this.addr,a),np(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?yp(vf):xf;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function gm(e,t,n){let r=this.cache,i=t.length,a=rp(n,i);tp(r,a)||(e.uniform1iv(this.addr,a),np(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||yf,a[e])}function _m(e){switch(e){case 5126:return Tp;case 35664:return Ep;case 35665:return em;case 35666:return tm;case 35674:return nm;case 35675:return rm;case 35676:return im;case 5124:case 35670:return am;case 35667:case 35671:return om;case 35668:case 35672:return sm;case 35669:case 35673:return cm;case 5125:return lm;case 36294:return um;case 36295:return dm;case 36296:return fm;case 35678:case 36198:case 36298:case 36306:case 35682:return pm;case 35679:case 36299:case 36307:return mm;case 35680:case 36300:case 36308:case 36293:return hm;case 36289:case 36303:case 36311:case 36292:return gm}}var vm=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=wp(t.type)}},ym=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=_m(t.type)}},bm=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},xm=/(\w+)(\])?(\[|\.)?/g;function Sm(e,t){e.seq.push(t),e.map[t.id]=t}function Cm(e,t,n){let r=e.name,i=r.length;for(xm.lastIndex=0;;){let a=xm.exec(r),o=xm.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Sm(n,l===void 0?new vm(s,e,t):new ym(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new bm(s),Sm(n,e)),n=e}}}var wm=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);Cm(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function Tm(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var Em=37297,eh=0;function th(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var nh=new U;function rh(e){En._getMatrix(nh,En.workingColorSpace,e);let t=`mat3( ${nh.elements.map(e=>e.toFixed(4))} )`;switch(En.getTransfer(e)){case yt:return[t,`LinearTransferOETF`];case bt:return[t,`sRGBTransferOETF`];default:return L(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function ih(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+th(e.getShaderSource(t),r)}return i}var ah={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},oh=new H;function sh(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function ch(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function lh(e){return e!==``}function uh(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function dh(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var fh=/^[ \t]*#include +<([\w\d./]+)>/gm;function ph(e){return e.replace(fh,mh)}function mh(e,t){let n=G[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return ph(n)}var hh=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function gh(e){return e.replace(hh,_h)}function _h(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function vh(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var yh={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},bh={302:`ENVMAP_MODE_REFRACTION`},xh={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function Sh(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return yh[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:bh[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:xh[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(lh).join(`
`),p=sh(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(lh).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(lh).join(`
`)).length>0&&(g+=`
`)):(h=[vh(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(lh).join(`
`),g=[vh(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:G.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=ah[t];return n===void 0?(L(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,G.colorspace_pars_fragment,function(e,t){let n=rh(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(En.getLuminanceCoefficients(oh),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${oh.x.toFixed(4)}, ${oh.y.toFixed(4)}, ${oh.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(lh).join(`
`)),o=ph(o),o=uh(o,n),o=dh(o,n),s=ph(s),s=uh(s,n),s=dh(s,n),o=gh(o),s=gh(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=Tm(i,i.VERTEX_SHADER,v),x=Tm(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=ih(i,b,`vertex`),n=ih(i,x,`fragment`);R(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):L(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new wm(i,m),w=ch(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,Em)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=eh++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var Ch=0,wh=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Th(e),t.set(e,n)),n}},Th=class{constructor(e){this.id=Ch++,this.code=e,this.usedTimes=0}};function Eh(e,t,n,r,i,a){let o=new Er,s=new wh,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function h(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&L(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=sd[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let ee=e.getRenderTarget(),j=e.state.buffers.depth.getReversed(),te=m.isInstancedMesh===!0,M=m.isBatchedMesh===!0,ne=!!i.map,re=!!i.matcap,ie=!!x,ae=ie&&x.isPMREMTexture===!0,oe=!!i.aoMap,se=!!i.lightMap,ce=!!i.bumpMap&&i.wireframe===!1,le=!!i.normalMap,ue=!!i.displacementMap,N=!!i.emissiveMap,de=!!i.metalnessMap,fe=!!i.roughnessMap,pe=i.anisotropy>0,me=i.clearcoat>0,he=i.diffuseRoughness>0,ge=i.dispersion>0,_e=i.retroreflectivity>0,ve=i.iridescence>0,ye=i.sheen>0,be=i.transmission>0,xe=pe&&!!i.anisotropyMap,Se=me&&!!i.clearcoatMap,Ce=me&&!!i.clearcoatNormalMap,we=me&&!!i.clearcoatRoughnessMap,Te=he&&!!i.diffuseRoughnessMap,Ee=ve&&!!i.iridescenceMap,et=ve&&!!i.iridescenceThicknessMap,tt=ye&&!!i.sheenColorMap,nt=ye&&!!i.sheenRoughnessMap,rt=!!i.specularMap,it=!!i.specularColorMap,at=!!i.specularIntensityMap,ot=be&&!!i.transmissionMap,st=be&&!!i.thicknessMap,ct=!!i.gradientMap,P=!!i.alphaMap,lt=i.alphaTest>0,ut=!!i.alphaHash,dt=!!i.extensions,F=0;i.toneMapped&&(ee===null||ee.isXRRenderTarget===!0)&&(F=e.toneMapping);let ft=ae?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,I={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:M,batchingColor:M&&m._colorsTexture!==null,instancing:te,instancingColor:te&&m.instanceColor!==null,instancingMorph:te&&m.morphTexture!==null,outputColorSpace:ee===null?e.outputColorSpace:ee.isXRRenderTarget===!0?ee.texture.colorSpace:En.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ne,matcap:re,envMap:ie,envMapMode:ie&&x.mapping,envMapPMREM:ae,envMapMaxLod:ae?ft.length-1:null,envMapSize:ae?ft[0].width:null,aoMap:oe,lightMap:se,bumpMap:ce,normalMap:le,displacementMap:ue,emissiveMap:N,normalMapObjectSpace:le&&i.normalMapType===1,normalMapTangentSpace:le&&i.normalMapType===0,packedNormalMap:le&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:de,roughnessMap:fe,anisotropy:pe,anisotropyMap:xe,clearcoat:me,clearcoatMap:Se,clearcoatNormalMap:Ce,clearcoatRoughnessMap:we,diffuseRoughness:he,diffuseRoughnessMap:Te,dispersion:ge,retroreflection:_e,iridescence:ve,iridescenceMap:Ee,iridescenceThicknessMap:et,sheen:ye,sheenColorMap:tt,sheenRoughnessMap:nt,specularMap:rt,specularColorMap:it,specularIntensityMap:at,transmission:be,transmissionMap:ot,thicknessMap:st,gradientMap:ct,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:P,alphaTest:lt,alphaHash:ut,combine:i.combine,mapUv:ne&&p(i.map.channel),aoMapUv:oe&&p(i.aoMap.channel),lightMapUv:se&&p(i.lightMap.channel),bumpMapUv:ce&&p(i.bumpMap.channel),normalMapUv:le&&p(i.normalMap.channel),displacementMapUv:ue&&p(i.displacementMap.channel),emissiveMapUv:N&&p(i.emissiveMap.channel),metalnessMapUv:de&&p(i.metalnessMap.channel),roughnessMapUv:fe&&p(i.roughnessMap.channel),anisotropyMapUv:xe&&p(i.anisotropyMap.channel),clearcoatMapUv:Se&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Ce&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:we&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Te&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Ee&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:et&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:tt&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:nt&&p(i.sheenRoughnessMap.channel),specularMapUv:rt&&p(i.specularMap.channel),specularColorMapUv:it&&p(i.specularColorMap.channel),specularIntensityMapUv:at&&p(i.specularIntensityMap.channel),transmissionMapUv:ot&&p(i.transmissionMap.channel),thicknessMapUv:st&&p(i.thicknessMap.channel),alphaMapUv:P&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(le||pe),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(ne||P),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&le===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:j,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:F,decodeVideoTexture:ne&&i.map.isVideoTexture===!0&&En.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:N&&i.emissiveMap.isVideoTexture===!0&&En.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:dt&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(dt&&i.extensions.multiDraw===!0||M)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return I.vertexUv1s=c.has(1),I.vertexUv2s=c.has(2),I.vertexUv3s=c.has(3),c.clear(),I},getProgramCacheKey:function(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(m(n,t),h(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=sd[t];n=Tc.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new Sh(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function eg(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function tg(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function ng(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function rg(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||tg),r.length>1&&r.sort(t||ng),i.length>1&&i.sort(t||ng)}}}function ig(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new rg,e.set(t,[i])):n>=r.length?(i=new rg,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function ag(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new H,color:new W};break;case`SpotLight`:n={position:new H,direction:new H,color:new W,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new H,color:new W,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new H,skyColor:new W,groundColor:new W};break;case`RectAreaLight`:n={color:new W,position:new H,halfWidth:new H,halfHeight:new H}}return e[t.id]=n,n}}}function og(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new V};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new V,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var sg=0;function cg(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function lg(e){let t=new ag,n=og(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new H);let i=new H,a=new hr,o=new hr;return{setup:function(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(cg);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=K.LTC_FLOAT_1,r.rectAreaLTC2=K.LTC_FLOAT_2):(r.rectAreaLTC1=K.LTC_HALF_1,r.rectAreaLTC2=K.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=sg++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function ug(e){let t=new lg(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function dg(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new ug(e),t.set(n,[a])):r>=i.length?(a=new ug(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var fg=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,pg=`uniform sampler2D shadow_pass;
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
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,mg=[new H(1,0,0),new H(-1,0,0),new H(0,1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1)],hg=[new H(0,-1,0),new H(0,-1,0),new H(0,0,1),new H(0,0,-1),new H(0,-1,0),new H(0,-1,0)],gg=new hr,_g=new H,vg=new H;function yg(e,t,n){let r=new oc,i=new V,a=new V,o=new ur,s=new al,l=new ol,u={},f=n.maxTextureSize,p={0:1,1:0,2:2},m=new tl({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new V},radius:{value:4}},vertexShader:fg,fragmentShader:pg}),h=m.clone();h.defines.HORIZONTAL_PASS=1;let g=new bo;g.setAttribute(`position`,new io(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new _s(g,m),v=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let S=this.type;this.render=function(t,n,s){if(v.enabled===!1||v.autoUpdate===!1&&v.needsUpdate===!1||t.length===0)return;this.type===2&&(L(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let l=e.getRenderTarget(),u=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),m=e.state;m.setBlending(0),m.buffers.depth.getReversed()===!0?m.buffers.color.setClear(0,0,0,0):m.buffers.color.setClear(1,1,1,1),m.buffers.depth.setTest(!0),m.setScissorTest(!1);let h=S!==this.type;h&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let l=0,u=t.length;l<u;l++){let u=t[l],p=u.shadow;if(p===void 0){L(`WebGLShadowMap:`,u,`has no shadow.`);continue}if(p.autoUpdate===!1&&p.needsUpdate===!1)continue;i.copy(p.mapSize);let g=p.getFrameExtents();i.multiply(g),a.copy(p.mapSize),(i.x>f||i.y>f)&&(i.x>f&&(a.x=Math.floor(f/g.x),i.x=a.x*g.x,p.mapSize.x=a.x),i.y>f&&(a.y=Math.floor(f/g.y),i.y=a.y*g.y,p.mapSize.y=a.y));let _=e.state.buffers.depth.getReversed();if(p.camera._reversedDepth=_,p.map===null||h===!0){if(p.map!==null&&(p.map.depthTexture!==null&&(p.map.depthTexture.dispose(),p.map.depthTexture=null),p.map.dispose()),this.type===3){if(u.isPointLight){L(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}p.map=new fr(i.x,i.y,{format:M,type:x,minFilter:d,magFilter:d,generateMipmaps:!1}),p.map.texture.name=u.name+`.shadowMap`,p.map.depthTexture=new dc(i.x,i.y,b),p.map.depthTexture.name=u.name+`.shadowMapDepth`,p.map.depthTexture.format=A,p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=c,p.map.depthTexture.magFilter=c}else u.isPointLight?(p.map=new gd(i.x),p.map.depthTexture=new fc(i.x,y)):(p.map=new fr(i.x,i.y),p.map.depthTexture=new dc(i.x,i.y,y)),p.map.depthTexture.name=u.name+`.shadowMap`,p.map.depthTexture.format=A,this.type===1?(p.map.depthTexture.compareFunction=_?518:515,p.map.depthTexture.minFilter=d,p.map.depthTexture.magFilter=d):(p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=c,p.map.depthTexture.magFilter=c);p.camera.updateProjectionMatrix()}p.map.isWebGLCubeRenderTarget!==!0&&(p.map.width!==i.x||p.map.height!==i.y)&&p.map.setSize(i.x,i.y);let v=p.map.isWebGLCubeRenderTarget?6:p.getViewportCount();u.isPointLight!==!0&&p.updateMatrices(u,s);let S=p.camera.layers.mask&0xfffffffe?p.camera.layers:s.layers;for(let t=0;t<v;t++){let i=p.getCamera(t);if(u.isPointLight){let e=p.camera,n=p.matrix,r=u.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),_g.setFromMatrixPosition(u.matrixWorld),e.position.copy(_g),vg.copy(e.position),vg.add(mg[t]),e.up.copy(hg[t]),e.lookAt(vg),e.updateMatrixWorld(),n.makeTranslation(-_g.x,-_g.y,-_g.z),gg.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),p._frustum.setFromProjectionMatrix(gg,e.coordinateSystem,e.reversedDepth)}if(p.map.isWebGLCubeRenderTarget)e.setRenderTarget(p.map,t),e.clear();else{t===0&&(e.setRenderTarget(p.map),e.clear());let n=p.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),m.viewport(o)}r=p.getFrustum(t),T(n,s,i,u,S,this.type)}p.isPointLightShadow!==!0&&this.type===3&&C(p,s),p.needsUpdate=!1}S=this.type,v.needsUpdate=!1,e.setRenderTarget(l,u,p)};function C(n,r){let a=t.update(_);m.defines.VSM_SAMPLES!==n.blurSamples&&(m.defines.VSM_SAMPLES=n.blurSamples,h.defines.VSM_SAMPLES=n.blurSamples,m.needsUpdate=!0,h.needsUpdate=!0),n.mapPass===null?n.mapPass=new fr(i.x,i.y,{format:M,type:x}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),m.uniforms.shadow_pass.value=n.map.depthTexture,m.uniforms.resolution.value.set(n.map.width,n.map.height),m.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,m,_,null),h.uniforms.shadow_pass.value=n.mapPass.texture,h.uniforms.resolution.value.set(n.map.width,n.map.height),h.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,h,_,null)}function w(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?l:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=u[e];r===void 0&&(r={},u[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,E)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?p[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function T(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=w(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=w(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)T(l[e],i,a,o,s,c)}function E(e){e.target.removeEventListener(`dispose`,E);for(let t in u){let n=u[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function bg(e,t){let n=new function(){let t=!1,n=new ur,r=null,i=new ur(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ce(e.DEPTH_TEST):le(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=sn[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ce(e.STENCIL_TEST):le(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new W(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,ee=0,j=e.getParameter(e.VERSION);j.indexOf(`WebGL`)===-1?j.indexOf(`OpenGL ES`)!==-1&&(ee=parseFloat(/^OpenGL ES (\d)/.exec(j)[1]),A=ee>=2):(ee=parseFloat(/^WebGL (\d)/.exec(j)[1]),A=ee>=1);let te=null,M={},ne=e.getParameter(e.SCISSOR_BOX),re=e.getParameter(e.VIEWPORT),ie=new ur().fromArray(ne),ae=new ur().fromArray(re);function oe(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let se={};se[e.TEXTURE_2D]=oe(e.TEXTURE_2D,e.TEXTURE_2D,1),se[e.TEXTURE_CUBE_MAP]=oe(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),se[e.TEXTURE_2D_ARRAY]=oe(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),se[e.TEXTURE_3D]=oe(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),ce(e.DEPTH_TEST),r.setFunc(3),fe(!1),pe(1),ce(e.CULL_FACE),de(0);function ce(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function le(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let ue={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ue[103]=e.MIN,ue[104]=e.MAX;let N={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function de(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(le(e.BLEND),p=!1);else if(p===!1&&(ce(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:R(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:R(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:R(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:R(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(ue[n],ue[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(N[r],N[i],N[o],N[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function fe(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function pe(t){t===0?le(e.CULL_FACE):(ce(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function me(t,n,i){t?(ce(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):le(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:ce,disable:le,bindFramebuffer:function(t,n){return l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,t===e.DRAW_FRAMEBUFFER&&(l[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(l[e.DRAW_FRAMEBUFFER]=n),!0)},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:de,setMaterial:function(t,a){t.side===2?le(e.CULL_FACE):ce(e.CULL_FACE);let o=t.side===1;a&&(o=!o),fe(o),t.blending===1&&t.transparent===!1?de(0):de(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),me(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ce(e.SAMPLE_ALPHA_TO_COVERAGE):le(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:fe,setCullFace:pe,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:me,setScissorTest:function(t){t?ce(e.SCISSOR_TEST):le(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),te!==t&&(e.activeTexture(t),te=t)},bindTexture:function(t,n,r){r===void 0&&(r=te===null?e.TEXTURE0+k-1:te);let i=M[r];i===void 0&&(i={type:void 0,texture:void 0},M[r]=i),(i.type!==t||i.texture!==n)&&(te!==r&&(e.activeTexture(r),te=r),e.bindTexture(t,n||se[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=M[te];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},scissor:function(t){ie.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ie.copy(t))},viewport:function(t){ae.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ae.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},te=null,M={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new W(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,ie.set(0,0,e.canvas.width,e.canvas.height),ae.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function xg(e,t,n,r,i,m,h){let g=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,_=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),v=new V,y=new WeakMap,b=new Set,x,S=new WeakMap,C=new Set,w=new FinalizationRegistry(e=>C.delete(e)),T=!1;try{T=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function E(e,t){return T?new OffscreenCanvas(e,t):Et(`canvas`)}function D(e,t,n){let r=1,i=it(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);x===void 0&&(x=E(n,a));let o=t?E(n,a):x;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),L(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&L(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function O(e){return e.generateMipmaps}function k(t){e.generateMipmap(t)}function A(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function j(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];L(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&((c=t.get(`EXT_texture_norm16`))||L(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?yt:En.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function te(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,L(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function M(e,t){return O(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function ne(e){let t=new WeakRef(e);r.get(e).__ref=t,C.add(t),w.register(e,t,t)}function re(e){let t=r.get(e).__ref;t!==void 0&&(C.delete(t),w.unregister(t))}function ie(e){oe(e.target)}function ae(e){se(e.target)}function oe(e){e.removeEventListener(`dispose`,ie),re(e),ce(e),e.isVideoTexture&&y.delete(e),e.isHTMLTexture&&b.delete(e)}function se(e){e.removeEventListener(`dispose`,ae),re(e),ue(e)}function ce(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=S.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&le(e),Object.keys(i).length===0&&S.delete(n)}r.remove(e)}function le(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=S.get(i);delete a[n.__cacheKey],h.memory.textures--}function ue(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&oe(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),h.memory.textures--),r.remove(a[t])}r.remove(t)}let N=0;function de(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function fe(t,i){let a=r.get(t);if(t.isVideoTexture&&function(e){let t=h.render.frame;y.get(e)!==t&&(y.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)L(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)L(`WebGLRenderer: Texture marked for update but image is incomplete`);else{xe(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function pe(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?Se(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let me={[a]:e.REPEAT,[o]:e.CLAMP_TO_EDGE,[s]:e.MIRRORED_REPEAT},he={[c]:e.NEAREST,[l]:e.NEAREST_MIPMAP_NEAREST,[u]:e.NEAREST_MIPMAP_LINEAR,[d]:e.LINEAR,[f]:e.LINEAR_MIPMAP_NEAREST,[p]:e.LINEAR_MIPMAP_LINEAR},ge={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function _e(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&L(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,me[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,me[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,me[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,he[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,he[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,ge[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function ve(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,ie),ne(n));let i=n.source,a=S.get(i);a===void 0&&(a={},S.set(i,a));let o=de(n);if(o!==t.__cacheKey){a[o]===void 0&&(a[o]={texture:e.createTexture(),usedTimes:0},h.memory.textures++,r=!0),a[o].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&le(n)),t.__cacheKey=o,t.__webglTexture=a[o].texture}return r}function ye(e,t,n){return Math.floor(Math.floor(e/n)/t)}function be(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=ye(n.start,r.width,4),c=ye(t.start,r.width,4);n.start<=i+1&&a===c&&ye(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function xe(t,a,o){let s=e.TEXTURE_2D;(a.isDataArrayTexture||a.isCompressedArrayTexture)&&(s=e.TEXTURE_2D_ARRAY),a.isData3DTexture&&(s=e.TEXTURE_3D);let c=ve(t,a),l=a.source;n.bindTexture(s,t.__webglTexture,e.TEXTURE0+o);let u=r.get(l);if(l.version!==u.__version||c===!0){if(n.activeTexture(e.TEXTURE0+o),!(typeof ImageBitmap<`u`&&a.image instanceof ImageBitmap)){let t=En.getPrimaries(En.workingColorSpace),r=a.colorSpace===``?null:En.getPrimaries(a.colorSpace),i=a.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,a.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,a.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,a.unpackAlignment);let t=D(a.image,!1,i.maxTextureSize);t=rt(a,t);let r=m.convert(a.format,a.colorSpace),d=m.convert(a.type),f=j(a.internalFormat,r,d,a.normalized,a.colorSpace,a.isVideoTexture);_e(s,a);let p,h=a.mipmaps,g=a.isVideoTexture!==!0,_=u.__version===void 0||c===!0,v=l.dataReady,y=M(a,t);if(a.isDepthTexture)f=te(a.format===ee,a.type),_&&(g?n.texStorage2D(e.TEXTURE_2D,1,f,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,f,t.width,t.height,0,r,d,null));else if(a.isDataTexture){if(h.length>0){g&&_&&n.texStorage2D(e.TEXTURE_2D,y,f,h[0].width,h[0].height);for(let t=0,i=h.length;t<i;t++)p=h[t],g?v&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,p.width,p.height,r,d,p.data):n.texImage2D(e.TEXTURE_2D,t,f,p.width,p.height,0,r,d,p.data);a.generateMipmaps=!1}else g?(_&&n.texStorage2D(e.TEXTURE_2D,y,f,t.width,t.height),v&&be(a,t,r,d)):n.texImage2D(e.TEXTURE_2D,0,f,t.width,t.height,0,r,d,t.data)}else if(a.isCompressedTexture){if(a.isCompressedArrayTexture){g&&_&&n.texStorage3D(e.TEXTURE_2D_ARRAY,y,f,h[0].width,h[0].height,t.depth);for(let i=0,o=h.length;i<o;i++)if(p=h[i],a.format!==1023){if(r!==null){if(g){if(v){if(a.layerUpdates.size>0){let t=rd(p.width,p.height,a.format,a.type);for(let o of a.layerUpdates){let a=p.data.subarray(o*t/p.data.BYTES_PER_ELEMENT,(o+1)*t/p.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,o,p.width,p.height,1,r,a)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,p.width,p.height,t.depth,r,p.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,f,p.width,p.height,t.depth,0,p.data,0,0)}else L(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else g?v&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,p.width,p.height,t.depth,r,d,p.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,f,p.width,p.height,t.depth,0,r,d,p.data);a.layerUpdates.size>0&&a.clearLayerUpdates()}else{g&&_&&n.texStorage2D(e.TEXTURE_2D,y,f,h[0].width,h[0].height);for(let t=0,i=h.length;t<i;t++)p=h[t],a.format===1023?g?v&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,p.width,p.height,r,d,p.data):n.texImage2D(e.TEXTURE_2D,t,f,p.width,p.height,0,r,d,p.data):r===null?L(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):g?v&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,p.width,p.height,r,p.data):n.compressedTexImage2D(e.TEXTURE_2D,t,f,p.width,p.height,0,p.data)}}else if(a.isDataArrayTexture){if(g){if(_&&n.texStorage3D(e.TEXTURE_2D_ARRAY,y,f,t.width,t.height,t.depth),v){if(a.layerUpdates.size>0){let i=rd(t.width,t.height,a.format,a.type);for(let o of a.layerUpdates){let a=t.data.subarray(o*i/t.data.BYTES_PER_ELEMENT,(o+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,o,t.width,t.height,1,r,d,a)}a.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,d,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,f,t.width,t.height,t.depth,0,r,d,t.data)}else if(a.isData3DTexture)g?(_&&n.texStorage3D(e.TEXTURE_3D,y,f,t.width,t.height,t.depth),v&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,d,t.data)):n.texImage3D(e.TEXTURE_3D,0,f,t.width,t.height,t.depth,0,r,d,t.data);else if(a.isFramebufferTexture){if(_){if(g)n.texStorage2D(e.TEXTURE_2D,y,f,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<y;t++)n.texImage2D(e.TEXTURE_2D,t,f,i,a,0,r,d,null),i>>=1,a>>=1}}}else if(a.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),b.add(a),n.onpaint=e=>{let t=e.changedElements;for(let e of b)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(h.length>0){if(g&&_){let t=it(h[0]);n.texStorage2D(e.TEXTURE_2D,y,f,t.width,t.height)}for(let t=0,i=h.length;t<i;t++)p=h[t],g?v&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,d,p):n.texImage2D(e.TEXTURE_2D,t,f,r,d,p);a.generateMipmaps=!1}else if(g){if(_){let r=it(t);n.texStorage2D(e.TEXTURE_2D,y,f,r.width,r.height)}v&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,d,t)}else n.texImage2D(e.TEXTURE_2D,0,f,r,d,t);O(a)&&a.mipmapsAutoUpdate===!0&&k(s),u.__version=l.version,a.onUpdate&&a.onUpdate(a)}t.__version=a.version}function Se(t,a,o){if(a.image.length!==6)return;let s=ve(t,a),c=a.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+o);let l=r.get(c);if(c.version!==l.__version||s===!0){n.activeTexture(e.TEXTURE0+o);let t=En.getPrimaries(En.workingColorSpace),r=a.colorSpace===``?null:En.getPrimaries(a.colorSpace),u=a.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,a.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,a.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,a.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,u);let d=a.isCompressedTexture||a.image[0].isCompressedTexture,f=a.image[0]&&a.image[0].isDataTexture,p=[];for(let e=0;e<6;e++)!d&&!f?p[e]=D(a.image[e],!0,i.maxCubemapSize):p[e]=f?a.image[e].image:a.image[e],p[e]=rt(a,p[e]);let h=p[0],g=m.convert(a.format,a.colorSpace),_=m.convert(a.type),v=j(a.internalFormat,g,_,a.normalized,a.colorSpace),y=a.isVideoTexture!==!0,b=l.__version===void 0||s===!0,x=c.dataReady,S=M(a,h),C;if(_e(e.TEXTURE_CUBE_MAP,a),a.isDepthTexture){if(v=te(a.format===ee,a.type),b){if(y)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(d){y&&b&&n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,h.width,h.height);for(let t=0;t<6;t++){C=p[t].mipmaps;for(let r=0;r<C.length;r++){let i=C[r];a.format===1023?y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,g,_,i.data):g===null?L(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?x&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,i.data)}}}else{if(C=a.mipmaps,y&&b){C.length>0&&S++;let t=it(p[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,t.width,t.height)}for(let t=0;t<6;t++)if(f){y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,p[t].width,p[t].height,g,_,p[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,p[t].width,p[t].height,0,g,_,p[t].data);for(let r=0;r<C.length;r++){let i=C[r].image[t].image;y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,i.width,i.height,0,g,_,i.data)}}else{y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,p[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,p[t]);for(let r=0;r<C.length;r++){let i=C[r];y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,g,_,i.image[t])}}}O(a)&&a.mipmapsAutoUpdate===!0&&k(e.TEXTURE_CUBE_MAP),l.__version=c.version,a.onUpdate&&a.onUpdate(a)}t.__version=a.version}function Ce(t,i,a,o,s,c){let l=m.convert(a.format,a.colorSpace),u=m.convert(a.type),d=j(a.internalFormat,l,u,a.normalized,a.colorSpace),f=r.get(i),p=r.get(a);if(p.__renderTarget=i,!f.__hasExternalTextures){let t=Math.max(1,i.width>>c),r=Math.max(1,i.height>>c);s===e.TEXTURE_3D||s===e.TEXTURE_2D_ARRAY?n.texImage3D(s,c,d,t,r,i.depth,0,l,u,null):n.texImage2D(s,c,d,t,r,0,l,u,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),nt(i)?g.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,o,s,p.__webglTexture,0,tt(i)):(s===e.TEXTURE_2D||s>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&s<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,o,s,p.__webglTexture,c),n.bindFramebuffer(e.FRAMEBUFFER,null)}function we(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=te(n.stencilBuffer,a),s=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;nt(n)?g.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,tt(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,tt(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,s,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let a=t[i],o=m.convert(a.format,a.colorSpace),s=m.convert(a.type),c=j(a.internalFormat,o,s,a.normalized,a.colorSpace);nt(n)?g.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,tt(n),c,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,tt(n),c,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,c,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Te(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let s=r.get(i.depthTexture);s.__renderTarget=i;let c=o?i.depthTexture.image[0]:i.depthTexture.image;s.__webglTexture&&c.width===i.width&&c.height===i.height||(c.width=i.width,c.height=i.height,i.depthTexture.needsUpdate=!0),o?pe(i.depthTexture,0):fe(i.depthTexture,0);let l=s.__webglTexture,u=tt(i),d=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,f=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)nt(i)?g.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,f,d,l,0,u):e.framebufferTexture2D(e.FRAMEBUFFER,f,d,l,0);else if(i.depthTexture.format===1027)nt(i)?g.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,f,d,l,0,u):e.framebufferTexture2D(e.FRAMEBUFFER,f,d,l,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function Ee(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)Te(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?Te(i.__webglFramebuffer[0],t,0):Te(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),we(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),we(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let et=[];function tt(e){return Math.min(i.maxSamples,e.samples)}function nt(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function rt(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(En.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&L(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):R(`WebGLTextures: Unsupported texture color space:`,n)),t}function it(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(v.width=e.naturalWidth||e.width,v.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(v.width=e.displayWidth,v.height=e.displayHeight):(v.width=e.width,v.height=e.height),v}this.allocateTextureUnit=function(){let e=N;return e>=i.maxTextures&&L(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),N+=1,e},this.resetTextureUnits=function(){N=0},this.getTextureUnits=function(){return N},this.setTextureUnits=function(e){N=e},this.setTexture2D=fe,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?xe(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?xe(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=pe,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&Ce(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&Ee(t)},this.setupRenderTarget=function(t){let i=t.texture,a=r.get(t),o=r.get(i);t.addEventListener(`dispose`,ae),ne(t);let s=t.textures,c=t.isWebGLCubeRenderTarget===!0,l=s.length>1;if(l||(o.__webglTexture===void 0&&(o.__webglTexture=e.createTexture()),o.__version=i.version,h.memory.textures++),c){a.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){a.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)a.__webglFramebuffer[t][n]=e.createFramebuffer()}else a.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){a.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)a.__webglFramebuffer[t]=e.createFramebuffer()}else a.__webglFramebuffer=e.createFramebuffer();if(l)for(let t=0,n=s.length;t<n;t++){let n=r.get(s[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),h.memory.textures++)}if(t.samples>0&&nt(t)===!1){a.__webglMultisampledFramebuffer=e.createFramebuffer(),a.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,a.__webglMultisampledFramebuffer);for(let n=0;n<s.length;n++){let r=s[n];a.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,a.__webglColorRenderbuffer[n]);let i=m.convert(r.format,r.colorSpace),o=m.convert(r.type),c=j(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),l=tt(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,l,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,a.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(a.__webglDepthRenderbuffer=e.createRenderbuffer(),we(a.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(c){n.bindTexture(e.TEXTURE_CUBE_MAP,o.__webglTexture),_e(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)Ce(a.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else Ce(a.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);O(i)?k(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(l){for(let i=0,o=s.length;i<o;i++){let o=s[i],c=r.get(o),l=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(l=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(l,c.__webglTexture),_e(l,o),Ce(a.__webglFramebuffer,t,o,e.COLOR_ATTACHMENT0+i,l,0),O(o)&&k(l)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,o.__webglTexture),_e(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)Ce(a.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else Ce(a.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);O(i)?k(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&Ee(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(O(a)&&a.mipmapsAutoUpdate===!0){let t=A(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),k(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(nt(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,c=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,l=r.get(t),u=i.length>1;if(u)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,l.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,l.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,l.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),u){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,l.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),_===!0&&(et.length=0,et.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&et.push(c),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,et))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),u)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,l.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,l.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,l.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&_){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=Ee,this.setupFrameBufferTexture=Ce,this.useMultisampledRTT=nt,this.dispose=function(){for(let e of C){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?se(t):oe(t))}C.clear(),b.clear()}}function Sg(e,t){return{convert:function(n,r=``){let i,a=En.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var Cg=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,wg=`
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

}`,Tg=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new pc(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new tl({vertexShader:Cg,fragmentShader:wg,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new _s(new yc(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Eg=class extends cn{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,h=typeof XRWebGLBinding<`u`,g=new Tg,_={},v=t.getContextAttributes(),b=null,x=null,S=[],C=[],T=new V,E=null,D=null,O=new pu;O.viewport=new ur;let j=new pu;j.viewport=new ur;let te=[O,j],M=new bu,ne=null,re=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=S[e];return t===void 0&&(t=new vi,S[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=S[e];return t===void 0&&(t=new vi,S[e]=t),t.getGripSpace()},this.getHand=function(e){let t=S[e];return t===void 0&&(t=new vi,S[e]=t),t.getHandSpace()};function ie(e){let t=C.indexOf(e.inputSource);if(t===-1)return;let n=S[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ae(){r.removeEventListener(`select`,ie),r.removeEventListener(`selectstart`,ie),r.removeEventListener(`selectend`,ie),r.removeEventListener(`squeeze`,ie),r.removeEventListener(`squeezestart`,ie),r.removeEventListener(`squeezeend`,ie),r.removeEventListener(`end`,ae),r.removeEventListener(`inputsourceschange`,oe);for(let e=0;e<S.length;e++){let t=C[e];t!==null&&(C[e]=null,S[e].disconnect(t))}ne=null,re=null,g.reset();for(let e in _)delete _[e];if(e.setRenderTarget(b),f=null,d=null,u=null,r=null,x=null,ue.stop(),n.isPresenting=!1,e.setPixelRatio(E),e.setSize(T.width,T.height,!1),D!==null){let e=D.camera;e.fov=D.fov,e.zoom=D.zoom,e.updateProjectionMatrix(),D=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&L(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&L(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&h&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(b=e.getRenderTarget(),r.addEventListener(`select`,ie),r.addEventListener(`selectstart`,ie),r.addEventListener(`selectend`,ie),r.addEventListener(`squeeze`,ie),r.addEventListener(`squeezestart`,ie),r.addEventListener(`squeezeend`,ie),r.addEventListener(`end`,ae),r.addEventListener(`inputsourceschange`,oe),v.xrCompatible!==!0&&await t.makeXRCompatible(),E=e.getPixelRatio(),e.getSize(T),h&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;v.depth&&(o=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=v.stencil?ee:A,a=v.stencil?w:y);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),x=new fr(d.textureWidth,d.textureHeight,{format:k,type:m,depthTexture:new dc(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),x=new fr(f.framebufferWidth,f.framebufferHeight,{format:k,type:m,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}x.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ue.setContext(r),ue.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function oe(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=C.indexOf(n);r>=0&&(C[r]=null,S[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=C.indexOf(n);if(r===-1){for(let e=0;e<S.length;e++)if(e>=C.length){C.push(n),r=e;break}else if(C[e]===null){C[e]=n,r=e;break}if(r===-1)break}let i=S[r];i&&i.connect(n)}}function se(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;g.texture!==null&&(g.depthNear>0&&(t=g.depthNear),g.depthFar>0&&(n=g.depthFar)),M.near=j.near=O.near=t,M.far=j.far=O.far=n,(ne!==M.near||re!==M.far)&&(r.updateRenderState({depthNear:M.near,depthFar:M.far}),ne=M.near,re=M.far),M.layers.mask=e.layers.mask|6,O.layers.mask=M.layers.mask&-5,j.layers.mask=M.layers.mask&-3;let i=e.parent,a=M.cameras;se(M,i);for(let e=0;e<a.length;e++)se(a[e],i);M.projectionMatrix.copy(O.projectionMatrix),M.projectionMatrixInverse.copy(O.projectionMatrixInverse),D===null&&e.isPerspectiveCamera&&(D={camera:e,fov:e.fov,zoom:e.zoom}),ce(e,M,i)};function ce(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=fn*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return M},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(M)},this.getCameraTexture=function(e){return _[e]};let le=null,ue=new ad;ue.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(x,f.framebuffer),e.setRenderTarget(x));let i=!1;t.length!==M.cameras.length&&(M.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(x,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(x))}let o=te[n];o===void 0&&(o=new pu,o.layers.enable(n),o.viewport=new ur,te[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(M.matrix.copy(o.matrix),M.matrix.decompose(M.position,M.quaternion,M.scale)),i===!0&&M.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&h){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&g.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&h){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=_[n];e||(e=new pc,_[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<S.length;e++){let t=C[e],n=S[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}le&&le(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}),this.setAnimationLoop=function(e){le=e},this.dispose=function(){}}},e_=new hr,t_=new U;t_.set(-1,0,0,0,1,0,0,0,1);function n_(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(e_.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(t_),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function i(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function a(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function o(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function s(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,wc(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,c,l,u,d){c.isNodeMaterial?c.uniformsNeedUpdate=!1:c.isMeshBasicMaterial?r(e,c):c.isMeshLambertMaterial?(r(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshToonMaterial?(r(e,c),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,c)):c.isMeshPhongMaterial?(r(e,c),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshStandardMaterial?(r(e,c),o(e,c),c.isMeshPhysicalMaterial&&s(e,c,d)):c.isMeshMatcapMaterial?(r(e,c),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,c)):c.isMeshDepthMaterial?r(e,c):c.isMeshDistanceMaterial?(r(e,c),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,c)):c.isMeshNormalMaterial?r(e,c):c.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,c),c.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,c)):c.isPointsMaterial?i(e,c,l,u):c.isSpriteMaterial?a(e,c):c.isShadowMaterial?(e.color.value.copy(c.color),e.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}}}function r_(e,t,n,r){let i={},a={};function o(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)s(t[n],e,n,a);else s(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function s(t,n,r,i){if(l(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=f(i,!0);c(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else c(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function c(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function l(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)u(i[n],e,n)===!0&&(t=!0);return t}return u(i,r,a)}function u(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function d(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=f(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function f(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?L(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):L(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function p(t){let n=t.target;n.removeEventListener(`dispose`,p),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(d(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,p));let l=s.program;r.updateUBOMapping(n,l);let u=t.render.frame;a[n.id]!==u&&(o(n),a[n.id]=u)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var i_=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),a_=null;function o_(){return a_===null&&(a_=new bs(i_,16,16,M,x),a_.name=`DFG_LUT`,a_.minFilter=d,a_.magFilter=d,a_.wrapS=o,a_.wrapT=o,a_.generateMipmaps=!1,a_.needsUpdate=!0),a_}var s_=class{constructor(e={}){let{canvas:t=en(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=m}=e;this.isWebGLRenderer=!0;let h;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);h=n.getContextAttributes().alpha}else h=a;let g=f,v=new Set([re,ne,te]),b=new Set([m,y,_,w,S,C]),T=new Uint32Array(4),E=new Int32Array(4),D={textures:[],min:[],max:[],resolution:[]},O=null,k=null,A=[],ee=[],j=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let M=this,ie=!1,ae=null,oe=null,se=null,ce=null;this._outputColorSpace=_t;let le=0,ue=0,N=null,de=-1,fe=null,pe=new ur,me=new ur,he=null,ge=new W(0),_e=0,ve=t.width,ye=t.height,be=1,xe=null,Se=null,Ce=new ur(0,0,ve,ye),we=new ur(0,0,ve,ye),Te=!1,Ee=new oc,et=new cc,tt=!1,nt=!1,rt=new hr,it=new H,at=new ur,ot={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},st=!1;function ct(){return N===null?be:1}let P=n;function lt(e,n){return t.getContext(e,n)}let ut,dt,F,ft,I,pt,mt,ht,gt,vt,yt,bt,xt,St,wt,Tt,Et,tn,rn,an,sn,cn,ln;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,fn,!1),t.addEventListener(`webglcontextrestored`,pn,!1),t.addEventListener(`webglcontextcreationerror`,z,!1),P===null){let t=`webgl2`;if((P=lt(t,e))===null)throw lt(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}un()}catch(e){throw t.removeEventListener(`webglcontextlost`,fn,!1),t.removeEventListener(`webglcontextrestored`,pn,!1),t.removeEventListener(`webglcontextcreationerror`,z,!1),R(`WebGLRenderer: `+e.message),e}function un(){ut=new cf(P),ut.init(),sn=new Sg(P,ut),dt=new md(P,ut,e,sn),F=new bg(P,ut),dt.reversedDepthBuffer&&d&&F.buffers.depth.setReversed(!0),oe=P.createFramebuffer(),se=P.createFramebuffer(),ce=P.createFramebuffer(),ft=new df(P),I=new eg,pt=new xg(P,ut,F,I,dt,sn,ft),mt=new sf(M),ht=new od(P),cn=new fd(P,ht),gt=new lf(P,ht,ft,cn),vt=new pf(P,gt,ht,cn,ft),tn=new ff(P,dt,pt),wt=new hd(I),yt=new Eh(M,mt,ut,dt,cn,wt),bt=new n_(M,I),xt=new ig,St=new dg(ut),Et=new dd(M,mt,F,vt,h,s),Tt=new yg(M,vt,dt),ln=new r_(P,ft,dt,F),rn=new pd(P,ut,ft),an=new uf(P,ut,ft),ft.programs=yt.programs,M.capabilities=dt,M.extensions=ut,M.properties=I,M.renderLists=xt,M.shadowMap=Tt,M.state=F,M.info=ft}g!==1009&&(j=new hf(g,t.width,t.height,o,r,i));let dn=new Eg(M,P);this.xr=dn,this.getContext=function(){return P},this.getContextAttributes=function(){return P.getContextAttributes()},this.forceContextLoss=function(){let e=ut.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=ut.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return be},this.setPixelRatio=function(e){e!==void 0&&(be=e,this.setSize(ve,ye,!1))},this.getSize=function(e){return e.set(ve,ye)},this.setSize=function(e,n,r=!0){dn.isPresenting?L(`WebGLRenderer: Can't change size while VR device is presenting.`):(ve=e,ye=n,t.width=Math.floor(e*be),t.height=Math.floor(n*be),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),j!==null&&j.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ve*be,ye*be).floor()},this.setDrawingBufferSize=function(e,n,r){ve=e,ye=n,be=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(g===1009)R(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){L(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}j.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(pe)},this.getViewport=function(e){return e.copy(Ce)},this.setViewport=function(e,t,n,r){e.isVector4?Ce.set(e.x,e.y,e.z,e.w):Ce.set(e,t,n,r),F.viewport(pe.copy(Ce).multiplyScalar(ct()).round())},this.getScissor=function(e){return e.copy(we)},this.setScissor=function(e,t,n,r){e.isVector4?we.set(e.x,e.y,e.z,e.w):we.set(e,t,n,r),F.scissor(me.copy(we).multiplyScalar(ct()).round())},this.getScissorTest=function(){return Te},this.setScissorTest=function(e){F.setScissorTest(Te=e)},this.setOpaqueSort=function(e){xe=e},this.setTransparentSort=function(e){Se=e},this.getClearColor=function(e){return e.copy(Et.getClearColor())},this.setClearColor=function(){Et.setClearColor(...arguments)},this.getClearAlpha=function(){return Et.getClearAlpha()},this.setClearAlpha=function(){Et.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(N!==null){let t=N.texture.format;e=v.has(t)}if(e){let e=N.texture.type,t=b.has(e),n=Et.getClearColor(),r=Et.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(T[0]=i,T[1]=a,T[2]=o,T[3]=r,P.clearBufferuiv(P.COLOR,0,T)):(E[0]=i,E[1]=a,E[2]=o,E[3]=r,P.clearBufferiv(P.COLOR,0,E))}else r|=P.COLOR_BUFFER_BIT}t&&(r|=P.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=P.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&P.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),ae=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,fn,!1),t.removeEventListener(`webglcontextrestored`,pn,!1),t.removeEventListener(`webglcontextcreationerror`,z,!1),Et.dispose(),xt.dispose(),St.dispose(),pt.dispose(),I.dispose(),mt.dispose(),vt.dispose(),gt.dispose(),cn.dispose(),ln.dispose(),yt.dispose(),dn.dispose(),dn.removeEventListener(`sessionstart`,_n),dn.removeEventListener(`sessionend`,vn),yn.stop()};function fn(e){e.preventDefault(),nn(`WebGLRenderer: Context Lost.`),ie=!0}function pn(){nn(`WebGLRenderer: Context Restored.`),ie=!1;let e=ft.autoReset,t=Tt.enabled,n=Tt.autoUpdate,r=Tt.needsUpdate,i=Tt.type;un(),ft.autoReset=e,Tt.enabled=t,Tt.autoUpdate=n,Tt.needsUpdate=r,Tt.type=i}function z(e){R(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function mn(e){let t=e.target;t.removeEventListener(`dispose`,mn),function(e){(function(e){let t=I.get(e).programs;t!==void 0&&(t.forEach(function(e){yt.releaseProgram(e)}),e.isShaderMaterial&&yt.releaseShaderCache(e))})(e),I.remove(e)}(t)}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=ot);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=tr(e,t,n,r,i);F.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=gt.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;cn.setup(i,r,s,n,c);let h,g=rn;if(c!==null&&(h=ht.get(c),(g=an).setIndex(h)),i.isMesh)r.wireframe===!0?(F.setLineWidth(r.wireframeLinewidth*ct()),g.setMode(P.LINES)):g.setMode(P.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),F.setLineWidth(e*ct()),i.isLineSegments?g.setMode(P.LINES):i.isLineLoop?g.setMode(P.LINE_LOOP):g.setMode(P.LINE_STRIP)}else i.isPoints?g.setMode(P.POINTS):i.isSprite&&g.setMode(P.TRIANGLES);if(i.isBatchedMesh){if(ut.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?ht.get(c).bytesPerElement:1,o=I.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(P,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function hn(e,t,n,r){ae!==null&&e.isNodeMaterial&&ae.setObject(r,e),tt===!0&&wt.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Cn(e,t,r),e.side=0,e.needsUpdate=!0,Cn(e,t,r),e.side=2):Cn(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),ae!==null&&ae.renderStart(e,t,n),k=St.get(n),k.init(t),ee.push(k),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(k.pushLight(e),e.castShadow&&k.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(k.pushLight(e),e.castShadow&&k.pushShadow(e))}),k.setupLights(),ae!==null&&ae.updateLights(k.state.lightsArray),nt=this.localClippingEnabled,(tt=wt.init(this.clippingPlanes,nt))===!0&&wt.setGlobalState(this.clippingPlanes,t),ae!==null&&Tt.render(k.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];hn(o,n,t,e),r.add(o)}else hn(i,n,t,e),r.add(i)}}),k=ee.pop(),ae!==null&&ae.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=I.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}ut.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let gn=null;function _n(){yn.stop()}function vn(){yn.start()}let yn=new ad;yn.setAnimationLoop(function(e){gn&&gn(e)}),typeof self<`u`&&yn.setContext(self),this.setAnimationLoop=function(e){gn=e,dn.setAnimationLoop(e),e===null?yn.stop():yn.start()},dn.addEventListener(`sessionstart`,_n),dn.addEventListener(`sessionend`,vn),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){R(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(ie===!0)return;ae!==null&&ae.renderStart(e,t);let n=dn.enabled===!0&&dn.isPresenting===!0,r=j!==null&&(N===null||n)&&j.begin(M,N);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),dn.enabled===!0&&dn.isPresenting===!0&&(j===null||j.isCompositing()===!1)&&(dn.cameraAutoUpdate===!0&&dn.updateCamera(t),t=dn.getCamera()),e.isScene===!0&&e.onBeforeRender(M,e,t,N),k=St.get(e,ee.length),k.init(t),k.state.textureUnits=pt.getTextureUnits(),ee.push(k),rt.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?et.setFromArrayCamera(t):Ee.setFromProjectionMatrix(rt,Ct,t.reversedDepth),nt=this.localClippingEnabled,tt=wt.init(this.clippingPlanes,nt),O=xt.get(e,A.length),O.init(),A.push(O),this.info.render.frame++,dn.enabled===!0&&dn.isPresenting===!0){let e=M.xr.getDepthSensingMesh();e!==null&&B(e,t,-1/0,M.sortObjects)}B(e,t,0,M.sortObjects),O.finish(),ae!==null&&ae.updateLights(k.state.lightsArray),M.sortObjects===!0&&O.sort(xe,Se),(st=dn.enabled===!1||dn.isPresenting===!1||dn.hasDepthSensing()===!1)&&Et.addToRenderList(O,e),this.info.autoReset===!0&&this.info.reset(),tt===!0&&wt.beginShadows();let i=k.state.shadowsArray;if(Tt.render(i,e,t),tt===!0&&wt.endShadows(),(r&&j.hasRenderPass())===!1){let n=O.opaque,r=O.transmissive;if(k.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)bn(n,r,e,i[t]);st&&Et.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];V(O,e,n,n.viewport)}}else r.length>0&&bn(n,r,e,t),st&&Et.render(e),V(O,e,t)}N!==null&&ue===0&&(pt.updateMultisampleRenderTarget(N),pt.updateRenderTargetMipmap(N)),r&&j.end(M),e.isScene===!0&&e.onAfterRender(M,e,t),cn.resetDefaultState(),de=-1,fe=null,ee.pop(),ee.length>0?(k=ee[ee.length-1],pt.setTextureUnits(k.state.textureUnits),tt===!0&&wt.setGlobalState(M.clippingPlanes,k.state.camera)):k=null,A.pop(),O=A.length>0?A[A.length-1]:null,ae!==null&&ae.renderEnd()};function B(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)k.pushLight(e),e.castShadow&&k.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?et:Ee;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&at.setFromMatrixPosition(e.matrixWorld).applyMatrix4(rt);let i=vt.update(e),a=e.material;a.visible&&O.push(e,i,a,n,at.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?et:Ee;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=vt.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),at.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),at.copy(e.boundingSphere.center)),at.applyMatrix4(e.matrixWorld).applyMatrix4(rt)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&O.push(e,i,c,n,at.z,s,t)}}else a.visible&&O.push(e,i,a,n,at.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)B(i[e],t,n,r)}function V(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;k.setupLightsView(n),tt===!0&&wt.setGlobalState(M.clippingPlanes,n),r&&F.viewport(pe.copy(r)),i.length>0&&xn(i,t,n),a.length>0&&xn(a,t,n),o.length>0&&xn(o,t,n),F.buffers.depth.setTest(!0),F.buffers.depth.setMask(!0),F.buffers.color.setMask(!0),F.setPolygonOffset(!1)}function bn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(k.state.transmissionRenderTarget[r.id]===void 0){let e=ut.has(`EXT_color_buffer_half_float`)||ut.has(`EXT_color_buffer_float`);k.state.transmissionRenderTarget[r.id]=new fr(1,1,{generateMipmaps:!0,type:e?x:m,minFilter:p,samples:Math.max(4,dt.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:En.workingColorSpace})}let a=k.state.transmissionRenderTarget[r.id],o=r.viewport||pe;a.setSize(o.z*M.transmissionResolutionScale,o.w*M.transmissionResolutionScale);let s=M.getRenderTarget(),c=M.getActiveCubeFace(),l=M.getActiveMipmapLevel();M.setRenderTarget(a),M.getClearColor(ge),(_e=M.getClearAlpha())<1&&M.setClearColor(0xffffff,.5),M.clear(),st&&Et.render(n);let u=M.toneMapping;M.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),k.setupLightsView(r),tt===!0&&wt.setGlobalState(M.clippingPlanes,r),xn(e,n,r),pt.updateMultisampleRenderTarget(a),pt.updateRenderTargetMipmap(a),ut.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,Sn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(pt.updateMultisampleRenderTarget(a),pt.updateRenderTargetMipmap(a))}M.setRenderTarget(s,c,l),M.setClearColor(ge,_e),d!==void 0&&(r.viewport=d),M.toneMapping=u}function xn(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&Sn(o,t,n,s,l,c)}}function Sn(e,t,n,r,i,a){ae!==null&&i.isNodeMaterial&&ae.setObject(e,i),e.onBeforeRender(M,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(M,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,M.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,M.renderBufferDirect(n,t,r,i,e,a),i.side=2):M.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(M,t,n,r,i,a)}function U(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Cn(e,t,n){t.isScene!==!0&&(t=ot);let r=I.get(e),i=k.state.lights,a=k.state.shadowsArray,o=i.state.version,s=yt.getParameters(e,i.state,a,t,n,k.state.lightProbeGridArray),c=yt.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=mt.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,mn),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return er(e,s),d}else s.uniforms=yt.getUniforms(e),ae!==null&&e.isNodeMaterial&&ae.build(e,n,s),e.onBeforeCompile(s,M),d=yt.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=wt.uniform),er(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=U(k.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function wn(e,t,n,r,i){let a=I.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Cn(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Tn(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=wm.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function er(e,t){let n=I.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function tr(e,t,n,r,i){t.isScene!==!0&&(t=ot),pt.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=N===null?M.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:En.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=mt.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(h=M.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=I.get(r),y=k.state.lights;if(tt===!0&&(nt===!0||e!==fe)){let t=e===fe&&r.id===de;wt.setState(r,e,t)}let b=!1,x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==wt.numPlanes||v.numIntersection!==wt.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===U(k.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(x=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;(b===!0||x===!0)&&(S=x===!0?wn(r,t,i,s,h):Cn(r,t,i),ae&&r.isNodeMaterial&&ae.onUpdateProgram(r,S,v));let C=!1,w=!1,T=!1,E=S.getUniforms(),O=v.uniforms;if(F.useProgram(S.program)&&(T=w=C=!0),r.id!==de&&(de=r.id,w=!0),C||fe!==e){F.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),E.setValue(P,`projectionMatrix`,e.projectionMatrix),E.setValue(P,`viewMatrix`,e.matrixWorldInverse);let t=E.map.cameraPosition;t!==void 0&&t.setValue(P,it.setFromMatrixPosition(e.matrixWorld)),dt.logarithmicDepthBuffer&&E.setValue(P,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&E.setValue(P,`isOrthographic`,e.isOrthographicCamera===!0),fe!==e&&(fe=e,T=w=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&E.setValue(P,`sunShadowMap`,y.state.sunShadowMap,pt),y.state.directionalShadowMap.length>0&&E.setValue(P,`directionalShadowMap`,y.state.directionalShadowMap,pt),y.state.spotShadowMap.length>0&&E.setValue(P,`spotShadowMap`,y.state.spotShadowMap,pt),y.state.pointShadowMap.length>0&&E.setValue(P,`pointShadowMap`,y.state.pointShadowMap,pt)),i.isSkinnedMesh){E.setOptional(P,i,`bindMatrix`),E.setOptional(P,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),E.setValue(P,`boneTexture`,e.boneTexture,pt))}i.isBatchedMesh&&(E.setOptional(P,i,`batchingTexture`),E.setValue(P,`batchingTexture`,i._matricesTexture,pt),E.setOptional(P,i,`batchingIdTexture`),E.setValue(P,`batchingIdTexture`,i._indirectTexture,pt),E.setOptional(P,i,`batchingColorTexture`),i._colorsTexture!==null&&E.setValue(P,`batchingColorTexture`,i._colorsTexture,pt));let A=n.morphAttributes;if((A.position!==void 0||A.normal!==void 0||A.color!==void 0)&&tn.update(i,n,S),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,E.setValue(P,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(O.envMapIntensity.value=t.environmentIntensity),O.dfgLUT!==void 0&&(O.dfgLUT.value=o_()),w){if(E.setValue(P,`toneMappingExposure`,M.toneMappingExposure),v.needsLights&&nr(O,T),a&&r.fog===!0&&bt.refreshFogUniforms(O,a),bt.refreshMaterialUniforms(O,r,be,ye,k.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=D,t=0;for(let n of k.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;O.probesSH.value=e.textures,O.probesMin.value=e.min,O.probesMax.value=e.max,O.probesResolution.value=e.resolution}wm.upload(P,Tn(v),O,pt)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(wm.upload(P,Tn(v),O,pt),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&E.setValue(P,`center`,i.center),E.setValue(P,`modelViewMatrix`,i.modelViewMatrix),E.setValue(P,`normalMatrix`,i.normalMatrix),E.setValue(P,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];ln.update(n,S),ln.bind(n,S)}}return S}function nr(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}this.getActiveCubeFace=function(){return le},this.getActiveMipmapLevel=function(){return ue},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(e,t,n){let r=I.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),I.get(e.texture).__webglTexture=t,I.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=I.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){N=e,le=t,ue=n;let r=null,i=!1,a=!1;if(e){let o=I.get(e);if(o.__useDefaultFramebuffer!==void 0){F.bindFramebuffer(P.FRAMEBUFFER,o.__webglFramebuffer),pe.copy(e.viewport),me.copy(e.scissor),he=e.scissorTest,F.viewport(pe),F.scissor(me),F.setScissorTest(he),de=-1;return}if(o.__webglFramebuffer===void 0)pt.setupRenderTarget(e);else if(o.__hasExternalTextures)pt.rebindTextures(e,I.get(e.texture).__webglTexture,I.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&I.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);pt.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=I.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&pt.useMultisampledRTT(e)===!1?I.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,pe.copy(e.viewport),me.copy(e.scissor),he=e.scissorTest}else pe.copy(Ce).multiplyScalar(be).floor(),me.copy(we).multiplyScalar(be).floor(),he=Te;if(n!==0&&(r=oe),F.bindFramebuffer(P.FRAMEBUFFER,r)&&F.drawBuffers(e,r),F.viewport(pe),F.scissor(me),F.setScissorTest(he),i){let r=I.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=I.get(e.textures[t]);P.framebufferTextureLayer(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=I.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,t.__webglTexture,n)}de=-1};function rr(e){let t=I.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=dt.textureFormatReadable(e.format),t.__typeReadable=dt.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){R(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=I.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){F.bindFramebuffer(P.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let u=rr(o);if(u.__formatReadable===!1){R(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){R(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&P.readPixels(t,n,r,i,sn.convert(c),sn.convert(l),a)}finally{let e=N===null?null:I.get(N).__webglFramebuffer;F.bindFramebuffer(P.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=I.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){F.bindFramebuffer(P.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let d=rr(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=P.createBuffer();P.bindBuffer(P.PIXEL_PACK_BUFFER,f),P.bufferData(P.PIXEL_PACK_BUFFER,a.byteLength,P.STREAM_READ),P.readPixels(t,n,r,i,sn.convert(l),sn.convert(u),0),P.bindBuffer(P.PIXEL_PACK_BUFFER,null);let p=N===null?null:I.get(N).__webglFramebuffer;F.bindFramebuffer(P.FRAMEBUFFER,p);let m=P.fenceSync(P.SYNC_GPU_COMMANDS_COMPLETE,0);return P.flush(),await on(P,m,4),P.bindBuffer(P.PIXEL_PACK_BUFFER,f),P.getBufferSubData(P.PIXEL_PACK_BUFFER,0,a),P.bindBuffer(P.PIXEL_PACK_BUFFER,null),P.deleteBuffer(f),P.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;pt.setTexture2D(e,0),P.copyTexSubImage2D(P.TEXTURE_2D,n,0,0,o,s,i,a),F.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=sn.convert(t.format),_=sn.convert(t.type),v;t.isData3DTexture?(pt.setTexture3D(t,0),v=P.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(pt.setTexture2DArray(t,0),v=P.TEXTURE_2D_ARRAY):(pt.setTexture2D(t,0),v=P.TEXTURE_2D),F.activeTexture(P.TEXTURE0),F.pixelStorei(P.UNPACK_FLIP_Y_WEBGL,t.flipY),F.pixelStorei(P.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),F.pixelStorei(P.UNPACK_ALIGNMENT,t.unpackAlignment);let y=F.getParameter(P.UNPACK_ROW_LENGTH),b=F.getParameter(P.UNPACK_IMAGE_HEIGHT),x=F.getParameter(P.UNPACK_SKIP_PIXELS),S=F.getParameter(P.UNPACK_SKIP_ROWS),C=F.getParameter(P.UNPACK_SKIP_IMAGES);F.pixelStorei(P.UNPACK_ROW_LENGTH,h.width),F.pixelStorei(P.UNPACK_IMAGE_HEIGHT,h.height),F.pixelStorei(P.UNPACK_SKIP_PIXELS,l),F.pixelStorei(P.UNPACK_SKIP_ROWS,u),F.pixelStorei(P.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=I.get(e),r=I.get(t),h=I.get(n.__renderTarget),g=I.get(r.__renderTarget);F.bindFramebuffer(P.READ_FRAMEBUFFER,h.__webglFramebuffer),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,I.get(e).__webglTexture,i,d+n),P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,I.get(t).__webglTexture,a,m+n)),P.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,P.DEPTH_BUFFER_BIT,P.NEAREST);F.bindFramebuffer(P.READ_FRAMEBUFFER,null),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||I.has(e)){let n=I.get(e),r=I.get(t);F.bindFramebuffer(P.READ_FRAMEBUFFER,se),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,ce);for(let e=0;e<c;e++)w?P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):P.framebufferTexture2D(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,n.__webglTexture,i),T?P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):P.framebufferTexture2D(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,r.__webglTexture,a),i===0?T?P.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):P.copyTexSubImage2D(v,a,f,p,l,u,o,s):P.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,P.COLOR_BUFFER_BIT,P.NEAREST);F.bindFramebuffer(P.READ_FRAMEBUFFER,null),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?P.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?P.compressedTexSubImage2D(P.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h);F.pixelStorei(P.UNPACK_ROW_LENGTH,y),F.pixelStorei(P.UNPACK_IMAGE_HEIGHT,b),F.pixelStorei(P.UNPACK_SKIP_PIXELS,x),F.pixelStorei(P.UNPACK_SKIP_ROWS,S),F.pixelStorei(P.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&P.generateMipmap(v),F.unbindTexture()},this.initRenderTarget=function(e){I.get(e).__webglFramebuffer===void 0&&pt.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?pt.setTextureCube(e,0):e.isData3DTexture?pt.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?pt.setTexture2DArray(e,0):pt.setTexture2D(e,0),F.unbindTexture()},this.resetState=function(){le=0,ue=0,N=null,F.reset(),cn.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return Ct}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=En._getDrawingBufferColorSpace(e),t.unpackColorSpace=En._getUnpackColorSpace()}},c_=.25,l_=30,u_=.6;function d_(e){let t=Math.floor(e*2),n=new Float32Array(t);p_(n);let r=m_(t,e),i=m_(t,e),a=new Float32Array(t),o=new Float32Array(t),s=1/Math.sqrt(1.3599999999999999);for(let e=0;e<t;e++)a[e]=(r[e]+u_*i[e])*s,o[e]=(r[e]-u_*i[e])*s;return{sampleRate:e,white:n,pinkLeft:a,pinkRight:o}}function f_(e,t=null){let n=t!==null&&t.sampleRate===e.sampleRate?t:d_(e.sampleRate),r=e.createBuffer(1,n.white.length,n.sampleRate);r.getChannelData(0).set(n.white);let i=e.createBuffer(2,n.pinkLeft.length,n.sampleRate);return i.getChannelData(0).set(n.pinkLeft),i.getChannelData(1).set(n.pinkRight),{white:r,pink:i}}function p_(e){for(let t=0;t<e.length;t++)e[t]=Math.random()*2-1}function m_(e,t){let n=new Float32Array(e);p_(n);let r=new Float32Array(e),i=1-2*Math.PI*l_/t,a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0;for(let t=0;t<2;t++)for(let t=0;t<e;t++){let e=n[t];a=.99886*a+e*.0555179,o=.99332*o+e*.0750759,s=.969*s+e*.153852,c=.8665*c+e*.3104856,l=.55*l+e*.5329522,u=-.7616*u-e*.016898;let m=a+o+s+c+l+u+d+e*.5362;d=e*.115926,p=m-f+i*p,f=m,r[t]=p}let m=0;for(let t=0;t<e;t++)m+=r[t]*r[t];let h=c_/Math.sqrt(m/e);for(let t=0;t<e;t++)r[t]*=h;return r}var h_=16,g_=.04,__=.006,v_=1e-4,y_=.02,b_=.03,x_=.03,S_=.06,C_=.2,w_=.7,T_=.05,E_=.15,e1={movement:1.15,cue:1.3,loop:1.3},t1={threshold:-8,knee:8,ratio:12,attack:.003,release:.25},n1=.727,r1=class{loopBus;context;noiseBuffers;master;buses;loopGate;keptAliveAt=-1/0;loops=[];lastPlayed=new Map;startDeadline=performance.now()+400;activeVoices=0;static isSupported(){return typeof globalThis.AudioContext==`function`}constructor(e,t,n=null){let r=new AudioContext({latencyHint:`interactive`});this.context=r;try{this.noiseBuffers=f_(r,n);let i=r.createDynamicsCompressor();i.threshold.value=t1.threshold,i.knee.value=t1.knee,i.ratio.value=t1.ratio,i.attack.value=t1.attack,i.release.value=t1.release,this.master=this.createGain(e),this.master.connect(i).connect(this.createGain(n1)).connect(r.destination),this.buses={movement:this.createBus(e1.movement),cue:this.createBus(e1.cue)},this.loopGate=this.createBus(0),this.loopBus=this.createGain(t?0:e1.loop),this.loopBus.connect(this.loopGate)}catch(e){throw r.close().catch(()=>void 0),e}}get now(){return this.context.currentTime}get rendering(){return this.context.state===`running`}resume(){let e=this.context.state;e!==`running`&&e!==`closed`&&this.context.resume().catch(()=>void 0)}setVolume(e){this.master.gain.setTargetAtTime(e,this.context.currentTime,b_)}setLoopsMuted(e){this.loopBus.gain.setTargetAtTime(e?0:e1.loop,this.context.currentTime,e?x_:S_)}keepLoopsAlive(){let e=this.context.currentTime;if(e-this.keptAliveAt<C_)return;this.keptAliveAt=e;let t=this.loopGate.gain;t.cancelScheduledValues(e),t.setTargetAtTime(1,e,T_),t.setTargetAtTime(0,e+w_,E_)}tryBegin(e,t,n=g_,r=!1){if(!this.acceptsOneShots())return!1;let i=this.context.currentTime,a=this.lastPlayed.get(e);return a!==void 0&&i-a<Math.max(n,g_)||!r&&this.activeVoices+t>h_?!1:(this.lastPlayed.set(e,i),!0)}noise(e,t){let n=this.context,r=n.currentTime+__+(t.delay??0),i=this.createGain(v_),a=this.scheduleEnvelope(i.gain,t,r),o=this.createFilter(t.filter,t.frequency,t.q);t.frequencyEnd!==void 0&&(o.frequency.setValueAtTime(t.frequency,r),o.frequency.exponentialRampToValueAtTime(t.frequencyEnd,a));let s=n.createBufferSource();s.buffer=this.noiseBuffers[t.color],s.loop=!0,s.connect(o).connect(i).connect(this.buses[e]),s.start(r,Math.random()*2),s.stop(a+y_),this.releaseWhenEnded(s,o,i)}tone(e,t){let n=this.context,r=n.currentTime+__+(t.delay??0),i=this.createGain(v_),a=this.scheduleEnvelope(i.gain,t,r),o=n.createOscillator();o.type=t.wave,o.frequency.value=t.frequency,t.frequencyEnd!==void 0&&(o.frequency.setValueAtTime(t.frequency,r),o.frequency.exponentialRampToValueAtTime(t.frequencyEnd,r+(t.glide??a-r))),o.connect(i).connect(this.buses[e]),o.start(r),o.stop(a+y_),this.releaseWhenEnded(o,i)}createNoiseLoop(e,t){let n=this.context.createBufferSource();return n.buffer=this.noiseBuffers[e],n.loop=!0,n.playbackRate.value=t,n.start(0,Math.random()*2),this.loops.push(n),n}createFilter(e,t,n){let r=this.context.createBiquadFilter();return r.type=e,r.frequency.value=t,r.Q.value=n,r}createGain(e){let t=this.context.createGain();return t.gain.value=e,t}dispose(){try{this.master.disconnect();for(let e of this.loops)e.stop()}finally{this.context.close().catch(()=>void 0)}}acceptsOneShots(){let e=this.context.state;return e===`running`||e===`suspended`&&this.context.currentTime===0&&performance.now()<this.startDeadline}createBus(e){let t=this.createGain(e);return t.connect(this.master),t}scheduleEnvelope(e,t,n){let r=Math.max(t.peak,2*v_),i=n+t.attack,a=i+(t.hold??0),o=a+t.decay;return e.setValueAtTime(v_,n),e.linearRampToValueAtTime(r,i),a>i&&e.setValueAtTime(r,a),e.exponentialRampToValueAtTime(v_,o),o}releaseWhenEnded(e,...t){this.activeVoices+=1,e.onended=()=>{e.onended=null,--this.activeVoices,e.disconnect();for(let e of t)e.disconnect()}}},i1={radius:.3,standHeight:1.8,slideHeight:.9,standEyeHeight:1.62,slideEyeHeight:.68,stepHeight:.35,runSpeed:6,sprintSpeed:9,flowBonusSpeed:1.5,backpedalScale:.7,groundAccel:34,sprintAccel:11,groundDecel:30,turnAccel:55,overspeedDecel:6,crouchSpeed:2.8,bumpSpeedLoss:3,strideBase:.55,stridePerSpeed:.14,eyeHeightRate:12,flowGainTime:3,flowMinSpeed:7.5,flowDrainTime:1.2,flowHoldTime:.3,gravity:26,terminalSpeed:55,airAccel:12,airMaxWishSpeed:6,jumpSpeed:8.4,jumpCutSpeed:3.2,coyoteTime:.12,jumpBufferTime:.13,hardLandingSpeed:15,hardLandingSlow:.6,landingGraceTime:.12,landingGraceFriction:.15,slideMinSpeed:4,slideBoost:1.2,slideBoostCooldown:1,slideMaxSpeed:12.5,slideFriction:4.2,slideStopSpeed:2.6,slideSteer:2.2,slideBufferTime:.2,slideMinTime:.25,wallRunMinSpeed:4.5,wallRunSpeed:8.6,wallRunMaxTime:1.7,wallRunGravityScale:.07,wallRunEntryLift:1.2,wallRunEntryMaxUp:1.5,wallRunMaxEntryFall:16,wallRunAccel:10,wallRunRampStart:.7,wallRunGap:.06,wallRunHoldRate:14,wallRunHoldMaxSpeed:3,wallRunMaxApproachAngle:55,wallRunMaxLookAngle:100,wallRunReleaseTime:.15,wallJumpGraceTime:.15,wallJumpMinTime:.5,wallRunProbe:1.1,wallRunMinHeight:1.5,wallRunMinAirTime:.06,wallRunChainScale:.7,wallRunMaxChain:3,wallJumpPush:5.6,wallJumpUp:7.9,vaultMinHeight:.35,vaultMaxHeight:1.3,vaultMaxDepth:2,vaultReach:1.15,vaultReachPerSpeed:.07,vaultDuration:.34,vaultMinExitSpeed:5.5,interactBufferTime:.18,mantleMinHeight:.35,mantleReach:2.15,mantleForwardReach:.55,mantleDurationBase:.28,mantleDurationPerMeter:.16,mantleExitSpeed:3.6,mantleSpeedKeep:.6,mantleCooldown:.25,mantleInset:.08,mantleMaxFallSpeed:20,fixedDt:1/120,maxSubstepDistance:.2,groundProbe:.03};function a1(e={}){return{...i1,...e}}function o1(e){return e>0?Math.min(e,1):0}function s1(e,t,n){let r=o1((n-e)/(t-e));return r*r*(3-2*r)}function c1(e){return 1+(Math.random()*2-1)*e}var l1=5,u1=14,d1=3,f1=.7,p1=.7,m1=.44,h1=260,g1=1050,_1=.9,v1=140,y1=.26,b1=.12,x1=.9,S1=.06,C1=320,w1=.35,T1=.32,E1=650,e0=2300,t0=.8,n0=.22,r0=1600,i0=1.2,a0=class{param;resolution;target;constructor(e,t){this.param=e,this.resolution=t,this.target=e.value}steer(e,t,n){(e!==0||this.target===0)&&Math.abs(e-this.target)<this.resolution||(this.param.setTargetAtTime(e,t,n),this.target=e)}},o0=class{engine;windGain;windFrequency;ambienceGain;slideGain;slideFrequency;wallGain;gust=0;gustGoal=0;gustTimer=0;constructor(e){this.engine=e;let t=e.createNoiseLoop(`pink`,1),n=e.createFilter(`highpass`,v1,-3),r=e.createFilter(`bandpass`,h1,_1),i=e.createGain(0);t.connect(n).connect(r).connect(i).connect(e.loopBus);let a=e.createNoiseLoop(`pink`,.71),o=e.createFilter(`bandpass`,C1,w1),s=e.createGain(0);a.connect(o).connect(s).connect(e.loopBus);let c=e.createNoiseLoop(`white`,1),l=e.createFilter(`bandpass`,E1,t0),u=e.createGain(0);c.connect(l).connect(u).connect(e.loopBus);let d=e.createFilter(`bandpass`,r0,i0),f=e.createGain(0);c.connect(d).connect(f).connect(e.loopBus),this.windGain=new a0(i.gain,.003),this.windFrequency=new a0(r.frequency,4),this.ambienceGain=new a0(s.gain,.002),this.slideGain=new a0(u.gain,.003),this.slideFrequency=new a0(l.frequency,8),this.wallGain=new a0(f.gain,.003)}update(e,t){if(!this.engine.rendering)return;if(this.engine.keepLoopsAlive(),t===null){this.silence();return}let n=this.engine.now;this.advanceGust(e);let r=Math.max(0,-t.velocity.y),i=s1(l1,u1,Math.hypot(t.speed,f1*r)+d1*t.flow),a=m1*i**+p1;this.windGain.steer(a*(1+y1*this.gust),n,.16);let o=h1*(g1/h1)**+i;this.windFrequency.steer(o*(1+b1*this.gust),n,.22),this.ambienceGain.steer(S1,n,.6),this.steerSlide(t.mode===`slide`,t.speed,n),this.steerWallRun(t.mode===`wallrun`,t.speed,n)}slideStarted(e){this.engine.rendering&&this.steerSlide(!0,e,this.engine.now)}slideEnded(){this.engine.rendering&&this.steerSlide(!1,0,this.engine.now)}wallRunStarted(){this.engine.rendering&&this.steerWallRun(!0,i1.wallRunSpeed,this.engine.now)}wallRunEnded(){this.engine.rendering&&this.steerWallRun(!1,0,this.engine.now)}silence(){if(!this.engine.rendering)return;let e=this.engine.now;this.windGain.steer(0,e,.2),this.ambienceGain.steer(0,e,.3),this.slideGain.steer(0,e,.06),this.wallGain.steer(0,e,.06)}steerSlide(e,t,n){if(!e){this.slideGain.steer(0,n,.06);return}let r=o1((t-i1.slideStopSpeed)/(i1.slideMaxSpeed-i1.slideStopSpeed));this.slideGain.steer(T1*(.35+.65*r),n,.035),this.slideFrequency.steer(E1*(e0/E1)**+r,n,.05)}steerWallRun(e,t,n){if(!e){this.wallGain.steer(0,n,.07);return}let r=o1(t/i1.wallRunSpeed);this.wallGain.steer(n0*(.6+.4*r),n,.04)}advanceGust(e){this.gustTimer-=e,this.gustTimer<=0&&(this.gustGoal=Math.random()*2-1,this.gustTimer=.6+Math.random()*1.4),this.gust+=(this.gustGoal-this.gust)*(1-Math.exp(-e/x1))}},s0={D3:146.83,A3:220,D4:293.66,Fs4:369.99,A4:440,D5:587.33,A5:880},c0=[s0.D4,s0.Fs4,s0.A4,s0.D5],l0=.09,u0=1.8;function d0(e){e.tryBegin(`checkpoint`,4,.3,!0)&&(_0(e,s0.D5,0,.12,.42),_0(e,s0.A5,.13,.135,.55))}function f0(e){if(!e.tryBegin(`finish`,c0.length+2,.5,!0))return;v0(e,s0.D3,.06),v0(e,s0.A3,.05);let t=c0.length-1;for(let n=0;n<=t;n++){let r=.04+n*l0,i=.016;e.tone(`cue`,{wave:`triangle`,frequency:c0[n],delay:r,attack:i,decay:u0-r-i,peak:n===t?.09:.075})}}function p0(e){e.tryBegin(`respawn`,2,.25,!0)&&(e.noise(`cue`,{color:`pink`,filter:`bandpass`,frequency:1500,frequencyEnd:320,q:.9,attack:.05,decay:.4,peak:.5}),e.tone(`cue`,{wave:`sine`,frequency:s0.A4,frequencyEnd:s0.A3,attack:.04,decay:.34,peak:.035}))}function m0(e){e.tryBegin(`start`,3,.5,!0)&&(e.noise(`cue`,{color:`pink`,filter:`bandpass`,frequency:320,frequencyEnd:1300,q:.8,attack:.5,decay:.55,peak:.42}),e.tone(`cue`,{wave:`sine`,frequency:s0.D4,attack:.45,decay:.65,peak:.03}),e.tone(`cue`,{wave:`sine`,frequency:s0.A4,attack:.5,decay:.6,peak:.022}))}function h0(e){e.tryBegin(`uiHover`,1,.05)&&e.tone(`cue`,{wave:`sine`,frequency:1760,attack:.002,decay:.03,peak:.028})}function g0(e){e.tryBegin(`uiClick`,2,.05)&&(e.tone(`cue`,{wave:`sine`,frequency:720,frequencyEnd:540,attack:.002,decay:.07,peak:.07}),e.noise(`cue`,{color:`white`,filter:`bandpass`,frequency:2600,q:1.5,attack:.001,decay:.022,peak:.12}))}function _0(e,t,n,r,i){e.tone(`cue`,{wave:`sine`,frequency:t,delay:n,attack:.012,decay:i,peak:r}),e.tone(`cue`,{wave:`triangle`,frequency:t*2,delay:n,attack:.012,decay:i*.6,peak:r*.16})}function v0(e,t,n){e.tone(`cue`,{wave:`sine`,frequency:t,attack:.5,hold:.25,decay:1.05,peak:n})}var y0=`touchdown`,b0=.09,x0=3.5;function S0(e,t,n){if(!e.tryBegin(`footstep`,2))return;let r=o1((n-3)/(i1.sprintSpeed+i1.flowBonusSpeed-3)),i=(.5+.75*r)*c1(.12),a=(t===0?.94:1.06)*c1(.07);e.noise(`movement`,{color:`white`,filter:`bandpass`,frequency:(1e3+650*r)*a,q:1.1,attack:.004,decay:.085+.03*Math.random(),peak:.42*i}),e.tone(`movement`,{wave:`sine`,frequency:98*a,frequencyEnd:72*a,attack:.006,decay:.09,peak:.16*i})}function C0(e,t){if(!e.tryBegin(`wallStep`,2,.09))return;let n=(t===0?.95:1.05)*c1(.06);e.noise(`movement`,{color:`white`,filter:`bandpass`,frequency:1750*n,q:1.4,attack:.003,decay:.065,peak:.6*c1(.12)}),e.tone(`movement`,{wave:`sine`,frequency:172*n,frequencyEnd:124*n,attack:.004,decay:.05,peak:.07})}var w0={ground:{whooshFrom:520,whooshTo:1500,whooshPeak:.4,whooshDecay:.19,thumpFrom:98,thumpTo:62,thumpPeak:.2},slide:{whooshFrom:380,whooshTo:1250,whooshPeak:.46,whooshDecay:.25,thumpFrom:86,thumpTo:56,thumpPeak:.13},wall:{whooshFrom:700,whooshTo:2e3,whooshPeak:.38,whooshDecay:.17,thumpFrom:136,thumpTo:86,thumpPeak:.2}};function T0(e,t){if(!e.tryBegin(`jump`,2,.1))return;let n=w0[t],r=c1(.06);e.noise(`movement`,{color:`pink`,filter:`bandpass`,frequency:n.whooshFrom*r,frequencyEnd:n.whooshTo*r,q:.9,attack:.03,decay:n.whooshDecay,peak:n.whooshPeak}),e.tone(`movement`,{wave:`sine`,frequency:n.thumpFrom*r,frequencyEnd:n.thumpTo*r,attack:.006,decay:.1,peak:n.thumpPeak})}function E0(e,t,n){if(!e.tryBegin(y0,n?3:2,b0))return;let r=o1((t-2)/(i1.hardLandingSpeed-2)),i=c1(.05);e.tone(`movement`,{wave:`sine`,frequency:120*i,frequencyEnd:50*i,glide:.08+.06*r,attack:.005,decay:.13+.13*r+(n?.16:0),peak:.13+.3*r+(n?.05:0)}),e.noise(`movement`,{color:`white`,filter:`bandpass`,frequency:(1150-350*r)*i,q:.8,attack:.004,decay:.1+.08*r+(n?.1:0),peak:.26+.36*r}),n&&e.noise(`movement`,{color:`pink`,filter:`bandpass`,frequency:2400,frequencyEnd:1500,q:.7,delay:.015,attack:.02,decay:.34,peak:.22})}function ev(e){E0(e,x0,!1)}function tv(e,t,n){if(!e.tryBegin(`vault`,3,.12))return;sv(e,1900*c1(.06),190,.5);let r=ov(n),i=t===`over`?1:.8;e.noise(`movement`,{color:`pink`,filter:`bandpass`,frequency:620*i,frequencyEnd:1550*i,q:.9,attack:.35*r,decay:.8*r,peak:.34})}function nv(e,t,n){if(!e.tryBegin(`mantle`,4,.12))return;sv(e,1500*c1(.06),150,.42);let r=ov(t),i=o1(n/i1.mantleReach);e.noise(`movement`,{color:`white`,filter:`bandpass`,frequency:720,frequencyEnd:1100,q:2,delay:.04,attack:.05,hold:.3*r,decay:.5*r,peak:.3*(.65+.35*i)}),e.noise(`movement`,{color:`pink`,filter:`bandpass`,frequency:520,frequencyEnd:1250,q:.9,delay:.3*r,attack:.35*r,decay:.6*r,peak:.3})}function rv(e,t){let n=o1(t/8);n<.12||e.tryBegin(`bump`,2,.18)&&(e.tone(`movement`,{wave:`sine`,frequency:94,frequencyEnd:58,attack:.005,decay:.13,peak:.26*n}),e.noise(`movement`,{color:`pink`,filter:`lowpass`,frequency:420,q:-3,attack:.004,decay:.08,peak:.7*n}))}function iv(e,t){if(!e.tryBegin(`slideStart`,1,.15))return;let n=o1(t/i1.slideMaxSpeed);e.noise(`movement`,{color:`white`,filter:`bandpass`,frequency:1600,frequencyEnd:750,q:.9,attack:.008,decay:.17,peak:.3*(.5+.5*n)})}function av(e){e.tryBegin(`wallRunStart`,1,.15)&&e.noise(`movement`,{color:`pink`,filter:`bandpass`,frequency:520,frequencyEnd:1400,q:.8,attack:.07,decay:.27,peak:.4})}function ov(e){return e>.15?Math.min(e,1):.15}function sv(e,t,n,r){e.noise(`movement`,{color:`white`,filter:`bandpass`,frequency:t,q:1.3,attack:.002,decay:.05,peak:r}),e.tone(`movement`,{wave:`sine`,frequency:n,frequencyEnd:n*.7,attack:.003,decay:.055,peak:.25*r})}var cv=.07,lv=1.5,uv=.13,dv=.24,fv=.1,pv=48e3,mv=class{settings;engine=null;layers=null;preparedNoise=null;unavailable=!r1.isSupported();disposed=!1;paused=!1;onWall=!1;wallStepTimer=cv;wallFoot=0;lastVaultKind=`over`;unsubscribeSettings;constructor(e){this.settings=e,this.unsubscribeSettings=e.onChange(e=>{try{this.engine?.setVolume(e.volume)}catch(e){this.disable(e)}})}prepare(){this.disposed||this.unavailable||this.engine||this.preparedNoise||(this.preparedNoise=d_(pv))}unlock(){if(!(this.disposed||this.unavailable))try{this.engine||(this.engine=new r1(this.settings.values.volume,this.paused,this.preparedNoise),this.preparedNoise=null,this.layers=new o0(this.engine)),this.engine.resume()}catch(e){this.disable(e)}}handlePlayerEvent(e){let t=this.engine,n=this.layers;if(t&&n)try{switch(e.type){case`footstep`:this.onWall?(C0(t,e.foot),this.wallStepTimer=dv):S0(t,e.foot,e.speed);break;case`jump`:T0(t,e.kind);break;case`land`:E0(t,e.impact,e.hard);break;case`slideStart`:iv(t,e.speed),n.slideStarted(e.speed);break;case`slideEnd`:n.slideEnded();break;case`wallRunStart`:this.onWall=!0,av(t),n.wallRunStarted();break;case`wallRunEnd`:this.onWall=!1,n.wallRunEnded();break;case`vaultStart`:this.lastVaultKind=e.kind,tv(t,e.kind,e.duration);break;case`vaultEnd`:this.lastVaultKind===`onto`&&ev(t);break;case`mantleStart`:nv(t,e.duration,e.height);break;case`mantleEnd`:ev(t);break;case`bump`:rv(t,e.speedLost)}}catch(e){this.disable(e)}}update(e,t){let n=this.engine,r=this.layers;if(!n||!r)return;let i=e>0?Math.min(e,fv):0;try{r.update(i,t),this.updateWallSteps(n,i,t)}catch(e){this.disable(e)}}play(e){let t=this.engine;if(t)try{switch(e){case`checkpoint`:d0(t);break;case`finish`:f0(t);break;case`respawn`:p0(t);break;case`start`:m0(t);break;case`uiHover`:h0(t);break;case`uiClick`:g0(t)}}catch(e){this.disable(e)}}setPaused(e){this.paused=e;let t=this.engine,n=this.layers;if(t&&n)try{t.setLoopsMuted(e),e&&n.silence()}catch(e){this.disable(e)}}dispose(){this.disposed||(this.disposed=!0,this.unsubscribeSettings(),this.shutDown())}updateWallSteps(e,t,n){if(this.onWall=n!==null&&n.mode===`wallrun`,n===null||!this.onWall||this.paused){this.wallStepTimer=cv;return}if(this.wallStepTimer-=t,this.wallStepTimer>0)return;C0(e,this.wallFoot),this.wallFoot=+(this.wallFoot===0);let r=n.speed>0?lv/n.speed:dv;this.wallStepTimer=Math.min(dv,Math.max(uv,r))}disable(e){this.unavailable||(this.unavailable=!0,this.shutDown(),console.warn(`UPDRAFT: audio was switched off after an unexpected error.`,e))}shutDown(){let e=this.engine;this.engine=null,this.layers=null,this.preparedNoise=null;try{e?.dispose()}catch{}}},hv=B.DEG2RAD,gv=74,_v=.08,vv=2600,yv=11,bv=10.5,xv=.25,Sv=3.2,Cv=2.6,wv=.01,Tv=.25,Ev=.002,ey=1e-4,ty=.1,ny=.22,ry=.12,iy=.001,ay=.025,oy=1.15,sy=.4,cy=.3,ly=9,uy=24,dy=1.6*hv,fy=9*hv,py=32,my=19,hy=2*hv,gy=1.2*hv,_y=.6,vy=.16,yy=2.5*hv,by=3,xy=1.4,Sy=4.5*hv,Cy=2.2*hv,wy=7*hv,Ty=.55,Ey=28,e2=.5*hv,t2=.012,n2=6,r2=.3,i2=Math.PI/2-.01,a2=.8,o2=class{frequency;damping;value=0;velocity=0;pendingImpulse=0;pendingLead=0;impulsePerUnitPeak;constructor(e,t=1){if(this.frequency=e,this.damping=t,t>=1)this.impulsePerUnitPeak=Math.E*e;else{let n=t*e,r=e*Math.sqrt(1-t*t),i=Math.atan2(r,n)/r;this.impulsePerUnitPeak=r/(Math.exp(-n*i)*Math.sin(r*i))}}step(e,t=0,n=this.frequency){if(this.pendingImpulse===0)this.advance(e,t,n);else{let r=Math.min(this.pendingLead,e);this.advance(e-r,t,n),this.velocity+=this.pendingImpulse,this.pendingImpulse=0,this.pendingLead=0,this.advance(r,t,n)}return this.value}advance(e,t,n){let r=this.value-t;if(this.damping>=1){let i=Math.exp(-n*e),a=this.velocity+n*r;this.value=t+(r+a*e)*i,this.velocity=(this.velocity-a*n*e)*i}else{let i=this.damping*n,a=n*Math.sqrt(1-this.damping*this.damping),o=Math.exp(-i*e),s=Math.cos(a*e),c=Math.sin(a*e),l=(this.velocity+i*r)/a;this.value=t+o*(r*s+l*c),this.velocity=o*(this.velocity*s-(i*l+r*a)*c)}}kick(e,t=0){this.pendingImpulse+=e*this.impulsePerUnitPeak,this.pendingLead=Math.max(this.pendingLead,t)}shift(e){this.value+=e}overrule(e,t){this.value=e,Math.abs(t)>Math.abs(this.velocity)&&(this.velocity=t)}reset(){this.value=0,this.velocity=0,this.pendingImpulse=0,this.pendingLead=0}},s2=0,c2=1;function l2(e,t){let n=e.prevPosition.y-e.position.y;return B.clamp(n/(t*i1.fixedDt),s2,c2)}function u2(e,t){e.fallSpeed>0&&(e.strikesAt=l2(t,e.fallSpeed))}function d2(e,t){if(!((e.mode===`ground`&&e.grounded||e.mode===`wallrun`)&&e.speed>=a2))return e.stridePhase;let n=i1.strideBase+i1.stridePerSpeed*e.speed,r=Math.PI*e.speed*i1.fixedDt/n;return e.stridePhase-(1-t)*r}function f2(e,t,n,r,i){return n>iy?(r-t)/n:n<-.001?(i-e)/n:t>r&&e<i?-1/0:1/0}function p2(e,t){let n=e.wallNormal,r=Math.hypot(n.x,n.z);return r<1e-4?e.wallSide:-(n.x*Math.cos(t)-n.z*Math.sin(t))/r}var m2=class{world;camera;reduceMotion=!1;speedSpring=new o2(6.5);fovKick=new o2(10);strafeRoll=new o2(11);wallTilt=new o2(py);slideLean=new o2(14);takeoff=new o2(15,.42);landing=new o2(18);bump=new o2(38,.3);headLag=new o2(40);bobAmplitude=0;actionPitch=0;actionRoll=0;bumpDirection=1;headTracked=!1;lastFeetY=0;lastEyeHeight=0;wasGrounded=!1;wasVaulting=!1;overhead=[];queuedKicks=[];touchdownSpeed=0;constructor(e,t){this.world=t,this.camera=new pu(gv,e,_v,vv),this.camera.rotation.order=`YXZ`}setReduceMotion(e){this.reduceMotion=e}setAspect(e){this.camera.aspect=e,this.camera.updateProjectionMatrix()}beginTick(e){let t=this.queuedKicks;for(let n=0;n<t.length;n++){let r=t[n];r.ticksSince===0&&u2(r,e),r.ticksSince++}this.touchdownSpeed=0}handlePlayerEvent(e){if(e.type===`land`&&(this.touchdownSpeed=e.impact),!this.reduceMotion)switch(e.type){case`jump`:this.queueKick(this.takeoff,-.035*(e.kind===`wall`?_y:1),s2);break;case`land`:{let t=B.clamp((e.impact-by)/13,0,1)**xy;t>0&&this.queueKick(this.landing,-.16*t,c2,e.impact);break}case`slideStart`:this.queueKick(this.fovKick,Sv,s2);break;case`wallRunStart`:this.queueKick(this.fovKick,Cv,s2);break;case`bump`:{let t=B.clamp(e.speedLost/n2,r2,1);this.queueKick(this.bump,t*this.bumpDirection,c2),this.bumpDirection=-this.bumpDirection}}}queueKick(e,t,n,r=0){this.queuedKicks.push({spring:e,peak:t,ticksSince:0,strikesAt:n,fallSpeed:r})}releaseKicks(e,t){let n=this.queuedKicks,r=0;for(let i=0;i<n.length;i++){let a=n[i];a.ticksSince===0&&u2(a,e);let o=(a.ticksSince-a.strikesAt+t)*i1.fixedDt;o>=0?a.spring.kick(a.peak,o):n[r++]=a}n.length=r}update(e,t,n,r,i){let{mode:a}=t,o=Math.cos(n),s=-Math.sin(n);this.releaseKicks(t,i);let c=B.clamp((t.speed-i1.runSpeed)/(bv-i1.runSpeed),0,1),l=B.clamp(this.speedSpring.step(e,c),0,1);this.fovKick.step(e);let u=a===`ground`&&t.grounded?ay*Math.min(t.speed/i1.sprintSpeed,oy):0;this.bobAmplitude=B.damp(this.bobAmplitude,u,u>this.bobAmplitude?ly:uy,e);let d=d2(t,i)-cy,f=-Math.cos(2*d)*this.bobAmplitude,p=Math.sin(d)*this.bobAmplitude*sy,m=t.velocity.x*o+t.velocity.z*s,h=a===`ground`||a===`air`?-B.clamp(m/i1.runSpeed,-1,1)*dy:0;this.strafeRoll.step(e,h);let g=a===`wallrun`?p2(t,n):0;this.wallTilt.step(e,-g*fy,a===`wallrun`?py:my),this.slideLean.step(e,+(a===`slide`));let _=0,v=0;if(a===`vault`){let e=Math.sin(Math.PI*B.clamp(t.actionProgress,0,1));_=-Sy*e,v=Cy*e}else if(a===`mantle`){let e=B.clamp(t.actionProgress,0,1);_=-wy*Math.sin(Math.PI*e**Ty)}this.actionPitch=B.damp(this.actionPitch,_,Ey,e),this.actionRoll=B.damp(this.actionRoll,v,Ey,e),this.takeoff.step(e);let y=Math.max(this.landing.step(e),-.16),b=this.bump.step(e),x=t.prevPosition,S=t.position,C=x.x+(S.x-x.x)*i,w=x.y+(S.y-x.y)*i+this.touchdownOffset(t,i),T=x.z+(S.z-x.z)*i,E=t.prevEyeHeight+(t.eyeHeight-t.prevEyeHeight)*i,D=this.easeHead(e,t,C,w,T,E),O=+!this.reduceMotion,k=D+O*(f+this.takeoff.value+y),A=O*(p+b*t2),ee=O*(y/vy*yy+this.slideLean.value*hy+this.actionPitch),j=O*(this.strafeRoll.value+this.wallTilt.value+this.slideLean.value*gy+this.actionRoll+b*e2);this.camera.position.set(C+o*A,w+E+k,T+s*A),this.camera.rotation.set(B.clamp(r+ee,-i2,i2),n,j);let te=gv+yv*l*(this.reduceMotion?xv:1)+O*this.fovKick.value;this.applyFov(te)}reset(){this.speedSpring.reset(),this.fovKick.reset(),this.strafeRoll.reset(),this.wallTilt.reset(),this.slideLean.reset(),this.takeoff.reset(),this.landing.reset(),this.bump.reset(),this.headLag.reset(),this.queuedKicks.length=0,this.touchdownSpeed=0,this.headTracked=!1,this.bobAmplitude=0,this.actionPitch=0,this.actionRoll=0,this.bumpDirection=1,this.camera.rotation.z=0,this.applyFov(gv)}touchdownOffset(e,t){if(this.touchdownSpeed<=0)return 0;let n=e.prevPosition.y-e.position.y;if(n<=0)return 0;let r=l2(e,this.touchdownSpeed);return t<r?-t*n*(1/r-1):-(1-t)*n}easeHead(e,t,n,r,i,a){let o=this.headLag,s=t.mode===`vault`;this.headTracked&&!s&&!this.wasVaulting&&(t.grounded?this.wasGrounded&&r>this.lastFeetY-ey&&o.shift(this.lastFeetY+this.lastEyeHeight-r-a):o.shift(this.lastEyeHeight-a)),this.headTracked=!0,this.lastFeetY=r,this.lastEyeHeight=a,this.wasGrounded=t.grounded,this.wasVaulting=s;let c=o.value;if(o.step(e),c>Ev){let s=r+a,l=t.velocity.x,u=t.velocity.z,d=l*Tv,f=u*Tv,p=n-ny,m=n+ny,h=i-ny,g=i+ny,_=this.overhead,v=this.world.collect(p+Math.min(d,0),s+ty,h+Math.min(f,0),m+Math.max(d,0),s+c+ry,g+Math.max(f,0),_),y=1/0,b=0;for(let t=0;t<v;t++){let n=_[t],r=n.minY-ry-s,i=Math.max(f2(p,m,l,n.minX,n.maxX),f2(h,g,u,n.minZ,n.maxZ)),a=Math.min(-f2(p,m,-l,n.minX,n.maxX),-f2(h,g,-u,n.minZ,n.maxZ));if(i>=a||a<=0)continue;let o=Math.max(i,0),d=o>0?(r-c)/(o+e):0,f=Math.max(o>0?c+d*e:r,0);f<y&&(y=f,b=d)}o.value>y&&o.overrule(y,b)}return o.value}applyFov(e){Math.abs(e-this.camera.fov)<=wv||(this.camera.fov=e,this.camera.updateProjectionMatrix())}};function h2(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new bo;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=g2(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=g2(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function g2(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new io(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}var q={skyZenith:4159923,skyMid:9419478,skyHorizon:0xffd9a8,sunGlow:0xfff0cf,haze:0xf3cfa6,cloud:0xfff4e2,sunLight:0xffd9a6,skyLight:0xb9d4ee,groundLight:0xd9b48a,plaster:0xf0e7d3,sandstone:0xdcc59f,concrete:0xbfb5a5,roof:0xe6dcc8,paver:0xc9bda6,metal:0xcfc8bb,metalDark:4866104,grate:3025447,solar:1713206,foliage:7573839,wood:0xa9794d,street:5196357,glassBronze:0xb28c5c,glassSmoke:2962491,facadeIvory:0xe9dfca,facadeSand:0xd3ba92,facadeConcrete:0xb5ab9c,windowDark:3817544,windowWarm:0xe2a45c,accent:47042,accentBright:3139306,accentDeep:32652,uiInk:1776152,uiPaper:0xf6f0e3,uiMuted:9275003};function _2(e){return`#${q[e].toString(16).padStart(6,`0`)}`}var v2=4409938,y2=3356735,b2=0xcfc4ae,x2=8022355,S2=4143670,C2=4866876,w2=9931385,T2=8221027,E2=3683375,e4=5923435,t4=4538686,n4=0xefe6d3,r4=0xd8cfbc,i4=0xcfc4ae,a4=60,o4=.01,s4=10,c4=Math.tan(B.degToRad(a4/2)),l4=1.25,u4=2.4,d4=.092,f4=.044,p4=1.55,m4=1.95,h4=.05,g4=new H(-.034,-.006,-.03),_4=.44,v4=0,y4=-.05,b4=-.6,x4=.15,S4=new H(.27,-.44,-.06),C4=new H(0,0,-1),w4=.004,T4=6.4,E4=8.3,e3=.85,t3=.01,n3=.03,r3=.018,i3=.2,a3=.46,o3=.3,s3=.5,c3=.94,l3=.095,u3=.44,d3=.44,f3=.07,p3=.034,m3=.1,h3=.058,g3=.3,_3=.176,v3=.62,y3=.3,b3=.876,x3=.1,S3=.13,C3=.2,w3=.36,T3=i1.standEyeHeight-w3-c3,E3=1.7,e6=.17,t6=.16,n6=.72,r6=.86,i6=.07,a6=.09,o6=.55,s6=1,c6=.24,l6=r6+c6*Math.cos(s6)+f3*Math.sin(s6),u6=a6+c6*Math.sin(s6)-f3*Math.cos(s6),d6=B.degToRad(8),f6=1.5,p6=.4,m6=.28,h6=.15,g6=.03,_6=.13,v6=2.5,y6=B.degToRad(34),b6=B.degToRad(30),x6=.12,S6=.03,C6=1,w6=-1.3,T6=.5,E6=.08,eb=1,tb=new H(.45,.55,.7).normalize(),nb=7.6,rb=1.35,ib=[.15,.5],ab=220,ob=14,sb=Math.PI*2,cb=new Tr,lb=new bn,ub=new H,db=new H,fb={sx:.8,sy:-2,depth:.6,yaw:.15,pitch:.3,twist:-1.2,extend:0,curl:.5},pb=0,mb=1,hb=2,gb=3,_b=4,vb=5,yb=6,bb=7,xb=[[10,13],[12,12],[7,11],[17,12],[22,13],[30,14],[42,16]];function Sb(e,t){e.sx=t.sx,e.sy=t.sy,e.depth=t.depth,e.yaw=t.yaw,e.pitch=t.pitch,e.twist=t.twist,e.extend=t.extend,e.curl=t.curl}function Cb(e){return B.smoothstep(e,T4,E4)}function wb(e,t,n){e.sx+=(t.sx-e.sx)*n,e.sy+=(t.sy-e.sy)*n,e.depth+=(t.depth-e.depth)*n,e.yaw+=(t.yaw-e.yaw)*n,e.pitch+=(t.pitch-e.pitch)*n,e.twist+=(t.twist-e.twist)*n,e.extend+=(t.extend-e.extend)*n,e.curl+=(t.curl-e.curl)*n}function Tb(e,t){return B.euclideanModulo(t-e+Math.PI,sb)-Math.PI}function Eb(e,t,n=t){let r=e.index?e.toNonIndexed():e;r!==e&&e.dispose(),r.deleteAttribute(`uv`);let i=new W(t),a=new W(n),o=r.getAttribute(`normal`),s=r.getAttribute(`position`).count,c=new Float32Array(s*3);for(let e=0;e<s;e++)(o.getY(e)<-.5?a:i).toArray(c,e*3);return r.setAttribute(`color`,new io(c,3)),r}function e8(e,t){let n=e.getAttribute(`normal`),r=e.getAttribute(`color`);for(let e=0;e<r.count;e++){let i=1-t*Math.abs(n.getX(e));r.setXYZ(e,r.getX(e)*i,r.getY(e)*i,r.getZ(e)*i)}return e}function t8(e){let t=h2(e);for(let t of e)t.dispose();return t}function n8(e,t,n,r=1){let i=new hc(t,e,n,8,1,!1,Math.PI/8);return i.translate(0,n/2,0),i.scale(1,1,r),i.rotateX(-Math.PI/2),i}function r8(e,t,n,r=1,i=1){let a=new mc(e,t,n),o=a.getAttribute(`position`);for(let e=0;e<o.count;e++)o.getZ(e)<0&&o.setXY(e,o.getX(e)*r,o.getY(e)*i);return a.translate(0,0,-n/2),a}var i8=[{width:.0205,outerLength:.041,restCurl:0},{width:.0215,outerLength:.047,restCurl:.05},{width:.0205,outerLength:.042,restCurl:.11},{width:.018,outerLength:.031,restCurl:.19}],a8=.12;function o8(){let e=Eb(n8(.06,.05,1),v2),t=t8([Eb(n8(.047,.033,.248,.8),v2),Eb(new vc(.049,1),v2),Eb(n8(.0365,.036,.03,.8).translate(0,0,-.218),y2)]),n=t8([Eb(n8(.033,.032,.036,.7).translate(0,0,.016),b2),Eb(r8(.064,.035,d4,1.33,.83),x2,S2),Eb(r8(.08,.006,.026,1.02,.7).translate(.001,.0125,-.068),C2)]),r=t8([Eb(r8(.026,.024,h4,.84,.84),x2),Eb(r8(.0215,.02,.034,.8,.72).rotateX(-.1).rotateY(-.4).translate(0,0,-.05*.92),x2)]),i=[],a=[],o=.001-i8.reduce((e,t)=>e+t.width,0)/2;for(let e of i8){let t=o+e.width/2;o+=e.width,i.push(Eb(r8(e.width-6e-4,.0195,.048,.96,.93),x2).rotateX(-e.restCurl).translate(t,0,.002));let n=Math.sin(e.restCurl)*f4,r=(1-Math.cos(e.restCurl))*f4;a.push(Eb(r8(e.width-.0014,.0182,e.outerLength,.8,.7),x2).rotateX(-(e.restCurl+a8)).translate(t,-n,r))}return{upperArm:e,forearm:t,hand:n,thumb:r,fingers:t8(i),fingertips:t8(a)}}function s8(e,t,n,r,i){let a=new hc(t,e,r-n,8,1,!1,Math.PI/8);return a.scale(1,1,i),a.translate(0,(n+r)/2,0),a}function c8(e,t,n,r,i,a,o){let s=new mc(1,1,1),c=s.getAttribute(`position`);for(let s=0;s<c.count;s++){let l=c.getZ(s)<0;c.setXYZ(s,c.getX(s)*(l?r:n),c.getY(s)>0?l?o:a:i,l?t:e)}return s}function l8(){let e=.07,t=.1,n=e8(t8([Eb(s8(.15,.16999999999999998,-.1,e,v3),w2),Eb(s8(.173,.173,e,t,v3),E2),Eb(s8(_3,.172,t,C3,v3),e4)]),g3),r=e8(Eb(n8(m3,h3,u3).rotateX(-Math.PI/2),w2),g3),i=e8(t8([Eb(n8(.056,.04,d3).rotateX(-Math.PI/2),w2),Eb(new vc(.059000000000000004,1),w2),Eb(n8(.046,.045,.05).rotateX(-Math.PI/2).translate(0,-.35600000000000004,0),T2)]),g3),a=-.07,o=-.04000000000000001,s=-.04400000000000001,c=t8([Eb(c8(.095,.066,.062,.098,a,o,o),n4),Eb(c8(.066,-.11,.098,.136,a,o,o),n4),Eb(c8(-.11,-.19,.136,.124,a,o,o),n4),Eb(c8(-.19,-.226,.124,.094,a,o,-.04300000000000001),n4),Eb(c8(-.226,-.24,.094,.05,a,-.04300000000000001,-.046000000000000006),n4),Eb(c8(.084,.056,.048,.082,s,.042,p3),t4),Eb(c8(.056,-.03,.082,.106,s,p3,.03),t4),Eb(c8(-.03,-.14,.106,.112,s,.03,-.004),t4),Eb(c8(-.14,-.186,.112,.106,s,-.004,-.014),t4),Eb(c8(-.186,-.216,.106,.08,s,-.014,-.022),r4),Eb(c8(-.216,-.229,.08,.042,s,-.022,-.028),r4),Eb(c8(-.05,-.136,.048,.04,o,.03,.001),i4),Eb(c8(-.036,-.062,.054,.05,o,.05,.03),i4)]),l=new mc(1,T3,1),u=l.getAttribute(`position`);for(let e=0;e<u.count;e++){let t=u.getY(e)>0;u.setX(e,u.getX(e)*(t?.4:.3)),u.setZ(e,u.getZ(e)*(t?.21:.18))}return{waist:n,thigh:r,shin:i,shoe:c,shadowTrunk:t8([l.translate(0,T3/2,0),new mc(.44,.2,.2).translate(0,T3+.1,0),new mc(.11,.1,.11).translate(0,T3+.23,-.02),new mc(.19,.23,.21).translate(0,T3+.37,-.04)]),shadowArm:t8([new mc(.085,.3,.09).translate(0,-.15,0),new mc(.075,.075,.28).translate(0,-.3,-.125)]),shadowThigh:n8(.082*E3,h3*E3,u3).rotateX(-Math.PI/2),shadowShin:t8([n8(h3*E3,.04*E3,d3).rotateX(-Math.PI/2),new mc(.15,.11,.3).translate(0,-.455,-.07)])}}var u8=class{root=new gi;pose={...fb};layerWeights=[];upperArm;forearm;hand;thumb;fingers;fingertips;constructor(e,t,n){this.upperArm=new _s(e.upperArm,t),this.forearm=new _s(e.forearm,t),this.hand=new _s(e.hand,t),this.thumb=new _s(e.thumb,t),this.fingers=new _s(e.fingers,t),this.fingertips=new _s(e.fingertips,t),this.upperArm.position.copy(S4),this.hand.position.z=-.26,this.thumb.position.copy(g4),this.thumb.rotation.order=`YXZ`,this.thumb.rotation.z=x4,this.fingers.position.z=-.092,this.fingertips.position.z=-.044,this.fingers.add(this.fingertips),this.hand.add(this.thumb,this.fingers),this.forearm.add(this.hand),this.root.add(this.upperArm,this.forearm),n&&(this.root.scale.x=-1),this.root.visible=!1;for(let e=0;e<bb;e++)this.layerWeights.push(new o2(xb[e][0]))}apply(e){let t=this.pose,n=c4*t.depth;db.set(t.sx*n*e,t.sy*n,-t.depth),this.forearm.quaternion.setFromEuler(cb.set(t.pitch,t.yaw,t.twist,`YXZ`)),ub.copy(C4).applyQuaternion(this.forearm.quaternion),this.forearm.position.copy(db).addScaledVector(ub,-.26),this.hand.rotation.x=t.extend,this.fingers.rotation.x=-t.curl*p4,this.fingertips.rotation.x=-t.curl*m4,this.thumb.rotation.x=B.lerp(y4,b4,t.curl),this.thumb.rotation.y=B.lerp(_4,v4,t.curl),ub.copy(this.forearm.position).sub(S4);let r=Math.max(ub.length(),.001);this.upperArm.scale.z=r,this.upperArm.quaternion.setFromUnitVectors(C4,ub.divideScalar(r))}reset(){for(let e of this.layerWeights)e.reset();Sb(this.pose,fb),this.root.visible=!1}},d8=class{hipX;thigh;shin;foot;shadowThigh;shadowShin;constructor(e,t,n,r,i,a){this.hipX=a,this.thigh=new _s(n.thigh,r),this.shin=new _s(n.shin,r),this.foot=new _s(n.shoe,r),this.foot.name=`shoe`,this.foot.rotation.order=`YXZ`;for(let t of[this.thigh,this.shin,this.foot])t.receiveShadow=!0,e.add(t);this.shadowThigh=new _s(n.shadowThigh,i),this.shadowShin=new _s(n.shadowShin,i);for(let e of[this.shadowThigh,this.shadowShin])e.castShadow=!0,t.add(e)}solve(e,t,n,r,i,a){let o=n-e,s=r-t,c=Math.hypot(o,s);c>1e-5?(o/=c,s/=c):(o=-1,s=0);let l=B.clamp(c,y3,b3),u=(u3*u3+l*l-d3*d3)/(2*u3*l),d=Math.acos(B.clamp(u,-1,1)),f=Math.cos(d),p=Math.sin(d),m=o*f-s*p,h=o*p+s*f,g=e+m*u3,_=t+h*u3,v=e+o*l,y=t+s*l;this.thigh.position.set(this.hipX,e,t),this.thigh.rotation.x=Math.atan2(-h,-m),this.shin.position.set(this.hipX,g,_),this.shin.rotation.x=Math.atan2(_-y,g-v),this.foot.position.set(this.hipX,v,y),this.foot.rotation.set(i,a,0),this.shadowThigh.position.copy(this.thigh.position),this.shadowThigh.rotation.x=this.thigh.rotation.x,this.shadowShin.position.copy(this.shin.position),this.shadowShin.rotation.x=this.shin.rotation.x}},f8=class{world;viewScene=new Ti;viewCamera;worldGroup=new gi;armGeometry=o8();bodyGeometry=l8();armMaterial=new il({vertexColors:!0,flatShading:!0,fog:!1});bodyMaterial=new il({vertexColors:!0,flatShading:!0,alphaToCoverage:!0,emissive:q.groundLight,emissiveIntensity:.09});dissolveChosen=!1;casterMaterial=new as({colorWrite:!1,depthWrite:!1});sunLight=new gu(q.sunLight,nb);skyLight=new tu(q.skyLight,q.groundLight,1.6*rb);sunDirection=tb.clone();sunIntensity=nb;sunShare=1;litLike=null;armsRoot=new gi;arms;armTargets=new Float32Array(bb);layerPose={...fb};stridePose={...fb};swayX=new o2(13);swayY=new o2(13);armJolt=new o2(17,.55);bodyRoot=new gi;figure=new gi;drawnBody=new gi;waist;shadowTrunk;chest=new gi;legs;shadowArms;strideBlend=new o2(15);tuckBlend=new o2(15);hangBlend=new o2(15);reduceMotion=!1;layoutAspect=16/9;clock=0;vaultProgress=0;mantleProgress=0;stridePhase=0;legPhase=0;heading=0;lookingDown=!1;reveal=0;lastYaw=0;lastPitch=0;tracking=!1;constructor(e,t){this.world=t,this.viewCamera=new pu(a4,e,o4,s4),this.layoutAspect=B.clamp(e,l4,u4),this.arms=[new u8(this.armGeometry,this.armMaterial,!0),new u8(this.armGeometry,this.armMaterial,!1)],this.armsRoot.add(this.arms[0].root,this.arms[1].root),this.viewScene.add(this.armsRoot,this.sunLight,this.skyLight),this.bodyMaterial.onBeforeRender=e=>this.chooseDissolve(e),this.waist=new _s(this.bodyGeometry.waist,this.bodyMaterial),this.waist.name=`waist`,this.waist.receiveShadow=!0,this.drawnBody.add(this.waist),this.drawnBody.visible=!1;let n=new gi;this.shadowTrunk=new _s(this.bodyGeometry.shadowTrunk,this.casterMaterial),this.shadowTrunk.castShadow=!0,this.shadowArms=[new _s(this.bodyGeometry.shadowArm,this.casterMaterial),new _s(this.bodyGeometry.shadowArm,this.casterMaterial)],this.shadowArms.forEach((e,t)=>{e.castShadow=!0,e.position.set(t===0?-.255:.255,.16,0)}),this.chest.add(this.shadowArms[0],this.shadowArms[1]),n.add(this.shadowTrunk,this.chest),this.legs=[-.095,l3].map(e=>new d8(this.drawnBody,n,this.bodyGeometry,this.bodyMaterial,this.casterMaterial,e)),this.figure.add(this.drawnBody,n),this.bodyRoot.add(this.figure),this.worldGroup.add(this.bodyRoot)}setReduceMotion(e){this.reduceMotion=e}setAspect(e){e>0&&(this.viewCamera.aspect=e,this.viewCamera.updateProjectionMatrix(),this.layoutAspect=B.clamp(e,l4,u4))}setVisible(e){this.armsRoot.visible=e,this.bodyRoot.visible=e}matchLighting(e,t){this.sunLight.color.copy(e.color),this.sunIntensity=e.intensity,this.skyLight.color.copy(t.color),this.skyLight.groundColor.copy(t.groundColor),this.skyLight.intensity=t.intensity*rb,ub.copy(e.position).sub(e.target.position),ub.lengthSq()>1e-8&&this.sunDirection.copy(ub).normalize()}adoptSceneLights(){let e=this.worldGroup.parent;if(e===this.litLike||(this.litLike=e,!e))return;let t=null,n=null;for(let r of e.children)r instanceof gu?t??=r:r instanceof tu&&(n??=r);t&&n&&this.matchLighting(t,n)}handlePlayerEvent(e){if(!this.reduceMotion)switch(e.type){case`land`:this.armJolt.kick(-.05*B.clamp(e.impact/i1.hardLandingSpeed,.15,1));break;case`jump`:this.armJolt.kick(r3);break;case`bump`:this.armJolt.kick(-.014)}}update(e,t,n,r,i,a){this.clock+=e,this.stridePhase=d2(t,a),t.mode===`vault`?this.vaultProgress=t.actionProgress:this.vaultProgress>0&&(this.vaultProgress=1),t.mode===`mantle`&&(this.mantleProgress=t.actionProgress);let o=!this.tracking;o&&(this.heading=r,this.lastYaw=r,this.lastPitch=i,this.tracking=!0),this.adoptSceneLights(),this.updateViewLights(e,n,o),this.updateArms(e,t,r,i),this.updateBody(e,t,n,r,i,a),this.lastYaw=r,this.lastPitch=i}reset(){for(let e of this.arms)e.reset();this.swayX.reset(),this.swayY.reset(),this.armJolt.reset(),this.armsRoot.position.set(0,0,0),this.strideBlend.reset(),this.tuckBlend.reset(),this.hangBlend.reset(),this.vaultProgress=0,this.mantleProgress=0,this.legPhase=0,this.lookingDown=!1,this.reveal=0,this.drawnBody.visible=!1,this.tracking=!1}dispose(){for(let e of Object.values(this.armGeometry))e.dispose();for(let e of Object.values(this.bodyGeometry))e.dispose();this.armMaterial.dispose(),this.bodyMaterial.dispose(),this.casterMaterial.dispose(),this.sunLight.dispose(),this.skyLight.dispose(),this.viewScene.clear(),this.worldGroup.clear()}updateViewLights(e,t,n){lb.copy(t.quaternion).invert(),this.sunLight.position.copy(this.sunDirection).applyQuaternion(lb),this.skyLight.position.set(0,1,0).applyQuaternion(lb);let r=t.position,i=this.sunDirection,a=0;for(let e of ib)this.world.raycast(r.x,r.y-e,r.z,i.x,i.y,i.z,ab)||a++;let o=a/ib.length;this.sunShare=n?o:B.damp(this.sunShare,o,ob,e),this.sunLight.intensity=this.sunIntensity*this.sunShare}updateArms(e,t,n,r){let i=0,a=0;if(!this.reduceMotion&&e>1e-5){let t=Tb(this.lastYaw,n)/e,o=(r-this.lastPitch)/e;i=B.clamp(t*t3,-.03,n3),a=B.clamp(-o*t3,-.03,n3)}this.armsRoot.position.set(this.swayX.step(e,i),this.swayY.step(e,a)+this.armJolt.step(e),0);let o=0;if(t.mode===`wallrun`){let e=p2(t,n);o=Math.abs(e)>.2?Math.sign(e):t.wallSide}for(let n=0;n<2;n++){let r=this.arms[n],i=n===0?-1:1;this.chooseArmLayers(t,i,o),Sb(r.pose,fb);let a=0;for(let n=0;n<bb;n++){let o=r.layerWeights[n],s=this.armTargets[n],c=xb[n][s>o.value?0:1],l=B.clamp(o.step(e,s,c),0,1);l<1e-4||(this.evaluateArmLayer(n,i,t,this.layerPose),wb(r.pose,this.layerPose,l),a=Math.max(a,l))}r.root.visible=a>w4,r.root.visible&&r.apply(this.layoutAspect)}}chooseArmLayers(e,t,n){let r=this.armTargets;r.fill(0);let i=Cb(e.speed);switch(e.mode){case`ground`:e.grounded&&(r[pb]=i);break;case`air`:e.airTime>e3&&e.velocity.y<-8?r[hb]=1:r[mb]=i;break;case`slide`:r[gb]=1;break;case`wallrun`:t===n?r[_b]=1:r[mb]=.85;break;case`mantle`:r[vb]=1;break;case`vault`:r[yb]=1,r[pb]=i}}evaluateArmLayer(e,t,n,r){let i=+!this.reduceMotion;switch(e){case pb:{let e=t*Math.cos(this.stridePhase),n=this.reduceMotion?i3:a3;r.sx=.8-.02*e,r.sy=(this.reduceMotion?-.72:-.6)-n*(1-e),r.depth=.56+.07*e,r.yaw=.16,r.pitch=.32+.16*e*i,r.twist=-.1,r.extend=.08,r.curl=.96;break}case mb:{let e=B.clamp(n.velocity.y/9,-1,1)*i;r.sx=.84,r.sy=-.8+.08*e,r.depth=.54,r.yaw=-.12,r.pitch=.16+.12*e,r.twist=.35,r.extend=.05,r.curl=.1;break}case hb:{let e=this.clock*8.5+(t>0?0:2.1);r.sx=.86+.03*Math.cos(e)*i,r.sy=-.42+.14*Math.sin(e)*i,r.depth=.56,r.yaw=-.1,r.pitch=.95+.2*Math.sin(e+1)*i,r.twist=.25,r.extend=.15,r.curl=.12;break}case gb:{let e=Math.sin(this.clock*5.3+t)*.02*i;r.sx=.84,r.sy=-.8+e,r.depth=.5,r.yaw=-.42,r.pitch=.08,r.twist=.35,r.extend=.1,r.curl=.1;break}case _b:r.sx=.86,r.sy=-.46,r.depth=.58,r.yaw=-.83,r.pitch=.68,r.twist=.97,r.extend=.61,r.curl=.06;break;case vb:{let e=B.smoothstep(this.mantleProgress,.12,.92);r.sx=.8,r.sy=.3-1.95*e,r.depth=.58-.05*e,r.yaw=.08,r.pitch=1.3-1.75*e,r.twist=0,r.extend=-.45+1.05*e,r.curl=.4-.25*e;break}case yb:{let e=B.smoothstep(this.vaultProgress,.4,1);r.sx=.58+.1*e,r.sy=-.9-o3*e,r.depth=.56-.14*e,r.yaw=.2,r.pitch=-.2-.25*e,r.twist=.2,r.extend=.5+.3*e,r.curl=.05;let i=Cb(n.speed)*B.smoothstep(this.vaultProgress,s3,1);i>0&&(this.evaluateArmLayer(pb,t,n,this.stridePose),wb(r,this.stridePose,i))}}}chooseDissolve(e){this.dissolveChosen||(this.dissolveChosen=!0,e.getContextAttributes().antialias||(this.bodyMaterial.alphaToCoverage=!1,this.bodyMaterial.alphaHash=!0,this.bodyMaterial.needsUpdate=!0))}updateBody(e,t,n,r,i,a){let{mode:o}=t;this.bodyRoot.position.lerpVectors(t.prevPosition,t.position,a);let s=n.position.y-this.bodyRoot.position.y,c=(o===`slide`||o===`wallrun`)&&t.speed>1.5?Math.atan2(-t.velocity.x,-t.velocity.z):r;this.heading+=Tb(this.heading,c)*(1-Math.exp(-18*e)),this.bodyRoot.rotation.y=this.heading;let l=B.smoothstep((i1.standEyeHeight-s)/(i1.standEyeHeight-i1.slideEyeHeight),0,1),u=1-l,d=B.clamp(this.strideBlend.step(e,+(o===`ground`||o===`wallrun`)),0,1),f=B.clamp(this.tuckBlend.step(e,+(o===`air`||o===`vault`)),0,1),p=B.clamp(this.hangBlend.step(e,+(o===`mantle`)),0,1);(o===`ground`||o===`wallrun`)&&(this.legPhase=this.stridePhase);let m=Math.min(t.speed/i1.sprintSpeed,1.15)*d*u,h=d*u*(1-B.smoothstep(t.speed,0,v6)),g=B.lerp(c3,e6,l),_=B.lerp(x3+S3*m,-.28,l),v=eb*l,y=Tb(this.heading,r),b=Math.cos(y),x=.5*d*u*Math.max(b,0)*this.hipRetreat(n,s,g,_,v,y),S=Math.sqrt(b3*b3-(x+g6)**2),C=Math.min(g,f3+S),w=Math.max(this.hipRetreat(n,s,C,_,v,y),l*this.sitBack(n,s,(l6-_)*b)),T=_+w*b;this.figure.position.x=w*Math.sin(y);let E=Math.max(s-w3,C+.1),D=B.lerp(x3,t6,l)+T6*w*b,O=Math.atan2(D-T,E-C);this.waist.position.set(0,C,T),this.waist.rotation.x=v,this.shadowTrunk.position.set(0,C,T),this.shadowTrunk.rotation.x=O,this.shadowTrunk.scale.y=Math.hypot(E-C,D-T)/T3,this.chest.position.set(0,E,D),this.chest.rotation.x=O;let k=o===`vault`?1:B.clamp(.55+t.velocity.y*.05,.2,1),A=p*B.smoothstep(this.mantleProgress,.55,1);for(let e=0;e<2;e++){let t=e===0,n=this.legPhase+(t?0:Math.PI),r=Math.cos(n),i=Math.sin(n),a=f3+m6*m*Math.max(0,-i),o=T-x-p6*m*(r+.1)+h*(t?-.03:g6),s=m*(-.2+.4*r+.2*i);a=B.lerp(a,f3,p),o=B.lerp(o,T+(t?-.03:.04),p),s=B.lerp(s,-.5,p),a=B.lerp(a,h6,f),o=B.lerp(o,T-(t?.24:.13),f),s=B.lerp(s,-.15,f);let c=Math.max(f*k,t?A:0);a=B.lerp(a,t?.3:.46,c),o=B.lerp(o,T+(t?-.52:.3),c),s=B.lerp(s,t?-.3:-.8,c),a=B.lerp(a,t?i6:a6,l),o=B.lerp(o,T-(t?n6:r6),l),s=B.lerp(s,t?o6:s6,l);let u=h*(t?_6:-.13);this.legs[e].solve(C,T,a,o,s,u)}let ee=.75*m*Math.cos(this.legPhase),j=1.5*Math.max(p,o===`vault`?f:0)-.9*l+.2*f;this.shadowArms[0].rotation.x=j-ee,this.shadowArms[1].rotation.x=j+ee;let te=!1;if(w>0){let e=this.bodyRoot.position,t=Math.sin(this.heading),n=Math.cos(this.heading),r=e.x+this.figure.position.x*n+T*t,i=e.z-this.figure.position.x*t+T*n;te=this.world.overlapsBounds(r-E6,e.y+C,i-E6,r+E6,e.y+C+C3,i+E6)}-i<b6||te?this.lookingDown=!1:-i>y6&&(this.lookingDown=!0);let M=e/x6;this.reveal=B.clamp(this.reveal+(this.lookingDown?M:-M),0,1),this.drawnBody.visible=this.reveal>0,this.bodyMaterial.opacity=this.reveal}hipRetreat(e,t,n,r,i,a){let o=Math.max(-e.rotation.x+B.degToRad(e.fov/2)-Math.PI/2,w6),s=Math.tan(o),c=t-(n+C3*Math.cos(i)),l=r+C3*Math.sin(i),u=_3*v3,d=Math.hypot(_3*Math.sin(a),u*Math.cos(a)),f=u*Math.sin(i),p=c*s+f*Math.abs(s)+d+S6;return B.clamp(p-l*Math.cos(a),0,C6)}sitBack(e,t,n){let r=-e.rotation.x+d6;if(r<=0)return 0;let i=(t-u6)/Math.tan(r);return B.clamp(n-i,0,f6)}};function p8(){return{fraction:1,collider:null,nx:0,ny:0,nz:0}}var m8=4,h8=4096,g8=4096,_8=32767,v8=65536,y8=1e-4;function b8(e){let t=Math.floor(e/m8);return t<-32767?-32767:t>_8?_8:t}function x8(e,t){return(e+_8)*v8+(t+_8)}var S8=class{id;flags;minX;minY;minZ;maxX;maxY;maxZ;stamp=0;constructor(e,t,n,r,i,a,o,s){this.id=e,this.flags=t,this.minX=n,this.minY=r,this.minZ=i,this.maxX=a,this.maxY=o,this.maxZ=s}},C8=class e{boxes=[];cells=new Map;oversized=[];queryStamp=0;scratch=[];gridMinX=1/0;gridMaxX=-1/0;gridMinZ=1/0;gridMaxZ=-1/0;rayDistance=0;rayBox=null;rayAxis=0;static fromBlueprint(t){let n=new e;for(let e of t.parts){if(!e.collide)continue;let t=Math.abs(e.sx)/2,r=Math.abs(e.sy)/2,i=Math.abs(e.sz)/2;n.addBox({minX:e.x-t,minY:e.y-r,minZ:e.z-i,maxX:e.x+t,maxY:e.y+r,maxZ:e.z+i},e.flags??0)}for(let e of t.colliders)n.addBox(e,e.flags??0);return n}get colliders(){return this.boxes}addBox(e,t=0){let n=new S8(this.boxes.length,t,Math.min(e.minX,e.maxX),Math.min(e.minY,e.maxY),Math.min(e.minZ,e.maxZ),Math.max(e.minX,e.maxX),Math.max(e.minY,e.maxY),Math.max(e.minZ,e.maxZ));this.boxes.push(n);let r=b8(n.minX),i=b8(n.maxX),a=b8(n.minZ),o=b8(n.maxZ);if((i-r+1)*(o-a+1)>h8)return this.oversized.push(n),n;for(let e=r;e<=i;e++)for(let t=a;t<=o;t++){let r=x8(e,t),i=this.cells.get(r);i?i.push(n):this.cells.set(r,[n])}return this.gridMinX=Math.min(this.gridMinX,r),this.gridMaxX=Math.max(this.gridMaxX,i),this.gridMinZ=Math.min(this.gridMinZ,a),this.gridMaxZ=Math.max(this.gridMaxZ,o),n}collect(e,t,n,r,i,a,o){let s=0,c=b8(e),l=b8(r),u=b8(n),d=b8(a);if((l-c+1)*(d-u+1)>g8){let c=this.boxes;for(let l=0;l<c.length;l++){let u=c[l];u.minX<r&&u.maxX>e&&u.minY<i&&u.maxY>t&&u.minZ<a&&u.maxZ>n&&(o[s++]=u)}return s}let f=this.oversized;for(let c=0;c<f.length;c++){let l=f[c];l.minX<r&&l.maxX>e&&l.minY<i&&l.maxY>t&&l.minZ<a&&l.maxZ>n&&(o[s++]=l)}let p=++this.queryStamp;for(let f=c;f<=l;f++)for(let c=u;c<=d;c++){let l=this.cells.get(x8(f,c));if(l)for(let c=0;c<l.length;c++){let u=l[c];u.stamp!==p&&(u.stamp=p,u.minX<r&&u.maxX>e&&u.minY<i&&u.maxY>t&&u.minZ<a&&u.maxZ>n&&(o[s++]=u))}}return s}overlapsBounds(e,t,n,r,i,a){let o=b8(e),s=b8(r),c=b8(n),l=b8(a),u=(s-o+1)*(l-c+1)<=g8,d=u?this.oversized:this.boxes;for(let o=0;o<d.length;o++){let s=d[o];if(s.minX<r&&s.maxX>e&&s.minY<i&&s.maxY>t&&s.minZ<a&&s.maxZ>n)return!0}if(!u)return!1;for(let u=o;u<=s;u++)for(let o=c;o<=l;o++){let s=this.cells.get(x8(u,o));if(s)for(let o=0;o<s.length;o++){let c=s[o];if(c.minX<r&&c.maxX>e&&c.minY<i&&c.maxY>t&&c.minZ<a&&c.maxZ>n)return!0}}return!1}sweepBounds(e,t,n,r,i,a,o,s,c,l){l.fraction=1,l.collider=null,l.nx=0,l.ny=0,l.nz=0;let u=Math.sqrt(o*o+s*s+c*c);if(!(u>0))return!1;let d=y8/u,f=this.scratch,p=this.collect(Math.min(e,e+o),Math.min(t,t+s),Math.min(n,n+c),Math.max(r,r+o),Math.max(i,i+s),Math.max(a,a+c),f);for(let u=0;u<p;u++){let p=f[u],m=-1/0,h=1/0,g=0;if(o>0)m=(p.minX-r)/o,h=(p.maxX-e)/o;else if(o<0)m=(p.maxX-e)/o,h=(p.minX-r)/o;else if(r<=p.minX||e>=p.maxX)continue;let _=-1/0,v=1/0;if(s>0)_=(p.minY-i)/s,v=(p.maxY-t)/s;else if(s<0)_=(p.maxY-t)/s,v=(p.minY-i)/s;else if(i<=p.minY||t>=p.maxY)continue;if(_>m&&(m=_,g=1),v<h&&(h=v),_=-1/0,v=1/0,c>0)_=(p.minZ-a)/c,v=(p.maxZ-n)/c;else if(c<0)_=(p.maxZ-n)/c,v=(p.minZ-a)/c;else if(a<=p.minZ||n>=p.maxZ)continue;_>m&&(m=_,g=2),v<h&&(h=v),m<-d||m>=h||(m<0&&(m=0),m>=l.fraction||(l.fraction=m,l.collider=p,l.nx=g===0?o>0?-1:1:0,l.ny=g===1?s>0?-1:1:0,l.nz=g===2?c>0?-1:1:0))}return l.collider!==null}raycast(e,t,n,r,i,a,o){let s=Math.sqrt(r*r+i*i+a*a);if(!(s>0)||!(o>0))return null;let c=r/s,l=i/s,u=a/s;this.rayDistance=o,this.rayBox=null,this.rayAxis=0;for(let r=0;r<this.oversized.length;r++)this.testRay(this.oversized[r],e,t,n,c,l,u);let d=++this.queryStamp,f=Math.floor(e/m8),p=Math.floor(n/m8),m=c>0?1:-1,h=u>0?1:-1,g=c===0?1/0:m8/Math.abs(c),_=u===0?1/0:m8/Math.abs(u),v=c===0?1/0:((c>0?(f+1)*m8:f*m8)-e)/c,y=u===0?1/0:((u>0?(p+1)*m8:p*m8)-n)/u;for(;;){if(f>=-32767&&f<=_8&&p>=-32767&&p<=_8){let r=this.cells.get(x8(f,p));if(r)for(let i=0;i<r.length;i++){let a=r[i];a.stamp!==d&&(a.stamp=d,this.testRay(a,e,t,n,c,l,u))}}if(this.rayDistance<=Math.min(v,y))break;if(v<y){if(f+=m,v+=g,m>0?f>this.gridMaxX:f<this.gridMinX)break}else if(p+=h,y+=_,h>0?p>this.gridMaxZ:p<this.gridMinZ)break}let b=this.rayBox;if(!b)return null;let x=this.rayAxis,S=(x===0?c:x===1?l:u)>0?-1:1;return{distance:this.rayDistance,collider:b,nx:x===0?S:0,ny:x===1?S:0,nz:x===2?S:0}}testRay(e,t,n,r,i,a,o){let s=-1/0,c=1/0,l=0;if(i!==0){let n=(e.minX-t)/i,r=(e.maxX-t)/i;s=Math.min(n,r),c=Math.max(n,r)}else if(t<=e.minX||t>=e.maxX)return;if(a!==0){let t=(e.minY-n)/a,r=(e.maxY-n)/a,i=Math.min(t,r);i>s&&(s=i,l=1),c=Math.min(c,Math.max(t,r))}else if(n<=e.minY||n>=e.maxY)return;if(o!==0){let t=(e.minZ-r)/o,n=(e.maxZ-r)/o,i=Math.min(t,n);i>s&&(s=i,l=2),c=Math.min(c,Math.max(t,n))}else if(r<=e.minZ||r>=e.maxZ)return;s<0||s>c||s>=this.rayDistance||(this.rayDistance=s,this.rayBox=e,this.rayAxis=l)}},w8={None:0,NoWallRun:1,NoLedge:2},J=1e-5,T8=1e-4,E8=.01,ex=.001,tx=3,nx=.3,rx=6;function ix(){return{blockedX:!1,blockedZ:!1,hitCeiling:!1,landed:!1,grounded:!1,stepOffset:0,depenetrated:!1}}function ax(e,t){return t===0?e.minX:t===1?e.minY:e.minZ}function ox(e,t){return t===0?e.maxX:t===1?e.maxY:e.maxZ}var sx=class{world;config;candidates=[];px=0;py=0;pz=0;height=0;sweepHit=!1;contactFace=0;contactTop=0;contactSideMin=0;contactSideMax=0;stepOffset=0;sideSpent=!1;rimsHold=!1;constructor(e,t){this.world=e,this.config=t}move(e,t,n,r,i,a,o,s){this.px=e.x,this.py=e.y,this.pz=e.z,this.height=i,this.stepOffset=0,this.rimsHold=s,o.blockedX=!1,o.blockedZ=!1,o.hitCeiling=!1,o.landed=!1,o.depenetrated=this.resolvePenetration(),a&&(n=0);let c=a,l=!1,u=Math.sqrt(t*t+n*n+r*r),d=Math.max(1,Math.ceil(u/this.config.maxSubstepDistance)),f=t/d,p=n/d,m=r/d,h=Math.abs(t)>=Math.abs(r),g=a?f:0,_=a?m:0;for(let e=0;e<d;e++)if(this.sideSpent=!1,h?(f!==0&&!o.blockedX&&(o.blockedX=this.moveHorizontal(0,f,_,!1)),m!==0&&!o.blockedZ&&!this.sideSpent&&(o.blockedZ=this.moveHorizontal(2,m,g,!0))):(m!==0&&!o.blockedZ&&(o.blockedZ=this.moveHorizontal(2,m,g,!1)),f!==0&&!o.blockedX&&!this.sideSpent&&(o.blockedX=this.moveHorizontal(0,f,_,!0))),c){let e=this.findGround(this.config.stepHeight+T8);e===-1/0?c=!1:(this.stepOffset+=e-this.py,this.py=e)}else p!==0&&!l&&this.moveVertical(p)&&(l=!0,p<0?(o.landed=!0,c=!0):o.hitCeiling=!0);e.x=this.px,e.y=this.py,e.z=this.pz,o.grounded=c,o.stepOffset=this.stepOffset}groundBelow(e,t){return this.px=e.x,this.py=e.y,this.pz=e.z,this.findGround(t)}isBoxFree(e,t,n,r){let i=this.config.radius;return!this.world.overlapsBounds(e-i+J,t+J,n-i+J,e+i-J,t+r-J,n+i-J)}canGrow(e,t,n){if(n<=t)return!0;let r=this.config.radius;return!this.world.overlapsBounds(e.x-r+J,e.y+t-J,e.z-r+J,e.x+r-J,e.y+n-J,e.z+r-J)}moveHorizontal(e,t,n,r){let i=t>0,a=t;for(let o=0;;o++){let s=this.sweepAxis(e,a);if(!this.sweepHit)return e===0?this.px+=a:this.pz+=a,!1;let c=i?this.contactFace-this.config.radius:this.contactFace+this.config.radius;if(e===0?this.px=c:this.pz=c,a-=s,o===tx)return!0;let l=this.cornerSideStep(e);if(this.tryStepUp(e,i)){Math.abs(a)<E8&&(a=i?E8:-.01);continue}if(l===0)return!0;let u=l*n<0;if(u&&Math.abs(n)>=Math.abs(t))return!0;let d=Math.abs(a),f=u&&r?Math.min(Math.abs(n),Math.abs(l)):0,p=Math.min(Math.abs(l)-f,d),m=f+p,h=e===0?2:0,g=l>0?m:-m;if(this.sweepAxis(h,g),this.sweepHit)return!0;if(h===0?this.px+=g:this.pz+=g,u&&!r&&(this.sideSpent=!0),m<Math.abs(l)||(a=i?d-p:p-d)===0)return!1}}cornerSideStep(e){let t=this.config.radius,n=e===0?this.pz:this.px,r=n-t,i=n+t;return this.contactSideMin>=i-nx?this.contactSideMin-i:this.contactSideMax<=r+nx?this.contactSideMax-r:0}tryStepUp(e,t){let n=this.contactTop-this.py;if(n<=0||n>this.config.stepHeight+1e-5)return!1;let r=this.config.radius,i=this.py+this.height;if(this.world.overlapsBounds(this.px-r+1e-5,i-1e-5,this.pz-r+1e-5,this.px+r-1e-5,i+n,this.pz+r-1e-5))return!1;let a=this.py;return this.py=this.contactTop,this.sweepAxis(e,t?E8:-.01),this.sweepHit||this.rimsHold&&this.isRim(e,t)?(this.py=a,!1):(this.stepOffset+=n,!0)}isRim(e,t){let n=this.config.radius,r=t?4*n:-4*n,i=e===0?this.px+r:this.px,a=e===2?this.pz+r:this.pz;return!this.world.overlapsBounds(i-n+J,this.py-3,a-n+J,i+n-J,this.py+this.height-J,a+n-J)}moveVertical(e){return this.sweepAxis(1,e),this.sweepHit?(this.py=e<0?this.contactFace:this.contactFace-this.height,!0):(this.py+=e,!1)}sweepAxis(e,t){let n=this.config.radius,r=t>0,i=this.px-n+J,a=this.px+n-J,o=this.py+J,s=this.py+this.height-J,c=this.pz-n+J,l=this.pz+n-J,u;e===0?(u=r?this.px+n:this.px-n,i=r?u-T8:u+t,a=r?u+t:u+T8):e===1?(u=r?this.py+this.height:this.py,o=r?u-T8:u+t,s=r?u+t:u+T8):(u=r?this.pz+n:this.pz-n,c=r?u-T8:u+t,l=r?u+t:u+T8);let d=this.candidates,f=this.world.collect(i,o,c,a,s,l,d),p=Math.abs(t),m=!1,h=0;for(let t=0;t<f;t++){let n=d[t],i=r?ax(n,e):ox(n,e),a=r?i-u:u-i;a<-1e-4||a>=p||(p=a>0?a:0,h=i,m=!0)}if(this.sweepHit=m,m&&(this.contactFace=h,e!==1)){let t=e===0?2:0,n=-1/0,i=1/0,a=-1/0;for(let o=0;o<f;o++){let s=d[o],c=r?ax(s,e):ox(s,e),l=r?c-u:u-c;l<-1e-4||l>p+T8||(s.maxY>n&&(n=s.maxY),i=Math.min(i,ax(s,t)),a=Math.max(a,ox(s,t)))}this.contactTop=n,this.contactSideMin=i,this.contactSideMax=a}return r?p:-p}findGround(e){let t=this.config.radius,n=this.candidates,r=this.py+T8,i=this.world.collect(this.px-t+J,this.py-e,this.pz-t+J,this.px+t-J,r,this.pz+t-J,n),a=-1/0;for(let e=0;e<i;e++){let t=n[e].maxY;t<=r&&t>a&&(a=t)}return a}resolvePenetration(){let e=this.config.radius,t=this.candidates,n=!1;for(let r=0;r<rx&&this.world.collect(this.px-e+ex,this.py+ex,this.pz-e+ex,this.px+e-ex,this.py+this.height-ex,this.pz+e-ex,t)!==0;r++){let r=t[0],i=r.maxY-this.py,a=this.py+this.height-r.minY,o=r.maxX-(this.px-e),s=this.px+e-r.minX,c=r.maxZ-(this.pz-e),l=this.pz+e-r.minZ,u=Math.min(i,a,o,s,c,l);u===i?this.py=r.maxY:u===o?this.px=r.maxX+e:u===s?this.px=r.minX-e:u===c?this.pz=r.maxZ+e:u===l?this.pz=r.minZ-e:this.py=r.minY-this.height,n=!0}return n}},cx=.3,lx=4,ux=.2,dx=.02,fx=.05,px=.8,mx=2,hx=.02,gx=.01,_x=.1,vx=48,yx=.02,bx=.02,xx=.6,Sx=1,Cx=.07,wx=.35,Tx=.8,Ex=.1,e5=.1,t5=.25,n5=.12,r5=.3,i5=.1,a5=.25,o5=.65,s5=1.6,c5=5,l5=.25,u5=8,d5=.12,f5=.15,p5=.01,m5=.01,h5=.05,g5=.02,_5=3,v5=2,y5=5,b5=6,x5=3,S5=1.2,C5=.05,w5=.02,T5=.35,E5=.5;function e7(){return{normalX:0,normalZ:0,dirX:0,dirZ:0,plane:0,gap:0,side:1}}function t7(){return{x:0,y:0,z:0,height:0,eyeHeight:0}}function n7(){return{kind:`over`,duration:0,startX:0,startY:0,startZ:0,dirX:0,dirZ:0,riseDistance:0,crossDistance:0,endDistance:0,riseEnd:0,crossEnd:0,topY:0,endY:0,freeFall:!1,fallTime:0,eyeStart:0,eyeTop:0,eyeEnd:0,endHeight:0,exitSpeed:0,exitVelocityY:0}}function r7(){return{duration:0,height:0,startX:0,startY:0,startZ:0,hangX:0,hangZ:0,endX:0,endY:0,endZ:0,peakY:0,axisX:0,axisZ:0,pullEnd:0,forwardStart:0,upEnd:0,forwardEase:0,exitSpeed:0,wallGap:0}}function i7(e,t,n){return e<t?t:e>n?n:e}function a7(e){return e*e*(3-2*e)}function o7(e){return .5-Math.sin(Math.asin(1-2*i7(e,0,1))/3)}function s7(e,t,n,r){return e*n+t*r}function c7(e,t,n){return t>0?e.minX:t<0?-e.maxX:n>0?e.minZ:-e.maxZ}function l7(e,t,n){return t>0?e.maxX:t<0?-e.minX:n>0?e.maxZ:-e.minZ}var u7=[1,-1,0,0],d7=[0,0,1,-1],f7=class{world;config;candidates=[];treads=[];sweep=p8();probe=e7();poseA=t7();poseB=t7();profile=new Float64Array(vx);profileLength=0;minX=0;maxX=0;minZ=0;maxZ=0;wallMinX=-1/0;wallMaxX=1/0;wallXFromZ=0;wallXToZ=0;wallMinZ=-1/0;wallMaxZ=1/0;wallZFromX=0;wallZToX=0;constructor(e,t){this.world=e,this.config=t}findWallRun(e,t,n,r,i,a){let o=this.config,s=Math.sqrt(r*r+i*i);if(s<o.wallRunMinSpeed)return!1;let c=Math.cos(o.wallRunMaxApproachAngle*Math.PI/180),l=this.probe,u=!1,d=-1/0;for(let f=0;f<4;f++){let p=u7[f],m=d7[f],h=Math.abs(m),g=Math.abs(p),_=r*h+i*g;if(_<0&&(h=-h,g=-g,_=-_),_<o.wallRunMinSpeed||_<s*c)continue;let v=r*p+i*m;if(v>mx||!this.probeWall(e,t,n,p,m,h,g,l))continue;let y=-l.gap-v*.02;y<=d||(d=y,u=!0,a.normalX=l.normalX,a.normalZ=l.normalZ,a.dirX=l.dirX,a.dirZ=l.dirZ,a.plane=l.plane,a.gap=l.gap,a.side=l.side)}return u}probeWall(e,t,n,r,i,a,o,s){let c=this.config,l=-r,u=-i,d=s7(l,u,e,n)+c.radius,f=s7(a,o,e,n),p=f+c.radius,m=d-dx,h=d+c.wallRunProbe;this.setRange(l,u,d-ux,h+ux),this.setRange(a,o,f-fx,p+px);let g=t+cx,_=t+c.wallRunMinHeight,v=this.candidates,y=this.world.collect(this.minX,g,this.minZ,this.maxX,_,this.maxZ,v),b=1/0;for(let e=0;e<y;e++){let t=v[e],n=c7(t,l,u);n>=(c7(t,a,o)>=p-1e-5?d-ux:m)&&n<=h&&n<b&&(b=n)}if(b===1/0)return!1;for(let e=0;e<lx;e++){let t=g+(_-g)*e/3,n=!1;for(let e=0;e<y&&!n;e++){let r=v[e];if((r.flags&w8.NoWallRun)!==0||r.minY>t||r.maxY<t)continue;let i=c7(r,l,u);i<b||i>b+ux||c7(r,a,o)>f+fx||l7(r,a,o)<f-fx||(n=!0)}if(!n)return!1}return s.normalX=r,s.normalZ=i,s.dirX=a,s.dirZ=o,s.plane=l===0?u*b:l*b,s.gap=b-d,s.side=r*o-i*a>0?1:-1,!0}planVault(e,t,n,r,i,a,o,s,c){let l=this.config,u=l.radius,d=s?l.vaultReach+a*l.vaultReachPerSpeed:l.mantleForwardReach,f=t+l.vaultMinHeight+hx,p=t+l.vaultMaxHeight,m=this.sweep,h,g;for(let t=0;;t++){if(!this.world.sweepBounds(e-u+1e-5,f,n-u+1e-5,e+u-1e-5,p,n+u-1e-5,r*d,0,i*d,m)||!m.collider)return!1;if(h=m.collider,g=m.fraction*d,!this.isRiser(e+r*g,n+i*g,h.maxY,f))break;if(f=h.maxY+hx,t===u5||f>=p)return!1}if(h.maxY>p+gx||(h.flags&w8.NoLedge)!==0)return!1;let _=2*u*(Math.abs(r)+Math.abs(i)),v=l.vaultMaxDepth+_+_x*1.5,y=this.profile;y[0]=h.maxY,this.profileLength=1;let b=-1;for(let t=1;t<vx;t++){let a=g+t*_x;if(a-g>v)break;let o=this.slabTop(e+r*a,n+i*a,f,p);if(o===-1/0){b=a;break}if(y[t]=o,this.profileLength=t+1,o===1/0)break}return c.startX=e,c.startY=t,c.startZ=n,c.dirX=r,c.dirZ=i,c.eyeStart=o,b>=0&&this.planVaultOver(c,g,b,f,a)?!0:this.planVaultOnto(c,g,_,f,p,a)}sampleVault(e,t,n){let r=this.config,i,a,o;if(t<e.riseEnd){let n=t/e.riseEnd,r=a7(n);i=e.riseDistance*n,a=e.startY+(e.topY-e.startY)*r,o=e.eyeStart+(e.eyeTop-e.eyeStart)*r}else if(t<e.crossEnd){let n=(t-e.riseEnd)/(e.crossEnd-e.riseEnd);i=e.riseDistance+(e.crossDistance-e.riseDistance)*n,a=e.topY,o=e.eyeTop}else{let n=e.crossEnd<1?Math.min(1,(t-e.crossEnd)/(1-e.crossEnd)):1,s=a7(n);if(i=e.crossDistance+(e.endDistance-e.crossDistance)*n,e.freeFall){let t=n*e.fallTime;a=e.topY-.5*r.gravity*t*t}else a=e.topY+(e.endY-e.topY)*s;o=e.eyeTop+(e.eyeEnd-e.eyeTop)*s}n.x=e.startX+e.dirX*i,n.y=a,n.z=e.startZ+e.dirZ*i,n.eyeHeight=o,n.height=i7(o+(r.standHeight-r.standEyeHeight),r.slideHeight,r.standHeight)}planVaultOver(e,t,n,r,i){let a=this.config,o=a.radius,s=this.profile,c=s[0];for(let e=1;e<this.profileLength;e++)c=Math.max(c,s[e]);let l=c+yx,u=i7(i*Cx,wx,Tx),d=this.sweep;for(let s=0;s<2;s++){let c=n+(s===0?u:Ex),f=e.startX+e.dirX*c,p=e.startZ+e.dirZ*c,m=this.world.sweepBounds(f-o+J,l,p-o+J,f+o-J,l+a.slideHeight,p+o-J,0,-(l-e.startY+xx),0,d),h=l;if(!(m&&d.collider&&((h=d.collider.maxY)>r||!this.isFree(f,h,p,a.standHeight)))&&(e.kind=`over`,e.riseDistance=Math.max(0,t-bx),e.crossDistance=n,e.endDistance=c,e.topY=l,e.endY=h,e.freeFall=!m,this.finishVaultPlan(e,i)&&this.vaultHasLanding(e)))return!0}return!1}planVaultOnto(e,t,n,r,i,a){let o=this.config,s=this.profile;for(let c=0;c<2;c++){let l=t+(c===0?n:n*.5)+e5,u=e.startX+e.dirX*l,d=e.startZ+e.dirZ*l,f=this.slabTop(u,d,r,i);if(f===-1/0||f===1/0||!this.isFree(u,f,d,o.standHeight))continue;let p=f,m=Math.min(this.profileLength-1,Math.floor((l-t)/_x+1e-9));for(let e=0;e<=m;e++)p=Math.max(p,s[e]);if(p!==1/0&&(e.kind=`onto`,e.riseDistance=Math.max(0,t-bx),e.endDistance=l,e.crossDistance=p===f?Math.max(e.riseDistance,l-t5):l,e.topY=p+yx,e.endY=f,e.freeFall=!1,this.finishVaultPlan(e,a)&&this.vaultHasLanding(e)))return!0}return!1}vaultHasLanding(e){let t=this.config,n=t.radius,r=e.exitSpeed,i=e.startY-Sx,a=this.sweep,o=e.endDistance,s=e.endY;if(e.freeFall){let c=e.startX+e.dirX*o,l=e.startZ+e.dirZ*o;if(!this.world.sweepBounds(c-n+1e-5,e.topY,l-n+1e-5,c+n-1e-5,e.topY+t.slideHeight,l+n-1e-5,0,i-e.topY,0,a)||!a.collider)return!1;s=a.collider.maxY,o=e.crossDistance+r*Math.sqrt(2*(e.topY-s)/t.gravity)}return this.comesToRest(e.startX+e.dirX*o,e.startZ+e.dirZ*o,e.dirX,e.dirZ,s,i,r)}finishVaultPlan(e,t){let n=this.config;return e.eyeTop=i7(e.eyeStart+e.startY-e.topY,n.slideEyeHeight,n.standEyeHeight),this.timeVault(e,t),this.validateVault(e)?!0:e.riseDistance===0&&(e.freeFall||e.crossDistance===e.endDistance)?!1:(e.riseDistance=0,e.freeFall||(e.crossDistance=e.endDistance),this.timeVault(e,t),this.validateVault(e))}timeVault(e,t){let n=this.config,r=Math.max(e.riseDistance,n5+r5*(e.topY-e.startY)),i=e.crossDistance-e.riseDistance,a=e.endDistance-e.crossDistance;e.freeFall||(a=Math.max(a,i5+a5*(e.topY-e.endY)));let o=r+i+a;e.riseEnd=r/o,e.crossEnd=(r+i)/o;let s=Math.max(t,n.vaultMinExitSpeed);e.duration=i7(o/s,n.vaultDuration*o5,n.vaultDuration*s5),e.exitSpeed=s,e.fallTime=(1-e.crossEnd)*e.duration,e.freeFall?(e.endY=e.topY-.5*n.gravity*e.fallTime*e.fallTime,e.exitVelocityY=-n.gravity*e.fallTime):e.exitVelocityY=0;let c=e.startX+e.dirX*e.endDistance,l=e.startZ+e.dirZ*e.endDistance,u=this.isFree(c,e.endY,l,n.standHeight);e.endHeight=u?n.standHeight:n.slideHeight,e.eyeEnd=u?n.standEyeHeight:n.slideEyeHeight}validateVault(e){let t=this.poseA,n=this.poseB;this.sampleVault(e,0,t);for(let r=0;r<3;r++){let i=r===0?0:r===1?e.riseEnd:e.crossEnd,a=r===0?e.riseEnd:r===1?e.crossEnd:1;if(a<=i)continue;let o=r===1?Math.max(1,Math.ceil((e.crossDistance-e.riseDistance)/l5)):c5;for(let r=1;r<=o;r++){if(this.sampleVault(e,i+(a-i)*r/o,n),!this.segmentFree(t,n))return!1;let s=t;t=n,n=s}}return!0}slabTop(e,t,n,r){let i=this.config.radius,a=this.candidates,o=this.world.collect(e-i+J,n,t-i+J,e+i-J,r,t+i-J,a),s=-1/0;for(let e=0;e<o;e++){let t=a[e];if(t.maxY>r+gx||(t.flags&w8.NoLedge)!==0)return 1/0;t.maxY>s&&(s=t.maxY)}return s}planMantle(e,t,n,r,i,a,o){let s=this.config,c=Math.abs(i),l=Math.abs(r),u=s7(r,i,e,n)+s.radius,d=s7(c,l,e,n),f=u-d5,p=u+s.mantleForwardReach,m=t+s.mantleMinHeight,h=t+s.mantleReach+p5;this.setRange(r,i,f,p),this.setRange(c,l,d-f5,d+f5);let g=this.candidates,_=this.world.collect(this.minX,m-p5,this.minZ,this.maxX,h,this.maxZ,g);if(_===0)return!1;let v=-1/0,y=1/0;for(let c=0;c<_5;c++){let c=1/0,l=-1/0;for(let e=0;e<_;e++){let t=g[e];if((t.flags&w8.NoLedge)!==0)continue;let n=t.maxY;if(n<m||n>h)continue;let a=c7(t,r,i);a<f||a>p||a<v||a===v&&n>=y||(a<c||a===c&&n>l)&&(c=a,l=n)}if(c===1/0)return!1;v=c,y=l;let d=c-u;if(!this.isRiser(e+r*d,n+i*d,l,t+s.stepHeight)&&this.buildMantle(e,t,n,r,i,u,c,l,a,o))return!0}return!1}sampleMantle(e,t,n){if(t<e.upEnd)n.y=e.startY+(e.peakY-e.startY)*a7(t/e.upEnd);else{let r=Math.min(1,(t-e.upEnd)/(1-e.upEnd));n.y=e.peakY+(e.endY-e.peakY)*a7(r)}if(t<e.pullEnd){let r=a7(t/e.pullEnd);n.x=e.startX+(e.hangX-e.startX)*r,n.z=e.startZ+(e.hangZ-e.startZ)*r}else if(t<e.forwardStart)n.x=e.hangX,n.z=e.hangZ;else{let r=Math.min(1,(t-e.forwardStart)/(1-e.forwardStart)),i=r*r*(3-e.forwardEase+(e.forwardEase-2)*r);n.x=e.hangX+(e.endX-e.hangX)*i,n.z=e.hangZ+(e.endZ-e.hangZ)*i}n.height=this.config.standHeight,n.eyeHeight=this.config.standEyeHeight}mantleHasFooting(e){let t=e.endX+e.axisX*S5,n=e.endZ+e.axisZ*S5;return this.world.overlapsBounds(t-C5,e.endY-this.config.mantleReach,n-C5,t+C5,e.endY+this.config.stepHeight,n+C5)}mantleHasLanding(e){let t=e.endY-this.config.mantleReach;return this.comesToRest(e.endX,e.endZ,e.axisX,e.axisZ,e.endY,t,e.exitSpeed)}buildMantle(e,t,n,r,i,a,o,s,c,l){let u=this.config,d=u.radius,f=a-d,p=Math.min(f,o-d-m5),m=o+d+u.mantleInset,h=e+r*(m-f),g=n+i*(m-f);if(!this.isFree(e,t,n,u.standHeight)||!this.isFree(h,s,g,u.standHeight))return!1;let _=s-t;l.duration=u.mantleDurationBase+u.mantleDurationPerMeter*_,l.height=_,l.startX=e,l.startY=t,l.startZ=n,l.hangX=e+r*(p-f),l.hangZ=n+i*(p-f),l.endX=h,l.endY=s,l.endZ=g,l.peakY=s+h5,l.axisX=r,l.axisZ=i,l.wallGap=Math.max(0,o-a),l.exitSpeed=Math.max(u.mantleExitSpeed,u.mantleSpeedKeep*c);let v=m-p;l.upEnd=i7(_/(_+1.2*v),.4,.75);let y=l.upEnd*o7((_+g5)/(l.peakY-t)),b=l.exitSpeed*(1-y)*l.duration/v;return l.forwardEase=Math.min(b,x5),l.forwardStart=b>x5?1-x5*v/(l.exitSpeed*l.duration):y,l.pullEnd=l.upEnd*.3,this.validateMantle(l)}validateMantle(e){let t=this.poseA,n=this.poseB;this.sampleMantle(e,0,t);for(let r=0;r<3;r++){let i=r===0?0:r===1?e.pullEnd:e.forwardStart,a=r===0?e.pullEnd:r===1?e.forwardStart:1;if(a<=i)continue;let o=r===0?v5:r===1?y5:b5;for(let r=1;r<=o;r++){if(this.sampleMantle(e,i+(a-i)*r/o,n),!this.segmentFree(t,n))return!1;let s=t;t=n,n=s}}return!0}isRiser(e,t,n,r){let i=this.config.radius,a=n-this.config.stepHeight-J,o=this.treads,s=this.world.collect(e-i+J,a,t-i+J,e+i-J,n,t+i-J,o);for(let e=0;e<s;e++){let t=o[e].maxY;if(t<n&&t<=r)return!0}return!1}comesToRest(e,t,n,r,i,a,o){let s=this.config,c=Math.min(o,s.groundDecel*s.landingGraceFriction*s.landingGraceTime),l=(o-c/2)*s.landingGraceTime+(o-c)**2/(2*s.groundDecel),u=s.stepHeight;if(this.runOutSupported(e,t,n,r,l,i-u,i+u))return!0;let d=o*Math.sqrt(2*(i-a)/s.gravity);return this.runOutSupported(e,t,n,r,l+d,a,i+u)?!0:this.stopsAtWall(e,t,n,r,i,l)}stopsAtWall(e,t,n,r,i,a){let o=this.config,s=o.radius,c=o.stepHeight,l=this.sweep,u=a,d=!1;for(let a=0;a<2;a++){let f=this.world.sweepBounds(e-s+J,i+c+J,t-s+J,e+s-J,i+o.slideHeight,t+s-J,n*u,0,r*u,l),p=l.collider;if(!f||!p){d=a>0&&this.runOutSupported(e,t,n,r,u,i-c,i+c);break}let m=l.fraction*u,h=e+n*m,g=t+r*m,_=l.nx!==0,v=Math.sign(_?r:n),y=Math.abs(_?r:n);if(a===0&&m<2*s&&y<E5)break;let b=(u-m)*y,x=_?g:h,S=_?p.minZ:p.minX,C=_?p.maxZ:p.maxX,w=S<=Math.max(x-s-T5,_?this.wallMinZ:this.wallMinX)&&C>=Math.min(x+s+T5,_?this.wallMaxZ:this.wallMaxX);_?(l.nx<0?this.wallMaxX=h+s:this.wallMinX=h-s,this.wallXFromZ=S,this.wallXToZ=C):(l.nz<0?this.wallMaxZ=g+s:this.wallMinZ=g-s,this.wallZFromX=S,this.wallZToX=C);let T=i-c,E=i+c;if(!this.runOutSupported(e,t,n,r,m,T,E)||!w&&!this.runOutSupported(h,g,n,r,u-m,T,E))break;if(!(b>0)){d=!0;break}e=h,t=g,n=_?0:v,r=_?v:0,u=b}return this.wallMinX=-1/0,this.wallMaxX=1/0,this.wallMinZ=-1/0,this.wallMaxZ=1/0,d}runOutSupported(e,t,n,r,i,a,o){let s=this.config.radius,c=Math.ceil(i/(2*s))+1;for(let l=0;l<c;l++){let c=Math.min(i,l*2*s),u=l===0?s:s+T5;for(let i=0;i<4;i++){let s=e+n*c+(i<2?-u:u),l=t+r*c+(i%2==0?-u:u),d=i7(s,this.wallMinX,this.wallMaxX),f=i7(l,this.wallMinZ,this.wallMaxZ),p=f>=this.wallXFromZ&&f<=this.wallXToZ?d:s,m=d>=this.wallZFromX&&d<=this.wallZToX?f:l;if(!this.world.overlapsBounds(p-w5,a,m-w5,p+w5,o,m+w5))return!1}}return!0}isFree(e,t,n,r){let i=this.config.radius;return!this.world.overlapsBounds(e-i+J,t+J,n-i+J,e+i-J,t+r-J,n+i-J)}segmentFree(e,t){let n=this.config.radius;return!this.world.overlapsBounds(Math.min(e.x,t.x)-n+J,Math.min(e.y,t.y)+J,Math.min(e.z,t.z)-n+J,Math.max(e.x,t.x)+n-J,Math.max(e.y+e.height,t.y+t.height)-J,Math.max(e.z,t.z)+n-J)}setRange(e,t,n,r){e>0?(this.minX=n,this.maxX=r):e<0?(this.minX=-r,this.maxX=-n):t>0?(this.minZ=n,this.maxZ=r):(this.minZ=-r,this.maxZ=-n)}},p7=.05,m7=.7,h7=.1,g7=2,_7=.5,v7=-.5,y7=.45,b7=-.3,x7=1,S7=.12,C7=.03,w7=.08,T7=.12,E7=.15,e9=.5,t9=.6,n9=40,r9=8,i9=.1,a9=.3,o9=.12,s9=3,c9=.45,l9=1,u9=.8,d9=.25,f9=[1,-1,0,0],p9=[0,0,1,-1];function m9(e,t,n){return e<t?t:e>n?n:e}var h9=class{world;state;config;physics;parkour;listeners=[];moveResult=ix();wall=e7();wallProbe=e7();vaultPlan=n7();mantlePlan=r7();pose=t7();lookX=0;lookZ=-1;wishX=0;wishZ=0;wishStrength=0;forwardShare=0;slideHeld=!1;jumpBuffer=0;slideBuffer=0;interactBuffer=0;coyoteTimer=0;landingGrace=0;slideBoostTimer=0;actionCooldown=0;wallJumpGrace=0;bumpMemory=0;flowHold=0;jumpCutArmed=!1;slideQueued=!1;slideTime=0;airSpeedCap=0;stepLag=0;bumpDirX=0;bumpDirZ=0;bumpSpeed=0;wallAlongSpeed=0;wallTargetSpeed=0;wallRunLimit=0;wallReleaseTime=0;wallChain=0;wallLocked=!1;wallLockNormalX=0;wallLockNormalZ=0;wallLockPlane=0;actionTime=0;actionDirX=0;actionDirZ=-1;constructor(e,t=a1()){this.world=e,this.config=t,this.physics=new sx(e,t),this.parkour=new f7(e,t),this.state={position:new H,prevPosition:new H,velocity:new H,mode:`air`,grounded:!1,sprinting:!1,crouching:!1,height:t.standHeight,eyeHeight:t.standEyeHeight,prevEyeHeight:t.standEyeHeight,speed:0,flow:0,wallSide:0,wallNormal:new H,modeTime:0,actionProgress:0,airTime:0,stridePhase:0,context:`none`}}step(e){let t=this.state,n=this.config.fixedDt;t.prevPosition.copy(t.position),t.prevEyeHeight=t.eyeHeight,this.readInput(e),this.tickTimers(e,n),t.modeTime+=n,t.grounded||(t.airTime+=n),t.mode===`vault`||t.mode===`mantle`?this.stepAction(e,n):t.mode===`wallrun`?this.stepWallRun(e,n):this.stepLocomotion(e,n);let r=t.velocity;t.speed=Math.sqrt(r.x*r.x+r.z*r.z),t.grounded&&(t.airTime=0),this.updateFlow(n),this.updateStride(n),this.updateEyeHeight(n),t.sprinting=e.sprint&&this.forwardShare>=m7&&!t.crouching&&(t.mode===`ground`||t.mode===`air`||t.mode===`wallrun`)&&t.speed>(t.grounded?l9:this.config.runSpeed),t.context=this.findContext()}respawn(e){let t=this.state,n=this.config;t.position.set(e.x,e.y,e.z),t.velocity.set(0,0,0),t.height=n.standHeight,t.crouching=!1;let r=this.physics.groundBelow(t.position,d9);t.grounded=r!==-1/0,t.grounded&&(t.position.y=r),t.prevPosition.copy(t.position),t.mode=t.grounded?`ground`:`air`,t.sprinting=!1,t.eyeHeight=n.standEyeHeight,t.prevEyeHeight=n.standEyeHeight,t.speed=0,t.flow=0,t.wallSide=0,t.wallNormal.set(0,0,0),t.modeTime=0,t.actionProgress=0,t.airTime=0,t.stridePhase=0,t.context=`none`,this.jumpBuffer=0,this.slideBuffer=0,this.interactBuffer=0,this.coyoteTimer=0,this.landingGrace=0,this.slideBoostTimer=0,this.actionCooldown=0,this.wallJumpGrace=0,this.bumpMemory=0,this.flowHold=0,this.jumpCutArmed=!1,this.fellOff=!1,this.slideQueued=!1,this.slideTime=0,this.airSpeedCap=n.airMaxWishSpeed,this.stepLag=0,this.bumpDirX=0,this.bumpDirZ=0,this.bumpSpeed=0,this.wallPressX=0,this.wallPressZ=0,this.deflection=0,this.wallAlongSpeed=0,this.wallTargetSpeed=0,this.wallRunLimit=0,this.wallReleaseTime=0,this.wallChain=0,this.wallLocked=!1,this.actionTime=0}onEvent(e){return this.listeners.push(e),()=>{let t=this.listeners.indexOf(e);t>=0&&this.listeners.splice(t,1)}}readInput(e){this.lookX=-Math.sin(e.yaw),this.lookZ=-Math.cos(e.yaw),this.slideHeld=e.slideHeld;let t=Math.sqrt(e.moveX*e.moveX+e.moveZ*e.moveZ);if(!(t>=p7)){this.wishX=0,this.wishZ=0,this.wishStrength=0,this.forwardShare=0;return}let n=e.moveX/t,r=e.moveZ/t;this.wishX=this.lookX*r-this.lookZ*n,this.wishZ=this.lookZ*r+this.lookX*n,this.wishStrength=Math.min(1,t),this.forwardShare=r}tickTimers(e,t){let n=this.config;this.jumpBuffer=e.jumpPressed?n.jumpBufferTime:Math.max(0,this.jumpBuffer-t),this.slideBuffer=e.slidePressed?n.slideBufferTime:Math.max(0,this.slideBuffer-t),this.interactBuffer=e.interactPressed?n.interactBufferTime:Math.max(0,this.interactBuffer-t),this.coyoteTimer=Math.max(0,this.coyoteTimer-t),this.landingGrace=Math.max(0,this.landingGrace-t),this.slideBoostTimer=Math.max(0,this.slideBoostTimer-t),this.actionCooldown=Math.max(0,this.actionCooldown-t),this.wallJumpGrace=Math.max(0,this.wallJumpGrace-t),this.bumpMemory=Math.max(0,this.bumpMemory-t),this.deflection=Math.max(0,this.deflection-t),e.slidePressed&&!this.state.grounded&&(this.slideQueued=!0),e.slideHeld||(this.slideQueued=!1)}stepLocomotion(e,t){let n=this.state;this.interactBuffer>0&&this.tryInteract()?this.stepAction(e,t):(this.tryJump(),n.mode===`air`&&this.tryAutoMantle()?this.stepAction(e,t):(this.updateStance(e),n.mode===`slide`?this.steerSlide(t):n.grounded?this.accelerateOnGround(e,t):this.accelerateInAir(t),this.moveWithGravity(e,t),n.mode===`slide`?this.endSlideIfDone(e):n.mode===`air`&&this.tryStartWallRun()))}tryJump(){if(this.jumpBuffer<=0)return;let e=this.state,t=this.config;if(e.mode===`air`&&this.wallJumpGrace>0){this.wallJump();return}if(!e.grounded&&this.coyoteTimer<=0||e.crouching&&!this.physics.canGrow(e.position,e.height,t.standHeight))return;let n=e.mode===`slide`;n&&this.emit({type:`slideEnd`}),e.height=t.standHeight,e.crouching=!1,e.velocity.y=t.jumpSpeed,e.grounded=!1,this.setMode(`air`),this.jumpBuffer=0,this.coyoteTimer=0,this.landingGrace=0,this.jumpCutArmed=!0,this.fellOff=!1,this.captureAirSpeedCap(),this.emit({type:`jump`,kind:n?`slide`:`ground`})}updateStance(e){let t=this.state,n=this.config;if(t.crouching&&t.mode!==`slide`&&!(t.mode===`air`&&e.slideHeld)&&this.physics.canGrow(t.position,t.height,n.standHeight)&&(t.height=n.standHeight,t.crouching=!1),t.mode!==`ground`||t.crouching)return;let r=this.slideBuffer>0||this.slideQueued&&e.slideHeld,i=t.velocity,a=Math.sqrt(i.x*i.x+i.z*i.z);r&&a>=n.slideMinSpeed&&this.startSlide(a),this.slideQueued=!1}startSlide(e){let t=this.state,n=this.config,r=e;if(this.slideBoostTimer<=0&&e>0){r=Math.min(e+n.slideBoost,Math.max(e,n.slideMaxSpeed));let i=r/e;t.velocity.x*=i,t.velocity.z*=i,this.slideBoostTimer=n.slideBoostCooldown}t.height=n.slideHeight,t.crouching=!0,this.setMode(`slide`),this.slideTime=0,this.slideBuffer=0,this.slideQueued=!1,this.emit({type:`slideStart`,speed:r})}steerSlide(e){let t=this.config,n=this.state.velocity;this.slideTime+=e;let r=Math.sqrt(n.x*n.x+n.z*n.z);if(r<1e-6)return;let i=n.x/r,a=n.z/r,o=i*this.lookX+a*this.lookZ;if(o>v7){let n=i*this.lookZ-a*this.lookX,r=m9(Math.atan2(n,o),-t.slideSteer*e,t.slideSteer*e),s=Math.cos(r),c=Math.sin(r),l=i*s-a*c;a=i*c+a*s,i=l}let s=Math.max(0,r-t.slideFriction*e);n.x=i*s,n.z=a*s}endSlideIfDone(e){let t=this.state,n=this.config,r=t.velocity,i=Math.sqrt(r.x*r.x+r.z*r.z),a=this.physics.canGrow(t.position,t.height,n.standHeight),o=!e.slideHeld&&this.slideTime>=n.slideMinTime&&a;i>=n.slideStopSpeed&&!o||(this.emit({type:`slideEnd`}),this.setMode(`ground`),a&&(t.height=n.standHeight,t.crouching=!1))}wallPressX=0;wallPressZ=0;deflection=0;accelerateOnGround(e,t){let n=this.config,r=this.targetSpeed(e),i=this.wallPressX*this.wishX>0,a=this.wallPressZ*this.wishZ>0;if(!i&&!a){this.steerOnGround(this.wishX,this.wishZ,r,n.overspeedDecel,t);return}let o=i?0:this.wishX,s=a?0:this.wishZ,c=Math.abs(o)+Math.abs(s),l=n.overspeedDecel+(n.groundDecel-n.overspeedDecel)*(1-c);this.steerOnGround(Math.sign(o),Math.sign(s),r*c,l,t);let u=Math.min(n.groundAccel*t,r),d=this.state.velocity;i&&(d.x=this.wishX*u),a&&(d.z=this.wishZ*u)}steerOnGround(e,t,n,r,i){let a=this.config,o=this.state.velocity,s=this.landingGrace>0?a.landingGraceFriction:1,c=Math.sqrt(o.x*o.x+o.z*o.z);if(e===0&&t===0){if(c<=0)return;let e=Math.max(0,c-a.groundDecel*s*i);o.x*=e/c,o.z*=e/c;return}let l=o.x*e+o.z*t,u=o.x-l*e,d=o.z-l*t,f=Math.sqrt(u*u+d*d),p=Math.max(0,f-a.turnAccel*i);if(l<0)l=Math.min(0,l+a.turnAccel*i);else if(c>0){let e=m9(2*l/c,0,1),t=Math.sqrt(Math.max(0,c*c-p*p));l+=(t-l)*e}let m=f>0?p/f:0;if(o.x=l*e+u*m,o.z=l*t+d*m,!(l<0)){if((c=Math.sqrt(o.x*o.x+o.z*o.z))<n){let r=0,s=i,l=Math.min(n,a.runSpeed);if(c<l){let e=a.groundAccel*i;e<=l-c?(r=e,s=0):(r=l-c,s=i*(1-r/e))}s>0&&(r+=Math.min(a.sprintAccel*s,n-c-r)),o.x+=e*r,o.z+=t*r}else if(c>n){let e=Math.max(n,c-r*s*i);o.x*=e/c,o.z*=e/c}}}targetSpeed(e){let t=this.config,n=this.state,r=t.runSpeed;return n.crouching?r=t.crouchSpeed:e.sprint&&this.forwardShare>=m7?r=t.sprintSpeed+n.flow*t.flowBonusSpeed:this.forwardShare<0&&(r=t.runSpeed*(1+(t.backpedalScale-1)*-this.forwardShare)),r*this.wishStrength}accelerateInAir(e){if(this.wishStrength===0)return;let t=this.state.velocity,n=Math.sqrt(t.x*t.x+t.z*t.z),r=this.config.airAccel*this.wishStrength*e;t.x+=this.wishX*r,t.z+=this.wishZ*r;let i=Math.sqrt(t.x*t.x+t.z*t.z),a=Math.max(n,this.airSpeedCap);i>a&&(t.x*=a/i,t.z*=a/i)}fellOff=!1;moveWithGravity(e,t){let n=this.state,r=this.config,i=n.velocity,a=n.position;this.jumpCutArmed&&(i.y<=r.jumpCutSpeed?this.jumpCutArmed=!1:e.jumpHeld||(i.y=r.jumpCutSpeed,this.jumpCutArmed=!1));let o=n.grounded&&i.y<=0,s=a.y,c=i.y,l=0;if(o)i.y=0;else{let e=Math.max(-r.terminalSpeed,i.y-r.gravity*t);l=(i.y+e)*.5*t,i.y=e}let u=Math.sqrt(i.x*i.x+i.z*i.z),d=this.moveResult;this.physics.move(a,i.x*t,l,i.z*t,n.height,o,d,o||this.fellOff);let f=d.blockedX?i.x:0,p=d.blockedZ?i.z:0;if(this.wallPressX=Math.sign(f),this.wallPressZ=Math.sign(p),(this.wallPressX*this.wishX>0||this.wallPressZ*this.wishZ>0)&&(this.deflection=E7),(d.blockedX||d.blockedZ)&&(d.blockedX&&(i.x=0),d.blockedZ&&(i.z=0),this.registerImpact(f,p,u)),d.hitCeiling&&i.y>0&&(i.y=0),this.absorbStep(d.stepOffset),o)d.grounded||this.leaveGround();else if(d.landed){let e=s-(a.y-d.stepOffset),t=Math.sqrt(Math.max(0,c*c+2*r.gravity*e));this.land(Math.min(t,r.terminalSpeed))}}registerImpact(e,t,n){let r=this.state.velocity;Math.sqrt(e*e+t*t)>x7&&(this.bumpDirX=(e===0?r.x:e)/n,this.bumpDirZ=(t===0?r.z:t)/n,this.bumpSpeed=n,this.bumpMemory=T7);let i=n-Math.sqrt(r.x*r.x+r.z*r.z);i>=this.config.bumpSpeedLoss&&(this.state.flow=0,this.emit({type:`bump`,speedLost:i}))}leaveGround(){let e=this.state;e.mode===`slide`&&this.emit({type:`slideEnd`}),e.grounded=!1,this.setMode(`air`),this.coyoteTimer=this.config.coyoteTime,this.jumpCutArmed=!1,this.fellOff=!0,this.captureAirSpeedCap()}land(e){let t=this.state,n=this.config,r=t.velocity;r.y=0,t.grounded=!0;let i=e>=n.hardLandingSpeed;i&&(r.x*=n.hardLandingSlow,r.z*=n.hardLandingSlow,t.flow=0),this.emit({type:`land`,impact:e,hard:i}),this.touchGround();let a=Math.sqrt(r.x*r.x+r.z*r.z);t.crouching&&this.slideHeld&&a>=n.slideStopSpeed?(this.setMode(`slide`),this.slideTime=0,this.emit({type:`slideStart`,speed:a})):this.setMode(`ground`)}touchGround(){this.landingGrace=this.config.landingGraceTime,this.coyoteTimer=0,this.jumpCutArmed=!1,this.fellOff=!1,this.wallJumpGrace=0,this.wallChain=0,this.wallLocked=!1}captureAirSpeedCap(){let e=this.state.velocity,t=Math.sqrt(e.x*e.x+e.z*e.z);this.airSpeedCap=Math.max(t,this.config.airMaxWishSpeed)}tryStartWallRun(){let e=this.state,t=this.config,n=e.velocity,r=e.position;if(e.airTime<t.wallRunMinAirTime||this.coyoteTimer>0||this.forwardShare<=h7||this.wallChain>=t.wallRunMaxChain||n.y<-t.wallRunMaxEntryFall)return;let i=this.wallProbe;if(!this.parkour.findWallRun(r.x,r.y,r.z,n.x,n.z,i)||this.lookX*i.dirX+this.lookZ*i.dirZ<e9||this.isLockedWall(i))return;if(e.crouching){if(!this.physics.canGrow(r,e.height,t.standHeight))return;e.height=t.standHeight,e.crouching=!1}let a=this.wall;a.normalX=i.normalX,a.normalZ=i.normalZ,a.dirX=i.dirX,a.dirZ=i.dirZ,a.plane=i.plane,a.gap=i.gap,a.side=i.side;let o=t.wallRunChainScale**+this.wallChain;this.wallRunLimit=t.wallRunMaxTime*o,this.wallChain++;let s=Math.sqrt(n.x*n.x+n.z*n.z);this.wallAlongSpeed=n.x*a.dirX+n.z*a.dirZ,this.wallTargetSpeed=Math.max(s,t.wallRunSpeed),n.y=Math.min(Math.max(n.y,t.wallRunEntryLift*o),t.wallRunEntryMaxUp),n.x=a.dirX*this.wallAlongSpeed,n.z=a.dirZ*this.wallAlongSpeed,this.wallReleaseTime=0,this.wallJumpGrace=0,this.coyoteTimer=0,this.jumpCutArmed=!1,this.fellOff=!1,this.wallPressX=0,this.wallPressZ=0,e.wallSide=a.side,e.wallNormal.set(a.normalX,0,a.normalZ),this.setMode(`wallrun`),this.emit({type:`wallRunStart`,side:a.side})}isLockedWall(e){return this.wallLocked&&e.normalX===this.wallLockNormalX&&e.normalZ===this.wallLockNormalZ&&Math.abs(e.plane-this.wallLockPlane)<t9}stepWallRun(e,t){let n=this.state,r=this.config,i=this.wall,a=n.velocity,o=n.position;if(this.jumpBuffer>0){if(n.modeTime>=r.wallJumpMinTime){this.wallJump(),this.stepAirborne(e,t);return}this.jumpBuffer=r.jumpBufferTime}this.wallReleaseTime=this.forwardShare>h7?0:this.wallReleaseTime+t;let s=this.lookX*i.dirX+this.lookZ*i.dirZ,c=n.modeTime>this.wallRunLimit,l=this.wallReleaseTime>r.wallRunReleaseTime||s<Math.cos(r.wallRunMaxLookAngle*Math.PI/180);if(c||l){this.endWallRun(c),this.stepAirborne(e,t);return}this.wallAlongSpeed=Math.min(this.wallTargetSpeed,this.wallAlongSpeed+r.wallRunAccel*t);let u=this.wallAlongSpeed,d=m9((n.modeTime/this.wallRunLimit-r.wallRunRampStart)/(1-r.wallRunRampStart),0,1),f=r.gravity*(r.wallRunGravityScale+(1-r.wallRunGravityScale)*d),p=Math.max(-r.terminalSpeed,a.y-f*t),m=(a.y+p)*.5*t;a.y=p;let h=i.gap-r.wallRunGap,g=h<0,_=g?n9:r.wallRunHoldRate,v=(g?r9:r.wallRunHoldMaxSpeed)*t,y=m9(h*(1-Math.exp(-_*t)),-v,v),b=this.moveResult;this.physics.move(o,i.dirX*u*t-i.normalX*y,m,i.dirZ*u*t-i.normalZ*y,n.height,!1,b,!1),this.absorbStep(b.stepOffset),b.hitCeiling&&a.y>0&&(a.y=0),(i.dirX===0?b.blockedZ:b.blockedX)?(this.wallAlongSpeed=0,a.x=0,a.z=0,this.registerImpact(i.dirX*u,i.dirZ*u,u)):(a.x=i.dirX*u,a.z=i.dirZ*u),b.landed?(this.endWallRun(!1),this.land(Math.min(-p,r.terminalSpeed))):this.parkour.probeWall(o.x,o.y,o.z,i.normalX,i.normalZ,i.dirX,i.dirZ,i)?this.wallAlongSpeed<r.wallRunMinSpeed&&this.endWallRun(!1):this.endWallRun(!0)}stepAirborne(e,t){this.accelerateInAir(t),this.moveWithGravity(e,t)}endWallRun(e){this.releaseWall(),e&&(this.wallJumpGrace=this.config.wallJumpGraceTime),this.emit({type:`wallRunEnd`,jumped:!1})}releaseWall(){let e=this.wall;this.wallLocked=!0,this.wallLockNormalX=e.normalX,this.wallLockNormalZ=e.normalZ,this.wallLockPlane=e.plane,this.state.wallSide=0,this.setMode(`air`),this.captureAirSpeedCap()}wallJump(){let e=this.state,t=this.config,n=this.wall,r=e.mode===`wallrun`;e.velocity.set(n.dirX*this.wallAlongSpeed+n.normalX*t.wallJumpPush,t.wallJumpUp,n.dirZ*this.wallAlongSpeed+n.normalZ*t.wallJumpPush),r?this.releaseWall():this.captureAirSpeedCap(),this.jumpBuffer=0,this.wallJumpGrace=0,this.jumpCutArmed=!1,this.fellOff=!1,r&&this.emit({type:`wallRunEnd`,jumped:!0}),this.emit({type:`jump`,kind:`wall`})}updateActionDirection(){let e=this.state,t=e.velocity,n=Math.sqrt(t.x*t.x+t.z*t.z),r=t.x*this.lookX+t.z*this.lookZ;return!(e.mode===`ground`&&this.deflection>0)&&n>=g7&&r>=_7*n?(this.actionDirX=t.x/n,this.actionDirZ=t.z/n,n):(this.actionDirX=this.lookX,this.actionDirZ=this.lookZ,Math.max(0,r))}planVaultAhead(){let e=this.state,t=e.position,n=this.updateActionDirection();return this.parkour.planVault(t.x,t.y,t.z,this.actionDirX,this.actionDirZ,n,e.eyeHeight,e.grounded,this.vaultPlan)}planClimbAhead(){let e=this.state.position,t=this.mantlePlan,n=this.actionDirX,r=this.actionDirZ,i=Math.abs(n)>=Math.abs(r);for(let a=0;a<2;a++){let o=i===(a===0),s=o?n:r;if(Math.abs(s)<_7)continue;let c=o?Math.sign(s):0,l=o?0:Math.sign(s);if(this.parkour.planMantle(e.x,e.y,e.z,c,l,this.state.speed,t)&&this.parkour.mantleHasLanding(t))return!0}return!1}tryInteract(){return this.planVaultAhead()?(this.startVault(),!0):this.planClimbAhead()?(this.startMantle(),!0):!1}findContext(){let e=this.state.mode;return e!==`ground`&&e!==`slide`&&e!==`air`?`none`:this.planVaultAhead()?`vault`:this.planClimbAhead()?`climb`:`none`}tryAutoMantle(){let e=this.state.velocity;if(this.actionCooldown>0||e.y<-this.config.mantleMaxFallSpeed)return!1;let t=Math.sqrt(e.x*e.x+e.z*e.z),n=-1;for(let e=0;e<2;e++){let e=-1,r=y7;for(let i=0;i<4;i++){if(i===n)continue;let a=this.mantleIntent(f9[i],p9[i],t);a>r&&(r=a,e=i)}if(e<0)return!1;if(n=e,this.tryMantleAlong(f9[e],p9[e],t))return!0}return!1}mantleIntent(e,t,n){let r=this.state.velocity,i=0;if(this.wishStrength>0&&(i=this.wishX*e+this.wishZ*t)<b7)return 0;let a=r.x*e+r.z*t;return a>x7&&(i=Math.max(i,a/n)),this.bumpMemory>0&&(i=Math.max(i,this.bumpDirX*e+this.bumpDirZ*t)),i}tryMantleAlong(e,t,n){let r=this.state,i=this.config,a=r.position,o=r.velocity,s=this.mantlePlan,c=this.bumpMemory>0?Math.max(n,this.bumpSpeed):n;if(!this.parkour.planMantle(a.x,a.y,a.z,e,t,c,s)||!this.parkour.mantleHasFooting(s))return!1;let l=s.endY-i.stepHeight,u=o.x*e+o.z*t;if(u>x7){let e=s.wallGap/u;if(a.y+o.y*e-.5*i.gravity*e*e>=l+C7)return!1}else if(s.wallGap>S7||(o.y>0?a.y+o.y*o.y/(2*i.gravity):a.y)>=l+w7)return!1;return this.startMantle(),!0}startVault(){let e=this.state,t=this.vaultPlan;e.mode===`slide`&&this.emit({type:`slideEnd`}),this.beginAction(`vault`),e.velocity.set(t.dirX*t.exitSpeed,0,t.dirZ*t.exitSpeed),this.emit({type:`vaultStart`,kind:t.kind,duration:t.duration})}startMantle(){let e=this.state,t=this.mantlePlan;e.mode===`slide`&&this.emit({type:`slideEnd`}),this.beginAction(`mantle`),e.height=this.config.standHeight,e.velocity.set(0,0,0),this.emit({type:`mantleStart`,duration:t.duration,height:t.height})}beginAction(e){let t=this.state;t.grounded=!1,t.crouching=!1,t.actionProgress=0,this.setMode(e),this.actionTime=0,this.stepLag=0,this.wallPressX=0,this.wallPressZ=0,this.interactBuffer=0,this.jumpBuffer=0,this.coyoteTimer=0,this.wallJumpGrace=0,this.jumpCutArmed=!1}stepAction(e,t){let n=this.state,r=this.pose;if(this.actionTime+=t,n.mode===`vault`){let t=this.vaultPlan,i=Math.min(1,this.actionTime/t.duration);this.parkour.sampleVault(t,i,r),n.position.set(r.x,r.y,r.z),n.height=r.height,n.eyeHeight=r.eyeHeight,n.actionProgress=i,i>=1&&(this.finishVault(),this.moveWithGravity(e,this.actionTime-t.duration))}else{let t=this.mantlePlan,i=Math.min(1,this.actionTime/t.duration);this.parkour.sampleMantle(t,i,r),n.position.set(r.x,r.y,r.z),n.actionProgress=i,i>=1&&(this.finishMantle(),this.moveWithGravity(e,this.actionTime-t.duration))}}finishVault(){let e=this.state,t=this.config,n=this.vaultPlan;e.height=n.endHeight,e.crouching=n.endHeight<t.standHeight,e.eyeHeight=n.eyeEnd,e.velocity.set(n.dirX*n.exitSpeed,n.exitVelocityY,n.dirZ*n.exitSpeed),this.finishAction(),this.emit({type:`vaultEnd`})}finishMantle(){let e=this.state,t=this.mantlePlan;e.velocity.set(t.axisX*t.exitSpeed,0,t.axisZ*t.exitSpeed),this.finishAction(),this.emit({type:`mantleEnd`})}finishAction(){let e=this.state;e.actionProgress=0,this.actionCooldown=this.config.mantleCooldown;let t=e.velocity.y<=0?this.physics.groundBelow(e.position,this.config.groundProbe):-1/0;t===-1/0?(e.grounded=!1,this.setMode(`air`),this.fellOff=!0,this.captureAirSpeedCap()):(e.position.y=t,e.velocity.y=0,e.grounded=!0,this.setMode(`ground`),this.touchGround())}updateFlow(e){let t=this.state,n=this.config;t.mode===`vault`||t.mode===`mantle`?this.flowHold=n.flowHoldTime:t.speed>n.flowMinSpeed?t.flow=Math.min(1,t.flow+e/n.flowGainTime):this.flowHold>0?this.flowHold-=e:t.flow=Math.max(0,t.flow-e/n.flowDrainTime)}updateStride(e){let t=this.state,n=this.config;if(!(t.mode===`ground`&&t.grounded||t.mode===`wallrun`)||t.speed<u9)return;let r=n.strideBase+n.stridePerSpeed*t.speed,i=t.stridePhase,a=i+Math.PI*t.speed*e/r,o=Math.floor(a/Math.PI);o>Math.floor(i/Math.PI)&&this.emit({type:`footstep`,foot:o%2==0?0:1,speed:t.speed}),a>=2*Math.PI&&(a-=2*Math.PI),t.stridePhase=a}absorbStep(e){if(e===0)return;let t=this.state,n=m9(this.stepLag-e,-.45,c9),r=t.eyeHeight+(n-this.stepLag),i=t.height-i9;r>i&&r>t.eyeHeight&&!this.physics.canGrow(t.position,t.height,r+i9)&&(r=Math.max(i,t.eyeHeight)),r=Math.max(r,a9),this.stepLag+=r-t.eyeHeight,t.eyeHeight=r}updateEyeHeight(e){let t=this.state,n=this.config;if(t.mode===`vault`)return;let r=t.crouching?n.slideEyeHeight:n.standEyeHeight,i=n.eyeHeightRate,a=t.height-i9;if(t.eyeHeight>a){let e=t.position,n=t.velocity,r=t.eyeHeight+i9;this.physics.canGrow(e,t.height,r)?this.physics.isBoxFree(e.x+n.x*o9,e.y+t.height,e.z+n.z*o9,r-t.height)||(i*=s9):(t.eyeHeight=a,this.stepLag=0)}let o=this.stepLag*Math.exp(-22*e),s=t.eyeHeight-this.stepLag;t.eyeHeight=s+(r-s)*(1-Math.exp(-i*e))+o,this.stepLag=o}setMode(e){let t=this.state;t.mode!==e&&(t.mode=e,t.modeTime=0)}emit(e){let t=this.listeners;for(let n=0;n<t.length;n++)t[n](e)}};function g9(e=0,t=0){return{moveX:0,moveZ:0,sprint:!1,jumpHeld:!1,jumpPressed:!1,slideHeld:!1,slidePressed:!1,interactPressed:!1,yaw:e,pitch:t}}var _9={sensitivity:1,reduceMotion:!1,volume:.7,fullscreen:!0},v9=.2,y9=`updraft.settings.v1`,b9=`updraft.bestTime.v1`;function x9(e){try{return globalThis.localStorage?.getItem(e)??null}catch{return null}}function S9(e,t){try{globalThis.localStorage?.setItem(e,t)}catch{}}function C9(e,t,n,r){return typeof e==`number`&&Number.isFinite(e)?function(e,t,n){return Math.min(n,Math.max(t,e))}(e,n,r):t}function w9(e,t){return typeof e==`boolean`?e:t}function T9(e){if(e===null||e.trim()===``)return null;let t=Number(e);return Number.isFinite(t)&&t>0?t:null}var E9=class e{data={..._9};bestTime=null;listeners=new Set;constructor(){let t=x9(y9);if(t)try{this.data=e.sanitize(JSON.parse(t))}catch{this.data={..._9}}}static sanitize(e){let t=typeof e==`object`&&e?e:{};return{sensitivity:C9(t.sensitivity,_9.sensitivity,v9,3),reduceMotion:w9(t.reduceMotion,_9.reduceMotion),volume:C9(t.volume,_9.volume,0,1),fullscreen:w9(t.fullscreen,_9.fullscreen)}}get values(){return this.data}set(t){this.data=e.sanitize({...this.data,...t}),S9(y9,JSON.stringify(this.data));for(let e of this.listeners)e(this.data)}onChange(e){return this.listeners.add(e),()=>this.listeners.delete(e)}getBestTime(){let e=T9(x9(b9));return e!==null&&(this.bestTime===null||e<this.bestTime)&&(this.bestTime=e),this.bestTime}submitTime(e){let t=this.getBestTime();return t===null||e<t?(this.bestTime=e,S9(b9,String(e)),!0):!1}};function eS(e){let t=Math.floor(Math.max(0,e)*100+1e-6),n=Math.floor(t/6e3),r=Math.floor((t-n*6e3)/100),i=t%100;return`${n}:${String(r).padStart(2,`0`)}.${String(i).padStart(2,`0`)}`}var tS=2200,nS=`cleared`,rS=140,iS=i1.sprintSpeed+i1.flowBonusSpeed,aS=400,oS=.72,sS=.62,cS=.6,lS=.55,uS=24,dS=400,fS=.01,pS={respawn:250,finish:600},mS={respawn:.94,finish:.8},hS={respawn:.6,finish:.3},gS={vault:`Vault`,climb:`Climb`};function _S(e,t,n){let r=document.createElement(e);return r.className=t,n!==void 0&&(r.textContent=n),r}function vS(e,t){let n=document.createTextNode(t);return e.append(n),n}function yS(e){return _S(`kbd`,`keycap`,e)}function bS(e){return e>0?e<1?e:1:0}function xS(e,t){if(e.length!==t.length)return!1;for(let n=0;n<e.length;n++)if(e[n]!==t[n])return!1;return!0}function SS(e,t){return e===`respawn`?[{opacity:t},{opacity:t,offset:.3},{opacity:0}]:[{opacity:0},{opacity:t,offset:.16},{opacity:0}]}var CS=class{element;flashLayer;calmFlashes;clock;timeMain;timeFraction;pips;checkpoint;checkpointLabel;checkpointTime;checkpointDelta;action;actionLabel;hintPlate;meter;speedFill;flowFill;speedValue;streaks;visible=!1;timerSeconds=0;timerText=`0:00.00`;timerRunning=!1;pipCount=0;pipsReached=0;speedStep=0;flowStep=0;speedTenths=0;highFlow=!1;streakStep=0;shownAction=`none`;hintText=null;hintKeys=[];hintShown=!1;hintClearAt=0;checkpointTimer;warmUpFrame;flashAnimation=null;constructor(e){this.element=_S(`div`,`hud`),this.element.setAttribute(`aria-hidden`,`true`),this.streaks=_S(`div`,`hud__streaks`),this.action=_S(`div`,`hud__action hud__plate`),this.action.append(yS(`E`)),this.actionLabel=vS(this.action,gS.vault),this.clock=_S(`div`,`hud__clock hud__plate is-ready`);let t=_S(`div`,`hud__time`);this.timeMain=vS(t,`0:00`);let n=_S(`span`,`hud__time-fraction`);this.timeFraction=vS(n,`.00`),t.append(n),this.pips=_S(`div`,`hud__pips`),this.clock.append(t,this.pips),this.checkpoint=_S(`div`,`hud__checkpoint hud__plate`);let r=_S(`span`,`hud__checkpoint-label`);this.checkpointLabel=vS(r,``),r.append(_S(`span`,`hud__checkpoint-verb`,nS));let i=_S(`span`,`hud__checkpoint-times`),a=_S(`span`,`hud__checkpoint-time`);this.checkpointTime=vS(a,``),this.checkpointDelta=_S(`span`,`hud__checkpoint-delta`),i.append(a,this.checkpointDelta),this.checkpoint.append(_S(`span`,`hud__checkpoint-kicker`,`Checkpoint`),r,i);let o=_S(`div`,`hud__top`);o.append(this.clock,this.checkpoint),this.hintPlate=_S(`div`,`hud__hint hud__plate`);let s=_S(`div`,`hud__hints`);s.append(this.hintPlate),this.meter=_S(`div`,`hud__meter hud__plate`);let c=_S(`div`,`hud__meter-track`);this.speedFill=_S(`div`,`hud__meter-speed`),this.flowFill=_S(`div`,`hud__meter-flow`),c.append(this.speedFill,this.flowFill);let l=_S(`div`,`hud__speed`),u=_S(`span`,`hud__speed-value`);this.speedValue=vS(u,`0.0`),l.append(u,_S(`span`,`hud__speed-unit`,`m/s`)),this.meter.append(_S(`span`,`hud__meter-label`,`Flow`),c,l);let d=_S(`div`,`hud__bottom`);d.append(s,this.meter),this.element.append(this.streaks,_S(`div`,`hud__crosshair`),this.action,o,d),this.flashLayer=_S(`div`,`ui-flash`),this.flashLayer.setAttribute(`aria-hidden`,`true`),this.calmFlashes=window.matchMedia(`(prefers-reduced-motion: reduce)`),e.append(this.element,this.flashLayer)}setVisible(e){e!==this.visible&&(this.visible=e,this.element.classList.toggle(`is-visible`,e),e?this.endWarmUp():(this.hideCheckpoint(),this.setHint(null)))}setTimer(e,t){if(e!==this.timerSeconds){this.timerSeconds=e;let t=eS(Number.isFinite(e)?e:0);if(t!==this.timerText){this.timerText=t;let e=t.slice(0,-3);e!==this.timeMain.data&&(this.timeMain.data=e),this.timeFraction.data=t.slice(-3)}}t!==this.timerRunning&&(this.timerRunning=t,this.clock.classList.toggle(`is-ready`,!t))}setMomentum(e,t){let n=Number.isFinite(e)&&e>0?e:0,r=Number.isFinite(t)?bS(t):0,i=Math.round(bS(n/iS)*aS);i!==this.speedStep&&(this.speedStep=i,this.speedFill.style.transform=`scaleX(${i/aS})`);let a=Math.round(r*aS);a!==this.flowStep&&(this.flowStep=a,this.flowFill.style.transform=`scaleX(${a/aS})`);let o=Math.round(n*10);o!==this.speedTenths&&(this.speedTenths=o,this.speedValue.data=(o/10).toFixed(1));let s=r>=(this.highFlow?sS:oS);s!==this.highFlow&&(this.highFlow=s,this.meter.classList.toggle(`is-high`,s));let c=r>cS?Math.round((r-cS)/.4*uS):0;if(c!==this.streakStep){let e=c>0;e!==this.streakStep>0&&this.streaks.classList.toggle(`is-active`,e),this.streakStep=c,this.streaks.style.opacity=String(c/uS*lS)}}setProgress(e,t){let n=Number.isFinite(t)?Math.max(0,Math.floor(t)):0,r=Number.isFinite(e)?Math.min(n,Math.max(0,Math.floor(e))):0;if(n!==this.pipCount){this.pipCount=n,this.pipsReached=0;let e=[];for(let t=0;t<n;t++)e.push(_S(`i`,`hud__pip`));this.pips.replaceChildren(...e)}if(r!==this.pipsReached){this.pipsReached=r;let e=this.pips.children;for(let t=0;t<e.length;t++)e[t].classList.toggle(`is-reached`,t<r)}}showCheckpoint(e,t,n){this.checkpointLabel.data=e,this.checkpointTime.data=t;let r=n?.trim()??``,i=r.startsWith(`-`)||r.startsWith(`−`);this.checkpointDelta.textContent=i?`−${r.slice(1)}`:r,this.checkpointDelta.classList.toggle(`is-ahead`,i),this.checkpoint.classList.add(`is-shown`),window.clearTimeout(this.checkpointTimer),this.checkpointTimer=window.setTimeout(this.hideCheckpoint,tS)}setHint(e){let t=e!==null&&e.text===this.hintText&&xS(e.keys,this.hintKeys);if(this.hintShown){if(t)return;this.hintShown=!1,this.hintPlate.classList.remove(`is-shown`),this.hintClearAt=performance.now()+rS}else if(e!==null){if(!t){if(performance.now()<this.hintClearAt)return;this.hintText=e.text,this.hintKeys=e.keys.slice(),this.hintPlate.replaceChildren(...e.keys.map(yS),_S(`span`,`hud__hint-text`,e.text))}this.hintShown=!0,this.hintPlate.classList.add(`is-shown`)}}setContextAction(e){e!==this.shownAction&&(this.shownAction=e,e!==`none`&&(this.actionLabel.data=gS[e]),this.action.classList.toggle(`is-shown`,e!==`none`))}flash(e){this.flashAnimation?.cancel(),this.flashLayer.className=`ui-flash ui-flash--${e}`;let t=this.calmFlashes.matches?hS[e]:mS[e];this.flashAnimation=this.flashLayer.animate(SS(e,t),{duration:pS[e],easing:`ease-out`})}hideCheckpoint=()=>{window.clearTimeout(this.checkpointTimer),this.checkpoint.classList.remove(`is-shown`)};prewarm(){if(this.visible||this.warmUpFrame!==void 0)return;this.element.classList.add(`is-warming`),this.streaks.classList.add(`is-active`),this.streaks.style.opacity=String(fS);let e=-1,t=n=>{e<0&&(e=n),n-e>=dS?this.endWarmUp():this.warmUpFrame=window.requestAnimationFrame(t)};this.warmUpFrame=window.requestAnimationFrame(t)}endWarmUp(){this.warmUpFrame!==void 0&&(window.cancelAnimationFrame(this.warmUpFrame),this.warmUpFrame=void 0,this.element.classList.remove(`is-warming`),this.streakStep>0||(this.streaks.classList.remove(`is-active`),this.streaks.style.opacity=`0`))}dispose(){window.clearTimeout(this.checkpointTimer),this.endWarmUp(),this.flashAnimation?.cancel(),this.flashAnimation=null,this.element.remove(),this.flashLayer.remove()}},wS=[`main`,`controls`,`pause`,`finish`],TS=`Find the line. Keep the speed.`,ES=`Debug run, not recorded`,eC=`–`,tC=250,nC=800,rC=`is-motion-reduced`,iC=[{action:`Move`,note:`or the arrow keys`,keys:[`W`,`A`,`S`,`D`]},{action:`Look`,keys:[`Mouse`]},{action:`Sprint`,keys:[`Shift`]},{action:`Jump`,note:`hold for height`,keys:[`Space`]},{action:`Slide`,keys:[`Ctrl`,`C`],either:!0},{action:`Vault / climb`,keys:[`E`]},{action:`Restart from checkpoint`,keys:[`R`]},{action:`Pause`,keys:[`Esc`,`P`],either:!0}],aC=[{title:`Wall run`,text:`Jump alongside a wall and hold W. Jump again to leap off.`},{title:`Ledges`,text:`Jump toward an edge to climb it.`},{title:`Flow`,text:`Keep sprinting to build momentum.`}];function Y(e,t,n){let r=document.createElement(e);return t&&(r.className=t),n!==void 0&&(r.textContent=n),r}function oC(e,t,n=!1){let r=Y(`section`,`menu__screen menu__screen--${e}`);r.setAttribute(`aria-label`,t);let i=Y(`div`,n?`menu__panel menu__panel--wide`:`menu__panel`);return r.append(i),{screen:r,panel:i}}function sC(){let e=`http://www.w3.org/2000/svg`,t=document.createElementNS(e,`svg`);t.setAttribute(`class`,`menu__mark`),t.setAttribute(`viewBox`,`7 8 18 14`),t.setAttribute(`aria-hidden`,`true`);let n=document.createElementNS(e,`path`);return n.setAttribute(`d`,`M7 22 16 8l9 14h-5l-4-6.5L12 22z`),n.setAttribute(`fill`,`currentColor`),t.append(n),t}function cC(){let e=Y(`p`,`menu__notice`);return e.setAttribute(`role`,`status`),e.hidden=!0,e}function lC(e,t){let n=eS(t);e.replaceChildren(Y(`span`,void 0,n.slice(0,-3)),Y(`span`,`menu__time-fraction`,n.slice(-3)))}function uC(e){let[t,n]=eS(e).split(`:`);return Number(t)*6e3+Math.round(Number(n)*100)}function dC(e){let t=Math.max(0,e),n=Math.floor(t/6e3),r=(t%6e3/100).toFixed(2);return n>0?`${n}:${r.padStart(5,`0`)}`:r}function fC(e){return(e<0?`−`:`+`)+dC(Math.abs(e))}var pC=class{root;settings;callbacks;listeners=new AbortController;unsubscribeSettings;container;views;settingsPanel;settingsSlots;notices;bestTime;fillFinish;current=`none`;controlsOrigin=`main`;keysLiveAt=0;constructor(e,t,n){this.root=e,this.settings=t,this.callbacks=n,this.container=Y(`div`,`menu`),this.container.dataset.screen=`none`,this.settingsPanel=this.buildSettings();let r=this.buildMainScreen(),i=this.buildControlsScreen(),a=this.buildPauseScreen(),o=this.buildFinishScreen();this.views={main:r.view,controls:i,pause:a.view,finish:o.view},this.settingsSlots={main:r.settingsSlot,pause:a.settingsSlot},this.settingsSlots.main.append(this.settingsPanel.element),this.notices=[r.notice,a.notice],this.bestTime=r.bestTime,this.fillFinish=o.fill,this.container.append(Y(`div`,`menu__scrim`));for(let e of wS)this.container.append(this.views[e].screen);e.append(this.container),this.applySettings(t.values),this.unsubscribeSettings=t.onChange(e=>this.applySettings(e)),window.addEventListener(`keydown`,this.onKeyDown,{signal:this.listeners.signal}),window.addEventListener(`keyup`,this.onKeyUp,{signal:this.listeners.signal})}get screen(){return this.current}show(e){if(e===`main`&&this.refreshBestTime(),e===this.current)return;e===`controls`&&(this.controlsOrigin=this.current===`pause`?`pause`:`main`),this.current=e,(e===`main`||e===`pause`)&&this.settingsSlots[e].append(this.settingsPanel.element);let t=e===`pause`||e===`finish`||e===`controls`&&this.controlsOrigin===`pause`;this.container.dataset.screen=e,this.container.classList.toggle(`is-open`,e!==`none`),this.container.classList.toggle(`is-dimmed`,t);for(let t of wS)this.views[t].screen.classList.toggle(`is-active`,t===e);if(e===`none`){let e=document.activeElement;e instanceof HTMLElement&&this.container.contains(e)&&e.blur();return}this.keysLiveAt=performance.now()+(e===`finish`?nC:tC);let n=this.views[e];n.screen.scrollTop=0,n.primary.focus({preventScroll:!0})}showFinish(e){this.fillFinish(e),this.show(`finish`)}setNotice(e){let t=e?.trim()??``;for(let e of this.notices)e.textContent=t,e.hidden=t===``}dispose(){this.listeners.abort(),this.unsubscribeSettings(),this.container.remove(),this.root.classList.remove(rC),this.current=`none`}buildMainScreen(){let{screen:e,panel:t}=oC(`main`,`Main menu`),n=Y(`p`,`menu__best`);n.hidden=!0;let r=Y(`span`,`menu__best-value`);n.append(Y(`span`,`menu__kicker`,`Best time`),r);let i=this.createButton(`btn-start`,`Start Game`,!0,()=>this.callbacks.onStart()),a=this.createButton(`btn-controls`,`Controls`,!1,()=>this.show(`controls`)),o=Y(`div`,`menu__actions`);o.append(i,a);let s=Y(`div`),c=cC();return t.append(sC(),Y(`h1`,`menu__logo`,`UPDRAFT`),Y(`p`,`menu__tagline`,TS),n,o,s,c),{view:{screen:e,primary:i},settingsSlot:s,notice:c,bestTime:{row:n,value:r}}}buildControlsScreen(){let{screen:e,panel:t}=oC(`controls`,`Controls`,!0),n=Y(`dl`,`menu__keys`);for(let e of iC){let t=Y(`dt`,void 0,e.action);e.note&&t.append(Y(`span`,`menu__key-note`,e.note));let r=Y(`dd`);e.keys.forEach((t,n)=>{n>0&&e.either&&r.append(Y(`span`,`menu__key-or`,`/`)),r.append(Y(`kbd`,`keycap`,t))});let i=Y(`div`,`menu__key-row`);i.append(t,r),n.append(i)}let r=Y(`div`,`menu__column`);r.append(Y(`h3`,`menu__kicker`,`Keyboard and mouse`),n);let i=Y(`ul`,`menu__tips`);for(let e of aC){let t=Y(`li`,`menu__tip`);t.append(Y(`h4`,`menu__tip-title`,e.title),Y(`p`,`menu__tip-text`,e.text)),i.append(t)}let a=Y(`div`,`menu__column`);a.append(Y(`h3`,`menu__kicker`,`Technique`),i);let o=Y(`div`,`menu__columns`);o.append(r,a);let s=this.createButton(`btn-back`,`Back`,!1,()=>this.leaveControls()),c=Y(`div`,`menu__actions menu__actions--narrow`);return c.append(s),t.append(Y(`h2`,`menu__heading`,`Controls`),o,c),{screen:e,primary:s}}buildPauseScreen(){let{screen:e,panel:t}=oC(`pause`,`Pause menu`),n=this.createButton(`btn-resume`,`Resume`,!0,()=>this.callbacks.onResume()),r=Y(`div`,`menu__actions`);r.append(n,this.createButton(`btn-checkpoint`,`Restart from checkpoint`,!1,()=>this.callbacks.onRestartCheckpoint()),this.createButton(`btn-restart-run`,`Restart run`,!1,()=>this.callbacks.onRestartRun()),this.createButton(`btn-pause-controls`,`Controls`,!1,()=>this.show(`controls`)),this.createButton(`btn-quit`,`Quit to menu`,!1,()=>this.callbacks.onQuitToMenu()));let i=Y(`div`),a=cC();return t.append(Y(`h2`,`menu__heading`,`Paused`),r,i,a),{view:{screen:e,primary:n},settingsSlot:i,notice:a}}buildFinishScreen(){let{screen:e,panel:t}=oC(`finish`,`Level complete`),n=Y(`p`,`menu__finish-time`),r=Y(`span`,`menu__badge`,`New best`),i=Y(`span`,`menu__delta`),a=Y(`span`),o=Y(`p`,`menu__finish-status`);o.append(r,i,a);let s=Y(`dd`),c=Y(`dd`),l=Y(`dl`,`menu__stats`);for(let[e,t]of[[`Best time`,s],[`Respawns`,c]]){let n=Y(`div`,`menu__stat`);n.append(Y(`dt`,`menu__kicker`,e),t),l.append(n)}let u=Y(`table`,`menu__splits`),d=Y(`tr`);for(let e of[`Checkpoint`,`Split`,`Section`]){let t=Y(`th`,void 0,e);t.scope=`col`,d.append(t)}let f=Y(`thead`);f.append(d);let p=Y(`tbody`);u.append(f,p);let m=this.createButton(`btn-finish-restart`,`Restart`,!0,()=>this.callbacks.onRestartRun()),h=this.createButton(`btn-finish-menu`,`Main menu`,!1,()=>this.callbacks.onQuitToMenu()),g=Y(`div`,`menu__actions`);g.append(m,h),t.append(Y(`h2`,`menu__finish-heading`,`LEVEL COMPLETE`),n,o,l,u,g);let _=(e,t,n,r,i=!1)=>{let a=Y(`th`);a.scope=`row`,a.append(Y(`span`,`menu__split-index`,e),t);let o=uC(n)-uC(r),s=Y(`tr`,i?`is-total`:void 0);return s.append(a,Y(`td`,void 0,eS(n)),Y(`td`,void 0,dC(o))),s};return{view:{screen:e,primary:m},fill:e=>{lC(n,e.time),r.hidden=!e.isNewBest;let t=e.isNewBest?e.previousBest:e.best;if(!e.recorded)i.textContent=``,a.textContent=ES;else if(t===null)i.textContent=``,a.textContent=`First completed run`;else{let n=uC(e.time)-uC(t);i.textContent=fC(n),i.classList.toggle(`is-ahead`,n<0),a.textContent=e.isNewBest?`on your previous best`:n===0?`level with your best`:`behind your best`}e.best===null?s.textContent=eC:lC(s,e.best),c.textContent=String(e.respawns);let o=[],l=0;e.splits.forEach((e,t)=>{o.push(_(String(t+1),e.label,e.time,l)),l=e.time}),o.push(_(``,`Finish`,e.time,l,!0)),p.replaceChildren(...o),u.hidden=e.splits.length===0}}}listen(e,t,n){e.addEventListener(t,n,{signal:this.listeners.signal})}createButton(e,t,n,r){let i=Y(`button`,n?`menu__btn menu__btn--primary`:`menu__btn`,t);return i.type=`button`,i.id=e,this.listen(i,`click`,()=>{r(),this.callbacks.onUiSound?.(`click`)}),this.listen(i,`pointerenter`,()=>this.callbacks.onUiSound?.(`hover`)),i}createSlider(e){let t=Y(`div`,`menu__setting`),n=Y(`label`,`menu__setting-label`,e.label);n.htmlFor=e.id;let r=Y(`input`,`menu__slider`);r.type=`range`,r.id=e.id,r.min=String(e.min),r.max=String(e.max),r.step=String(e.step);let i=Y(`output`,`menu__readout`);i.htmlFor.add(e.id);let a=Y(`div`,`menu__range`);return a.append(r,i),t.append(n,a),this.listen(r,`input`,()=>e.commit(r.valueAsNumber)),{row:t,set:t=>{r.valueAsNumber!==t&&(r.value=String(t));let n=(t-e.min)/(e.max-e.min);r.style.setProperty(`--pct`,String(Math.min(1,Math.max(0,n))));let a=e.format(t);i.textContent=a,r.setAttribute(`aria-valuetext`,a)}}}createToggle(e){let t=Y(`div`,`menu__setting`),n=Y(`span`,`menu__setting-label`,e.label);n.id=`${e.id}-label`;let r=Y(`button`,`menu__toggle`);r.type=`button`,r.id=e.id,r.setAttribute(`role`,`switch`),r.setAttribute(`aria-labelledby`,n.id);let i=Y(`span`,`menu__toggle-option`,e.on),a=Y(`span`,`menu__toggle-option`,e.off);r.append(i,a),t.append(n,r);let o=!1;return this.listen(r,`click`,t=>{let n=t.target===i||t.target!==a&&!o;n!==o&&e.commit(n),this.callbacks.onUiSound?.(`click`)}),this.listen(r,`pointerenter`,()=>this.callbacks.onUiSound?.(`hover`)),{row:t,set:t=>{o=t,r.setAttribute(`aria-checked`,String(t)),r.dataset.value=(t?e.on:e.off).toLowerCase(),i.classList.toggle(`is-selected`,t),a.classList.toggle(`is-selected`,!t)}}}buildSettings(){let e=this.createSlider({id:`opt-sensitivity`,label:`Mouse sensitivity`,min:v9,max:3,step:.05,format:e=>`${e.toFixed(2)}×`,commit:e=>this.settings.set({sensitivity:e})}),t=this.createToggle({id:`opt-motion`,label:`Camera motion`,on:`Full`,off:`Reduced`,commit:e=>this.settings.set({reduceMotion:!e})}),n=this.createSlider({id:`opt-volume`,label:`Volume`,min:0,max:1,step:.05,format:e=>`${Math.round(e*100)}%`,commit:e=>this.settings.set({volume:e})}),r=this.createToggle({id:`opt-fullscreen`,label:`Fullscreen while playing`,on:`On`,off:`Off`,commit:e=>this.settings.set({fullscreen:e})}),i=Y(`div`,`menu__settings`);return i.setAttribute(`role`,`group`),i.setAttribute(`aria-label`,`Settings`),i.append(Y(`p`,`menu__kicker`,`Settings`),e.row,t.row,n.row,r.row),{element:i,sync:i=>{e.set(i.sensitivity),t.set(!i.reduceMotion),n.set(i.volume),r.set(i.fullscreen)}}}applySettings(e){this.settingsPanel.sync(e),this.root.classList.toggle(rC,e.reduceMotion)}refreshBestTime(){let e=this.settings.getBestTime();this.bestTime.row.hidden=e===null,e!==null&&lC(this.bestTime.value,e)}leaveControls(){this.show(this.controlsOrigin)}moveFocus(e){if(this.current===`none`)return;let t=Array.from(this.views[this.current].screen.querySelectorAll(`button, input`));if(t.length===0)return;let n=t.findIndex(e=>e===document.activeElement);t[n<0?e>0?0:t.length-1:(n+e+t.length)%t.length].focus(),this.callbacks.onUiSound?.(`hover`)}isMenuButton(e){return e instanceof HTMLButtonElement&&this.container.contains(e)}onKeyDown=e=>{this.current===`none`||e.altKey||e.ctrlKey||e.metaKey||(e.key===`Escape`?this.current===`controls`&&(e.preventDefault(),this.leaveControls()):e.key===`ArrowDown`||e.key===`ArrowUp`?(e.preventDefault(),this.moveFocus(e.key===`ArrowDown`?1:-1)):(e.key===`Enter`||e.key===` `)&&this.isMenuButton(e.target)&&(e.preventDefault(),!e.repeat&&performance.now()>=this.keysLiveAt&&e.target.click()))};onKeyUp=e=>{this.current!==`none`&&e.key===` `&&this.isMenuButton(e.target)&&e.preventDefault()}};function mC(e,t,n,r){return e>=r.minX&&e<=r.maxX&&t>=r.minY&&t<=r.maxY&&n>=r.minZ&&n<=r.maxZ}var hC=class{checkpoints;spawn;reached=-1;constructor(e,t){this.checkpoints=e,this.spawn=t}get index(){return this.reached}get count(){return this.checkpoints.length}get respawnPoint(){return this.reached>=0?this.checkpoints[this.reached].respawn:this.spawn}reset(){this.reached=-1}update(e,t,n){for(let r=this.checkpoints.length-1;r>this.reached;r--)if(mC(e,t,n,this.checkpoints[r].trigger))return this.reached=r,this.checkpoints[r];return null}},gC=80,_C=2400,vC=6,yC=.74,bC=.74,xC=.8,SC=2.5,CC=1,wC=.03,TC=.0018,EC=.12,ew=.025,tw=4,nw=[1,0,0,0,0,-1,0,1,0,-1,0,0,0,0,1,0,1,0,0,0,1,1,0,0,0,1,0,0,0,-1,-1,0,0,0,1,0,0,1,0,0,0,1,1,0,0,0,-1,0,1,0,0,0,0,1],rw=.6;function iw(e){return Math.max(e.sx,e.sz)<rw?12:16}var aw=new Map;function ow(e){let t=aw.get(e);if(!t){t=new Float32Array((e+1)*2);for(let n=0;n<=e;n++){let r=n%e/e*Math.PI*2;t[n*2]=Math.cos(r),t[n*2+1]=Math.sin(r)}aw.set(e,t)}return t}function sw(e,t){return t&&e.sy>=SC&&!e.rotX&&!e.rotZ}function cw(e,t){let n=t?3:2;if(e.shape===`cylinder`){let t=iw(e);return(t+1)*n+t*2}return 8+8*n}function lw(e,t){let n=t?2:1;if(e.shape===`cylinder`){let t=iw(e);return t*n*6+(t-2)*6}return 12+24*n}function uw(e){let t=Math.imul(Math.round(e.x*100),0x9e3779b1)^Math.imul(Math.round(e.y*100),0x85ebca6b)^Math.imul(Math.round(e.z*100),0xc2b2ae35);t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825),t^=t>>>15;let n=(t>>>0)/0x7fffffff-1,r=Math.max(e.sx,e.sy,e.sz);return 1+n*(ew+-.015000000000000001*Math.min(1,Math.max(0,(r-tw)/12)))}var dw=class{uvScale;occlusion;positions;normals;uvs;colors;indices;vertices=0;indexCursor=0;originX=0;originY=0;originZ=0;m11=1;m12=0;m13=0;m21=0;m22=1;m23=0;m31=0;m32=0;m33=1;centreX=0;centreY=0;centreZ=0;baseY=0;height=1;contactLoop=!1;baseShade=1;wallShade=1;brightness=1;tintR=1;tintG=1;tintB=1;constructor(e,t,n,r){this.uvScale=n,this.occlusion=r,this.positions=new Float32Array(e*3),this.normals=new Float32Array(e*3),this.uvs=new Float32Array(e*2),this.colors=new Float32Array(e*3),this.indices=e>65535?new Uint32Array(t):new Uint16Array(t)}begin(e,t){let n=e.rotY??0,r=e.rotX??0,i=e.rotZ??0;if(n===0&&r===0&&i===0)this.m11=this.m22=this.m33=1,this.m12=this.m13=this.m21=this.m23=this.m31=this.m32=0;else{let e=Math.cos(r),t=Math.sin(r),a=Math.cos(n),o=Math.sin(n),s=Math.cos(i),c=Math.sin(i);this.m11=a*s+o*c*t,this.m12=o*s*t-a*c,this.m13=e*o,this.m21=e*c,this.m22=e*s,this.m23=-t,this.m31=a*c*t-o*s,this.m32=o*c+a*s*t,this.m33=e*a}if(this.centreX=e.x,this.centreY=e.y,this.centreZ=e.z,this.originX=this.m11*e.x+this.m21*e.y+this.m31*e.z,this.originY=this.m12*e.x+this.m22*e.y+this.m32*e.z,this.originZ=this.m13*e.x+this.m23*e.y+this.m33*e.z,this.tintR=e.tint?.[0]??1,this.tintG=e.tint?.[1]??1,this.tintB=e.tint?.[2]??1,!this.occlusion)return;let a=e.sx/2,o=e.sy/2,s=e.sz/2,c=e.shape===`cylinder`?Math.abs(this.m22)*o+Math.hypot(this.m21*a,this.m23*s):Math.abs(this.m21)*a+Math.abs(this.m22)*o+Math.abs(this.m23)*s;this.baseY=e.y-c,this.height=Math.max(c*2,1e-4),this.contactLoop=t,this.baseShade=t?xC:bC,this.wallShade=1-Math.min(EC,wC+TC*this.height),this.brightness=uw(e)}vertex(e,t,n,r,i,a,o,s){let c=this.vertices++,l=this.centreY+this.m21*e+this.m22*t+this.m23*n,u=this.m21*r+this.m22*i+this.m23*a,d=c*3;this.positions[d]=this.centreX+this.m11*e+this.m12*t+this.m13*n,this.positions[d+1]=l,this.positions[d+2]=this.centreZ+this.m31*e+this.m32*t+this.m33*n,this.normals[d]=this.m11*r+this.m12*i+this.m13*a,this.normals[d+1]=u,this.normals[d+2]=this.m31*r+this.m32*i+this.m33*a,this.uvs[c*2]=o*this.uvScale,this.uvs[c*2+1]=s*this.uvScale;let f=this.occlusion?this.shade(u,l):1;return this.colors[d]=f*this.tintR,this.colors[d+1]=f*this.tintG,this.colors[d+2]=f*this.tintB,c}shade(e,t){let n=Math.min(this.height,Math.max(0,t-this.baseY)),r;return r=this.contactLoop?n<=CC?this.baseShade+(this.wallShade-this.baseShade)*(n/CC):this.wallShade+(1-this.wallShade)*((n-CC)/(this.height-CC)):this.baseShade+(1-this.baseShade)*(n/this.height),(e>=0?r+(1-r)*e:r+(yC-r)*-e)*this.brightness}triangle(e,t,n){this.indices[this.indexCursor++]=e,this.indices[this.indexCursor++]=t,this.indices[this.indexCursor++]=n}quad(e,t,n,r){this.triangle(e,t,n),this.triangle(e,n,r)}};function fw(e,t,n){let r=t.sx/2,i=t.sy/2,a=t.sz/2;for(let t=0;t<6;t++){let o=t*9,s=nw[o],c=nw[o+1],l=nw[o+2],u=n&&c===0?3:2,d=e.vertices;for(let t=0;t<u;t++){let n=t===0?-1:t===u-1?1:-1+CC/i;for(let t=-1;t<=1;t+=2){let u=(s+nw[o+3]*t+nw[o+6]*n)*r,d=(c+nw[o+4]*t+nw[o+7]*n)*i,f=(l+nw[o+5]*t+nw[o+8]*n)*a,p=s===0?u+e.originX:f+e.originZ,m=c===0?d+e.originY:f+e.originZ;e.vertex(u,d,f,s,c,l,p,m)}}for(let t=0;t<u-1;t++){let n=d+t*2;e.quad(n,n+1,n+3,n+2)}}}function pw(e,t,n){let r=t.sx/2,i=t.sz/2,a=t.sy/2,o=iw(t),s=ow(o),c=n?3:2,l=Math.PI*(r+i)/o,u=e.originX+e.originZ,d=e.vertices;for(let t=0;t<c;t++){let n=t===0?-a:t===c-1?a:-a+CC;for(let t=0;t<=o;t++){let a=s[t*2],o=s[t*2+1],c=Math.hypot(a*i,o*r)||1;e.vertex(a*r,n,o*i,a*i/c,0,o*r/c,u+t*l,n+e.originY)}}for(let t=0;t<c-1;t++)for(let n=0;n<o;n++){let r=d+t*(o+1)+n,i=r+o+1;e.quad(r,i,i+1,r+1)}for(let t=-1;t<=1;t+=2){let n=e.vertices;for(let n=0;n<o;n++){let o=s[n*2]*r,c=s[n*2+1]*i;e.vertex(o,t*a,c,0,t,0,o+e.originX,c+e.originZ)}for(let r=1;r<o-1;r++)t>0?e.triangle(n,n+r+1,n+r):e.triangle(n,n+r,n+r+1)}}function mw(e,t,n){let r=0,i=0;for(let t of e){let e=sw(t,n);r+=cw(t,e),i+=lw(t,e)}let a=new dw(r,i,1/t,n);for(let t of e){let e=sw(t,n);a.begin(t,e),t.shape===`cylinder`?pw(a,t,e):fw(a,t,e)}let o=new bo;o.setAttribute(`position`,new io(a.positions,3)),o.setAttribute(`normal`,new io(a.normals,3)),o.setAttribute(`uv`,new io(a.uvs,2)),o.setAttribute(`color`,new io(a.colors,3)),o.setIndex(new io(a.indices,1));let{positions:s}=a,c=new pa;c.setFromArray(s);let l=c.getCenter(new H),u=0;for(let e=0;e<s.length;e+=3){let t=s[e]-l.x,n=s[e+1]-l.y,r=s[e+2]-l.z;u=Math.max(u,t*t+n*n+r*r)}return o.boundingBox=c,o.boundingSphere=new fo(l,Math.sqrt(u)),o}function hw(e){let t=Math.min(vC,Math.floor(e.vertices/_C));if(t<=1)return[e.parts];let n=1/0,r=1/0;for(let t of e.parts)n=Math.min(n,t.x),r=Math.min(r,t.z);for(let i=gC;;i*=2){let a=new Map;for(let t of e.parts){let e=Math.floor((t.x-n)/i)*65536+Math.floor((t.z-r)/i),o=a.get(e);o?o.push(t):a.set(e,[t])}if(a.size<=t)return[...a.values()]}}function gw(e){e.traverse(e=>{e instanceof _s&&e.geometry.dispose()}),e.clear()}var _w=(e,t,n={})=>{let r=n.castShadow??!0,i=n.receiveShadow??!0,a=n.ambientOcclusion??!0,o=new gi;o.name=n.name??`merged-parts`;let s=new Map;for(let t of e){let e=r&&t.shadow!==!1,n=e?t.mat:`${t.mat}:no-shadow`,i=s.get(n);i||(i={key:t.mat,castsShadow:e,parts:[],vertices:0},s.set(n,i)),i.parts.push(t),i.vertices+=cw(t,sw(t,a))}for(let[e,n]of s){let r=hw(n);r.forEach((s,c)=>{let l=new _s(mw(s,t.tileSize(n.key),a),t.get(n.key));l.name=r.length>1?`${e}#${c}`:e,l.castShadow=n.castsShadow,l.receiveShadow=i,l.matrixAutoUpdate=!1,o.add(l)})}return o},vw=1,yw=class extends mu{gridFromView;constructor(e,t,n,r){super(-e,e,e,-e,t,n),this.position.copy(r),this.lookAt(0,0,0),this.updateMatrix();let i=new H,a=new H;this.matrix.extractBasis(i,a,new H);let o=e=>e.x-e.y*r.x/r.y,s=e=>e.z-e.y*r.z/r.y;this.gridFromView=new hr().set(o(i),o(a),0,0,-s(i),-s(a),0,0,i.y/r.y,a.y/r.y,1,0,0,0,0,1),this.updateProjectionMatrix()}updateProjectionMatrix(){super.updateProjectionMatrix(),this.gridFromView&&(this.projectionMatrix.multiply(this.gridFromView),this.projectionMatrixInverse.copy(this.projectionMatrix).invert())}},bw=48,xw=220,Sw=1,Cw=4e-6,ww=2048,Tw=.0015;function Ew(e){e.fog=new wi(q.haze,Tw)}var eT=[.8,.9,1],tT=.6,nT={uCanyon:{value:new V(-1e6,1)},uCanyonFloor:{value:new H(eT[0],eT[1],eT[2]).multiplyScalar(.42)}},rT=class{sun=new gu(q.sunLight,7.6);hemisphere=new tu(q.skyLight,q.groundLight,1.6);towardSun=new H;slideX;slideZ;texelSize;constructor(e,t,n={}){let r=n.shadowMapSize??ww;this.texelSize=96/r,this.towardSun.copy(t).normalize(),this.slideX=this.towardSun.x/this.towardSun.y,this.slideZ=this.towardSun.z/this.towardSun.y;let i=this.sun.shadow;i.mapSize.set(r,r),i.camera=new yw(bw,1,520,this.towardSun),i.radius=Sw,i.bias=Cw,this.sun.castShadow=!0,e.add(this.sun,this.sun.target,this.hemisphere),this.update(new H)}update(e){let t=this.texelSize,n=e.y*this.slideX,r=e.y*this.slideZ,i=Math.round((e.x-n)/t)*t,a=Math.round((e.z-r)/t)*t,o=this.sun.target.position;o.set(i+n,e.y,a+r),this.sun.position.copy(o).addScaledVector(this.towardSun,xw),this.sun.target.updateMatrixWorld(),this.sun.updateMatrixWorld()}dispose(){this.sun.target.removeFromParent(),this.sun.removeFromParent(),this.hemisphere.removeFromParent(),this.sun.dispose(),this.hemisphere.dispose()}},iT=new H(.45,.55,.7).normalize(),aT=new V(23.96,11.72),oT=function(e){let t=Math.sin(e),n=Math.cos(e);return`mat2(${[t,n,-n,t].map(e=>e.toFixed(7)).join(`, `)})`}(Math.PI/3),sT=new W(q.sandstone).lerp(new W(q.street),.55),cT=new W(q.roof);function lT(e){return`mat3(${e.elements.map(e=>e.toFixed(7)).join(`, `)})`}var uT=lT(new U().set(.59719,.35458,.04823,.076,.90834,.01566,.0284,.13383,.83777).invert()),dT=lT(new U().set(1.60475,-.53108,-.07367,-.10208,1.10813,-.00605,-.00327,-.07276,1.07602).invert()),fT=`
varying vec3 vDirection;

void main() {
  vDirection = position;
  // Rotation only: the dome stays centred on whichever camera draws it, with no per-frame bookkeeping.
  vec4 clipPosition = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  // z = w pins the dome to the far plane, so its size never has to match the camera range.
  gl_Position = clipPosition.xyww;
}
`,pT=`
uniform vec3 uSunDirection;
uniform float uTime;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uSunGlow;
uniform vec3 uCloud;
uniform vec3 uHaze;
uniform vec2 uCloudOffset;
#ifdef SKY_ENVIRONMENT
uniform vec3 uGround;
uniform vec3 uRoofs;
#endif

varying vec3 vDirection;

#include <common>
#include <dithering_pars_fragment>

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 cell = floor(p);
  vec2 t = fract(p);
  t = t * t * (3.0 - 2.0 * t);
  return mix(
    mix(hash21(cell), hash21(cell + vec2(1.0, 0.0)), t.x),
    mix(hash21(cell + vec2(0.0, 1.0)), hash21(cell + vec2(1.0, 1.0)), t.x),
    t.y
  );
}

// Four octaves, each rotated so the lattice never lines up with itself. Returns 0..1.
float fbm(vec2 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int octave = 0; octave < 4; octave++) {
    sum += amplitude * valueNoise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3;
    amplitude *= 0.5;
  }
  return sum / 0.9375;
}

#ifdef SKY_ENVIRONMENT
// The city as a mirror sees it. Glass needs something to reflect: a plain sky gradient turns a
// curtain wall into a painted panel, most of all at arm's length during a wall run.

// How much of a direction is covered by a ring of buildings, 'columns' of them around the
// horizon, a quarter of the plots empty, tops between 'low' and 'high' (tangent of elevation).
float skylineRing(vec3 dir, float columns, float low, float high, float seed) {
  float column = floor((atan(dir.z, dir.x) / 6.2831853 + 0.5) * columns);
  float tall = hash21(vec2(column, seed));
  float built = step(0.25, hash21(vec2(column, seed + 7.0)));
  float top = mix(low, high, tall * tall) * built;
  float elevation = dir.y / max(length(dir.xz), 1e-4);
  return 1.0 - smoothstep(top - 0.004, top + 0.004, elevation);
}

// Pale roofs between dark streets, seen from above. 'depth' is the sine of the angle below the horizon.
float roofBlocks(vec3 dir, float depth) {
  vec2 plan = 1.6 * dir.xz / max(depth, 0.02);
  vec2 inBlock = abs(fract(plan) - 0.5);
  // Soft edges: the map is only a few hundred texels across, and hard ones would show its grid.
  float roof = step(0.3, hash21(floor(plan) + 40.0)) * (1.0 - smoothstep(0.3, 0.42, max(inBlock.x, inBlock.y)));
  // Toward the horizon the blocks shrink below a texel: fade them into the plain tone instead.
  return roof * smoothstep(0.07, 0.3, depth);
}
#endif

// Inverse of three's ACESFilmicToneMapping at exposure 1: the scene radiance that will be
// tone mapped back to exactly this display colour.
vec3 displayToScene(vec3 color) {
  // Stay just below the curve's white point, where the inverse runs off to infinity.
  vec3 y = clamp(${dT} * color, 0.0, 0.995);
  // RRTAndODTFit(v) = y rearranged into a quadratic a*v^2 + b*v + c = 0 (positive root).
  vec3 a = 1.0 - 0.983729 * y;
  vec3 b = 0.0245786 - 0.4329510 * y;
  vec3 c = -(0.000090537 + 0.238081 * y);
  vec3 v = (-b + sqrt(b * b - 4.0 * a * c)) / (2.0 * a);
  return max(${uT} * v, 0.0) * 0.6;
}

void main() {
  vec3 dir = normalize(vDirection);
  float height = max(dir.y, 0.0); // sine of the elevation above the horizon
  float sunCos = dot(dir, uSunDirection);
  float towardSun = max(sunCos, 0.0);
  vec2 sunBearing = normalize(uSunDirection.xz);
  // 1 when facing the sun's compass bearing, 0 with the sun at our back.
  float sunSide = 0.5 + 0.5 * dot(normalize(dir.xz + vec2(1e-5)), sunBearing);

  // Clear blue overhead easing to pale blue, then a peach band that hugs the horizon.
  // The band is taller, stronger and brighter on the sun's side of the sky.
  vec3 color = mix(uMid, uZenith, smoothstep(0.0, 0.62, height));
  float band = exp(-height * mix(9.0, 4.5, sunSide));
  color = mix(color, uHorizon, band * mix(0.62, 1.0, sunSide));
  color *= 1.0 + 0.12 * band * sunSide * sunSide;

  // The glow around the sun. Its wide part is laid over the sky as light (a screen), never mixed
  // into it: halfway between sky blue and sun gold lies a flat grey, and a wide mixed-in bloom
  // spread that grey over a third of the frame on the legs that run toward the sun. Only the
  // last few degrees around the disc turn gold.
  vec3 glow = mix(uHorizon, uSunGlow, 0.45);
  color = 1.0 - (1.0 - color) * (1.0 - glow * 0.16 * pow(towardSun, 20.0));
  color = mix(color, glow, 0.36 * pow(towardSun, 60.0));

  if (dir.y > 0.0) {
    // High cirrus only: thin, translucent, feathered. Flatten the view ray onto a cloud deck;
    // the generous offset keeps the deck from squashing into stripes toward the horizon.
    vec2 deck = dir.xz / (dir.y + 0.34);
    vec2 drift = uTime * vec2(0.0034, 0.0012);
    // The first axis of the flow runs along the wind (see CIRRUS_WIND_HEADING).
    vec2 flow = ${oT} * deck + drift + uCloudOffset;
    // A slow, wide meander bends the flow: no fibre is a straight line, and none curls into
    // an arc either.
    vec2 meander = vec2(valueNoise(flow * 0.5 + 3.7), valueNoise(flow * 0.5 + 19.1)) - 0.5;
    vec2 combed = flow + 1.1 * meander;

    // Soft tufts, combed into fibres by a finer and more stretched noise, and present only in
    // scattered fields: most of the sky stays clear.
    float tufts = fbm(combed * vec2(0.8, 1.7));
    float fibres = fbm(combed * vec2(1.6, 6.5) + 31.7);
    float fields = smoothstep(0.38, 0.7, valueNoise(flow * 0.7 + 9.1));
    float cirrus = smoothstep(0.46, 0.86, tufts + 0.34 * (fibres - 0.5)) * fields;
    cirrus *= mix(0.5, 1.0, smoothstep(0.3, 0.7, fibres));
    // Every lane of fibres thins out and thickens at places of its own, so a field is made of
    // strokes of all lengths: a sheaf of streaks that all start and end together is a plume.
    cirrus *= mix(0.25, 1.0, smoothstep(0.24, 0.56, valueNoise(combed * vec2(0.85, 4.6) + 57.3)));

    // Clouds have thinned to nothing well above the skyline (a streak that rises from behind
    // a tower reads as its smoke), and they stay out of the glare.
    float fade = smoothstep(0.06, 0.46, dir.y) * (1.0 - 0.75 * pow(towardSun, 5.0));
    // Display colours stay below white: cream overhead, picking up the peach of the horizon
    // lower down and the glow of the sun on its side of the sky.
    vec3 lit = mix(uCloud, uHorizon, 0.4 * (1.0 - smoothstep(0.1, 0.6, dir.y)));
    lit = mix(lit, uSunGlow, 0.5 * towardSun);
    color = mix(color, lit, 0.55 * cirrus * fade);
  }

  #ifndef SKY_ENVIRONMENT
    // The sun itself: a tight halo and the disc. Left out of the environment map, where the
    // directional light already stands for it (it would light shadows and double highlights).
    float halo = 0.42 * pow(towardSun, 700.0) + 1.0 * pow(towardSun, 5000.0);
    float disc = smoothstep(0.99982, 0.99994, sunCos);
    color += uSunGlow * (halo + 4.0 * disc);
  #endif

  // How much of the horizon haze covers this direction (all of it at and below the horizon).
  float haze = 1.0 - smoothstep(0.0, 0.075, dir.y);

  #ifdef SKY_ENVIRONMENT
    // Haze first, then two rings of skyline standing in it: a low pale one far out, and a
    // taller one nearer by that is ivory where the sun strikes it and dusky against the light.
    color = mix(color, uHaze, haze);
    color = mix(color, mix(uHaze, uGround, 0.3), skylineRing(dir, 110.0, 0.015, 0.11, 3.0));
    vec3 nearTone = mix(mix(uRoofs, uHaze, 0.35), mix(uGround, uHaze, 0.25), smoothstep(0.25, 0.75, sunSide));
    color = mix(color, nearTone, skylineRing(dir, 46.0, 0.03, 0.3, 11.0));
    // Below the horizon: the roofs of the city, never black.
    vec3 below = mix(uGround, uRoofs, 0.55 * roofBlocks(dir, -dir.y));
    color = mix(color, below, smoothstep(0.0, 0.05, -dir.y));
  #endif

  gl_FragColor = vec4(displayToScene(color), 1.0);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>

  #ifndef SKY_ENVIRONMENT
    // Same place in the pipeline as three's fog_fragment, so the far end of the fogged city and
    // the bottom of the sky are the same colour whatever the render target is.
    gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, haze);
  #endif

  #include <dithering_fragment>
}
`;function mT(e,t){return new tl({name:t?`sky-environment`:`sky`,defines:t?{SKY_ENVIRONMENT:``}:{},uniforms:{uSunDirection:{value:e},uTime:{value:0},uZenith:{value:new W(q.skyZenith)},uMid:{value:new W(q.skyMid)},uHorizon:{value:new W(q.skyHorizon)},uSunGlow:{value:new W(q.sunGlow)},uCloud:{value:new W(q.cloud)},uHaze:{value:new W(q.haze)},uCloudOffset:{value:aT},uGround:{value:sT},uRoofs:{value:cT}},vertexShader:fT,fragmentShader:pT,side:1,depthTest:!1,depthWrite:!1,fog:!1,dithering:!t})}var hT=class{object;sunDirection=iT.clone();geometry=new mc(2,2,2);material=mT(this.sunDirection,!1);environmentTargets=[];constructor(){let e=new _s(this.geometry,this.material);e.name=`sky`,e.frustumCulled=!1,e.renderOrder=-1e3,e.matrixAutoUpdate=!1;let t=new W(q.haze),n=this.material.uniforms.uHaze.value;e.onBeforeRender=e=>{let r=e.getRenderTarget()===null?e.outputColorSpace:En.workingColorSpace;t.getRGB(n,r)},this.object=e}createEnvironment(e){let t=mT(this.sunDirection,!0);t.uniforms.uTime.value=this.material.uniforms.uTime.value;let n=new Ti;n.add(new _s(this.geometry,t));let r=new Td(e),i=r.fromScene(n,0,.1,10);return r.dispose(),t.dispose(),this.environmentTargets.push(i),i.texture}update(e,t){this.material.uniforms.uTime.value+=e}dispose(){this.object.removeFromParent(),this.geometry.dispose(),this.material.dispose();for(let e of this.environmentTargets)e.dispose();this.environmentTargets.length=0}},gT=0x51a7e11d,_T=34,vT=60,yT=80,bT=130,xT=260,ST=240,CT=700,wT=1300,TT=2600,ET=[52,44,56,48],eE=[16,16,16,24],tE=[64,56,72],nE=[16,24,16],rE=4,iE=12,aE=.4,oE=3.5,sE=.4,cE=.9,lE=.4,uE=.15,dE=8,fE=1.2,pE=.8,mE=650,hE=.3,gE=[[[`facadeSand`,6],[`facadeIvory`,2.5],[`facadeConcrete`,1]],[[`facadeIvory`,6],[`facadeSand`,2],[`facadeConcrete`,1.5]],[[`facadeConcrete`,5],[`facadeIvory`,3],[`facadeSand`,1]]],_E={facadeIvory:[[1,1,1],[1,1,1],[.88,.85,.8],[.78,.78,.78],[.94,.88,.76]],facadeSand:[[1,1,1],[.84,.82,.78],[1.1,1.02,.9],[.74,.71,.69]],facadeConcrete:[[1,1,1],[.8,.8,.82],[1.15,1.12,1.08],[.68,.68,.7]]},vE=[[1,1,1],[.9,.9,.9],[.8,.8,.8]],yE=[[{material:`roof`,tone:[1,1,1]},.6],[{material:`roof`,tone:[.76,.74,.7]},2.5],[{material:`roof`,tone:[.58,.57,.55]},2.2],[{material:`paver`,tone:[.85,.8,.72]},2],[{material:`concrete`,tone:[1,1,1]},2],[{material:`concrete`,tone:[.62,.62,.64]},2.2],[{material:`concrete`,tone:[.4,.4,.43]},1.6]],bE=[.34,.34,.36],xE=[.62,.62,.64],SE=e=>e.maxX-e.minX,CE=e=>e.maxZ-e.minZ,wE=e=>SE(e)*CE(e),X=(e,t,n)=>e+(t-e)*n,TE=(e,t,n)=>Math.min(n,Math.max(t,e));function EE(e,t,n){let r=TE((n-e)/(t-e),0,1);return r*r*(3-2*r)}function eD(e,t){return{minX:e.minX+t,maxX:e.maxX-t,minZ:e.minZ+t,maxZ:e.maxZ-t}}function tD(e,t){return e.minX<t.maxX&&e.maxX>t.minX&&e.minZ<t.maxZ&&e.maxZ>t.minZ}function nD(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}function rD(e,t){let n=Math.imul(Math.round(e),668265261)^Math.imul(Math.round(t),374761393)^gT;return n=Math.imul(n^n>>>15,0x85ebca6b),((n=Math.imul(n^n>>>13,0xc2b2ae35))^n>>>16)>>>0}function iD(e,t){let n=Math.floor(e),r=Math.floor(t),i=EE(0,1,e-n),a=EE(0,1,t-r),o=(e,t)=>rD(n+e,r+t)/4294967296;return X(X(o(0,0),o(1,0),i),X(o(0,1),o(1,1),i),a)}function aD(e,t){let n=0;for(let e of t)n+=e[1];let r=e()*n;for(let e of t)if((r-=e[1])<0)return e[0];return t[t.length-1][0]}function oD(e,t){return t[Math.floor(e()*t.length)]}function sD(e,t,n,r,i){let a={shape:`box`,x:(t.minX+t.maxX)/2,y:(n+r)/2,z:(t.minZ+t.maxZ)/2,sx:SE(t),sy:r-n,sz:CE(t),mat:e};return i&&(a.tint=i),a}function cD(e,t,n,r,i){return{...sD(e,t,n,r,i),shape:`cylinder`}}var lD=class e{footprints;constructor(e){let{bounds:t}=e;this.footprints=e.buildings.length>0?e.buildings:[{minX:t.minX,maxX:t.maxX,minZ:t.minZ,maxZ:t.maxZ,topY:e.spawn.y}]}static gap(e,t){let n=Math.max(0,t.minX-e.maxX,e.minX-t.maxX),r=Math.max(0,t.minZ-e.maxZ,e.minZ-t.maxZ);return Math.hypot(n,r)}distanceTo(t){let n=1/0;for(let r of this.footprints)n=Math.min(n,e.gap(t,r));return n}distanceToPoint(e,t){return this.distanceTo({minX:e,maxX:e,minZ:t,maxZ:t})}roofLineNear(t){let n=this.distanceTo(t)+45,r=1/0;for(let i of this.footprints)e.gap(t,i)<=n&&(r=Math.min(r,i.topY));return r}},uD=class{batches=new Map;matrix=new hr;position=new H;rotation=new bn;scale=new H;euler=new Tr;add(e,t,n,r,i){let a=`${n}:${e}:${t}`,o=this.batches.get(a);o||(o={shape:e,material:t,layer:n,matrices:[]},this.batches.set(a,o)),this.rotation.setFromEuler(this.euler.set(r,0,i)),this.matrix.compose(this.position,this.rotation,this.scale);for(let e of this.matrix.elements)o.matrices.push(e)}box(e,t,n,r,i,a,o,s=0,c=0){this.position.set(t,n,r),this.scale.set(i,a,o),this.add(`box`,e,`roof`,s,c)}streetBox(e,t,n,r,i,a,o){this.position.set(t,n,r),this.scale.set(i,a,o),this.add(`box`,e,`street`,0,0)}roadPaint(e,t,n,r,i){this.position.set(e,t,n),this.scale.set(r,1,i),this.add(`paint`,`plaster`,`street`,0,0)}tank(e,t,n,r,i){this.position.set(e,t,n),this.scale.set(r,i,r),this.add(`tank`,`wood`,`roof`,0,0)}build(e){let t={box:new mc(1,1,1),tank:dD(),paint:new yc(1,1).rotateX(-Math.PI/2)},n=[];for(let r of this.batches.values()){let i=r.matrices.length/16,a=new nc(t[r.shape],e.copy(r.material),i);a.name=`city-props-${r.layer}-${r.shape}-${r.material}`,a.instanceMatrix.array.set(r.matrices),a.computeBoundingSphere(),a.castShadow=r.layer===`roof`,a.receiveShadow=r.layer===`roof`,a.matrixAutoUpdate=!1,n.push(a)}for(let e of Object.values(t))n.some(t=>t.geometry===e)||e.dispose();return n}};function dD(){let e=new hc(.5,.5,1,14).translate(0,.5,0),t=new gc(.56,.24,14).translate(0,1.12,0),n=h2([e,t]);return e.dispose(),t.dispose(),n}var fD=420,pD=4,mD=class e{blueprint;module;near=[];far=[];props=new uD;route;streetY;killY;sites=[];precincts=[];sightLines=[];heroRise;heroX=0;heroZ=0;constructor(e,t){this.blueprint=e,this.module=t,this.route=new lD(e),this.streetY=e.streetY,this.killY=e.killY,this.heroRise=TE(1.8*(e.spawn.y-this.streetY),110,170)}plan(){let{bounds:e}=this.blueprint,t=1420,n=this.layOutStreets(e.minX-t,e.maxX+t,ET,eE,`x`),r=this.layOutStreets(e.minZ-t,e.maxZ+t,tE,nE,`z`);this.addGround(),this.addLandmarks();for(let e of n.blocks)for(let t of r.blocks)this.addBlock({minX:e.min,maxX:e.max,minZ:t.min,maxZ:t.max});return this.addStreetLife(n,r),{near:this.near,far:this.far,props:this.props}}snap(e){return Math.round(e/this.module)*this.module}snapDown(e){return Math.floor(e/this.module)*this.module}snapUp(e){return Math.ceil(e/this.module)*this.module}layOutStreets(e,t,n,r,i){let a=0;for(let e=0;e<n.length;e++)a+=n[e]+r[e];let o=(e,t,i)=>{let o={blocks:[],streets:[]},s=Math.floor(t/a)*a-a+e;for(let e=0;s<i;e++){let t=s+n[e%n.length],i=t+r[e%r.length];o.blocks.push({min:s,max:t}),o.streets.push({min:t,max:i}),s=i}return o},{bounds:s}=this.blueprint,c=i===`x`?s.minX:s.minZ,l=i===`x`?s.maxX:s.maxZ,u=0,d=1/0;for(let e=0;e<a;e+=this.module){let t=0;for(let n of o(e,c-a,l+a).streets)for(let e of this.route.footprints){let r=(i===`x`?e.minX:e.minZ)-rE,a=(i===`x`?e.maxX:e.maxZ)+rE,o=i===`x`?e.maxZ-e.minZ:e.maxX-e.minX;t+=Math.max(0,Math.min(a,n.max)-Math.max(r,n.min))*o}t<d&&(d=t,u=e)}return o(u,e,t)}addGround(){let{bounds:e}=this.blueprint,t={minX:e.minX-TT,maxX:e.maxX+TT,minZ:e.minZ-TT,maxZ:e.maxZ+TT};this.far.push(sD(`street`,t,this.streetY-2,this.streetY));for(let e of this.route.footprints){let t=eD(e,-4);this.far.push(sD(`paver`,t,this.streetY,this.streetY+aE+.1))}}addStreetLife(e,t){let{bounds:n}=this.blueprint,r=nD(0x51a79bdd),i={minX:n.minX-ST,maxX:n.maxX+ST,minZ:n.minZ-ST,maxZ:n.maxZ+ST};this.addStreetsAlong(`z`,e.streets,t.streets,i,r),this.addStreetsAlong(`x`,t.streets,e.streets,i,r)}addStreetsAlong(e,t,n,r,i){let a=e===`z`?r.minZ:r.minX,o=e===`z`?r.maxZ:r.maxX,s=e===`z`?r.minX:r.minZ,c=e===`z`?r.maxX:r.maxZ,l=this.streetY+.18,u=(t,n,r,i,a)=>{let o=e===`z`?n:t,s=e===`z`?t:n,c=this.route.distanceToPoint(o,s);c<6||c>ST||a(o,s,e===`z`?i:r,e===`z`?r:i)},d=(e,t,n,r)=>this.props.roadPaint(e,l,t,n,r),f=(e,t)=>n.some(n=>e>n.min-t&&e<n.max+t);for(let e of t){if(e.max<s||e.min>c)continue;let t=(e.min+e.max)/2,r=e.max-e.min,l=Math.round((r-2)/oE);for(let e=1;e<l;e++){let n=t+(e-l/2)*oE;for(let e=this.snap(a);e<o;e+=11)f(e,7)||u(e,n,4,.4,d)}for(let t of n)if(!(t.max<a||t.min>o))for(let n of[t.min-3,t.max+3])for(let t=e.min+2.2;t<e.max-1.6;t+=1.3)u(n,t,3.2,.6,d);for(let e=0;e<l;e++){let n=e===0||e===l-1,r=t+(e+.5-l/2)*oE,s=a+i()*30;for(;s<o;){let e=i()<.08,t=!e&&i()<.18,a=e?11.5:t?5.6:X(4.1,4.9,i()),o=e?2.6:t?2.1:1.85,c=e?3.1:t?2.3:X(1.4,1.7,i()),l=i()<.55?`metal`:`metalDark`;f(s,a/2+5)||u(s,r,a,o,(e,t,n,r)=>this.props.streetBox(l,e,this.streetY+c/2,t,n,c,r)),s+=a+(n?X(.8,16,i()**2):X(7,70,i()))}}}}addBlock(t){let n=this.route.distanceTo(t);if(n>wT)return;let r=nD(rD(t.minX,t.minZ));if(n<CT&&this.far.push(sD(`paver`,t,this.streetY,this.streetY+aE)),n>800&&r()<.25)return;let i=n<330?2+Math.floor(r()*3):n<650?1+Math.floor(r()*2):1,a=this.subdivide(eD(t,rE),i,r),o=a[0];for(let e of a)wE(e)>wE(o)&&(o=e);let s={stones:gE[e.quarterAt((t.minX+t.maxX)/2,(t.minZ+t.maxZ)/2)],cornice:r()};for(let e of a){if(this.sites.some(t=>tD(e,t)))continue;let t=this.fitBesideRoute(e);t&&this.addBuilding(t,s,e===o,r)}}static quarterAt(e,t){let n=iD(e/340+31.7,t/340-12.3);return n<.43?0:n<.6?1:2}subdivide(e,t,n){let r=[e];for(;r.length<t;){let e=0;for(let t=1;t<r.length;t++)wE(r[t])>wE(r[e])&&(e=t);let t=r[e],i=SE(t)>=CE(t),a=i?SE(t):CE(t),o=n()<.3?this.module:0;if(a<24+o)break;let s=TE(this.snap(a*X(.36,.64,n())),iE,a-iE-o),c={...t},l={...t};i?(c.maxX=t.minX+s,l.minX=c.maxX+o):(c.maxZ=t.minZ+s,l.minZ=c.maxZ+o),r.splice(e,1,c,l)}return r}fitBesideRoute(e){let t=e;for(let e of this.route.footprints){let n=eD(e,-9);if(!tD(t,n))continue;let r=[{...t,maxX:this.snapDown(n.minX)},{...t,minX:this.snapUp(n.maxX)},{...t,maxZ:this.snapDown(n.minZ)},{...t,minZ:this.snapUp(n.maxZ)}],i=null;for(let e of r)Math.min(SE(e),CE(e))<iE||(!i||wE(e)>wE(i))&&(i=e);if(!i)return null;t=i}return t}district(e,t){let n=Math.exp(-((e-this.heroX)**2+(t-this.heroZ)**2)/(2*190**2));return Math.min(1,iD(e/300,t/300)*.85+n*.6)}towerAllowance(e,t,n){let r=.5*(e-yT)+8,i=X(140,200,EE(450,900,e));return Math.min(r,i)*X(.5,1,this.district(t,n))}skylineCeiling(e,t,n){let r=1/0;for(let n of this.precincts)Math.hypot(e-n.x,t-n.z)<n.radius&&(r=Math.min(r,n.ceiling));for(let i of this.sightLines){let a=i.toX-i.fromX,o=i.toZ-i.fromZ,s=TE(((e-i.fromX)*a+(t-i.fromZ)*o)/(a*a+o*o),0,1);Math.hypot(e-(i.fromX+a*s),t-(i.fromZ+o*s))<i.halfWidth&&(r=Math.min(r,n+pD))}return r}addBuilding(e,t,n,r){let i=this.route.distanceTo(e),a=this.route.roofLineNear(e),o=(e.minX+e.maxX)/2,s=(e.minZ+e.maxZ)/2,c=TE(t.cornice+(r()-.5)*.4,0,1),l,u=!1;if(i<vT)l=a-X(10,40,c);else if(i<yT)l=a-X(6,30,c);else{let e=this.towerAllowance(i,o,s),t=i>mE?.55:TE(.14+(i-yT)/520,0,.7)*(.35+1.5*this.district(o,s));n&&e>=16&&r()<t?(u=!0,l=a+Math.max(12,e*X(.3,1,r()**1.5))):l=a-X(i>350?-18:-6,i>350?56:46,c)}let d=this.skylineCeiling(o,s,a);if(l>d&&(l=d-X(0,22,r()),u&&=l>=a+12),i<_T&&(l=Math.min(l,this.killY-6)),(l=this.snapDown(l))-this.streetY<12)return;let f=aD(r,t.stones);if(u){this.addTower(e,l,i,o,s,f,r);return}let p=1/0;i<yT&&(p=a-3),i<_T&&(p=Math.min(p,this.killY-1)),this.addLowRise(e,l,{parts:i<bT?this.near:this.far,distance:i,facade:f,tone:oD(r,_E[f]),deck:aD(r,yE),propCeiling:p,random:r})}addLowRise(e,t,n){let{random:r}=n,i=Math.min(SE(e),CE(e)),a=Math.max(SE(e),CE(e)),o=aD(r,[[`flat`,5],[`steppedBack`,i>=5*this.module?3:0],[`wings`,a>=24+this.module?3:0]]);if(o===`steppedBack`){let a=r()<.6?1:2,o=i>=7*this.module&&r()<.5?2*this.module:this.module,s=t-a*this.module;this.addVolume(n,e,this.streetY,s,!1),this.addVolume(n,eD(e,o),s,t,!0)}else if(o===`wings`){let i=TE(this.snap(a*X(.38,.62,r())),iE,a-iE),o={...e},s={...e};SE(e)>=CE(e)?o.maxX=s.minX=e.minX+i:o.maxZ=s.minZ=e.minZ+i;let c=Math.floor((t-this.streetY)/this.module),l=Math.min(1+Math.floor(r()*3),c-2)*this.module,u=r()<.5;this.addVolume(n,o,this.streetY,u?t-l:t,!0),this.addVolume(n,s,this.streetY,u?t:t-l,!0)}else this.addVolume(n,e,this.streetY,t,!0)}addVolume(e,t,n,r,i){let{parts:a,distance:o,deck:s}=e;if(a.push(sD(e.facade,t,n,r,e.tone)),o>xT)return;let c=eD(t,sE),l=r+uE;if(o<bT){let e=r+cE;a.push(sD(`concrete`,{...t,maxZ:c.minZ},r,e),sD(`concrete`,{...t,minZ:c.maxZ},r,e),sD(`concrete`,{...c,minX:t.minX,maxX:c.minX},r,e),sD(`concrete`,{...c,minX:c.maxX,maxX:t.maxX},r,e)),l=r+lE}if(a.push(sD(s.material,c,r,l,s.tone)),!i)return;let u=o<bT?1:.5;this.furnishRoof(eD(c,1.2),l,u,e.propCeiling-l,a,e.random)}addTower(e,t,n,r,i,a,o){let s=n<bT?this.near:this.far,c=n<=mE,l=Math.hypot(r-this.heroX,i-this.heroZ)<fD,u=aD(o,[[a,6.8],[`glassBronze`,n<bT||l?0:1.1],[`glassSmoke`,n<bT?0:1.3]]),d=oD(o,u===a?_E[a]:vE),f=Math.min(SE(e),CE(e)),p=Math.max(SE(e),CE(e)),m=c&&n>xT&&t>this.blueprint.spawn.y+hE*this.heroRise,h=aD(o,[[`shaft`,5],[`slab`,p>=9*this.module?2.5:0],[`pair`,p>=8*this.module&&f>=5*this.module?2.5:0],[`drum`,m&&f>=7*this.module?1:0]]),g=h===`drum`?cD:sD,_=Math.min(SE(e),this.snap(X(24,40,o()))),v=Math.min(CE(e),this.snap(X(24,40,o())));if(h===`slab`){let t=Math.min(f,this.snap(X(14,20,o()))),n=Math.min(p,this.snap(X(40,56,o())));_=SE(e)>=CE(e)?n:t,v=SE(e)>=CE(e)?t:n}else h===`drum`?_=v=Math.min(f,this.snap(X(28,36,o()))):h===`pair`&&(SE(e)>=CE(e)?_=Math.min(SE(e),Math.max(_,8*this.module)):v=Math.min(CE(e),Math.max(v,8*this.module)));let y=this.snap((SE(e)-_)*o()),b=this.snap((CE(e)-v)*o()),x={minX:e.minX+y,maxX:e.minX+y+_,minZ:e.minZ+b,maxZ:e.minZ+b+v};if(n<520&&wE(e)>wE(x)*1.35){let t=this.streetY+this.snap(X(10,22,o()));s.push(sD(a,e,this.streetY,t,oD(o,_E[a])))}let S=t-this.streetY;if(h===`pair`){let e=_>=v,t=this.snap((e?_:v)*X(.56,.66,o())),n=o()<.5,r={...x},i={...x};e?(n?r.maxX=i.minX=x.minX+t:r.minX=i.maxX=x.maxX-t,v>=5*this.module&&(i={...i,minZ:x.minZ+this.module,maxZ:x.maxZ-this.module})):(n?r.maxZ=i.minZ=x.minZ+t:r.minZ=i.maxZ=x.maxZ-t,_>=5*this.module&&(i={...i,minX:x.minX+this.module,maxX:x.maxX-this.module})),s.push(sD(u,i,this.streetY,this.streetY+this.snap(S*X(.6,.82,o())),d)),x=r}let C=c?aD(o,[[`slab`,4.5],[`plantRoom`,3],[`none`,2]]):`none`,w=C===`none`?t:t-this.module,T=h===`slab`?0:!c||h!==`shaft`?o()<.5?0:1:aD(o,[[0,4],[1,4],[2,2]]),E=this.streetY;for(let e=0;e<=T;e++){let t=e===T||Math.min(SE(x),CE(x))<4*this.module,n=t?w:this.snap(this.streetY+S*X(.58,.8,(e+o()*.6)/T));if(n>E&&s.push(g(u,x,E,n,d)),t)break;E=n,x=eD(x,this.module)}if(C===`slab`?s.push(g(`concrete`,eD(x,fE),w,t-pE,bE),g(`concrete`,x,t-pE,t)):C===`plantRoom`&&s.push(g(`concrete`,eD(x,this.module),w,t,xE)),n>200&&o()<.3){let e=X(12,28,o());this.props.box(`metalDark`,(x.minX+x.maxX)/2,t+e/2,(x.minZ+x.maxZ)/2,.7,e,.7)}}furnishRoof(e,t,n,r,i,a){if(SE(e)<6||CE(e)<6)return;let o=SE(e)>26?3:2,s=CE(e)>26?3:2,c=!1,l=!1;for(let u=0;u<s;u++)for(let d=0;d<o;d++){if(a()>n)continue;let f=eD({minX:X(e.minX,e.maxX,d/o),maxX:X(e.minX,e.maxX,(d+1)/o),minZ:X(e.minZ,e.maxZ,u/s),maxZ:X(e.minZ,e.maxZ,(u+1)/s)},.8),p=aD(a,[[`stairHead`,c?0:5],[`coolers`,4],[`chiller`,1.2],[`duct`,2],[`tank`,l||r<dE||Math.min(SE(f),CE(f))<5.5?0:1.3],[`solar`,2],[`planter`,1.6],[`nothing`,2.4]]);p===`stairHead`?(c=!0,this.addStairHead(f,t,r,i,a)):p===`coolers`?this.addCoolers(f,t,a):p===`chiller`?this.addChiller(f,t,a):p===`duct`?this.addDuct(f,t,a):p===`tank`?(l=!0,this.addWaterTank(f,t,a)):p===`solar`?this.addSolarArray(f,t):p===`planter`&&this.addPlanter(f,t,a)}}static placeIn(e,t,n,r){return{x:X(e.minX+t/2,e.maxX-t/2,r()),z:X(e.minZ+n/2,e.maxZ-n/2,r())}}addStairHead(t,n,r,i,a){let o=Math.min(SE(t),X(3.2,5.4,a())),s=Math.min(CE(t),X(2.8,4.6,a())),c=Math.min(X(2.8,4.2,a()),r),{x:l,z:u}=e.placeIn(t,o,s,a);if(i.push({shape:`box`,x:l,y:n+c/2,z:u,sx:o,sy:c,sz:s,mat:`concrete`}),a()<.4){let e=Math.min(X(5,11,a()),r-c);e>=3&&this.props.box(`metalDark`,l+o*.3,n+c+e/2,u-s*.3,.16,e,.16)}}addCoolers(e,t,n){let r=SE(e)>=CE(e),i=r?SE(e):CE(e),a=Math.min(Math.floor(i/2.9),1+Math.floor(n()*4));if(a<1||Math.min(SE(e),CE(e))<1.6)return;let o=X(.25,.75,n()),s=(i-(a-1)*2.9)/2;for(let n=0;n<a;n++){let i=s+n*2.9,a=r?e.minX+i:X(e.minX,e.maxX,o),c=r?X(e.minZ,e.maxZ,o):e.minZ+i;this.props.box(`metal`,a,t+.75,c,r?2.2:1.5,1.3,r?1.5:2.2)}}addChiller(t,n,r){let i=Math.min(SE(t),4.6),a=Math.min(CE(t),2.6),{x:o,z:s}=e.placeIn(t,i,a,r);this.props.box(`metalDark`,o,n+.15,s,i+.3,.3,a+.3),this.props.box(`metal`,o,n+1.55,s,i,2.5,a)}addDuct(t,n,r){let i=SE(t)>=CE(t),a=(i?SE(t):CE(t))*X(.7,1,r()),{x:o,z:s}=e.placeIn(t,i?a:.9,i?.9:a,r);this.props.box(`metal`,o,n+.75,s,i?a:.9,.7,i?.9:a);let c=a/2-.45;this.props.box(`metal`,o+(i?c:0),n+.9,s+(i?0:c),.9,1.8,.9)}addWaterTank(t,n,r){let i=X(3.2,3.9,r()),{x:a,z:o}=e.placeIn(t,i,i,r),s=X(2,2.8,r()),c=i*.33;for(let e of[-c,c])for(let t of[-c,c])this.props.box(`metalDark`,a+e,n+s/2,o+t,.22,s,.22);this.props.box(`metalDark`,a,n+s,o,i*.86,.2,i*.86),this.props.tank(a,n+s+.1,o,i,X(3.2,4,r()))}addSolarArray(e,t){let n=Math.abs(iT.z)>=Math.abs(iT.x),r=(n?SE(e):CE(e))-.6,i=n?CE(e):SE(e),a=Math.min(4,Math.floor(i/2.2));if(r<3||a<1)return;let o=(i-(a-1)*2.2)/2;for(let i=0;i<a;i++){let a=o+i*2.2;if(n){let n=(e.minX+e.maxX)/2;this.props.box(`solar`,n,t+.75,e.minZ+a,r,.08,1.5,.42*Math.sign(iT.z))}else{let n=(e.minZ+e.maxZ)/2;this.props.box(`solar`,e.minX+a,t+.75,n,1.5,.08,r,0,-.42*Math.sign(iT.x))}}}addPlanter(t,n,r){let i=r()<.5,a=Math.min(SE(t),i?X(4,9,r()):X(1.6,3,r())),o=Math.min(CE(t),i?X(1.6,3,r()):X(4,9,r())),{x:s,z:c}=e.placeIn(t,a,o,r);this.props.box(`foliage`,s,n+.45,c,a,.9,o)}claimSite(e,t,n,r,i){let{bounds:a}=this.blueprint,o=(a.minX+a.maxX)/2,s=(a.minZ+a.maxZ)/2,c=e-o,l=t-s,u=Math.hypot(c,l)||1;c/=u,l/=u;let d={minX:0,maxX:0,minZ:0,maxZ:0};for(let a=0;a<=600;a+=40){let o=this.snap(e+c*a-n/2),s=this.snap(t+l*a-r/2);if(d={minX:o,maxX:o+n,minZ:s,maxZ:s+r},this.route.distanceTo(d)>=i)break}return this.sites.push(eD(d,-3*this.module)),d}addLandmarks(){let{spawn:e,finish:t,bounds:n,checkpoints:r}=this.blueprint,i=-Math.sin(e.yaw),a=-Math.cos(e.yaw),o=Math.cos(e.yaw),s=-Math.sin(e.yaw),c=(n.minX+n.maxX)/2,l=(n.minZ+n.maxZ)/2,u=(n.maxX-n.minX)/2,d=(n.maxZ-n.minZ)/2,f=Math.abs(i)*u+Math.abs(a)*d,p=Math.abs(o)*u+Math.abs(s)*d,m=(t.minX+t.maxX)/2,h=(t.minZ+t.maxZ)/2,g=(m-e.x)*o+(h-e.z)*s<-20?-1:1,_=e.y,v=this.heroRise,y=(c-e.x)*i+(l-e.z)*a+f+300,b=g*.07*y;this.addHeroTower(e.x+i*y+o*b,e.z+a*y+s*b,_+v,_+.5*v),this.sightLines.push({fromX:e.x,fromZ:e.z,toX:this.heroX,toZ:this.heroZ,halfWidth:45});let x=r.length>0?r[r.length-1].respawn:e,S=Math.hypot(m-x.x,h-x.z)||1,C=m+(m-x.x)/S*300,w=h+(h-x.z)/S*300;Math.hypot(C-this.heroX,w-this.heroZ)<400&&(C=c-o*g*(p+210),w=l-s*g*(p+210));let T=this.addZiggurat(C,w,_+.5*v,_+.08*v);this.sightLines.push({fromX:x.x,fromZ:x.z,toX:T.x,toZ:T.z,halfWidth:60});let E=g;Math.hypot(c+o*g*(p+250)-T.x,l+s*g*(p+250)-T.z)<400&&(E=-g);let D=this.addTwinTowers(c+o*E*(p+250),l+s*E*(p+250),Math.abs(i)>Math.abs(a),_+.72*v,_+.34*v);this.sightLines.push({fromX:c,fromZ:l,toX:D.x,toZ:D.z,halfWidth:45})}addHeroTower(e,t,n,r){let i=this.module,a=this.claimSite(e,t,14*i,14*i,220),o=(a.minX+a.maxX)/2,s=(a.minZ+a.maxZ)/2;this.heroX=o,this.heroZ=s,this.precincts.push({x:o,z:s,radius:fD,ceiling:r});let c=this.snap(n-this.streetY),l=[{half:3.5*i,from:0,to:.68},{half:2.5*i,from:.68,to:.88},{half:1.5*i,from:.88,to:1}];this.far.push(sD(`facadeSand`,a,this.streetY,this.streetY+4*i));for(let e of l){let t={minX:o-e.half,maxX:o+e.half,minZ:s-e.half,maxZ:s+e.half},n=this.streetY+this.snap(c*e.from),r=this.streetY+this.snap(c*e.to);this.far.push(sD(`glassBronze`,t,n,r));let a=r-n+1.5*i;for(let t of[-e.half,e.half])for(let r of[-e.half,e.half])this.props.box(`metalDark`,o+t,n+a/2,s+r,1.6,a,1.6)}let u=this.streetY+c,d=1.5*i,f=4*i;for(let e of[-d/3,d/3])for(let t of[-d,d])this.props.box(`metalDark`,o+e,u+f/2,s+t,.9,f,.9),this.props.box(`metalDark`,o+t,u+f/2,s+e,.9,f,.9);this.props.box(`metalDark`,o,u+f,s,2*d+1.6,.9,2*d+1.6),this.props.box(`metalDark`,o,u+3.5*i,s,2.6,7*i,2.6),this.props.box(`metalDark`,o,u+9.5*i,s,1.1,5*i,1.1)}addTwinTowers(e,t,n,r,i){let a=this.module,o=this.claimSite(e,t,(n?26:12)*a,(n?12:26)*a,200),s=(o.minX+o.maxX)/2,c=(o.minZ+o.maxZ)/2;this.precincts.push({x:s,z:c,radius:230,ceiling:i});let l=4*a,u=7*a,d=this.streetY+3*a;this.far.push(sD(`facadeConcrete`,o,this.streetY,d));let f=[this.snap(r-this.streetY),this.snap((r-this.streetY)*.88)];[-1,1].forEach((e,t)=>{let r=s+(n?e*u:0),i=c+(n?0:e*u),o=f[t],p={minX:r-l,maxX:r+l,minZ:i-l,maxZ:i+l},m=this.streetY+o-4*a;this.far.push(sD(`glassSmoke`,p,d,m)),this.far.push(sD(`glassSmoke`,eD(p,a),m,this.streetY+o)),this.props.box(`metalDark`,r,this.streetY+o+9,i,.8,18,.8)});let p=this.streetY+this.snap(f[1]*.56),m=u-l,h={minX:s-(n?m:a),maxX:s+(n?m:a),minZ:c-(n?a:m),maxZ:c+(n?a:m)};return this.far.push(sD(`glassSmoke`,h,p,p+2*a)),{x:s,z:c}}addZiggurat(e,t,n,r){let i=this.module,a=14*i,o=this.claimSite(e,t,2*a,2*a,150),s=(o.minX+o.maxX)/2,c=(o.minZ+o.maxZ)/2;this.precincts.push({x:s,z:c,radius:260,ceiling:r});let l=2*i,u=Math.max(i,this.snapDown((n-l-this.streetY)/6)),d=this.streetY;for(let e=0;e<6;e++){let t=a-e*2*i,n={minX:s-t,maxX:s+t,minZ:c-t,maxZ:c+t};this.far.push(sD(`facadeIvory`,n,d,d+u)),d+=u;let r=t-1.6,o=2*t-2*i;for(let e of[-r,r])this.props.box(`foliage`,s,d+.5,c+e,o,1,2),this.props.box(`foliage`,s+e,d+.5,c,2,1,o)}let f={minX:s-2*i,maxX:s+2*i,minZ:c-2*i,maxZ:c+2*i};return this.far.push(sD(`facadeIvory`,f,d,d+l)),this.props.box(`metalDark`,s,d+l+7,c,.7,14,.7),{x:s,z:c}}};function hD(e){let t=new Map;for(let n of e.children){if(!(n instanceof _s))continue;let e=`${n.material.uuid}:${n.castShadow}`,r=t.get(e);r?r.push(n):t.set(e,[n])}for(let n of t.values()){if(n.length<2)continue;let[t,...r]=n,i=h2(n.map(e=>e.geometry));i.computeBoundingSphere();for(let e of n)e.geometry.dispose();t.geometry=i,t.name=t.name.replace(/#\d+$/,``),e.remove(...r)}return e}function gD(e,t,n={}){let r=n.mergeParts??_w,i=new mD(e,t.tileSize(`facadeIvory`)).plan();{let t=e.streetY,n=e.spawn.y,r=tT*Math.max(1,n-t);nT.uCanyon.value.set(t,1/r)}let a=hD(r(i.near,t,{name:`city-near`})),o=hD(r(i.far,t,{name:`city-far`,castShadow:!1,receiveShadow:!1})),s=new gi;return s.name=`city`,s.add(a,o,...i.props.build(t)),s}function _D(e){for(let t of e.children)t instanceof nc?(t.geometry.dispose(),t.dispose()):gw(t);e.clear()}var vD=w8.NoWallRun,yD=w8.NoWallRun|w8.NoLedge,bD=[5.2,3.7,2.3],xD=[3,2.2,1.5],SD=[2.6,2.5,2.4],CD=[.42,.42,.42],wD=[.78,.78,.78];function TD(e){return Math.round(e*1e4)/1e4}function ED(e){switch(e){case`north`:return{x:0,z:-1};case`south`:return{x:0,z:1};case`east`:return{x:1,z:0};case`west`:return{x:-1,z:0}}}function eO(e,t,n,r=0){let i=Math.max(r,Math.round(Math.abs(t-e)/n)-1),a=[];for(let n=1;n<=i;n++)a.push(e+(t-e)*n/(i+1));return a}var tO=class{parts=[];colliders=[];buildings=[];box(e,t,n,r,i,a,o,s={}){let c={shape:`box`,x:TD((t+i)/2),y:TD((n+a)/2),z:TD((r+o)/2),sx:TD(i-t),sy:TD(a-n),sz:TD(o-r),mat:e};s.collide&&(c.collide=!0),s.flags&&(c.flags=s.flags),s.shadow===!1&&(c.shadow=!1),s.tint&&(c.tint=s.tint),this.parts.push(c)}slab(e,t,n,r,i,a,o,s={}){this.parts.push({shape:`box`,x:TD(t),y:TD(n),z:TD(r),sx:i,sy:a,sz:o,mat:e,...s})}cylinder(e,t,n,r,i,a,o=!0){let s={shape:`cylinder`,x:TD(t),y:TD(n+a/2),z:TD(r),sx:i,sy:TD(a),sz:i,mat:e};o||(s.shadow=!1),this.parts.push(s)}rod(e,t,n,r,i,a,o){let s=TD((n+r)/2);this.parts.push({shape:`cylinder`,x:t===`x`?s:TD(i),y:TD(a),z:t===`x`?TD(i):s,sx:o,sy:TD(Math.abs(r-n)),sz:o,...t===`x`?{rotZ:Math.PI/2}:{rotX:Math.PI/2},mat:e,shadow:!1})}solid(e,t,n,r,i,a,o=0){let s={minX:TD(e),minY:TD(t),minZ:TD(n),maxX:TD(r),maxY:TD(i),maxZ:TD(a)};o&&(s.flags=o),this.colliders.push(s)}},nO=2.2,rO=.08;function iO(e,t,n,r,i){let a=n-nO;e.box(i.facade,t.minX,r,t.minZ,t.maxX,a,t.maxZ),e.box(i.attic,t.minX,a,t.minZ,t.maxX,n-rO,t.maxZ),e.box(`roof`,t.minX,n-rO,t.minZ,t.maxX,n,t.maxZ);let o=.09,s=a+.22;e.box(`concrete`,t.minX-o,a,t.minZ-o,t.maxX+o,s,t.minZ,{shadow:!1}),e.box(`concrete`,t.minX-o,a,t.maxZ,t.maxX+o,s,t.maxZ+o,{shadow:!1}),e.box(`concrete`,t.minX-o,a,t.minZ,t.minX,s,t.maxZ,{shadow:!1}),e.box(`concrete`,t.maxX,a,t.minZ,t.maxX+o,s,t.maxZ,{shadow:!1}),e.solid(t.minX,r,t.minZ,t.maxX,n,t.maxZ,w8.NoWallRun),e.buildings.push({...t,topY:n})}function aO(e,t,n,r,i){let a=2.4,o=4.5;e.box(i,t.minX,r,t.minZ,t.maxX,n,t.maxZ,{collide:!0}),e.box(`metalDark`,t.minX+a,n,t.minZ+a,t.maxX-a,n+o,t.maxZ-a,{collide:!0,flags:vD}),e.box(`concrete`,t.minX-.15,n,t.minZ-.15,t.maxX+.15,n+.5,t.minZ+.6),e.box(`concrete`,t.minX-.15,n,t.maxZ-.6,t.maxX+.15,n+.5,t.maxZ+.15),e.box(`concrete`,t.minX-.15,n,t.minZ+.6,t.minX+.6,n+.5,t.maxZ-.6),e.box(`concrete`,t.maxX-.6,n,t.minZ+.6,t.maxX+.15,n+.5,t.maxZ-.6),e.buildings.push({...t,topY:n+o})}var oO=1.05,sO=.3,cO=.04,lO=.12;function uO(e,t,n){let r=[[e,t]];for(let[e,t]of n){let n=Math.min(e,t),i=Math.max(e,t),a=[];for(let[e,t]of r)i<=e||n>=t?a.push([e,t]):(n-e>.05&&a.push([e,n]),t-i>.05&&a.push([i,t]));r=a}return r}function dO(e,t,n,r,i,a,o){let s=o+oO;e.box(t,n,o,r,i,s,a,{collide:!0}),e.box(`concrete`,n-cO,s-lO+.02,r-cO,i+cO,s+.02,a+cO)}function fO(e,t,n,r,i={}){let a=sO,o=uO(t.minX,t.maxX,i.north??[]),s=uO(t.minX,t.maxX,i.south??[]);for(let[i,s]of o)dO(e,r,i,t.minZ,s,t.minZ+a,n);for(let[i,o]of s)dO(e,r,i,t.maxZ-a,o,t.maxZ,n);let c=(e,t)=>e.some(([e,n])=>e<=t+.01&&n>=t-.01&&n-e>=a),l=(i,l,u)=>{let d=t.minZ+(c(o,u)?a:0),f=t.maxZ-(c(s,u)?a:0);for(let[t,o]of uO(d,f,l))dO(e,r,i,t,i+a,o,n)};l(t.minX,i.west??[],t.minX),l(t.maxX-a,i.east??[],t.maxX)}function pO(e,t,n,r,i){let a=n+r;e.box(i,t.minX,n,t.minZ,t.maxX,a,t.maxZ,{collide:!0,flags:vD}),e.box(`concrete`,t.minX-cO,a-lO+.02,t.minZ-cO,t.maxX+cO,a+.02,t.maxZ+cO)}function mO(e,t,n){e.box(`paver`,t.minX,n,t.minZ,t.maxX,n+.03,t.maxZ,{shadow:!1})}function hO(e,t,n){e.box(`wood`,t.minX,n,t.minZ,t.maxX,n+.045,t.maxZ,{shadow:!1})}function gO(e,t,n,r,i,a=1.6){let o=.1,s=ED(i),c=(s.x===0?a:1)/2,l=(s.x===0?1:a)/2,u=r+o+.9;e.box(`metalDark`,t-c+.08,r,n-l+.08,t+c-.08,r+o,n+l-.08),e.box(`metal`,t-c,r+o,n-l,t+c,u,n+l);let d=.14,f=.03;if(s.x!==0){let i=t+s.x*c;e.box(`grate`,Math.min(i,i+s.x*f),r+o+d,n-l+d,Math.max(i,i+s.x*f),u-d,n+l-d,{shadow:!1})}else{let i=n+s.z*l;e.box(`grate`,t-c+d,r+o+d,Math.min(i,i+s.z*f),t+c-d,u-d,Math.max(i,i+s.z*f),{shadow:!1})}let p=Math.max(1,Math.round(a/1.5));for(let r=0;r<p;r++){let i=((r+.5)/p-.5)*a;e.cylinder(`grate`,t+(s.x===0?i:0),u,n+(s.x===0?0:i),.74,.05,!1)}e.solid(t-c,r,n-l,t+c,u,n+l,vD)}function _O(e,t,n,r,i=1.3,a=.44){e.box(`concrete`,t-.36,r,n-.36,t+.36,r+.12,n+.36),e.cylinder(`metal`,t,r+.12,n,a,i-.12),e.cylinder(`metalDark`,t,r+i+.06,n,a+.24,.1),e.cylinder(`metalDark`,t,r+i,n,.08,.06,!1);let o=a/2;e.solid(t-o,r,n-o,t+o,r+i+.16,n+o,yD)}function vO(e,t,n,r,i,a,o={}){let s=o.width??.6,c=o.height??.45,l=o.lift??.1,u=o.mat??`metal`,d=Math.min(n,r),f=Math.max(n,r),p=a+l,m=p+c,h=s/2,g=.035;if(t===`x`){e.box(u,d,p,i-h,f,m,i+h);for(let t of eO(d,f,2.4,1))e.box(`metalDark`,t-.04,a,i-h-g,t+.04,m+g,i+h+g,{shadow:!1});e.solid(d,a,i-h,f,m,i+h,vD)}else{e.box(u,i-h,p,d,i+h,m,f);for(let t of eO(d,f,2.4,1))e.box(`metalDark`,i-h-g,a,t-.04,i+h+g,m+g,t+.04,{shadow:!1});e.solid(i-h,a,d,i+h,m,f,vD)}}function yO(e,t,n){let r=.2,i=n+.28;e.box(`concrete`,t.minX,n,t.minZ,t.maxX,n+r,t.maxZ),e.box(`glassSmoke`,t.minX+.12,n+r,t.minZ+.12,t.maxX-.12,i,t.maxZ-.12,{shadow:!1});let a=t.maxX-t.minX>=t.maxZ-t.minZ,o=a?eO(t.minX,t.maxX,1.3):eO(t.minZ,t.maxZ,1.3);for(let s of o)a?e.box(`metal`,s-.03,n+r,t.minZ+.06,s+.03,i+.02,t.maxZ-.06,{shadow:!1}):e.box(`metal`,t.minX+.06,n+r,s-.03,t.maxX-.06,i+.02,s+.03,{shadow:!1});e.solid(t.minX,n,t.minZ,t.maxX,i,t.maxZ,vD)}function bO(e,t,n,r){let i=1.25,a=1.9,o=.36,s=r===`x`?t.maxZ-t.minZ:t.maxX-t.minX,c=Math.max(1,Math.floor((s-i)/a)+1),l=(c-1)*a+i,u=(r===`x`?t.minZ:t.minX)+(s-l)/2,d=r===`x`?t.maxX-t.minX:t.maxZ-t.minZ,f=n+.5,p=Math.sin(o)*i;for(let s=0;s<c;s++){let c=u+s*a,l=c+i/2;if(r===`x`){let r=(t.minX+t.maxX)/2;e.slab(`solar`,r,f,l,d,.05,i,{rotX:o}),e.box(`metalDark`,t.minX+.1,n,l-.05,t.maxX-.1,n+.42,l+.05),e.solid(t.minX,n,c,t.maxX,f+p/2+.05,c+i,yD)}else{let r=(t.minZ+t.maxZ)/2;e.slab(`solar`,l,f,r,i,.05,d,{rotZ:o}),e.box(`metalDark`,l-.05,n,t.minZ+.1,l+.05,n+.42,t.maxZ-.1),e.solid(c,n,t.minZ,c+i,f+p/2+.05,t.maxZ,yD)}}}function xO(e,t,n,r,i=2.6,a=2.5){let o=.55,s=i/2+.15;e.box(`concrete`,t-s,r,n-s,t+s,r+o,n+s),e.cylinder(`wood`,t,r+o,n,i,a);for(let s of[.22,.52,.82])e.cylinder(`metalDark`,t,r+o+a*s,n,i+.06,.07,!1);let c=r+o+a+.14,l=i*.25;e.cylinder(`metalDark`,t,r+o+a,n,i+.28,.14),e.cylinder(`metalDark`,t,c,n,l*2,.16,!1),e.solid(t-s,r,n-s,t+s,c,n+s,vD),e.solid(t-l,c,n-l,t+l,c+.16,n+l,vD)}function SO(e,t,n,r){let i=n+(r.height??2.9),a=.16,o=r.unclimbable?yD:vD;e.box(r.mat??`plaster`,t.minX,n,t.minZ,t.maxX,i,t.maxZ,{collide:!0,flags:o}),e.box(`concrete`,t.minX-.14,i,t.minZ-.14,t.maxX+.14,i+a,t.maxZ+.14),e.solid(t.minX,i,t.minZ,t.maxX,i+a,t.maxZ,o);let s=ED(r.doorFacing),c=(t.minX+t.maxX)/2,l=(t.minZ+t.maxZ)/2,u=(r,i,a,o,u,d,f,p)=>{let m=s.x*r,h=s.z*r;if(m!==0){let r=m>0?t.maxX:t.minX;e.box(i,Math.min(r,r+m*f),n+u,l+a,Math.max(r,r+m*f),n+d,l+o,{shadow:!1,tint:p})}else{let r=h>0?t.maxZ:t.minZ;e.box(i,c+a,n+u,Math.min(r,r+h*f),c+o,n+d,Math.max(r,r+h*f),{shadow:!1,tint:p})}},d=.5,f=2.08,p=.08;u(1,`metal`,-.6,-.5,0,2.18,p,CD),u(1,`metal`,d,.6,0,2.18,p,CD),u(1,`metal`,-.5,d,f,2.18,p,CD),u(1,`metalDark`,-.5,d,.02,f,.025,bD),u(1,`metal`,-.44,.44,.07,.3,.035,wD),u(1,`metal`,.32999999999999996,.43,.88,1.28,.033,CD),u(1,`metal`,.365,.395,.92,1.24,.07,wD),u(-1,`metal`,-.62,.62,1.43,2.27,.02,CD),u(-1,`grate`,-.55,.55,1.5,2.2,.035)}function CO(e,t,n,r,i,a){let o=Math.min(n,r),s=Math.max(n,r),c=.05,l=[o+c/2,...eO(o,s,1.6),s-c/2];for(let n of l)t===`x`?e.box(`metalDark`,n-c/2,a,i-c/2,n+c/2,a+1,i+c/2,{shadow:!1}):e.box(`metalDark`,i-c/2,a,n-c/2,i+c/2,a+1,n+c/2,{shadow:!1});for(let n of[a+1-c,a+.5])t===`x`?e.box(`metalDark`,o,n,i-c/2,s,n+c,i+c/2,{shadow:!1}):e.box(`metalDark`,i-c/2,n,o,i+c/2,n+c,s,{shadow:!1});t===`x`?e.solid(o,a,i-c/2,s,a+1,i+c/2,vD):e.solid(i-c/2,a,o,i+c/2,a+1,s,vD)}function wO(e,t,n,r,i,a,o=`metal`,s=.5){let c=.14,l=Math.min(n,r),u=Math.max(n,r),d=a+s,f=c/2;e.rod(o,t,l,u,i,d,c);for(let n of eO(l,u,3,1))t===`x`?e.box(`metalDark`,n-.04,a,i-.03,n+.04,d-f,i+.03,{shadow:!1}):e.box(`metalDark`,i-.03,a,n-.04,i+.03,d-f,n+.04,{shadow:!1});t===`x`?e.solid(l,a,i-f,u,d+f,i+f,yD):e.solid(i-f,a,l,i+f,d+f,u,yD)}function TO(e,t,n){let r=.55;e.box(`wood`,t.minX,n,t.minZ,t.maxX,n+r,t.maxZ),e.solid(t.minX,n,t.minZ,t.maxX,n+r+.36,t.maxZ,vD);let i=t.maxX-t.minX>=t.maxZ-t.minZ,a=i?t.minX:t.minZ,o=i?t.maxX:t.maxZ,s=Math.max(1,Math.round((o-a)/1.5));for(let c=0;c<s;c++){let l=a+(o-a)*c/s+.1,u=a+(o-a)*(c+1)/s-.1,d=n+r+(c%2==0?.42:.3);i?e.box(`foliage`,l,n+r-.05,t.minZ+.1,u,d,t.maxZ-.1):e.box(`foliage`,t.minX+.1,n+r-.05,l,t.maxX-.1,d,u)}}function EO(e,t,n){e.box(`concrete`,t.minX,n,t.minZ,t.maxX,n+.035,t.maxZ,{shadow:!1})}function ek(e,t,n,r,i,a,o=.32){let s=Math.min(n,r),c=Math.max(n,r),l=o/2,u=.07,d=a+.16;if(t===`x`){e.box(`metal`,s,a+u,i-l,c,d,i+l);for(let t of[s+.15,...eO(s,c,2.2),c-.15])e.box(`metalDark`,t-.05,a,i-l-.03,t+.05,d+.015,i+l+.03,{shadow:!1});e.solid(s,a,i-l,c,d,i+l,yD)}else{e.box(`metal`,i-l,a+u,s,i+l,d,c);for(let t of[s+.15,...eO(s,c,2.2),c-.15])e.box(`metalDark`,i-l-.03,a,t-.05,i+l+.03,d+.015,t+.05,{shadow:!1});e.solid(i-l,a,s,i+l,d,c,yD)}}function tk(e,t,n,r,i=.9){let a=i/2,o=.22,s=r+.3;e.box(`concrete`,t-a,r,n-a,t+a,r+o,n+a),e.box(`metalDark`,t-a+.04,r+o,n-a+.04,t+a-.04,s,n+a-.04,{shadow:!1}),e.box(`metal`,t-.16,s,n-a+.14,t+.16,s+.03,n-a+.2,{shadow:!1}),e.solid(t-a,r,n-a,t+a,s,n+a,vD)}function nk(e,t,n,r,i=2.2,a=2.8){let o=i/2,s=.2,c=.22,l=r+a,u=o-.06;e.box(`concrete`,t-o,r,n-o,t+o,r+s,n+o),e.box(`metal`,t-u,r+s,n-u,t+u,l-c,n+u);let d=.14,f=u+.03;e.box(`grate`,t-f,r+s+.3,n-u+d,t+f,r+s+1.2,n+u-d,{shadow:!1}),e.box(`grate`,t-u+d,r+s+.3,n-f,t+u-d,r+s+1.2,n+f,{shadow:!1}),e.cylinder(`metalDark`,t,l-c,n,i*.7,c),e.cylinder(`grate`,t,l,n,i*.6,.03,!1),e.solid(t-o,r,n-o,t+o,l+.03,n+o,yD)}function rk(e,t,n){let r=n+.45,i=t.maxX-t.minX>=t.maxZ-t.minZ;e.box(`wood`,t.minX,r-.08,t.minZ,t.maxX,r,t.maxZ);for(let a of[.14,.86])if(i){let i=t.minX+(t.maxX-t.minX)*a;e.box(`metalDark`,i-.04,n,t.minZ+.05,i+.04,r-.08,t.maxZ-.05,{shadow:!1})}else{let i=t.minZ+(t.maxZ-t.minZ)*a;e.box(`metalDark`,t.minX+.05,n,i-.04,t.maxX-.05,r-.08,i+.04,{shadow:!1})}e.solid(t.minX,n,t.minZ,t.maxX,r,t.maxZ,vD)}var ik=1.3;function ak(e,t,n,r,i=3.4){let a=ik/2,o=.55,s=r+i-1.75,c=r+i;e.box(`wood`,t-a,r,n-a,t+a,r+o,n+a),e.box(`foliage`,t-a+.1,r+o-.05,n-a+.1,t+a-.1,r+o+.16,n+a-.1),e.cylinder(`metalDark`,t,r+o,n,.16,s-r-o+.1),e.cylinder(`foliage`,t,s,n,2*a,1.05),e.cylinder(`foliage`,t,s+1.05,n,1.3*a,.7),e.solid(t-a,r,n-a,t+a,c,n+a,yD)}function ok(e,t,n,r,i=7){let a=.09;e.box(`concrete`,t-.3,r,n-.3,t+.3,r+.3,n+.3,{collide:!0,flags:yD}),e.cylinder(`metalDark`,t,r+.3,n,a,i-.3,!1),e.solid(t-a/2,r+.3,n-a/2,t+a/2,r+i,n+a/2,yD);for(let a of[.62,.78,.92]){let o=r+i*a,s=.9-a*.5;e.rod(`metalDark`,`x`,t-s,t+s,n,o,.035),e.rod(`metalDark`,`z`,n-s,n+s,t,o+.12,.035)}}function sk(e,t,n,r,i,a=`concrete`){let o=Math.ceil(r/.2-1e-9),s=ED(i),c=s.x!==0,l=(c?t.maxX-t.minX:t.maxZ-t.minZ)/o;for(let i=0;i<o;i++){let u=n+r*(i+1)/o;if(c){let n=s.x>0?t.minX+l*i:t.maxX-l*i,c=s.x>0?t.maxX:t.minX;e.box(a,Math.min(n,c),u-r/o,t.minZ,Math.max(n,c),u,t.maxZ,{collide:!0})}else{let n=s.z>0?t.minZ+l*i:t.maxZ-l*i,c=s.z>0?t.maxZ:t.minZ;e.box(a,t.minX,u-r/o,Math.min(n,c),t.maxX,u,Math.max(n,c),{collide:!0})}}}var ck=.05;function lk(e,t,n,r){e.box(`accent`,t.minX,n,t.minZ,t.maxX,n+ck,t.maxZ,{shadow:!1});let i=.14,a=n+ck+.012;switch(r){case`north`:e.box(`accentGlow`,t.minX,n,t.minZ,t.maxX,a,t.minZ+i,{shadow:!1});break;case`south`:e.box(`accentGlow`,t.minX,n,t.maxZ-i,t.maxX,a,t.maxZ,{shadow:!1});break;case`east`:e.box(`accentGlow`,t.maxX-i,n,t.minZ,t.maxX,a,t.maxZ,{shadow:!1});break;case`west`:e.box(`accentGlow`,t.minX,n,t.minZ,t.minX+i,a,t.maxZ,{shadow:!1})}}function uk(e,t,n,r,i,a,o=.4){let s=ED(t),c=Math.min(r,i),l=Math.max(r,i),u=.04,d=.28;s.x===0?(e.box(`accent`,c,a-o,Math.min(n,n+s.z*u),l,a,Math.max(n,n+s.z*u),{shadow:!1}),e.box(`accent`,c,a,Math.min(n,n-s.z*d),l,a+ck,Math.max(n,n-s.z*d),{shadow:!1})):(e.box(`accent`,Math.min(n,n+s.x*u),a-o,c,Math.max(n,n+s.x*u),a,l,{shadow:!1}),e.box(`accent`,Math.min(n,n-s.x*d),a,c,Math.max(n,n-s.x*d),a+ck,l,{shadow:!1}))}function dk(e,t,n,r,i,a,o=.6){let s=ED(t),c=Math.min(r,i),l=Math.max(r,i),u=.035,d=(t,r,i,a)=>{s.x===0?e.box(t,c,r,Math.min(n,n+s.z*a),l,i,Math.max(n,n+s.z*a),{shadow:!1}):e.box(t,Math.min(n,n+s.x*a),r,c,Math.max(n,n+s.x*a),i,l,{shadow:!1})};d(`accent`,a,a+o,u),d(`accentGlow`,a+o+.12,a+o+.12+.07,u)}function fk(e,t,n){e.box(`accent`,t.minX,n,t.minZ,t.maxX,n+ck,t.maxZ,{shadow:!1})}var pk=.3;function mk(e,t,n,r,i,a){let o=pk/2,s=Math.sign(n.x-t.x),c=Math.sign(n.z-t.z),l=Math.sign(r.x-n.x),u=Math.sign(r.z-n.z),d={x:n.x-s*a,z:n.z-c*a},f={x:n.x+l*a,z:n.z+u*a},p=(t,n)=>{let r=t.z===n.z;fk(e,{minX:Math.min(t.x,n.x)-(r?0:o),maxX:Math.max(t.x,n.x)+(r?0:o),minZ:Math.min(t.z,n.z)-(r?o:0),maxZ:Math.max(t.z,n.z)+(r?o:0)},i)};p(t,d),p(f,r);let m=o*Math.tan(Math.PI/8),h=Math.hypot(f.x-d.x,f.z-d.z)+2*m,g=.048;e.slab(`accent`,(d.x+f.x)/2,i+g/2,(d.z+f.z)/2,h,g,pk,{rotY:Math.atan2(-(f.z-d.z),f.x-d.x),shadow:!1})}function hk(e,t,n,r,i,a){let o=ED(t),s=1.3,c=.03,l=.5,u=.14,d=i+.5,f=o.x===0,p=f?o.z:o.x,m={shadow:!1,tint:xD};f?e.box(`metalDark`,r-s/2,i,Math.min(n,n+p*c),r+s/2,i+1,Math.max(n,n+p*c),m):e.box(`metalDark`,Math.min(n,n+p*c),i,r-s/2,Math.max(n,n+p*c),i+1,r+s/2,m);let h=(l/2-u/2)*Math.SQRT1_2;for(let t of[-.08,.34]){let i=r+a*t;for(let t of[1,-1]){let r=.02+(t<0?.002:0),o=n+p*(c+r/2),s=i-a*h,m=d+t*h;f?e.slab(`accent`,s,m,o,l,u,r,{rotZ:-t*a*(Math.PI/4),shadow:!1}):e.slab(`accent`,o,m,s,r,u,l,{rotX:t*a*(Math.PI/4),shadow:!1})}}}var gk=1.2,_k=[[1,1,1],[.82,.82,.82],[1.1,1.1,1.1],[.9,.9,.9]],vk=[.5,.5,.5];function yk(e,t,n,r){let i=n+r;e.box(`accent`,t.minX,n,t.minZ,t.maxX,i,t.maxZ,{collide:!0,flags:vD});let a=t.maxX-t.minX>=t.maxZ-t.minZ,o=a?t.minX:t.minZ,s=a?t.maxX:t.maxZ,c=Math.max(1,Math.round((s-o)/gk)),l=.03,u=.05,d=(r,o,s,c)=>{a?e.box(`accent`,r,n,t.minZ-s,o,i+s,t.maxZ+s,{shadow:!1,tint:c}):e.box(`accent`,t.minX-s,n,r,t.maxX+s,i+s,o,{shadow:!1,tint:c})},f=[[o,o+u]];for(let e of eO(o,s,(s-o)/c)){let t=Math.round(e*1e3)/1e3;f.push([t-l,t+l])}f.push([s-u,s]),f.forEach(([e,t],n)=>{d(e,t,.024,vk),n+1<f.length&&d(t,f[n+1][0],.006,_k[n%_k.length])})}function bk(e,t){let n=t.clearance??1.2,r=t.ductHeight??1,i=Math.min(t.from,t.to),a=Math.max(t.from,t.to),{axis:o,spanMin:s,spanMax:c,openMin:l,openMax:u,floorY:d}=t,f=d+n,p=f+r,m=(t,n,r,i,a,s,c,l={})=>{o===`z`?e.box(t,i,s,n,a,c,r,l):e.box(t,n,s,i,r,c,a,l)};m(`metal`,i,a,Math.min(t.reachMin??s,s),Math.max(t.reachMax??c,c),f,p,{collide:!0,flags:yD});let h=.03,g=(e,t)=>{if(!(t-e<.2)){m(`metalDark`,i,a,e,t,d,f,{collide:!0,flags:vD,tint:SD}),m(`metalDark`,i-h,a+h,e,t,f-.05,f+.05,{shadow:!1});for(let n of[i,a]){let r=n===i?-.03:.03;m(`grate`,Math.min(n,n+r),Math.max(n,n+r),e+.25,t-.25,d+.2,f-.2,{shadow:!1})}}};g(s,l),g(u,c);let _=.04,v=[l,u,...eO(s,l,2.6),...eO(u,c,2.6)];for(let e of v)m(`metalDark`,i-_,a+_,e-.05,e+.05,f-_,p+_,{shadow:!1});let y=.02,b=t.approachFrom>0?-1:1,x=t.approachFrom>0?a:i,S=t.approachFrom>0?i:a,C=x-b*.03,w=x+b*.3,T=S-b*.12;m(`accent`,Math.min(x,C),Math.max(x,C),l+.05,u-.05,f,f+.16,{shadow:!1}),m(`accent`,Math.min(C,w),Math.max(C,w),l+.05,u-.05,f-y,f,{shadow:!1}),m(`accent`,Math.min(S,T),Math.max(S,T),l+.05,u-.05,f-y,f,{shadow:!1});for(let e of eO(l,u,1.3))m(`metalDark`,Math.min(w,T),Math.max(w,T),e-.03,e+.03,f-y,f,{shadow:!1})}function xk(e){let t={minX:1/0,minY:1/0,minZ:1/0,maxX:-1/0,maxY:-1/0,maxZ:-1/0};for(let n of e){let e=n.shape===`cylinder`||n.rotX||n.rotY||n.rotZ?Math.max(n.sx,n.sy,n.sz)/2:0;t.minX=Math.min(t.minX,n.x-Math.max(n.sx/2,e)),t.maxX=Math.max(t.maxX,n.x+Math.max(n.sx/2,e)),t.minY=Math.min(t.minY,n.y-Math.max(n.sy/2,e)),t.maxY=Math.max(t.maxY,n.y+Math.max(n.sy/2,e)),t.minZ=Math.min(t.minZ,n.z-Math.max(n.sz/2,e)),t.maxZ=Math.max(t.maxZ,n.z+Math.max(n.sz/2,e))}return t}var Sk=67.9,Ck={north:0,east:-Math.PI/2,south:Math.PI,west:Math.PI/2},Z={start:{minX:-11,maxX:11,minZ:-40,maxZ:32,y:80},yard:{minX:-8,maxX:8,minZ:-63,maxZ:-43,y:79.5},corner:{minX:-9,maxX:9,minZ:-85.2,maxZ:-67.2,y:78.5},ledgeLow:{minX:18,maxX:26,minZ:-85.2,maxZ:-72.8,y:78.5},ledgeHigh:{minX:26,maxX:40,minZ:-85.2,maxZ:-69.2,y:80.7},drop:{minX:45.4,maxX:61.4,minZ:-84.2,maxZ:-70.2,y:78.7},vents:{minX:65.6,maxX:146,minZ:-85.2,maxZ:-69.2,y:78.7},glass:{minX:150,maxX:171,minZ:-81.2,maxZ:-71.2,y:78.2},catch:{minX:184,maxX:202,minZ:-81.2,maxZ:-63.2,y:77.8},link:{minX:188,maxX:198,minZ:-59,maxZ:-30,y:77.8},galleryLow:{minX:188,maxX:198,minZ:-17,maxZ:23,y:77.4},galleryHigh:{minX:188,maxX:198,minZ:23,maxZ:37,y:79.4},pier:{minX:188,maxX:198,minZ:53,maxZ:71,y:79.4},courtLow:{minX:188,maxX:198,minZ:75.6,maxZ:91.6,y:77.2},courtHigh:{minX:188,maxX:198,minZ:91.6,maxZ:105.6,y:79.4},turn:{minX:179,maxX:200,minZ:110,maxZ:126,y:78.9},step1:{minX:156,maxX:174,minZ:110,maxZ:126,y:77.9},step2:{minX:133.6,maxX:151.6,minZ:111,maxZ:125,y:76.9},step3:{minX:111,maxX:129,minZ:111,maxZ:125,y:75.9},step4:{minX:88.6,maxX:106.6,minZ:111,maxZ:125,y:74.9},step5:{minX:65.8,maxX:83.8,minZ:111,maxZ:125,y:73.9},finish:{minX:48.3,maxX:60.3,minZ:112,maxZ:124,y:71.9}},wk={bronze:{minX:154,maxX:203,minZ:-111.2,maxZ:-81.2,topY:118},smoke:{minX:160,maxX:188,minZ:-47,maxZ:-7,topY:101},west:{minX:-42,maxX:-18,minZ:-90,maxZ:-60,topY:112},north:{minX:30,maxX:58,minZ:-119,maxZ:-95,topY:106}},Q={northX:0,eastZ:-77.2,southX:193,westZ:118},Tk=3.5,Ek=1.4,eA=1.5,tA=.3,nA=.7,rA=.3,iA=.35,aA=3.5,oA=1.85,sA=1.1,cA={minX:-3.5,maxX:3.5,minZ:-5.4,maxZ:-4.6,height:.75},lA=1.2,uA=1.7,dA=.9,fA=9.7,pA={minZ:-25,maxZ:-22,openMinX:-2.5,openMaxX:2.5},mA={minX:9,maxX:18,minZ:Q.eastZ-1,maxZ:Q.eastZ+1,y:78.5},hA={minX:Q.southX-1,maxX:Q.southX+1,minZ:Z.galleryHigh.maxZ,maxZ:Z.pier.minZ,y:Z.galleryHigh.y},gA={minX:Q.southX-2,maxX:Q.southX+2,minZ:61.6,maxZ:62.4,height:1},_A=[{minX:79,maxX:82,openMinZ:Q.eastZ-2,openMaxZ:Q.eastZ+2},{minX:96,maxX:100,openMinZ:Q.eastZ+.4,openMaxZ:Q.eastZ+4.4},{minX:114,maxX:117,openMinZ:Q.eastZ-2,openMaxZ:Q.eastZ+2},{minX:131,maxX:135,openMinZ:Q.eastZ-4.4,openMaxZ:Q.eastZ-.4}],vA={planeZ:wk.bronze.maxZ,takeOffX:Z.glass.maxX,landingX:Z.catch.minX,bandFromX:Z.glass.maxX-9,bandToX:Z.catch.minX+9},yA=Q.southX+3+.4,bA=.17,xA={minX:Q.southX-2,maxX:Q.southX+2,minZ:-50,maxZ:-49.2,height:1},SA={planeX:wk.smoke.maxX,takeOffZ:Z.link.maxZ,landingZ:Z.galleryLow.minZ,bandFromZ:Z.link.maxZ-9,bandToZ:Z.galleryLow.minZ+9},CA={minZ:10,maxZ:13,openMinX:Q.southX-4,openMaxX:Q.southX},wA={minZ:18,maxZ:Z.galleryHigh.minZ,rise:Z.galleryHigh.y-Z.galleryLow.y},TA={facade:`facadeIvory`,attic:`plaster`},EA={facade:`facadeSand`,attic:`sandstone`},ej={facade:`facadeConcrete`,attic:`concrete`};function tj(e){return{minX:e.minX+rA,maxX:e.maxX-rA,minZ:e.minZ+rA,maxZ:e.maxZ-rA}}function nj(e,t,n=5){return{minX:e.minX,maxX:e.maxX,minZ:e.minZ,maxZ:e.maxZ,minY:t-.5,maxY:t+n}}function rj(e,t,n,r){let i=.8,a=.4,o=3.4,s=.6,c=n===`north`||n===`south`?[[t.minX+s,r-o],[r+o,t.maxX-s]]:[[t.minZ+s,r-o],[r+o,t.maxZ-s]];for(let[r,o]of c)switch(n){case`north`:TO(e,{minX:r,maxX:o,minZ:t.minZ+a,maxZ:t.minZ+a+i},t.y);break;case`south`:TO(e,{minX:r,maxX:o,minZ:t.maxZ-a-i,maxZ:t.maxZ-a},t.y);break;case`west`:TO(e,{minX:t.minX+a,maxX:t.minX+a+i,minZ:r,maxZ:o},t.y);break;case`east`:TO(e,{minX:t.maxX-a-i,maxX:t.maxX-a,minZ:r,maxZ:o},t.y)}}function ij(e){let t=Z.start,n=t.y,r=tj(t);iO(e,t,n,0,TA),fO(e,t,n,`plaster`,{north:[[-3,3]]}),mO(e,{minX:-2,maxX:2,minZ:t.minZ+Ek,maxZ:28.2},n),SO(e,{minX:-2.4,maxX:2.4,minZ:28.2,maxZ:31.7},n,{doorFacing:`north`}),lk(e,{minX:-3,maxX:3,minZ:t.minZ,maxZ:t.minZ+Ek},n,`north`),yk(e,cA,n,cA.height),pO(e,{minX:r.minX,maxX:cA.minX,minZ:cA.minZ+.1,maxZ:cA.maxZ-.1},n,.95,`plaster`),pO(e,{minX:cA.maxX,maxX:r.maxX,minZ:cA.minZ+.1,maxZ:cA.maxZ-.1},n,.95,`plaster`),bk(e,{axis:`z`,from:pA.minZ,to:pA.maxZ,spanMin:r.minX,spanMax:r.maxX,openMin:pA.openMinX,openMax:pA.openMaxX,floorY:n,approachFrom:1,clearance:lA,reachMin:t.minX,reachMax:t.maxX,ductHeight:uA}),hO(e,{minX:3.6,maxX:10.2,minZ:24.4,maxZ:31.2},n),TO(e,{minX:3.6,maxX:4.4,minZ:24.4,maxZ:29.2},n),TO(e,{minX:5.4,maxX:10.2,minZ:24.4,maxZ:25.2},n),ok(e,-9.6,30.6,n,8),bO(e,{minX:-10.2,maxX:-4.4,minZ:-3,maxZ:8.2},n,`x`),yO(e,{minX:-9.2,maxX:-4.6,minZ:11.8,maxZ:18},n),EO(e,{minX:6.5,maxX:9.3,minZ:-2.2,maxZ:17.2},n);for(let t of[16,12.6,9.2,5.8,2.4,-1])gO(e,7.4,t,n,`west`);vO(e,`z`,-3.2,18,9.7,n),yO(e,{minX:-9.2,maxX:-4.6,minZ:-17,maxZ:-10.8},n),yO(e,{minX:4.6,maxX:9.2,minZ:-17,maxZ:-10.8},n),xO(e,7.6,-35.4,n);for(let t of[-32.2,-34.6,-37])_O(e,-8.4,t,n,1.25);wO(e,`z`,-38.6,-30.4,-10.3,n)}function aj(e){let t=Z.yard,n=t.y;iO(e,t,n,0,EA),fO(e,t,n,`sandstone`,{south:[[-3.5,Tk]],north:[[-3,3]]}),uk(e,`south`,t.maxZ,-3,3,n),mO(e,{minX:-2,maxX:2,minZ:t.minZ+Ek,maxZ:t.maxZ-.3},n),lk(e,{minX:-3,maxX:3,minZ:t.minZ,maxZ:t.minZ+Ek},n,`north`),EO(e,{minX:-6.9,maxX:-4.9,minZ:-55.4,maxZ:-46.2},n);for(let t of[-47.4,-50.8,-54.2])gO(e,-5.9,t,n,`east`);vO(e,`z`,-56,-45.6,-7.3,n,{width:.5}),SO(e,{minX:4.2,maxX:7.4,minZ:-58.6,maxZ:-54.4},n,{doorFacing:`west`,mat:`sandstone`}),TO(e,{minX:4.4,maxX:7.4,minZ:-50.6,maxZ:-49.8},n),_O(e,6.4,-46.2,n,1.1)}function oj(e){let t=Z.corner,n=t.y;iO(e,t,n,0,TA),fO(e,t,n,`plaster`,{south:[[-3.5,Tk]],east:[[mA.minZ,mA.maxZ]]}),uk(e,`south`,t.maxZ,-3,3,n),mO(e,{minX:-2,maxX:2,minZ:Q.eastZ-2,maxZ:t.maxZ-.3},n),mO(e,{minX:2,maxX:t.maxX,minZ:Q.eastZ-2,maxZ:Q.eastZ+2},n),mk(e,{x:Q.northX,z:t.maxZ-4},{x:Q.northX,z:Q.eastZ},{x:t.maxX,z:Q.eastZ},n+.03,aA);let r={minX:-3,maxX:3,minZ:-84.6,maxZ:-80.8};SO(e,r,n,{doorFacing:`south`,height:3.1}),hk(e,`south`,r.maxZ,Q.northX+oA,n+sA,1),xO(e,-6.4,-82.2,n,2.4,2.3);for(let t of[4.6,6.6])_O(e,t,-83.4,n,1.2);EO(e,{minX:-7.6,maxX:-5.6,minZ:-75,maxZ:-69.2},n);for(let t of[-70.4,-73.8])gO(e,-6.6,t,n,`east`);yO(e,{minX:4.2,maxX:7.8,minZ:-73.4,maxZ:-69},n),sj(e,mA,`x`,.55)}function sj(e,t,n,r){let i=.06,a=.14,o=t.y-r;e.box(`metalDark`,t.minX,o,t.minZ,t.maxX,t.y-i,t.maxZ),e.box(`metal`,t.minX,t.y-i,t.minZ,t.maxX,t.y,t.maxZ),e.solid(t.minX,o,t.minZ,t.maxX,t.y,t.maxZ),n===`x`?(fk(e,{minX:t.minX,maxX:t.maxX,minZ:t.minZ,maxZ:t.minZ+a},t.y),fk(e,{minX:t.minX,maxX:t.maxX,minZ:t.maxZ-a,maxZ:t.maxZ},t.y)):(fk(e,{minX:t.minX,maxX:t.minX+a,minZ:t.minZ,maxZ:t.maxZ},t.y),fk(e,{minX:t.maxX-a,maxX:t.maxX,minZ:t.minZ,maxZ:t.maxZ},t.y))}function cj(e){let t=Z.ledgeLow,n=Z.ledgeHigh;iO(e,t,t.y,0,EA),iO(e,n,n.y,0,EA),fO(e,t,t.y,`sandstone`,{west:[[mA.minZ,mA.maxZ]],east:[[t.minZ,t.maxZ]]}),uk(e,`west`,n.minX,Q.eastZ-3,Q.eastZ+3,n.y),fk(e,{minX:t.minX,maxX:t.maxX,minZ:Q.eastZ-.15,maxZ:Q.eastZ+.15},t.y);for(let n of[19.6,21.6])_O(e,n,t.maxZ-.9,t.y,1.1);gO(e,21,-83.4,t.y,`south`),fO(e,n,n.y,`sandstone`,{west:[[n.minZ,n.maxZ]],east:[[Q.eastZ-3,Q.eastZ+3]]}),CO(e,`z`,n.minZ+rA,Q.eastZ-3-iA,n.minX+.12,n.y),CO(e,`z`,Q.eastZ+3+iA,n.maxZ-rA,n.minX+.12,n.y),mO(e,{minX:n.minX+.3,maxX:n.maxX-Ek,minZ:Q.eastZ-2,maxZ:Q.eastZ+2},n.y),lk(e,{minX:n.maxX-Ek,maxX:n.maxX,minZ:Q.eastZ-3,maxZ:Q.eastZ+3},n.y,`east`),bO(e,{minX:28,maxX:38.4,minZ:-84.6,maxZ:-80.6},n.y,`x`),yO(e,{minX:28.4,maxX:37.2,minZ:-73.4,maxZ:-70.6},n.y)}function lj(e){let t=Z.drop,n=t.y;iO(e,t,n,0,ej),fO(e,t,n,`concrete`,{west:[[Q.eastZ-Tk,Q.eastZ+Tk]],east:[[Q.eastZ-3,Q.eastZ+3]]}),uk(e,`west`,t.minX,Q.eastZ-3,Q.eastZ+3,n),mO(e,{minX:t.minX+.3,maxX:t.maxX-Ek,minZ:Q.eastZ-2,maxZ:Q.eastZ+2},n),lk(e,{minX:t.maxX-Ek,maxX:t.maxX,minZ:Q.eastZ-3,maxZ:Q.eastZ+3},n,`east`),EO(e,{minX:53.1,maxX:58.7,minZ:-74,maxZ:-71},n);for(let t of[54.6,57.2])nk(e,t,-72.5,n);EO(e,{minX:47.8,maxX:53.6,minZ:-83.7,maxZ:-82.1},n);for(let t of[49,52.4])gO(e,t,-82.9,n,`south`);_O(e,47.4,-72.2,n,1.2),_O(e,49.2,-72.2,n,1.2)}function uj(e){let t=Z.vents,n=t.y,r=tj(t);iO(e,t,n,0,TA),fO(e,t,n,`plaster`,{west:[[Q.eastZ-Tk,Q.eastZ+Tk]],east:[[Q.eastZ-3,Q.eastZ+3]]}),uk(e,`west`,t.minX,Q.eastZ-3,Q.eastZ+3,n),lk(e,{minX:t.maxX-Ek,maxX:t.maxX,minZ:Q.eastZ-3,maxZ:Q.eastZ+3},n,`east`);for(let i of _A)bk(e,{axis:`x`,from:i.minX,to:i.maxX,spanMin:r.minZ,spanMax:r.maxZ,openMin:i.openMinZ,openMax:i.openMaxZ,floorY:n,approachFrom:-1,clearance:lA,reachMin:t.minZ,reachMax:t.maxZ,ductHeight:uA});for(let t=1;t<_A.length;t++){let i=_A[t-1].maxX,a=_A[t].minX;vO(e,`x`,i,a,r.minZ+.5,n,{width:.7,height:.55}),vO(e,`x`,i,a,r.maxZ-.5,n,{width:.7,height:.55})}let i=1.8,a=[..._A.map(e=>(e.openMinZ+e.openMaxZ)/2),Q.eastZ],o=t.minX+rA;_A.forEach((r,s)=>{let c=a[s],l=a[s+1],u=r.maxX+1,d=s+1<_A.length?_A[s+1].minX-fA:t.maxX-5;mO(e,{minX:o,maxX:u,minZ:c-i,maxZ:c+i},n),mO(e,{minX:u,maxX:d,minZ:Math.min(c,l)-i,maxZ:Math.max(c,l)+i},n),o=d}),mO(e,{minX:o,maxX:t.maxX-Ek,minZ:Q.eastZ-i,maxZ:Q.eastZ+i},n);let s=r.minZ+1.8,c=r.maxZ-2.1,l=(t,i)=>EO(e,{minX:t,maxX:i,minZ:r.minZ+.9,maxZ:r.minZ+2.7},n),u=(t,i)=>EO(e,{minX:t,maxX:i,minZ:r.maxZ-2.9,maxZ:r.maxZ-.9},n);SO(e,{minX:70.4,maxX:74.6,minZ:-73.6,maxZ:-70.2},n,{doorFacing:`north`,unclimbable:!0}),ok(e,67.4,-83.6,n,7),ek(e,`x`,67.7,_A[0].minX,-83.6,n),tk(e,76.2,s+.5,n),u(84.2,93.4);for(let t of[85.4,88.8,92.2])gO(e,t,c,n,`north`);l(84.9,91.9);for(let t of[86,88.4,90.8])_O(e,t,s,n,dA);ek(e,`x`,91.2,_A[1].minX,s,n),l(102.4,111.4),gO(e,105,s,n,`south`,3.2),gO(e,109.8,s,n,`south`),u(103.6,110.4),tk(e,104.6,c+.3,n);for(let t of[107,109.4])_O(e,t,c+.3,n,dA);u(119.4,128.4),gO(e,121,c,n,`north`,2.4),gO(e,124.6,c,n,`north`),tk(e,127.4,c+.3,n),l(119.9,126.9);for(let t of[121,123.4,125.8])_O(e,t,s,n,dA);ek(e,`x`,126.2,_A[3].minX,s,n),u(138.4,142.2);for(let t of[139.4,141.2])_O(e,t,c+.3,n,1.2)}function dj(e){let t=Z.glass,n=t.y,r=wk.bronze;iO(e,t,n,0,ej),fO(e,t,n,`concrete`,{west:[[Q.eastZ-Tk,Q.eastZ+Tk]],north:[[r.minX,t.maxX]],east:[[t.minZ,t.minZ+eA]]}),uk(e,`west`,t.minX,Q.eastZ-3,Q.eastZ+3,n),mO(e,{minX:r.minX+2,maxX:t.maxX-Ek,minZ:t.minZ,maxZ:t.minZ+eA},n),lk(e,{minX:t.maxX-Ek,maxX:t.maxX,minZ:t.minZ,maxZ:t.minZ+eA},n,`east`);let i=t.minZ+eA,a=r.minX+2;mO(e,{minX:t.minX+rA,maxX:r.minX,minZ:Q.eastZ-1.8,maxZ:Q.eastZ+1.8},n),mO(e,{minX:r.minX,maxX:a,minZ:t.minZ,maxZ:Q.eastZ+.4},n),mO(e,{minX:a,maxX:a+1.5,minZ:i,maxZ:Q.eastZ+.4},n),mO(e,{minX:a+1.5,maxX:a+5,minZ:i,maxZ:i+1.5},n),vO(e,`x`,156,170.2,-72,n,{width:.6,height:.5});for(let t of[159.6,162,164.4])_O(e,t,-73.4,n,1.15)}function fj(e){let t=Z.catch,n=t.y;iO(e,t,n,0,TA),fO(e,t,n,`plaster`,{north:[[t.minX,t.maxX]],west:[[t.minZ,t.minZ+5]],south:[[Q.southX-3,Q.southX+3]]}),uk(e,`west`,t.minX,t.minZ,t.minZ+4,n),mO(e,{minX:t.minX+.3,maxX:Q.southX+2,minZ:t.minZ,maxZ:t.minZ+eA},n),mO(e,{minX:Q.southX-2,maxX:Q.southX+2,minZ:t.minZ+eA,maxZ:t.maxZ-Ek},n),lk(e,{minX:Q.southX-3,maxX:Q.southX+3,minZ:t.maxZ-Ek,maxZ:t.maxZ},n,`south`),wO(e,`z`,t.minZ,t.maxZ-rA,yA,n,`accent`,bA),xO(e,t.minX+2.8,-66.4,n),EO(e,{minX:t.minX+1.4,maxX:t.minX+3.4,minZ:-73.8,maxZ:-68.2},n);for(let r of[-72.6,-69.2])gO(e,t.minX+2.4,r,n,`east`);SO(e,{minX:t.maxX-3.6,maxX:t.maxX-.4,minZ:-70.6,maxZ:-66},n,{doorFacing:`west`}),rk(e,{minX:t.maxX-3.2,maxX:t.maxX-1.2,minZ:-65.2,maxZ:-64.7},n)}function pj(e){aO(e,wk.bronze,wk.bronze.topY,0,`glassBronze`),aO(e,wk.smoke,wk.smoke.topY,0,`glassSmoke`),aO(e,wk.west,wk.west.topY,0,`glassBronze`),aO(e,wk.north,wk.north.topY,0,`glassSmoke`),dk(e,`south`,vA.planeZ,vA.bandFromX,vA.bandToX,Z.glass.y+nA),dk(e,`east`,SA.planeX,SA.bandFromZ,SA.bandToZ,Z.link.y+nA)}function mj(e){let t=Z.link,n=t.y,r=tj(t),i=wk.smoke;iO(e,t,n,0,EA),fO(e,t,n,`sandstone`,{north:[[Q.southX-Tk,Q.southX+Tk]],west:[[i.minZ,t.maxZ]],south:[[t.minX,t.minX+eA]]}),uk(e,`north`,t.minZ,Q.southX-3,Q.southX+3,n),yk(e,xA,n,xA.height),pO(e,{minX:r.minX,maxX:xA.minX,minZ:xA.minZ+.1,maxZ:xA.maxZ-.1},n,xA.height,`sandstone`),pO(e,{minX:xA.maxX,maxX:r.maxX,minZ:xA.minZ+.1,maxZ:xA.maxZ-.1},n,xA.height,`sandstone`),mO(e,{minX:t.minX,maxX:t.minX+eA,minZ:i.minZ+3,maxZ:t.maxZ-Ek},n),lk(e,{minX:t.minX,maxX:t.minX+eA,minZ:t.maxZ-Ek,maxZ:t.maxZ},n,`south`);let a=1.8,o=t.minX+eA;mO(e,{minX:Q.southX-a,maxX:Q.southX+a,minZ:t.minZ+rA,maxZ:xA.minZ},n),mO(e,{minX:o,maxX:Q.southX+a,minZ:xA.maxZ,maxZ:i.minZ+.4},n),mO(e,{minX:t.minX,maxX:Q.southX-.4,minZ:i.minZ+.4,maxZ:i.minZ+3},n),mO(e,{minX:o,maxX:o+1.5,minZ:i.minZ+3,maxZ:i.minZ+5.6},n);let s=xA.maxZ+3.3;vO(e,`z`,s,t.maxZ-1.4,r.maxX-.5,n,{width:.6,height:.5}),EO(e,{minX:t.maxX-2.9,maxX:t.maxX-1.3,minZ:s,maxZ:-32.1},n);for(let r of[-45.4,-42.2,-39,-35.8])_O(e,t.maxX-2.4,r,n,1.1);gO(e,t.maxX-2,-33.2,n,`west`)}function hj(e){let t=Z.galleryLow,n=Z.galleryHigh,r=tj(t),i=wk.smoke;iO(e,t,t.y,0,TA),iO(e,n,n.y,0,TA),fO(e,t,t.y,`plaster`,{north:[[t.minX,t.minX+5]],west:[[t.minZ,i.maxZ],[wA.minZ,wA.maxZ]],east:[[wA.minZ,wA.maxZ]],south:[[t.minX,t.maxX]]});let a=wA.rise+oO;pO(e,{minX:t.minX,maxX:r.minX,minZ:wA.minZ,maxZ:wA.maxZ},t.y,a,`plaster`),pO(e,{minX:r.maxX,maxX:t.maxX,minZ:wA.minZ,maxZ:wA.maxZ},t.y,a,`plaster`),uk(e,`north`,t.minZ,t.minX,t.minX+4,t.y),mO(e,{minX:t.minX,maxX:t.minX+eA,minZ:t.minZ+.3,maxZ:i.maxZ},t.y),bk(e,{axis:`z`,from:CA.minZ,to:CA.maxZ,spanMin:r.minX,spanMax:r.maxX,openMin:CA.openMinX,openMax:CA.openMaxX,floorY:t.y,approachFrom:-1,clearance:lA,reachMin:t.minX,reachMax:t.maxX,ductHeight:uA}),sk(e,{minX:r.minX,maxX:r.maxX,minZ:wA.minZ,maxZ:wA.maxZ},t.y,wA.rise,`south`);let o=1.8,s=(CA.openMinX+CA.openMaxX)/2,c=CA.minZ-fA;mO(e,{minX:r.minX,maxX:s+o,minZ:i.maxZ,maxZ:c},t.y),mO(e,{minX:s-o,maxX:s+o,minZ:c,maxZ:CA.maxZ+1},t.y),mO(e,{minX:s-o,maxX:Q.southX+o,minZ:CA.maxZ+1,maxZ:wA.minZ},t.y),EO(e,{minX:t.maxX-2.7,maxX:t.maxX-1.1,minZ:-14.2,maxZ:-8.4},t.y);for(let n of[-13,-9.6])gO(e,t.maxX-1.8,n,t.y,`west`);vO(e,`z`,-7,CA.minZ-.2,r.maxX-.5,t.y,{width:.6,height:.5}),TO(e,{minX:t.maxX-4,maxX:t.maxX-1.2,minZ:-4.6,maxZ:-3.8},t.y),fO(e,n,n.y,`plaster`,{north:[[n.minX,n.maxX]],south:[[hA.minX,hA.maxX]]}),mO(e,{minX:Q.southX-2,maxX:Q.southX+2,minZ:n.minZ+.2,maxZ:n.maxZ-rA},n.y),mO(e,{minX:hA.minX,maxX:hA.maxX,minZ:n.maxZ-rA,maxZ:n.maxZ},n.y),TO(e,{minX:n.minX+.5,maxX:n.minX+1.3,minZ:n.maxZ-6.6,maxZ:n.maxZ-.8},n.y),TO(e,{minX:n.maxX-1.3,maxX:n.maxX-.5,minZ:n.maxZ-6.6,maxZ:n.maxZ-.8},n.y)}function gj(e){let t=Z.pier,n=Z.courtLow,r=Z.courtHigh,i=Q.southX;sj(e,hA,`z`,.8);let a=tj(t);iO(e,t,t.y,0,ej),yk(e,gA,t.y,gA.height),pO(e,{minX:a.minX,maxX:gA.minX,minZ:gA.minZ+.1,maxZ:gA.maxZ-.1},t.y,gA.height,`concrete`),pO(e,{minX:gA.maxX,maxX:a.maxX,minZ:gA.minZ+.1,maxZ:gA.maxZ-.1},t.y,gA.height,`concrete`),fO(e,t,t.y,`concrete`,{north:[[hA.minX,hA.maxX]],south:[[i-3,i+3]]}),mO(e,{minX:hA.minX,maxX:hA.maxX,minZ:t.minZ,maxZ:t.minZ+rA},t.y),mO(e,{minX:i-2,maxX:i+2,minZ:t.minZ+rA,maxZ:t.maxZ-Ek},t.y),lk(e,{minX:i-3,maxX:i+3,minZ:t.maxZ-Ek,maxZ:t.maxZ},t.y,`south`),SO(e,{minX:t.maxX-2.5,maxX:t.maxX-.4,minZ:t.minZ+.9,maxZ:t.minZ+4.7},t.y,{doorFacing:`south`,mat:`concrete`,height:3.1,unclimbable:!0}),EO(e,{minX:t.maxX-2.4,maxX:t.maxX-.4,minZ:t.minZ+5.1,maxZ:gA.minZ-.1},t.y),gO(e,t.maxX-1.4,t.minZ+6.8,t.y,`west`),yO(e,{minX:t.minX+.8,maxX:t.minX+2.4,minZ:t.minZ+1.3,maxZ:t.minZ+7.7},t.y);for(let n of[t.minX+.5,t.maxX-1.3])TO(e,{minX:n,maxX:n+.8,minZ:gA.maxZ+3.3,maxZ:t.maxZ-1.7},t.y);iO(e,n,n.y,0,EA),iO(e,r,r.y,0,EA),fO(e,n,n.y,`sandstone`,{north:[[i-Tk,i+Tk]],south:[[n.minX,n.maxX]]}),uk(e,`north`,n.minZ,i-3,i+3,n.y),fk(e,{minX:i-.15,maxX:i+.15,minZ:n.minZ+4,maxZ:n.maxZ},n.y),uk(e,`north`,r.minZ,i-3,i+3,r.y);let o=.15;hO(e,{minX:i-2,maxX:i-o,minZ:n.minZ+.3,maxZ:n.maxZ},n.y),hO(e,{minX:i+o,maxX:i+2,minZ:n.minZ+.3,maxZ:n.maxZ},n.y),hO(e,{minX:i-o,maxX:i+o,minZ:n.minZ+.3,maxZ:n.minZ+4},n.y);for(let t of[n.minX+.4,n.maxX-1.2])TO(e,{minX:t,maxX:t+.8,minZ:n.minZ+8.2,maxZ:n.maxZ-ik},n.y);rk(e,{minX:n.minX+1.45,maxX:n.minX+1.95,minZ:n.minZ+9.6,maxZ:n.minZ+11.6},n.y);let s=3.3+ik/2;for(let t of[i-s,i+s])ak(e,t,n.maxZ-ik/2,n.y);fO(e,r,r.y,`sandstone`,{north:[[r.minX,r.maxX]],south:[[i-3,i+3]]}),CO(e,`x`,r.minX+rA,i-3-iA,r.minZ+.12,r.y),CO(e,`x`,i+3+iA,r.maxX-rA,r.minZ+.12,r.y),mO(e,{minX:i-2,maxX:i+2,minZ:r.minZ+.3,maxZ:r.maxZ-Ek},r.y),lk(e,{minX:i-3,maxX:i+3,minZ:r.maxZ-Ek,maxZ:r.maxZ},r.y,`south`);for(let t of[r.minX+.5,r.maxX-1.3])TO(e,{minX:t,maxX:t+.8,minZ:r.minZ+6,maxZ:r.maxZ-3.4},r.y);for(let t of[r.minX+1.05,r.maxX-1.05])ak(e,t,r.maxZ-2.2,r.y)}function _j(e){let t=Z.turn,n=t.y;iO(e,t,n,0,EA),fO(e,t,n,`sandstone`,{north:[[Q.southX-Tk,Q.southX+Tk]],west:[[Q.westZ-3,Q.westZ+3]]}),uk(e,`north`,t.minZ,Q.southX-3,Q.southX+3,n),mO(e,{minX:Q.southX-2,maxX:Q.southX+2,minZ:t.minZ+.3,maxZ:Q.westZ+2},n),mO(e,{minX:t.minX+Ek,maxX:Q.southX-2,minZ:Q.westZ-2,maxZ:Q.westZ+2},n),mk(e,{x:Q.southX,z:t.minZ+4},{x:Q.southX,z:Q.westZ},{x:t.minX+Ek,z:Q.westZ},n+.03,aA),lk(e,{minX:t.minX,maxX:t.minX+Ek,minZ:Q.westZ-3,maxZ:Q.westZ+3},n,`west`);let r={minX:Q.southX-3.2,maxX:Q.southX+3.2,minZ:t.maxZ-4.2,maxZ:t.maxZ-.6};SO(e,r,n,{doorFacing:`north`,mat:`sandstone`,height:3.1}),hk(e,`north`,r.minZ,Q.southX-oA,n+sA,-1),xO(e,t.minX+3.8,t.maxZ-2.4,n,2.2,2.2),EO(e,{minX:t.maxX-2.9,maxX:t.maxX-.9,minZ:t.minZ+2,maxZ:t.minZ+7.8},n);for(let r of[t.minZ+3.2,t.minZ+6.6])gO(e,t.maxX-2,r,n,`west`);rj(e,t,`west`,Q.westZ)}function vj(e,t,n,r){let i=t.y;iO(e,t,i,0,n),fO(e,t,i,r,{east:[[Q.westZ-Tk,Q.westZ+Tk]],west:[[Q.westZ-3,Q.westZ+3]]}),uk(e,`east`,t.maxX,Q.westZ-3,Q.westZ+3,i),mO(e,{minX:t.minX+Ek,maxX:t.maxX-.3,minZ:Q.westZ-2,maxZ:Q.westZ+2},i),lk(e,{minX:t.minX,maxX:t.minX+Ek,minZ:Q.westZ-3,maxZ:Q.westZ+3},i,`west`),rj(e,t,`west`,Q.westZ)}function yj(e){let t=Z.step1;vj(e,t,TA,`plaster`),bO(e,{minX:t.minX+2.4,maxX:t.minX+14.8,minZ:t.minZ+.6,maxZ:t.minZ+4.2},t.y,`x`),yO(e,{minX:t.minX+3.4,maxX:t.minX+13.4,minZ:t.maxZ-3.8,maxZ:t.maxZ-1},t.y);let n=Z.step2;vj(e,n,ej,`concrete`),EO(e,{minX:n.minX+3,maxX:n.minX+12.2,minZ:n.minZ+.7,maxZ:n.minZ+2.5},n.y);for(let t of[4.2,7.6,11])gO(e,n.minX+t,n.minZ+1.6,n.y,`south`);vO(e,`x`,n.minX+2.4,n.minX+15.2,n.maxZ-1,n.y,{width:.6,height:.5}),EO(e,{minX:n.minX+4.3,maxX:n.minX+10.1,minZ:n.maxZ-3.9,maxZ:n.maxZ-1.3},n.y);for(let t of[5.8,8.6])nk(e,n.minX+t,n.maxZ-2.55,n.y);let r=Z.step3;vj(e,r,EA,`sandstone`),hO(e,{minX:r.minX+1.5,maxX:r.minX+13.6,minZ:r.maxZ-3,maxZ:r.maxZ-.5},r.y);for(let t of[3.6,9.6])rk(e,{minX:r.minX+t,maxX:r.minX+t+2.2,minZ:r.maxZ-1.3,maxZ:r.maxZ-.8},r.y);for(let t of[2.4,7.7])ak(e,r.minX+t,r.maxZ-1.15,r.y,4.2);for(let t of[5,9])ak(e,r.minX+t,r.minZ+1.15,r.y);let i=Z.step4;vj(e,i,TA,`plaster`),SO(e,{minX:i.minX+4.4,maxX:i.minX+10,minZ:i.maxZ-3.8,maxZ:i.maxZ-.6},i.y,{doorFacing:`west`,unclimbable:!0}),yO(e,{minX:i.minX+2.4,maxX:i.minX+10,minZ:i.minZ+.6,maxZ:i.minZ+2.8},i.y);let a=Z.step5;vj(e,a,ej,`concrete`);for(let t of[5,8.4])gO(e,a.minX+t,a.maxZ-1.6,a.y,`north`);vO(e,`x`,a.minX+3,a.minX+13.4,a.minZ+1,a.y,{width:.6,height:.5}),ok(e,a.maxX-2.4,a.minZ+2.2,a.y,7);let o=Z.finish,s=o.y;iO(e,o,s,0,TA),fO(e,o,s,`plaster`,{east:[[Q.westZ-Tk,Q.westZ+Tk]]}),uk(e,`east`,o.maxX,Q.westZ-3,Q.westZ+3,s),hO(e,{minX:o.minX+1.6,maxX:o.maxX-1.6,minZ:o.minZ+1.6,maxZ:o.maxZ-1.6},s);let c={minX:o.minX+1.2,maxX:o.maxX-1.2,minZ:o.minZ+1.2,maxZ:o.maxZ-1.2};fk(e,{minX:c.minX,maxX:c.maxX,minZ:c.minZ,maxZ:c.minZ+.3},s),fk(e,{minX:c.minX,maxX:c.maxX,minZ:c.maxZ-.3,maxZ:c.maxZ},s),fk(e,{minX:c.minX,maxX:c.minX+.3,minZ:c.minZ+.3,maxZ:c.maxZ-.3},s)}var bj={x:Q.northX,y:Z.start.y,z:26.6,yaw:Ck.north},xj=.5;function Sj(e){return{minX:e.minX-xj,maxX:e.maxX+xj}}function Cj(e){return{minZ:e.minZ-xj,maxZ:e.maxZ+xj}}function wj(){let{yard:e,vents:t,glass:n,galleryHigh:r,courtHigh:i}=Z,a=Z.catch,o=r.minZ+rA;return[{id:`cp-1-warm-up`,label:`Warm-up`,trigger:nj({...Sj(e),minZ:-50,maxZ:-47},e.y),respawn:{x:Q.northX,y:e.y,z:-48.5,yaw:Ck.north}},{id:`cp-2-rooftops`,label:`Rooftops`,trigger:nj({minX:67.6,maxX:70.6,...Cj(t)},t.y),respawn:{x:69.1,y:t.y,z:Q.eastZ,yaw:Ck.east}},{id:`cp-3-vent-run`,label:`Vent Run`,trigger:nj({minX:n.minX+1.6,maxX:n.minX+4.6,minZ:n.minZ-rA-xj,maxZ:n.maxZ+xj},n.y),respawn:{x:n.minX+3.1,y:n.y,z:-78,yaw:Ck.east}},{id:`cp-4-glass-wall`,label:`Glass Wall`,trigger:nj({...Sj(a),minZ:-76.6,maxZ:-73.6},a.y),respawn:{x:Q.southX,y:a.y,z:-75.1,yaw:Ck.south}},{id:`cp-5-gauntlet`,label:`Gauntlet`,trigger:nj({...Sj(r),minZ:o+1.3,maxZ:o+4.3},r.y),respawn:{x:Q.southX,y:r.y,z:o+2.8,yaw:Ck.south}},{id:`cp-6-crossing`,label:`Crossing`,trigger:nj({...Sj(i),minZ:i.minZ+2,maxZ:i.minZ+5},i.y),respawn:{x:Q.southX,y:i.y,z:i.minZ+3.5,yaw:Ck.south}}]}function Tj(){let e=Z.start,t=Z.yard,n=(t,n)=>nj({minX:e.minX,maxX:e.maxX,minZ:t,maxZ:n},e.y),r=bj.z-6.6,i=cA.maxZ+15.6;return[{id:`move`,zone:n(r,e.maxZ),keys:[`W`,`A`,`S`,`D`],text:`Move - look around with the mouse`},{id:`sprint`,zone:n(i,r),keys:[`Shift`],text:`Hold to sprint`},{id:`vault`,zone:nj({minX:cA.minX,maxX:cA.maxX,minZ:cA.maxZ,maxZ:i},e.y),keys:[`E`],text:`Vault over low obstacles`},{id:`slide`,zone:n(pA.minZ,cA.minZ-.9),keys:[`Ctrl`,`C`],text:`Slide under while sprinting`},{id:`jump`,zone:n(e.minZ,pA.minZ),keys:[`Space`],text:`Jump the gap - sprint for distance`},{id:`retry`,zone:nj({minX:t.minX,maxX:t.maxX,minZ:t.maxZ-9,maxZ:t.maxZ},t.y),keys:[`R`],text:`Restart from the last checkpoint`},{id:`climb`,zone:nj({minX:mA.minX,maxX:Z.ledgeLow.maxX,minZ:Q.eastZ-4,maxZ:Q.eastZ+4},Z.ledgeLow.y,2),keys:[`Space`],text:`Jump at the ledge and hold W to climb`},{id:`wall-run`,zone:nj(Z.glass,Z.glass.y),keys:[`Space`],text:`Wall run: jump beside the wall, hold W`},{id:`wall-jump`,zone:nj({minX:Z.link.minX,maxX:Z.link.maxX,minZ:xA.maxZ+.9,maxZ:Z.link.maxZ},Z.link.y),keys:[`Space`],text:`On the wall: jump again to leap off`}]}var Ej=[{x:-19,y:90.5,z:27,lookX:4,lookY:78,lookZ:-52},{x:162,y:88.5,z:-55,lookX:183.5,lookY:79.5,lookZ:-84},{x:4,y:87.5,z:-83,lookX:72,lookY:79.5,lookZ:-80},{x:16,y:82,z:Q.westZ+16,lookX:61,lookY:74,lookZ:Q.westZ-15.5}];function eM(){let e=new tO;pj(e),ij(e),aj(e),oj(e),cj(e),lj(e),uj(e),dj(e),fj(e),mj(e),hj(e),gj(e),_j(e),yj(e);let t=Z.finish,n=(t.minX+t.maxX)/2,r={minX:n-tA,maxX:n+tA,...Cj(t)};return{cameraShots:Ej.map(e=>({...e})),parts:e.parts,colliders:e.colliders,spawn:{...bj},checkpoints:wj(),finish:nj(r,t.y,6),killY:Sk,hints:Tj(),buildings:e.buildings,bounds:xk(e.parts),streetY:0}}var tM={plaster:4,sandstone:4,concrete:4,roof:4,paver:4,metal:2,metalDark:2,grate:1,solar:1,foliage:2,wood:2,accent:2,accentGlow:2,glassBronze:4,glassSmoke:4,facadeIvory:4,facadeSand:4,facadeConcrete:4,street:16},nM={plaster:.3,sandstone:.3,concrete:.3,roof:.3,paver:.3,metal:1,metalDark:.6,grate:.3,solar:.9,foliage:.25,wood:.3,accent:0,accentGlow:0,glassBronze:1.35,glassSmoke:1.5,facadeIvory:1,facadeSand:1,facadeConcrete:1,street:.25},rM=[.64,.82,.99],iM=[.2,.36,.76],aM={sandstone:[.53,.54,.6],concrete:[.43,.56,.79],paver:[.68,.74,.83],metal:rM,metalDark:[.25,.39,.73],grate:iM,solar:[.33,.38,.39],foliage:[.59,.72,.9],wood:[.47,.51,.62],street:[.42,.59,.95],accent:[.32,.27,.36]},oM={facadeIvory:[.7,.71,.7],facadeSand:[.46,.49,.56],facadeConcrete:[.42,.48,.58]},sM=512,cM=8,lM=[255,255,255],uM=[0,0,0];function dM(e){return[e>>16&255,e>>8&255,e&255]}function fM(e,t,n){return[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n]}function $(e,t){return[Math.min(255,e[0]*t),Math.min(255,e[1]*t),Math.min(255,e[2]*t)]}function pM(e,t){let n=new W(e);return n.setRGB(n.r*t[0],n.g*t[1],n.b*t[2])}function mM(e,t){let{r:n,g:r,b:i}=pM(e,t).getRGB({r:0,g:0,b:0},_t);return[n*255,r*255,i*255]}function hM(e,t=1){return`rgba(${Math.round(e[0])},${Math.round(e[1])},${Math.round(e[2])},${t})`}function gM(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}function _M(e,t){let n=document.createElement(`canvas`);return n.width=e,n.height=t,n}function vM(e){let t=e.getContext(`2d`);if(!t)throw Error(`Materials: 2D canvas is not available`);return t}function yM(e,t,n){let r=_M(e,t),i=_M(e,t),a=vM(r),o=vM(i),s=a.createImageData(e,t),c=o.createImageData(e,t);c.data.fill(255);for(let r=0,i=3;r<t;r++)for(let t=0;t<e;t++,i+=4){let e=n(t,r);s.data[i]=e<0?-e*255:0,c.data[i]=e>0?e*255:0}return a.putImageData(s,0,0),o.putImageData(c,0,0),{dark:r,light:i}}function bM(e,t,n,r){let i=new Float32Array(e*e),a=1,o=0;for(let s=0;s<n;s++){let n=t<<s,c=new Float32Array(n*n);for(let e=0;e<c.length;e++)c[e]=r()*2-1;let l=n/e;for(let t=0;t<e;t++){let r=t*l,o=Math.floor(r),s=(o+1)%n,u=(r-o)*(r-o)*(3-2*(r-o));for(let r=0;r<e;r++){let d=r*l,f=Math.floor(d),p=(f+1)%n,m=(d-f)*(d-f)*(3-2*(d-f)),h=c[o*n+f]+(c[o*n+p]-c[o*n+f])*m,g=c[s*n+f]+(c[s*n+p]-c[s*n+f])*m;i[t*e+r]+=(h+(g-h)*u)*a}}o+=a,a*=.5}let s=1.7/o;for(let e=0;e<i.length;e++)i[e]=Math.max(-1,Math.min(1,i[e]*s));return i}function xM(){let e=gM(0xd12af7),t=bM(256,4,4,e),n=new Float32Array(sM),r=new Float32Array(sM),i=0;for(let t=0;t<sM;t++)t%5==0&&(i=e()*2-1),n[t]=e()*2-1,r[t]=(e()*2-1)*.5+i*.5;return{grain:yM(256,256,()=>e()*2-1),mottle:yM(256,256,(e,n)=>t[n*256+e]),hairline:yM(4,sM,(e,t)=>n[t]),band:yM(4,sM,(e,t)=>r[t])}}var SM=class{size;canvas;ctx;ppm;constructor(e,t){this.size=e,this.canvas=_M(e,e),this.ctx=vM(this.canvas),this.ppm=e/t}fill(e){this.ctx.fillStyle=hM(e),this.ctx.fillRect(0,0,this.size,this.size)}rect(e,t,n,r,i,a=1){let{ctx:o,size:s}=this;o.fillStyle=hM(i,a);for(let i=-s;i<=s;i+=s)if(!(t+i>=s||t+i+r<=0))for(let a=-s;a<=s;a+=s)e+a>=s||e+a+n<=0||o.fillRect(e+a,t+i,n,r)}hLine(e,t,n,r=1){this.rect(0,e-t/2,this.size,t,n,r)}vLine(e,t,n,r=1){this.rect(e-t/2,0,t,this.size,n,r)}fade(e,t,n,r,i,a,o){let s=this.ctx.createLinearGradient(0,t,0,t+r);s.addColorStop(0,hM(i,a)),s.addColorStop(1,hM(i,o)),this.ctx.fillStyle=s,this.ctx.fillRect(e,t,n,r)}dot(e,t,n,r,i=1){let{ctx:a,size:o}=this;a.fillStyle=hM(r,i),a.beginPath();for(let r=-o;r<=o;r+=o)if(!(t+r-n>=o||t+r+n<=0))for(let i=-o;i<=o;i+=o)e+i-n>=o||e+i+n<=0||(a.moveTo(e+i+n,t+r),a.arc(e+i,t+r,n,0,Math.PI*2));a.fill()}noise(e,t,n,r=1,i=r,a=0){let{ctx:o,size:s}=this;o.save(),o.scale(r,i),o.translate(a,a*.6);for(let[c,l]of[[e.dark,t],[e.light,n]]){let e=l>0?o.createPattern(c,`repeat`):null;e&&(o.globalAlpha=l,o.fillStyle=e,o.fillRect(-a,-a*.6,s/r,s/i))}o.restore()}},CM=class e{tile;constructor(e,t){this.tile=new SM(e,t),this.tile.fill([128,128,255])}static encode(e,t){let n=Math.sqrt(Math.max(0,1-e*e-t*t));return[128+e*127,128+t*127,128+n*127]}band(t,n,r,i,a,o){this.tile.rect(t,n,r,i,e.encode(a,o))}grooveH(e,t,n,r,i){this.band(t,e-r/2,n-t,r/2,0,-i),this.band(t,e,n-t,r/2,0,i)}grooveV(e,t,n,r,i){this.band(e-r/2,t,r/2,n-t,i,0),this.band(e,t,r/2,n-t,-i,0)}};function wM(e){let t=new SM(sM,tM.plaster),n=dM(q.plaster);t.fill(n),t.noise(e.mottle,.05,.04,2),t.noise(e.mottle,.03,.025,1,1,41),t.noise(e.grain,.035,.03);let r=$(n,.58),i=2*t.ppm;for(let e=0;e<2;e++){let n=e*i;t.hLine(n,2,r,.9),t.hLine(n+2,1,lM,.4);let a=e*(t.size/2);t.rect(a-1,n,2,i,r,.8)}return t.canvas}function TM(e){let t=new SM(sM,tM.sandstone),n=new CM(sM,tM.sandstone),r=gM(5938519),i=dM(q.sandstone),a=dM(0xd3b082),o=dM(0xe8d8b6),s=t.ppm,c=[.625*t.ppm,.375*t.ppm],l=[];t.fill(i);let u=0;for(let e=0;e<8;e++){let n=c[e%2],d=e*5%8*(s/8);for(let e=0;e<4;e++){let c=fM(i,r()<.5?a:o,r()*.3),f=d+e*s;t.rect(f,u,s,n,$(c,.965+r()*.07)),l.push({x:f,y:u,height:n})}u+=n}t.noise(e.mottle,.06,.05,2,.5,17),t.noise(e.grain,.055,.045);let d=$(i,.72);u=0;for(let e=0;e<8;e++)t.hLine(u,2.5,d,.7),n.grooveH(u,0,t.size,5,.45),u+=c[e%2];for(let e of l)t.rect(e.x-1.25,e.y,2.5,e.height,d,.6),n.grooveV(e.x,e.y,e.y+e.height,5,.45);return{color:t.canvas,normal:n.tile.canvas}}function EM(e){let t=new SM(sM,tM.concrete),n=gM(0xc0c7e7),r=dM(q.concrete),i=2*t.ppm,a=t.ppm;t.fill(r);for(let e=0;e<4;e++)for(let o=0;o<2;o++)t.rect(o*i,e*a,i,a,$(r,.975+n()*.05));t.noise(e.mottle,.075,.035,.5,2,23),t.noise(e.mottle,.04,.03,2),t.noise(e.grain,.055,.045);for(let e=0;e<260;e++)t.dot(n()*t.size,n()*t.size,.5+n()*.9,$(r,.6),.3);let o=$(r,.62);for(let e=0;e<4;e++)t.hLine(e*a,2,o,.55),t.hLine(e*a+2,1,lM,.25);for(let e=0;e<2;e++)t.vLine(e*i,2,o,.55),t.vLine(e*i+2,1,lM,.22);let s=.25*t.ppm;for(let e=0;e<4;e++)for(let n=0;n<2;n++)for(let o of[s,i-s])for(let c of[s,a-s]){let s=n*i+o,l=e*a+c;t.dot(s,l+1,3.2,lM,.2),t.dot(s,l,2.8,$(r,.55),.55)}return t.canvas}function eN(e){let t=new SM(sM,tM.roof),n=gM(7343953),r=dM(q.roof),i=2*t.ppm,a=.09*t.ppm,o=$(r,.55);t.fill(r),t.rect(0,0,t.size,i,$(r,.97)),t.noise(e.mottle,.04,.03,2,2,89),t.noise(e.grain,.085,.07);for(let e=0;e<700;e++){let e=n()<.45;t.dot(n()*t.size,n()*t.size,.6+n()*.9,e?lM:$(r,.55),.4)}for(let e=0;e<2;e++){let n=e*i;t.rect(0,n,t.size,a,lM,.1),t.hLine(n,1,lM,.25),t.hLine(n+a,2,o,.85),t.fade(0,n+a+1,t.size,.07*t.ppm,o,.2,0);let r=(.3+e*.5)*t.size;t.rect(r,n+a,a,i-a,lM,.09),t.rect(r+a,n+a,2,i-a,o,.7)}return t.canvas}function tN(e){let t=new SM(sM,tM.paver),n=new CM(sM,tM.paver),r=gM(0x9a7e12),i=dM(q.paver),a=dM(0xc4b192),o=dM(0xcfc6b4),s=.5*t.ppm,c=Math.round(t.size/s);t.fill(i);for(let e=0;e<c;e++)for(let n=0;n<c;n++){let c=fM(i,r()<.5?a:o,r()*.45);t.rect(n*s,e*s,s,s,$(c,.965+r()*.07))}t.noise(e.mottle,.035,.03,1,1,59),t.noise(e.grain,.06,.05);let l=$(i,.62);for(let e=0;e<c;e++){let r=e*s;t.hLine(r,2.5,l,.65),t.vLine(r,2.5,l,.65),t.hLine(r+2.5,1,lM,.16),t.vLine(r+2.5,1,lM,.16),n.grooveH(r,0,t.size,5,.42),n.grooveV(r,0,t.size,5,.42)}return{color:t.canvas,normal:n.tile.canvas}}function nN(e){let t=new SM(sM,tM.metal),n=dM(q.metal);t.fill(n),t.noise(e.hairline,.035,.03),t.noise(e.hairline,.02,.018,1,.5,131),t.noise(e.mottle,.02,.02,2,.25,7);let r=$(n,.5);for(let e of[0,t.size/2])t.vLine(e,2,r,.6),t.vLine(e+2.5,1.5,lM,.45);return t.hLine(0,2,r,.5),t.hLine(2.5,1.5,lM,.36),t.canvas}var rN=.28;function iN(e){let t=new SM(sM,tM.grate),n=new CM(sM,tM.grate),r=dM(q.grate),i=mM(q.metal,[rN*rM[0]/iM[0],rN*rM[1]/iM[1],rN*rM[2]/iM[2]]),a=t.size/8,o=a*.6,s=a*.07,{ctx:c}=t;t.fill(r);for(let e=0;e<8;e++){let l=e*a,u=c.createLinearGradient(0,l,0,l+o);u.addColorStop(0,hM($(i,1.15))),u.addColorStop(1,hM($(i,.88))),c.fillStyle=u,c.fillRect(0,l,t.size,o),t.rect(0,l+o,t.size,s,fM(i,lM,.35));let d=c.createLinearGradient(0,l+o+s,0,l+a);d.addColorStop(0,hM($(r,.3))),d.addColorStop(1,hM($(r,.62))),c.fillStyle=d,c.fillRect(0,l+o+s,t.size,a-o-s),n.band(0,l,t.size,o,0,.4),n.band(0,l+o+s,t.size,a-o-s,0,-.4)}let l=.03*t.ppm;return t.vLine(0,l,$(i,1.1)),t.vLine(-l/2,1.5,uM,.5),t.vLine(l/2,1.5,uM,.5),n.band(-l/2,0,l,t.size,0,0),t.noise(e.grain,.05,.03),{color:t.canvas,normal:n.tile.canvas}}function aN(e){let t=new SM(sM,tM.solar),n=gM(328098),r=dM(q.solar),i=dM(2375790),a=fM(dM(q.metal),r,.35),o=t.size/4,{ctx:s}=t;t.fill(r);for(let e=0;e<4;e++)for(let a=0;a<4;a++){let c=a*o,l=e*o;t.rect(c,l,o,o,fM(r,i,.12+n()*.3));let u=s.createLinearGradient(c,l,c+o,l+o);u.addColorStop(0,hM(lM,.09)),u.addColorStop(1,hM(lM,0)),s.fillStyle=u,s.fillRect(c,l,o,o)}for(let e=0;e<t.size;e+=8)t.vLine(e+4,1,a,.07);for(let e=0;e<4;e++){let n=e*o;t.hLine(n+o/3,1.5,a,.22),t.hLine(n+o*2/3,1.5,a,.22),t.hLine(n,2,a,.5),t.vLine(n,2,a,.5)}s.fillStyle=hM(a,.5);let c=.012*t.ppm;for(let e=0;e<=4;e++)for(let t=0;t<=4;t++){let n=t*o,r=e*o;s.beginPath(),s.moveTo(n-c,r),s.lineTo(n,r-c),s.lineTo(n+c,r),s.lineTo(n,r+c),s.closePath(),s.fill()}let l=.014*t.ppm;return t.hLine(0,l,dM(q.metal),.6),t.vLine(0,l,dM(q.metal),.6),t.noise(e.grain,.04,.02),t.canvas}function oN(e){let t=new SM(sM,tM.foliage),n=gM(0xf011a6e),r=dM(q.foliage),i=dM(0xa3b56a),{ctx:a,size:o}=t;t.fill($(r,.74));let s=[{count:1500,radius:8,tones:[$(r,.8),$(r,.86),$(r,.92)]},{count:1800,radius:6,tones:[$(r,.95),r,$(r,1.04)]},{count:1200,radius:4,tones:[fM(r,i,.3),fM(r,i,.5),$(r,1.07)]}];for(let e of s)for(let t of e.tones){a.fillStyle=hM(t),a.beginPath();for(let t=0;t<e.count/e.tones.length;t++){let t=n()*o,r=n()*o,i=e.radius*(.65+n()*.6),s=n()*Math.PI;for(let e=-o;e<=o;e+=o)if(!(r+e-i>=o||r+e+i<=0))for(let n=-o;n<=o;n+=o)t+n-i>=o||t+n+i<=0||(a.moveTo(t+n+Math.cos(s)*i,r+e+Math.sin(s)*i),a.ellipse(t+n,r+e,i,i*.5,s,0,Math.PI*2))}a.fill()}return t.noise(e.mottle,.1,.04,2,2,71),t.noise(e.grain,.05,.03),t.canvas}function sN(e){let t=new SM(sM,tM.wood),n=new CM(sM,tM.wood),r=gM(3869229),i=dM(q.wood),a=dM(9659452),o=dM(0xbb8c5c),s=t.size/16,c=[];t.fill(i);for(let e=0;e<16;e++){let n=e*s,l=r()*t.size,u=$(fM(i,r()<.5?a:o,r()*.5),.95+r()*.1);t.rect(l,n,t.size,s,u),c.push({x:l,y:n})}t.noise(e.band,.11,.07),t.noise(e.mottle,.08,.06,2,.25,29),t.noise(e.grain,.04,.03);let l=$(i,.42);for(let e=0;e<16;e++){let r=e*s;t.hLine(r,2.5,l,.85),t.hLine(r+2.2,1,lM,.14),n.grooveH(r,0,t.size,5,.5)}for(let e of c){t.rect(e.x-1,e.y,2,s,l,.75);for(let n of[-7,7])t.dot(e.x+n,e.y+s*.28,1.4,l,.7),t.dot(e.x+n,e.y+s*.72,1.4,l,.7)}return{color:t.canvas,normal:n.tile.canvas}}var cN=tM.glassBronze,lN=1024,uN=class e{color;surface;size=lN;constructor(t,n){this.color=new SM(lN,cN),this.surface=new SM(lN/2,cN),this.surface.ctx.scale(.5,.5),this.color.fill(t),this.surface.ctx.fillStyle=e.encode(n),this.surface.ctx.fillRect(0,0,lN,lN)}px(e){return e*this.color.ppm}static encode(e){return hM([e.window*255,e.roughness*255,e.metalness*255])}region(t,n,r,i,a,o){this.color.rect(t,n,r,i,a);let{ctx:s}=this.surface;s.fillStyle=e.encode(o);for(let e of[-1024,0,lN])for(let a of[-1024,0,lN])s.fillRect(t+a,n+e,r,i)}glass(e,t,n,r,i,a,o){this.region(e,t,n,r,i,a),this.color.fade(e,t,n,r*.45,uM,.16,0),this.color.fade(e,t+r*.55,n,r*.45,lM,0,.05),o>0&&this.color.fade(e,t,n,o,uM,.5,0);let{ctx:s}=this.surface,c=s.createLinearGradient(0,t,0,t+r);c.addColorStop(0,`rgb(255,255,255)`),c.addColorStop(1,`rgb(90,255,255)`),s.globalCompositeOperation=`multiply`,s.fillStyle=c,s.fillRect(e,t,n,r),s.globalCompositeOperation=`source-over`}film(e,t,n,r,i){this.color.fade(e,t,n,r,lM,0,.08);let{ctx:a}=this.surface,o=a.createLinearGradient(0,t,0,t+r);o.addColorStop(0,`rgba(0,255,0,0)`),o.addColorStop(1,`rgba(0,255,0,${i})`),a.globalCompositeOperation=`lighter`,a.fillStyle=o,a.fillRect(e,t,n,r),a.globalCompositeOperation=`source-over`}jointH(e,t,n){this.color.hLine(e,this.px(.016),t,n)}jointV(e,t,n){this.color.vLine(e,this.px(.013),t,n)}sill(e,t,n,r){let i=this.px(.04);this.color.rect(e,t,n,i,$(r,1.08)),this.color.fade(e,t+i,n,this.px(.075),uM,.22,0)}canvases(){return{color:this.color.canvas,surface:this.surface.canvas}}},dN={window:0,roughness:.5,metalness:.45},fN={window:0,roughness:.68,metalness:.3},pN={window:0,roughness:.95,metalness:0};function mN(e){let t={window:1,roughness:e.glassRoughness,metalness:1},n=new uN(e.glass,t),{size:r}=n,i=r/e.panes,a=n.px(e.spandrelMetres),o=r-a,s=n.px(.05),c=n.px(.012),l=$(e.mullion,.3),u=fM(e.mullion,lM,.22),d=(t,i)=>{let a=(e,a,o,s)=>{i?n.region(0,t+e,r,a,o,s):n.region(t+e,0,a,r,o,s)};a(-s/2-c,s+c*2,l,pN),a(-s/2,s,e.mullion,fN),a(i?-s/2:s/2-n.px(.01),n.px(.01),u,fN)},f=e.transomMetres>0?o-n.px(e.transomMetres):-1;for(let r=0;r<e.panes;r++)n.glass(r*i,0,i,o,e.glass,t,0);for(let e of f>0?[f,o]:[o])n.film(0,e-n.px(.16),r,n.px(.16),.3);n.region(0,o,r,a,e.spandrel,{window:0,roughness:e.glassRoughness+.2,metalness:.9}),n.color.fade(0,o,r,n.px(.09),uM,.35,0),d(o,!0),d(0,!0),f>0&&d(f,!0);for(let t=0;t<e.panes;t++)d(t*i,!1);return n.canvases()}var hN={window:1,roughness:.1,metalness:.8},gN={window:0,roughness:.9,metalness:0},_N=fM(dM(q.windowDark),dM(q.skyMid),.5);function vN(e){let t=mM(q.facadeIvory,oM.facadeIvory),n=new uN(t,gN),{size:r}=n,i=$(t,.72),a=n.px(1.2),o=n.px(1.75),s=n.px(.05);n.color.noise(e.mottle,.045,.035,4,4,19),n.color.noise(e.grain,.03,.025),n.jointH(0,i,.4);for(let e of[r/4,r*3/4])n.jointV(e,i,.28);n.glass(0,a,r,o,_N,hN,n.px(.11));for(let e of[0,r/2])n.region(e-s/2,a,s,o,$(_N,.5),dN);return n.color.rect(0,a-n.px(.025),r,n.px(.025),$(t,.8)),n.sill(0,a+o,r,t),n.canvases()}function yN(e){let t=mM(q.facadeSand,oM.facadeSand),n=new uN(t,{window:0,roughness:.92,metalness:0}),{size:r}=n,i=r/2,a=n.px(1),o=n.px(2.2),s=n.px(.85),c=n.px(.05),l=n.px(.1);n.color.noise(e.mottle,.055,.045,4,1,31),n.color.noise(e.grain,.04,.035);for(let e=0;e<8;e++)n.jointH(r/8*e,$(t,.72),.3);for(let e=0;e<2;e++){let r=e*i+(i-a)/2;n.color.rect(r-c,s-c,a+c*2,o+c,$(t,.78)),n.glass(r,s,a,o,_N,{...hN,roughness:.14},n.px(.3)),n.sill(r-l,s+o,a+l*2,t)}return n.canvases()}function bN(e){let t=mM(q.facadeConcrete,oM.facadeConcrete),n=new uN(t,{window:0,roughness:.88,metalness:0}),{size:r}=n,i=fM(_N,dM(q.glassSmoke),.3),a=$(dM(q.metalDark),.8),o=$(t,.7),s=r/2,c=n.px(.24),l=s-c*2,u=n.px(.62),d=n.px(2.7),f=n.px(.035);n.color.noise(e.mottle,.06,.035,1,4,43),n.color.noise(e.grain,.04,.035),n.jointH(0,o,.36);for(let e of[0,s])n.jointV(e,o,.3);for(let e=0;e<2;e++){let t=e*s+c;n.region(t-f,u-f,l+f*2,d+f*2,a,dN),n.glass(t,u,l,d,i,{...hN,roughness:.12},n.px(.16)),n.region(t,u+d*.3,l,f,a,dN),n.color.fade(t-f,u+d+f,l+f*2,n.px(.06),uM,.18,0)}return n.canvases()}var xN=.1,SN=.92,CN=150,wN=560,TN=3.2,EN=`
uniform vec4 uPaneLook; // x: panes per tile, y: lit share, z: reflection tilt, w: tint spread
uniform vec3 uFacadeDepth; // x, y: range over which detail fades, z: blur at the far end
uniform vec4 uRoof; // rgb: colour of upward faces, a: their roughness
uniform vec3 uGlassLook; // x: bow of every pane, y, z: range over which lit rooms fade in

vec3 paneHash( vec2 cell ) {
	vec3 p = fract( vec3( cell.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) );
	p += dot( p, p.yxz + 33.33 );
	return fract( ( p.xxy + p.yzz ) * p.zyx );
}
`,eP=`
float towerRange = length( vViewPosition );
float towerBlur = uFacadeDepth.z * smoothstep( uFacadeDepth.x, uFacadeDepth.y, towerRange );
diffuseColor *= texture2D( map, vMapUv, towerBlur );
`,tP=`
vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv, towerBlur );
float roughnessFactor = roughness * texelRoughness.g;
`,nP=`
float metalnessFactor = metalness * texelRoughness.b;
`,rP=`
{
	vec3 towerNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	float roofMask = smoothstep( 0.55, 0.8, abs( towerNormal.y ) );
	float glassMask = smoothstep( 0.05, 0.3, texelRoughness.r ) * ( 1.0 - roofMask );

	vec2 paneCoord = vRoughnessMapUv * vec2( uPaneLook.x, 1.0 );
	float paneDetail = 1.0 - smoothstep( 0.3, 0.9, max( fwidth( paneCoord.x ), fwidth( paneCoord.y ) ) );
	vec3 paneRandom = paneHash( floor( paneCoord ) );

	float lit = mix( uPaneLook.y, step( 1.0 - uPaneLook.y, paneRandom.x ), paneDetail );
	float glow = texelRoughness.r * ( 1.0 - roofMask ) * lit * smoothstep( uGlassLook.y, uGlassLook.z, towerRange );
	totalEmissiveRadiance *= glow * mix( 1.0, 0.5 + paneRandom.y, paneDetail );
	diffuseColor.rgb *= 1.0 - 0.65 * glow;

	float paneVariation = glassMask * paneDetail;
	diffuseColor.rgb *= 1.0 + ( paneRandom.z - 0.5 ) * uPaneLook.w * paneVariation;
	// Each pane leans its own way, and bows: flat in the middle, bending toward its edges.
	vec2 paneBow = fract( paneCoord ) - 0.5;
	paneBow *= abs( paneBow ) * uGlassLook.x;
	vec3 wallUp = mat3( viewMatrix ) * vec3( 0.0, 1.0, 0.0 );
	vec3 paneLean = mat3( viewMatrix ) * ( ( paneRandom - 0.5 ) * uPaneLook.z ) + cross( wallUp, normal ) * paneBow.x + wallUp * paneBow.y;
	normal = normalize( normal + paneLean * paneVariation );

	diffuseColor.rgb = mix( diffuseColor.rgb, uRoof.rgb * vColor.rgb * canyonShade(), roofMask );
	roughnessFactor = mix( roughnessFactor, uRoof.a, roofMask );
	metalnessFactor *= 1.0 - roofMask;
}
`,iP=`
varying float vCanyonHeight;
`,aP=`
{
	vec4 canyonPosition = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		canyonPosition = instanceMatrix * canyonPosition;
	#endif
	vCanyonHeight = ( modelMatrix * canyonPosition ).y;
}
`,oP=`
uniform vec2 uCanyon; // x: street level, y: 1 / height over which the shade fades out
uniform vec3 uCanyonFloor;
varying float vCanyonHeight;

// Colour multiplier of the dusk between the buildings: full at street level, none above the rim.
// Eased at both ends: a straight ramp would end in a visible tide line across every facade.
vec3 canyonShade() {
	float open = clamp( ( vCanyonHeight - uCanyon.x ) * uCanyon.y, 0.0, 1.0 );
	return mix( uCanyonFloor, vec3( 1.0 ), open * open * ( 3.0 - 2.0 * open ) );
}
`,sP=`
diffuseColor.rgb *= canyonShade();
`,cP=`
uniform float uReflectionChroma;
`,lP=`
radiance = mix( vec3( luminance( radiance ) ), radiance, uReflectionChroma );
`;function uP(e,t,n){let r=n<1,i=t&&{uPaneLook:{value:new ur(t.panes,t.litShare,t.paneTilt,t.paneTint)},uFacadeDepth:{value:new H(CN,wN,TN)},uRoof:{value:function(e){let t=e===`glassSmoke`,n=pM(q[e],aM[e]??[1,1,1]);return new ur(n.r,n.g,n.b,t?xN:SN)}(t.roof)},uGlassLook:{value:new H(t.paneBow??0,t.litFrom??0,2*(t.litFrom??0)+1)}},a=r&&{uReflectionChroma:{value:n}};e.onBeforeCompile=e=>{Object.assign(e.uniforms,nT,i,a),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
${iP}`).replace(`#include <project_vertex>`,`#include <project_vertex>
${aP}`);let n=oP+(t?EN:``)+(r?cP:``);e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
${n}`).replace(`#include <color_fragment>`,`#include <color_fragment>
${sP}`),r&&(e.fragmentShader=e.fragmentShader.replace(`#include <lights_fragment_maps>`,`#include <lights_fragment_maps>
${lP}`)),t&&(e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,eP).replace(`#include <roughnessmap_fragment>`,tP).replace(`#include <metalnessmap_fragment>`,nP).replace(`#include <emissivemap_fragment>`,rP))},e.customProgramCacheKey=()=>`updraft-${t?`tower`:`surface`}${r?`-neutral`:``}`}function dP(e={}){let t=Math.max(1,Math.min(cM,e.anisotropy??1)),n=[],r=xM(),i=(e,r)=>{let i=new uc(e);return i.wrapS=i.wrapT=a,i.colorSpace=r,i.anisotropy=t,n.push(i),i},o=e=>i(e,_t),s=e=>i(e,``),c=(e,t,n)=>{let r=new rl({vertexColors:!0,...e});return Object.assign(r,{defaultAttributeValues:{color:[1,1,1]}}),uP(r,t,n),r},l=(e,t=1)=>c(e,null,t),u=(e,t,n)=>c({map:o(e.color),roughnessMap:s(e.surface),roughness:1,metalness:t.mirror??1,emissive:q.windowWarm,emissiveIntensity:n},t,t.reflectionChroma??1),d=TM(r),f=tN(r),p=iN(r),m=sN(r),h=o(nN(r)),g=dM(q.glassBronze),_=dM(q.glassSmoke),v={plaster:l({map:o(wM(r)),roughness:.9}),sandstone:l({map:o(d.color),normalMap:s(d.normal),normalScale:new V(.7,.7),roughness:.88}),concrete:l({map:o(EM(r)),roughness:.84}),roof:l({map:o(eN(r)),roughness:.94}),paver:l({map:o(f.color),normalMap:s(f.normal),normalScale:new V(.7,.7),roughness:.84}),metal:l({map:h,roughnessMap:h,roughness:.6,metalness:.55},.35),metalDark:l({map:o(function(e){let t=new SM(sM/2,tM.metalDark);return t.fill(dM(q.metalDark)),t.noise(e.mottle,.03,.02,1,1,13),t.noise(e.grain,.04,.03),t.canvas}(r)),roughness:.6,metalness:.2},.3),grate:l({map:o(p.color),normalMap:s(p.normal),roughness:.75,metalness:.1},.3),solar:l({map:o(aN(r)),roughness:.16,metalness:.1},.25),foliage:l({map:o(oN(r)),roughness:.95}),wood:l({map:o(m.color),normalMap:s(m.normal),normalScale:new V(.8,.8),roughness:.76}),accent:l({map:o(function(e){let t=new SM(sM/2,tM.accent);return t.fill(dM(q.accent)),t.noise(e.mottle,.035,.03,1,1,97),t.noise(e.grain,.03,.025),t.canvas}(r)),roughness:.22,emissive:q.accentDeep,emissiveIntensity:.7}),accentGlow:l({color:new W(q.accentDeep).multiplyScalar(.1),roughness:.9,emissive:q.accent,emissiveIntensity:.85}),glassBronze:u(mN({glass:fM($(g,.9),dM(q.sunGlow),.12),spandrel:fM($(g,.8),dM(q.metalDark),.45),mullion:$(dM(q.metalDark),.7),panes:2,spandrelMetres:.62,transomMetres:1.05,glassRoughness:.12}),{panes:2,litShare:.035,paneTilt:.1,paneTint:.22,roof:`concrete`,mirror:.95,reflectionChroma:.5,paneBow:.22,litFrom:45},.9),glassSmoke:u(mN({glass:fM(_,dM(q.skyMid),.3),spandrel:$(_,.9),mullion:fM(_,dM(q.metal),.28),panes:4,spandrelMetres:.34,transomMetres:0,glassRoughness:.08}),{panes:4,litShare:.05,paneTilt:.07,paneTint:.2,roof:`glassSmoke`,reflectionChroma:.12,paneBow:.16,litFrom:45},.9),facadeIvory:u(vN(r),{panes:2,litShare:.08,paneTilt:.035,paneTint:.25,roof:`roof`},1.3),facadeSand:u(yN(r),{panes:2,litShare:.08,paneTilt:.035,paneTint:.25,roof:`paver`},1.3),facadeConcrete:u(bN(r),{panes:2,litShare:.07,paneTilt:.035,paneTint:.25,roof:`concrete`},1.3),street:l({map:o(function(e){let t=new SM(sM,tM.street);return t.fill(dM(q.street)),t.noise(e.mottle,.03,.02,2,2,5),t.noise(e.grain,.08,.06),t.canvas}(r)),roughness:.92})},y=Object.keys(v);for(let e of y){let t=v[e];t.name=e,t.envMapIntensity=nM[e];let n=aM[e];n&&t.color.setRGB(n[0],n[1],n[2])}let b=[];return{get:e=>v[e],copy(e){let t=v[e],n=t.clone();return Object.assign(n,{defaultAttributeValues:{color:[1,1,1]}}),n.onBeforeCompile=t.onBeforeCompile,n.customProgramCacheKey=t.customProgramCacheKey,b.push(n),n},tileSize:e=>tM[e],setEnvironment(e){for(let t of y)v[t].envMap=e;for(let t of b)t.envMap=e},dispose(){for(let e of y)v[e].dispose();for(let e of b)e.dispose();for(let e of n)e.dispose()}}}var fP=2.7,pP=3.8,mP=.13,hP=.36,gP=.05,_P=.045,vP=.3,yP=.12,bP=.07,xP=.02,SP=.34,CP=.2,wP=1.1,TP=4.5,EP=6.5,eF=1.2,tF=.45,nF=.25,rF=1,iF=.1,aF=.02,oF=[[0,1],[6,.95],[30,.8],[70,.55],[120,.25],[170,0]],sF=.7,cF=3.4,lF=.006,uF=.07,dF=5,fF=.3,pF=[[0,1],[.5,.56],[1.5,.24],[3.4,0]],mF=2,hF=1.7,gF=.24,_F=.42,vF=.03,yF=.5,bF=.55,xF=.9,SF=2.3,CF=1.5,wF=`
attribute float aStrength;
// x: sideways offset in metres (camera-facing strips; 0 on fixed planes),
// y: position across the strip (-1 .. 1), z: shimmer weight, w: 1 on the finish beam.
attribute vec4 aShape;

uniform float uBeamWiden;
uniform float uBeamSpread;
uniform float uBeamPresence;

varying float vStrength;
varying vec3 vShape;
varying float vHeight;

#include <common>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>

void main() {
	vec4 world = modelMatrix * vec4( position, 1.0 );

	// Upright camera-facing strips: move the vertex sideways, at right angles to both the
	// vertical axis and the view direction.
	vec2 toCamera = cameraPosition.xz - world.xz;
	float range = length( toCamera );
	vec2 sideways = vec2( toCamera.y, - toCamera.x ) / max( range, 0.0001 );
	float reach = aShape.x * ( 1.0 + aShape.w * uBeamWiden * range );
	// The beam (only the beam) keeps to a largest angle, whatever its width in metres.
	reach = mix( reach, clamp( reach, - uBeamSpread * range, uBeamSpread * range ), aShape.w );
	world.xz += sideways * reach;

	vec4 mvPosition = viewMatrix * world;
	gl_Position = projectionMatrix * mvPosition;

	vStrength = aStrength * mix( 1.0, uBeamPresence, aShape.w );
	vShape = aShape.yzw;
	vHeight = world.y;

	#include <logdepthbuf_vertex>
	#include <fog_vertex>
}
`,TF=`
uniform float uShimmerPhase;
uniform float uDensity;
uniform vec3 uGlowColor;
uniform vec3 uCoreColor;

varying float vStrength;
varying vec3 vShape;
varying float vHeight;

#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>

void main() {
	#include <logdepthbuf_fragment>

	float across = 1.0 - abs( vShape.x );
	float falloff = across * across * ( 3.0 - 2.0 * across );
	// Slow bands of brightness travelling upward (finish beacon only).
	float shimmer = 1.0 + vShape.y * sin( vHeight * 0.75 - uShimmerPhase );
	float strength = vStrength * falloff * shimmer;

	#ifdef USE_FOG
		#ifdef FOG_EXP2
			float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
		#else
			float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
		#endif
		// Haze swallows light instead of tinting it. The finish beam keeps a share of its
		// strength at any distance: it is the one landmark that must never disappear.
		strength *= 1.0 - fogFactor * mix( 1.0, 0.5, vShape.z );
	#endif

	// This world is bright: sunlit plaster and the peach horizon are close to white, and light
	// added on top of them burns out to white as well. So the glow is not added. It is laid over
	// what is behind it as a film of the pure signal colour, denser where the light is stronger,
	// which keeps the Wayline exactly its own hue against any background.
	float cover = 1.0 - exp( - strength * uDensity );
	// Thin light is the deep signal colour; where it gathers it brightens, so that the core of
	// the beam is lighter than the sky behind it and still reads as light.
	vec3 tint = mix( uGlowColor, uCoreColor, smoothstep( 0.2, 0.7, cover ) );
	// Not tone mapped: the film shows the palette colour itself. Encoded before the premultiply,
	// so the blend happens between display colours, as the "over" operator expects.
	gl_FragColor = vec4( linearToOutputTexel( vec4( tint, 1.0 ) ).rgb * cover, cover );
}
`,EF=[0,1,3,2,4,5,7,6,0,1,5,4,2,3,7,6,0,2,6,4,1,3,7,5],eI=class{positions=[];indices=[];get vertexCount(){return this.positions.length/3}box(e,t,n,r,i,a,o,s){let c=this.vertexCount;for(let c=0;c<8;c++){let l=c&1?i:-i,u=c&2?a:-a;this.positions.push(e+o*l+s*u,c&4?r:n,t+s*l-o*u)}for(let e=0;e<EF.length;e+=4){let t=c+EF[e],n=c+EF[e+1],r=c+EF[e+2],i=c+EF[e+3];this.indices.push(t,n,r,t,r,i)}}},tI=class{positions=[];shapes=[];profile=[];strength=[];indices=[];get vertexCount(){return this.profile.length}ladder(e,t,n,r,i,a,o,s,c,l){let u=this.vertexCount;for(let[u,d]of a)for(let a=-1;a<=1;a+=2)this.positions.push(a<0?e:n,i+u,a<0?t:r),this.shapes.push(a*o,o>0?a:0,s,c),this.profile.push(d),this.strength.push(d*l);for(let e=0;e<a.length-1;e++){let t=u+e*2;this.indices.push(t,t+1,t+3,t,t+3,t+2)}}strip(e,t,n,r,i,a,o,s){this.ladder(e,t,e,t,n,r,i,a,o,s)}curtain(e,t,n,r,i,a,o,s){this.ladder(e,t,n,r,i,a,0,o,0,s)}};function nI(e){return{minX:e.x-e.sx/2,maxX:e.x+e.sx/2,minY:e.y-e.sy/2,maxY:e.y+e.sy/2,minZ:e.z-e.sz/2,maxZ:e.z+e.sz/2}}function rI(e){let t=[...e.colliders];for(let n of e.parts)n.collide&&n.shape===`box`&&t.push(nI(n));return t}function iI(e){let t=[];for(let n of e.parts)n.collide||n.shape!==`box`||n.sy>iF||n.rotX||n.rotY||n.rotZ||t.push(nI(n));return t}function aI(e,t){return e.filter(e=>e.minY<=t+aF&&e.maxY>t&&e.maxY<=t+iF)}function oI(e,t,n,r){let i=r;for(let r of e)t>=r.minX&&t<=r.maxX&&n>=r.minZ&&n<=r.maxZ&&r.maxY>i&&(i=r.maxY);return i}function sI(e,t,n,r,i){let a=null;for(let o of e)if(!(t<o.minX||t>o.maxX||n<o.minZ||n>o.maxZ)){if(o.maxY>r+tF){if(o.minY<r+i)return null}else o.maxY>=r-eF&&(a===null||o.maxY>a)&&(a=o.maxY)}return a}function cI(e,t){let n=t.minY,r=0;for(let i of e){if(i.maxY<t.minY-eF||i.maxY>t.minY+rF)continue;let e=Math.min(i.maxX,t.maxX)-Math.max(i.minX,t.minX),a=Math.min(i.maxZ,t.maxZ)-Math.max(i.minZ,t.minZ);e<=0||a<=0||e*a<=r||(r=e*a,n=i.maxY)}return n}function lI(e,t,n,r,i,a){let o=(t.minX+t.maxX)/2,s=(t.minZ+t.maxZ)/2,c=Math.cos(n),l=-Math.sin(n),u=r!==null&&r>=t.minY-1&&r<=t.maxY?r:cI(e,t),d=sI(e,o,s,u,a),f=d??u,p=(Math.abs(c)*(t.maxX-t.minX)+Math.abs(l)*(t.maxZ-t.minZ))/2,m=Math.min(i,Math.max(wP,p-CP)),h=t=>{let n=2*wP-m;for(let r=m;r>=n-1e-6;r-=nF){let n=r*t,i=sI(e,o+c*n,s+l*n,f,a);if(i!==null)return{offset:n,floorY:i}}return null},g=h(-1),_=h(1),v=g&&_&&_.offset-g.offset>=2*wP-1e-6?[g,_]:null;return{x:o,z:s,floorY:d??v?.[0].floorY??u,yaw:n,rightX:c,rightZ:l,halfWidth:m,pylons:v}}function uI(e,t){let n=(e.minX+e.maxX)/2-t.x,r=(e.minZ+e.maxZ)/2-t.z;return Math.abs(n)>Math.abs(r)?n<0?Math.PI/2:-Math.PI/2:r<=0?0:Math.PI}function dI(e,t){return new W(e).multiplyScalar(t)}var fI=class{group=new gi;posts;stripMesh;glowMesh;stripColors;glowStrength;glowProfile;gates=[];finishX;finishZ;reachedIndex=-1;stripDim=dI(q.accentDeep,.42);stripLit=dI(q.accentBright,.9);constructor(e,t){this.group.name=`route-markers`;let n=rI(e),r=iI(e),i=[],a=new eI,o=new tI,s=(e,t,n)=>{for(let s of e.pylons??[]){let c=e.x+e.rightX*s.offset,l=e.z+e.rightZ*s.offset,u=oI(aI(r,s.floorY),c,l,s.floorY);i.push({shape:`box`,x:c,y:u+t/2,z:l,sx:mP,sy:t,sz:mP,rotY:e.yaw,mat:`metalDark`},{shape:`box`,x:c,y:u+gP/2,z:l,sx:hP,sy:gP,sz:hP,rotY:e.yaw,mat:`metalDark`});let d=u+vP,f=u+t-yP,p=.077;a.box(c,l,d,f,p,_P/2,e.rightX,e.rightZ),a.box(c,l,d,f,_P/2,p,e.rightX,e.rightZ);let m=[[-.04999999999999999,0],[.5,1],[t-yP-.2,1],[t-yP+.35,0]];o.strip(c,l,u,m,SP,0,0,n)}},c=e=>{if(!e.pylons)return;let[t,i]=e.pylons,o=t.floorY,s=(t.offset+i.offset)/2,c=sI(n,e.x+e.rightX*s,e.z+e.rightZ*s,o,0);if(c===null||Math.abs(c-o)>.01||Math.abs(i.floorY-o)>.01)return;let l=aI(r,o),u=t.offset+hP/2,d=i.offset-hP/2,f=[u,d];for(let t of l)Math.abs(e.rightX)>1e-6&&f.push((t.minX-e.x)/e.rightX,(t.maxX-e.x)/e.rightX),Math.abs(e.rightZ)>1e-6&&f.push((t.minZ-e.z)/e.rightZ,(t.maxZ-e.z)/e.rightZ);let p=f.filter(e=>e>=u&&e<=d).sort((e,t)=>e-t).filter((e,t,n)=>t===0||e-n[t-1]>1e-4);if(p.length<2)return;let m=(t,n)=>{let r=(t+n)/2;return oI(l,e.x+e.rightX*r,e.z+e.rightZ*r,o)},h=u,g=m(p[0],p[1]);for(let t=1;t<p.length;t++){let n=t===p.length-1,r=n?g:m(p[t],p[t+1]);if(!n&&r===g)continue;let i=(h+p[t])/2;a.box(e.x+e.rightX*i,e.z+e.rightZ*i,g+.004,g+xP,(p[t]-h)/2,bP/2,e.rightX,e.rightZ),h=p[t],g=r}};for(let t of e.checkpoints){let e=lI(n,t.trigger,t.respawn.yaw,t.respawn.y,TP,fP),r={stripStart:a.vertexCount,stripEnd:0,glowStart:o.vertexCount,glowEnd:0,level:0};s(e,fP,0),c(e),r.stripEnd=a.vertexCount,r.glowEnd=o.vertexCount,this.gates.push(r)}let l=a.vertexCount,u=e.checkpoints[e.checkpoints.length-1],d=lI(n,e.finish,uI(e.finish,u?.respawn??e.spawn),null,EP,pP),f=d.pylons?.[0].offset??-d.halfWidth,p=d.pylons?.[1].offset??d.halfWidth,m=(f+p)/2;this.finishX=d.x+d.rightX*m,this.finishZ=d.z+d.rightZ*m;let h=oI(aI(r,d.floorY),this.finishX,this.finishZ,d.floorY);s(d,pP,yF),c(d),o.curtain(d.x+d.rightX*f,d.z+d.rightZ*f,d.x+d.rightX*p,d.z+d.rightZ*p,h,pF,.22,_F),o.strip(this.finishX,this.finishZ,h,oF,sF,.14,1,hF),o.strip(this.finishX,this.finishZ,h,oF,cF,.14,1,gF),this.posts=_w(i,t,{name:`route-marker-posts`});let g=new bo;this.stripColors=new io(new Float32Array(a.vertexCount*3),3),g.setAttribute(`position`,new io(new Float32Array(a.positions),3)),g.setAttribute(`color`,this.stripColors),g.setIndex(a.indices),g.computeBoundingSphere();let _=dI(q.accentBright,1.1);for(let e=l;e<a.vertexCount;e++)this.stripColors.setXYZ(e,_.r,_.g,_.b);this.stripMesh=new _s(g,new as({vertexColors:!0,side:2})),this.stripMesh.name=`route-marker-lights`,this.stripMesh.matrixAutoUpdate=!1;let v=new bo;this.glowStrength=new io(new Float32Array(o.strength),1),this.glowProfile=new Float32Array(o.profile),v.setAttribute(`position`,new io(new Float32Array(o.positions),3)),v.setAttribute(`aShape`,new io(new Float32Array(o.shapes),4)),v.setAttribute(`aStrength`,this.glowStrength),v.setIndex(o.indices);let y=new tl({name:`route-marker-glow`,uniforms:Tc.merge([K.fog,{uBeamWiden:{value:lF},uBeamSpread:{value:uF},uBeamPresence:{value:1},uShimmerPhase:{value:0},uDensity:{value:mF},uGlowColor:{value:new W(q.accent)},uCoreColor:{value:new W(q.accentBright)}}]),vertexShader:wF,fragmentShader:TF,fog:!0,transparent:!0,premultipliedAlpha:!0,depthWrite:!1,side:2});this.glowMesh=new _s(v,y),this.glowMesh.name=`route-marker-glow`,this.glowMesh.matrixAutoUpdate=!1,this.glowMesh.frustumCulled=!1,this.group.add(this.posts,this.stripMesh,this.glowMesh),this.repaintAll()}repaintAll(){for(let e of this.gates)this.paintGate(e,0,0);this.stripColors.needsUpdate=!0,this.glowStrength.needsUpdate=!0}setProgress(e){e!==this.reachedIndex&&(this.reachedIndex=e,this.repaintAll())}update(e,t,n){let r=.5+.5*Math.sin(t*SF),i=!1;for(let t=0;t<this.gates.length;t++){let n=this.gates[t],a=+(t<=this.reachedIndex),o=t===this.reachedIndex+1;if(n.level===a&&!o)continue;let s=e/bF;n.level=a>n.level?Math.min(a,n.level+s):Math.max(a,n.level-s),this.paintGate(n,+!!o,r),i=!0}i&&(this.stripColors.needsUpdate=!0,this.glowStrength.needsUpdate=!0);let a=this.glowMesh.material.uniforms;a.uShimmerPhase.value=t*CF%(Math.PI*2);let o=Math.hypot(n.x-this.finishX,n.z-this.finishZ),s=Math.min(1,Math.max(0,(o-dF)/27));a.uBeamPresence.value=fF+.7*s*s*(3-2*s)}dispose(){gw(this.posts),this.stripMesh.geometry.dispose(),this.stripMesh.material.dispose(),this.glowMesh.geometry.dispose(),this.glowMesh.material.dispose(),this.group.clear(),this.group.removeFromParent()}paintGate(e,t,n){let r=1+Math.sin(Math.PI*e.level)*xF,i=Math.max(e.level,t*(.12+.16*n)),a=Math.max(e.level,t*(.1+.34*n)),{stripDim:o,stripLit:s}=this,c=(o.r+(s.r-o.r)*i)*r,l=(o.g+(s.g-o.g)*i)*r,u=(o.b+(s.b-o.b)*i)*r;for(let t=e.stripStart;t<e.stripEnd;t++)this.stripColors.setXYZ(t,c,l,u);let d=(vF+.21*a)*r;for(let t=e.glowStart;t<e.glowEnd;t++)this.glowStrength.setX(t,d*this.glowProfile[t])}},pI={menu:[`playing`],playing:[`paused`,`finished`],paused:[`playing`,`menu`],finished:[`playing`,`paused`,`menu`]},mI=class{state=`menu`;listeners=new Set;get current(){return this.state}is(e){return this.state===e}canTransition(e){return pI[this.state].includes(e)}transition(e){if(!this.canTransition(e))return!1;let t=this.state;this.state=e;for(let n of this.listeners)n(e,t);return!0}onChange(e){return this.listeners.add(e),()=>this.listeners.delete(e)}},hI=class{tickSeconds;ticks=0;armed=!1;running=!1;respawnCount=0;reached=[];constructor(e){this.tickSeconds=e}get time(){return this.ticks*this.tickSeconds}get timerRunning(){return this.running}get respawns(){return this.respawnCount}get splits(){return this.reached}reset(){this.ticks=0,this.armed=!0,this.running=!1,this.respawnCount=0,this.reached.length=0}tick(e){this.armed&&e&&(this.armed=!1,this.running=!0),this.running&&this.ticks++}stop(){this.armed=!1,this.running=!1}addRespawn(){this.respawnCount++}addSplit(e,t){let n={checkpointId:e,label:t,time:this.time};return this.reached.push(n),n}},gI=`updraft.bestSplits.v1`;function _I(){let e=new Map;try{let t=globalThis.localStorage?.getItem(gI);if(!t)return e;let n=JSON.parse(t);if(typeof n!=`object`||!n||Array.isArray(n))return e;for(let[t,r]of Object.entries(n))typeof r==`number`&&Number.isFinite(r)&&r>=0&&e.set(t,r)}catch{e.clear()}return e}function vI(e){try{globalThis.localStorage?.setItem(gI,JSON.stringify(Object.fromEntries(e)))}catch{}}function yI(e){return Math.floor(Math.max(0,e)*100+1e-6)}function bI(e,t){let n=yI(e)-yI(t);return`${n<0?`-`:`+`}${(Math.abs(n)/100).toFixed(2)}`}var xI=[],SI=[`Space`],CI=[`Ctrl`,`C`],wI=[`E`];function TI(e){switch(e.type){case`jump`:return SI;case`slideStart`:return CI;case`vaultStart`:case`mantleStart`:return wI;default:return xI}}var EI=class{hints;current=null;inside=null;age=0;acted=!1;moving=!1;relocated=!1;constructor(e){this.hints=e}get shown(){return this.current}get zone(){return this.inside}reset(){this.current=null,this.inside=null,this.age=0,this.acted=!1,this.moving=!1,this.relocated=!1}handleRelocation(){this.moving=!1,this.relocated=!0}handlePlayerEvent(e){switch(e.type){case`jump`:case`slideStart`:case`vaultStart`:case`mantleStart`:case`wallRunStart`:{this.moving=!0;let t=this.current;t!==null&&TI(e).some(e=>t.keys.includes(e))&&(this.acted=!0);break}case`land`:case`slideEnd`:case`vaultEnd`:case`mantleEnd`:case`wallRunEnd`:this.moving=!1,this.acted&&this.inside===null&&(this.current=null)}}update(e,t,n,r){let i=this.find(t,n,r);this.inside=i,i===null?this.current!==null&&(this.age+=e,this.relocated||(this.acted?!this.moving:this.age>=1.7))&&(this.current=null):(i===this.current?this.age+=e:(this.current=i,this.age=0,this.acted=!1),this.relocated=!1)}find(e,t,n){let r=this.hints;for(let i=0;i<r.length;i++)if(mC(e,t,n,r[i].zone))return r[i];return null}},eL={Forward:0,Back:1,Left:2,Right:3,Sprint:4,Jump:5,Slide:6,Interact:7},tL=new Map([[`KeyW`,eL.Forward],[`ArrowUp`,eL.Forward],[`KeyS`,eL.Back],[`ArrowDown`,eL.Back],[`KeyA`,eL.Left],[`ArrowLeft`,eL.Left],[`KeyD`,eL.Right],[`ArrowRight`,eL.Right],[`ShiftLeft`,eL.Sprint],[`ShiftRight`,eL.Sprint],[`Space`,eL.Jump],[`ControlLeft`,eL.Slide],[`ControlRight`,eL.Slide],[`KeyC`,eL.Slide],[`KeyE`,eL.Interact]]),nL=new Map([[`KeyR`,`respawn`],[`Escape`,`pause`],[`KeyP`,`togglePause`]]),rL=new Set([...tL.keys(),...nL.keys(),`Tab`,`AltLeft`,`AltRight`]),iL=[`Escape`,`Space`,`KeyW`,`KeyA`,`KeyS`,`KeyD`,`KeyC`,`KeyE`,`KeyR`,`KeyP`,`KeyT`,`KeyN`,`KeyQ`],aL=new Set([`MetaLeft`,`MetaRight`]),oL=.0022,sL=89*Math.PI/180,cL=1500,lL=1e3,uL=3e3,dL=300,fL={unadjustedMovement:!0};function pL(e){return typeof e?.then==`function`}function mL(e){try{let t=e();pL(t)&&t.then(void 0,()=>{})}catch{}}function hL(e){return Math.min(sL,Math.max(-sL,e))}var gL=class{canvas;settings;lookYaw=0;lookPitch=0;heldCounts=new Uint8Array(8);downCodes=new Set;jumpQueued=!1;slideQueued=!1;interactQueued=!1;frame=g9();source=null;gameplayActive=!1;runInProgress=!1;wasLocked=!1;lockRequest=null;fullscreenAnswerDeadline=0;fullscreenSettleUntil=0;lockListeners=new Set;lockErrorListeners=new Set;fullscreenListeners=new Set;commandListeners=new Set;teardown=new AbortController;unsubscribeSettings;constructor(e,t){this.canvas=e,this.settings=t;let n={signal:this.teardown.signal};window.addEventListener(`keydown`,this.onKeyDown,n),window.addEventListener(`keyup`,this.onKeyUp,n),window.addEventListener(`blur`,this.releaseAllKeys,n),document.addEventListener(`visibilitychange`,this.releaseAllKeys,n),document.addEventListener(`mousemove`,this.onMouseMove,n),document.addEventListener(`pointerlockchange`,this.onPointerLockChange,n),document.addEventListener(`pointerlockerror`,this.onPointerLockError,n),document.addEventListener(`fullscreenchange`,this.onDocumentFullscreenChange,n),document.addEventListener(`fullscreenerror`,this.onDocumentFullscreenError,n),e.addEventListener(`contextmenu`,this.onContextMenu,n),e.addEventListener(`wheel`,this.onWheel,{signal:this.teardown.signal,passive:!1}),this.wasLocked=this.isLocked,this.unsubscribeSettings=t.onChange(e=>{!e.fullscreen&&this.isFullscreen&&mL(()=>document.exitFullscreen())})}get yaw(){return this.lookYaw}get pitch(){return this.lookPitch}setLook(e,t){this.lookYaw=e,this.lookPitch=hL(t)}sample(e){if(this.source){let t=this.source(e);return this.setLook(t.yaw,t.pitch),t}let t=this.heldCounts,n=this.frame;return n.moveX=+(t[eL.Right]>0)-(t[eL.Left]>0),n.moveZ=+(t[eL.Forward]>0)-(t[eL.Back]>0),n.sprint=t[eL.Sprint]>0,n.jumpPressed=this.jumpQueued,n.jumpHeld=this.jumpQueued||t[eL.Jump]>0,n.slidePressed=this.slideQueued,n.slideHeld=this.slideQueued||t[eL.Slide]>0,n.interactPressed=this.interactQueued,this.clearQueuedPresses(),n.yaw=this.lookYaw,n.pitch=this.lookPitch,n}setSource(e){this.source=e,this.clearQueuedPresses()}get hasSource(){return this.source!==null}onCommand(e){return this.commandListeners.add(e),()=>this.commandListeners.delete(e)}setGameplayActive(e){if(e!==this.gameplayActive){if(this.gameplayActive=e,this.clearQueuedPresses(),e){let e=document.activeElement;e instanceof HTMLElement&&e!==document.body&&e.blur()}this.syncKeyboardLock()}}get isLocked(){return document.pointerLockElement===this.canvas}requestLock(){if(this.isLocked)return;let e=performance.now();if(this.lockRequest&&e-this.lockRequest.startedAt<lL)return;let t={startedAt:e,settlesByEvent:!1};this.lockRequest=t,this.attemptLock(t,fL,()=>this.attemptLock(t,void 0,()=>this.failLockRequest(t)))}exitLock(){this.lockRequest=null,this.isLocked&&document.exitPointerLock()}onLockChange(e){return this.lockListeners.add(e),()=>this.lockListeners.delete(e)}onLockError(e){return this.lockErrorListeners.add(e),()=>this.lockErrorListeners.delete(e)}attemptLock(e,t,n){if(this.lockRequest!==e)return;let r;try{r=this.canvas.requestPointerLock(t)}catch{n();return}pL(r)?r.then(()=>this.settleLockRequest(e),n):e.settlesByEvent=!0}settleLockRequest(e){this.lockRequest===e&&(this.isLocked?this.onPointerLockChange():this.lockRequest=null)}failLockRequest(e){if(this.lockRequest===e){this.lockRequest=null;for(let e of this.lockErrorListeners)e()}}onPointerLockChange=()=>{let e=this.isLocked,t=e&&this.lockRequest!==null;if(e&&(this.lockRequest=null),e!==this.wasLocked||t){this.wasLocked=e;for(let t of this.lockListeners)t(e)}};onPointerLockError=()=>{let e=this.lockRequest;e?.settlesByEvent&&this.failLockRequest(e)};enterFullscreen(){if(!this.settings.values.fullscreen||!document.fullscreenEnabled||document.fullscreenElement)return!1;if(this.isAwaitingFullscreen)return!0;this.fullscreenAnswerDeadline=performance.now()+uL;let e=()=>{this.fullscreenAnswerDeadline=0};try{let t=document.documentElement.requestFullscreen();pL(t)&&t.then(void 0,e)}catch{e()}return!0}get isFullscreen(){return!!document.fullscreenElement}get isAwaitingFullscreen(){return performance.now()<this.fullscreenAnswerDeadline}get isSwitchingToFullscreen(){return this.isAwaitingFullscreen||performance.now()<this.fullscreenSettleUntil}onFullscreenChange(e){return this.fullscreenListeners.add(e),()=>this.fullscreenListeners.delete(e)}setRunInProgress(e){e!==this.runInProgress&&(this.runInProgress=e,e?window.addEventListener(`beforeunload`,this.onBeforeUnload,{signal:this.teardown.signal}):window.removeEventListener(`beforeunload`,this.onBeforeUnload))}onDocumentFullscreenChange=()=>{let e=this.isFullscreen;this.fullscreenAnswerDeadline=0,this.fullscreenSettleUntil=e?performance.now()+dL:0,this.syncKeyboardLock();for(let t of this.fullscreenListeners)t(e)};onDocumentFullscreenError=()=>{this.fullscreenAnswerDeadline=0};syncKeyboardLock(){let e=navigator.keyboard;e&&(this.gameplayActive&&this.isFullscreen?mL(()=>e.lock?.(iL)):mL(()=>e.unlock?.()))}onBeforeUnload=e=>{this.isFullscreen||navigator.userActivation?.hasBeenActive!==!1&&e.preventDefault()};capturesKey(e){return this.gameplayActive&&(e.ctrlKey||rL.has(e.code))}onKeyDown=e=>{this.capturesKey(e)&&e.preventDefault();let t=tL.get(e.code);if(t!==void 0){this.downCodes.has(e.code)||(this.downCodes.add(e.code),this.heldCounts[t]++),this.gameplayActive&&!e.repeat&&this.queuePress(t);return}if(e.repeat)return;let n=nL.get(e.code);if(n!==void 0)for(let e of this.commandListeners)e(n)};onKeyUp=e=>{if(this.capturesKey(e)&&e.preventDefault(),aL.has(e.code)){this.releaseAllKeys();return}if(!this.downCodes.delete(e.code))return;let t=tL.get(e.code);t!==void 0&&this.heldCounts[t]--};onMouseMove=e=>{if(!this.gameplayActive||this.source||!this.isLocked)return;let t=e.movementX,n=e.movementY;if(Math.abs(t)>cL||Math.abs(n)>cL)return;let r=oL*this.settings.values.sensitivity;this.lookYaw-=t*r,this.lookPitch=hL(this.lookPitch-n*r)};onContextMenu=e=>{e.preventDefault()};onWheel=e=>{this.gameplayActive&&e.preventDefault()};queuePress(e){e===eL.Jump?this.jumpQueued=!0:e===eL.Slide?this.slideQueued=!0:e===eL.Interact&&(this.interactQueued=!0)}clearQueuedPresses(){this.jumpQueued=!1,this.slideQueued=!1,this.interactQueued=!1}releaseAllKeys=()=>{this.downCodes.clear(),this.heldCounts.fill(0),this.clearQueuedPresses()};dispose(){this.teardown.abort(),this.unsubscribeSettings(),this.exitLock(),this.gameplayActive=!1,this.syncKeyboardLock(),this.lockListeners.clear(),this.lockErrorListeners.clear(),this.fullscreenListeners.clear(),this.commandListeners.clear()}},_L=.1,vL=.001,yL=12,bL=.5,xL=1/60,SL=2,CL=.5,wL=`Click to capture the mouse`,TL=`The graphics device was reset. Restoring the view...`,EL=30,eR=44,tR=52,nR=.3,rR=55,iR=16,aR=14,oR=.14,sR=6,cR=26,lR=.12,uR=30,dR=3,fR=[0,-.25,.25,-.5,.5,-.8,.8],pR=120,mR=[1,2],hR=1.6,gR=.5,_R=.14,vR=9,yR=13,bR=22,xR=6,SR=7.5,CR=3.2,wR=.15,TR=1.5,ER=1.5,ez=15,tz=4*Math.PI/_R,nz=.5;function rz(e,t,n){return Math.min(n,Math.max(t,e))}function iz(e,t,n){return e+(t-e)*n}function az(e){let t=e%(2*Math.PI);return t>Math.PI?t-2*Math.PI:t<-Math.PI?t+2*Math.PI:t}function oz(e){let t=rz(e,0,1);return t*t*t*(t*(t*6-15)+10)}function sz(e,t,n,r){let i=1-r;return i*i*e+2*i*r*t+r*r*n}var cz=class e{shots;glideSeconds=[];controls=[];headings=[];pitches=[];lookDistances=[];cycleSeconds;constructor(t,n){if(this.shots=t,t.length===0)throw Error(`UPDRAFT: the level blueprint defines no camera shots`);for(let e of t){let t=e.lookX-e.x,n=e.lookY-e.y,r=e.lookZ-e.z;this.headings.push(Math.atan2(t,r)),this.pitches.push(Math.atan2(n,Math.hypot(t,r))),this.lookDistances.push(Math.hypot(t,n,r))}let r=0;for(let i=0;i<t.length;i++){let a=t[i],o=new H(a.x,a.y,a.z),s=0;if(t.length>1){let r=(i+1)%t.length,c=t[r];e.planGlide(a,c,n,o);let l=(Math.hypot(c.x-a.x,c.y-a.y,c.z-a.z)+Math.hypot(o.x-a.x,o.y-a.y,o.z-a.z)+Math.hypot(c.x-o.x,c.y-o.y,c.z-o.z))/2,u=Math.max(Math.abs(az(this.headings[r]-this.headings[i])),Math.abs(this.pitches[r]-this.pitches[i]));s=rz(Math.max(l/aR,u/oR),sR,cR)}this.controls.push(o),this.glideSeconds.push(s),r+=iR+s}this.cycleSeconds=r}sample(e,t,n){let r=this.shots,i=0,a=e%this.cycleSeconds;for(;i<r.length-1&&a>=iR+this.glideSeconds[i];)a-=iR+this.glideSeconds[i],i++;let o=r[i];t.set(o.x,o.y,o.z),n.set(o.lookX,o.lookY,o.lookZ);let s=this.glideSeconds[i];if(s<=0||a<=iR)return;let c=(i+1)%r.length,l=r[c],u=this.controls[i],d=oz((a-iR)/s);t.set(sz(o.x,u.x,l.x,d),sz(o.y,u.y,l.y,d),sz(o.z,u.z,l.z,d));let f=this.headings[i]+az(this.headings[c]-this.headings[i])*d,p=iz(this.pitches[i],this.pitches[c],d),m=iz(this.lookDistances[i],this.lookDistances[c],d),h=Math.cos(p)*m;n.set(t.x+Math.sin(f)*h,t.y+Math.sin(p)*m,t.z+Math.cos(f)*h)}static planGlide(e,t,n,r){let i=t.x-e.x,a=t.z-e.z,o=Math.hypot(i,t.y-e.y,a),s=Math.hypot(i,a),c=s>1e-6?-a/s:0,l=s>1e-6?i/s:0,u=Math.min(o,pR),d=Math.min(o*lR,uR),f=Math.max(8,Math.ceil(o/dR)),p=1/0;for(let i of mR)for(let a of fR){let o=(e.x+t.x)/2+c*a*u,s=(e.y+t.y)/2+2*d*i,m=(e.z+t.z)/2+l*a*u,h=0;for(let r=1;r<f;r++){let i=r/f,a=sz(e.x,o,t.x,i),c=sz(e.y,s,t.y,i),l=sz(e.z,m,t.z,i),u=Math.min(Math.hypot(a-e.x,c-e.y,l-e.z),Math.hypot(a-t.x,c-t.y,l-t.z));n(a,c,l,Math.min(dR,u/2))&&h++}if(h<p&&(p=h,r.set(o,s,m)),h===0)return}}},lz=class{camera;target=new H;scratch=new H;orbitCentre=new H;orbitStartAngle=0;orbitLift=0;subjectShift=0;constructor(e,t){this.camera=new pu(tR,e,nR,t)}setAspect(e){this.camera.aspect=e,this.camera.updateProjectionMatrix()}setSubjectShift(e){e!==this.subjectShift&&(this.subjectShift=e,e===0?this.camera.clearViewOffset():this.camera.setViewOffset(1,1,-e,0,1,1))}followTour(e,t){let{position:n}=this.camera,{target:r,scratch:i}=this;this.setSubjectShift(0),e.sample(t,n,r);let a=i.set(r.z-n.z,0,n.x-r.x);a.lengthSq()>1e-6&&n.addScaledVector(a.normalize(),Math.sin(t*.13)*hR),n.y+=Math.sin(t*.09+1.3)*gR,this.camera.lookAt(r)}planOrbit(e,t,n){for(this.orbitCentre.copy(e),this.orbitStartAngle=t,this.orbitLift=0;this.orbitLift<ez&&this.isOrbitBlocked(n);)this.orbitLift+=ER}orbit(e){let t=this.orbitCentre;this.setSubjectShift(wR),this.orbitPosition(e,this.camera.position),this.target.set(t.x,t.y+CR,t.z),this.camera.lookAt(this.target)}isOrbitBlocked(e){let t=this.scratch;for(let n=0;n<tz;n+=nz)if(this.orbitPosition(n,t),e(t.x,t.y,t.z,TR))return!0;return!1}orbitPosition(e,t){let n=this.orbitCentre,r=1-Math.exp(-e/vR),i=this.orbitStartAngle+e*_R,a=iz(yR,bR,r);t.set(n.x+Math.cos(i)*a,n.y+this.orbitLift+iz(xR,SR,r),n.z+Math.sin(i)*a)}frame(e,t){this.camera.fov=t,this.camera.updateProjectionMatrix(),this.camera.position.set(e.x,e.y,e.z),this.target.set(e.lookX,e.lookY,e.lookZ),this.camera.lookAt(this.target)}getShadowFocus(e){e.subVectors(this.target,this.camera.position);let t=e.length();return t>eR&&e.multiplyScalar(eR/t),e.add(this.camera.position)}},uz=class{canvas;uiRoot;settings=new E9;state=new mI;scene=new Ti;renderer;input;blueprint;world;player;checkpoints;stats;fpCamera;body;hud;menu;audio;materials;sky;lighting;markers;levelMeshes;city;cinematic;menuTour;freeCamera=null;activeCamera;firstPersonView=!1;shadowFocus=new H;finishCentre=new H;awaitingLock=!1;lockRefused=!1;fullscreenResume=`off`;debugRun=!1;manualStepping=!1;runAssisted=!1;runIsFresh=!1;simulating=!1;contextLost=!1;hints;bestSplits;frameRequest=0;lastFrameTime=0;accumulator=0;renderAlpha=1;elapsed=0;stateTime=0;framesRendered=0;fpsValue=0;fpsFrames=0;fpsSeconds=0;viewWidth=0;viewHeight=0;pixelRatio=0;resizePending=!1;resizeObserver;disposed=!1;domListeners=new AbortController;subscriptions=[];constructor(e,t){this.canvas=e,this.uiRoot=t;let n=new s_({canvas:e,antialias:!0,powerPreference:`high-performance`});n.outputColorSpace=_t,n.toneMapping=4,n.toneMappingExposure=1,n.shadowMap.enabled=!0,n.shadowMap.type=vw,n.autoClear=!1,n.info.autoReset=!1,this.renderer=n,this.fitRendererToCanvas();let r=this.viewWidth/this.viewHeight;this.input=new gL(e,this.settings),this.materials=dP({anisotropy:n.capabilities.getMaxAnisotropy()}),this.sky=new hT,this.scene.add(this.sky.object),this.lighting=new rT(this.scene,this.sky.sunDirection),Ew(this.scene),this.blueprint=eM(),this.levelMeshes=_w(this.blueprint.parts,this.materials,{name:`level`}),this.city=gD(this.blueprint,this.materials),this.markers=new fI(this.blueprint,this.materials),this.scene.add(this.levelMeshes,this.city,this.markers.group),this.world=C8.fromBlueprint(this.blueprint),this.player=new h9(this.world),this.fpCamera=new m2(r,this.world),this.body=new f8(r,this.world),this.scene.add(this.body.worldGroup),this.cinematic=new lz(r,this.fpCamera.camera.far),this.menuTour=new cz(this.blueprint.cameraShots,this.isObstructed),this.activeCamera=this.cinematic.camera,this.hud=new CS(t),this.menu=new pC(t,this.settings,{onStart:()=>{this.debugRun=!1,this.resetRun(),this.requestPlay()},onResume:()=>this.requestPlay(),onRestartRun:()=>{this.resetRun(),this.requestPlay()},onRestartCheckpoint:()=>{this.respawn(),this.requestPlay()},onQuitToMenu:()=>this.quitToMenu(),onUiSound:e=>{e===`click`&&this.audio.unlock(),this.audio.play(e===`click`?`uiClick`:`uiHover`)}}),this.audio=new mv(this.settings),this.checkpoints=new hC(this.blueprint.checkpoints,this.blueprint.spawn),this.hints=new EI(this.blueprint.hints),this.materials.setEnvironment(this.sky.createEnvironment(n)),this.stats=new hI(this.player.config.fixedDt),this.bestSplits=this.settings.getBestTime()===null?new Map:_I();let i=this.blueprint.finish;this.finishCentre.set((i.minX+i.maxX)/2,i.minY,(i.minZ+i.maxZ)/2),this.subscriptions.push(this.player.onEvent(this.onPlayerEvent),this.state.onChange(this.onStateChange),this.settings.onChange(this.applySettings),this.input.onLockChange(this.onLockChange),this.input.onLockError(this.onLockError),this.input.onFullscreenChange(this.onFullscreenChange),this.input.onCommand(this.onCommand));let a={signal:this.domListeners.signal};window.addEventListener(`blur`,this.onWindowBlur,a),window.addEventListener(`resize`,this.requestResize,a),window.addEventListener(`mousedown`,this.onMouseDown,{...a,capture:!0}),document.addEventListener(`visibilitychange`,this.onVisibilityChange,a),e.addEventListener(`click`,this.onCanvasClick,a),e.addEventListener(`webglcontextlost`,this.onContextLost,a),e.addEventListener(`webglcontextrestored`,this.onContextRestored,a),this.resizeObserver=new ResizeObserver(this.requestResize),this.resizeObserver.observe(e),this.applySettings(this.settings.values),this.resetRun(),this.body.setVisible(!1),this.onStateChange(this.state.current,this.state.current)}prewarm(){this.renderer.compile(this.scene,this.fpCamera.camera),this.renderer.compile(this.body.viewScene,this.body.viewCamera),this.hud.prewarm(),this.audio.prepare(),this.rehearseFirstPersonFrame()}rehearseFirstPersonFrame(){if(!this.state.is(`menu`))return;this.tick(g9());let{yaw:e,pitch:t}=this.input;this.fpCamera.update(0,this.player.state,e,t,1),this.body.update(0,this.player.state,this.fpCamera.camera,e,t,1),this.resetRun()}start(){this.frameRequest!==0||this.disposed||(this.lastFrameTime=performance.now(),this.frameRequest=requestAnimationFrame(this.onFrame))}get hasRendered(){return this.framesRendered>0}get fps(){return this.fpsValue}get drawCalls(){return this.renderer.info.render.calls}get triangles(){return this.renderer.info.render.triangles}get hint(){return this.hints.zone}startWithoutLock(){this.debugRun=!0,this.resetRun(),this.enterPlaying()}teleport(e,t,n,r=0,i=0){this.takeManualControl(),this.placePlayer({x:e,y:t,z:n,yaw:r}),this.input.setLook(r,i)}setLook(e,t){this.runAssisted=!0,this.input.setLook(e,t)}simulate(e,t={}){if(!this.state.is(`playing`))return;this.takeManualControl(),(t.yaw!==void 0||t.pitch!==void 0)&&this.input.setLook(t.yaw??this.input.yaw,t.pitch??this.input.pitch);let n=g9();n.moveX=t.moveX??0,n.moveZ=t.moveZ??0,n.sprint=t.sprint===!0,n.jumpHeld=t.jump===!0,n.slideHeld=t.slide===!0;let r=this.player.config.fixedDt,i=Math.max(0,Math.round(e/r));this.simulating=!0;try{for(let e=0;e<i&&this.state.is(`playing`);e++){let i=e===0;n.jumpPressed=i&&n.jumpHeld,n.slidePressed=i&&n.slideHeld,n.interactPressed=i&&t.interact===!0,n.yaw=this.input.yaw,n.pitch=this.input.pitch,this.tick(n),this.fpCamera.update(r,this.player.state,this.input.yaw,this.input.pitch,1),this.body.update(r,this.player.state,this.fpCamera.camera,this.input.yaw,this.input.pitch,1)}}finally{this.simulating=!1}}setInputSource(e){this.input.setSource(e),e&&(this.runAssisted=!0),this.manualStepping=!1,this.state.is(`playing`)&&this.lockRequired&&!this.input.isLocked&&this.pause()}renderOnce(){this.syncViewport(),this.updateFrame(xL),this.render()}setFreeCamera(e){this.uiRoot.style.display=e?`none`:``,e?(this.freeCamera??=new lz(this.viewWidth/this.viewHeight,this.fpCamera.camera.far),this.freeCamera.frame(e,e.fov??rR)):this.freeCamera=null}dispose(){if(!this.disposed){this.disposed=!0,cancelAnimationFrame(this.frameRequest),this.resizeObserver.disconnect(),this.domListeners.abort();for(let e of this.subscriptions)e();this.subscriptions.length=0,this.input.dispose(),this.menu.dispose(),this.hud.dispose(),this.audio.dispose(),this.uiRoot.style.display=``,this.scene.remove(this.levelMeshes,this.city,this.markers.group,this.body.worldGroup),this.markers.dispose(),this.body.dispose(),this.lighting.dispose(),gw(this.levelMeshes),_D(this.city),this.materials.setEnvironment(null),this.sky.dispose(),this.materials.dispose(),this.renderer.dispose()}}onFrame=e=>{this.frameRequest=requestAnimationFrame(this.onFrame);let t=Math.max(0,(e-this.lastFrameTime)/1e3);this.lastFrameTime=e;let n=rz(t,vL,_L);this.syncViewport(),this.state.is(`playing`)&&this.lockRequired&&!this.input.isLocked&&this.pause(),this.state.is(`playing`)&&!this.manualStepping&&(t>bL||document.hidden?this.accumulator=0:this.advanceSimulation(n)),this.updateFrame(n),this.render(),this.measureFps(t)};advanceSimulation(e){let t=this.player.config.fixedDt;this.accumulator+=e;let n=0;for(;this.accumulator>=t&&n<yL&&this.state.is(`playing`);)this.accumulator-=t,this.tick(this.input.sample(this.player.state)),n++;this.state.is(`playing`)&&(this.accumulator>=t&&(this.accumulator%=t),this.renderAlpha=this.accumulator/t)}tick(e){this.fpCamera.beginTick(this.player.state),this.player.step(e),this.stats.tick(e.moveX!==0||e.moveZ!==0||e.jumpPressed);let t=this.player.state.position,n=this.checkpoints.update(t.x,t.y,t.z);n&&this.reachCheckpoint(n),mC(t.x,t.y,t.z,this.blueprint.finish)?this.finishRun():(t.y<this.blueprint.killY&&(this.respawn(),t=this.player.state.position),this.hints.update(this.player.config.fixedDt,t.x,t.y,t.z))}isObstructed=(e,t,n,r)=>this.world.overlapsBounds(e-r,t-r,n-r,e+r,t+r,n+r);updateFrame(e){this.elapsed+=e,this.stateTime+=e;let t=this.state.current,n=this.player.state,r,i=!1;if(this.freeCamera)r=this.freeCamera.camera,this.freeCamera.getShadowFocus(this.shadowFocus);else if(t===`menu`||t===`finished`)t===`menu`?this.cinematic.followTour(this.menuTour,this.stateTime):this.cinematic.orbit(this.stateTime),r=this.cinematic.camera,this.cinematic.getShadowFocus(this.shadowFocus);else{i=!0;let a=this.input.yaw,o=this.input.pitch,s=t===`playing`&&!this.manualStepping?e:0;this.fpCamera.update(s,n,a,o,this.renderAlpha),this.body.update(s,n,this.fpCamera.camera,a,o,this.renderAlpha),r=this.fpCamera.camera,this.shadowFocus.set(r.position.x-Math.sin(a)*EL,r.position.y,r.position.z-Math.cos(a)*EL)}i!==this.firstPersonView&&(this.firstPersonView=i,this.body.setVisible(i)),this.activeCamera=r,this.lighting.update(this.shadowFocus),this.sky.update(e,r),this.markers.update(e,this.elapsed,r.position);let a=t===`playing`;a&&this.updateHud(),this.audio.update(e,a&&!this.manualStepping?n:null)}updateHud(){let e=this.player.state;this.hud.setTimer(this.stats.time,this.stats.timerRunning),this.hud.setMomentum(e.speed,e.flow),this.hud.setContextAction(e.context),this.hud.setHint(this.hints.shown)}render(){if(this.contextLost)return;let e=this.renderer;e.info.reset(),e.clear(),e.render(this.scene,this.activeCamera),this.firstPersonView&&(e.clearDepth(),e.render(this.body.viewScene,this.body.viewCamera)),this.framesRendered++}measureFps(e){this.fpsFrames++,this.fpsSeconds+=e,this.fpsSeconds<CL||(this.fpsValue=this.fpsFrames/this.fpsSeconds,this.fpsFrames=0,this.fpsSeconds=0)}requestResize=()=>{this.resizePending=!0};displayPixelRatio(){return Math.min(window.devicePixelRatio||1,SL)}syncViewport(){(this.resizePending||this.displayPixelRatio()!==this.pixelRatio)&&this.applyResize()}fitRendererToCanvas(){let e=Math.max(1,this.canvas.clientWidth||window.innerWidth),t=Math.max(1,this.canvas.clientHeight||window.innerHeight),n=this.displayPixelRatio();return e===this.viewWidth&&t===this.viewHeight&&n===this.pixelRatio?!1:(this.viewWidth=e,this.viewHeight=t,this.pixelRatio=n,this.renderer.setPixelRatio(n),this.renderer.setSize(e,t,!1),!0)}applyResize(){if(this.resizePending=!1,!this.fitRendererToCanvas())return;let e=this.viewWidth/this.viewHeight;this.fpCamera.setAspect(e),this.body.setAspect(e),this.cinematic.setAspect(e),this.freeCamera?.setAspect(e)}resetRun(){this.checkpoints.reset(),this.stats.reset(),this.placePlayer(this.blueprint.spawn),this.manualStepping=!1,this.runAssisted=this.debugRun||this.input.hasSource,this.runIsFresh=!0,this.hints.reset(),this.hud.setProgress(0,this.checkpoints.count),this.markers.setProgress(-1)}placePlayer(e){this.player.respawn(e),this.input.setLook(e.yaw,0),this.fpCamera.reset(),this.body.reset(),this.hints.handleRelocation()}respawn(){this.placePlayer(this.checkpoints.respawnPoint),this.stats.addRespawn(),this.hud.flash(`respawn`),this.playCue(`respawn`)}reachCheckpoint(e){let t=this.stats.addSplit(e.id,e.label),n=this.bestSplits.get(e.id);this.hud.showCheckpoint(e.label,eS(t.time),n===void 0?void 0:bI(t.time,n)),this.hud.setProgress(this.checkpoints.index+1,this.checkpoints.count),this.markers.setProgress(this.checkpoints.index),this.playCue(`checkpoint`)}finishRun(){if(!this.state.transition(`finished`))return;let{stats:e,settings:t}=this;e.stop();let n=e.time,r=t.getBestTime(),i=!this.runAssisted,a=i&&t.submitTime(n);a&&(this.bestSplits=new Map(e.splits.map(e=>[e.checkpointId,e.time])),vI(this.bestSplits));let o=this.player.state.position,s=Math.atan2(o.z-this.finishCentre.z,o.x-this.finishCentre.x);this.cinematic.planOrbit(this.finishCentre,s,this.isObstructed),this.input.exitLock(),this.hud.flash(`finish`),this.menu.showFinish({time:n,best:a?n:r,previousBest:r,isNewBest:a,recorded:i,splits:e.splits.map(e=>({label:e.label,time:e.time})),respawns:e.respawns}),this.playCue(`finish`)}get lockRequired(){return!this.debugRun&&!this.input.hasSource}requestPlay(){this.state.is(`playing`)||this.contextLost||(this.audio.unlock(),!this.lockRequired||this.input.isLocked?this.enterPlaying():(this.awaitingLock=!0,this.input.requestLock(),this.fullscreenResume=this.input.enterFullscreen()?`armed`:`off`))}enterPlaying(){this.awaitingLock=!1,this.lockRefused=!1,this.menu.setNotice(null),this.state.transition(`playing`),this.runIsFresh&&(this.runIsFresh=!1,this.playCue(`start`))}pause(){this.state.is(`playing`)&&(this.state.transition(`paused`),this.menu.setNotice(null),this.input.exitLock())}interrupt(){this.state.is(`playing`)&&(this.pause(),this.recaptureAfterFullscreenSwitch())}recaptureAfterFullscreenSwitch(){this.fullscreenResume===`armed`&&this.input.isSwitchingToFullscreen&&(this.input.isAwaitingFullscreen?this.fullscreenResume=`pending`:this.resumeAfterFullscreenSwitch())}resumeAfterFullscreenSwitch(){this.fullscreenResume=`off`,this.input.isFullscreen&&this.retryPlay()}retryPlay(){this.menu.screen!==`controls`&&(this.state.is(`paused`)||this.lockRefused)&&this.requestPlay()}quitToMenu(){this.awaitingLock=!1,this.lockRefused=!1,this.fullscreenResume=`off`,this.debugRun=!1,this.manualStepping=!1,this.stats.stop(),this.menu.setNotice(null),this.input.exitLock(),this.state.transition(`menu`)}takeManualControl(){this.runAssisted=!0,this.debugRun&&(this.manualStepping=!0),this.accumulator=0,this.renderAlpha=1}playCue(e){this.simulating||this.audio.play(e)}onStateChange=(e,t)=>{let n=e===`playing`;this.stateTime=0,e===`paused`&&t===`playing`||n&&t===`paused`||(this.accumulator=0,this.renderAlpha=1),n&&this.updateHud(),this.hud.setVisible(n),this.audio.setPaused(!n),this.input.setGameplayActive(n),this.input.setRunInProgress(n||e===`paused`),e===`menu`?this.menu.show(`main`):e===`paused`?this.menu.show(`pause`):n&&this.menu.show(`none`)};onPlayerEvent=e=>{this.hints.handlePlayerEvent(e),this.fpCamera.handlePlayerEvent(e),this.body.handlePlayerEvent(e),this.simulating||this.audio.handlePlayerEvent(e)};applySettings=e=>{this.fpCamera.setReduceMotion(e.reduceMotion),this.body.setReduceMotion(e.reduceMotion)};onLockChange=e=>{e?this.awaitingLock?this.enterPlaying():this.state.is(`playing`)||this.input.exitLock():this.interrupt()};onFullscreenChange=e=>{e&&this.fullscreenResume===`pending`?this.resumeAfterFullscreenSwitch():e||(this.fullscreenResume=`off`)};onLockError=()=>{this.awaitingLock&&(this.awaitingLock=!1,this.lockRefused=!0,this.state.is(`finished`)&&this.state.transition(`paused`),this.menu.setNotice(wL),this.recaptureAfterFullscreenSwitch())};onCanvasClick=()=>{this.retryPlay()};onMouseDown=e=>{e.button===0&&this.audio.unlock()};onCommand=e=>{let t=this.state.current;e===`respawn`?t===`playing`&&this.respawn():t===`playing`?this.pause():e===`togglePause`&&t===`paused`&&this.menu.screen===`pause`&&this.requestPlay()};onWindowBlur=()=>{this.lockRequired&&this.interrupt()};onVisibilityChange=()=>{document.hidden&&this.pause()};onContextLost=e=>{e.preventDefault(),this.contextLost=!0,this.pause(),this.menu.setNotice(TL)};onContextRestored=()=>{this.input.setRunInProgress(!1),window.location.reload()}};function dz(e){let t=document.querySelector(e);if(!t)throw Error(`UPDRAFT: index.html is missing ${e}`);return t}function fz(){try{let e=document.createElement(`canvas`).getContext(`webgl2`);return e?.getExtension(`WEBGL_lose_context`)?.loseContext(),e!==null}catch{return!1}}function pz(e,t,n){let r=(e,t)=>{let n=document.createElement(`p`);return n.textContent=e,n.style.cssText=t,n},i=document.createElement(`div`);i.style.cssText=`max-width: 34rem;`,i.append(r(e,`margin: 0 0 0.6em; font-size: 1.5rem; font-weight: 600; letter-spacing: 0.04em;`),r(t,`margin: 0 0 1em; line-height: 1.5;`),r(n,`margin: 0; font-size: 0.85rem; line-height: 1.4; color: ${_2(`uiMuted`)}; word-break: break-word;`));let a=document.createElement(`div`);return a.setAttribute(`role`,`alert`),a.style.cssText=`position: absolute; inset: 0; display: grid; place-items: center; padding: 2rem; box-sizing: border-box; background: ${_2(`uiInk`)}; color: ${_2(`uiPaper`)}; font-family: system-ui, sans-serif; pointer-events: auto; user-select: text;`,a.append(i),a}var mz=dz(`#game-canvas`),hz=dz(`#ui-root`),gz=function(e,t){return new URLSearchParams(t).has(i)}(!1,window.location.search)?function(){let i=[],a=null,o=e=>{i.length<n&&i.push(e)};window.addEventListener(`error`,e=>{let t=e.filename?` (${e.filename}:${e.lineno})`:``;o(`${e.message}${t}`)}),window.addEventListener(`unhandledrejection`,e=>{var t;o(`Unhandled rejection: ${(t=e.reason)instanceof Error?t.stack??`${t.name}: ${t.message}`:String(t)}`)});let s=()=>{if(!a)throw Error(`UPDRAFT debug API: the game is not running`);return a},c={get ready(){return a?.hasRendered??!1},errors:i,get game(){return a},snapshot(){let e=s(),{stats:n,checkpoints:r,input:i}=e,a=e.player.state;return{gameState:e.state.current,menuScreen:e.menu.screen,pointerLocked:i.isLocked,time:n.time,timerRunning:n.timerRunning,checkpointIndex:r.index,checkpointCount:r.count,respawns:n.respawns,hint:e.hint?.id??null,fps:e.fps,drawCalls:e.drawCalls,triangles:e.triangles,player:{x:a.position.x,y:a.position.y,z:a.position.z,vx:a.velocity.x,vy:a.velocity.y,vz:a.velocity.z,speed:a.speed,mode:a.mode,grounded:a.grounded,sprinting:a.sprinting,crouching:a.crouching,flow:a.flow,wallSide:a.wallSide,yawDeg:i.yaw*t,pitchDeg:i.pitch*t,context:a.context}}},start(){s().startWithoutLock()},teleport(t,n,r,i=0,a=0){s().teleport(t,n,r,i*e,a*e)},setLook(t,n){s().setLook(t*e,n*e)},simulate(e,t={}){return s().simulate(e,{moveX:t.moveX,moveZ:t.moveZ,sprint:t.sprint,jump:t.jump,slide:t.slide,interact:t.interact,yaw:r(t.yawDeg),pitch:r(t.pitchDeg)}),c.snapshot()},setInputSource(e){s().setInputSource(e)},renderOnce(){s().renderOnce()},freeCamera(e){s().setFreeCamera(e)}};return window.__updraft=c,{attach(e){a=e},reportError:o}}():null,_z=null;try{_z=new uz(mz,hz),gz?.attach(_z),_z.prewarm(),_z.start()}catch(e){console.error(e);let t=e instanceof Error?e.message:String(e);gz?.reportError(`Start-up failed: ${t}`),hz.replaceChildren(fz()?pz(`UPDRAFT could not start`,`Something went wrong while the game was starting. Reloading the page may help.`,t):pz(`UPDRAFT needs WebGL 2`,`This browser or its graphics driver does not provide WebGL 2. Try a current version of Chrome, Edge or Firefox with hardware acceleration switched on.`,t))}