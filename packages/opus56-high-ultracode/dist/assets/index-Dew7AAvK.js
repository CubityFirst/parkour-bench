(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=`attached`,t=1e3,n=1001,r=1002,i=1003,a=1004,o=1005,s=1006,c=1007,l=1008,u=1009,d=1010,f=1011,p=1012,m=1013,h=1014,g=1015,_=1016,v=1017,y=1018,b=1020,x=35902,S=35899,C=1021,w=1022,T=1023,E=1026,D=1027,O=1028,k=1029,A=1030,ee=1031,te=1033,j=33776,M=33777,N=33778,P=33779,ne=35840,F=35841,re=35842,ie=35843,ae=36196,oe=37492,se=37496,ce=37488,le=37489,ue=37490,de=37491,fe=37808,pe=37809,me=37810,he=37811,ge=37812,_e=37813,ve=37814,ye=37815,be=37816,xe=37817,Se=37818,Ce=37819,we=37820,Te=37821,Ee=36492,et=36494,tt=36495,nt=36283,rt=36284,it=36285,at=36286,ot=2300,I=2301,st=2302,ct=2303,lt=2400,L=2401,ut=2402,R=3200,dt=3201,ft=`srgb`,pt=`srgb-linear`,mt=`linear`,ht=`srgb`,gt=7680,_t=35044,vt=35048,yt=2e3;function bt(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function xt(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function St(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function Ct(){let e=St(`canvas`);return e.style.display=`block`,e}var wt={};function Tt(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function Et(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function z(...e){e=Et(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function B(...e){e=Et(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function en(...e){let t=e.join(` `);t in wt||(wt[t]=!0,z(...e))}function tn(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var nn={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},rn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},an=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),on=1234567,sn=Math.PI/180,cn=180/Math.PI;function ln(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(an[e&255]+an[e>>8&255]+an[e>>16&255]+an[e>>24&255]+`-`+an[t&255]+an[t>>8&255]+`-`+an[t>>16&15|64]+an[t>>24&255]+`-`+an[n&63|128]+an[n>>8&255]+`-`+an[n>>16&255]+an[n>>24&255]+an[r&255]+an[r>>8&255]+an[r>>16&255]+an[r>>24&255]).toLowerCase()}function V(e,t,n){return Math.max(t,Math.min(n,e))}function un(e,t){return(e%t+t)%t}function dn(e,t,n){return(1-n)*e+n*t}function fn(e){return 2**Math.floor(Math.log2(e))}function pn(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function mn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=pn(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function hn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=pn(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var gn={DEG2RAD:sn,RAD2DEG:cn,generateUUID:ln,clamp:V,euclideanModulo:un,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:dn,damp:function(e,t,n,r){return dn(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(un(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(on=e);let t=on+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*sn},radToDeg:function(e){return e*cn},isPowerOfTwo:function(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log2(e))},floorPowerOfTwo:fn,setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:z(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:hn,denormalize:mn},H=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=V(this.x,e.x,t.x),this.y=V(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=V(this.x,e,t),this.y=V(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(V(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(V(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},_n=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:z(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(V(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},U=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(yn.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(yn.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=V(this.x,e.x,t.x),this.y=V(this.y,e.y,t.y),this.z=V(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=V(this.x,e,t),this.y=V(this.y,e,t),this.z=V(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(V(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return vn.copy(this).projectOnVector(e),this.sub(vn)}reflect(e){return this.sub(vn.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(V(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},vn=new U,yn=new _n,W=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return en(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(bn.makeScale(e,t)),this}rotate(e){return en(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(bn.makeRotation(-e)),this}translate(e,t){return en(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(bn.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},bn=new W,xn=new W().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Sn=new W().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),Cn=function(){let e={enabled:!0,workingColorSpace:pt,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=wn(e.r),e.g=wn(e.g),e.b=wn(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=Tn(e.r),e.g=Tn(e.g),e.b=Tn(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?mt:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[pt]:{primaries:t,whitePoint:r,transfer:mt,toXYZ:xn,fromXYZ:Sn,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:ft},outputColorSpaceConfig:{drawingBufferColorSpace:ft}},[ft]:{primaries:t,whitePoint:r,transfer:ht,toXYZ:xn,fromXYZ:Sn,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:ft}}}),e}();function wn(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function Tn(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var En,er=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{En===void 0&&(En=St(`canvas`)),En.width=e.width,En.height=e.height;let t=En.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=En}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=St(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=wn(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(wn(t[e]/255)*255):t[e]=wn(t[e]);return{data:t,width:e.width,height:e.height}}return z(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},tr=0,nr=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:tr++}),this.uuid=ln(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(rr(r[t].image)):e.push(rr(r[t]))}else e=rr(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function rr(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?er.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(z(`Texture: Unable to serialize Texture.`),{})}var ir=0,ar=new U,or=class e extends rn{constructor(t=e.DEFAULT_IMAGE,r=e.DEFAULT_MAPPING,i=n,a=n,o=s,c=l,d=T,f=u,p=e.DEFAULT_ANISOTROPY,m=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:ir++}),this.uuid=ln(),this.name=``,this.source=new nr(t),this.mipmaps=[],this.mapping=r,this.channel=0,this.wrapS=i,this.wrapT=a,this.magFilter=o,this.minFilter=c,this.anisotropy=p,this.format=d,this.internalFormat=null,this.type=f,this.offset=new H(0,0),this.repeat=new H(1,1),this.center=new H(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new W,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=m,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(ar).x}get height(){return this.source.getSize(ar).y}get depth(){return this.source.getSize(ar).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){z(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?z(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case t:e.x-=Math.floor(e.x);break;case n:e.x=e.x<0?0:1;break;case r:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case t:e.y-=Math.floor(e.y);break;case n:e.y=e.y<0?0:1;break;case r:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};or.DEFAULT_IMAGE=null,or.DEFAULT_MAPPING=300,or.DEFAULT_ANISOTROPY=1;var sr=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=V(e.w,-1,1);this.w=2*Math.acos(t);let n=Math.sqrt(1-t*t);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=V(this.x,e.x,t.x),this.y=V(this.y,e.y,t.y),this.z=V(this.z,e.z,t.z),this.w=V(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=V(this.x,e,t),this.y=V(this.y,e,t),this.z=V(this.z,e,t),this.w=V(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(V(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},cr=class extends rn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:s,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new sr(0,0,e,t),this.scissorTest=!1,this.viewport=new sr(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new or({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:s,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++){let i=this.textures[r],a=i.images?i.images[0]:i.image;a.width=e,a.height=t,a.depth=n,i.isData3DTexture!==!0&&(i.isArrayTexture=a.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=n),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new nr(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},lr=class extends cr{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},ur=class extends or{constructor(e=null,t=1,r=1,a=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:r,depth:a},this.magFilter=i,this.minFilter=i,this.wrapR=n,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},dr=class extends or{constructor(e=null,t=1,r=1,a=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:r,depth:a},this.magFilter=i,this.minFilter=i,this.wrapR=n,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},G=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/fr.setFromMatrixColumn(e,0).length(),i=1/fr.setFromMatrixColumn(e,1).length(),a=1/fr.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(mr,e,hr)}lookAt(e,t,n){let r=this.elements;return vr.subVectors(e,t),vr.lengthSq()===0&&(vr.z=1),vr.normalize(),gr.crossVectors(n,vr),gr.lengthSq()===0&&(Math.abs(n.z)===1?vr.x+=1e-4:vr.z+=1e-4,vr.normalize(),gr.crossVectors(n,vr)),gr.normalize(),_r.crossVectors(vr,gr),r[0]=gr.x,r[4]=_r.x,r[8]=vr.x,r[1]=gr.y,r[5]=_r.y,r[9]=vr.y,r[2]=gr.z,r[6]=_r.z,r[10]=vr.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],ee=r[10],te=r[14],j=r[3],M=r[7],N=r[11],P=r[15];return i[0]=a*x+o*T+s*k+c*j,i[4]=a*S+o*E+s*A+c*M,i[8]=a*C+o*D+s*ee+c*N,i[12]=a*w+o*O+s*te+c*P,i[1]=l*x+u*T+d*k+f*j,i[5]=l*S+u*E+d*A+f*M,i[9]=l*C+u*D+d*ee+f*N,i[13]=l*w+u*O+d*te+f*P,i[2]=p*x+m*T+h*k+g*j,i[6]=p*S+m*E+h*A+g*M,i[10]=p*C+m*D+h*ee+g*N,i[14]=p*w+m*O+h*te+g*P,i[3]=_*x+v*T+y*k+b*j,i[7]=_*S+v*E+y*A+b*M,i[11]=_*C+v*D+y*ee+b*N,i[15]=_*w+v*O+y*te+b*P,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=fr.set(r[0],r[1],r[2]).length(),o=fr.set(r[4],r[5],r[6]).length(),s=fr.set(r[8],r[9],r[10]).length();i<0&&(a=-a),pr.copy(this);let c=1/a,l=1/o,u=1/s;return pr.elements[0]*=c,pr.elements[1]*=c,pr.elements[2]*=c,pr.elements[4]*=l,pr.elements[5]*=l,pr.elements[6]*=l,pr.elements[8]*=u,pr.elements[9]*=u,pr.elements[10]*=u,t.setFromRotationMatrix(pr),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=yt,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=yt,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},fr=new U,pr=new G,mr=new U(0,0,0),hr=new U(1,1,1),gr=new U,_r=new U,vr=new U,yr=new G,br=new _n,xr=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(V(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-V(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(V(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-V(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(V(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-V(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:z(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return yr.makeRotationFromQuaternion(e),this.setFromRotationMatrix(yr,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return br.setFromEuler(this),this.setFromQuaternion(br,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};xr.DEFAULT_ORDER=`XYZ`;var Sr=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},Cr=0,wr=new U,Tr=new _n,Er=new G,ei=new U,ti=new U,ni=new U,ri=new _n,ii=new U(1,0,0),ai=new U(0,1,0),oi=new U(0,0,1),si={type:`added`},ci={type:`removed`},li={type:`childadded`,child:null},ui={type:`childremoved`,child:null},di=!0,fi=!0,pi=class e extends rn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Cr++}),this.uuid=ln(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new U,n=new xr,r=new _n,i=new U(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new G},normalMatrix:{value:new W}}),this.matrix=new G,this.matrixWorld=new G,this.matrixAutoUpdate=di,this.matrixWorldAutoUpdate=fi,this.matrixWorldNeedsUpdate=!1,this.layers=new Sr,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Tr.setFromAxisAngle(e,t),this.quaternion.multiply(Tr),this}rotateOnWorldAxis(e,t){return Tr.setFromAxisAngle(e,t),this.quaternion.premultiply(Tr),this}rotateX(e){return this.rotateOnAxis(ii,e)}rotateY(e){return this.rotateOnAxis(ai,e)}rotateZ(e){return this.rotateOnAxis(oi,e)}translateOnAxis(e,t){return wr.copy(e).applyQuaternion(this.quaternion),this.position.add(wr.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ii,e)}translateY(e){return this.translateOnAxis(ai,e)}translateZ(e){return this.translateOnAxis(oi,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Er.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?ei.copy(e):ei.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),ti.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Er.lookAt(ti,ei,this.up):Er.lookAt(ei,ti,this.up),this.quaternion.setFromRotationMatrix(Er),r&&(Er.extractRotation(r.matrixWorld),Tr.setFromRotationMatrix(Er),this.quaternion.premultiply(Tr.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(B(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(si),li.child=e,this.dispatchEvent(li),li.child=null):B(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(ci),ui.child=e,this.dispatchEvent(ui),ui.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Er.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Er.multiply(e.parent.matrixWorld)),e.applyMatrix4(Er),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(si),li.child=e,this.dispatchEvent(li),li.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ti,e,ni),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ti,ri,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}return n}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return en(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),di}static set DEFAULT_MATRIX_AUTO_UPDATE(e){en(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),di=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return en(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),fi}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){en(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),fi=e}};pi.DEFAULT_UP=new U(0,1,0);var mi=class extends pi{constructor(){super(),this.isGroup=!0,this.type=`Group`}},hi={type:`move`},gi=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new mi,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new mi,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new U,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new U),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new mi,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new U,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new U,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(hi)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new mi;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},_i={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},vi={h:0,s:0,l:0},yi={h:0,s:0,l:0};function bi(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var K=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=ft){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Cn.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=Cn.workingColorSpace){return this.r=e,this.g=t,this.b=n,Cn.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=Cn.workingColorSpace){if(e=un(e,1),t=V(t,0,1),n=V(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=bi(i,r,e+1/3),this.g=bi(i,r,e),this.b=bi(i,r,e-1/3)}return Cn.colorSpaceToWorking(this,r),this}setStyle(e,t=ft){function n(t){t!==void 0&&parseFloat(t)<1&&z(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:z(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);z(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=ft){let n=_i[e.toLowerCase()];return n===void 0?z(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=wn(e.r),this.g=wn(e.g),this.b=wn(e.b),this}copyLinearToSRGB(e){return this.r=Tn(e.r),this.g=Tn(e.g),this.b=Tn(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=ft){return Cn.workingToColorSpace(xi.copy(this),e),Math.round(V(xi.r*255,0,255))*65536+Math.round(V(xi.g*255,0,255))*256+Math.round(V(xi.b*255,0,255))}getHexString(e=ft){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Cn.workingColorSpace){Cn.workingToColorSpace(xi.copy(this),t);let n=xi.r,r=xi.g,i=xi.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=Cn.workingColorSpace){return Cn.workingToColorSpace(xi.copy(this),t),e.r=xi.r,e.g=xi.g,e.b=xi.b,e}getStyle(e=ft){Cn.workingToColorSpace(xi.copy(this),e);let t=xi.r,n=xi.g,r=xi.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(vi),this.setHSL(vi.h+e,vi.s+t,vi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(vi),e.getHSL(yi),vi.s===0&&(vi.h=yi.h),yi.s===0&&(yi.h=vi.h);let n=dn(vi.h,yi.h,t),r=dn(vi.s,yi.s,t),i=dn(vi.l,yi.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},xi=new K;K.NAMES=_i;var Si=class e{constructor(e,t=25e-5){this.isFogExp2=!0,this.name=``,this.color=new K(e),this.density=t}clone(){return new e(this.color,this.density)}toJSON(){return{type:`FogExp2`,name:this.name,color:this.color.getHex(),density:this.density}}},Ci=class extends pi{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new xr,this.environmentIntensity=1,this.environmentRotation=new xr,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},wi=new U,Ti=new U,Ei=new U,ea=new U,ta=new U,na=new U,ra=new U,ia=new U,aa=new U,oa=new U,sa=new sr,ca=new sr,la=new sr,ua=class e{constructor(e=new U,t=new U,n=new U){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),wi.subVectors(e,t),r.cross(wi);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){wi.subVectors(r,t),Ti.subVectors(n,t),Ei.subVectors(e,t);let a=wi.dot(wi),o=wi.dot(Ti),s=wi.dot(Ei),c=Ti.dot(Ti),l=Ti.dot(Ei),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,ea)!==null&&ea.x>=0&&ea.y>=0&&ea.x+ea.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,ea)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,ea.x),s.addScaledVector(a,ea.y),s.addScaledVector(o,ea.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return sa.setScalar(0),ca.setScalar(0),la.setScalar(0),sa.fromBufferAttribute(e,t),ca.fromBufferAttribute(e,n),la.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(sa,i.x),a.addScaledVector(ca,i.y),a.addScaledVector(la,i.z),a}static isFrontFacing(e,t,n,r){return wi.subVectors(n,t),Ti.subVectors(e,t),wi.cross(Ti).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return wi.subVectors(this.c,this.b),Ti.subVectors(this.a,this.b),wi.cross(Ti).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;ta.subVectors(r,n),na.subVectors(i,n),ia.subVectors(e,n);let s=ta.dot(ia),c=na.dot(ia);if(s<=0&&c<=0)return t.copy(n);aa.subVectors(e,r);let l=ta.dot(aa),u=na.dot(aa);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(ta,a);oa.subVectors(e,i);let f=ta.dot(oa),p=na.dot(oa);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(na,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return ra.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(ra,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(ta,a).addScaledVector(na,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},da=class{constructor(e=new U(1/0,1/0,1/0),t=new U(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(pa.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(pa.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=pa.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,pa):pa.fromBufferAttribute(r,t),pa.applyMatrix4(e.matrixWorld),this.expandByPoint(pa);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),ma.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),ma.copy(e.boundingBox)),ma.applyMatrix4(e.matrixWorld),this.union(ma)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return!e.isEmpty()&&(this.clampPoint(e.center,pa),pa.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(xa),Sa.subVectors(this.max,xa),ha.subVectors(e.a,xa),ga.subVectors(e.b,xa),_a.subVectors(e.c,xa),!Ea(Ta,ha,ga,_a,Sa)))return!1;va.subVectors(ga,ha),ya.subVectors(_a,ga),ba.subVectors(ha,_a);let t=[0,-va.z,va.y,0,-ya.z,ya.y,0,-ba.z,ba.y,va.z,0,-va.x,ya.z,0,-ya.x,ba.z,0,-ba.x,-va.y,va.x,0,-ya.y,ya.x,0,-ba.y,ba.x,0];return Ea(t,ha,ga,_a,Sa)?(Ca.crossVectors(va,ya),t=[Ca.x,Ca.y,Ca.z],Ea(t,ha,ga,_a,Sa)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,pa).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(pa).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(fa[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),fa[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),fa[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),fa[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),fa[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),fa[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),fa[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),fa[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(fa)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},fa=[new U,new U,new U,new U,new U,new U,new U,new U],pa=new U,ma=new da,ha=new U,ga=new U,_a=new U,va=new U,ya=new U,ba=new U,xa=new U,Sa=new U,Ca=new U,wa=new U,Ta=[1,0,0,0,1,0,0,0,1];function Ea(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){wa.fromArray(e,a);let o=i.x*Math.abs(wa.x)+i.y*Math.abs(wa.y)+i.z*Math.abs(wa.z),s=t.dot(wa),c=n.dot(wa),l=r.dot(wa);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var eo=new U,to=new H,no=0,ro=class extends rn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:no++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=_t,this.updateRanges=[],this.gpuType=g,this.version=0,this._normalizationScale=e===void 0?void 0:pn(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)to.fromBufferAttribute(this,t),to.applyMatrix3(e),this.setXY(t,to.x,to.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)eo.fromBufferAttribute(this,t),eo.applyMatrix3(e),this.setXYZ(t,eo.x,eo.y,eo.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)eo.fromBufferAttribute(this,t),eo.applyMatrix4(e),this.setXYZ(t,eo.x,eo.y,eo.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)eo.fromBufferAttribute(this,t),eo.applyNormalMatrix(e),this.setXYZ(t,eo.x,eo.y,eo.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)eo.fromBufferAttribute(this,t),eo.transformDirection(e),this.setXYZ(t,eo.x,eo.y,eo.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?mn(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?hn(e,this.array):Math.round(e*t)}},io=class extends ro{constructor(e,t,n){super(new Uint8Array(e),t,n)}},ao=class extends ro{constructor(e,t,n){super(new Uint16Array(e),t,n)}},oo=class extends ro{constructor(e,t,n){super(new Uint32Array(e),t,n)}},q=class extends ro{constructor(e,t,n){super(new Float32Array(e),t,n)}},so=new da,co=new U,lo=new U,uo=class{constructor(e=new U,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?so.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;co.subVectors(e,this.center);let t=co.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(co,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(lo.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(co.copy(e.center).add(lo)),this.expandByPoint(co.copy(e.center).sub(lo))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},fo=0,po=new G,mo=new pi,ho=new U,go=new da,_o=new da,vo=new U,yo=new U,bo=new U,xo=class e extends rn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:fo++}),this.uuid=ln(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(bt(e)?oo:ao)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new W().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return po.makeRotationFromQuaternion(e),this.applyMatrix4(po),this}rotateX(e){return po.makeRotationX(e),this.applyMatrix4(po),this}rotateY(e){return po.makeRotationY(e),this.applyMatrix4(po),this}rotateZ(e){return po.makeRotationZ(e),this.applyMatrix4(po),this}translate(e,t,n){return po.makeTranslation(e,t,n),this.applyMatrix4(po),this}scale(e,t,n){return po.makeScale(e,t,n),this.applyMatrix4(po),this}lookAt(e){return mo.lookAt(e),mo.updateMatrix(),this.applyMatrix4(mo.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ho).negate(),this.translate(ho.x,ho.y,ho.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new q(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&z(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new da);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)B(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new U(-1/0,-1/0,-1/0),new U(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];go.setFromBufferAttribute(n),this.morphTargetsRelative?(yo.addVectors(this.boundingBox.min,go.min),bo.addVectors(this.boundingBox.max,go.max),this.boundingBox.expandByPoint(yo),this.boundingBox.expandByPoint(bo)):(this.boundingBox.expandByPoint(go.min),this.boundingBox.expandByPoint(go.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&B(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new uo);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)B(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new U,1/0);else if(e){let n=this.boundingSphere.center;if(go.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];_o.setFromBufferAttribute(n),this.morphTargetsRelative?(yo.addVectors(go.min,_o.min),bo.addVectors(go.max,_o.max),go.expandByPoint(yo),go.expandByPoint(bo)):(go.expandByPoint(_o.min),go.expandByPoint(_o.max))}go.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)vo.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(vo));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)vo.fromBufferAttribute(a,t),o&&(ho.fromBufferAttribute(e,t),vo.add(ho)),r=Math.max(r,n.distanceToSquared(vo))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&B(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){B(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new ro(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new U,s[e]=new U;let l=new U,u=new U,d=new U,f=new H,p=new H,m=new H,h=new U,g=new U;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=Math.min(e.count,r+i);t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new U,b=new U,x=new U,S=new U;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),y.lengthSq()===0&&(Math.abs(S.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(S,y).normalize()),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new ro(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new U,i=new U,a=new U,o=new U,s=new U,c=new U,l=new U,u=new U;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)vo.fromBufferAttribute(e,t),vo.normalize(),e.setXYZ(t,vo.x,vo.y,vo.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new ro(a,r,i)}if(this.index===null)return z(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},So=new U,Co=new U,wo=new W,To=class{constructor(e=new U(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=So.subVectors(n,t).cross(Co.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(So),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||wo.getNormalMatrix(e),r=this.coplanarPoint(So).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},Eo=0,es=class extends rn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Eo++}),this.uuid=ln(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new K(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=gt,this.stencilZFail=gt,this.stencilZPass=gt,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){z(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?z(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new K().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new To().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new H().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new H().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},ts=new U,ns=new U,rs=new U,is=new U,as=class{constructor(e=new U,t=new U(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ts)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ts.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ts.copy(this.origin).addScaledVector(this.direction,t),ts.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){ns.copy(e).add(t).multiplyScalar(.5),rs.copy(t).sub(e).normalize(),is.copy(this.origin).sub(ns);let i=e.distanceTo(t)*.5,a=-this.direction.dot(rs),o=is.dot(this.direction),s=-is.dot(rs),c=is.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(ns).addScaledVector(rs,d),f}intersectSphere(e,t){if(e.radius<0)return null;ts.subVectors(e.center,this.origin);let n=ts.dot(this.direction),r=ts.dot(ts)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,ts)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,ee,te,j;if(y>=b&&y>=x?(w=s,D=u,A=p,j=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,ee=_,te=v):(S=l,C=c,T=f,E=d,O=h,k=m,ee=v,te=_)):b>=x?(w=c,D=d,A=m,j=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,ee=v,te=g):(S=s,C=l,T=u,E=f,O=p,k=h,ee=g,te=v)):(w=l,D=f,A=h,j=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,ee=g,te=_):(S=c,C=s,T=d,E=u,O=m,k=p,ee=_,te=g)),w===0)return null;let M=S/w,N=C/w,P=1/w,ne=T-M*D,F=E-N*D,re=O-M*A,ie=k-N*A,ae=ee-M*j,oe=te-N*j,se=ae*ie-oe*re,ce=ne*oe-F*ae,le=re*F-ie*ne;if(r){if(se<0||ce<0||le<0)return null}else if((se<0||ce<0||le<0)&&(se>0||ce>0||le>0))return null;let ue=se+ce+le;if(ue===0)return null;let de=P*(se*D+ce*A+le*j);return(ue>0?de<0:de>0)?null:this.at(de/ue,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},os=class extends es{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new K(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new xr,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},ss=new G,cs=new as,ls=new uo,us=new U,ds=new U,fs=new U,ps=new U,ms=new U,hs=new U,gs=new U,_s=new H,vs=new H,ys=new H,bs=new sr,xs=new sr,Ss=new U,Cs=new U,ws=class extends pi{constructor(e=new xo,t=new os){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){return this.getVertexAttribute(`position`,e,t)}getVertexAttribute(e,t,n){let r=this.geometry,i=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;n.fromBufferAttribute(i,t);let s=this.morphTargetInfluences;if(a&&s){xs.setScalar(0);for(let e=0,r=a.length;e<r;e++){let r=s[e];r!==0&&(bs.fromBufferAttribute(a[e],t),o?xs.addScaledVector(bs,r):xs.addScaledVector(bs.sub(n),r))}n.add(xs)}return n}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),ls.copy(n.boundingSphere),ls.applyMatrix4(i),cs.copy(e.ray).recast(e.near),ls.containsPoint(cs.origin)===!1&&(cs.intersectSphere(ls,us)===null||cs.origin.distanceToSquared(us)>(e.far-e.near)**2)||(ss.copy(i).invert(),cs.copy(e.ray).applyMatrix4(ss),(n.boundingBox===null||cs.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,cs)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=Es(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=Es(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=Es(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=Es(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function Ts(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;Cs.copy(s),Cs.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(Cs);return c<n.near||c>n.far?null:{distance:c,point:Cs.clone(),object:e}}function Es(e,t,n,r,i,a,o,s,c,l){e.getVertexAttribute(`position`,s,ds),e.getVertexAttribute(`position`,c,fs),e.getVertexAttribute(`position`,l,ps);let u=Ts(e,t,n,r,ds,fs,ps,Ss);if(u){let t=new U;ua.getBarycoord(Ss,ds,fs,ps,t),i&&(e.getVertexAttribute(`uv`,s,_s),e.getVertexAttribute(`uv`,c,vs),e.getVertexAttribute(`uv`,l,ys),u.uv=new H().addScaledVector(_s,t.x).addScaledVector(vs,t.y).addScaledVector(ys,t.z)),a&&(e.getVertexAttribute(`uv1`,s,_s),e.getVertexAttribute(`uv1`,c,vs),e.getVertexAttribute(`uv1`,l,ys),u.uv1=new H().addScaledVector(_s,t.x).addScaledVector(vs,t.y).addScaledVector(ys,t.z)),o&&(e.getVertexAttribute(`normal`,s,ms),e.getVertexAttribute(`normal`,c,hs),e.getVertexAttribute(`normal`,l,gs),u.normal=new U().addScaledVector(ms,t.x).addScaledVector(hs,t.y).addScaledVector(gs,t.z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let n={a:s,b:c,c:l,normal:new U,materialIndex:0};ua.getNormal(ds,fs,ps,n.normal),u.face=n,u.barycoord=t}return u}var ec=new sr,tc=new sr,nc=new sr,rc=new sr,ic=new sr,ac=new U,oc=new uo,sc=new G,cc=new as,lc=class extends ws{constructor(t,n){super(t,n),this.isSkinnedMesh=!0,this.type=`SkinnedMesh`,this.bindMode=e,this.bindMatrix=new G,this.bindMatrixInverse=new G,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new da),this.boundingBox.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,ac),this.boundingBox.expandByPoint(ac)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new uo),this.boundingSphere.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,ac),this.boundingSphere.expandByPoint(ac)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}raycast(e,t){let n=this.material,r=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),oc.copy(this.boundingSphere),oc.applyMatrix4(r),e.ray.intersectsSphere(oc)!==!1&&(sc.copy(r).invert(),cc.copy(e.ray).applyMatrix4(sc),this.boundingBox===null||cc.intersectsBox(this.boundingBox)!==!1)&&this._computeIntersections(e,t,cc))}getVertexAttribute(e,t,n){return super.getVertexAttribute(e,t,n),e===`position`?this.applyBoneTransform(t,n):(e===`normal`||e===`tangent`)&&(ic.set(n.x,n.y,n.z,0),this.applyBoneTransform(t,ic),n.x=ic.x,n.y=ic.y,n.z=ic.z),n}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new sr,t=this.geometry.attributes.skinWeight;for(let n=0,r=t.count;n<r;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r===1/0?e.set(1,0,0,0):e.multiplyScalar(r),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===`attached`?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===`detached`?this.bindMatrixInverse.copy(this.bindMatrix).invert():z(`SkinnedMesh: Unrecognized bindMode: `+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,r=this.geometry;tc.fromBufferAttribute(r.attributes.skinIndex,e),nc.fromBufferAttribute(r.attributes.skinWeight,e),t.isVector4?(ec.copy(t),t.set(0,0,0,0)):(ec.set(t.x,t.y,t.z,1),t.set(0,0,0)),ec.applyMatrix4(this.bindMatrix);for(let e=0;e<4;e++){let r=nc.getComponent(e);if(r!==0){let i=tc.getComponent(e);rc.copy(ec).applyMatrix4(n.boneInverses[i]).applyMatrix4(n.bones[i].matrixWorld),t.addScaledVector(rc,r)}}return t.isVector4&&(t.w=ec.w),t.applyMatrix4(this.bindMatrixInverse)}},uc=class extends pi{constructor(){super(),this.isBone=!0,this.type=`Bone`}},dc=class extends or{constructor(e=null,t=1,n=1,r,a,o,s,c,l=i,u=i,d,f){super(null,o,s,c,l,u,r,a,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},fc=new G,pc=new G,mc=class e{constructor(e=[],t=[]){this.uuid=ln(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){z(`Skeleton: Number of inverse bone matrices does not match amount of bones.`),this.boneInverses=[];for(let e=0,t=this.bones.length;e<t;e++)this.boneInverses.push(new G)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let t=new G;this.bones[e]&&t.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(t)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&t.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&(t.parent&&t.parent.isBone?(t.matrix.copy(t.parent.matrixWorld).invert(),t.matrix.multiply(t.matrixWorld)):t.matrix.copy(t.matrixWorld),t.matrix.decompose(t.position,t.quaternion,t.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,r=this.boneTexture;for(let r=0,i=e.length;r<i;r++){let i=e[r]?e[r].matrixWorld:pc;fc.multiplyMatrices(i,t[r]),fc.toArray(n,r*16)}r!==null&&(r.needsUpdate=!0)}clone(){return new e(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new dc(t,e,e,T,g);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let n=this.bones[t];if(n.name===e)return n}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,r=e.bones.length;n<r;n++){let r=e.bones[n],i=t[r];i===void 0&&(z(`Skeleton: No bone found with UUID:`,r),i=new uc),this.bones.push(i),this.boneInverses.push(new G().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:`Skeleton`,generator:`Skeleton.toJSON`},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let r=0,i=t.length;r<i;r++){let i=t[r];e.bones.push(i.uuid);let a=n[r];e.boneInverses.push(a.toArray())}return e}},hc=class extends ro{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},gc=new G,_c=new G,vc=[],yc=new da,bc=new G,xc=new ws,Sc=new uo,Cc=class extends ws{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new hc(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,bc)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new da),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,gc),yc.copy(e.boundingBox).applyMatrix4(gc),this.boundingBox.union(yc)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new uo),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,gc),Sc.copy(e.boundingSphere).applyMatrix4(gc),this.boundingSphere.union(Sc)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(xc.geometry=this.geometry,xc.material=this.material,xc.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Sc.copy(this.boundingSphere),Sc.applyMatrix4(n),e.ray.intersectsSphere(Sc)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,gc),_c.multiplyMatrices(n,gc),xc.matrixWorld=_c,xc.raycast(e,vc);for(let e=0,n=vc.length;e<n;e++){let n=vc[e];n.instanceId=i,n.object=this,t.push(n)}vc.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new hc(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new dc(new Float32Array(r*this.count),r,this.count,O,g));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},wc=new uo,Tc=new H(.5,.5),Ec=new U,el=class{constructor(e=new To,t=new To,n=new To,r=new To,i=new To,a=new To){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=yt,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),wc.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),wc.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(wc)}intersectsSprite(e){return wc.center.set(0,0,0),wc.radius=.7071067811865476+Tc.distanceTo(e.center),wc.applyMatrix4(e.matrixWorld),this.intersectsSphere(wc)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(Ec.x=r.normal.x>0?e.max.x:e.min.x,Ec.y=r.normal.y>0?e.max.y:e.min.y,Ec.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(Ec)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},tl=new G,nl=class e{constructor(){this.coordinateSystem=yt,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];tl.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new el),n[e].setFromProjectionMatrix(tl,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new el),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},rl=class extends or{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},il=class extends or{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},al=class extends or{constructor(e,t,n=h,r,a,o,s=i,c=i,l,u=E,d=1){if(u!==1026&&u!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:d},r,a,o,s,c,u,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new nr(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},ol=class extends al{constructor(e,t=h,n=301,r,a,o=i,s=i,c,l=E){let u={width:e,height:e,depth:1},d=[u,u,u,u,u,u];super(e,e,t,n,r,a,o,s,c,l),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},sl=class extends or{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},cl=class e extends xo{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new q(c,3)),this.setAttribute(`normal`,new q(l,3)),this.setAttribute(`uv`,new q(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new U;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},ll=class e extends xo{constructor(e=1,t=32,n=0,r=Math.PI*2){super(),this.type=`CircleGeometry`,this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:r},t=Math.max(3,t);let i=[],a=[],o=[],s=[],c=new U,l=new H;a.push(0,0,0),o.push(0,0,1),s.push(.5,.5);for(let i=0,u=3;i<=t;i++,u+=3){let d=n+i/t*r;c.x=e*Math.cos(d),c.y=e*Math.sin(d),a.push(c.x,c.y,c.z),o.push(0,0,1),l.x=(a[u]/e+1)/2,l.y=(a[u+1]/e+1)/2,s.push(l.x,l.y)}for(let e=1;e<=t;e++)i.push(e,e+1,0);this.setIndex(i),this.setAttribute(`position`,new q(a,3)),this.setAttribute(`normal`,new q(o,3)),this.setAttribute(`uv`,new q(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.segments,t.thetaStart,t.thetaLength)}},ul=class e extends xo{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new U,_=new U,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new q(u,3)),this.setAttribute(`normal`,new q(d,3)),this.setAttribute(`uv`,new q(f,2));function _(n){let i=p,a=new H,m=new U,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},dl=class e extends xo{constructor(e=[],t=[],n=1,r=0){super(),this.type=`PolyhedronGeometry`,this.parameters={vertices:e,indices:t,radius:n,detail:r};let i=[],a=[];(function(e){let n=new U,r=new U,i=new U;for(let a=0;a<t.length;a+=3)l(t[a+0],n),l(t[a+1],r),l(t[a+2],i),o(n,r,i,e)})(r),function(e){let t=new U;for(let n=0;n<i.length;n+=3)t.x=i[n+0],t.y=i[n+1],t.z=i[n+2],t.normalize().multiplyScalar(e),i[n+0]=t.x,i[n+1]=t.y,i[n+2]=t.z}(n),function(){let e=new U;for(let t=0;t<i.length;t+=3){e.x=i[t+0],e.y=i[t+1],e.z=i[t+2];let n=f(e)/2/Math.PI+.5,r=p(e)/Math.PI+.5;a.push(n,1-r)}u(),s()}(),this.setAttribute(`position`,new q(i,3)),this.setAttribute(`normal`,new q(i.slice(),3)),this.setAttribute(`uv`,new q(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function o(e,t,n,r){let i=r+1,a=[];for(let r=0;r<=i;r++){a[r]=[];let o=e.clone().lerp(n,r/i),s=t.clone().lerp(n,r/i),c=i-r;for(let e=0;e<=c;e++)e===0&&r===i?a[r][e]=o:a[r][e]=o.clone().lerp(s,e/c)}for(let e=0;e<i;e++)for(let t=0;t<2*(i-e)-1;t++){let n=Math.floor(t/2);t%2==0?(c(a[e][n+1]),c(a[e+1][n]),c(a[e][n])):(c(a[e][n+1]),c(a[e+1][n+1]),c(a[e+1][n]))}}function s(){for(let e=0;e<a.length;e+=6){let t=a[e+0],n=a[e+2],r=a[e+4];Math.max(t,n,r)>.9&&Math.min(t,n,r)<.1&&(t<.2&&(a[e+0]+=1),n<.2&&(a[e+2]+=1),r<.2&&(a[e+4]+=1))}}function c(e){i.push(e.x,e.y,e.z)}function l(t,n){let r=t*3;n.x=e[r+0],n.y=e[r+1],n.z=e[r+2]}function u(){let e=new U,t=new U,n=new U,r=new U,o=new H,s=new H,c=new H;for(let l=0,u=0;l<i.length;l+=9,u+=6){e.set(i[l+0],i[l+1],i[l+2]),t.set(i[l+3],i[l+4],i[l+5]),n.set(i[l+6],i[l+7],i[l+8]),o.set(a[u+0],a[u+1]),s.set(a[u+2],a[u+3]),c.set(a[u+4],a[u+5]),r.copy(e).add(t).add(n).divideScalar(3);let p=f(r);d(o,u+0,e,p),d(s,u+2,t,p),d(c,u+4,n,p)}}function d(e,t,n,r){r<0&&e.x===1&&(a[t]=e.x-1),n.x===0&&n.z===0&&(a[t]=r/2/Math.PI+.5)}function f(e){return Math.atan2(e.z,-e.x)}function p(e){return Math.atan2(-e.y,Math.sqrt(e.x*e.x+e.z*e.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.vertices,t.indices,t.radius,t.detail)}},fl=class{constructor(){this.type=`Curve`,this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){z(`Curve: .getPoint() not implemented.`)}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,r=this.getPoint(0),i=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),i+=n.distanceTo(r),t.push(i),r=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),r=0,i=n.length,a;a=t||e*n[i-1];let o=0,s=i-1,c;for(;o<=s;)if(r=Math.floor(o+(s-o)/2),(c=n[r]-a)<0)o=r+1;else if(c>0)s=r-1;else{s=r;break}if(r=s,n[r]===a)return r/(i-1);let l=n[r],u=n[r+1]-l,d=(a-l)/u;return(r+d)/(i-1)}getTangent(e,t){let n=1e-4,r=e-n,i=e+n;r<0&&(r=0),i>1&&(i=1);let a=this.getPoint(r),o=this.getPoint(i),s=t||(a.isVector2?new H:new U);return s.copy(o).sub(a).normalize(),s}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new U,r=[],i=[],a=[],o=new U,s=new G;for(let t=0;t<=e;t++){let n=t/e;r[t]=this.getTangentAt(n,new U)}i[0]=new U,a[0]=new U;let c=Number.MAX_VALUE,l=Math.abs(r[0].x),u=Math.abs(r[0].y),d=Math.abs(r[0].z);l<=c&&(c=l,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(r[0],n).normalize(),i[0].crossVectors(r[0],o),a[0].crossVectors(r[0],i[0]);for(let t=1;t<=e;t++){if(i[t]=i[t-1].clone(),a[t]=a[t-1].clone(),o.crossVectors(r[t-1],r[t]),o.length()>2**-52){o.normalize();let e=Math.acos(V(r[t-1].dot(r[t]),-1,1));i[t].applyMatrix4(s.makeRotationAxis(o,e))}a[t].crossVectors(r[t],i[t])}if(t===!0){let t=Math.acos(V(i[0].dot(i[e]),-1,1));t/=e,r[0].dot(o.crossVectors(i[0],i[e]))>0&&(t=-t);for(let n=1;n<=e;n++)i[n].applyMatrix4(s.makeRotationAxis(r[n],t*n)),a[n].crossVectors(r[n],i[n])}return{tangents:r,normals:i,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:`Curve`,generator:`Curve.toJSON`}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},pl=class extends fl{constructor(e=0,t=0,n=1,r=1,i=0,a=Math.PI*2,o=!1,s=0){super(),this.isEllipseCurve=!0,this.type=`EllipseCurve`,this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=r,this.aStartAngle=i,this.aEndAngle=a,this.aClockwise=o,this.aRotation=s}getPoint(e,t=new H){let n=t,r=Math.PI*2,i=this.aEndAngle-this.aStartAngle,a=Math.abs(i)<2**-52;for(;i<0;)i+=r;for(;i>r;)i-=r;i<2**-52&&(i=a?0:r),this.aClockwise===!0&&!a&&(i===r?i=-r:i-=r);let o=this.aStartAngle+e*i,s=this.aX+this.xRadius*Math.cos(o),c=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let e=Math.cos(this.aRotation),t=Math.sin(this.aRotation),n=s-this.aX,r=c-this.aY;s=n*e-r*t+this.aX,c=n*t+r*e+this.aY}return n.set(s,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},ml=class extends pl{constructor(e,t,n,r,i,a){super(e,t,n,n,r,i,a),this.isArcCurve=!0,this.type=`ArcCurve`}};function hl(){let e=0,t=0,n=0,r=0;function i(i,a,o,s){e=i,t=o,n=-3*i+3*a-2*o-s,r=2*i-2*a+o+s}return{initCatmullRom:function(e,t,n,r,a){i(t,n,a*(n-e),a*(r-t))},initNonuniformCatmullRom:function(e,t,n,r,a,o,s){let c=(t-e)/a-(n-e)/(a+o)+(n-t)/o,l=(n-t)/o-(r-t)/(o+s)+(r-n)/s;c*=o,l*=o,i(t,n,c,l)},calc:function(i){let a=i*i,o=a*i;return e+t*i+n*a+r*o}}}var gl=new U,_l=new U,vl=new hl,yl=new hl,bl=new hl,xl=class extends fl{constructor(e=[],t=!1,n=`centripetal`,r=.5){super(),this.isCatmullRomCurve3=!0,this.type=`CatmullRomCurve3`,this.points=e,this.closed=t,this.curveType=n,this.tension=r}getPoint(e,t=new U){let n=t,r=this.points,i=r.length,a=(i-+!this.closed)*e,o=Math.floor(a),s=a-o,c,l;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/i)+1)*i:s===0&&o===i-1&&(o=i-2,s=1),this.closed||o>0?c=r[(o-1)%i]:(_l.subVectors(r[0],r[1]).add(r[0]),c=_l);let u=r[o%i],d=r[(o+1)%i];if(this.closed||o+2<i?l=r[(o+2)%i]:(gl.subVectors(r[i-1],r[i-2]).add(r[i-1]),l=gl),this.curveType===`centripetal`||this.curveType===`chordal`){let e=this.curveType===`chordal`?.5:.25,t=c.distanceToSquared(u)**+e,n=u.distanceToSquared(d)**+e,r=d.distanceToSquared(l)**+e;n<1e-4&&(n=1),t<1e-4&&(t=n),r<1e-4&&(r=n),vl.initNonuniformCatmullRom(c.x,u.x,d.x,l.x,t,n,r),yl.initNonuniformCatmullRom(c.y,u.y,d.y,l.y,t,n,r),bl.initNonuniformCatmullRom(c.z,u.z,d.z,l.z,t,n,r)}else this.curveType===`catmullrom`&&(vl.initCatmullRom(c.x,u.x,d.x,l.x,this.tension),yl.initCatmullRom(c.y,u.y,d.y,l.y,this.tension),bl.initCatmullRom(c.z,u.z,d.z,l.z,this.tension));return n.set(vl.calc(s),yl.calc(s),bl.calc(s)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new U().fromArray(n))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Sl(e,t,n,r,i){let a=(r-t)*.5,o=(i-n)*.5,s=e*e,c=e*s;return(2*n-2*r+a+o)*c+(-3*n+3*r-2*a-o)*s+a*e+n}function Cl(e,t,n,r){return function(e,t){let n=1-e;return n*n*t}(e,t)+function(e,t){return 2*(1-e)*e*t}(e,n)+function(e,t){return e*e*t}(e,r)}function wl(e,t,n,r,i){return function(e,t){let n=1-e;return n*n*n*t}(e,t)+function(e,t){let n=1-e;return 3*n*n*e*t}(e,n)+function(e,t){return 3*(1-e)*e*e*t}(e,r)+function(e,t){return e*e*e*t}(e,i)}var Tl=class extends fl{constructor(e=new H,t=new H,n=new H,r=new H){super(),this.isCubicBezierCurve=!0,this.type=`CubicBezierCurve`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new H){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(wl(e,r.x,i.x,a.x,o.x),wl(e,r.y,i.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},El=class extends fl{constructor(e=new U,t=new U,n=new U,r=new U){super(),this.isCubicBezierCurve3=!0,this.type=`CubicBezierCurve3`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new U){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(wl(e,r.x,i.x,a.x,o.x),wl(e,r.y,i.y,a.y,o.y),wl(e,r.z,i.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},eu=class extends fl{constructor(e=new H,t=new H){super(),this.isLineCurve=!0,this.type=`LineCurve`,this.v1=e,this.v2=t}getPoint(e,t=new H){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new H){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},tu=class extends fl{constructor(e=new U,t=new U){super(),this.isLineCurve3=!0,this.type=`LineCurve3`,this.v1=e,this.v2=t}getPoint(e,t=new U){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new U){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},nu=class extends fl{constructor(e=new H,t=new H,n=new H){super(),this.isQuadraticBezierCurve=!0,this.type=`QuadraticBezierCurve`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new H){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(Cl(e,r.x,i.x,a.x),Cl(e,r.y,i.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ru=class extends fl{constructor(e=new U,t=new U,n=new U){super(),this.isQuadraticBezierCurve3=!0,this.type=`QuadraticBezierCurve3`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new U){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(Cl(e,r.x,i.x,a.x),Cl(e,r.y,i.y,a.y),Cl(e,r.z,i.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},iu=class extends fl{constructor(e=[]){super(),this.isSplineCurve=!0,this.type=`SplineCurve`,this.points=e}getPoint(e,t=new H){let n=t,r=this.points,i=(r.length-1)*e,a=Math.floor(i),o=i-a,s=r[a===0?a:a-1],c=r[a],l=r[a>r.length-2?r.length-1:a+1],u=r[a>r.length-3?r.length-1:a+2];return n.set(Sl(o,s.x,c.x,l.x,u.x),Sl(o,s.y,c.y,l.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new H().fromArray(n))}return this}},au=Object.freeze({__proto__:null,ArcCurve:ml,CatmullRomCurve3:xl,CubicBezierCurve:Tl,CubicBezierCurve3:El,EllipseCurve:pl,LineCurve:eu,LineCurve3:tu,QuadraticBezierCurve:nu,QuadraticBezierCurve3:ru,SplineCurve:iu}),ou=class extends fl{constructor(){super(),this.type=`CurvePath`,this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?`LineCurve`:`LineCurve3`;this.curves.push(new au[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),r=this.getCurveLengths(),i=0;for(;i<r.length;){if(r[i]>=n){let e=r[i]-n,a=this.curves[i],o=a.getLength(),s=o===0?0:1-e/o;return a.getPointAt(s,t)}i++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,r=this.curves.length;n<r;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let r=0,i=this.curves;r<i.length;r++){let a=i[r],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,s=a.getPoints(o);for(let e=0;e<s.length;e++){let r=s[e];n&&n.equals(r)||(t.push(r),n=r)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(n.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let n=this.curves[t];e.curves.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(new au[n.type]().fromJSON(n))}return this.cacheLengths=null,this}},su=class extends ou{constructor(e){super(),this.type=`Path`,this.currentPoint=new H,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new eu(this.currentPoint.clone(),new H(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,r){let i=new nu(this.currentPoint.clone(),new H(e,t),new H(n,r));return this.curves.push(i),this.currentPoint.set(n,r),this}bezierCurveTo(e,t,n,r,i,a){let o=new Tl(this.currentPoint.clone(),new H(e,t),new H(n,r),new H(i,a));return this.curves.push(o),this.currentPoint.set(i,a),this}splineThru(e){let t=new iu([this.currentPoint.clone()].concat(e));return this.curves.push(t),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,r,i,a){let o=this.currentPoint.x,s=this.currentPoint.y;return this.absarc(e+o,t+s,n,r,i,a),this}absarc(e,t,n,r,i,a){return this.absellipse(e,t,n,n,r,i,a),this}ellipse(e,t,n,r,i,a,o,s){let c=this.currentPoint.x,l=this.currentPoint.y;return this.absellipse(e+c,t+l,n,r,i,a,o,s),this}absellipse(e,t,n,r,i,a,o,s){let c=new pl(e,t,n,r,i,a,o,s);if(this.curves.length>0){let e=c.getPoint(0);e.equals(this.currentPoint)||this.lineTo(e.x,e.y)}this.curves.push(c);let l=c.getPoint(1);return this.currentPoint.copy(l),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},cu=class extends su{constructor(e){super(e),this.uuid=ln(),this.type=`Shape`,this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,r=this.holes.length;n<r;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let n=this.holes[t];e.holes.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(new su().fromJSON(n))}return this}};function lu(e,t,n=2){let r=t&&t.length,i=r?t[0]*n:e.length,a=uu(e,0,i,n,!0),o=[],s,c,l;if(!a||a.next===a.prev)return o;if(r&&(a=_u(e,t,a,n)),e.length>80*n){s=e[0],c=e[1];let t=s,r=c;for(let a=n;a<i;a+=n){let n=e[a],i=e[a+1];n<s&&(s=n),i<c&&(c=i),n>t&&(t=n),i>r&&(r=i)}l=Math.max(t-s,r-c),l=l===0?0:32767/l}return fu(a,o,n,s,c,l,0),o}function uu(e,t,n,r,i){let a;if(i===md(e,t,n,r)>0)for(let i=t;i<n;i+=r)a=dd(i/r|0,e[i],e[i+1],a);else for(let i=n-r;i>=t;i-=r)a=dd(i/r|0,e[i],e[i+1],a);return a&&rd(a,a.next)&&(fd(a),a=a.next),a}function du(e,t){if(!e)return e;t||=e;let n=e,r;do if(r=!1,!n.steiner&&(rd(n,n.next)||nd(n.prev,n,n.next)===0)){if(fd(n),(n=t=n.prev)===n.next)break;r=!0}else n=n.next;while(r||n!==t);return t}function fu(e,t,n,r,i,a,o){if(!e)return;!o&&a&&Su(e,r,i,a);let s=e;for(;e.prev!==e.next;){let c=e.prev,l=e.next;if(a?mu(e,r,i,a):pu(e))t.push(c.i,e.i,l.i),fd(e),e=l.next,s=l.next;else if((e=l)===s){o?o===1?(e=hu(du(e),t),fu(e,t,n,r,i,a,2)):o===2&&gu(e,t,n,r,i,a):fu(du(e),t,n,r,i,a,1);break}}}function pu(e){let t=e.prev,n=e,r=e.next;if(nd(t,n,r)>=0)return!1;let i=t.x,a=n.x,o=r.x,s=t.y,c=n.y,l=r.y,u=Math.min(i,a,o),d=Math.min(s,c,l),f=Math.max(i,a,o),p=Math.max(s,c,l),m=r.next;for(;m!==t;){if(m.x>=u&&m.x<=f&&m.y>=d&&m.y<=p&&ed(i,s,a,c,o,l,m.x,m.y)&&nd(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function mu(e,t,n,r){let i=e.prev,a=e,o=e.next;if(nd(i,a,o)>=0)return!1;let s=i.x,c=a.x,l=o.x,u=i.y,d=a.y,f=o.y,p=Math.min(s,c,l),m=Math.min(u,d,f),h=Math.max(s,c,l),g=Math.max(u,d,f),_=wu(p,m,t,n,r),v=wu(h,g,t,n,r),y=e.prevZ,b=e.nextZ;for(;y&&y.z>=_&&b&&b.z<=v;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&ed(s,u,c,d,l,f,y.x,y.y)&&nd(y.prev,y,y.next)>=0||(y=y.prevZ,b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&ed(s,u,c,d,l,f,b.x,b.y)&&nd(b.prev,b,b.next)>=0))return!1;b=b.nextZ}for(;y&&y.z>=_;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&ed(s,u,c,d,l,f,y.x,y.y)&&nd(y.prev,y,y.next)>=0)return!1;y=y.prevZ}for(;b&&b.z<=v;){if(b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&ed(s,u,c,d,l,f,b.x,b.y)&&nd(b.prev,b,b.next)>=0)return!1;b=b.nextZ}return!0}function hu(e,t){let n=e;do{let r=n.prev,i=n.next.next;!rd(r,i)&&id(r,n,n.next,i)&&cd(r,i)&&cd(i,r)&&(t.push(r.i,n.i,i.i),fd(n),fd(n.next),n=e=i),n=n.next}while(n!==e);return du(n)}function gu(e,t,n,r,i,a){let o=e;do{let e=o.next.next;for(;e!==o.prev;){if(o.i!==e.i&&td(o,e)){let s=ud(o,e);o=du(o,o.next),s=du(s,s.next),fu(o,t,n,r,i,a,0),fu(s,t,n,r,i,a,0);return}e=e.next}o=o.next}while(o!==e)}function _u(e,t,n,r){let i=[];for(let n=0,a=t.length;n<a;n++){let o=uu(e,t[n]*r,n<a-1?t[n+1]*r:e.length,r,!1);o===o.next&&(o.steiner=!0),i.push(Tu(o))}i.sort(vu);for(let e=0;e<i.length;e++)n=yu(i[e],n);return n}function vu(e,t){let n=e.x-t.x;return n===0&&(n=e.y-t.y)===0&&(n=(e.next.y-e.y)/(e.next.x-e.x)-(t.next.y-t.y)/(t.next.x-t.x)),n}function yu(e,t){let n=bu(e,t);if(!n)return t;let r=ud(n,e);return du(r,r.next),du(n,n.next)}function bu(e,t){let n=t,r=e.x,i=e.y,a=-1/0,o;if(rd(e,n))return n;do{if(rd(e,n.next))return n.next;if(i<=n.y&&i>=n.next.y&&n.next.y!==n.y){let e=n.x+(i-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(e<=r&&e>a&&(a=e,o=n.x<n.next.x?n:n.next,e===r))return o}n=n.next}while(n!==t);if(!o)return null;let s=o,c=o.x,l=o.y,u=1/0;n=o;do{if(r>=n.x&&n.x>=c&&r!==n.x&&Eu(i<l?r:a,i,c,l,i<l?a:r,i,n.x,n.y)){let t=Math.abs(i-n.y)/(r-n.x);cd(n,e)&&(t<u||t===u&&(n.x>o.x||n.x===o.x&&xu(o,n)))&&(o=n,u=t)}n=n.next}while(n!==s);return o}function xu(e,t){return nd(e.prev,e,t.prev)<0&&nd(t.next,e,e.next)<0}function Su(e,t,n,r){let i=e;do i.z===0&&(i.z=wu(i.x,i.y,t,n,r)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==e);i.prevZ.nextZ=null,i.prevZ=null,Cu(i)}function Cu(e){let t,n=1;do{let r=e,i;e=null;let a=null;for(t=0;r;){t++;let o=r,s=0;for(let e=0;e<n&&(s++,o=o.nextZ);e++);let c=n;for(;s>0||c>0&&o;)s!==0&&(c===0||!o||r.z<=o.z)?(i=r,r=r.nextZ,s--):(i=o,o=o.nextZ,c--),a?a.nextZ=i:e=i,i.prevZ=a,a=i;r=o}a.nextZ=null,n*=2}while(t>1);return e}function wu(e,t,n,r,i){return e=(e-n)*i|0,t=(t-r)*i|0,e=(e|e<<8)&0xff00ff,e=(e|e<<4)&0xf0f0f0f,e=(e|e<<2)&858993459,e=(e|e<<1)&0x55555555,t=(t|t<<8)&0xff00ff,t=(t|t<<4)&0xf0f0f0f,t=(t|t<<2)&858993459,t=(t|t<<1)&0x55555555,e|t<<1}function Tu(e){let t=e,n=e;do(t.x<n.x||t.x===n.x&&t.y<n.y)&&(n=t),t=t.next;while(t!==e);return n}function Eu(e,t,n,r,i,a,o,s){return(i-o)*(t-s)>=(e-o)*(a-s)&&(e-o)*(r-s)>=(n-o)*(t-s)&&(n-o)*(a-s)>=(i-o)*(r-s)}function ed(e,t,n,r,i,a,o,s){return(e!==o||t!==s)&&Eu(e,t,n,r,i,a,o,s)}function td(e,t){return e.next.i!==t.i&&e.prev.i!==t.i&&!sd(e,t)&&(cd(e,t)&&cd(t,e)&&ld(e,t)&&(nd(e.prev,e,t.prev)||nd(e,t.prev,t))||rd(e,t)&&nd(e.prev,e,e.next)>0&&nd(t.prev,t,t.next)>0)}function nd(e,t,n){return(t.y-e.y)*(n.x-t.x)-(t.x-e.x)*(n.y-t.y)}function rd(e,t){return e.x===t.x&&e.y===t.y}function id(e,t,n,r){let i=od(nd(e,t,n)),a=od(nd(e,t,r)),o=od(nd(n,r,e)),s=od(nd(n,r,t));return!!(i!==a&&o!==s||i===0&&ad(e,n,t)||a===0&&ad(e,r,t)||o===0&&ad(n,e,r)||s===0&&ad(n,t,r))}function ad(e,t,n){return t.x<=Math.max(e.x,n.x)&&t.x>=Math.min(e.x,n.x)&&t.y<=Math.max(e.y,n.y)&&t.y>=Math.min(e.y,n.y)}function od(e){return e>0?1:e<0?-1:0}function sd(e,t){let n=e;do{if(n.i!==e.i&&n.next.i!==e.i&&n.i!==t.i&&n.next.i!==t.i&&id(n,n.next,e,t))return!0;n=n.next}while(n!==e);return!1}function cd(e,t){return nd(e.prev,e,e.next)<0?nd(e,t,e.next)>=0&&nd(e,e.prev,t)>=0:nd(e,t,e.prev)<0||nd(e,e.next,t)<0}function ld(e,t){let n=e,r=!1,i=(e.x+t.x)/2,a=(e.y+t.y)/2;do n.y>a!=n.next.y>a&&n.next.y!==n.y&&i<(n.next.x-n.x)*(a-n.y)/(n.next.y-n.y)+n.x&&(r=!r),n=n.next;while(n!==e);return r}function ud(e,t){let n=pd(e.i,e.x,e.y),r=pd(t.i,t.x,t.y),i=e.next,a=t.prev;return e.next=t,t.prev=e,n.next=i,i.prev=n,r.next=n,n.prev=r,a.next=r,r.prev=a,r}function dd(e,t,n,r){let i=pd(e,t,n);return r?(i.next=r.next,i.prev=r,r.next.prev=i,r.next=i):(i.prev=i,i.next=i),i}function fd(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function pd(e,t,n){return{i:e,x:t,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function md(e,t,n,r){let i=0;for(let a=t,o=n-r;a<n;a+=r)i+=(e[o]-e[a])*(e[a+1]+e[o+1]),o=a;return i}var hd=class{static triangulate(e,t,n=2){return lu(e,t,n)}},gd=class e{static area(e){let t=e.length,n=0;for(let r=t-1,i=0;i<t;r=i++)n+=e[r].x*e[i].y-e[i].x*e[r].y;return n*.5}static isClockWise(t){return e.area(t)<0}static triangulateShape(e,t){let n=[],r=[],i=[];_d(e),vd(n,e);let a=e.length;t.forEach(_d);for(let e=0;e<t.length;e++)r.push(a),a+=t[e].length,vd(n,t[e]);let o=hd.triangulate(n,r);for(let e=0;e<o.length;e+=3)i.push(o.slice(e,e+3));return i}};function _d(e){let t=e.length;t>2&&e[t-1].equals(e[0])&&e.pop()}function vd(e,t){for(let n=0;n<t.length;n++)e.push(t[n].x),e.push(t[n].y)}var yd=class e extends xo{constructor(e=new cu([new H(.5,.5),new H(-.5,.5),new H(-.5,-.5),new H(.5,-.5)]),t={}){super(),this.type=`ExtrudeGeometry`,this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,r=[],i=[];for(let t=0,n=e.length;t<n;t++)a(e[t]);this.setAttribute(`position`,new q(r,3)),this.setAttribute(`uv`,new q(i,2)),this.computeVertexNormals();function a(e){let a=[],o=t.curveSegments===void 0?12:t.curveSegments,s=t.steps===void 0?1:t.steps,c=t.depth===void 0?1:t.depth,l=t.bevelEnabled===void 0||t.bevelEnabled,u=t.bevelThickness===void 0?.2:t.bevelThickness,d=t.bevelSize===void 0?u-.1:t.bevelSize,f=t.bevelOffset===void 0?0:t.bevelOffset,p=t.bevelSegments===void 0?3:t.bevelSegments,m=t.extrudePath,h=t.UVGenerator===void 0?bd:t.UVGenerator,g,_=!1,v,y,b,x;if(m){g=m.getSpacedPoints(s),_=!0,l=!1;let e=m.isCatmullRomCurve3?m.closed:!1;v=m.computeFrenetFrames(s,e),y=new U,b=new U,x=new U}l||(f=d=u=p=0);let S=e.extractPoints(o),C=S.shape,w=S.holes;gd.isClockWise(C)||(C=C.reverse());for(let e=0,t=w.length;e<t;e++){let t=w[e];gd.isClockWise(t)&&(w[e]=t.reverse())}function T(e){let t=e[0];for(let n=1;n<=e.length;n++){let r=n%e.length,i=e[r],a=i.x-t.x,o=i.y-t.y,s=a*a+o*o,c=Math.max(Math.abs(i.x),Math.abs(i.y),Math.abs(t.x),Math.abs(t.y));s<=10000000000000001e-36*c*c?(e.splice(r,1),n--):t=i}}T(C),w.forEach(T);let E=w.length,D=C;for(let e=0;e<E;e++){let t=w[e];C=C.concat(t)}function O(e,t,n){return t||B(`ExtrudeGeometry: vec does not exist`),e.clone().addScaledVector(t,n)}let k=C.length;function A(e,t,n){let r,i,a,o=e.x-t.x,s=e.y-t.y,c=n.x-e.x,l=n.y-e.y,u=o*o+s*s,d=o*l-s*c;if(Math.abs(d)>2**-52){let d=Math.sqrt(u),f=Math.sqrt(c*c+l*l),p=t.x-s/d,m=t.y+o/d,h=n.x-l/f,g=n.y+c/f,_=((h-p)*l-(g-m)*c)/(o*l-s*c);r=p+o*_-e.x,i=m+s*_-e.y;let v=r*r+i*i;if(v<=2)return new H(r,i);a=Math.sqrt(v/2)}else{let e=!1;o>2**-52?c>2**-52&&(e=!0):o<-(2**-52)?c<-(2**-52)&&(e=!0):Math.sign(s)===Math.sign(l)&&(e=!0),e?(r=-s,i=o,a=Math.sqrt(u)):(r=o,i=s,a=Math.sqrt(u/2))}return new H(r/a,i/a)}let ee=[];for(let e=0,t=D.length,n=t-1,r=e+1;e<t;e++,n++,r++)n===t&&(n=0),r===t&&(r=0),ee[e]=A(D[e],D[n],D[r]);let te=[],j,M=ee.concat();for(let e=0,t=E;e<t;e++){let t=w[e];j=[];for(let e=0,n=t.length,r=n-1,i=e+1;e<n;e++,r++,i++)r===n&&(r=0),i===n&&(i=0),j[e]=A(t[e],t[r],t[i]);te.push(j),M=M.concat(j)}let N;if(p===0)N=gd.triangulateShape(D,w);else{let e=[],t=[];for(let n=0;n<p;n++){let r=n/p,i=u*Math.cos(r*Math.PI/2),a=d*Math.sin(r*Math.PI/2)+f;for(let t=0,n=D.length;t<n;t++){let n=O(D[t],ee[t],a);re(n.x,n.y,-i),r===0&&e.push(n)}for(let e=0,n=E;e<n;e++){let n=w[e];j=te[e];let o=[];for(let e=0,t=n.length;e<t;e++){let t=O(n[e],j[e],a);re(t.x,t.y,-i),r===0&&o.push(t)}r===0&&t.push(o)}}N=gd.triangulateShape(e,t)}let P=N.length,ne=d+f;for(let e=0;e<k;e++){let t=l?O(C[e],M[e],ne):C[e];_?(b.copy(v.normals[0]).multiplyScalar(t.x),y.copy(v.binormals[0]).multiplyScalar(t.y),x.copy(g[0]).add(b).add(y),re(x.x,x.y,x.z)):re(t.x,t.y,0)}for(let e=1;e<=s;e++)for(let t=0;t<k;t++){let n=l?O(C[t],M[t],ne):C[t];_?(b.copy(v.normals[e]).multiplyScalar(n.x),y.copy(v.binormals[e]).multiplyScalar(n.y),x.copy(g[e]).add(b).add(y),re(x.x,x.y,x.z)):re(n.x,n.y,c/s*e)}for(let e=p-1;e>=0;e--){let t=e/p,n=u*Math.cos(t*Math.PI/2),r=d*Math.sin(t*Math.PI/2)+f;for(let e=0,t=D.length;e<t;e++){let t=O(D[e],ee[e],r);re(t.x,t.y,c+n)}for(let e=0,t=w.length;e<t;e++){let t=w[e];j=te[e];for(let e=0,i=t.length;e<i;e++){let i=O(t[e],j[e],r);_?re(i.x,i.y+g[s-1].y,g[s-1].x+n):re(i.x,i.y,c+n)}}}(function(){let e=r.length/3;if(l){let e=0,t=k*e;for(let e=0;e<P;e++){let n=N[e];ie(n[2]+t,n[1]+t,n[0]+t)}e=s+p*2,t=k*e;for(let e=0;e<P;e++){let n=N[e];ie(n[0]+t,n[1]+t,n[2]+t)}}else{for(let e=0;e<P;e++){let t=N[e];ie(t[2],t[1],t[0])}for(let e=0;e<P;e++){let t=N[e];ie(t[0]+k*s,t[1]+k*s,t[2]+k*s)}}n.addGroup(e,r.length/3-e,0)})(),function(){let e=r.length/3,t=0;F(D,t),t+=D.length;for(let e=0,n=w.length;e<n;e++){let n=w[e];F(n,t),t+=n.length}n.addGroup(e,r.length/3-e,1)}();function F(e,t){let n=e.length;for(;--n>=0;){let r=n,i=n-1;i<0&&(i=e.length-1);for(let e=0,n=s+p*2;e<n;e++){let n=k*e,a=k*(e+1);ae(t+r+n,t+i+n,t+i+a,t+r+a)}}}function re(e,t,n){a.push(e),a.push(t),a.push(n)}function ie(e,t,i){oe(e),oe(t),oe(i);let a=r.length/3,o=h.generateTopUV(n,r,a-3,a-2,a-1);se(o[0]),se(o[1]),se(o[2])}function ae(e,t,i,a){oe(e),oe(t),oe(a),oe(t),oe(i),oe(a);let o=r.length/3,s=h.generateSideWallUV(n,r,o-6,o-3,o-2,o-1);se(s[0]),se(s[1]),se(s[3]),se(s[1]),se(s[2]),se(s[3])}function oe(e){r.push(a[e*3+0]),r.push(a[e*3+1]),r.push(a[e*3+2])}function se(e){i.push(e.x),i.push(e.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return xd(this.parameters.shapes,this.parameters.options,e)}static fromJSON(t,n){let r=[];for(let e=0,i=t.shapes.length;e<i;e++){let i=n[t.shapes[e]];r.push(i)}let i=t.options.extrudePath;return i!==void 0&&(t.options.extrudePath=new au[i.type]().fromJSON(i)),new e(r,t.options)}},bd={generateTopUV:function(e,t,n,r,i){let a=t[n*3],o=t[n*3+1],s=t[r*3],c=t[r*3+1],l=t[i*3],u=t[i*3+1];return[new H(a,o),new H(s,c),new H(l,u)]},generateSideWallUV:function(e,t,n,r,i,a){let o=t[n*3],s=t[n*3+1],c=t[n*3+2],l=t[r*3],u=t[r*3+1],d=t[r*3+2],f=t[i*3],p=t[i*3+1],m=t[i*3+2],h=t[a*3],g=t[a*3+1],_=t[a*3+2];return Math.abs(s-u)<Math.abs(o-l)?[new H(o,1-c),new H(l,1-d),new H(f,1-m),new H(h,1-_)]:[new H(s,1-c),new H(u,1-d),new H(p,1-m),new H(g,1-_)]}};function xd(e,t,n){if(n.shapes=[],Array.isArray(e))for(let t=0,r=e.length;t<r;t++){let r=e[t];n.shapes.push(r.uuid)}else n.shapes.push(e.uuid);return n.options=Object.assign({},t),t.extrudePath!==void 0&&(n.options.extrudePath=t.extrudePath.toJSON()),n}var Sd=class e extends dl{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,r=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1];super(r,[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type=`IcosahedronGeometry`,this.parameters={radius:e,detail:t}}static fromJSON(t){return new e(t.radius,t.detail)}},Cd=class e extends xo{constructor(e=[new H(0,-.5),new H(.5,0),new H(0,.5)],t=12,n=0,r=Math.PI*2){super(),this.type=`LatheGeometry`,this.parameters={points:e,segments:t,phiStart:n,phiLength:r},t=Math.floor(t),r=V(r,0,Math.PI*2);let i=[],a=[],o=[],s=[],c=[],l=1/t,u=new U,d=new H,f=new U,p=new U,m=new U,h=0,g=0;for(let t=0;t<=e.length-1;t++)switch(t){case 0:h=e[t+1].x-e[t].x,g=e[t+1].y-e[t].y,f.x=+g,f.y=-h,f.z=g*0,m.copy(f),f.normalize(),s.push(f.x,f.y,f.z);break;case e.length-1:m.normalize(),s.push(m.x,m.y,m.z);break;default:h=e[t+1].x-e[t].x,g=e[t+1].y-e[t].y,f.x=+g,f.y=-h,f.z=g*0,p.copy(f),f.x+=m.x,f.y+=m.y,f.z+=m.z,f.normalize(),s.push(f.x,f.y,f.z),m.copy(p)}for(let i=0;i<=t;i++){let f=n+i*l*r,p=Math.sin(f),m=Math.cos(f);for(let n=0;n<=e.length-1;n++){u.x=e[n].x*p,u.y=e[n].y,u.z=e[n].x*m,a.push(u.x,u.y,u.z),d.x=i/t,d.y=n/(e.length-1),o.push(d.x,d.y);let r=s[3*n+0]*p,l=s[3*n+1],f=s[3*n+0]*m;c.push(r,l,f)}}for(let n=0;n<t;n++)for(let t=0;t<e.length-1;t++){let r=t+n*e.length,a=r,o=r+e.length,s=r+e.length+1,c=r+1;i.push(a,o,c),i.push(s,c,o)}this.setIndex(i),this.setAttribute(`position`,new q(a,3)),this.setAttribute(`uv`,new q(o,2)),this.setAttribute(`normal`,new q(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.points,t.segments,t.phiStart,t.phiLength)}},wd=class e extends xo{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new q(p,3)),this.setAttribute(`normal`,new q(m,3)),this.setAttribute(`uv`,new q(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},Td=class e extends xo{constructor(e=new ru(new U(-1,-1,0),new U(-1,1,0),new U(1,1,0)),t=64,n=1,r=8,i=!1){super(),this.type=`TubeGeometry`,this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:r,closed:i};let a=e.computeFrenetFrames(t,i);this.tangents=a.tangents,this.normals=a.normals,this.binormals=a.binormals;let o=new U,s=new U,c=new H,l=new U,u=[],d=[],f=[],p=[];(function(){for(let e=0;e<t;e++)m(e);m(i===!1?t:0),function(){for(let e=0;e<=t;e++)for(let n=0;n<=r;n++)c.x=e/t,c.y=n/r,f.push(c.x,c.y)}(),h()})(),this.setIndex(p),this.setAttribute(`position`,new q(u,3)),this.setAttribute(`normal`,new q(d,3)),this.setAttribute(`uv`,new q(f,2));function m(i){l=e.getPointAt(i/t,l);let c=a.normals[i],f=a.binormals[i];for(let e=0;e<=r;e++){let t=e/r*Math.PI*2,i=Math.sin(t),a=-Math.cos(t);s.x=a*c.x+i*f.x,s.y=a*c.y+i*f.y,s.z=a*c.z+i*f.z,s.normalize(),d.push(s.x,s.y,s.z),o.x=l.x+n*s.x,o.y=l.y+n*s.y,o.z=l.z+n*s.z,u.push(o.x,o.y,o.z)}}function h(){for(let e=1;e<=t;e++)for(let t=1;t<=r;t++){let n=(r+1)*(e-1)+(t-1),i=(r+1)*e+(t-1),a=(r+1)*e+t,o=(r+1)*(e-1)+t;p.push(n,i,o),p.push(i,a,o)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this.tangents=e.tangents,this.normals=e.normals,this.binormals=e.binormals,this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(t){return new e(new au[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};function Ed(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(tf(i))i.isRenderTargetTexture?(z(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(tf(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function ef(e){let t={};for(let n=0;n<e.length;n++){let r=Ed(e[n]);for(let e in r)t[e]=r[e]}return t}function tf(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function nf(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function rf(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:Cn.workingColorSpace}var af={clone:Ed,merge:ef},of=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,sf=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,cf=class extends es{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=of,this.fragmentShader=sf,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Ed(e.uniforms),this.uniformsGroups=nf(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new K().setHex(r.value);break;case`v2`:this.uniforms[n].value=new H().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new U().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new sr().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new W().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new G().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},lf=class extends cf{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},uf=class extends es{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new K(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new K(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new H(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new xr,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},df=class extends es{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=R,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},ff=class extends es{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function pf(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function mf(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var hf=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},gf=class extends hf{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:lt,endingEnd:lt}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case L:i=e,o=2*t-n;break;case ut:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case L:a=e,s=2*n-t;break;case ut:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},_f=class extends hf{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},vf=class extends hf{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},yf=class extends hf{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=Sf(n,t,g,y,r);i[p]=bf(x,o,_,b,m)}return i}};function bf(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function xf(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function Sf(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=bf(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=xf(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var Cf=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=pf(t,this.TimeBufferType),this.values=pf(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:pf(e.times,Array),values:pf(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),mf(e.settings)&&(n.settings={inTangents:pf(e.settings.inTangents,Array),outTangents:pf(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new vf(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new _f(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new gf(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new yf(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ot:t=this.InterpolantFactoryMethodDiscrete;break;case I:t=this.InterpolantFactoryMethodLinear;break;case st:t=this.InterpolantFactoryMethodSmooth;break;case ct:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return z(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ot;case this.InterpolantFactoryMethodLinear:return I;case this.InterpolantFactoryMethodSmooth:return st;case this.InterpolantFactoryMethodBezier:return ct}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;mf(this.settings)&&(wf(this.settings.inTangents,e),wf(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;mf(this.settings)&&(Tf(this.settings.inTangents,e),Tf(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(B(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(B(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){B(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){B(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&xt(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){B(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===st,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,mf(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function wf(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function Tf(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}Cf.prototype.ValueTypeName=``,Cf.prototype.TimeBufferType=Float32Array,Cf.prototype.ValueBufferType=Float32Array,Cf.prototype.DefaultInterpolation=I;var Ef=class extends Cf{constructor(e,t,n){super(e,t,n)}};Ef.prototype.ValueTypeName=`bool`,Ef.prototype.ValueBufferType=Array,Ef.prototype.DefaultInterpolation=ot,Ef.prototype.InterpolantFactoryMethodLinear=void 0,Ef.prototype.InterpolantFactoryMethodSmooth=void 0;var ep=class extends Cf{constructor(e,t,n,r){super(e,t,n,r)}};ep.prototype.ValueTypeName=`color`;var tp=class extends Cf{constructor(e,t,n,r){super(e,t,n,r)}};tp.prototype.ValueTypeName=`number`;var np=class extends hf{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)_n.slerpFlat(i,0,a,c-o,a,c,s);return i}},rp=class extends Cf{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new np(this.times,this.values,this.getValueSize(),e)}};rp.prototype.ValueTypeName=`quaternion`,rp.prototype.InterpolantFactoryMethodSmooth=void 0;var ip=class extends Cf{constructor(e,t,n){super(e,t,n)}};ip.prototype.ValueTypeName=`string`,ip.prototype.ValueBufferType=Array,ip.prototype.DefaultInterpolation=ot,ip.prototype.InterpolantFactoryMethodLinear=void 0,ip.prototype.InterpolantFactoryMethodSmooth=void 0;var ap=class extends Cf{constructor(e,t,n,r){super(e,t,n,r)}};ap.prototype.ValueTypeName=`vector`;var op=class extends pi{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new K(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},sp=class extends op{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(pi.DEFAULT_UP),this.updateMatrix(),this.groundColor=new K(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},cp=new G,lp=new U,up=new U,dp=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new H(512,512),this.mapType=u,this.map=null,this.mapPass=null,this.matrix=new G,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new el,this._frameExtents=new H(1,1),this._viewportCount=1,this._viewports=[new sr(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;lp.setFromMatrixPosition(e.matrixWorld),t.position.copy(lp),up.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(up),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){cp.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(cp,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(cp)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},fp=new U,pp=new _n,mp=new U,hp=class extends pi{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new G,this.projectionMatrix=new G,this.projectionMatrixInverse=new G,this.coordinateSystem=yt,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(fp,pp,mp),mp.x===1&&mp.y===1&&mp.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(fp,pp,mp.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){let r=super.updateWorldMatrix(e,t,n);return this.matrixWorld.decompose(fp,pp,mp),mp.x===1&&mp.y===1&&mp.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(fp,pp,mp.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},gp=new U,_p=new H,vp=new H,yp=class extends hp{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=cn*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(sn*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return cn*2*Math.atan(Math.tan(sn*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){gp.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(gp.x,gp.y).multiplyScalar(-e/gp.z),gp.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(gp.x,gp.y).multiplyScalar(-e/gp.z)}getViewSize(e,t){return this.getViewBounds(e,_p,vp),t.subVectors(vp,_p)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(sn*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},bp=class extends hp{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},xp=class extends dp{constructor(){super(new bp(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Sp=class extends op{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(pi.DEFAULT_UP),this.updateMatrix(),this.target=new pi,this.shadow=new xp}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},Cp=-90,wp=1,Tp=class extends pi{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new yp(Cp,wp,e,t);r.layers=this.layers,this.add(r);let i=new yp(Cp,wp,e,t);i.layers=this.layers,this.add(i);let a=new yp(Cp,wp,e,t);a.layers=this.layers,this.add(a);let o=new yp(Cp,wp,e,t);o.layers=this.layers,this.add(o);let s=new yp(Cp,wp,e,t);s.layers=this.layers,this.add(s);let c=new yp(Cp,wp,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},Ep=class extends yp{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},em=RegExp(`[\\[\\]\\.:\\/]`,`g`),tm=`[^\\[\\]\\.:\\/]`,nm=`((?:WC+[\\/:])*)`.replace(`WC`,tm),rm=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,tm),im=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,tm),am=RegExp(`^`+nm+`([^\\[\\]:\\/]+)?`+rm+im+`$`),om=[`material`,`materials`,`bones`,`map`],sm=[`__proto__`,`constructor`,`prototype`],cm=class{constructor(e,t,n){let r=n||lm.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},lm=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(em,``)}static parseTrackName(e){let t=am.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);om.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){z(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(sm.includes(r)||sm.includes(n.objectIndex)||sm.includes(i)||sm.includes(a)){B(`PropertyBinding: Can not bind to unsafe property for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){B(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){B(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){B(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){B(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){B(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){B(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){B(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){B(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){B(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){B(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(o[a]===void 0){B(`PropertyBinding: Trying to update property index for track: `+this.path+` but it wasn't found.`,t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};lm.Composite=cm,lm.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},lm.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},lm.prototype.GetterByBindingType=[lm.prototype._getValue_direct,lm.prototype._getValue_array,lm.prototype._getValue_arrayElement,lm.prototype._getValue_toArray],lm.prototype.SetterByBindingTypeAndVersioning=[[lm.prototype._setValue_direct,lm.prototype._setValue_direct_setNeedsUpdate,lm.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[lm.prototype._setValue_array,lm.prototype._setValue_array_setNeedsUpdate,lm.prototype._setValue_array_setMatrixWorldNeedsUpdate],[lm.prototype._setValue_arrayElement,lm.prototype._setValue_arrayElement_setNeedsUpdate,lm.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[lm.prototype._setValue_fromArray,lm.prototype._setValue_fromArray_setNeedsUpdate,lm.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}};var um=function(){let e=new ArrayBuffer(4),t=new Float32Array(e),n=new Uint32Array(e),r=new Uint32Array(512),i=new Uint32Array(512);for(let e=0;e<256;++e){let t=e-127;t<-27?(r[e]=0,r[e|256]=32768,i[e]=24,i[e|256]=24):t<-14?(r[e]=1024>>-t-14,r[e|256]=1024>>-t-14|32768,i[e]=-t-1,i[e|256]=-t-1):t<=15?(r[e]=t+15<<10,r[e|256]=t+15<<10|32768,i[e]=13,i[e|256]=13):t<128?(r[e]=31744,r[e|256]=64512,i[e]=24,i[e|256]=24):(r[e]=31744,r[e|256]=64512,i[e]=13,i[e|256]=13)}let a=new Uint32Array(2048),o=new Uint32Array(64),s=new Uint32Array(64);for(let e=1;e<1024;++e){let t=e<<13,n=0;for(;!(t&8388608);)t<<=1,n-=8388608;t&=-8388609,n+=947912704,a[e]=t|n}for(let e=1024;e<2048;++e)a[e]=939524096+(e-1024<<13);for(let e=1;e<31;++e)o[e]=e<<23;o[31]=0x47800000,o[32]=0x80000000;for(let e=33;e<63;++e)o[e]=0x80000000+(e-32<<23);o[63]=0xc7800000;for(let e=1;e<64;++e)e!==32&&(s[e]=1024);return{floatView:t,uint32View:n,baseTable:r,shiftTable:i,mantissaTable:a,exponentTable:o,offsetTable:s}}();function dm(e){Math.abs(e)>65504&&z(`DataUtils.toHalfFloat(): Value out of range.`),e=V(e,-65504,65504),um.floatView[0]=e;let t=um.uint32View[0],n=t>>23&511;return um.baseTable[n]+((t&8388607)>>um.shiftTable[n])}function fm(e){let t=e>>10;return um.uint32View[0]=um.mantissaTable[um.offsetTable[t]+(e&1023)]+um.exponentTable[t],um.floatView[0]}var pm=class{static toHalfFloat(e){return dm(e)}static fromHalfFloat(e){return fm(e)}};function mm(e,t,n,r){let i=hm(r);switch(n){case C:return e*t;case O:case k:return e*t/i.components*i.byteLength;case A:case ee:return e*t*2/i.components*i.byteLength;case w:return e*t*3/i.components*i.byteLength;case T:case te:return e*t*4/i.components*i.byteLength;case j:case M:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case N:case P:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case F:case ie:return Math.max(e,16)*Math.max(t,8)/4;case ne:case re:return Math.max(e,8)*Math.max(t,8)/2;case ae:case oe:case ce:case le:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case se:case ue:case de:case fe:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case pe:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case me:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case he:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case ge:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case _e:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case ve:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case ye:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case be:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case xe:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case Se:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case Ce:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case we:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Te:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case Ee:case et:case tt:return Math.ceil(e/4)*Math.ceil(t/4)*16;case nt:case rt:return Math.ceil(e/4)*Math.ceil(t/4)*8;case it:case at:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function hm(e){switch(e){case u:case d:return{byteLength:1,components:1};case p:case f:case _:return{byteLength:2,components:1};case v:case y:return{byteLength:2,components:4};case h:case m:case g:return{byteLength:4,components:1};case x:case S:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`188`}})),typeof window<`u`&&(window.__THREE__?z(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`188`);function gm(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function _m(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let a=n.array,o=n.updateRanges;if(e.bindBuffer(r,t),o.length===0)e.bufferSubData(r,0,a);else{o.sort(i);let t=0;for(let e=1;e<o.length;e++){let n=o[t],r=o[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,o[t]=r)}o.length=t+1;for(let t=0,n=o.length;t<n;t++){let n=o[t];e.bufferSubData(r,n.start*a.BYTES_PER_ELEMENT,a,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e,t){return e.start-t.start}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}}}var J={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},vm=class extends lr{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new rl(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new cl(5,5,5),i=new cf({name:`CubemapFromEquirect`,uniforms:Ed(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new ws(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=s),new Tp(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},ym=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new Tp(1,10,null),this._boxMesh=new ws(new cl(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let n;return e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=Cm(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Sm(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=e,this.render(t,0,n),t}render(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Cm(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Sm(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function bm(e,t,n){return new vm(e,{minFilter:l,generateMipmaps:t,type:_,colorSpace:pt,depthBuffer:n})}function xm(e,t,n){return new cf({name:e,uniforms:t,vertexShader:J.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function Sm(e){return xm(e+`EquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function Cm(e){return xm(e+`CubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var wm=256,Tm=256,Em=512,eh=class{constructor(e){this._cubeMapGenerator=new ym(e,`BackgroundBlur`),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,n=null){let r=t*9-1,i=(r<0?Math.max(r+1,0):2**r)/64,a=Math.min(Math.max(fn(6/i),16),wm),o=Math.min(2*a,Tm),c=2/o,l=2/a,u=Math.max(Math.sqrt(Math.max(i*i-l*l/3-c*c/6,0)),.25*l);n!==null&&n.width!==a&&(n.dispose(),n=null),n===null&&(n=bm(a,!1,!1),n.texture.minFilter=s);let d=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=th());let f=this._blurMaterial.uniforms;return f.envMap.value=d.texture,f.falloff.value=-.5/(u*u),f.level.value=Math.log2(d.width/o),f.sourceSize.value=o,f.radius.value=a>16?Math.ceil(4*u/c):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,n=e.mapping===301||e.mapping===302?t[0].width||t[0].image.width:t.width/8,r=Math.min(Math.max(fn(n),Tm),Em);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=bm(r,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}};function th(){return xm(`BackgroundBlur`,{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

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
	`)}var Y={common:{diffuse:{value:new K(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new W},alphaMap:{value:null},alphaMapTransform:{value:new W},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new W}},envmap:{envMap:{value:null},envMapRotation:{value:new W},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new W}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new W}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new W},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new W},normalScale:{value:new H(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new W},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new W}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new W}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new W}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new K(0xffffff)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new K(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new W},alphaTest:{value:0},uvTransform:{value:new W}},sprite:{diffuse:{value:new K(0xffffff)},opacity:{value:1},center:{value:new H(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new W},alphaMap:{value:null},alphaMapTransform:{value:new W},alphaTest:{value:0}}},nh={basic:{uniforms:ef([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.fog]),vertexShader:J.meshbasic_vert,fragmentShader:J.meshbasic_frag},lambert:{uniforms:ef([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new K(0)},envMapIntensity:{value:1}}]),vertexShader:J.meshlambert_vert,fragmentShader:J.meshlambert_frag},phong:{uniforms:ef([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new K(0)},specular:{value:new K(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:J.meshphong_vert,fragmentShader:J.meshphong_frag},standard:{uniforms:ef([Y.common,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.roughnessmap,Y.metalnessmap,Y.fog,Y.lights,{emissive:{value:new K(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag},toon:{uniforms:ef([Y.common,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.gradientmap,Y.fog,Y.lights,{emissive:{value:new K(0)}}]),vertexShader:J.meshtoon_vert,fragmentShader:J.meshtoon_frag},matcap:{uniforms:ef([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,{matcap:{value:null}}]),vertexShader:J.meshmatcap_vert,fragmentShader:J.meshmatcap_frag},points:{uniforms:ef([Y.points,Y.fog]),vertexShader:J.points_vert,fragmentShader:J.points_frag},dashed:{uniforms:ef([Y.common,Y.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:J.linedashed_vert,fragmentShader:J.linedashed_frag},depth:{uniforms:ef([Y.common,Y.displacementmap]),vertexShader:J.depth_vert,fragmentShader:J.depth_frag},normal:{uniforms:ef([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,{opacity:{value:1}}]),vertexShader:J.meshnormal_vert,fragmentShader:J.meshnormal_frag},sprite:{uniforms:ef([Y.sprite,Y.fog]),vertexShader:J.sprite_vert,fragmentShader:J.sprite_frag},background:{uniforms:{uvTransform:{value:new W},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:J.background_vert,fragmentShader:J.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new W}},vertexShader:J.backgroundCube_vert,fragmentShader:J.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:J.cube_vert,fragmentShader:J.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:J.equirect_vert,fragmentShader:J.equirect_frag},distance:{uniforms:ef([Y.common,Y.displacementmap,{referencePosition:{value:new U},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:J.distance_vert,fragmentShader:J.distance_frag},shadow:{uniforms:ef([Y.lights,Y.fog,{color:{value:new K(0)},opacity:{value:1}}]),vertexShader:J.shadow_vert,fragmentShader:J.shadow_frag}};nh.physical={uniforms:ef([nh.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new W},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new W},clearcoatNormalScale:{value:new H(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new W},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new W},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new W},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new W},sheen:{value:0},sheenColor:{value:new K(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new W},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new W},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new W},transmissionSamplerSize:{value:new H},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new W},attenuationDistance:{value:0},attenuationColor:{value:new K(0)},specularColor:{value:new K(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new W},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new W},anisotropyVector:{value:new H},anisotropyMap:{value:null},anisotropyMapTransform:{value:new W}}]),vertexShader:J.meshphysical_vert,fragmentShader:J.meshphysical_frag};var rh={r:0,b:0,g:0},ih=new G,ah=new W;ah.set(-1,0,0,0,1,0,0,0,1);function oh(e,t,n,r,i,a){let o=new K(0),s=i===!0?0:1,c,l,u=null,d=0,f=null,p=new WeakMap,m=null;function h(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=n.mapping;n=(r===301||r===302||r===303||r===304)&&e.backgroundBlurriness>0&&n.isPMREMTexture===!1?g(e):t.get(n)}return n}function g(t){let n=t.background,r=p.get(t);r===void 0&&(r={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){r.texture.removeEventListener(`dispose`,r.onTextureDispose),r.texture=null,r.renderTarget.dispose(),r.renderTarget=null}},p.set(t,r));let i=t.backgroundBlurriness;if(r.texture!==n||r.version!==n.pmremVersion||r.blurriness!==i){let t=n.image;if(!(t&&(n.isCubeTexture===!0?t.length===6&&t.includes(void 0)===!1:t.height>0)))return null;m===null&&(m=new eh(e)),r.renderTarget=m.fromTexture(n,i,r.renderTarget),r.texture!==n&&(r.texture!==null&&r.texture.removeEventListener(`dispose`,r.onTextureDispose),n.addEventListener(`dispose`,r.onTextureDispose),r.texture=n),r.version=n.pmremVersion,r.blurriness=i}return r.renderTarget.texture}function _(t,r){t.getRGB(rh,rf(e)),n.buffers.color.setClear(rh.r,rh.g,rh.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,_(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,_(o,s)},render:function(t){let r=!1,i=h(t);i===null?_(o,s):i&&i.isColor&&(_(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=h(n);i&&i.isCubeTexture?(l===void 0&&(l=new ws(new cl(1,1,1),new cf({name:`BackgroundCubeMaterial`,uniforms:Ed(nh.backgroundCube.uniforms),vertexShader:nh.backgroundCube.vertexShader,fragmentShader:nh.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(ih.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(ah),l.material.toneMapped=Cn.getTransfer(i.colorSpace)!==ht,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new ws(new wd(2,2),new cf({name:`BackgroundMaterial`,uniforms:Ed(nh.background.uniforms),vertexShader:nh.background.vertexShader,fragmentShader:nh.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=Cn.getTransfer(i.colorSpace)!==ht,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),p=new WeakMap,m!==null&&(m.dispose(),m=null)}}}function sh(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=u(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,l=s[c];l===void 0&&(l={},s[c]=l);let d=l[i.id];d===void 0&&(d={},l[i.id]=d);let f=d[o];return f===void 0&&(f=u(e.createVertexArray()),d[o]=f),f}function u(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function d(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function f(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function p(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function m(e){h(e,0)}function h(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function g(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function _(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function v(n,r,i,a){p();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}g()}function y(){b(),o=!0,a!==i&&(a=i,s(a.object))}function b(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,r,i,c,u){let p=!1,m=l(n,c,i,r);a!==m&&(a=m,s(a.object)),(p=d(n,c,i,u))&&f(n,c,i,u),u!==null&&t.update(u,e.ELEMENT_ARRAY_BUFFER),(p||o)&&(o=!1,v(n,r,i,c),u!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(u).buffer))},reset:y,resetDefaultState:b,dispose:function(){y();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:p,enableAttribute:m,disableUnusedAttributes:g}}function ch(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function lh(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(z(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&z(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&z(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function uh(e){let t=this,n=null,r=0,i=!1,a=!1,o=new To,s=new W,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var dh=256,fh=3,ph=20,mh=256,hh=16,gh=3,_h=new U,vh=new K,yh=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new ym(e,`PMREM`),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=_h}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(vh));let h=new Tp(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(dh,fn(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?dh:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=bm(e,!1,!1),n=Math.log2(e)-fh;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=bm(t,!0,e)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=bh(),this._integrationMaterial=xh());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/hh);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-gh)a.roughness.value=s,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(mh*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Sh());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._cubeMapGenerator.render(e,0,n),r.envMap.value=e.texture,this._cubeMapGenerator.render(i,0,n)}};function bh(){return xm(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${mh}u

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
	`)}function xh(){return xm(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:hh}},`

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
	`)}function Sh(){return xm(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${ph}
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
	`)}function Ch(e){let t=new WeakMap,n=new WeakMap,r=null;function i(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return o(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new vm(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,c),o(i.texture,n.mapping)}return null}}}return n}function a(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new yh(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||o&&c&&s(c)?(r===null&&(r=new yh(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,l),i.texture):null}}}return t}function o(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function s(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function c(e){let n=e.target;n.removeEventListener(`dispose`,c);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function l(e){let t=e.target;t.removeEventListener(`dispose`,l);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(e,t=!1){return e==null?null:t?a(e):i(e)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function wh(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&en(`WebGLRenderer: `+e+` extension not supported.`),t}}}function Th(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.count-1:n.count,s=new(r.count>=65535?oo:ao)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function Eh(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function eg(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:B(`WebGLInfo: Unknown draw mode:`,r)}}}}function tg(e,t,n){let r=new WeakMap,i=new sr;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),_=new ur(h,p,m,u);_.type=g,_.needsUpdate=!0;let v=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*v;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:_,size:new H(p,m)},r.set(o,d);function y(){_.dispose(),r.delete(o),o.removeEventListener(`dispose`,y)}o.addEventListener(`dispose`,y)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function ng(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var rg={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function ig(e,t,n,r,i,a){let o=new lr(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new xo;u.setAttribute(`position`,new q([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new q([0,2,0,0,2,0],2));let d=new lf({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new ws(u,d),p=new bp(-1,1,1,-1,0,1),m=null,h=null,g=!1,v,y=null,x=[],S=!1,C=performance.now();this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<x.length;n++){let r=x[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){x=e,S=x.length>0&&x[0].isRenderPass===!0;let t=o.width,n=o.height;x.length>0&&s===null&&(s=new lr(t,n,{type:_,depthBuffer:!1,stencilBuffer:!1}),c=new lr(t,n,{type:_,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&x.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new al(t,n),a===!0&&(l.format=D,l.type=b)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<x.length;e++){let i=x[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&x.length===0)return!1;if(y=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return S===!1&&e.setRenderTarget(o),v=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return S},this.end=function(e){e.toneMapping=v,g=!0;let t=performance.now(),n=(t-C)/1e3;C=t;let r=o,i=s;for(let t=0;t<x.length;t++){let a=x[t];a.enabled!==!1&&(a.render(e,i,r,n),a.needsSwap!==!1&&(r=i,i=i===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},Cn.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=rg[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(y),e.render(f,p),y=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var ag=new or,og=new al(1,1),sg=new ol(1),cg=new ur,lg=new dr,ug=new rl,dg=[],fg=[],pg=new Float32Array(16),mg=new Float32Array(9),hg=new Float32Array(4);function gg(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=dg[i];if(a===void 0&&(a=new Float32Array(i),dg[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function _g(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function vg(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function yg(e,t){let n=fg[t];n===void 0&&(n=new Int32Array(t),fg[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function bg(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function xg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(_g(n,t))return;e.uniform2fv(this.addr,t),vg(n,t)}}function Sg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(_g(n,t))return;e.uniform3fv(this.addr,t),vg(n,t)}}function Cg(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(_g(n,t))return;e.uniform4fv(this.addr,t),vg(n,t)}}function wg(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(_g(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),vg(n,t)}else{if(_g(n,r))return;hg.set(r),e.uniformMatrix2fv(this.addr,!1,hg),vg(n,r)}}function Tg(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(_g(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),vg(n,t)}else{if(_g(n,r))return;mg.set(r),e.uniformMatrix3fv(this.addr,!1,mg),vg(n,r)}}function Eg(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(_g(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),vg(n,t)}else{if(_g(n,r))return;pg.set(r),e.uniformMatrix4fv(this.addr,!1,pg),vg(n,r)}}function e_(e,t){let n=this.cache;t=Number(t),n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function t_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(_g(n,t))return;e.uniform2iv(this.addr,t),vg(n,t)}}function n_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(_g(n,t))return;e.uniform3iv(this.addr,t),vg(n,t)}}function r_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(_g(n,t))return;e.uniform4iv(this.addr,t),vg(n,t)}}function i_(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function a_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(_g(n,t))return;e.uniform2uiv(this.addr,t),vg(n,t)}}function o_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(_g(n,t))return;e.uniform3uiv(this.addr,t),vg(n,t)}}function s_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(_g(n,t))return;e.uniform4uiv(this.addr,t),vg(n,t)}}function c_(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function l_(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?c_(og):ag,n.setTexture2D(t||a,i)}function u_(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||lg,i)}function d_(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?c_(sg):ug,n.setTextureCube(t||a,i)}function f_(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||cg,i)}function p_(e){switch(e){case 5126:return bg;case 35664:return xg;case 35665:return Sg;case 35666:return Cg;case 35674:return wg;case 35675:return Tg;case 35676:return Eg;case 5124:case 35670:return e_;case 35667:case 35671:return t_;case 35668:case 35672:return n_;case 35669:case 35673:return r_;case 5125:return i_;case 36294:return a_;case 36295:return o_;case 36296:return s_;case 35678:case 36198:case 36298:case 36306:case 35682:return l_;case 35679:case 36299:case 36307:return u_;case 35680:case 36300:case 36308:case 36293:return d_;case 36289:case 36303:case 36311:case 36292:return f_}}function m_(e,t){e.uniform1fv(this.addr,t)}function h_(e,t){let n=gg(t,this.size,2);e.uniform2fv(this.addr,n)}function g_(e,t){let n=gg(t,this.size,3);e.uniform3fv(this.addr,n)}function __(e,t){let n=gg(t,this.size,4);e.uniform4fv(this.addr,n)}function v_(e,t){let n=gg(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function y_(e,t){let n=gg(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function b_(e,t){let n=gg(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function x_(e,t){e.uniform1iv(this.addr,t)}function S_(e,t){e.uniform2iv(this.addr,t)}function C_(e,t){e.uniform3iv(this.addr,t)}function w_(e,t){e.uniform4iv(this.addr,t)}function T_(e,t){e.uniform1uiv(this.addr,t)}function E_(e,t){e.uniform2uiv(this.addr,t)}function e1(e,t){e.uniform3uiv(this.addr,t)}function t1(e,t){e.uniform4uiv(this.addr,t)}function n1(e,t,n){let r=this.cache,i=t.length,a=yg(n,i),o;_g(r,a)||(e.uniform1iv(this.addr,a),vg(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?c_(og):ag;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function r1(e,t,n){let r=this.cache,i=t.length,a=yg(n,i);_g(r,a)||(e.uniform1iv(this.addr,a),vg(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||lg,a[e])}function i1(e,t,n){let r=this.cache,i=t.length,a=yg(n,i),o;_g(r,a)||(e.uniform1iv(this.addr,a),vg(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?c_(sg):ug;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function a1(e,t,n){let r=this.cache,i=t.length,a=yg(n,i);_g(r,a)||(e.uniform1iv(this.addr,a),vg(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||cg,a[e])}function o1(e){switch(e){case 5126:return m_;case 35664:return h_;case 35665:return g_;case 35666:return __;case 35674:return v_;case 35675:return y_;case 35676:return b_;case 5124:case 35670:return x_;case 35667:case 35671:return S_;case 35668:case 35672:return C_;case 35669:case 35673:return w_;case 5125:return T_;case 36294:return E_;case 36295:return e1;case 36296:return t1;case 35678:case 36198:case 36298:case 36306:case 35682:return n1;case 35679:case 36299:case 36307:return r1;case 35680:case 36300:case 36308:case 36293:return i1;case 36289:case 36303:case 36311:case 36292:return a1}}var s1=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=p_(t.type)}},c1=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=o1(t.type)}},l1=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},u1=/(\w+)(\])?(\[|\.)?/g;function d1(e,t){e.seq.push(t),e.map[t.id]=t}function f1(e,t,n){let r=e.name,i=r.length;for(u1.lastIndex=0;;){let a=u1.exec(r),o=u1.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){d1(n,l===void 0?new s1(s,e,t):new c1(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new l1(s),d1(n,e)),n=e}}}var p1=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);f1(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function m1(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var h1=37297,g1=0;function _1(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var v1=new W;function y1(e){Cn._getMatrix(v1,Cn.workingColorSpace,e);let t=`mat3( ${v1.elements.map(e=>e.toFixed(4))} )`;switch(Cn.getTransfer(e)){case mt:return[t,`LinearTransferOETF`];case ht:return[t,`sRGBTransferOETF`];default:return z(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function b1(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+_1(e.getShaderSource(t),r)}return i}var x1={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},S1=new U;function C1(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function w1(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function T1(e){return e!==``}function E1(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function e0(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var t0=/^[ \t]*#include +<([\w\d./]+)>/gm;function n0(e){return e.replace(t0,r0)}function r0(e,t){let n=J[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return n0(n)}var i0=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function a0(e){return e.replace(i0,o0)}function o0(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function s0(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var c0={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},l0={302:`ENVMAP_MODE_REFRACTION`},u0={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function d0(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return c0[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:l0[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:u0[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(T1).join(`
`),p=C1(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(T1).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(T1).join(`
`)).length>0&&(g+=`
`)):(h=[s0(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(T1).join(`
`),g=[s0(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:J.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=x1[t];return n===void 0?(z(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,J.colorspace_pars_fragment,function(e,t){let n=y1(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(Cn.getLuminanceCoefficients(S1),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${S1.x.toFixed(4)}, ${S1.y.toFixed(4)}, ${S1.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(T1).join(`
`)),o=n0(o),o=E1(o,n),o=e0(o,n),s=n0(s),s=E1(s,n),s=e0(s,n),o=a0(o),s=a0(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=m1(i,i.VERTEX_SHADER,v),x=m1(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=b1(i,b,`vertex`),n=b1(i,x,`fragment`);B(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):z(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new p1(i,m),w=w1(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,h1)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=g1++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var f0=0,p0=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new m0(e),t.set(e,n)),n}},m0=class{constructor(e){this.id=f0++,this.code=e,this.usedTimes=0}};function h0(e,t,n,r,i,a){let o=new Sr,s=new p0,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function h(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&z(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=nh[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let ee=e.getRenderTarget(),te=e.state.buffers.depth.getReversed(),j=m.isInstancedMesh===!0,M=m.isBatchedMesh===!0,N=!!i.map,P=!!i.matcap,ne=!!x,F=ne&&x.isPMREMTexture===!0,re=!!i.aoMap,ie=!!i.lightMap,ae=!!i.bumpMap&&i.wireframe===!1,oe=!!i.normalMap,se=!!i.displacementMap,ce=!!i.emissiveMap,le=!!i.metalnessMap,ue=!!i.roughnessMap,de=i.anisotropy>0,fe=i.clearcoat>0,pe=i.diffuseRoughness>0,me=i.dispersion>0,he=i.retroreflectivity>0,ge=i.iridescence>0,_e=i.sheen>0,ve=i.transmission>0,ye=de&&!!i.anisotropyMap,be=fe&&!!i.clearcoatMap,xe=fe&&!!i.clearcoatNormalMap,Se=fe&&!!i.clearcoatRoughnessMap,Ce=pe&&!!i.diffuseRoughnessMap,we=ge&&!!i.iridescenceMap,Te=ge&&!!i.iridescenceThicknessMap,Ee=_e&&!!i.sheenColorMap,et=_e&&!!i.sheenRoughnessMap,tt=!!i.specularMap,nt=!!i.specularColorMap,rt=!!i.specularIntensityMap,it=ve&&!!i.transmissionMap,at=ve&&!!i.thicknessMap,ot=!!i.gradientMap,I=!!i.alphaMap,st=i.alphaTest>0,ct=!!i.alphaHash,lt=!!i.extensions,L=0;i.toneMapped&&(ee===null||ee.isXRRenderTarget===!0)&&(L=e.toneMapping);let ut=F?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,R={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:M,batchingColor:M&&m._colorsTexture!==null,instancing:j,instancingColor:j&&m.instanceColor!==null,instancingMorph:j&&m.morphTexture!==null,outputColorSpace:ee===null?e.outputColorSpace:ee.isXRRenderTarget===!0?ee.texture.colorSpace:Cn.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:N,matcap:P,envMap:ne,envMapMode:ne&&x.mapping,envMapPMREM:F,envMapMaxLod:F?ut.length-1:null,envMapSize:F?ut[0].width:null,aoMap:re,lightMap:ie,bumpMap:ae,normalMap:oe,displacementMap:se,emissiveMap:ce,normalMapObjectSpace:oe&&i.normalMapType===1,normalMapTangentSpace:oe&&i.normalMapType===0,packedNormalMap:oe&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:le,roughnessMap:ue,anisotropy:de,anisotropyMap:ye,clearcoat:fe,clearcoatMap:be,clearcoatNormalMap:xe,clearcoatRoughnessMap:Se,diffuseRoughness:pe,diffuseRoughnessMap:Ce,dispersion:me,retroreflection:he,iridescence:ge,iridescenceMap:we,iridescenceThicknessMap:Te,sheen:_e,sheenColorMap:Ee,sheenRoughnessMap:et,specularMap:tt,specularColorMap:nt,specularIntensityMap:rt,transmission:ve,transmissionMap:it,thicknessMap:at,gradientMap:ot,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:I,alphaTest:st,alphaHash:ct,combine:i.combine,mapUv:N&&p(i.map.channel),aoMapUv:re&&p(i.aoMap.channel),lightMapUv:ie&&p(i.lightMap.channel),bumpMapUv:ae&&p(i.bumpMap.channel),normalMapUv:oe&&p(i.normalMap.channel),displacementMapUv:se&&p(i.displacementMap.channel),emissiveMapUv:ce&&p(i.emissiveMap.channel),metalnessMapUv:le&&p(i.metalnessMap.channel),roughnessMapUv:ue&&p(i.roughnessMap.channel),anisotropyMapUv:ye&&p(i.anisotropyMap.channel),clearcoatMapUv:be&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:xe&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Se&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Ce&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:we&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Te&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Ee&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:et&&p(i.sheenRoughnessMap.channel),specularMapUv:tt&&p(i.specularMap.channel),specularColorMapUv:nt&&p(i.specularColorMap.channel),specularIntensityMapUv:rt&&p(i.specularIntensityMap.channel),transmissionMapUv:it&&p(i.transmissionMap.channel),thicknessMapUv:at&&p(i.thicknessMap.channel),alphaMapUv:I&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(oe||de),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(N||I),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&oe===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:te,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:L,decodeVideoTexture:N&&i.map.isVideoTexture===!0&&Cn.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:ce&&i.emissiveMap.isVideoTexture===!0&&Cn.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:lt&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(lt&&i.extensions.multiDraw===!0||M)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return R.vertexUv1s=c.has(1),R.vertexUv2s=c.has(2),R.vertexUv3s=c.has(3),c.clear(),R},getProgramCacheKey:function(e){let t=[];if(e.shaderID?t.push(e.shaderID):(t.push(e.customVertexShaderID),t.push(e.customFragmentShaderID)),e.defines!==void 0)for(let n in e.defines)t.push(n),t.push(e.defines[n]);return e.isRawShaderMaterial===!1&&(m(t,e),h(t,e)),t.push(e.customProgramCacheKey),t.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=nh[t];n=af.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new d0(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function g0(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function _0(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function v0(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function y0(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||_0),r.length>1&&r.sort(t||v0),i.length>1&&i.sort(t||v0)}}}function b0(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new y0,e.set(t,[i])):n>=r.length?(i=new y0,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function x0(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new U,color:new K};break;case`SpotLight`:n={position:new U,direction:new U,color:new K,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new U,color:new K,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new U,skyColor:new K,groundColor:new K};break;case`RectAreaLight`:n={color:new K,position:new U,halfWidth:new U,halfHeight:new U}}return e[t.id]=n,n}}}function S0(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new H};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new H,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var C0=0;function w0(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function T0(e){let t=new x0,n=S0(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new U,a=new G,o=new G;return{setup:function(i){let a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0;i.sort(w0);for(let e=0,x=i.length;e<x;e++){let x=i[e],S=x.color,C=x.intensity,w=x.distance,T=null;if(x.shadow&&x.shadow.map&&(T=x.shadow.map.texture.format===1030?x.shadow.map.texture:x.shadow.map.depthTexture||x.shadow.map.texture),x.isAmbientLight)a+=S.r*C,o+=S.g*C,s+=S.b*C;else if(x.isSunLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(x.isDirectionalLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=x.shadow.matrix,g++}r.directional[d]=e,d++}else if(x.isSpotLight){let e=t.get(x);e.position.setFromMatrixPosition(x.matrixWorld),e.color.copy(S).multiplyScalar(C),e.distance=w,e.coneCos=Math.cos(x.angle),e.penumbraCos=Math.cos(x.angle*(1-x.penumbra)),e.decay=x.decay,r.spot[p]=e;let i=x.shadow;if(x.map&&(r.spotLightMap[y]=x.map,y++,i.updateMatrices(x),x.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,x.castShadow){let e=n.get(x);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(x.isRectAreaLight){let e=t.get(x);e.color.copy(S).multiplyScalar(C),e.halfWidth.set(x.width*.5,0,0),e.halfHeight.set(0,x.height*.5,0),r.rectArea[m]=e,m++}else if(x.isPointLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),e.distance=x.distance,e.decay=x.decay,x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=x.shadow.matrix,_++}r.point[f]=e,f++}else if(x.isHemisphereLight){let e=t.get(x);e.skyColor.copy(x.color).multiplyScalar(C),e.groundColor.copy(x.groundColor).multiplyScalar(C),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Y.LTC_FLOAT_1,r.rectAreaLTC2=Y.LTC_FLOAT_2):(r.rectAreaLTC1=Y.LTC_HALF_1,r.rectAreaLTC2=Y.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let x=r.hash;(x.sunLength!==c||x.directionalLength!==d||x.pointLength!==f||x.spotLength!==p||x.rectAreaLength!==m||x.hemiLength!==h||x.numSunShadows!==l||x.numDirectionalShadows!==g||x.numPointShadows!==_||x.numSpotShadows!==v||x.numSpotMaps!==y)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,x.sunLength=c,x.directionalLength=d,x.pointLength=f,x.spotLength=p,x.rectAreaLength=m,x.hemiLength=h,x.numSunShadows=l,x.numDirectionalShadows=g,x.numPointShadows=_,x.numSpotShadows=v,x.numSpotMaps=y,r.version=C0++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function E0(e){let t=new T0(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function ev(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new E0(e),t.set(n,[a])):r>=i.length?(a=new E0(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var tv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,nv=`uniform sampler2D shadow_pass;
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
}`,rv=[new U(1,0,0),new U(-1,0,0),new U(0,1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1)],iv=[new U(0,-1,0),new U(0,-1,0),new U(0,0,1),new U(0,0,-1),new U(0,-1,0),new U(0,-1,0)],av=new G,ov=new U,sv=new U;function cv(e,t,n){let r=new el,a=new H,o=new H,c=new sr,l=new df,u=new ff,d={},f=n.maxTextureSize,p={0:1,1:0,2:2},m=new cf({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new H},radius:{value:4}},vertexShader:tv,fragmentShader:nv}),v=m.clone();v.defines.HORIZONTAL_PASS=1;let y=new xo;y.setAttribute(`position`,new ro(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let b=new ws(y,m),x=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let S=this.type;this.render=function(t,n,l){if(x.enabled===!1||x.autoUpdate===!1&&x.needsUpdate===!1||t.length===0)return;this.type===2&&(z(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let u=e.getRenderTarget(),d=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),m=e.state;m.setBlending(0),m.buffers.depth.getReversed()===!0?m.buffers.color.setClear(0,0,0,0):m.buffers.color.setClear(1,1,1,1),m.buffers.depth.setTest(!0),m.setScissorTest(!1);let v=S!==this.type;v&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let u=0,d=t.length;u<d;u++){let d=t[u],p=d.shadow;if(p===void 0){z(`WebGLShadowMap:`,d,`has no shadow.`);continue}if(p.autoUpdate===!1&&p.needsUpdate===!1)continue;a.copy(p.mapSize);let y=p.getFrameExtents();a.multiply(y),o.copy(p.mapSize),(a.x>f||a.y>f)&&(a.x>f&&(o.x=Math.floor(f/y.x),a.x=o.x*y.x,p.mapSize.x=o.x),a.y>f&&(o.y=Math.floor(f/y.y),a.y=o.y*y.y,p.mapSize.y=o.y));let b=e.state.buffers.depth.getReversed();if(p.camera._reversedDepth=b,p.map===null||v===!0){if(p.map!==null&&(p.map.depthTexture!==null&&(p.map.depthTexture.dispose(),p.map.depthTexture=null),p.map.dispose()),this.type===3){if(d.isPointLight){z(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}p.map=new lr(a.x,a.y,{format:A,type:_,minFilter:s,magFilter:s,generateMipmaps:!1}),p.map.texture.name=d.name+`.shadowMap`,p.map.depthTexture=new al(a.x,a.y,g),p.map.depthTexture.name=d.name+`.shadowMapDepth`,p.map.depthTexture.format=E,p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=i,p.map.depthTexture.magFilter=i}else d.isPointLight?(p.map=new vm(a.x),p.map.depthTexture=new ol(a.x,h)):(p.map=new lr(a.x,a.y),p.map.depthTexture=new al(a.x,a.y,h)),p.map.depthTexture.name=d.name+`.shadowMap`,p.map.depthTexture.format=E,this.type===1?(p.map.depthTexture.compareFunction=b?518:515,p.map.depthTexture.minFilter=s,p.map.depthTexture.magFilter=s):(p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=i,p.map.depthTexture.magFilter=i);p.camera.updateProjectionMatrix()}p.map.isWebGLCubeRenderTarget!==!0&&(p.map.width!==a.x||p.map.height!==a.y)&&p.map.setSize(a.x,a.y);let x=p.map.isWebGLCubeRenderTarget?6:p.getViewportCount();d.isPointLight!==!0&&p.updateMatrices(d,l);let S=p.camera.layers.mask&0xfffffffe?p.camera.layers:l.layers;for(let t=0;t<x;t++){let i=p.getCamera(t);if(d.isPointLight){let e=p.camera,n=p.matrix,r=d.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),ov.setFromMatrixPosition(d.matrixWorld),e.position.copy(ov),sv.copy(e.position),sv.add(rv[t]),e.up.copy(iv[t]),e.lookAt(sv),e.updateMatrixWorld(),n.makeTranslation(-ov.x,-ov.y,-ov.z),av.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),p._frustum.setFromProjectionMatrix(av,e.coordinateSystem,e.reversedDepth)}if(p.map.isWebGLCubeRenderTarget)e.setRenderTarget(p.map,t),e.clear();else{t===0&&(e.setRenderTarget(p.map),e.clear());let n=p.getViewport(t);c.set(o.x*n.x,o.y*n.y,o.x*n.z,o.y*n.w),m.viewport(c)}r=p.getFrustum(t),T(n,l,i,d,S,this.type)}p.isPointLightShadow!==!0&&this.type===3&&C(p,l),p.needsUpdate=!1}S=this.type,x.needsUpdate=!1,e.setRenderTarget(u,d,p)};function C(n,r){let i=t.update(b);m.defines.VSM_SAMPLES!==n.blurSamples&&(m.defines.VSM_SAMPLES=n.blurSamples,v.defines.VSM_SAMPLES=n.blurSamples,m.needsUpdate=!0,v.needsUpdate=!0),n.mapPass===null?n.mapPass=new lr(a.x,a.y,{format:A,type:_}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),m.uniforms.shadow_pass.value=n.map.depthTexture,m.uniforms.resolution.value.set(n.map.width,n.map.height),m.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,i,m,b,null),v.uniforms.shadow_pass.value=n.mapPass.texture,v.uniforms.resolution.value.set(n.map.width,n.map.height),v.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,i,v,b,null)}function w(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?u:l,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=d[e];r===void 0&&(r={},d[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,D)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?p[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function T(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=w(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=w(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)T(l[e],i,a,o,s,c)}function D(e){e.target.removeEventListener(`dispose`,D);for(let t in d){let n=d[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function lv(e,t){let n=new function(){let t=!1,n=new sr,r=null,i=new sr(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?ae(e.DEPTH_TEST):oe(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=nn[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?ae(e.STENCIL_TEST):oe(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new K(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,ee=0,te=e.getParameter(e.VERSION);te.indexOf(`WebGL`)===-1?te.indexOf(`OpenGL ES`)!==-1&&(ee=parseFloat(/^OpenGL ES (\d)/.exec(te)[1]),A=ee>=2):(ee=parseFloat(/^WebGL (\d)/.exec(te)[1]),A=ee>=1);let j=null,M={},N=e.getParameter(e.SCISSOR_BOX),P=e.getParameter(e.VIEWPORT),ne=new sr().fromArray(N),F=new sr().fromArray(P);function re(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ie={};ie[e.TEXTURE_2D]=re(e.TEXTURE_2D,e.TEXTURE_2D,1),ie[e.TEXTURE_CUBE_MAP]=re(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ie[e.TEXTURE_2D_ARRAY]=re(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ie[e.TEXTURE_3D]=re(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),ae(e.DEPTH_TEST),r.setFunc(3),ue(!1),de(1),ae(e.CULL_FACE),le(0);function ae(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function oe(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let se={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};se[103]=e.MIN,se[104]=e.MAX;let ce={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function le(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(oe(e.BLEND),p=!1);else if(p===!1&&(ae(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:B(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:B(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:B(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:B(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(se[n],se[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(ce[r],ce[i],ce[o],ce[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function ue(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function de(t){t===0?oe(e.CULL_FACE):(ae(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function fe(t,n,i){t?(ae(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):oe(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:ae,disable:oe,bindFramebuffer:function(t,n){return t===e.FRAMEBUFFER?l[e.DRAW_FRAMEBUFFER]===n&&l[e.READ_FRAMEBUFFER]===n?!1:(e.bindFramebuffer(e.FRAMEBUFFER,n),l[e.DRAW_FRAMEBUFFER]=n,l[e.READ_FRAMEBUFFER]=n,!0):l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,!0)},getBoundFramebuffer:function(t){return t===e.FRAMEBUFFER&&(t=e.DRAW_FRAMEBUFFER),l[t]||null},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:le,setMaterial:function(t,a){t.side===2?oe(e.CULL_FACE):ae(e.CULL_FACE);let o=t.side===1;a&&(o=!o),ue(o),t.blending===1&&t.transparent===!1?le(0):le(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),fe(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?ae(e.SAMPLE_ALPHA_TO_COVERAGE):oe(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:ue,setCullFace:de,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:fe,setScissorTest:function(t){t?ae(e.SCISSOR_TEST):oe(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),j!==t&&(e.activeTexture(t),j=t)},bindTexture:function(t,n,r){r===void 0&&(r=j===null?e.TEXTURE0+k-1:j);let i=M[r];i===void 0&&(i={type:void 0,texture:void 0},M[r]=i),(i.type!==t||i.texture!==n)&&(j!==r&&(e.activeTexture(r),j=r),e.bindTexture(t,n||ie[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=M[j];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},scissor:function(t){ne.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),ne.copy(t))},viewport:function(t){F.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),F.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},j=null,M={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new K(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,ne.set(0,0,e.canvas.width,e.canvas.height),F.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function uv(e,u,d,f,p,m,h){let g=u.has(`WEBGL_multisampled_render_to_texture`)?u.get(`WEBGL_multisampled_render_to_texture`):null,_=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),v=new H,y=new WeakMap,b=new Set,x,S=new WeakMap,C=new Set,w=new FinalizationRegistry(e=>C.delete(e)),T=!1;try{T=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function E(e,t){return T?new OffscreenCanvas(e,t):St(`canvas`)}function O(e,t,n){let r=1,i=nt(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);x===void 0&&(x=E(n,a));let o=t?E(n,a):x;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),z(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&z(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function k(e){return e.type===1015&&(u.has(`OES_texture_float_linear`)===!1||u.has(`EXT_color_buffer_float`)===!1)?!1:e.generateMipmaps}function A(t){e.generateMipmap(t)}function ee(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function te(t,n,r,i,a,o=!1){if(t!==null){if(e[t]!==void 0)return e[t];z(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+t+`'`)}let s;i&&((s=u.get(`EXT_texture_norm16`))||z(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let c=n;if(n===e.RED&&(r===e.FLOAT&&(c=e.R32F),r===e.HALF_FLOAT&&(c=e.R16F),r===e.UNSIGNED_BYTE&&(c=e.R8),r===e.UNSIGNED_SHORT&&s&&(c=s.R16_EXT),r===e.SHORT&&s&&(c=s.R16_SNORM_EXT)),n===e.RED_INTEGER&&(r===e.UNSIGNED_BYTE&&(c=e.R8UI),r===e.UNSIGNED_SHORT&&(c=e.R16UI),r===e.UNSIGNED_INT&&(c=e.R32UI),r===e.BYTE&&(c=e.R8I),r===e.SHORT&&(c=e.R16I),r===e.INT&&(c=e.R32I)),n===e.RG&&(r===e.FLOAT&&(c=e.RG32F),r===e.HALF_FLOAT&&(c=e.RG16F),r===e.UNSIGNED_BYTE&&(c=e.RG8),r===e.UNSIGNED_SHORT&&s&&(c=s.RG16_EXT),r===e.SHORT&&s&&(c=s.RG16_SNORM_EXT)),n===e.RG_INTEGER&&(r===e.UNSIGNED_BYTE&&(c=e.RG8UI),r===e.UNSIGNED_SHORT&&(c=e.RG16UI),r===e.UNSIGNED_INT&&(c=e.RG32UI),r===e.BYTE&&(c=e.RG8I),r===e.SHORT&&(c=e.RG16I),r===e.INT&&(c=e.RG32I)),n===e.RGB_INTEGER&&(r===e.UNSIGNED_BYTE&&(c=e.RGB8UI),r===e.UNSIGNED_SHORT&&(c=e.RGB16UI),r===e.UNSIGNED_INT&&(c=e.RGB32UI),r===e.BYTE&&(c=e.RGB8I),r===e.SHORT&&(c=e.RGB16I),r===e.INT&&(c=e.RGB32I)),n===e.RGBA_INTEGER&&(r===e.UNSIGNED_BYTE&&(c=e.RGBA8UI),r===e.UNSIGNED_SHORT&&(c=e.RGBA16UI),r===e.UNSIGNED_INT&&(c=e.RGBA32UI),r===e.BYTE&&(c=e.RGBA8I),r===e.SHORT&&(c=e.RGBA16I),r===e.INT&&(c=e.RGBA32I)),n===e.RGB&&(r===e.UNSIGNED_SHORT&&s&&(c=s.RGB16_EXT),r===e.SHORT&&s&&(c=s.RGB16_SNORM_EXT),r===e.UNSIGNED_INT_5_9_9_9_REV&&(c=e.RGB9_E5),r===e.UNSIGNED_INT_10F_11F_11F_REV&&(c=e.R11F_G11F_B10F)),n===e.RGBA){let t=o?mt:Cn.getTransfer(a);r===e.FLOAT&&(c=e.RGBA32F),r===e.HALF_FLOAT&&(c=e.RGBA16F),r===e.UNSIGNED_BYTE&&(c=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),r===e.UNSIGNED_SHORT&&s&&(c=s.RGBA16_EXT),r===e.SHORT&&s&&(c=s.RGBA16_SNORM_EXT),r===e.UNSIGNED_SHORT_4_4_4_4&&(c=e.RGBA4),r===e.UNSIGNED_SHORT_5_5_5_1&&(c=e.RGB5_A1)}return(c===e.R16F||c===e.R32F||c===e.RG16F||c===e.RG32F||c===e.RGBA16F||c===e.RGBA32F)&&u.get(`EXT_color_buffer_float`),c}function j(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,z(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function M(e,t){return k(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function N(e){let t=new WeakRef(e);f.get(e).__ref=t,C.add(t),w.register(e,t,t)}function P(e){let t=f.get(e).__ref;t!==void 0&&(C.delete(t),w.unregister(t))}function ne(e){re(e.target)}function F(e){ie(e.target)}function re(e){e.removeEventListener(`dispose`,ne),P(e),ae(e),e.isVideoTexture&&y.delete(e),e.isHTMLTexture&&b.delete(e)}function ie(e){e.removeEventListener(`dispose`,F),P(e),se(e)}function ae(e){let t=f.get(e);if(t.__webglInit===void 0)return;let n=e.source,r=S.get(n);if(r){let i=r[t.__cacheKey];i.usedTimes--,i.usedTimes===0&&oe(e),Object.keys(r).length===0&&S.delete(n)}f.remove(e)}function oe(t){let n=f.get(t);e.deleteTexture(n.__webglTexture);let r=t.source,i=S.get(r);delete i[n.__cacheKey],h.memory.textures--}function se(t){let n=f.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let r=t.depthTexture;if(r&&r.renderTarget===t&&re(r),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let i=t.textures;for(let t=0,n=i.length;t<n;t++){let n=f.get(i[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),h.memory.textures--),f.remove(i[t])}f.remove(t)}let ce=0;function le(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function ue(t,n){let r=f.get(t);if(t.isVideoTexture&&function(e){let t=h.render.frame;y.get(e)!==t&&(y.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&r.__version!==t.version){let e=t.image;if(e===null)z(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)z(`WebGLRenderer: Texture marked for update but image is incomplete`);else{ye(r,t,n);return}}else t.isExternalTexture&&(r.__webglTexture=t.sourceTexture?t.sourceTexture:null);d.bindTexture(e.TEXTURE_2D,r.__webglTexture,e.TEXTURE0+n)}function de(t,n){let r=f.get(t);t.version>0&&r.__version!==t.version?be(r,t,n):d.bindTexture(e.TEXTURE_CUBE_MAP,r.__webglTexture,e.TEXTURE0+n)}let fe={[t]:e.REPEAT,[n]:e.CLAMP_TO_EDGE,[r]:e.MIRRORED_REPEAT},pe={[i]:e.NEAREST,[a]:e.NEAREST_MIPMAP_NEAREST,[o]:e.NEAREST_MIPMAP_LINEAR,[s]:e.LINEAR,[c]:e.LINEAR_MIPMAP_NEAREST,[l]:e.LINEAR_MIPMAP_LINEAR},me={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function he(t,n){let r=n.magFilter,o=n.minFilter;if(n.type===1015&&n.format!==1026&&n.format!==1027&&u.has(`OES_texture_float_linear`)===!1&&((r!==1003||o!==1003&&o!==1004)&&en(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.`),r=i,o=o!==1003&&o!==1006&&n.mipmaps.length>0?a:i),e.texParameteri(t,e.TEXTURE_WRAP_S,fe[n.wrapS]),e.texParameteri(t,e.TEXTURE_WRAP_T,fe[n.wrapT]),(t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY)&&e.texParameteri(t,e.TEXTURE_WRAP_R,fe[n.wrapR]),e.texParameteri(t,e.TEXTURE_MAG_FILTER,pe[r]),e.texParameteri(t,e.TEXTURE_MIN_FILTER,pe[o]),n.compareFunction&&(e.texParameteri(t,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(t,e.TEXTURE_COMPARE_FUNC,me[n.compareFunction])),u.has(`EXT_texture_filter_anisotropic`)===!0){if(n.magFilter===1003||n.minFilter!==1005&&n.minFilter!==1008||n.type===1015&&u.has(`OES_texture_float_linear`)===!1)return;if(n.anisotropy>1||f.get(n).__currentAnisotropy){let r=u.get(`EXT_texture_filter_anisotropic`);e.texParameterf(t,r.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(n.anisotropy,p.getMaxAnisotropy())),f.get(n).__currentAnisotropy=n.anisotropy}}}function ge(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,ne),N(n));let i=n.source,a=S.get(i);a===void 0&&(a={},S.set(i,a));let o=le(n);if(o!==t.__cacheKey){a[o]===void 0&&(a[o]={texture:e.createTexture(),usedTimes:0},h.memory.textures++,r=!0),a[o].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&oe(n)),t.__cacheKey=o,t.__webglTexture=a[o].texture}return r}function _e(e,t,n){return Math.floor(Math.floor(e/n)/t)}function ve(t,n,r,i){let a=t.updateRanges;if(a.length===0)d.texSubImage2D(e.TEXTURE_2D,0,0,0,n.width,n.height,r,i,n.data);else{a.sort((e,t)=>e.start-t.start);let o=0;for(let e=1;e<a.length;e++){let t=a[o],r=a[e],i=t.start+t.count,s=_e(r.start,n.width,4),c=_e(t.start,n.width,4);r.start<=i+1&&s===c&&_e(r.start+r.count-1,n.width,4)===s?t.count=Math.max(t.count,r.start+r.count-t.start):(++o,a[o]=r)}a.length=o+1;let s=d.getParameter(e.UNPACK_ROW_LENGTH),c=d.getParameter(e.UNPACK_SKIP_PIXELS),l=d.getParameter(e.UNPACK_SKIP_ROWS);d.pixelStorei(e.UNPACK_ROW_LENGTH,n.width);for(let t=0,o=a.length;t<o;t++){let o=a[t],s=Math.floor(o.start/4),c=Math.ceil(o.count/4),l=s%n.width,u=Math.floor(s/n.width),f=c;d.pixelStorei(e.UNPACK_SKIP_PIXELS,l),d.pixelStorei(e.UNPACK_SKIP_ROWS,u),d.texSubImage2D(e.TEXTURE_2D,0,l,u,f,1,r,i,n.data)}t.clearUpdateRanges(),d.pixelStorei(e.UNPACK_ROW_LENGTH,s),d.pixelStorei(e.UNPACK_SKIP_PIXELS,c),d.pixelStorei(e.UNPACK_SKIP_ROWS,l)}}function ye(t,n,r){let i=e.TEXTURE_2D;(n.isDataArrayTexture||n.isCompressedArrayTexture)&&(i=e.TEXTURE_2D_ARRAY),n.isData3DTexture&&(i=e.TEXTURE_3D);let a=ge(t,n),o=n.source;d.bindTexture(i,t.__webglTexture,e.TEXTURE0+r);let s=f.get(o);if(o.version!==s.__version||a===!0){if(d.activeTexture(e.TEXTURE0+r),!(typeof ImageBitmap<`u`&&n.image instanceof ImageBitmap)){let t=Cn.getPrimaries(Cn.workingColorSpace),r=n.colorSpace===``?null:Cn.getPrimaries(n.colorSpace),i=n.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;d.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,n.flipY),d.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,n.premultiplyAlpha),d.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}d.pixelStorei(e.UNPACK_ALIGNMENT,n.unpackAlignment);let c=O(n.image,!1,p.maxTextureSize);c=tt(n,c);let l=m.convert(n.format,n.colorSpace),u=m.convert(n.type),f=te(n.internalFormat,l,u,n.normalized,n.colorSpace,n.isVideoTexture);he(i,n);let h,g=n.mipmaps,_=n.isVideoTexture!==!0,v=s.__version===void 0||a===!0,y=o.dataReady,x=M(n,c);if(n.isDepthTexture)f=j(n.format===D,n.type),v&&(_?d.texStorage2D(e.TEXTURE_2D,1,f,c.width,c.height):d.texImage2D(e.TEXTURE_2D,0,f,c.width,c.height,0,l,u,null));else if(n.isDataTexture){if(g.length>0){_&&v&&d.texStorage2D(e.TEXTURE_2D,x,f,g[0].width,g[0].height);for(let t=0,n=g.length;t<n;t++)h=g[t],_?y&&d.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,l,u,h.data):d.texImage2D(e.TEXTURE_2D,t,f,h.width,h.height,0,l,u,h.data);n.generateMipmaps=!1}else _?(v&&d.texStorage2D(e.TEXTURE_2D,x,f,c.width,c.height),y&&ve(n,c,l,u)):d.texImage2D(e.TEXTURE_2D,0,f,c.width,c.height,0,l,u,c.data)}else if(n.isCompressedTexture){if(n.isCompressedArrayTexture){_&&v&&d.texStorage3D(e.TEXTURE_2D_ARRAY,x,f,g[0].width,g[0].height,c.depth);for(let t=0,r=g.length;t<r;t++)if(h=g[t],n.format!==1023){if(l!==null){if(_){if(y){if(n.layerUpdates.size>0){let r=mm(h.width,h.height,n.format,n.type);for(let i of n.layerUpdates){let n=h.data.subarray(i*r/h.data.BYTES_PER_ELEMENT,(i+1)*r/h.data.BYTES_PER_ELEMENT);d.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,i,h.width,h.height,1,l,n)}}else d.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,h.width,h.height,c.depth,l,h.data)}}else d.compressedTexImage3D(e.TEXTURE_2D_ARRAY,t,f,h.width,h.height,c.depth,0,h.data,0,0)}else z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?y&&d.texSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,h.width,h.height,c.depth,l,u,h.data):d.texImage3D(e.TEXTURE_2D_ARRAY,t,f,h.width,h.height,c.depth,0,l,u,h.data);n.layerUpdates.size>0&&n.clearLayerUpdates()}else{_&&v&&d.texStorage2D(e.TEXTURE_2D,x,f,g[0].width,g[0].height);for(let t=0,r=g.length;t<r;t++)h=g[t],n.format===1023?_?y&&d.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,l,u,h.data):d.texImage2D(e.TEXTURE_2D,t,f,h.width,h.height,0,l,u,h.data):l===null?z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?y&&d.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,l,h.data):d.compressedTexImage2D(e.TEXTURE_2D,t,f,h.width,h.height,0,h.data)}}else if(n.isDataArrayTexture){if(_){if(v&&d.texStorage3D(e.TEXTURE_2D_ARRAY,x,f,c.width,c.height,c.depth),y){if(n.layerUpdates.size>0){let t=mm(c.width,c.height,n.format,n.type);for(let r of n.layerUpdates){let n=c.data.subarray(r*t/c.data.BYTES_PER_ELEMENT,(r+1)*t/c.data.BYTES_PER_ELEMENT);d.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,r,c.width,c.height,1,l,u,n)}n.clearLayerUpdates()}else d.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,c.width,c.height,c.depth,l,u,c.data)}}else d.texImage3D(e.TEXTURE_2D_ARRAY,0,f,c.width,c.height,c.depth,0,l,u,c.data)}else if(n.isData3DTexture)_?(v&&d.texStorage3D(e.TEXTURE_3D,x,f,c.width,c.height,c.depth),y&&d.texSubImage3D(e.TEXTURE_3D,0,0,0,0,c.width,c.height,c.depth,l,u,c.data)):d.texImage3D(e.TEXTURE_3D,0,f,c.width,c.height,c.depth,0,l,u,c.data);else if(n.isFramebufferTexture){if(v){if(_)d.texStorage2D(e.TEXTURE_2D,x,f,c.width,c.height);else{let t=c.width,n=c.height;for(let r=0;r<x;r++)d.texImage2D(e.TEXTURE_2D,r,f,t,n,0,l,u,null),t>>=1,n>>=1}}}else if(n.isHTMLTexture){if(typeof e.texElementSubImage2D==`function`){let r=e.canvas,i;if(r.getAttribute(`content`)!==`drawable`&&r.setAttribute(`content`,`drawable`),c.hasAttribute(`drawable`)||c.setAttribute(`drawable`,``),c.parentNode!==r){r.appendChild(c),b.add(n),r.onpaint=e=>{let t=e.changedElements;for(let e of b)t.includes(e.image)&&(e.needsUpdate=!0)},r.requestPaint();return}try{i=r.getElementImageDefaultSize(c)}catch(e){if(e.name!==`InvalidStateError`)throw e;r.requestPaint();return}let a=Math.ceil(i.width),o=Math.ceil(i.height);if(a===0||o===0)return;(v||t.__width!==a||t.__height!==o)&&(d.texImage2D(e.TEXTURE_2D,0,e.RGBA8,a,o,0,e.RGBA,e.UNSIGNED_BYTE,null),t.__width=a,t.__height=o),e.texElementSubImage2D(e.TEXTURE_2D,0,0,0,c,{width:a,height:o}),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&v){let t=nt(g[0]);d.texStorage2D(e.TEXTURE_2D,x,f,t.width,t.height)}for(let t=0,n=g.length;t<n;t++)h=g[t],_?y&&d.texSubImage2D(e.TEXTURE_2D,t,0,0,l,u,h):d.texImage2D(e.TEXTURE_2D,t,f,l,u,h);n.generateMipmaps=!1}else if(_){if(v){let t=nt(c);d.texStorage2D(e.TEXTURE_2D,x,f,t.width,t.height)}y&&d.texSubImage2D(e.TEXTURE_2D,0,0,0,l,u,c)}else d.texImage2D(e.TEXTURE_2D,0,f,l,u,c);k(n)&&n.mipmapsAutoUpdate===!0&&A(i),s.__version=o.version,n.onUpdate&&n.onUpdate(n)}t.__version=n.version}function be(t,n,r){if(n.image.length!==6)return;let i=ge(t,n),a=n.source;d.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+r);let o=f.get(a);if(a.version!==o.__version||i===!0){d.activeTexture(e.TEXTURE0+r);let t=Cn.getPrimaries(Cn.workingColorSpace),s=n.colorSpace===``?null:Cn.getPrimaries(n.colorSpace),c=n.colorSpace===``||t===s?e.NONE:e.BROWSER_DEFAULT_WEBGL;d.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,n.flipY),d.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,n.premultiplyAlpha),d.pixelStorei(e.UNPACK_ALIGNMENT,n.unpackAlignment),d.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,c);let l=n.isCompressedTexture||n.image[0].isCompressedTexture,u=n.image[0]&&n.image[0].isDataTexture,f=[];for(let e=0;e<6;e++)!l&&!u?f[e]=O(n.image[e],!0,p.maxCubemapSize):f[e]=u?n.image[e].image:n.image[e],f[e]=tt(n,f[e]);let h=f[0],g=m.convert(n.format,n.colorSpace),_=m.convert(n.type),v=te(n.internalFormat,g,_,n.normalized,n.colorSpace),y=n.isVideoTexture!==!0,b=o.__version===void 0||i===!0,x=a.dataReady,S=M(n,h),C;if(he(e.TEXTURE_CUBE_MAP,n),n.isDepthTexture){if(v=j(n.format===D,n.type),b){if(y)d.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(l){y&&b&&d.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,h.width,h.height);for(let t=0;t<6;t++){C=f[t].mipmaps;for(let r=0;r<C.length;r++){let i=C[r];n.format===1023?y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,g,_,i.data):g===null?z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?x&&d.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):d.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,i.width,i.height,0,i.data)}}}else{if(C=n.mipmaps,y&&b){C.length>0&&S++;let t=nt(f[0]);d.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,t.width,t.height)}for(let t=0;t<6;t++)if(u){y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,f[t].width,f[t].height,g,_,f[t].data):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,f[t].width,f[t].height,0,g,_,f[t].data);for(let n=0;n<C.length;n++){let r=C[n].image[t].image;y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,0,0,r.width,r.height,g,_,r.data):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,v,r.width,r.height,0,g,_,r.data)}}else{y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,f[t]):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,f[t]);for(let n=0;n<C.length;n++){let r=C[n];y?x&&d.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,0,0,g,_,r.image[t]):d.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,n+1,v,g,_,r.image[t])}}}k(n)&&n.mipmapsAutoUpdate===!0&&A(e.TEXTURE_CUBE_MAP),o.__version=a.version,n.onUpdate&&n.onUpdate(n)}t.__version=n.version}function xe(t,n,r,i,a,o){let s=m.convert(r.format,r.colorSpace),c=m.convert(r.type),l=te(r.internalFormat,s,c,r.normalized,r.colorSpace),u=f.get(n),p=f.get(r);if(p.__renderTarget=n,!u.__hasExternalTextures){let t=Math.max(1,n.width>>o),r=Math.max(1,n.height>>o);a===e.TEXTURE_3D||a===e.TEXTURE_2D_ARRAY?d.texImage3D(a,o,l,t,r,n.depth,0,s,c,null):d.texImage2D(a,o,l,t,r,0,s,c,null)}d.bindFramebuffer(e.FRAMEBUFFER,t),et(n)?g.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,i,a,p.__webglTexture,0,Ee(n)):(a===e.TEXTURE_2D||a>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&a<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,i,a,p.__webglTexture,o),d.bindFramebuffer(e.FRAMEBUFFER,null)}function Se(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=j(n.stencilBuffer,a),s=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;et(n)?g.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Ee(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Ee(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,s,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let a=t[i],o=m.convert(a.format,a.colorSpace),s=m.convert(a.type),c=te(a.internalFormat,o,s,a.normalized,a.colorSpace);et(n)?g.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,Ee(n),c,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,Ee(n),c,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,c,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function Ce(t,n,r){let i=n.isWebGLCubeRenderTarget===!0;if(d.bindFramebuffer(e.FRAMEBUFFER,t),!(n.depthTexture&&n.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let a=f.get(n.depthTexture);a.__renderTarget=n;let o=i?n.depthTexture.image[0]:n.depthTexture.image;a.__webglTexture&&o.width===n.width&&o.height===n.height||(o.width=n.width,o.height=n.height,n.depthTexture.needsUpdate=!0),i?de(n.depthTexture,0):ue(n.depthTexture,0);let s=a.__webglTexture,c=Ee(n),l=i?e.TEXTURE_CUBE_MAP_POSITIVE_X+r:e.TEXTURE_2D,u=n.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(n.depthTexture.format===1026)et(n)?g.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,u,l,s,0,c):e.framebufferTexture2D(e.FRAMEBUFFER,u,l,s,0);else if(n.depthTexture.format===1027)et(n)?g.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,u,l,s,0,c):e.framebufferTexture2D(e.FRAMEBUFFER,u,l,s,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function we(t){let n=f.get(t),r=t.isWebGLCubeRenderTarget===!0;if(n.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(n.__depthDisposeCallback&&n.__depthDisposeCallback(),e){let t=()=>{delete n.__boundDepthTexture,delete n.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),n.__depthDisposeCallback=t}n.__boundDepthTexture=e}if(t.depthTexture&&!n.__autoAllocateDepthBuffer){if(r)for(let e=0;e<6;e++)Ce(n.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?Ce(n.__webglFramebuffer[0],t,0):Ce(n.__webglFramebuffer,t,0)}else if(r){n.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(d.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer[r]),n.__webglDepthbuffer[r]===void 0)n.__webglDepthbuffer[r]=e.createRenderbuffer(),Se(n.__webglDepthbuffer[r],t,!1);else{let i=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=n.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,i,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?d.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer[0]):d.bindFramebuffer(e.FRAMEBUFFER,n.__webglFramebuffer),n.__webglDepthbuffer===void 0)n.__webglDepthbuffer=e.createRenderbuffer(),Se(n.__webglDepthbuffer,t,!1);else{let r=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,i=n.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,i),e.framebufferRenderbuffer(e.FRAMEBUFFER,r,e.RENDERBUFFER,i)}d.bindFramebuffer(e.FRAMEBUFFER,null)}let Te=[];function Ee(e){return Math.min(p.maxSamples,e.samples)}function et(e){let t=f.get(e);return e.samples>0&&u.has(`WEBGL_multisampled_render_to_texture`)===!0&&t.__useRenderToTexture!==!1}function tt(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(Cn.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&z(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):B(`WebGLTextures: Unsupported texture color space:`,n)),t}function nt(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(v.width=e.naturalWidth||e.width,v.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(v.width=e.displayWidth,v.height=e.displayHeight):(v.width=e.width,v.height=e.height),v}this.allocateTextureUnit=function(){let e=ce;return e>=p.maxTextures&&z(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+p.maxTextures),ce+=1,e},this.resetTextureUnits=function(){ce=0},this.getTextureUnits=function(){return ce},this.setTextureUnits=function(e){ce=e},this.setTexture2D=ue,this.setTexture2DArray=function(t,n){let r=f.get(t);t.isRenderTargetTexture===!1&&t.version>0&&r.__version!==t.version?ye(r,t,n):(t.isExternalTexture&&(r.__webglTexture=t.sourceTexture?t.sourceTexture:null),d.bindTexture(e.TEXTURE_2D_ARRAY,r.__webglTexture,e.TEXTURE0+n))},this.setTexture3D=function(t,n){let r=f.get(t);t.isRenderTargetTexture===!1&&t.version>0&&r.__version!==t.version?ye(r,t,n):d.bindTexture(e.TEXTURE_3D,r.__webglTexture,e.TEXTURE0+n)},this.setTextureCube=de,this.rebindTextures=function(t,n,r){let i=f.get(t);n!==void 0&&xe(i.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),r!==void 0&&we(t)},this.setupRenderTarget=function(t){let n=t.texture,r=f.get(t),i=f.get(n);t.addEventListener(`dispose`,F),N(t);let a=t.textures,o=t.isWebGLCubeRenderTarget===!0,s=a.length>1;if(s||(i.__webglTexture===void 0&&(i.__webglTexture=e.createTexture()),i.__version=n.version,h.memory.textures++),o){r.__webglFramebuffer=[];for(let t=0;t<6;t++)if(n.mipmaps.length>0){r.__webglFramebuffer[t]=[];for(let i=0;i<n.mipmaps.length;i++)r.__webglFramebuffer[t][i]=e.createFramebuffer()}else r.__webglFramebuffer[t]=e.createFramebuffer()}else{if(n.mipmaps.length>0){r.__webglFramebuffer=[];for(let t=0;t<n.mipmaps.length;t++)r.__webglFramebuffer[t]=e.createFramebuffer()}else r.__webglFramebuffer=e.createFramebuffer();if(s)for(let t=0,n=a.length;t<n;t++){let n=f.get(a[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),h.memory.textures++)}if(t.samples>0&&et(t)===!1){r.__webglMultisampledFramebuffer=e.createFramebuffer(),r.__webglColorRenderbuffer=[],d.bindFramebuffer(e.FRAMEBUFFER,r.__webglMultisampledFramebuffer);for(let n=0;n<a.length;n++){let i=a[n];r.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,r.__webglColorRenderbuffer[n]);let o=m.convert(i.format,i.colorSpace),s=m.convert(i.type),c=te(i.internalFormat,o,s,i.normalized,i.colorSpace,t.isXRRenderTarget===!0),l=Ee(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,l,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,r.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(r.__webglDepthRenderbuffer=e.createRenderbuffer(),Se(r.__webglDepthRenderbuffer,t,!0)),d.bindFramebuffer(e.FRAMEBUFFER,null)}}if(o){d.bindTexture(e.TEXTURE_CUBE_MAP,i.__webglTexture),he(e.TEXTURE_CUBE_MAP,n);for(let i=0;i<6;i++)if(n.mipmaps.length>0)for(let a=0;a<n.mipmaps.length;a++)xe(r.__webglFramebuffer[i][a],t,n,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+i,a);else xe(r.__webglFramebuffer[i],t,n,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+i,0);k(n)?A(e.TEXTURE_CUBE_MAP):n.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,n.mipmaps.length-1),d.unbindTexture()}else if(s){for(let n=0,i=a.length;n<i;n++){let i=a[n],o=f.get(i),s=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(s=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),d.bindTexture(s,o.__webglTexture),he(s,i),xe(r.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0+n,s,0),k(i)&&A(s)}d.unbindTexture()}else{let a=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(a=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),d.bindTexture(a,i.__webglTexture),he(a,n),n.mipmaps.length>0)for(let i=0;i<n.mipmaps.length;i++)xe(r.__webglFramebuffer[i],t,n,e.COLOR_ATTACHMENT0,a,i);else xe(r.__webglFramebuffer,t,n,e.COLOR_ATTACHMENT0,a,0);k(n)?A(a):n.mipmaps.length>0&&e.texParameteri(a,e.TEXTURE_MAX_LEVEL,n.mipmaps.length-1),d.unbindTexture()}t.depthBuffer&&we(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let n=0,r=t.length;n<r;n++){let r=t[n];if(k(r)&&r.mipmapsAutoUpdate===!0){let t=ee(e),n=f.get(r).__webglTexture;d.bindTexture(t,n),A(t),d.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(et(t)===!1){let n=t.textures,r=t.width,i=t.height,a=e.COLOR_BUFFER_BIT,o=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,s=f.get(t),c=n.length>1;if(c)for(let t=0;t<n.length;t++)d.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),d.bindFramebuffer(e.FRAMEBUFFER,s.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);d.bindFramebuffer(e.READ_FRAMEBUFFER,s.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?d.bindFramebuffer(e.DRAW_FRAMEBUFFER,s.__webglFramebuffer[0]):d.bindFramebuffer(e.DRAW_FRAMEBUFFER,s.__webglFramebuffer);for(let l=0;l<n.length;l++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(a|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(a|=e.STENCIL_BUFFER_BIT)),c){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,s.__webglColorRenderbuffer[l]);let t=f.get(n[l]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,r,i,0,0,r,i,a,e.NEAREST),_===!0&&(Te.length=0,Te.push(e.COLOR_ATTACHMENT0+l),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&Te.push(o),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Te))}if(d.bindFramebuffer(e.READ_FRAMEBUFFER,null),d.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),c)for(let t=0;t<n.length;t++){d.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,s.__webglColorRenderbuffer[t]);let r=f.get(n[t]).__webglTexture;d.bindFramebuffer(e.FRAMEBUFFER,s.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,r,0)}d.bindFramebuffer(e.DRAW_FRAMEBUFFER,s.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&_){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=we,this.setupFrameBufferTexture=xe,this.useMultisampledRTT=et,this.dispose=function(){for(let e of C){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?ie(t):re(t))}C.clear(),b.clear()}}function dv(e,t){return{convert:function(n,r=``){let i,a=Cn.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var fv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,pv=`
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

}`,mv=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new sl(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new cf({vertexShader:fv,fragmentShader:pv,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new ws(new wd(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},hv=class extends rn{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,d=null,f=null,p=null,m=null,g=typeof XRWebGLBinding<`u`,_=new mv,v={},y=t.getContextAttributes(),x=null,S=null,C=[],w=[],O=new H,k=null,A=null,ee=new yp;ee.viewport=new sr;let te=new yp;te.viewport=new sr;let j=[ee,te],M=new Ep,N=null,P=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=C[e];return t===void 0&&(t=new gi,C[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=C[e];return t===void 0&&(t=new gi,C[e]=t),t.getGripSpace()},this.getHand=function(e){let t=C[e];return t===void 0&&(t=new gi,C[e]=t),t.getHandSpace()};function ne(e){let t=w.indexOf(e.inputSource);if(t===-1)return;let n=C[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function F(){r.removeEventListener(`select`,ne),r.removeEventListener(`selectstart`,ne),r.removeEventListener(`selectend`,ne),r.removeEventListener(`squeeze`,ne),r.removeEventListener(`squeezestart`,ne),r.removeEventListener(`squeezeend`,ne),r.removeEventListener(`end`,F),r.removeEventListener(`inputsourceschange`,re);for(let e=0;e<C.length;e++){let t=w[e];t!==null&&(w[e]=null,C[e].disconnect(t))}N=null,P=null,_.reset();for(let e in v)delete v[e];if(e.setRenderTarget(x),p=null,f=null,d=null,r=null,S=null,se.stop(),n.isPresenting=!1,e.setPixelRatio(k),e.setSize(O.width,O.height,!1),A!==null){let e=A.camera;e.fov=A.fov,e.zoom=A.zoom,e.updateProjectionMatrix(),A=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&z(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&z(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return f===null?p:f},this.getBinding=function(){return d===null&&g&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return m},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(x=e.getRenderTarget(),r.addEventListener(`select`,ne),r.addEventListener(`selectstart`,ne),r.addEventListener(`selectend`,ne),r.addEventListener(`squeeze`,ne),r.addEventListener(`squeezestart`,ne),r.addEventListener(`squeezeend`,ne),r.addEventListener(`end`,F),r.addEventListener(`inputsourceschange`,re),y.xrCompatible!==!0&&await t.makeXRCompatible(),k=e.getPixelRatio(),e.getSize(O),g&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;y.depth&&(o=y.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=y.stencil?D:E,a=y.stencil?b:h);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};d=this.getBinding(),f=d.createProjectionLayer(s),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),S=new lr(f.textureWidth,f.textureHeight,{format:T,type:u,depthTexture:new al(f.textureWidth,f.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:y.stencil,colorSpace:e.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let n={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:i};p=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),S=new lr(p.framebufferWidth,p.framebufferHeight,{format:T,type:u,colorSpace:e.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),se.setContext(r),se.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function re(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=w.indexOf(n);r>=0&&(w[r]=null,C[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=w.indexOf(n);if(r===-1){for(let e=0;e<C.length;e++)if(e>=w.length){w.push(n),r=e;break}else if(w[e]===null){w[e]=n,r=e;break}if(r===-1)break}let i=C[r];i&&i.connect(n)}}function ie(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;_.texture!==null&&(_.depthNear>0&&(t=_.depthNear),_.depthFar>0&&(n=_.depthFar)),M.near=te.near=ee.near=t,M.far=te.far=ee.far=n,(N!==M.near||P!==M.far)&&(r.updateRenderState({depthNear:M.near,depthFar:M.far}),N=M.near,P=M.far),M.layers.mask=e.layers.mask|6,ee.layers.mask=M.layers.mask&-5,te.layers.mask=M.layers.mask&-3;let i=e.parent,a=M.cameras;ie(M,i);for(let e=0;e<a.length;e++)ie(a[e],i);M.projectionMatrix.copy(ee.projectionMatrix),M.projectionMatrixInverse.copy(ee.projectionMatrixInverse),A===null&&e.isPerspectiveCamera&&(A={camera:e,fov:e.fov,zoom:e.zoom}),ae(e,M,i)};function ae(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=cn*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return M},this.getFoveation=function(){if(f!==null||p!==null)return s},this.setFoveation=function(e){s=e,f!==null&&(f.fixedFoveation=e),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=e)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(M)},this.getCameraTexture=function(e){return v[e]};let oe=null,se=new gm;se.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),m=i,l!==null){let t=l.views;p!==null&&(e.setRenderTargetFramebuffer(S,p.framebuffer),e.setRenderTarget(S));let i=!1;t.length!==M.cameras.length&&(M.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(p!==null)a=p.getViewport(r);else{let t=d.getViewSubImage(f,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(S,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(S))}let o=j[n];o===void 0&&(o=new yp,o.layers.enable(n),o.viewport=new sr,j[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(M.matrix.copy(o.matrix),M.matrix.decompose(M.position,M.quaternion,M.scale)),i===!0&&M.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&g){d=n.getBinding();let e=d.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&_.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&g){e.state.unbindTexture(),d=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=v[n];e||(e=new sl,v[n]=e);let t=d.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<C.length;e++){let t=w[e],n=C[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}oe&&oe(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),m=null}),this.setAnimationLoop=function(e){oe=e},this.dispose=function(){}}},gv=new G,_v=new W;_v.set(-1,0,0,0,1,0,0,0,1);function vv(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(gv.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(_v),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function i(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function a(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function o(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function s(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,rf(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,c,l,u,d){c.isNodeMaterial?c.uniformsNeedUpdate=!1:c.isMeshBasicMaterial?r(e,c):c.isMeshLambertMaterial?(r(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshToonMaterial?(r(e,c),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,c)):c.isMeshPhongMaterial?(r(e,c),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshStandardMaterial?(r(e,c),o(e,c),c.isMeshPhysicalMaterial&&s(e,c,d)):c.isMeshMatcapMaterial?(r(e,c),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,c)):c.isMeshDepthMaterial?r(e,c):c.isMeshDistanceMaterial?(r(e,c),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,c)):c.isMeshNormalMaterial?r(e,c):c.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,c),c.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,c)):c.isPointsMaterial?i(e,c,l,u):c.isSpriteMaterial?a(e,c):c.isShadowMaterial?(e.color.value.copy(c.color),e.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}}}function yv(e,t,n,r){let i={},a={};function o(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)s(t[n],e,n,a);else s(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function s(t,n,r,i){if(l(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=f(i,!0);c(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else c(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function c(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function l(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)u(i[n],e,n)===!0&&(t=!0);return t}return u(i,r,a)}function u(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function d(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=f(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function f(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?z(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):z(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function p(t){let n=t.target;n.removeEventListener(`dispose`,p),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(d(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,p));let l=s.program;r.updateUBOMapping(n,l);let u=t.render.frame;a[n.id]!==u&&(o(n),a[n.id]=u)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var bv=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),xv=null;function Sv(){return xv===null&&(xv=new dc(bv,16,16,A,_),xv.name=`DFG_LUT`,xv.minFilter=s,xv.magFilter=s,xv.wrapS=n,xv.wrapT=n,xv.generateMipmaps=!1,xv.needsUpdate=!0),xv}var Cv=class{constructor(e={}){let{canvas:t=Ct(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:d=`default`,failIfMajorPerformanceCaveat:f=!1,reversedDepthBuffer:m=!1,outputBufferType:g=u}=e;this.isWebGLRenderer=!0;let x;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);x=n.getContextAttributes().alpha}else x=a;let S=g,C=new Set([te,ee,k]),w=new Set([u,h,p,b,v,y]),T=new Uint32Array(4),E=new Int32Array(4),D={textures:[],min:[],max:[],resolution:[],intensity:[]},O=null,A=null,j=[],M=[],N=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let P=this,ne=!1,F=null,re=null,ie=null,ae=null;this._outputColorSpace=ft;let oe=0,se=0,ce=null,le=-1,ue=null,de=new sr,fe=new sr,pe=null,me=new K(0),he=0,ge=t.width,_e=t.height,ve=1,ye=null,be=null,xe=new sr(0,0,ge,_e),Se=new sr(0,0,ge,_e),Ce=!1,we=new el,Te=new nl,Ee=!1,et=!1,tt=new G,nt=new U,rt=new sr,it={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},at=!1;function ot(){return ce===null?ve:1}let I=n;function st(e,n){return t.getContext(e,n)}let ct,lt,L,ut,R,dt,pt,mt,ht,gt,_t,vt,bt,xt,St,wt,Et,en,nn,rn,an,on,sn;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:d,failIfMajorPerformanceCaveat:f};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r188`),t.addEventListener(`webglcontextlost`,V,!1),t.addEventListener(`webglcontextrestored`,un,!1),t.addEventListener(`webglcontextcreationerror`,dn,!1),I===null){let t=`webgl2`;if((I=st(t,e))===null)throw st(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}cn()}catch(e){throw t.removeEventListener(`webglcontextlost`,V,!1),t.removeEventListener(`webglcontextrestored`,un,!1),t.removeEventListener(`webglcontextcreationerror`,dn,!1),B(`WebGLRenderer: `+e.message),e}function cn(){ct=new wh(I),ct.init(),an=new dv(I,ct),lt=new lh(I,ct,e,an),L=new lv(I,ct),lt.reversedDepthBuffer&&m&&L.buffers.depth.setReversed(!0),re=I.createFramebuffer(),ie=I.createFramebuffer(),ae=I.createFramebuffer(),ut=new eg(I),R=new g0,dt=new uv(I,ct,L,R,lt,an,ut),pt=new Ch(P),mt=new _m(I),on=new sh(I,mt),ht=new Th(I,mt,ut,on),gt=new ng(I,ht,mt,on,ut),en=new tg(I,lt,dt),St=new uh(R),_t=new h0(P,pt,ct,lt,on,St),vt=new vv(P,R),bt=new b0,xt=new ev(ct),Et=new oh(P,pt,L,gt,x,s),wt=new cv(P,gt,lt),sn=new yv(I,ut,lt,L),nn=new ch(I,ct,ut),rn=new Eh(I,ct,ut),ut.programs=_t.programs,P.capabilities=lt,P.extensions=ct,P.properties=R,P.renderLists=bt,P.shadowMap=wt,P.state=L,P.info=ut}S!==1009&&(N=new ig(S,t.width,t.height,o,r,i));let ln=new hv(P,I);this.xr=ln,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){let e=ct.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=ct.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return ve},this.setPixelRatio=function(e){e!==void 0&&e!==ve&&(ve=e,this.setSize(ge,_e,!1))},this.getSize=function(e){return e.set(ge,_e)},this.setSize=function(e,n,r=!0){ln.isPresenting?z(`WebGLRenderer: Can't change size while VR device is presenting.`):(ge=e,_e=n,t.width=Math.floor(e*ve),t.height=Math.floor(n*ve),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),N!==null&&N.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ge*ve,_e*ve).floor()},this.setDrawingBufferSize=function(e,n,r){ge=e,_e=n,ve=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),N!==null&&N.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(S===1009)B(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){z(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}N.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(de)},this.getViewport=function(e){return e.copy(xe)},this.setViewport=function(e,t,n,r){e.isVector4?xe.set(e.x,e.y,e.z,e.w):xe.set(e,t,n,r),L.viewport(de.copy(xe).multiplyScalar(ot()).round())},this.getScissor=function(e){return e.copy(Se)},this.setScissor=function(e,t,n,r){e.isVector4?Se.set(e.x,e.y,e.z,e.w):Se.set(e,t,n,r),L.scissor(fe.copy(Se).multiplyScalar(ot()).round())},this.getScissorTest=function(){return Ce},this.setScissorTest=function(e){L.setScissorTest(Ce=e)},this.setOpaqueSort=function(e){ye=e},this.setTransparentSort=function(e){be=e},this.getClearColor=function(e){return e.copy(Et.getClearColor())},this.setClearColor=function(){Et.setClearColor(...arguments)},this.getClearAlpha=function(){return Et.getClearAlpha()},this.setClearAlpha=function(){Et.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(ce!==null){let t=ce.texture.format;e=C.has(t)}if(e){let e=ce.texture.type,t=w.has(e),n=Et.getClearColor(),r=Et.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(T[0]=i,T[1]=a,T[2]=o,T[3]=r,I.clearBufferuiv(I.COLOR,0,T)):(E[0]=i,E[1]=a,E[2]=o,E[3]=r,I.clearBufferiv(I.COLOR,0,E))}else r|=I.COLOR_BUFFER_BIT}t&&(r|=I.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&I.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),F=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,V,!1),t.removeEventListener(`webglcontextrestored`,un,!1),t.removeEventListener(`webglcontextcreationerror`,dn,!1),N!==null&&N.dispose(),Et.dispose(),bt.dispose(),xt.dispose(),dt.dispose(),R.dispose(),pt.dispose(),gt.dispose(),ht.dispose(),on.dispose(),sn.dispose(),_t.dispose(),ln.dispose(),ln.removeEventListener(`sessionstart`,hn),ln.removeEventListener(`sessionend`,gn),H.stop()};function V(e){e.preventDefault(),Tt(`WebGLRenderer: Context Lost.`),ne=!0}function un(){Tt(`WebGLRenderer: Context Restored.`),ne=!1;let e=ut.autoReset,t=wt.enabled,n=wt.autoUpdate,r=wt.needsUpdate,i=wt.type;cn(),ut.autoReset=e,wt.enabled=t,wt.autoUpdate=n,wt.needsUpdate=r,wt.type=i}function dn(e){B(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function fn(e){let t=e.target;t.removeEventListener(`dispose`,fn),function(e){(function(e){let t=R.get(e).programs;t!==void 0&&(t.forEach(function(e){_t.releaseProgram(e)}),e.isShaderMaterial||e.isNodeMaterial)&&_t.releaseShaderCache(e)})(e),R.remove(e)}(t)}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=it);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=er(e,t,n,r,i);L.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=ht.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;on.setup(i,r,s,n,c);let h,g=nn;if(c!==null&&(h=mt.get(c),(g=rn).setIndex(h)),i.isMesh)r.wireframe===!0?(L.setLineWidth(r.wireframeLinewidth*ot()),g.setMode(I.LINES)):g.setMode(I.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),L.setLineWidth(e*ot()),i.isLineSegments?g.setMode(I.LINES):i.isLineLoop?g.setMode(I.LINE_LOOP):g.setMode(I.LINE_STRIP)}else i.isPoints?g.setMode(I.POINTS):i.isSprite&&g.setMode(I.TRIANGLES);if(i.isBatchedMesh){if(ct.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?mt.get(c).bytesPerElement:1,o=R.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(I,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function pn(e,t,n,r){F!==null&&e.isNodeMaterial&&F.setObject(r,e),Ee===!0&&St.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Sn(e,t,r),e.side=0,e.needsUpdate=!0,Sn(e,t,r),e.side=2):Sn(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),F!==null&&F.renderStart(e,t,n),A=xt.get(n),A.init(t),M.push(A),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(A.pushLight(e),e.castShadow&&A.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(A.pushLight(e),e.castShadow&&A.pushShadow(e))}),A.setupLights(),F!==null&&F.updateLights(A.state.lightsArray),et=this.localClippingEnabled,(Ee=St.init(this.clippingPlanes,et))===!0&&St.setGlobalState(this.clippingPlanes,t),F!==null&&wt.render(A.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];pn(o,n,t,e),r.add(o)}else pn(i,n,t,e),r.add(i)}}),A=M.pop(),F!==null&&F.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=R.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}ct.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let mn=null;function hn(){H.stop()}function gn(){H.start()}let H=new gm;H.setAnimationLoop(function(e){mn&&mn(e)}),typeof self<`u`&&H.setContext(self),this.setAnimationLoop=function(e){mn=e,ln.setAnimationLoop(e),e===null?H.stop():H.start()},ln.addEventListener(`sessionstart`,hn),ln.addEventListener(`sessionend`,gn),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){B(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(ne===!0)return;F!==null&&F.renderStart(e,t);let n=ln.enabled===!0&&ln.isPresenting===!0,r=N!==null&&(ce===null||n)&&N.begin(P,ce);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),ln.enabled===!0&&ln.isPresenting===!0&&(N===null||N.isCompositing()===!1)&&(ln.cameraAutoUpdate===!0&&ln.updateCamera(t),t=ln.getCamera()),e.isScene===!0&&e.onBeforeRender(P,e,t,ce),A=xt.get(e,M.length),A.init(t),A.state.textureUnits=dt.getTextureUnits(),M.push(A),tt.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?Te.setFromArrayCamera(t):we.setFromProjectionMatrix(tt,yt,t.reversedDepth),et=this.localClippingEnabled,Ee=St.init(this.clippingPlanes,et),O=bt.get(e,j.length),O.init(),j.push(O),this.info.render.frame++,ln.enabled===!0&&ln.isPresenting===!0){let e=P.xr.getDepthSensingMesh();e!==null&&_n(e,t,-1/0,P.sortObjects)}_n(e,t,0,P.sortObjects),O.finish(),F!==null&&F.updateLights(A.state.lightsArray),P.sortObjects===!0&&O.sort(ye,be),(at=ln.enabled===!1||ln.isPresenting===!1||ln.hasDepthSensing()===!1)&&Et.addToRenderList(O,e),this.info.autoReset===!0&&this.info.reset(),Ee===!0&&St.beginShadows();let i=A.state.shadowsArray;if(wt.render(i,e,t),Ee===!0&&St.endShadows(),(r&&N.hasRenderPass())===!1){let n=O.opaque,r=O.transmissive;if(A.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)yn(n,r,e,i[t]);at&&Et.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];vn(O,e,n,n.viewport)}}else r.length>0&&yn(n,r,e,t),at&&Et.render(e),vn(O,e,t)}ce!==null&&se===0&&(dt.updateMultisampleRenderTarget(ce),dt.updateRenderTargetMipmap(ce)),r&&N.end(P),e.isScene===!0&&e.onAfterRender(P,e,t),on.resetDefaultState(),le=-1,ue=null,M.pop(),M.length>0?(A=M[M.length-1],dt.setTextureUnits(A.state.textureUnits),Ee===!0&&St.setGlobalState(P.clippingPlanes,A.state.camera)):A=null,j.pop(),O=j.length>0?j[j.length-1]:null,F!==null&&F.renderEnd()};function _n(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)A.pushLight(e),e.castShadow&&A.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?Te:we;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&rt.setFromMatrixPosition(e.matrixWorld).applyMatrix4(tt);let i=gt.update(e),a=e.material;a.visible&&O.push(e,i,a,n,rt.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?Te:we;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=gt.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),rt.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),rt.copy(e.boundingSphere.center)),rt.applyMatrix4(e.matrixWorld).applyMatrix4(tt)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&O.push(e,i,c,n,rt.z,s,t)}}else a.visible&&O.push(e,i,a,n,rt.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)_n(i[e],t,n,r)}function vn(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;A.setupLightsView(n),Ee===!0&&St.setGlobalState(P.clippingPlanes,n),r&&L.viewport(de.copy(r)),i.length>0&&W(i,t,n),a.length>0&&W(a,t,n),o.length>0&&W(o,t,n),L.buffers.depth.setTest(!0),L.buffers.depth.setMask(!0),L.buffers.color.setMask(!0),L.setPolygonOffset(!1)}function yn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(A.state.transmissionRenderTarget[r.id]===void 0){let e=ct.has(`EXT_color_buffer_half_float`)||ct.has(`EXT_color_buffer_float`);A.state.transmissionRenderTarget[r.id]=new lr(1,1,{generateMipmaps:!0,type:e?_:u,minFilter:l,samples:Math.max(4,lt.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:Cn.workingColorSpace})}let a=A.state.transmissionRenderTarget[r.id],o=r.viewport||de;a.setSize(o.z*P.transmissionResolutionScale,o.w*P.transmissionResolutionScale);let s=P.getRenderTarget(),c=P.getActiveCubeFace(),d=P.getActiveMipmapLevel();P.setRenderTarget(a),P.getClearColor(me),(he=P.getClearAlpha())<1&&P.setClearColor(0xffffff,.5),P.clear(),at&&Et.render(n);let f=P.toneMapping;P.toneMapping=0;let p=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),A.setupLightsView(r),Ee===!0&&St.setGlobalState(P.clippingPlanes,r),W(e,n,r),dt.updateMultisampleRenderTarget(a),dt.updateRenderTargetMipmap(a),ct.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,bn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(dt.updateMultisampleRenderTarget(a),dt.updateRenderTargetMipmap(a))}P.setRenderTarget(s,c,d),P.setClearColor(me,he),p!==void 0&&(r.viewport=p),P.toneMapping=f}function W(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&bn(o,t,n,s,l,c)}}function bn(e,t,n,r,i,a){F!==null&&i.isNodeMaterial&&F.setObject(e,i),e.onBeforeRender(P,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(P,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,P.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,P.renderBufferDirect(n,t,r,i,e,a),i.side=2):P.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(P,t,n,r,i,a)}function xn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Sn(e,t,n){t.isScene!==!0&&(t=it);let r=R.get(e),i=A.state.lights,a=A.state.shadowsArray,o=i.state.version,s=_t.getParameters(e,i.state,a,t,n,A.state.lightProbeGridArray),c=_t.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=pt.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,fn),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return En(e,s),d}else s.uniforms=_t.getUniforms(e),F!==null&&e.isNodeMaterial&&F.build(e,n,s),e.onBeforeCompile(s,P),d=_t.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=St.uniform),En(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=xn(A.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function wn(e,t,n,r,i){let a=R.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Sn(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function Tn(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=p1.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function En(e,t){let n=R.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function er(e,t,n,r,i){t.isScene!==!0&&(t=it),dt.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=ce===null?P.outputColorSpace:ce.isXRRenderTarget===!0?ce.texture.colorSpace:Cn.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=pt.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(ce===null||ce.isXRRenderTarget===!0)&&(h=P.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=R.get(r),y=A.state.lights;if(Ee===!0&&(et===!0||e!==ue)){let t=e===ue&&r.id===le;St.setState(r,e,t)}let b=!1,x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==St.numPlanes||v.numIntersection!==St.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===xn(A.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(x=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;(b===!0||x===!0)&&(S=x===!0?wn(r,t,i,s,h):Sn(r,t,i),F&&r.isNodeMaterial&&F.onUpdateProgram(r,S,v));let C=!1,w=!1,T=!1,E=S.getUniforms(),O=v.uniforms;if(L.useProgram(S.program)&&(T=w=C=!0),r.id!==le&&(le=r.id,w=!0),C||ue!==e){L.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),E.setValue(I,`projectionMatrix`,e.projectionMatrix),E.setValue(I,`viewMatrix`,e.matrixWorldInverse);let t=E.map.cameraPosition;t!==void 0&&t.setValue(I,nt.setFromMatrixPosition(e.matrixWorld)),lt.logarithmicDepthBuffer&&E.setValue(I,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&E.setValue(I,`isOrthographic`,e.isOrthographicCamera===!0),ue!==e&&(ue=e,T=w=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&E.setValue(I,`sunShadowMap`,y.state.sunShadowMap,dt),y.state.directionalShadowMap.length>0&&E.setValue(I,`directionalShadowMap`,y.state.directionalShadowMap,dt),y.state.spotShadowMap.length>0&&E.setValue(I,`spotShadowMap`,y.state.spotShadowMap,dt),y.state.pointShadowMap.length>0&&E.setValue(I,`pointShadowMap`,y.state.pointShadowMap,dt)),i.isSkinnedMesh){E.setOptional(I,i,`bindMatrix`),E.setOptional(I,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),E.setValue(I,`boneTexture`,e.boneTexture,dt))}i.isBatchedMesh&&(E.setOptional(I,i,`batchingTexture`),E.setValue(I,`batchingTexture`,i._matricesTexture,dt),E.setOptional(I,i,`batchingIdTexture`),E.setValue(I,`batchingIdTexture`,i._indirectTexture,dt),E.setOptional(I,i,`batchingColorTexture`),i._colorsTexture!==null&&E.setValue(I,`batchingColorTexture`,i._colorsTexture,dt));let k=n.morphAttributes;if((k.position!==void 0||k.normal!==void 0||k.color!==void 0)&&en.update(i,n,S),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,E.setValue(I,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(O.envMapIntensity.value=t.environmentIntensity),O.dfgLUT!==void 0&&(O.dfgLUT.value=Sv()),w){if(E.setValue(I,`toneMappingExposure`,P.toneMappingExposure),v.needsLights&&tr(O,T),a&&r.fog===!0&&vt.refreshFogUniforms(O,a),vt.refreshMaterialUniforms(O,r,ve,_e,A.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=D,t=0;for(let n of A.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,e.intensity[t]=n.intensity,t++);for(let n in e)e[n].length=t;O.probesSH.value=e.textures,O.probesMin.value=e.min,O.probesMax.value=e.max,O.probesResolution.value=e.resolution,O.probesIntensity.value=e.intensity}p1.upload(I,Tn(v),O,dt)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(p1.upload(I,Tn(v),O,dt),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&E.setValue(I,`center`,i.center),E.setValue(I,`modelViewMatrix`,i.modelViewMatrix),E.setValue(I,`normalMatrix`,i.normalMatrix),E.setValue(I,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];sn.update(n,S),sn.bind(n,S)}}return S}function tr(e,t){e.ambientLightColor.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}this.getActiveCubeFace=function(){return oe},this.getActiveMipmapLevel=function(){return se},this.getRenderTarget=function(){return ce},this.setRenderTargetTextures=function(e,t,n){let r=R.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),R.get(e.texture).__webglTexture=t,R.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=R.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){ce=e,oe=t,se=n;let r=null,i=!1,a=!1;if(e){let o=R.get(e);if(o.__useDefaultFramebuffer!==void 0){L.bindFramebuffer(I.FRAMEBUFFER,o.__webglFramebuffer),de.copy(e.viewport),fe.copy(e.scissor),pe=e.scissorTest,L.viewport(de),L.scissor(fe),L.setScissorTest(pe),le=-1;return}if(o.__webglFramebuffer===void 0)dt.setupRenderTarget(e);else if(o.__hasExternalTextures)dt.rebindTextures(e,R.get(e.texture).__webglTexture,R.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&R.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);dt.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=R.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&dt.useMultisampledRTT(e)===!1?R.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,de.copy(e.viewport),fe.copy(e.scissor),pe=e.scissorTest}else de.copy(xe).multiplyScalar(ve).round(),fe.copy(Se).multiplyScalar(ve).round(),pe=Ce;if(n!==0&&(r=re),L.bindFramebuffer(I.FRAMEBUFFER,r)&&L.drawBuffers(e,r),L.viewport(de),L.scissor(fe),L.setScissorTest(pe),i){let r=R.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=R.get(e.textures[t]);I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=R.get(e.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,t.__webglTexture,n)}le=-1};function nr(e){let t=R.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=lt.textureFormatReadable(e.format),t.__typeReadable=lt.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=R.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){let o=L.getBoundFramebuffer(I.READ_FRAMEBUFFER);L.bindFramebuffer(I.READ_FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let u=nr(o);if(u.__formatReadable===!1){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&I.readPixels(t,n,r,i,an.convert(c),an.convert(l),a)}finally{L.bindFramebuffer(I.READ_FRAMEBUFFER,o)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=R.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){let o=L.getBoundFramebuffer(I.READ_FRAMEBUFFER);L.bindFramebuffer(I.READ_FRAMEBUFFER,c);let l=e.textures[s],u=l.format,d=l.type;e.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+s);let f=nr(l);if(f.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(f.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let p=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,p),I.bufferData(I.PIXEL_PACK_BUFFER,a.byteLength,I.STREAM_READ),I.readPixels(t,n,r,i,an.convert(u),an.convert(d),0),I.bindBuffer(I.PIXEL_PACK_BUFFER,null),L.bindFramebuffer(I.READ_FRAMEBUFFER,o);let m=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await tn(I,m,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,p),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,a),I.bindBuffer(I.PIXEL_PACK_BUFFER,null),I.deleteBuffer(p),I.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;dt.setTexture2D(e,0),L.activeTexture(I.TEXTURE0),I.copyTexSubImage2D(I.TEXTURE_2D,n,0,0,o,s,i,a),L.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(e.width*t),s=Math.floor(e.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=an.convert(t.format),_=an.convert(t.type),v;t.isData3DTexture?(dt.setTexture3D(t,0),v=I.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(dt.setTexture2DArray(t,0),v=I.TEXTURE_2D_ARRAY):(dt.setTexture2D(t,0),v=I.TEXTURE_2D),L.activeTexture(I.TEXTURE0),L.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,t.flipY),L.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),L.pixelStorei(I.UNPACK_ALIGNMENT,t.unpackAlignment);let y=L.getParameter(I.UNPACK_ROW_LENGTH),b=L.getParameter(I.UNPACK_IMAGE_HEIGHT),x=L.getParameter(I.UNPACK_SKIP_PIXELS),S=L.getParameter(I.UNPACK_SKIP_ROWS),C=L.getParameter(I.UNPACK_SKIP_IMAGES);L.pixelStorei(I.UNPACK_ROW_LENGTH,h.width),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,h.height),L.pixelStorei(I.UNPACK_SKIP_PIXELS,l),L.pixelStorei(I.UNPACK_SKIP_ROWS,u),L.pixelStorei(I.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=R.get(e),r=R.get(t),h=R.get(n.__renderTarget),g=R.get(r.__renderTarget);L.bindFramebuffer(I.READ_FRAMEBUFFER,h.__webglFramebuffer),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,R.get(e).__webglTexture,i,d+n),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,R.get(t).__webglTexture,a,m+n)),I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.DEPTH_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||R.has(e)){let n=R.get(e),r=R.get(t);L.bindFramebuffer(I.READ_FRAMEBUFFER,ie),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,ae);for(let e=0;e<c;e++)w?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,n.__webglTexture,i),T?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,r.__webglTexture,a),i===0?T?I.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):I.copyTexSubImage2D(v,a,f,p,l,u,o,s):I.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,I.COLOR_BUFFER_BIT,I.NEAREST);L.bindFramebuffer(I.READ_FRAMEBUFFER,null),L.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?I.compressedTexSubImage3D(v,a,f,p,m,h.width,h.height,c,g,h.data):I.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):I.texSubImage2D(I.TEXTURE_2D,a,f,p,o,s,g,_,h);L.pixelStorei(I.UNPACK_ROW_LENGTH,y),L.pixelStorei(I.UNPACK_IMAGE_HEIGHT,b),L.pixelStorei(I.UNPACK_SKIP_PIXELS,x),L.pixelStorei(I.UNPACK_SKIP_ROWS,S),L.pixelStorei(I.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&I.generateMipmap(v),L.unbindTexture()},this.initRenderTarget=function(e){R.get(e).__webglFramebuffer===void 0&&dt.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?dt.setTextureCube(e,0):e.isData3DTexture?dt.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?dt.setTexture2DArray(e,0):dt.setTexture2D(e,0),L.unbindTexture()},this.resetState=function(){oe=0,se=0,ce=null,L.reset(),on.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return yt}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Cn._getDrawingBufferColorSpace(e),t.unpackColorSpace=Cn._getUnpackColorSpace()}},wv=48e3,Tv=Math.PI*2,Ev=(e,t,n)=>Math.min(n,Math.max(t,e)),ey=(e,t,n)=>e+(t-e)*n,ty=e=>10**(e/20),ny=e=>new Float32Array(Math.ceil(e*wv)),ry=class{state;constructor(e){this.state=e>>>0}next(){this.state=this.state+0x6d2b79f5|0;let e=Math.imul(this.state^this.state>>>15,1|this.state);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}range(e,t){return e+(t-e)*this.next()}vary(e,t){return e*(1+t*(this.next()*2-1))}noise(){return this.next()*2-1}},iy=class{low=0;band=0;high=0;k=1;a1=0;a2=0;a3=0;s1=0;s2=0;constructor(e,t=Math.SQRT1_2){this.set(e,t)}set(e,t=Math.SQRT1_2){let n=Math.tan(Math.PI*Ev(e,5,wv*.45)/wv);this.k=1/t,this.a1=1/(1+n*(n+this.k)),this.a2=n*this.a1,this.a3=n*this.a2}run(e){let t=e-this.s2,n=this.a1*this.s1+this.a2*t,r=this.s2+this.a2*this.s1+this.a3*t;this.s1=2*n-this.s1,this.s2=2*r-this.s2,this.low=r,this.band=n*this.k,this.high=e-this.band-r}};function ay(e,t,n,r){let i=new Float32Array(e),a=new iy(n),o=new iy(r),s=0;for(let n=-512;n<e;n++)a.run(t.noise()),o.run(a.high),n<0||(i[n]=o.low,s+=o.low*o.low);let c=1/Math.sqrt(s/e+1e-12);for(let t=0;t<e;t++)i[t]*=c;return i}function oy(e,t,n){return e<0?0:e<t?Math.sin(Math.PI/2*(e/t))**2:Math.exp(-6.908*(e-t)/n)}function sy(e,t,n){let r=Math.round((n.at??0)*wv),i=Math.min(e.length-r,Math.ceil((n.attack+n.decay*1.2)*wv));if(i<=0)return;let a=ay(Math.max(i,2400),t,n.low,n.high);for(let t=0;t<i;t++)e[r+t]+=a[t]*n.gain*oy(t/wv,n.attack,n.decay)}function cy(e,t){let n=Math.round((t.at??0)*wv),r=Math.min(e.length-n,Math.ceil(t.decay*1.2*wv)),i=0;for(let a=0;a<r;a++){let r=a/wv;i+=Tv*(t.to+(t.from-t.to)*Math.exp(-r/t.glide))/wv,e[n+a]+=Math.sin(i)*t.gain*oy(r,.002,t.decay)}}function ly(e,t,n,r,i=8e-4){let a=Math.round(n*wv),o=Math.max(1,Math.round(i*wv));for(let n of t){let t=Math.min(e.length-a,o+Math.ceil(n.decay*1.2*wv)),i=Tv*n.frequency/wv,s=Math.cos(i),c=Math.sin(i),l=Math.exp(-6.908/(n.decay*wv)),u=0,d=r*n.gain;for(let n=0;n<t;n++){e[a+n]+=n<o?u*Math.sin(Math.PI/2*n/o)**2:u;let t=u*s+d*c;d=d*s-u*c,u=t,n>=o&&(u*=l,d*=l)}}}function uy(e,t,n){let r=0;for(;;){if((r+=-Math.log(1-t.next())/n.density)>=n.duration)return;if(t.next()<r/n.duration)continue;let i=Math.round(((n.at??0)+r)*wv),a=n.low*(n.high/n.low)**t.next(),o=t.range(.0015,.006),s=n.gain*(.15+.85*t.next()**3),c=Math.min(e.length-i,Math.ceil(o*wv)),l=Tv*a/wv;for(let t=0;t<c;t++)e[i+t]+=Math.sin(l*t)*s*oy(t/wv,2e-4,o)}}function dy(e,t,n){let r=Math.round((n.at??0)*wv),i=Math.min(e.length-r,Math.ceil(n.duration*wv)),[a,o,s]=n.frequencies,c=new iy(a,n.q),l=1;for(let u=0;u<i;u++){let d=u/i,f=d<n.peak,p=f?d/n.peak:(d-n.peak)/(1-n.peak);if(u%32==0){let e=f?a*(o/a)**p:o*(s/o)**p;c.set(e,n.q),l=Math.sqrt(wv*n.q/(Math.PI*e))*1.7}c.run(t.noise());let m=f?Math.sin(Math.PI/2*p)**2:Math.cos(Math.PI/2*p)**2;e[r+u]+=c.band*l*n.gain*m}}function fy(e){let t=Math.min(e.length,Math.round(.05*wv)),n=new iy(130),r=new Float32Array(e.length),i=0,a=0;for(let o=0;o<e.length;o++)n.run(e[o]),r[o]=n.high*n.high,(i+=r[o]-(o>=t?r[o-t]:0))>a&&(a=i);return Math.sqrt(a/t)}var py=.2;function my(e){let t=Math.round(.008*wv);for(let n of e){let e=new iy(28),r=n.length;for(let i=0;i<r;i++)e.run(n[i]),n[i]=e.high*Math.min(1,i/24,(r-1-i)/t)}return gy(e)}function hy(e){for(let t of e){let e=new iy(28);for(let n=Math.max(0,t.length-wv);n<t.length;n++)e.run(t[n]);for(let n=0;n<t.length;n++)e.run(t[n]),t[n]=e.high}return gy(e)}function gy(e){let t=0,n=0;for(let r of e){t=Math.max(t,fy(r));for(let e of r)n=Math.max(n,Math.abs(e))}let r=Math.min(py/(t+1e-9),.98/(n+1e-9));for(let t of e)for(let e=0;e<t.length;e++)t[e]*=r;return e}function _y(e,t){let n=e.length-t,r=e.slice(0,t);for(let i=0;i<n;i++){let a=i/n*Math.PI/2;r[i]=e[i]*Math.sin(a)+e[t+i]*Math.cos(a)}return r}function vy(e,t,n){let r=Array.from({length:t},()=>n.next()),i=new Float32Array(e);for(let n=0;n<e;n++){let a=n/e*t,o=Math.floor(a),s=a-o,c=s*s*(3-2*s);i[n]=ey(r[o%t],r[(o+1)%t],c)}return i}var yy=[1,1.52,2.21,2.93,3.77,5.08,6.83,9.1];function by(e,t,n,r){return yy.map((i,a)=>({frequency:e.vary(t*i,.025),gain:e.range(.55,1)*r**a,decay:n*e.range(.8,1.2)/(1+a*.45)}))}function xy(e,t){let n=ny(.26),r=t>.5?[{at:0,gain:1}]:[{at:0,gain:.8},{at:e.range(.048,.066),gain:.62}];for(let i of r){let{at:r}=i;sy(n,e,{at:r,attack:5e-4,decay:.022,gain:.13*i.gain,low:1700,high:e.vary(5200,.2)}),sy(n,e,{at:r,attack:.0012,decay:e.vary(.085,.2),gain:.5*i.gain,low:e.vary(330,.15),high:e.vary(ey(1250,1700,t),.18)}),sy(n,e,{at:r,attack:.002,decay:.12,gain:.3*i.gain,low:110,high:e.vary(430,.15)}),cy(n,{at:r,from:e.vary(135,.1),to:e.vary(64,.1),glide:.022,decay:e.vary(ey(.1,.12,t),.12),gain:ey(.36,.44,t)*i.gain})}return sy(n,e,{at:r[r.length-1].at+.028,attack:.018,decay:e.vary(.11,.25),gain:e.range(.035,.075),low:1300,high:e.vary(4300,.2)}),uy(n,e,{at:.004,duration:.13,density:260,gain:e.range(.06,.13),low:1800,high:7e3}),my([n])}function Sy(e,t,n,r){dy(e,t,{at:n,duration:t.range(.16,.22),peak:.35,frequencies:[900,1900,1100],q:.7,gain:r}),uy(e,t,{at:n+.02,duration:.14,density:180,gain:r*.5,low:1200,high:4200})}function Cy(e,t,n,r){sy(e,t,{at:n,attack:8e-4,decay:.05,gain:.42*r,low:500,high:t.vary(2400,.15)}),ly(e,[{frequency:t.vary(132,.05),gain:1,decay:.24},{frequency:t.vary(207,.05),gain:.7,decay:.2},{frequency:t.vary(338,.05),gain:.45,decay:.16},{frequency:t.vary(561,.05),gain:.25,decay:.1}],n,.42*r,.0015)}var wy=Math.round(.5*wv);function Ty(e){let t=7*wv;return hy([0,1].map(n=>{let r=new ry(e+n*101),i=ay(t+wy,r,45,210),a=ay(t+wy,r,160,900),o=ay(t+wy,r,700,5200),s=new Float32Array(t+wy);for(let e=0;e<s.length;e++)s[e]=i[e]*.75+a[e]*.6+o[e]*.3;let c=_y(s,t),l=vy(t,58,r),u=vy(t,6,r);for(let e=0;e<t;e++)c[e]*=(.6+.55*l[e])*(.75+.4*u[e]);return c}))}function Ey(e){let t=Math.round(2.6*wv);return hy([0,1].map(n=>{let r=new ry(e+n*101),i=ay(t+wy,r,240,1300),a=ay(t+wy,r,900,4200),o=new Float32Array(t+wy),s=vy(o.length,150,r);for(let e=0;e<o.length;e++)o[e]=i[e]*(.35+.65*s[e])+a[e]*.42*(.5+.5*s[e]);for(let e=0;e<2.9;e+=.3)uy(o,r,{at:e,duration:.3,density:420,gain:.8,low:1300,high:6e3});return _y(o,t)}))}function e2(e){let t=3*wv;return hy([0,1].map(n=>{let r=new ry(e+n*101),i=_y(ay(t+wy,r,500,2600),t),a=_y(t2(t+wy,r,1720,9),t),o=vy(t,66,r),s=new Float32Array(t),c=Math.round(176*t/wv),l=[1,2,3,4,6].map((e,i)=>({step:Math.PI*2*(c*e+(n?i:0))/t,gain:[.5,.42,.24,.13,.07][i],phase:r.range(0,Math.PI*2)}));for(let e=0;e<t;e++){let t=0;for(let n of l)t+=Math.sin(n.step*e+n.phase)*n.gain;let n=.55+.45*o[e];s[e]=t*.5*n+i[e]*.36*ey(1,n,.6)+a[e]*.16}return s}))}function t2(e,t,n,r){let i=new iy(n,r),a=new Float32Array(e);for(let n=-2e3;n<e;n++)i.run(t.noise()),n>=0&&(a[n]=i.band*6);return a}function n2(e){let t=11*wv,n=vy(t,5,new ry(e+7));return hy([0,1].map(r=>{let i=new ry(e+r*101),a=_y(ay(t+wy,i,55,330),t),o=_y(ay(t+wy,i,350,1150),t),s=vy(t,9,i),c=new Float32Array(t);for(let e=0;e<t;e++)c[e]=a[e]*(.75+.25*n[e])+o[e]*(.1+.16*s[e]**2);return c}))}var r2={D3:146.83,A3:220,D4:293.66,Fs4:369.99,A4:440,D5:587.33,E5:659.26,A5:880,D6:1174.66,E6:1318.51,Fs6:1479.98};function i2(e,t,n,r,i,a){e.forEach((e,o)=>{let s=r*Math.sqrt(o?(1+a)/2:(1-a)/2)*Math.SQRT2,c=t*(o?1.0007:.9993);ly(e,[{frequency:c,gain:1,decay:i},{frequency:c*2,gain:.26,decay:i*.55},{frequency:c*3.01,gain:.1,decay:i*.3},{frequency:c*5.4,gain:.045,decay:.09}],n,s,.004)})}function a2(e,t,n){return[0,1].map(()=>{let r=ny(t),i=new iy(n),a=0;for(let t=0;t<r.length;t++){let o=t/r.length;t%64==0&&i.set(n*(1-.75*o)),i.run(e.noise()),r[t]=i.low*Math.min(1,t/480)*Math.exp(-6.9*o)*(1-o),a+=r[t]*r[t]}let o=1/Math.sqrt(a);for(let e=0;e<r.length;e++)r[e]*=o;return r})}var o2={windLoop:[1,()=>Ty(11)],scrapeLoop:[1,()=>Ey(23)],zipLoop:[1,()=>e2(37)],cityLoop:[1,()=>n2(53)],uiClick:[1,function(e){let t=ny(.16);return sy(t,e,{attack:6e-4,decay:.022,gain:.3,low:900,high:4500}),ly(t,[{frequency:587,gain:1,decay:.09},{frequency:1175,gain:.35,decay:.05}],0,.4,.0015),cy(t,{from:230,to:120,glide:.012,decay:.06,gain:.3}),my([t])}],uiHover:[1,function(e){let t=ny(.07);return ly(t,[{frequency:1480,gain:.5,decay:.035},{frequency:2217,gain:.2,decay:.02}],0,.4,.0015),sy(t,e,{attack:.001,decay:.012,gain:.12,low:1500,high:5e3}),my([t])}],jog:[8,e=>xy(e,0)],sprint:[8,e=>xy(e,1)],jump:[4,function(e){let t=ny(.42);return sy(t,e,{attack:.004,decay:.1,gain:.36,low:300,high:e.vary(1500,.15)}),cy(t,{from:105,to:70,glide:.03,decay:.12,gain:.4}),sy(t,e,{at:.012,attack:.022,decay:.12,gain:.16,low:1200,high:4800}),uy(t,e,{at:.01,duration:.12,density:340,gain:.12,low:2e3,high:7e3}),dy(t,e,{at:.035,duration:.34,peak:.32,frequencies:[380,1050,520],q:.8,gain:.05}),Sy(t,e,.04,.03),my([t])}],softLanding:[4,function(e){let t=ny(.42),n=e.range(.016,.03);for(let[r,i]of[[0,1],[n,.75]])sy(t,e,{at:r,attack:8e-4,decay:.03,gain:.14*i,low:1500,high:5500}),sy(t,e,{at:r,attack:.0015,decay:.12,gain:.46*i,low:260,high:e.vary(1300,.15)}),sy(t,e,{at:r,attack:.003,decay:.19,gain:.34*i,low:85,high:380}),cy(t,{at:r,from:125,to:e.vary(54,.08),glide:.03,decay:.19,gain:.5*i});return Sy(t,e,.05,.028),uy(t,e,{at:.01,duration:.22,density:300,gain:.12,low:1700,high:6500}),my([t])}],hardLanding:[3,function(e){let t=ny(.8),n=e.range(.02,.034);for(let[r,i]of[[0,1],[n,.8]])sy(t,e,{at:r,attack:8e-4,decay:.045,gain:.2*i,low:1300,high:5200}),sy(t,e,{at:r,attack:.002,decay:.18,gain:.5*i,low:200,high:e.vary(1150,.15)}),sy(t,e,{at:r,attack:.004,decay:.3,gain:.4*i,low:65,high:300}),cy(t,{at:r,from:118,to:e.vary(43,.06),glide:.045,decay:.34,gain:.66*i});return ly(t,[{frequency:e.vary(88,.05),gain:1,decay:.36},{frequency:e.vary(141,.05),gain:.5,decay:.26}],.004,.13,.006),Sy(t,e,.06,.045),sy(t,e,{at:.13,attack:.05,decay:.28,gain:.09,low:700,high:3400}),uy(t,e,{at:.01,duration:.45,density:380,gain:.16,low:1500,high:6500}),my([t])}],metalStep:[7,function(e){let t=ny(.5);sy(t,e,{attack:6e-4,decay:.03,gain:.2,low:1500,high:6500}),sy(t,e,{attack:.001,decay:e.vary(.08,.2),gain:.4,low:300,high:e.vary(2e3,.15)}),cy(t,{from:170,to:e.vary(92,.1),glide:.02,decay:.12,gain:.35}),ly(t,by(e,214,e.vary(.3,.2),.86),0,e.range(.13,.2));let n=e.range(.03,.055);return ly(t,by(e,1180,.09,.7),n,e.range(.02,.045)),sy(t,e,{at:.035,attack:.015,decay:.09,gain:.05,low:1800,high:6e3}),my([t])}],wallStep:[6,function(e){let t=ny(.26);return sy(t,e,{attack:6e-4,decay:.03,gain:.16,low:1900,high:6200}),sy(t,e,{attack:.001,decay:e.vary(.07,.2),gain:.48,low:450,high:e.vary(2300,.15)}),ly(t,[{frequency:e.vary(168,.06),gain:1,decay:.12},{frequency:e.vary(291,.06),gain:.6,decay:.09},{frequency:e.vary(452,.06),gain:.35,decay:.07}],0,.3),sy(t,e,{at:.022,attack:.02,decay:e.vary(.15,.2),gain:e.range(.08,.14),low:1100,high:4600}),uy(t,e,{at:.01,duration:.14,density:320,gain:.1,low:2e3,high:7500}),my([t])}],slideStart:[3,function(e){let t=ny(.55);return cy(t,{from:115,to:58,glide:.03,decay:.17,gain:.5}),sy(t,e,{attack:.003,decay:.16,gain:.4,low:180,high:1e3}),sy(t,e,{at:.01,attack:.035,decay:.4,gain:.34,low:500,high:e.vary(2700,.12)}),uy(t,e,{at:.02,duration:.4,density:520,gain:.18,low:1400,high:6e3}),my([t])}],slideEnd:[2,function(e){let t=ny(.34);return sy(t,e,{attack:.03,decay:.12,gain:.2,low:700,high:3e3}),sy(t,e,{at:.075,attack:.0015,decay:.09,gain:.4,low:280,high:1400}),cy(t,{at:.075,from:120,to:66,glide:.025,decay:.12,gain:.4}),uy(t,e,{duration:.18,density:320,gain:.12,low:1600,high:6e3}),my([t])}],vault:[3,function(e){let t=ny(.6);return Cy(t,e,0,1),Cy(t,e,e.range(.03,.05),.55),dy(t,e,{at:.04,duration:.42,peak:.4,frequencies:[420,1250,560],q:.8,gain:.062}),Sy(t,e,.08,.035),my([t])}],mantle:[2,function(e){let t=ny(.85);return Cy(t,e,0,.85),Cy(t,e,e.range(.045,.07),.7),sy(t,e,{at:.12,attack:.09,decay:.36,gain:.1,low:600,high:2800}),Sy(t,e,.16,.045),Sy(t,e,.36,.035),sy(t,e,{at:.46,attack:.002,decay:.09,gain:.22,low:280,high:1500}),cy(t,{at:.46,from:110,to:66,glide:.025,decay:.12,gain:.26}),uy(t,e,{at:.14,duration:.5,density:260,gain:.1,low:1800,high:6500}),my([t])}],zipAttach:[1,function(e){let t=ny(.9);return sy(t,e,{attack:5e-4,decay:.03,gain:.34,low:1200,high:6e3}),ly(t,by(e,392,.42,.82),0,.2),ly(t,by(e,523,.3,.8),.052,.16),sy(t,e,{at:.052,attack:5e-4,decay:.04,gain:.26,low:900,high:5e3}),cy(t,{from:150,to:82,glide:.03,decay:.16,gain:.4}),dy(t,e,{at:.02,duration:.6,peak:.04,frequencies:[3400,2900,700],q:7,gain:.028}),my([t])}],zipRelease:[1,function(e){let t=ny(.5);return sy(t,e,{attack:5e-4,decay:.03,gain:.3,low:1e3,high:5500}),ly(t,by(e,466,.26,.8),0,.18),dy(t,e,{at:.03,duration:.36,peak:.3,frequencies:[450,1100,500],q:.8,gain:.045}),Sy(t,e,.05,.03),my([t])}],checkpoint:[1,function(){let e=[ny(1.5),ny(1.5)];return i2(e,r2.A5,0,.5,.95,-.25),i2(e,r2.E6,.105,.42,1.25,.25),i2(e,r2.A4,0,.16,.8,0),my(e)}],fall:[1,function(e){let t=[ny(1.1),ny(1.1)];for(let n of t)dy(n,e,{duration:1.05,peak:.45,frequencies:[350,1300,260],q:.9,gain:.4}),cy(n,{at:.04,from:130,to:42,glide:.24,decay:.95,gain:.35});return my(t)}],respawn:[1,function(e){let t=[ny(1.2),ny(1.2)];for(let n of t)dy(n,e,{duration:.42,peak:.78,frequencies:[420,2100,900],q:.8,gain:.2});return i2(t,r2.A4,.3,.3,.8,0),i2(t,r2.E5,.3,.1,.7,0),my(t)}],finish:[1,function(){let e=[ny(4.2),ny(4.2)];i2(e,r2.D5,0,.46,1.5,-.3),i2(e,r2.A5,.14,.44,1.7,.3),i2(e,r2.Fs6,.28,.36,2.3,0),i2(e,r2.D6,.28,.2,2.1,0);let t=[[r2.D3,.2],[r2.A3,.17],[r2.D4,.15],[r2.Fs4,.12],[r2.A4,.09]];return e.forEach((e,n)=>{t.forEach(([t,r],i)=>{let a=t*(1+(i%2===n?1:-1)*.0011);ly(e,[{frequency:a,gain:1,decay:3.4},{frequency:a*2,gain:.3,decay:2.8},{frequency:a*3,gain:.1,decay:2.2}],.26,r,.35)})}),my(e)}],horn:[3,function(e){let t=e.range(.28,.6),n=ny(t+.3),r=e.range(330,420),i=new iy(620,.6);for(let e=0;e<n.length;e++){let a=e/wv,o=0;for(let e of[r,r*1.26])for(let t=1;t<=5;t++)o+=Math.sin(Math.PI*2*e*t*a)/t;i.run(o*Math.min(1,a/.04)*Math.min(1,Math.max(0,(t-a)/.06))),n[e]=i.low}return my([n])}],roofReflections:[1,function(e){return[0,1].map(()=>{let t=ny(.4);for(let n=0;n<26;n++){let n=.011+.33*e.next()**1.7;sy(t,e,{at:n,attack:8e-4,decay:.012,gain:Math.exp(-n*13)*e.range(.3,1)*(e.next()<.5?-1:1),low:220,high:2600})}let n=0;for(let e of t)n+=e*e;let r=1/Math.sqrt(n);for(let e=0;e<t.length;e++)t[e]*=r;return t})}],hall:[1,e=>a2(e,1.7,5200)]},s2=class{sounds=new Map;queue=[];constructor(){for(let e of Object.keys(o2))for(let t=0;t<o2[e][0];t++)this.queue.push({name:e,variant:t})}get complete(){return this.queue.length===0}bake(e){let t=performance.now()+e;do{let e=this.queue.shift();if(!e)return;let t=(0,o2[e.name][1])(new ry(this.seedFor(e.name)+e.variant*7919)),n=new AudioBuffer({length:t[0].length,numberOfChannels:t.length,sampleRate:wv});t.forEach((e,t)=>n.copyToChannel(e,t));let r=this.sounds.get(e.name);r?r.push(n):this.sounds.set(e.name,[n])}while(performance.now()<t)}get(e){return this.sounds.get(e)}seedFor(e){let t=0x811c9dc5;for(let n=0;n<e.length;n++)t=Math.imul(t^e.charCodeAt(n),16777619);return t>>>0}},c2=class{target=NaN;param;context;timeConstant;constructor(e,t,n){this.param=e,this.context=t,this.timeConstant=n}to(e,t=this.timeConstant){let n=Math.abs(e-this.target);n===0||e!==0&&n<Math.abs(this.target)*.015||(this.target=e,this.param.setTargetAtTime(e,this.context.currentTime,t))}},l2=10,u2=5,d2=.7,f2=class{world;ambience;cues;foley;volume;voices;lastVariant=new Map;context;bank;constructor(e,t){this.context=e,this.bank=t;let n=new DynamicsCompressorNode(e,{threshold:-20,knee:14,ratio:2.5,attack:.006,release:.16}),r=new DynamicsCompressorNode(e,{threshold:-5,knee:2,ratio:20,attack:.001,release:.09}),i=new GainNode(e,{gain:d2}),a=new WaveShaperNode(e,{curve:m2()});this.volume=new GainNode(e,{gain:0}),n.connect(r).connect(i).connect(a).connect(this.volume).connect(e.destination),this.world=new GainNode(e),this.ambience=new GainNode(e),this.cues=new GainNode(e),this.foley=new GainNode(e),this.foley.connect(this.world);for(let e of[this.world,this.ambience,this.cues])e.connect(n);this.addReverb(`roofReflections`,.2,this.foley,this.world),this.addReverb(`hall`,.3,this.cues,n),this.voices={foley:Array.from({length:l2},()=>this.createVoice(this.foley)),cue:Array.from({length:u2},()=>this.createVoice(this.cues))}}setVolume(e){this.volume.gain.setTargetAtTime(e*e,this.context.currentTime,.03)}play(e,t){let n=this.bank.get(e);if(!n)return;let r=t.priority??0,i=this.context.currentTime,a=p2(this.voices[t.bus??`foley`],r,i);if(!a)return;let o=a.source!==null&&a.endsAt>i,s=o?i+.012:i,{gain:c}=a.gain;c.cancelScheduledValues(i),o&&(c.setTargetAtTime(0,i,.0025),a.source?.stop(s)),c.setValueAtTime(ty(t.level),s),a.input.frequency.setValueAtTime(t.cutoff??2e4,s),a.pan.pan.setValueAtTime(t.pan??0,s);let l=n[this.pickVariant(e,n.length)],u=t.rate??1,d=new AudioBufferSourceNode(this.context,{buffer:l,playbackRate:u});d.connect(a.input),d.start(s),a.source=d,a.priority=r,a.endsAt=s+l.duration/u}loop(e){let t=new AudioBufferSourceNode(this.context,{buffer:this.bank.get(e)?.[0]??null,loop:!0});return t.start(),t}addReverb(e,t,n,r){let i=new ConvolverNode(this.context,{buffer:this.bank.get(e)?.[0]??null,disableNormalization:!0});n.connect(i).connect(new GainNode(this.context,{gain:t})).connect(r)}createVoice(e){let t=new BiquadFilterNode(this.context,{type:`lowpass`,frequency:2e4,Q:-3}),n=new GainNode(this.context,{gain:0}),r=new StereoPannerNode(this.context);return t.connect(n).connect(r).connect(e),{input:t,gain:n,pan:r,source:null,endsAt:0,priority:0}}pickVariant(e,t){if(t===1)return 0;let n=this.lastVariant.get(e)??-1,r=Math.floor(Math.random()*(n<0?t:t-1));return n>=0&&r>=n&&r++,this.lastVariant.set(e,r),r}};function p2(e,t,n){let r=null;for(let i of e){if(i.endsAt<=n)return i;i.priority>t||(!r||i.priority<r.priority||i.priority===r.priority&&i.endsAt<r.endsAt)&&(r=i)}return r}function m2(){let e=new Float32Array(4097),t=.7;for(let n=0;n<e.length;n++){let r=n/(e.length-1)*2-1,i=Math.abs(r),a=i<=t?i:t+.24*Math.tanh((i-t)/.24);e[n]=Math.sign(r)*a}return e}var h2=[[50,57,64,66,69],[47,54,62,66,69],[43,50,59,66,69],[45,52,59,64,69]],g2=[.3,.24,.17,.14,.12],_2=9,v2=1.1,y2=2.4,b2=.9,x2=class{context;voices=[];level;brightness;chord=0;nextChange;constructor(e,t){this.context=e;let n=new GainNode(e,{gain:0}),r=new BiquadFilterNode(e,{type:`lowpass`,frequency:500,Q:-3});r.connect(n).connect(t),this.level=new c2(n.gain,e,1.2),this.brightness=new c2(r.frequency,e,1.5);let i=new PeriodicWave(e,{real:[0,0,0,0,0,0],imag:[0,1,.34,.16,.06,.03],disableNormalization:!0});h2[0].forEach((t,n)=>{let a=new GainNode(e,{gain:g2[n]}),o=new ChannelMergerNode(e,{numberOfInputs:2}),s=[-1,1].map(r=>{let a=r*(3.2-n*.35),s=new OscillatorNode(e,{type:`custom`,periodicWave:i,frequency:S2(t),detune:a});return s.connect(o,0,r<0?0:1),s.start(),s});o.connect(a).connect(r),this.voices.push({oscillators:s,gain:a,note:t})}),this.nextChange=e.currentTime+_2}update(e){this.level.to(e*.022),this.brightness.to(420+1100*e),this.context.currentTime<this.nextChange||(this.chord=(this.chord+1)%h2.length,this.nextChange=this.context.currentTime+_2,this.voices.forEach((e,t)=>this.moveVoice(e,t,h2[this.chord][t])))}moveVoice(e,t,n){if(n===e.note)return;e.note=n;let r=this.context.currentTime+t*b2,{gain:i}=e.gain;i.setValueAtTime(g2[t],r),i.linearRampToValueAtTime(0,r+v2);for(let t of e.oscillators)t.frequency.setValueAtTime(S2(n),r+v2);i.linearRampToValueAtTime(g2[t],r+v2+y2)}},S2=e=>440*2**((e-69)/12),C2=10,w2=.09,T2=e=>(Math.random()*2-1)*e,E2=class{context;mixer;pad;windGain;windTone;airGain;airTone;slideGain;slideTone;brushGain;brushPan;zipGain;zipRate;cityGain;paused=!1;flow=0;padRest=0;wallSide=0;quietUntil=0;untilHorn=14;constructor(e,t){this.context=e,this.mixer=new f2(e,t);let{world:n,ambience:r}=this.mixer,i=(t,n,r)=>new BiquadFilterNode(e,{type:t,frequency:n,Q:r}),a=()=>new GainNode(e,{gain:0}),o=this.mixer.loop(`windLoop`),s=i(`lowpass`,300,-3),c=a();o.connect(s).connect(c).connect(n);let l=i(`bandpass`,1500,.7),u=a();o.connect(l).connect(u).connect(n),this.windGain=new c2(c.gain,e,.16),this.windTone=new c2(s.frequency,e,.16),this.airGain=new c2(u.gain,e,.2),this.airTone=new c2(l.frequency,e,.2);let d=this.mixer.loop(`scrapeLoop`),f=i(`lowpass`,1500,-3),p=a();d.connect(f).connect(p).connect(n);let m=i(`highpass`,900,-3),h=a(),g=new StereoPannerNode(e);d.connect(m).connect(h).connect(g).connect(n),this.slideGain=new c2(p.gain,e,.045),this.slideTone=new c2(f.frequency,e,.08),this.brushGain=new c2(h.gain,e,.06),this.brushPan=new c2(g.pan,e,.01);let _=this.mixer.loop(`zipLoop`),v=a();_.connect(v).connect(n),this.zipGain=new c2(v.gain,e,.07),this.zipRate=new c2(_.playbackRate,e,.09);let y=a();this.mixer.loop(`cityLoop`).connect(y).connect(r),this.cityGain=new c2(y.gain,e,.8),this.cityGain.to(ty(-29)),this.pad=new x2(e,n)}setVolume(e){this.mixer.setVolume(Ev(e,0,1))}setPaused(e){if(e===this.paused)return;this.paused=e;let t=this.context.currentTime;this.mixer.world.gain.setTargetAtTime(+!e,t,e?.03:.08),this.mixer.ambience.gain.setTargetAtTime(e?.5:1,t,.15)}handle(e){if(!this.paused)switch(e.type){case`footstep`:this.footstep(e.side,e.speed,e.surface);break;case`jump`:this.jump(e.from);break;case`land`:this.land(e.impact);break;case`slide-start`:this.mixer.play(`slideStart`,{level:-7.5,rate:1+T2(.05),priority:1});break;case`slide-end`:this.mixer.play(`slideEnd`,{level:-11,rate:1+T2(.06)});break;case`wallrun-start`:this.wallSide=e.side,this.mixer.play(`wallStep`,{level:-6,rate:.93,pan:e.side*.3,priority:1}),this.quietUntil=this.context.currentTime+w2;break;case`vault`:this.mixer.play(`vault`,{level:-7,rate:1+T2(.05),priority:1});break;case`mantle`:this.mixer.play(`mantle`,{level:-8,rate:1+T2(.05),priority:1});break;case`zipline-start`:this.mixer.play(`zipAttach`,{level:-5,priority:1});break;case`zipline-end`:this.mixer.play(`zipRelease`,{level:-8,priority:1})}}update(e,t){if(this.paused)return;let n=Math.hypot(t.vx,t.vy,t.vz),r=n/C2,i=t.mode===`air`||t.mode===`zipline`,a=Ev((n-2.5)/7.5,0,2),o=i?1.5:1;this.windGain.to(Math.min(.2,.062*a**1.5*o)),this.windTone.to(260+620*a),this.airGain.to(Math.min(.17,.06*a**2*o)),this.airTone.to(1100+700*a);let s=t.mode===`slide`?Ev(t.speed/C2,0,1.2):0;this.slideGain.to(s>.05?.19*s**.8:0),s>0&&this.slideTone.to(650+2300*s);let c=t.mode===`wallrun`?Ev(r,0,1.2):0;this.brushGain.to(c*.08),c>0&&this.brushPan.to(t.wallSide*.55);let l=t.mode===`zipline`;this.zipGain.to(l?.04+.08*Ev(r,0,1.4):0),l&&this.zipRate.to(Ev(.45+.55*r,.5,1.6)),this.cityGain.to(ty(-29-7*Ev(r,0,1))),this.padRest=Math.max(0,this.padRest-e);let u=t.speed>4&&this.padRest===0;this.flow=Ev(this.flow+e*(u?.16:this.padRest>0?-.8:-.12),0,1),this.pad.update(this.flow),this.untilHorn-=e,this.untilHorn<0&&(this.untilHorn=22+Math.random()*30,this.mixer.play(`horn`,{level:-33,rate:.9+Math.random()*.2,pan:T2(.8),bus:`cue`}))}checkpoint(){this.mixer.play(`checkpoint`,{level:-11,bus:`cue`,priority:2})}finish(){this.padRest=6,this.mixer.play(`finish`,{level:-10,bus:`cue`,priority:2})}respawn(){this.mixer.play(`respawn`,{level:-16,bus:`cue`,priority:2})}fall(){this.mixer.play(`fall`,{level:-16,bus:`cue`,priority:2})}ui(e){e===`hover`?this.mixer.play(`uiHover`,{level:-21,rate:1+T2(.02),bus:`cue`}):this.mixer.play(`uiClick`,{level:-12,bus:`cue`,priority:1})}footstep(e,t,n){if(this.context.currentTime<this.quietUntil)return;let r=Ev((t-2)/8,0,1.1),i=ey(-21,-6.5,Math.sqrt(r))+T2(1.3),a=1+e*.012+T2(.045),o=ey(2600,9e3,r)*(1+T2(.2));if(n===`metal`)this.mixer.play(`metalStep`,{level:i-1,rate:a,pan:e*.1,cutoff:o});else if(n===`wall`)this.mixer.play(`wallStep`,{level:i+.5,rate:a,pan:this.wallSide*.3,cutoff:o});else{let n=t+T2(.7)>7.6;this.mixer.play(n?`sprint`:`jog`,{level:n?i+1.5:i,rate:a,pan:e*.1,cutoff:o})}}jump(e){e===`wall`&&this.mixer.play(`wallStep`,{level:-5,rate:.9,pan:this.wallSide*.3,priority:1});let t=e===`ground`?-9:e===`zipline`?-15:-11;this.mixer.play(`jump`,{level:t+T2(1),rate:1+T2(.05),priority:1})}land(e){let t=Ev((e-1.5)/9,0,1.2);if(t===0)return;this.quietUntil=this.context.currentTime+w2;let n=1.08-.12*t+T2(.03);this.mixer.play(`softLanding`,{level:ey(-15,-5,Math.sqrt(t)),rate:n,cutoff:ey(1800,9e3,t),priority:1}),t>.45&&this.mixer.play(`hardLanding`,{level:ey(-14,-2,Ev((t-.45)/.6,0,1)),rate:n,priority:1})}},e4=class{bank;context=null;soundscape=null;volume=1;paused=!1;bakeTimer=0;disposed=!1;constructor(){let e=typeof AudioContext<`u`&&typeof AudioBuffer<`u`;this.bank=e?new s2:null,e&&(document.addEventListener(`visibilitychange`,this.followVisibility),this.bakeInBackground())}unlock(){if(this.bank&&!this.disposed){if(!this.context){try{this.context=new AudioContext({latencyHint:`interactive`,sampleRate:wv})}catch{return}this.buildWhenReady()}this.followVisibility()}}setVolume(e){this.volume=e,this.soundscape?.setVolume(e)}setPaused(e){this.paused=e,this.soundscape?.setPaused(e)}handle(e){this.soundscape?.handle(e)}update(e,t){this.soundscape?.update(e,t)}checkpoint(){this.soundscape?.checkpoint()}finish(){this.soundscape?.finish()}respawn(){this.soundscape?.respawn()}fall(){this.soundscape?.fall()}ui(e){this.soundscape?.ui(e)}dispose(){this.disposed=!0,window.clearTimeout(this.bakeTimer),document.removeEventListener(`visibilitychange`,this.followVisibility),this.context?.close().catch(()=>{}),this.context=null,this.soundscape=null}bakeInBackground=()=>{this.bank&&!this.disposed&&(this.bank.bake(4),this.bank.complete?this.buildWhenReady():this.bakeTimer=window.setTimeout(this.bakeInBackground,8))};buildWhenReady(){this.context&&this.bank?.complete&&!this.soundscape&&(this.soundscape=new E2(this.context,this.bank),this.soundscape.setVolume(this.volume),this.soundscape.setPaused(this.paused))}followVisibility=()=>{this.context&&(document.hidden?this.context.suspend():this.context.resume()).catch(()=>{})}},t4=.0021,n4=Math.PI/2-.02,r4=120,i4=150,a4={KeyW:`forward`,ArrowUp:`forward`,KeyS:`back`,ArrowDown:`back`,KeyA:`left`,ArrowLeft:`left`,KeyD:`right`,ArrowRight:`right`,ShiftLeft:`sprint`,ShiftRight:`sprint`,Space:`jump`,ControlLeft:`slide`,ControlRight:`slide`,KeyC:`slide`,KeyE:`action`},o4=class{yaw=0;pitch=0;sensitivity=1;invertY=!1;autoSprint=!1;enabled=!1;held=new Map;pressed=new Set;target;lockedAt=0;lockUsesPromise=!1;callbacks;listeners=new AbortController;constructor(e,t){this.target=e,this.callbacks=t;let{signal:n}=this.listeners;window.addEventListener(`keydown`,e=>this.onKeyDown(e),{signal:n}),window.addEventListener(`keyup`,e=>this.held.delete(e.code),{signal:n}),window.addEventListener(`blur`,()=>this.release(),{signal:n}),document.addEventListener(`mousemove`,e=>this.onMouseMove(e),{signal:n}),document.addEventListener(`pointerlockchange`,()=>{this.lockedAt=performance.now(),t.lockChanged(this.locked)},{signal:n}),document.addEventListener(`pointerlockerror`,()=>{this.lockUsesPromise||t.lockFailed()},{signal:n}),e.addEventListener(`contextmenu`,e=>e.preventDefault(),{signal:n})}get locked(){return document.pointerLockElement===this.target}async lock(){if(!this.locked)try{let e=this.target.requestPointerLock({unadjustedMovement:!0});this.lockUsesPromise=e instanceof Promise,await e}catch(e){if(!(e instanceof DOMException)||e.name!==`NotSupportedError`){this.callbacks.lockFailed();return}try{await this.target.requestPointerLock()}catch{this.callbacks.lockFailed()}}}unlock(){this.locked&&document.exitPointerLock()}release(){this.held.clear(),this.pressed.clear()}clearPresses(){this.pressed.clear()}setView(e,t){this.yaw=e,this.pitch=t}get wantsToMove(){return this.isHeld(`forward`)||this.isHeld(`back`)||this.isHeld(`left`)||this.isHeld(`right`)||this.pressed.has(`jump`)}sample(e){e.forward=Number(this.isHeld(`forward`))-Number(this.isHeld(`back`)),e.strafe=Number(this.isHeld(`right`))-Number(this.isHeld(`left`)),e.sprint=this.isHeld(`sprint`)!==this.autoSprint,e.jumpHeld=this.isHeld(`jump`),e.slideHeld=this.isHeld(`slide`),e.jumpPressed=this.pressed.has(`jump`),e.slidePressed=this.pressed.has(`slide`),e.actionPressed=this.pressed.has(`action`),e.yaw=this.yaw,e.pitch=this.pitch,this.pressed.clear()}dispose(){this.listeners.abort()}isHeld(e){for(let t of this.held.values())if(t===e)return!0;return!1}onKeyDown(e){let t=a4[e.code];this.enabled?e.code===`KeyR`&&!e.metaKey?(e.preventDefault(),e.repeat||this.callbacks.restart()):t&&(e.preventDefault(),e.repeat||(this.held.set(e.code,t),this.pressed.add(t))):t&&this.held.set(e.code,t)}onMouseMove(e){if(!this.enabled||!this.locked)return;let{movementX:t,movementY:n}=e;if(performance.now()-this.lockedAt<r4&&Math.max(Math.abs(t),Math.abs(n))>i4)return;let r=t4*this.sensitivity;this.yaw-=t*r,this.pitch-=n*r*(this.invertY?-1:1),this.pitch=Math.min(n4,Math.max(-n4,this.pitch))}},X={step:1/120,radius:.35,footRadius:.27,standHeight:1.8,crouchHeight:.95,stepHeight:.38,airStepHeight:.25,walkSpeed:3.2,jogSpeed:6,sprintSpeed:10,crouchSpeed:3.2,backwardSpeed:4.4,strafeSpeed:5.6,acceleration:34,sprintAcceleration:4.6,overspeedDrag:3.2,friction:30,turnRateSlow:18,turnRateFast:8.5,airAcceleration:15,airSpeedFloor:5.5,jumpVelocity:8.2,gravityRise:21,gravityFall:25,gravityCut:48,terminalVelocity:42,coyoteTime:.13,jumpBuffer:.15,rampLift:.65,hardLanding:17,hardLandingKeep:.62,slideMinSpeed:4.6,slideBoost:1.5,slideMaxBoosted:11.6,slideBoostCooldown:1.1,slideFriction:3.6,slideEndSpeed:3.6,slideMinTime:.42,slideTurnRate:1.9,slideBuffer:.25,wallMinSpeed:5,wallReach:1,wallSpeed:9.4,wallMaxTime:1.65,wallEntryLift:1.4,wallGravityStart:3,wallGravityEnd:9,wallJumpUp:7.6,wallJumpOut:6.1,wallCoyote:.2,vaultMinHeight:.4,vaultMaxHeight:1.5,vaultMaxDepth:2.4,vaultReach:1.15,vaultReachPerSpeed:.11,vaultMinSpeed:6.5,vaultBuffer:.28,mantleMinHeight:.25,mantleMaxHeight:2.15,mantleReach:.4,ziplineReach:1.45,ziplineHang:2.12,ziplineStartSpeed:8,ziplineAcceleration:6.5,ziplineMaxSpeed:19,ziplineExitKeep:.62},s4=e=>e.wallRun,c4=class{wallRun=null;traversal=null;ride=null;body;world;ziplines;usedWalls=new Set;lastWall=null;rideCooldown=0;constructor(e,t){this.body=e,this.world=e.world,this.ziplines=t}reset(){this.wallRun=null,this.traversal=null,this.ride=null,this.lastWall=null,this.rideCooldown=0,this.usedWalls.clear()}tick(e){this.lastWall&&(this.lastWall.age+=e),this.rideCooldown=Math.max(0,this.rideCooldown-e)}touchedGround(){this.usedWalls.clear(),this.lastWall=null}tryWallRun(e){let t=this.body,n=t.speed;if(n<X.wallMinSpeed||t.vy<-11)return!1;let r={x:t.vx/n,z:t.vz/n},i=this.findWall(r,1)??this.findWall(r,-1);if(!i)return!1;let{normalX:a,normalZ:o}=i.ray,s=-o,c=a;s*r.x+c*r.z<0&&(s=-s,c=-c);let l=s*r.x+c*r.z,u=t.vx*a+t.vz*o;if(l<.5||u>1||e.x*s+e.z*c<.15)return!1;let d=l4(i.ray);if(this.usedWalls.has(d))return!1;this.usedWalls.add(d);let f=a*-c+o*s<0?1:-1;this.wallRun={side:f,normalX:a,normalZ:o,alongX:s,alongZ:c,time:0};let p=Math.max(n*(.55+.45*l),X.wallMinSpeed+2);return t.vx=s*p,t.vz=c*p,t.vy=t.vy<0?Math.max(t.vy*.25,-1.5)+X.wallEntryLift:Math.min(t.vy*.25+X.wallEntryLift,2.9),!0}updateWallRun(e,t,n){let r=this.wallRun,i=this.body;if(!r)return!1;r.time+=e;let a=r.time/X.wallMaxTime,o=i.vx*r.alongX+i.vz*r.alongZ;o=f4(o,Math.max(X.wallSpeed,o-1.5*e),7*e);let s=u4(X.wallGravityStart,X.wallGravityEnd,a*a);i.vy-=s*e;let c=this.wallGap(r),l=c!==null&&c>X.radius+.06?4.5:1.2;i.vx=r.alongX*o-r.normalX*l,i.vz=r.alongZ*o-r.normalZ*l;let u=i.move(e),d=i.vx*r.alongX+i.vz*r.alongZ;i.vx=r.alongX*d,i.vz=r.alongZ*d;let f=this.wallGap(r)!==null,p=t.x*r.normalX+t.z*r.normalZ>.85,m=u||!f||!n||p||a>=1||d<X.wallMinSpeed-1;return m&&this.endWallRun(),!m}tryWallJump(e){let t=this.wallRun??(this.lastWall&&this.lastWall.age<X.wallCoyote?this.lastWall:null);if(!t)return!1;let n=this.body,r=Math.max(n.speed,X.wallSpeed*.9),i=Math.max(0,e.x*t.normalX+e.z*t.normalZ),a=r*u4(.55,.92,Math.max(.35,e.x*t.alongX+e.z*t.alongZ)),o=X.wallJumpOut+i*2.2;return n.vx=t.alongX*a+t.normalX*o,n.vz=t.alongZ*a+t.normalZ*o,n.vy=X.wallJumpUp,this.wallRun=null,this.lastWall=null,!0}wallGap(e){let{x:t,y:n,z:r}=this.body,i=X.radius+X.wallReach+.4;for(let a of[0,1,2]){let o=this.world.raycast(t+e.alongX*a,n+.9,r+e.alongZ*a,-e.normalX,-e.normalZ,i,s4);if(o)return o.distance}return null}endWallRun(){let e=this.wallRun;e&&(this.lastWall={normalX:e.normalX,normalZ:e.normalZ,alongX:e.alongX,alongZ:e.alongZ,age:0},this.wallRun=null)}findWall(e,t){let n=this.body,r=-e.z*t,i=e.x*t;for(let t of[0,.7,1.6]){let a=Math.hypot(1,t),o=(r+e.x*t)/a,s=(i+e.z*t)/a,c=(X.radius+X.wallReach)*a,l=this.world.raycast(n.x,n.y+1.2,n.z,o,s,c,s4);if(!(!l||Math.abs(e.x*l.normalX+e.z*l.normalZ)>.86)&&!(-l.distance*(o*l.normalX+s*l.normalZ)>X.radius+X.wallReach)&&this.world.raycast(n.x,n.y+.3,n.z,o,s,c,s4))return{ray:l}}return null}findVault(e){let t=this.body,n=t.speed,r=e;if(n>2.5){let i={x:t.vx/n,z:t.vz/n};i.x*e.x+i.z*e.z>.4&&(r=i)}let i=X.radius+X.vaultReach+n*X.vaultReachPerSpeed,a=this.castForObstacle(r,i);if(!a)return null;let o=a.box,s=o.maxY-t.y;if(s<X.vaultMinHeight||s>X.vaultMaxHeight||r.x*a.normalX+r.z*a.normalZ>-.55)return null;let c=X.crouchHeight,l=o.maxY,u=X.radius-.05,d=a.exitDistance-a.distance,f=Math.max(n,X.vaultMinSpeed);if(d<=X.vaultMaxDepth){let e=a.exitDistance+X.radius+.15,n=a.distance+d/2,i=t.x+r.x*e,o=t.z+r.z*e,s=this.world.groundAt(i,o,X.footRadius,t.y-.7,l-.2);if(!s)return null;let p=s.y;if(this.world.isFree(i,o,u,p+.05,p+c)&&this.world.isFree(t.x+r.x*n,t.z+r.z*n,u,l+.02,l+c)){let n=(t.y+p)/2;return{kind:`vault`,direction:r,exitSpeed:f,endX:i,endY:p,endZ:o,duration:Math.max(.27,e/f),arc:Math.max(.25,(l-n)*.72)}}}let p=a.distance+X.radius+.25,m=t.x+r.x*p,h=t.z+r.z*p;return!this.world.isFree(m,h,u,l+.02,l+c)||!this.world.isFree(t.x,t.z,u,t.y+t.height,l+c)?null:{kind:`vault`,direction:r,endX:m,endZ:h,endY:l,arc:.12,duration:.2+s*.1,exitSpeed:Math.max(n*.92,5)}}findMantle(e,t){let n=this.body,r=X.radius+X.mantleReach+Math.min(.25,n.speed*.03),i=n.y+(n.vy>0?n.vy*n.vy/(2*X.gravityRise):0);for(let a=.15;a<X.mantleMaxHeight;a+=.3){let o=this.world.raycast(n.x,n.y+a,n.z,e.x,e.z,r);if(!o||e.x*o.normalX+e.z*o.normalZ>-.5)continue;let s=o.box.maxY,c=s-n.y;if(c<X.mantleMinHeight||c>X.mantleMaxHeight||n.vy>.5&&i>s+.12)continue;let l=o.distance+X.radius+.12,u=n.x+e.x*l,d=n.z+e.z*l,f=X.radius-.05;if(!this.world.isFree(u,d,f,s+.02,s+X.crouchHeight)||!this.world.isFree(n.x,n.z,f-.05,n.y+n.height,s+X.crouchHeight))continue;let p=l+1;if(this.world.groundAt(n.x+e.x*p,n.z+e.z*p,X.footRadius,s-1.5,s+.5))return{kind:`mantle`,direction:e,endX:u,endY:s,endZ:d,arc:0,duration:.17+.15*c,exitSpeed:Math.min(9,Math.max(4.2,t*(c<.9?.85:.68)))}}return null}startTraversal(e){let{x:t,y:n,z:r}=this.body;this.traversal={...e,time:0,startX:t,startY:n,startZ:r},this.body.grounded=!1,this.body.ground=null}updateTraversal(e){let t=this.traversal;if(!t)return!1;let n=this.body;t.time+=e;let r=Math.min(1,t.time/t.duration),i=r,a;t.kind===`vault`?a=u4(t.startY,t.endY,d4(r))+Math.sin(r*Math.PI)*t.arc:(a=u4(t.startY,t.endY,d4(Math.min(1,r/.78))),i=d4(Math.max(0,(r-.3)/.7)));let o=u4(t.startX,t.endX,i),s=u4(t.startZ,t.endZ,i);return n.vx=(o-n.x)/e,n.vy=(a-n.y)/e,n.vz=(s-n.z)/e,n.x=o,n.y=a,n.z=s,r<1||(n.vx=t.direction.x*t.exitSpeed,n.vz=t.direction.z*t.exitSpeed,n.vy=0,this.traversal=null,!1)}get traversalProgress(){return this.traversal?Math.min(1,this.traversal.time/this.traversal.duration):0}castForObstacle(e,t){let n=this.body,r=null;for(let i of[.25,.7])for(let a of[0,.25,-.25]){let o=this.world.raycast(n.x-e.z*a,n.y+i,n.z+e.x*a,e.x,e.z,t);o&&(!r||o.distance<r.distance)&&(r=o)}return r}findZipline(){if(this.rideCooldown>0)return null;let{x:e,y:t,z:n}=this.body,r=t+X.ziplineHang;for(let t of this.ziplines){let i=t.to.x-t.from.x,a=t.to.y-t.from.y,o=t.to.z-t.from.z,s=Math.hypot(i,a,o),c=((e-t.from.x)*i+(r-t.from.y)*a+(n-t.from.z)*o)/s,l=Math.min(s*.75,Math.max(0,c)),u=l/s;if(Math.hypot(e-t.from.x-i*u,(r-t.from.y-a*u)*.8,n-t.from.z-o*u)<X.ziplineReach)return{line:t,distance:l,length:s}}return null}startZipline(e){let{line:t,length:n}=e,r=(t.to.x-t.from.x)/n,i=(t.to.y-t.from.y)/n,a=(t.to.z-t.from.z)/n,o=this.body,s=o.vx*r+o.vy*i+o.vz*a;this.ride={line:t,length:n,dirX:r,dirY:i,dirZ:a,distance:e.distance,speed:Math.min(12,Math.max(X.ziplineStartSpeed,s))},o.grounded=!1,o.ground=null}updateZipline(e){let t=this.ride;if(!t)return!1;let n=this.body;t.speed=Math.min(X.ziplineMaxSpeed,t.speed+X.ziplineAcceleration*e),t.distance+=t.speed*e;let{from:r}=t.line,i=r.x+t.dirX*t.distance,a=r.y+t.dirY*t.distance-X.ziplineHang,o=r.z+t.dirZ*t.distance,s=1-Math.exp(-14*e);return n.x+=t.dirX*t.speed*e,n.y+=t.dirY*t.speed*e,n.z+=t.dirZ*t.speed*e,n.x+=(i-n.x)*s,n.y+=(a-n.y)*s,n.z+=(o-n.z)*s,n.vx=t.dirX*t.speed,n.vy=t.dirY*t.speed,n.vz=t.dirZ*t.speed,t.distance<t.length-.8||(this.releaseZipline(!1),!1)}releaseZipline(e){let t=this.ride;if(!t)return;let n=Math.hypot(t.dirX,t.dirZ),r=Math.max(X.sprintSpeed*.9,t.speed*X.ziplineExitKeep);this.body.vx=t.dirX/n*r,this.body.vz=t.dirZ/n*r,this.body.vy=e?X.jumpVelocity*.55:0,this.ride=null,this.rideCooldown=1.2}};function l4(e){return`${e.box.id}:${Math.round(e.normalX*4)}:${Math.round(e.normalZ*4)}`}function u4(e,t,n){return e+(t-e)*n}function d4(e){return e*e*(3-2*e)}function f4(e,t,n){return e<t?Math.min(t,e+n):Math.max(t,e-n)}var p4=.12,m4=.4,h4=.32,g4=.6,_4=[0,.17,.34],v4=4,y4=class{x=0;y=0;z=0;vx=0;vy=0;vz=0;height=X.standHeight;grounded=!1;ground=null;impact=0;wallX=0;wallZ=0;world;constructor(e){this.world=e}get speed(){return Math.hypot(this.vx,this.vz)}teleport(e,t,n){this.x=e,this.y=t,this.z=n,this.vx=this.vy=this.vz=0,this.height=X.standHeight,this.grounded=!1,this.ground=null,this.impact=0,this.wallX=this.wallZ=0}move(e){this.wallX=this.wallZ=0;let t=Math.max(this.speed,Math.abs(this.vy))*e,n=Math.max(1,Math.ceil(t/p4)),r=!1;for(let t=0;t<n;t++)this.moveHorizontal(e/n),r=this.moveVertical(e/n)||r;return r}hasRoom(e){return this.world.isFree(this.x,this.z,X.radius-.03,this.y+X.stepHeight,this.y+e)}moveHorizontal(e){let t=this.grounded?X.stepHeight:this.vy<=0?X.airStepHeight:.02,n=this.world.pushOut(this.x+this.vx*e,this.z+this.vz*e,X.radius,this.y+t,this.y+this.height);if(this.x=n.x,this.z=n.z,!(n.normals.length>0&&this.slipPastCorner(n.normals[0],n.normals[1],this.y+t,e)))for(let e=0;e<n.normals.length;e+=2){let t=n.normals[e],r=n.normals[e+1],i=this.vx*t+this.vz*r;i>=0||(this.vx-=t*i,this.vz-=r*i,this.wallX=t,this.wallZ=r)}}slipPastCorner(e,t,n,r){let i=this.speed;if(i<v4)return!1;let a=this.vx/i,o=this.vz/i;if(a*e+o*t>-.35)return!1;let s=this.y+this.height,c=X.radius-.02,l=this.grounded?h4:g4;for(let e of _4)for(let t of[1,-1]){let u=Math.cos(e*t),d=Math.sin(e*t),f=a*u-o*d,p=a*d+o*u,m=-o*t*l,h=a*t*l;if(![0,.6,1.2].every(e=>this.world.isFree(this.x+m+f*e,this.z+h+p*e,c,n,s)))continue;let g=Math.min(1,i*r/l);return this.x+=m*g,this.z+=h*g,this.vx=f*i,this.vz=p*i,!0}return!1}moveVertical(e){let t=this.grounded,n=this.y+this.vy*e;if(this.vy>0){let e=this.world.ceilingAt(this.x,this.z,X.radius-.03,this.y+this.height*.6);return n+this.height>e?(this.y=Math.max(this.y,e-this.height),this.vy=0):this.y=n,this.leaveGround(),!1}let r=t?X.stepHeight:X.airStepHeight,i=t?m4:0,a=this.world.groundAt(this.x,this.z,X.footRadius,n-i,this.y+r);return a?(this.y=a.y,this.ground=a.box,this.grounded=!0,t?(this.vy=0,!1):(this.impact=-this.vy,this.vy=0,!0)):(this.y=n,this.leaveGround(),!1)}leaveGround(){this.grounded=!1,this.ground=null}},b4=class{body;parkour;mode=`air`;modeTime=0;events=[];previous={x:0,y:0,z:0};yaw=0;pitch=0;look={x:0,z:-1};airTime=0;jumpBuffer=0;actionBuffer=0;slideBuffer=0;slideBoostCooldown=0;slideDirection={x:0,z:-1};jumpRising=!1;jumped=!1;rampRise=0;recentSpeed=0;strideDistance=0;nextStep=.8;footSide=1;crouched=!1;constructor(e,t){this.body=new y4(e),this.parkour=new c4(this.body,t)}respawn(e,t,n,r){this.body.teleport(e,t,n),this.parkour.reset();let i=this.body.world.groundAt(e,n,X.footRadius,t-.5,t+.5);i&&(this.body.y=i.y,this.body.grounded=!0,this.body.ground=i.box),this.mode=i?`ground`:`air`,this.modeTime=0,this.yaw=r,this.pitch=0,this.airTime=0,this.jumpBuffer=this.actionBuffer=this.slideBuffer=this.slideBoostCooldown=0,this.jumpRising=this.jumped=this.crouched=!1,this.rampRise=this.recentSpeed=0,this.strideDistance=0,this.nextStep=.8,this.events.length=0,this.savePose()}step(e,t){switch(this.savePose(),this.yaw=t.yaw,this.pitch=t.pitch,this.look.x=-Math.sin(t.yaw),this.look.z=-Math.cos(t.yaw),this.modeTime+=e,this.updateTimers(e,t),this.mode){case`ground`:this.stepGround(e,t);break;case`air`:this.stepAir(e,t);break;case`slide`:this.stepSlide(e,t);break;case`wallrun`:this.stepWallRun(e,t);break;case`vault`:case`mantle`:this.stepTraversal(e);break;case`zipline`:this.stepZipline(e)}}drainEvents(e){for(let t of this.events)e(t);this.events.length=0}writeView(e,t){let{body:n,previous:r}=this;e.mode=this.mode,e.modeTime=this.modeTime,e.actionProgress=this.parkour.traversalProgress,e.x=r.x+(n.x-r.x)*t,e.y=r.y+(n.y-r.y)*t,e.z=r.z+(n.z-r.z)*t,e.vx=n.vx,e.vy=n.vy,e.vz=n.vz,e.speed=n.speed,e.strafeSpeed=-n.vx*this.look.z+n.vz*this.look.x,e.yaw=this.yaw,e.pitch=this.pitch,e.grounded=n.grounded,e.crouched=this.crouched,e.strideDistance=this.strideDistance,e.wallSide=this.parkour.wallRun?.side??0,e.height=n.height}availableAction(){return this.mode===`wallrun`?`wall`:this.mode!==`ground`&&this.mode!==`air`&&this.mode!==`slide`?`none`:this.parkour.findZipline()?`zip`:this.parkour.findVault(this.look)?`vault`:this.mode===`ground`&&this.parkour.findMantle(this.look,0)?`climb`:`none`}stepGround(e,t){let n=this.body;this.tryAction(t)||(this.jumpBuffer>0&&this.tryStand()?this.jump(`ground`):(this.slideBuffer>0||t.slideHeld&&this.modeTime<.05)&&n.speed>X.slideMinSpeed?this.startSlide():(t.slideHeld?this.crouch():this.crouched&&this.tryStand(),this.accelerateOnGround(e,t),n.vy=0,this.trackRamp(),n.move(e),this.countSteps(e,`ground`),n.grounded||this.leaveGround()))}stepAir(e,t){let n=this.body;if(this.jumpBuffer>0){if(this.parkour.tryWallJump(this.look)){this.beginJump(`wall`);return}if(!this.jumped&&this.airTime<X.coyoteTime&&this.tryStand()){this.jump(`ground`);return}}if(this.tryAction(t))return;this.crouched&&!t.slideHeld&&this.tryStand(),this.steerInAir(e,t),(!t.jumpHeld||n.vy<=0)&&(this.jumpRising=!1);let r=X.gravityFall;if(n.vy>0&&(r=this.jumped&&!this.jumpRising?X.gravityCut:X.gravityRise),n.vy-=r*e/2,n.move(e))this.land(t);else if(n.vy===0&&n.grounded||(n.vy=Math.max(-X.terminalVelocity,n.vy-r*e/2)),!(t.forward<=0)){if(this.airTime>.07&&this.parkour.tryWallRun(this.look))this.setMode(`wallrun`),this.jumpRising=!1,this.crouched=!1,n.height=X.standHeight,this.emit({type:`wallrun-start`,side:this.parkour.wallRun?.side??1});else if(n.vy<5){let e=this.parkour.findMantle(this.look,this.recentSpeed);e&&this.beginTraversal(e)}}}stepSlide(e,t){let n=this.body;if(this.tryAction(t))return;if(this.jumpBuffer>0&&this.tryStand()){this.endSlide(`ground`),this.jump(`slide`);return}let r=n.speed,i=this.wishDirection(t);i&&(this.slideDirection=C4(this.slideDirection,i,X.slideTurnRate*e)),r=Math.max(0,r-X.slideFriction*e),n.vx=this.slideDirection.x*r,n.vz=this.slideDirection.z*r,n.vy=0,this.trackRamp(),n.move(e),n.speed>.5&&(this.slideDirection.x=n.vx/n.speed,this.slideDirection.z=n.vz/n.speed),n.grounded?(!t.slideHeld&&this.modeTime>X.slideMinTime&&this.tryStand()||n.speed<X.slideEndSpeed)&&this.endSlide(`ground`):(this.endSlide(`air`),this.leaveGround())}stepWallRun(e,t){if(this.jumpBuffer>0&&this.parkour.tryWallJump(this.look)){this.emit({type:`wallrun-end`}),this.beginJump(`wall`);return}let n=this.parkour.updateWallRun(e,this.look,t.forward>0);this.countSteps(e,`wall`),n||(this.emit({type:`wallrun-end`}),this.body.grounded?this.land(t):(this.setMode(`air`),this.jumped=!0,this.airTime=X.coyoteTime))}stepTraversal(e){if(this.parkour.updateTraversal(e))return;let t=this.body,n=t.world.groundAt(t.x,t.z,X.footRadius,t.y-.3,t.y+.1);n?(t.y=n.y,t.grounded=!0,t.ground=n.box,this.parkour.touchedGround(),this.setMode(`ground`),this.airTime=0,this.jumped=!1,t.hasRoom(X.standHeight)||this.crouch()):(this.setMode(`air`),this.airTime=0,this.jumped=!1)}stepZipline(e){let t=this.jumpBuffer>0&&this.modeTime>.35;t&&this.parkour.releaseZipline(!0),(t||!this.parkour.updateZipline(e))&&(this.jumpBuffer=0,this.setMode(`air`),this.jumped=!0,this.airTime=X.coyoteTime,this.emit({type:`zipline-end`}),t&&this.emit({type:`jump`,from:`zipline`}))}setMode(e){this.mode=e,this.modeTime=0}jump(e){this.body.vy=X.jumpVelocity+this.rampRise*X.rampLift,this.beginJump(e)}beginJump(e){this.body.grounded=!1,this.body.ground=null,this.setMode(`air`),this.jumped=!0,this.jumpRising=!0,this.jumpBuffer=0,this.rampRise=0,this.airTime=X.coyoteTime,this.emit({type:`jump`,from:e})}leaveGround(){this.rampRise>0&&(this.body.vy=this.rampRise),this.rampRise=0,this.setMode(`air`),this.airTime=0,this.jumped=!1}land(e){let t=this.body,n=t.impact;this.parkour.touchedGround(),this.setMode(`ground`),this.airTime=0,this.jumped=this.jumpRising=!1,this.nextStep=this.strideDistance+.5,this.emit({type:`land`,impact:n}),e.slideHeld&&t.speed>X.slideMinSpeed?this.startSlide():n>X.hardLanding&&(t.vx*=X.hardLandingKeep,t.vz*=X.hardLandingKeep)}startSlide(){let e=this.body,t=e.speed;if(this.slideDirection.x=e.vx/t,this.slideDirection.z=e.vz/t,this.slideBoostCooldown<=0){let n=Math.max(t,Math.min(X.slideMaxBoosted,t+X.slideBoost));e.vx=this.slideDirection.x*n,e.vz=this.slideDirection.z*n,this.slideBoostCooldown=X.slideBoostCooldown}this.slideBuffer=0,this.crouch(),this.setMode(`slide`),this.emit({type:`slide-start`})}endSlide(e){this.setMode(e),e===`ground`&&(this.modeTime=.1),this.nextStep=this.strideDistance+.4,this.emit({type:`slide-end`})}tryAction(e){let t=this.actionBuffer>0||this.mode===`air`?this.parkour.findZipline():null;if(t)return this.mode===`slide`&&this.endSlide(`air`),this.parkour.startZipline(t),this.actionBuffer=this.jumpBuffer=0,this.crouched=!1,this.body.height=X.standHeight,this.setMode(`zipline`),this.emit({type:`zipline-start`}),!0;if(this.actionBuffer<=0)return!1;let n=this.parkour.findVault(this.look)??this.parkour.findMantle(this.look,Math.max(this.recentSpeed,e.forward*4));return n?(this.mode===`slide`&&this.endSlide(`ground`),this.beginTraversal(n),!0):!1}beginTraversal(e){this.actionBuffer=0,this.crouched=!1,this.jumpRising=!1,this.rampRise=0,this.body.height=X.standHeight,this.parkour.startTraversal(e),this.setMode(e.kind),this.emit({type:e.kind})}crouch(){this.crouched=!0,this.body.height=X.crouchHeight}tryStand(){return this.crouched?this.body.hasRoom(X.standHeight)?(this.crouched=!1,this.body.height=X.standHeight,!0):!1:!0}wishDirection(e){let t=Math.hypot(e.forward,e.strafe);if(t<.01)return null;let{x:n,z:r}=this.look;return{x:(n*e.forward-r*e.strafe)/t,z:(r*e.forward+n*e.strafe)/t}}targetSpeed(e){return this.crouched?X.crouchSpeed:e.forward<0?X.backwardSpeed:e.forward===0?X.strafeSpeed:e.sprint?X.sprintSpeed:X.jogSpeed}accelerateOnGround(e,t){let n=this.body,r=this.wishDirection(t),i=n.speed;if(!r){let t=Math.max(0,i-X.friction*e),r=i>0?t/i:0;n.vx*=r,n.vz*=r;return}let a=i>.3?{x:n.vx/i,z:n.vz/i}:r,o=a.x*r.x+a.z*r.z;if(o<-.3)(i-=X.friction*1.6*e)<=.3&&(i=.3,a=r);else{let n=S4(X.turnRateSlow,X.turnRateFast,Math.min(1,i/X.sprintSpeed));a=C4(a,r,n*e);let s=this.targetSpeed(t);if(i>s){let n=i>X.sprintSpeed||t.sprint?X.overspeedDrag:X.friction*.5;i=Math.max(s,i-n*e)}else{let t=i<X.jogSpeed?X.acceleration:X.sprintAcceleration;i=Math.min(s,i+t*e)}i*=1-Math.max(0,.8-o)*2.4*e}n.vx=a.x*i,n.vz=a.z*i}steerInAir(e,t){let n=this.wishDirection(t);if(!n)return;let r=this.body,i=Math.max(X.airSpeedFloor,r.speed);r.vx+=n.x*X.airAcceleration*e,r.vz+=n.z*X.airAcceleration*e;let a=r.speed;a>i&&(r.vx*=i/a,r.vz*=i/a)}trackRamp(){let{body:e}=this;this.rampRise=e.ground?.ramp&&e.speed>1?Math.max(0,e.world.slopeAlong(e.ground,e.vx/e.speed,e.vz/e.speed)*e.speed):0}updateTimers(e,t){this.jumpBuffer=t.jumpPressed?X.jumpBuffer:Math.max(0,this.jumpBuffer-e),this.actionBuffer=t.actionPressed?X.vaultBuffer:Math.max(0,this.actionBuffer-e),this.slideBuffer=t.slidePressed?X.slideBuffer:Math.max(0,this.slideBuffer-e),this.slideBoostCooldown=Math.max(0,this.slideBoostCooldown-e),this.mode===`air`&&(this.airTime+=e),this.recentSpeed=Math.max(this.body.speed,this.recentSpeed-14*e),this.parkour.tick(e)}countSteps(e,t){let n=this.body,r=n.speed;if(this.strideDistance+=r*e,r<1.2){this.nextStep=this.strideDistance+.4;return}if(this.strideDistance<this.nextStep)return;this.nextStep=this.strideDistance+x4(r),this.footSide=this.footSide===1?-1:1;let i=t===`wall`?`wall`:n.ground?.surface??`roof`;this.emit({type:`footstep`,side:this.footSide,speed:r,surface:i})}emit(e){this.events.push(e)}savePose(){this.previous.x=this.body.x,this.previous.y=this.body.y,this.previous.z=this.body.z}};function x4(e){return S4(.62,1.9,Math.min(1,e/X.sprintSpeed))}function S4(e,t,n){return e+(t-e)*n}function C4(e,t,n){let r=Math.atan2(e.x*t.z-e.z*t.x,e.x*t.x+e.z*t.z),i=Math.min(n,Math.max(-n,r)),a=Math.cos(i),o=Math.sin(i);return{x:e.x*a-e.z*o,z:e.x*o+e.z*a}}var w4=Math.PI/180,T4=1.64,E4=.72,e3=1.32,t3=class{value;velocity=0;stiffness;damping;constructor(e,t,n){this.value=e,this.stiffness=t*t,this.damping=2*n*t}update(e,t){let n=Math.max(1,Math.ceil(t/.008)),r=t/n;for(let t=0;t<n;t++)this.velocity+=(this.stiffness*(e-this.value)-this.damping*this.velocity)*r,this.value+=this.velocity*r;return this.value}reset(e){this.value=e,this.velocity=0}},n3=class{camera;baseFov=72;reducedMotion=!1;eye=new t3(T4,17,1);dip=new t3(0,15,.62);roll=new t3(0,11,.95);tiltPitch=new t3(0,13,.85);fov=new t3(72,6,1);bobPhase=0;bobAmount=0;lastFeetY=0;stepOffset=0;constructor(e){this.camera=new yp(this.baseFov,e,.05,2400),this.camera.rotation.order=`YXZ`}reset(e){this.eye.reset(T4),this.dip.reset(0),this.roll.reset(0),this.tiltPitch.reset(0),this.fov.reset(this.baseFov),this.bobAmount=0,this.stepOffset=0,this.lastFeetY=e.y}onEvent(e){switch(e.type){case`jump`:this.dip.velocity-=.55,this.tiltPitch.velocity+=.25;break;case`land`:this.dip.velocity-=Math.min(5.2,.5+e.impact*.24),this.tiltPitch.velocity-=Math.min(1.1,e.impact*.055);break;case`footstep`:this.bobPhase+=Math.sin(-2*this.bobPhase)*.12;break;case`mantle`:this.dip.velocity-=1.1}}update(e,t){let n=+!this.reducedMotion,r=this.reducedMotion?.25:1,i=t.mode===`vault`?e3:t.crouched?E4:T4,a=this.eye.update(i,e),o=t.y-this.lastFeetY;this.lastFeetY=t.y,t.grounded&&Math.abs(o)>.06&&Math.abs(o)<.5&&(this.stepOffset-=o),this.stepOffset*=Math.exp(-13*e);let s=t.mode===`ground`&&t.grounded||t.mode===`wallrun`,c=Math.min(1,t.speed/X.sprintSpeed);this.bobPhase=(this.bobPhase+t.speed*e/x4(t.speed)*Math.PI)%(Math.PI*2),this.bobAmount+=((s?c:0)-this.bobAmount)*(1-Math.exp(-9*e));let l=this.bobAmount*n,u=(Math.abs(Math.sin(this.bobPhase))-.6)*.052*l,d=Math.cos(this.bobPhase)*.026*l,f=Math.max(-.42,this.dip.update(0,e))*r,p=-t.strafeSpeed*.0032,m=0;t.mode===`wallrun`?p=t.wallSide*8.5*w4:t.mode===`slide`?p=2.6*w4:t.mode===`vault`?(p=-Math.sin(t.actionProgress*Math.PI)*5*w4,m=-Math.sin(t.actionProgress*Math.PI)*5*w4):t.mode===`mantle`&&(m=(t.actionProgress<.45?4:-4)*w4);let h=this.roll.update(p,e)*r+Math.cos(this.bobPhase)*.0035*l,g=this.tiltPitch.update(m,e)*n,_=r3(X.jogSpeed,X.sprintSpeed+1.5,t.speed),v=t.mode===`zipline`?5:0;this.camera.fov=this.fov.update(this.baseFov+(_*9+v)*n,e),this.camera.updateProjectionMatrix();let{camera:y}=this,b=Math.cos(t.yaw),x=-Math.sin(t.yaw);y.position.set(t.x+b*d,t.y+a+this.stepOffset+u+f,t.z+x*d);let S=Math.PI/2-.01;y.rotation.set(Math.min(S,Math.max(-S,t.pitch+g)),t.yaw,h)}};function r3(e,t,n){let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)}var i3=4,a3=class{positions=[];normals=[];uvs=[];colors=[];skinIndices=[];skinWeights=[];indices=[];boneWeights;paint=new K;position=new U;constructor(e){this.boneWeights=new Float32Array(e)}get vertexCount(){return this.positions.length/3}addSolid(e){let{field:t,min:n,max:r,cell:i,color:a,skin:o,buriedIn:s,place:c}=e,l=Math.ceil((r[0]-n[0])/i)+1,u=Math.ceil((r[1]-n[1])/i)+1,d=Math.ceil((r[2]-n[2])/i)+1,f=(e,t,n)=>e+l*(t+u*n),p=s3(t,n,i,l,u,d),m=new Int32Array(l*u*d).fill(-1),h=[],g=this.vertexCount,_=new U;for(let e=0;e<d-1;e++)for(let r=0;r<u-1;r++)for(let u=0;u<l-1;u++){let l=0,d=0,g=0,v=0;for(let t=0;t<8;t++){let n=p[f(u+(t&1),r+(t>>1&1),e+(t>>2))];for(let i=0;i<3;i++){let a=1<<i;if(t&a)continue;let o=t|a,s=p[f(u+(o&1),r+(o>>1&1),e+(o>>2))];if(n<0==s<0)continue;let c=n/(n-s);d+=(t&1)+(i===0?c:0),g+=(t>>1&1)+(i===1?c:0),v+=(t>>2)+(i===2?c:0),l++}}if(l===0)continue;let y=n[0]+(u+d/l)*i,b=n[1]+(r+g/l)*i,x=n[2]+(e+v/l)*i;for(let e=0;e<2;e++){c3(t,y,b,x,i*.3,_);let e=gn.clamp(t(y,b,x),-i,i);y-=_.x*e,b-=_.y*e,x-=_.z*e}c3(t,y,b,x,i*.45,_),m[f(u,r,e)]=this.vertexCount,h.push(s!==void 0&&s.field(y,b,x)<-s.depth),this.addVertex(y,b,x,_,y+b,x,a,o,c)}let v=(e,t,n,r,i)=>{e<0||t<0||n<0||r<0||h[e-g]&&h[t-g]&&h[n-g]&&h[r-g]||(i?this.indices.push(e,n,t,e,r,n):this.indices.push(e,t,n,e,n,r))};for(let e=1;e<d-1;e++)for(let t=1;t<u-1;t++)for(let n=1;n<l-1;n++){let r=p[f(n,t,e)]<0,i=(r,i,a)=>m[f(n-r,t-i,e-a)];r!==p[f(n+1,t,e)]<0&&v(i(0,1,1),i(0,0,1),i(0,0,0),i(0,1,0),!r),r!==p[f(n,t+1,e)]<0&&v(i(1,0,1),i(1,0,0),i(0,0,0),i(0,0,1),!r),r!==p[f(n,t,e+1)]<0&&v(i(1,1,0),i(0,1,0),i(0,0,0),i(1,0,0),!r)}return this}addTube(e){let{stations:t,segments:n,radius:r,color:i,skin:a}=e,o=n+1,s=this.vertexCount,c={x:0,y:0},l=(e,i,a)=>{let o=i/n*Math.PI*2,s=t[gn.clamp(e,0,t.length-1)];return r(s,o,c),a.set(Math.cos(o)*c.x,Math.sin(o)*c.y,s)},u=new U,d=new U,f=new U,p=new U;for(let e=0;e<t.length;e++)for(let t=0;t<o;t++)l(e,t+1,p).sub(l(e,t-1,d)),l(e+1,t,f).sub(l(e-1,t,d)),p.cross(f).negate(),p.lengthSq()<1e-14&&p.set(0,0,e===0?1:-1),p.normalize(),l(e,t,u),this.addVertex(u.x,u.y,u.z,p,t/n*.34,u.z,i,a);for(let e=0;e<t.length-1;e++)for(let t=0;t<n;t++){let n=s+e*o+t,r=n+o;this.indices.push(n,r,n+1,r,r+1,n+1)}return this}build(){let e=new xo;return e.setAttribute(`position`,new q(this.positions,3)),e.setAttribute(`normal`,new q(this.normals,3)),e.setAttribute(`uv`,new q(this.uvs,2)),e.setAttribute(`color`,new q(this.colors,3)),e.setAttribute(`skinIndex`,new io(this.skinIndices,4)),e.setAttribute(`skinWeight`,new q(this.skinWeights,4)),e.setIndex(this.indices),e}addVertex(e,t,n,r,i,a,o,s,c){let l=this.position.set(e,t,n);c&&(l.applyMatrix4(c),r.transformDirection(c)),this.positions.push(l.x,l.y,l.z),this.normals.push(r.x,r.y,r.z),this.uvs.push(i,a),o instanceof K?this.paint.copy(o):o(e,t,n,this.paint),this.colors.push(this.paint.r,this.paint.g,this.paint.b);let u=this.boneWeights.fill(0);s(e,t,n,u);let d=0,f=this.skinWeights.length;for(let e=0;e<i3;e++){let e=0;for(let t=1;t<u.length;t++)u[t]>u[e]&&(e=t);this.skinIndices.push(e),this.skinWeights.push(u[e]),d+=u[e],u[e]=0}for(let e=0;e<i3;e++)this.skinWeights[f+e]/=d}},o3=5;function s3(e,t,n,r,i,a){let o=new Float32Array(r*i*a),s=2*Math.sqrt(3)*n*1.7;for(let c=0;c<a;c+=o3)for(let l=0;l<i;l+=o3)for(let u=0;u<r;u+=o3){let d=e(t[0]+(u+2)*n,t[1]+(l+2)*n,t[2]+(c+2)*n),f=Math.abs(d)>s;for(let s=c;s<Math.min(c+o3,a);s++)for(let a=l;a<Math.min(l+o3,i);a++)for(let c=u;c<Math.min(u+o3,r);c++)o[c+r*(a+i*s)]=f?d:e(t[0]+c*n,t[1]+a*n,t[2]+s*n)}return o}function c3(e,t,n,r,i,a){a.set(e(t+i,n,r)-e(t-i,n,r),e(t,n+i,r)-e(t,n-i,r),e(t,n,r+i)-e(t,n,r-i)).normalize()}function l3(e,t,n){let r=Math.max(n-Math.abs(e-t),0)/n;return Math.min(e,t)-r*r*n*.25}function u3(e,t,n){return-l3(-e,-t,n)}function d3(e,t,n,r,i,a,o){let s=i[0]-r[0],c=i[1]-r[1],l=i[2]-r[2],u=gn.clamp(((e-r[0])*s+(t-r[1])*c+(n-r[2])*l)/(s*s+c*c+l*l),0,1);return Math.hypot(e-r[0]-s*u,t-r[1]-c*u,n-r[2]-l*u)-(a+(o-a)*u)}function f3(e,t,n){return Array.from({length:n},(r,i)=>e+(t-e)*i/(n-1))}function p3(e,t,n,r){let i=new U(-Math.sin(t),0,-Math.cos(t)),a=[new U(...e)];for(let e of n)a.push(a[a.length-1].clone().addScaledVector(i,e));return{joints:a,radii:r,dorsal:new U(0,1,0)}}var m3=[{joints:[new U(-.017,-.01,-.018),new U(-.047,-.017,-.053),new U(-.0625,-.0205,-.082),new U(-.0705,-.0225,-.1015)],radii:[.014,.0116,.0102,.0084],dorsal:new U(-.62,.78,0)},p3([-.0265,.0015,-.087],.1,[.041,.025,.0175],[.0106,.009,.0081,.0068]),p3([-.005,.004,-.091],.02,[.045,.029,.0185],[.0108,.0092,.0083,.0069]),p3([.0155,.0022,-.086],-.07,[.042,.027,.018],[.0102,.0087,.0079,.0066]),p3([.0335,-.003,-.076],-.17,[.033,.02,.016],[.0091,.0077,.007,.0059])],h3=new K(0xd9a384),g3=new K(0xc98670),_3=new K(0xe9c4b1),v3=new K(2303789),y3=new K(3883337),b3=new K(0xc91511),x3=e=>[e.x,e.y,e.z],S3=m3.map((e,t)=>{let n=Array.from({length:3},(t,n)=>({a:x3(e.joints[n]),b:x3(e.joints[n+1]),ra:e.radii[n],rb:e.radii[n+1]})),r=+(t===0),i=e.joints[r],a=e.joints[r+1].clone().sub(i);return{bones:n,cutOrigin:x3(i.clone().addScaledVector(a,t===0?.62:.74)),cutDirection:x3(a.normalize())}});function C3(e,t,n,r){let[i,a,o]=S3[e].bones,s=d3(t,n,r,i.a,i.b,i.ra,i.rb);return s=l3(s,d3(t,n,r,a.a,a.b,a.ra,a.rb),.002),l3(s,d3(t,n,r,o.a,o.b,o.ra,o.rb),.002)}function w3(e,t,n,r){let{cutOrigin:i,cutDirection:a}=S3[e];return(t-i[0])*a[0]+(n-i[1])*a[1]+(r-i[2])*a[2]}var T3=[{a:[-.013,0,-.004],b:[-.0265,.001,-.085],ra:.0165,rb:.0122},{a:[-.004,.0015,0],b:[-.005,.0035,-.089],ra:.0175,rb:.0126},{a:[.006,.001,0],b:[.0155,.0015,-.084],ra:.017,rb:.012},{a:[.013,-.001,-.004],b:[.0335,-.0035,-.074],ra:.0155,rb:.0108}];function E3(e,t,n){let r=1;for(let i of T3)r=l3(r,d3(e,t,n,i.a,i.b,i.ra,i.rb),.009);let i=d3(e,t,n,[.017,-.01,-.014],[.029,-.011,-.054],.0135,.0105),a=d3(e,t,n,[-.03,-.009,-.038],[-.027,-.005,-.066],.0085,.008);r=l3(r,i,.012),r=l3(r,a,.012);let o=Math.min(d3(e,t,n,[-.007,0,0],[-.008,0,.075],.0205,.0225),d3(e,t,n,[.007,0,0],[.008,0,.075],.0205,.0225));return l3(r,o,.012)}var e6=(e,t,n)=>{let r=.0013,i=1;for(let a=1;a<5;a++){let o=u3(C3(a,e,t,n)-r,w3(a,e,t,n),.0028);i=l3(i,o,.0022)}let a=u3(C3(0,e,t,n)-r,w3(0,e,t,n),.0028);return l3(l3(E3(e,t,n)-r*.7,i,.007),a,.012)},t6=gn.smoothstep;function n6(e,t,n){let r=new Float32Array(5);return(i,a,o,s)=>{let c=1;for(let e=0;e<5;e++)r[e]=C3(e,i,a,o);for(let e=1;e<5;e++)c=Math.min(c,r[e]);let l=t6(Math.min(c,E3(i,a,o))-r[0],-.007,.006),u=0;for(let e=1;e<5;e++)u+=Math.max(0,1-(r[e]-c)/.0035);for(let t=0;t<5;t++){let d=t===0?l:(1-l)*Math.max(0,1-(r[t]-c)/.0035)/u;if(d<=0)continue;let{joints:f}=m3[t],p=d;for(let e=2;e>=0;e--){let r=f[e],c=f[e+1],l=r.distanceTo(c),u=((i-r.x)*(c.x-r.x)+(a-r.y)*(c.y-r.y)+(o-r.z)*(c.z-r.z))/l,d=e===0?.01:.0055,m=t===0&&e===0?1:t6(u,-d,d);s[n+t*3+e]+=p*m,p*=1-m}s[e]+=p}let d=t6(o,-.012,.022);if(d>0){for(let e=0;e<s.length;e++)s[e]*=1-d;s[t]+=d}}}function r6(e,t,n){e.addSolid({field:e6,min:[-.078,-.036,-.142],max:[.056,.028,.055],cell:.0031,skin:t,place:n,color:(e,t,n,r)=>{let i=t6(-t,.004,.01)*t6(-n,.006,.014);r.copy(v3).lerp(y3,i)}}),e.addSolid({field:(e,t,n)=>{let r=-(n+.022)/.052,i=.0085+.0125*r,a=-.001+.004*r,o=Math.abs(e-a),s=Math.max(o-i,-n-.074+o*.35,n+.022-o*.35,.0016-o,-t);return u3(e6(e,t,n)-.0013,s,.0012)},min:[-.03,0,-.08],max:[.034,.028,-.012],cell:.0021,skin:t,place:n,color:b3,buriedIn:{field:e6,depth:.0012}}),e.addSolid({field:(e,t,n)=>u3(e6(e,t,n)-.0019,Math.abs(n-5e-4)-.0078,.0026),min:[-.046,-.036,-.012],max:[.04,.028,.014],cell:.0024,skin:t,place:n,color:b3,buriedIn:{field:e6,depth:.0012}})}function i6(e,t,n){for(let r=0;r<5;r++){let{joints:i,radii:a,dorsal:o}=m3[r],s=i[3],c=i[+(r===0)],l=(e,t,n)=>Math.max(C3(r,e,t,n),-w3(r,e,t,n)-.007),u=.016;e.addSolid({field:l,cell:.0027,skin:t,place:n,min:[Math.min(s.x,c.x)-u,Math.min(s.y,c.y)-u,s.z-u],max:[Math.max(s.x,c.x)+u,Math.max(s.y,c.y)+u,c.z],color:(e,t,n,r)=>{let a=Math.hypot(e-s.x,t-s.y,n-s.z),o=i[2],c=Math.hypot(e-o.x,t-o.y,n-o.z),l=.75*(1-t6(a,.004,.018))+.4*(1-t6(c,.006,.012));r.copy(h3).lerp(g3,l)}});let d=s.clone().sub(i[2]).normalize(),f=o.clone().addScaledVector(d,-o.dot(d)).normalize(),p=new U().crossVectors(f,d),m=a[3],h=s.clone().addScaledVector(f,m*.9).addScaledVector(d,m*.02),g=new U,_=(e,t,n)=>{g.set(e,t,n).sub(h);let i=(Math.hypot(g.dot(p)/(m*.72),g.dot(d)/(m*.92))-1)*m*.7;return u3(C3(r,e,t,n)-6e-4,Math.max(i,-g.dot(f)-m*.6),8e-4)},v=m*1.5;e.addSolid({field:_,cell:.0014,skin:t,place:n,color:_3,min:[h.x-v,h.y-v,h.z-v],max:[h.x+v,h.y+v,h.z+v],buriedIn:{field:l,depth:6e-4}})}}var a6=class{joint=new U;end=new U;upper=new _n;lower=new _n;middle=new _n;upperLength;lowerLength;hinge=new U(1,0,0);direction=new U(0,0,-1);bend=new U;candidate=new U;constructor(e,t){this.upperLength=e,this.lowerLength=t}solve(e,t,n){let{direction:r,hinge:i,bend:a,candidate:o,upperLength:s,lowerLength:c}=this;o.subVectors(t,e);let l=o.length();l>1e-5&&r.copy(o).divideScalar(l),l=gn.clamp(l,Math.abs(s-c)+.04,(s+c)*.998),this.end.copy(e).addScaledVector(r,l),o.crossVectors(n,r),o.lengthSq()>1e-6?i.copy(o).normalize():i.addScaledVector(r,-i.dot(r)).normalize(),a.crossVectors(r,i).normalize();let u=(s*s-c*c+l*l)/(2*l),d=Math.sqrt(Math.max(0,s*s-u*u));this.joint.copy(e).addScaledVector(r,u).addScaledVector(a,d),l6(o.subVectors(this.joint,e),i,this.upper),l6(o.subVectors(this.end,this.joint),i,this.lower),this.middle.slerpQuaternions(this.upper,this.lower,.5)}},o6=new U,s6=new U,c6=new G;function l6(e,t,n){s6.copy(e).normalize().negate(),o6.crossVectors(s6,t).normalize(),n.setFromRotationMatrix(c6.makeBasis(t,o6,s6))}function u6(e,t){let n=[],r=[];for(let{position:i,quaternion:a=new _n,parent:o}of t){let t=new uc,s=new G().compose(i,a,new U(1,1,1)),c=s.clone().invert();o===void 0?(e.add(t),s.decompose(t.position,t.quaternion,t.scale)):(n[o].add(t),s.premultiply(r[o]).decompose(t.position,t.quaternion,t.scale)),n.push(t),r.push(c)}return new mc(n,r)}function d6(e,t,n){let r=new lc(e,t);return r.bind(n,new G),r.frustumCulled=!1,r.castShadow=!1,r.receiveShadow=!0,r}var f6={spread:0,thumbFold:1,thumbOut:2,thumbBend:3},p6={pitch:0,yaw:1,roll:2,toe:3},m6={hipX:0,hipY:1,hipZ:2,lean:3},h6=4,g6=class{channels=new Float32Array(66);arms;legs;trunk;constructor(){let e=0,t=t=>this.channels.subarray(e,e+=t),n=()=>({wrist:t(3),pole:t(3),shoulder:t(3),knuckles:t(4),middles:t(4),digits:t(4),rotation:new _n}),r=()=>({ball:t(3),pole:t(3),foot:t(4)});this.arms=[n(),n()],this.legs=[r(),r()],this.trunk=t(h6)}copy(e){this.channels.set(e.channels);for(let t=0;t<2;t++)this.arms[t].rotation.copy(e.arms[t].rotation)}},_6=3,v6=class{output=new g6;previous=new Float32Array(66);velocity=new Float32Array(66);offset=new Float32Array(66);offsetVelocity=new Float32Array(66);offsetRotation=[new _n,new _n];rotation=new _n;elapsed=1/0;stiffness=12;snap(e){this.elapsed=1/0,this.output.copy(e),this.previous.set(e.channels),this.velocity.fill(0)}startTransition(e,t){let{output:n}=this;for(let t=0;t<66;t++)this.offset[t]=n.channels[t]-e.channels[t],this.offsetVelocity[t]=this.velocity[t]*.4;for(let t=0;t<2;t++){let r=this.offsetRotation[t].copy(e.arms[t].rotation).invert();r.premultiply(n.arms[t].rotation),r.w<0&&r.set(-r.x,-r.y,-r.z,-r.w)}this.elapsed=0,this.stiffness=t}update(e,t){let{output:n,previous:r,velocity:i}=this;this.elapsed+=t,n.copy(e);let a=this.elapsed*this.stiffness;if(a<12){let e=Math.exp(-a);for(let t=0;t<66;t++){let r=this.offsetVelocity[t]+this.stiffness*this.offset[t];n.channels[t]+=(this.offset[t]+r*this.elapsed)*e}let t=(1+a)*e;for(let e=0;e<2;e++)this.rotation.identity().slerp(this.offsetRotation[e],t),n.arms[e].rotation.premultiply(this.rotation)}if(t>0)for(let e=0;e<66;e++)i[e]=gn.clamp((n.channels[e]-r[e])/t,-3,_6);r.set(n.channels)}},y6=.25,b6=-.5349999999999999,x6=.07,S6=.19,C6={upperArm:0,elbow:1,forearm:2,forearmTwist:3,cuff:4,hand:5,firstFinger:6},w6=C6.firstFinger+15,T6=new K(0xd9dcdf),E6=new K(0xb4bac2),eb=new K(0xc91511),tb=new K(3817544),nb=[0,1,.15,-.55,-1.2],rb=.68,ib=gn.smoothstep,ab=(e,t,n)=>Math.exp(-(((e-t)/n)**2)),ob=-.5179999999999999,sb=-.4779999999999999,cb=-.48399999999999993;function lb(e,t,n){let r=-e,i=gn.lerp(.066,.053,ib(r,-.02,.24));i=gn.lerp(i,.0455,ib(r,.28,.47));let a=Math.max(0,Math.sin(t)),o=Math.max(0,-Math.sin(t)),s=.5+.5*Math.sin(t+e*47+.8);i+=.004*ab(e,-.285,.06)*(.2+a)*Math.sin(e*175+1.3*Math.cos(t*2)),i+=.0046*ab(e,-.4539999999999999,.036)*s*Math.sin(e*190+2.1*Math.sin(t+.7)+.8*Math.cos(t*3)),i+=.003*Math.sin(e*41+t*2+1.1)+.002*Math.sin(e*67-t*3),i+=.004*o*ab(e,-.285,.05);let c=ib(-e,.4679999999999999,.4809999999999999),l=.0335+9e-4*Math.cos(t*18)*ib(-e,.48399999999999993,.48699999999999993)+8e-4*ib(e,-.4841999999999999,-.48379999999999995);i=gn.lerp(i,l,c),i-=.012*ib(-e,.5119999999999999,.5179999999999999)**2,i*=Math.sqrt(1-gn.clamp((e+.006)/.066,0,1)**2),n.x=i*(1+.09*c),n.y=i*(1-.06*c)}var ub=(e,t,n,r)=>{let i=-n,a=ib(i,.22999999999999998,.283),o=ib(i,.287,.33999999999999997),s=ib(i,.345,.425),c=ib(i,.425,.5);r[C6.upperArm]=1-a,r[C6.elbow]=a*(1-o),r[C6.forearm]=o*(1-s),r[C6.forearmTwist]=s*(1-c),r[C6.cuff]=c};function db(){let e=new G().makeTranslation(0,0,b6),t=n6(C6.hand,C6.cuff,C6.firstFinger),n=new a3(w6);r6(n,t,e);let r=new a3(w6);return i6(r,t,e),{sleeve:new a3(w6).addTube({stations:[.06,.0585,.054,.046,.035,.022,...f3(.008,-.18,12),...f3(-.187,-.4719999999999999,50),-.47779999999999995,-.4781999999999999,-.48379999999999995,-.4841999999999999,...f3(-.48699999999999993,ob,10)],segments:36,radius:lb,skin:ub,color:(e,t,n,r)=>{lb(n,t>0?Math.PI/2:-Math.PI/2,{x:0,y:0});let i=ab(n,-.285,.05)*ib(t,.01,.045)+.6*ab(n,-.4739999999999999,.01);r.copy(T6).lerp(E6,Math.min(1,i)),n<sb&&r.copy(n>cb?eb:tb)}}).build(),glove:n.build(),fingers:r.build()}}var fb=m3.map(e=>Array.from({length:3},(t,n)=>{let r=e.joints[n].clone().sub(e.joints[n+1]).normalize(),i=new U().crossVectors(e.dorsal,r).normalize(),a=new U().crossVectors(r,i);return new _n().setFromRotationMatrix(new G().makeBasis(i,a,r))})),pb=class{root=new mi;solver=new a6(.285,y6);skeleton;bones;fingerRest;shoulder=new U;wrist=new U;pole=new U;hand=new _n;twist=new _n;flex=new xr;constructor(e,t,n){this.root.scale.x=n;let r=new U(0,0,b6),i=new U(0,0,-.285),a=u6(this.root,[{position:new U},{position:i},{position:i},{position:new U(0,0,-.285-y6/2)},{position:r},{position:r},...m3.flatMap((e,t)=>Array.from({length:3},(n,i)=>({position:e.joints[i].clone().add(r),quaternion:fb[t][i],parent:i===0?C6.hand:C6.firstFinger+t*3+i-1})))]);this.skeleton=a,this.bones=a.bones,this.fingerRest=a.bones.map(e=>e.quaternion.clone()),this.root.add(d6(e.sleeve,t.cloth,a),d6(e.glove,t.gear,a),d6(e.fingers,t.skin,a))}apply(e,t,n,r){let{bones:i,solver:a,shoulder:o,wrist:s,hand:c,twist:l}=this;o.fromArray(e.shoulder);let u=ib(2*Math.asin(gn.clamp(t.x,-1,1)),.35,1.05)*(1-ib(e.wrist[1],-.12,.1));u>0&&o.lerp(s.copy(n).applyQuaternion(t),u),s.fromArray(e.wrist),s.x+=r,s.applyQuaternion(t),this.pole.fromArray(e.pole).applyQuaternion(t),c.copy(t).multiply(e.rotation);let d=s.distanceTo(o)-.5269749999999999;d>0&&o.lerp(s,Math.min(d,x6)/s.distanceTo(o)),a.solve(o,s,this.pole),l.copy(a.lower).invert().multiply(c);let f=2*Math.atan2(l.z,l.w),p=Math.atan2(Math.sin(f),Math.cos(f));i[C6.upperArm].position.copy(o),i[C6.upperArm].quaternion.copy(a.upper),i[C6.elbow].position.copy(a.joint),i[C6.elbow].quaternion.copy(a.middle),i[C6.forearm].position.copy(a.joint),i[C6.forearm].quaternion.copy(a.lower),i[C6.forearmTwist].position.copy(a.joint).lerp(a.end,.5),this.rollBone(C6.forearmTwist,p*.45),i[C6.cuff].position.copy(a.end),this.rollBone(C6.cuff,p*.9),i[C6.hand].position.copy(a.end),i[C6.hand].quaternion.copy(c),this.bendFinger(0,0,e.digits[f6.thumbFold],e.digits[f6.thumbOut]),this.bendFinger(0,1,e.digits[f6.thumbBend],0),this.bendFinger(0,2,e.digits[f6.thumbBend]*1.1,0);for(let t=1;t<5;t++){let n=e.middles[t-1];this.bendFinger(t,0,e.knuckles[t-1],e.digits[f6.spread]*nb[t]),this.bendFinger(t,1,n,0),this.bendFinger(t,2,n*rb,0)}}dispose(){this.skeleton.dispose()}rollBone(e,t){this.twist.set(0,0,Math.sin(t/2),Math.cos(t/2)),this.bones[e].quaternion.copy(this.solver.lower).multiply(this.twist)}bendFinger(e,t,n,r){let i=C6.firstFinger+e*3+t;this.twist.setFromEuler(this.flex.set(-n,r,0,`YXZ`)),this.bones[i].quaternion.copy(this.fingerRest[i]).multiply(this.twist)}};function mb(){let e=new Uint8Array(16384);for(let t=0;t<64;t++)for(let n=0;n<64;n++){let r=.5+.5*Math.cos(n/64*8*Math.PI*2),i=.5+.5*Math.cos(t/64*8*2*Math.PI*2),a=Math.round(255*(.75*r+.25*i));e.set([a,a,a,255],(t*64+n)*4)}let n=new dc(e,64,64);return n.wrapS=n.wrapT=t,n.repeat.setScalar(1/.024),n.magFilter=s,n.minFilter=l,n.generateMipmaps=!0,n.anisotropy=4,n.needsUpdate=!0,n}function hb(){let e=mb(),t=new uf({vertexColors:!0,roughness:.95,bumpMap:e,bumpScale:.16}),n=new uf({vertexColors:!0,roughness:.62}),r=new uf({vertexColors:!0,roughness:.55});return{cloth:t,gear:n,skin:r,dispose(){e.dispose(),t.dispose(),n.dispose(),r.dispose()}}}var gb=.088,_b=-.112,vb=new K(0xd3130f),yb=new K(1908773),bb=new K(0xe6e8ea),xb=new K(2764340),Sb=new K(0xeceeef),Cb=gn.clamp,wb=gn.smoothstep;function Tb(e,t){let n=d3(e,0,t,[.003,0,.034],[.004,0,-.045],.0325,.0305),r=d3(e,0,t,[.004,0,-.04],[.001,0,-.108],.031,.044),i=d3(e,0,t,[.001,0,-.112],[-.007,0,-.156],.044,.035);return l3(l3(n,r,.02),i,.012)}var Eb=e=>e<-.115?(e+.115)**2*1.9:0,e8=e=>-.0645+.0095*wb(e,-.09,.02)+Eb(e);function t8(e,t,n,r,i,a,o){let s=Tb(e,n)+a+o,c=Math.max(r-t,t-i)+o;return Math.hypot(Math.max(s,0),Math.max(c,0))+Math.min(Math.max(s,c),0)-o}var n8=(e,t,n)=>{let r=-.088+Eb(n);return t8(e,t,n,r,r+.01,8e-4,.002)},r8=(e,t,n)=>{let r=-.088+Eb(n),i=.0012*Math.exp(-(((t-r-.0165)/.0022)**2));return t8(e,t,n,r+.0075,e8(n),i,.005)},i8=[{a:[.003,-.05,.032],b:[.003,-.014,.026],ra:.0305,rb:.0325},{a:[.003,-.018,.012],b:[.002,-.04,-.052],ra:.0345,rb:.0315},{a:[.002,-.04,-.052],b:[-.002,-.057,-.112],ra:.0315,rb:.027},{a:[-.016,-.06,-.104],b:[-.013,-.062,-.158],ra:.0285,rb:.0265},{a:[.019,-.061,-.098],b:[.006,-.063,-.152],ra:.0275,rb:.0265}],a8=(e,t,n)=>{let r=1;for(let i of i8)r=l3(r,d3(e,t,n,i.a,i.b,i.ra,i.rb),.014);r=u3(r,Tb(e,n)+.0026,.006),r=Math.max(r,e8(n)-.004-t);let i=t-(.004+.3*Math.max(0,n)-.1*Math.min(0,n+.02));return u3(r,i,.007)},o8=(e,t,n)=>Math.max(Math.abs(e-.001)-.0155-.05*(n+.1),n+.004,-.106-n,-t-.055),s8=(e,t,n)=>{let r=t+gb,i=n+.146-.55*Math.max(0,r-.03)+6*e*e,a=Math.max(.026-n+.35*(r-.05),r-.074),o=Math.max(Math.abs(n+.036+.85*(r-.045))-.0165+.22*(r-.03),r-.08,.012-Math.abs(e)),s=Math.max(-.0065-t-.1*Math.min(0,n+.02)+.25*Math.max(0,n),-n-.034),c=Math.min(i,a,o,s);return u3(a8(e,t,n)-.0013,c,.0012)},c8=(e,t,n)=>u3(a8(e,t,n)-.001,o8(e,t,n),.0015);function l8(e,t){let n=.03;for(let r=0;r<60;r++){let r=a8(e,n,t);if(r<3e-4)break;n-=Math.max(r*.7,2e-4)}return n}var u8=(()=>{let e=[];for(let t=0;t<5;t++){let n=-.034-t*.0145,r=[-.02,-.01,.001,.012,.022].map((e,r)=>{let i=(r-2)*.0014*(t%2?1:-1);return[e,l8(e,n+i)+.0014,n+i]});for(let t=0;t<r.length-1;t++)e.push({a:r[t],b:r[t+1]})}return(t,n,r)=>{let i=1;for(let{a,b:o}of e)i=Math.min(i,d3(t,n,r,a,o,.0025,.0025));return i}})();function d8(e,t,n){let r={min:[-.054,-.094,-.2],max:[.056,.03,.076],skin:t,place:n};e.addSolid({...r,field:n8,cell:.0066,max:[.056,-.055,.076],color:xb}).addSolid({...r,field:r8,cell:.0056,max:[.056,-.04,.076],color:bb}).addSolid({...r,field:a8,cell:.0058,color:vb}).addSolid({...r,field:s8,cell:.0036,color:yb,buriedIn:{field:a8,depth:8e-4}}).addSolid({...r,field:c8,cell:.0036,color:yb,buriedIn:{field:a8,depth:8e-4}}).addSolid({...r,field:u8,cell:.0025,min:[-.027,-.06,-.102],max:[.029,.01,-.026],color:Sb,buriedIn:{field:a8,depth:.0012}})}var f8=.435,p8=-.855,m8=.088,h8={thigh:0,knee:1,shin:2,foot:3,toes:4},g8=5,_8=new K(0xc9cdd2),v8=new K(0x98a0aa),y8=new K(2303789),b8=gn.smoothstep,x8=(e,t,n)=>Math.exp(-(((e-t)/n)**2)),S8=-.843;function C8(e,t,n){let r=-e,i=Math.max(0,Math.sin(t)),a=Math.max(0,-Math.sin(t)),o=gn.lerp(.094,.069,b8(r,0,.42));o=gn.lerp(o,.06,b8(r,.52,.8)),o+=.007*i*x8(r,.56,.1),o+=.006*a*x8(r,f8,.06);let s=.5+.5*Math.sin(t+e*31+.4);o+=.0055*x8(r,f8,.075)*(.15+i)*Math.sin(e*130+1.2*Math.cos(t*2)),o+=.007*x8(r,.765,.048)*(.25+.75*s)*Math.sin(e*135+2*Math.sin(t+.5)+.8*Math.cos(t*2)),o+=.0036*Math.sin(e*27+t*2+.6)+.0024*Math.sin(e*49-t*3+2),o-=.003*x8(e+.05*Math.cos(t)*.35,-.335,.0032);let c=b8(r,.7949999999999999,.8109999999999999);o=gn.lerp(o,.047,c),o-=.014*b8(r,.836,.843)**2,n.x=o,n.y=o*1.04}var w8=(e,t,n,r)=>{let i=-n,a=b8(i,.35,.431),o=b8(i,.439,.52);r[h8.thigh]=1-a,r[h8.knee]=a*(1-o),r[h8.shin]=o},T8=new G().makeBasis(new U(-1,0,0),new U(0,0,1),new U(0,1,0)).setPosition(0,0,p8);function E8(){let e=e=>x8(e,-.335,.006),t=new a3(g8).addTube({stations:[...f3(.03,-.3,18),...f3(-.304,-.365,20),...f3(-.373,-.7969999999999999,46),...f3(-.7999999999999999,S8,11)],segments:32,radius:C8,skin:w8,color:(t,n,r,i)=>{let a=.7*x8(-r,f8,.05)*b8(n,.02,.07)+.8*x8(r,-.8029999999999999,.009)+.55*e(r+t/.075*.05*.35);i.copy(_8).lerp(v8,Math.min(1,a))}}),n=new a3(g8);return d8(n,function(e,t){return(n,r,i,a)=>{let o=Cb((-.096-i)/.032,0,1);a[t]=o,a[e]=1-o}}(h8.foot,h8.toes),T8),n.addTube({stations:f3(-.745,-.875,14),segments:20,radius:(e,t,n)=>{n.x=.032,n.y=.036},color:y8,skin:(e,t,n,r)=>{r[h8.shin]=b8(n,-.85,-.7949999999999999),r[h8.foot]=1-r[h8.shin]}}),{trousers:t.build(),shoe:n.build()}}var ex=class{root=new mi;solver=new a6(f8,.42);skeleton;bones;toeRest;hip=new U;ankle=new U;pole=new U;foot=new _n;toes=new _n;angles=new xr;constructor(e,t,n){this.root.scale.x=n;let r=new U(0,0,-.435),i=new U(0,0,p8),a=new _n().setFromRotationMatrix(T8),o=u6(this.root,[{position:new U},{position:r},{position:r},{position:i,quaternion:a},{position:new U(0,-gb+.02,_b).applyMatrix4(T8),quaternion:a,parent:h8.foot}]);this.skeleton=o,this.bones=o.bones,this.toeRest=this.bones[h8.toes].quaternion.clone(),this.root.add(d6(e.trousers,t.cloth,o),d6(e.shoe,t.gear,o))}apply(e,t,n,r){let{bones:i,solver:a,hip:o,ankle:s,foot:c}=this;c.setFromEuler(this.angles.set(e.foot[p6.pitch],-e.foot[p6.yaw],e.foot[p6.roll],`YXZ`)),s.set(0,gb,-_b).applyQuaternion(c),s.x+=e.ball[0],s.y+=e.ball[1],s.z+=e.ball[2],o.set(t+m8,n,r),a.solve(o,s,this.pole.fromArray(e.pole)),i[h8.thigh].position.copy(o),i[h8.thigh].quaternion.copy(a.upper),i[h8.knee].position.copy(a.joint),i[h8.knee].quaternion.copy(a.middle),i[h8.shin].position.copy(a.joint),i[h8.shin].quaternion.copy(a.lower),i[h8.foot].position.copy(a.end),i[h8.foot].quaternion.copy(c),this.toes.setFromEuler(this.angles.set(e.foot[p6.toe],0,0)),i[h8.toes].quaternion.copy(this.toeRest).multiply(this.toes)}dispose(){this.skeleton.dispose()}};function tx(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new xo;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=nx(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=nx(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function nx(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;let c=s.isInterleavedBufferAttribute?g:s.gpuType;if(i===-1&&(i=c),i!==c)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new ro(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}new Int32Array(new Float64Array(1).buffer);var rx=[0,.292,-.47],ix=.0125,ax=new K(4936540),ox=new K(1908773),sx=new K(0xc91511);function cx(){let e=[],t=(t,n,r,i,a)=>{t.translate(r,i,a);let o=t.getAttribute(`position`).count,s=new Float32Array(o*3);for(let e=0;e<o;e++)n.toArray(s,e*3);t.setAttribute(`color`,new ro(s,3)),e.push(t)},n=(e,t)=>new ul(e,e,t,20).rotateZ(Math.PI/2);t(n(ix,.45),ax,0,0,0);for(let e of[-1,1])t(n(.015000000000000001,.125),ox,e*.155,0,0),t(n(.0195,.008),sx,e*.225,0,0),t(new cl(.006,.238,.034),sx,e*.017,.10200000000000001,0),t(new cl(.006,.058,.17),sx,e*.017,.206,0),t(n(.026,.022),ax,0,.222,e*.055),t(n(.007,.05),ox,0,.222,e*.055);t(new cl(.044,.034,.04),ax,0,0,0);let r=tx(e);for(let t of e)t.dispose();return r}var{lerp:Z,clamp:lx,smoothstep:ux}=gn,dx=[-1,1],fx={knuckles:[.32,.38,.45,.52],middles:[.42,.5,.56,.6],digits:[-.05,.12,0,.18]},px={knuckles:[.78,.9,.98,1.05],middles:[1.1,1.2,1.25,1.25],digits:[-.09,.42,-.1,.42]},mx={knuckles:[.05,.1,.14,.12],middles:[.24,.26,.3,.34],digits:[.1,-.1,.12,.1]},hx={knuckles:[-.04,0,0,-.03],middles:[.1,.09,.1,.12],digits:[.09,-.06,.16,.05]},gx={knuckles:[.42,.46,.48,.46],middles:[.3,.32,.34,.34],digits:[.02,.06,.05,.22]},_x={knuckles:[1.12,1.15,1.18,1.22],middles:[1.42,1.45,1.45,1.4],digits:[-.1,.62,-.12,.62]},vx=[.172,-.205,.06],yx=new U,bx=new U,xx=new U,Sx=new U,Cx=new G,wx=new _n,Tx=new U(0,1,0);function Ex(e,t,n){yx.fromArray(t).normalize(),Sx.copy(yx).negate(),xx.fromArray(n).addScaledVector(Sx,-Sx.dot(xx)).normalize(),bx.crossVectors(xx,Sx),e.rotation.setFromRotationMatrix(Cx.makeBasis(bx,xx,Sx))}function e5(e,t,n=t,r=0){for(let i=0;i<4;i++)e.knuckles[i]=Z(t.knuckles[i],n.knuckles[i],r),e.middles[i]=Z(t.middles[i],n.middles[i],r),e.digits[i]=Z(t.digits[i],n.digits[i],r)}function t5(e,t,n,r,i,a=vx){e.wrist[0]=t,e.wrist[1]=n,e.wrist[2]=r,e.pole.set(i),e.shoulder.set(a)}function n5(e,t,n,r,i,a=[.12,0,-1]){e.ball[0]=t,e.ball[1]=n,e.ball[2]=r,e.pole.set(a),e.foot[p6.pitch]=i,e.foot[p6.yaw]=.1,e.foot[p6.roll]=0,e.foot[p6.toe]=0}function r5(e,t,n,r,i){e.trunk[m6.hipX]=t,e.trunk[m6.hipY]=n,e.trunk[m6.hipZ]=r,e.trunk[m6.lean]=i}function i5(e,t,n){if(!(n<=0)){for(let r=0;r<e.channels.length;r++)e.channels[r]+=(t.channels[r]-e.channels[r])*n;for(let r=0;r<2;r++)e.arms[r].rotation.slerp(t.arms[r].rotation,n)}}var a5=[0,0,0],o5=[0,0,0],s5=[0,0,0];function c5(e,t,n,r){for(let i=0;i<3;i++)e[i]=Z(t[i],n[i],r);return e}var l5=class{layer=new g6;ground(e,t,n){this.stand(e,t),t.running>0&&(this.run(this.layer,t),i5(e,this.layer,t.running)),t.crouching>0&&(this.crouch(this.layer,t),i5(e,this.layer,t.crouching)),n>.001&&this.absorbLanding(e,n*t.liveliness)}stand(e,t){let n=Math.sin(t.clock*1.7)*.004*t.liveliness;for(let t of dx){let r=+(t===1),i=e.arms[r];t5(i,.262,-.7+n,.015,[.35,0,1]),Ex(i,[-.06,-1,-.22],[1,0,-.12]),e5(i,fx),n5(e.legs[r],.105,0,t===1?-.155:-.18,0),e.legs[r].foot[p6.yaw]=.14}r5(e,0,.9+n*.5,.15,.02)}run(e,t){let{stride:n,sprinting:r,liveliness:i}=t,a=ux(t.headingZ,.2,.9);for(let o of dx){let s=+(o===1),c=e.arms[s],l=n.armSwing(o)*Z(.55,1,i)*Z(.75,1,r)*(1-.5*a),u=.5+.5*l;t5(c,Z(.3,Z(.262,.24,r),u),Z(-.47,Z(-.365,-.305,r),u)-.05*(1-l*l),Z(.13,Z(-.34,-.395,r),u),[.42,-.55,.8]),Ex(c,c5(a5,[.05,-.35,-.9],[-.22,.42,-.9],u),c5(o5,[1,.05,0],[.93,.38,.05],u)),e5(c,fx,px,Z(.6,1,r)),this.runningLeg(e.legs[s],t,o)}r5(e,0,Z(.87,.835,r)+.012*Math.cos(n.phase*Math.PI*4),.12,-.03)}runningLeg(e,t,n){let{stride:r,sprinting:i,headingX:a,headingZ:o}=t,s=r.footPhase(n),c=2*r.stepLength,l=lx(Z(.74,.88,i)/c,.22,.6),u=Z(.2,.26,i),d=u-l*c,f=lx(-o,-1,1),p,m=0,h,g=0;if(s<l){let e=s/l;p=u-s*c,h=.16*(1-ux(e,0,.18))-.85*ux(e,.48,1)**1.4,g=Math.max(0,-h)*.85,h>0&&(m=h*.02)}else{let e=(s-l)/(1-l);p=Z(d,u,e*e*(3-2*e))+.07*Math.sin(Math.PI*e)*e,m=Z(.2,.34,i)*Math.sin(Math.PI*e**.72),h=Z(-.85,.16,ux(e,.18,.92))-Z(.3,.55,i)*Math.sin(Math.PI*lx(e/.6,0,1)),g=.72*(1-ux(e,0,.2))}let _=Z(.35,1,lx(f,0,1));n5(e,Z(.092,.068,i)+a*n*p,m,o*p-.115,h*_),e.foot[p6.toe]=g*_,e.foot[p6.yaw]=.06}crouch(e,t){for(let n of dx){let r=+(n===1),i=e.arms[r],a=t.stride.armSwing(n)*t.running;t5(i,.395,-.375,-.02-.1*a,[.7,-.3,.7]),Ex(i,[0,-.55,-.85],[.9,.4,0]),e5(i,fx),n5(e.legs[r],.13,.05*Math.max(0,a),(n===t.leadSide?-.2:.06)+.16*a,n===t.leadSide?0:-.45,[.3,0,-1]),e.legs[r].foot[p6.toe]=n===t.leadSide?0:.42}r5(e,0,.4,.19,-.12)}absorbLanding(e,t){for(let n of e.arms){let e=Math.min(1,t*.9);n.wrist[0]=Z(n.wrist[0],.335,e),n.wrist[1]=Z(n.wrist[1],-.335,e),n.wrist[2]=Z(n.wrist[2],-.37,e)}e.trunk[m6.hipY]-=.2*t,e.trunk[m6.hipZ]+=.05*t}air(e,t){let{verticalSpeed:n,clock:r,liveliness:i,leadSide:a}=t,o=ux(-n,-2.5,4),s=ux(-n,9,17),c=ux(-n,2,8)*(1-s);for(let t of dx){let n=+(t===1),l=e.arms[n],u=t===a?0:1,d=r*6.5+(t===1?0:1.9),f=s*i;t5(l,Z(Z(.36,.285,u),Z(.445,.47,s),o),Z(Z(-.37,-.275,u),Z(-.255,-.1,s),o)+.045*f*Math.sin(d),Z(Z(-.22,-.385,u),Z(-.36,-.34,s),o)+.045*f*Math.cos(d),c5(s5,[.55,-.6,.6],[.55,-.8,.45],o)),Ex(l,c5(a5,[-.12,.4,-.9],[.3,.22,-.9],o),c5(o5,[.8,.6,.1],[.12,.96,.25],o)),e5(l,fx,mx,o);let p=t===a,m=p?-.3:.36,h=p?.26:.3,g=.1*f*Math.sin(d*.8+(p?0:Math.PI));n5(e.legs[n],.095,Z(h,Z(p?.13:.19,.05,c),o),Z(m,Z(p?-.24:.1,p?-.4:-.3,c),o)+g,Z(p?-.15:-1.05,p?.12:Z(-.45,.05,c),o))}r5(e,0,.9,Z(.06,.14,o),.02)}slide(e,t){let{clock:n,liveliness:r,leadSide:i}=t,a=.004*r*Math.sin(n*47);for(let n of dx){let r=+(n===1),o=e.arms[r],s=n===i;s?(t5(o,.375,-.265+a,-.375,[.6,-.75,.3]),Ex(o,[-.02,.5,-.86],[.1,.7,.7]),e5(o,mx),o.digits[0]=.2):(t5(o,.36,Math.max(-.52,.045-t.eyeHeight),.2,[.3,.2,1]),Ex(o,[.7,-.05,.6],[0,1,0]),e5(o,hx)),s?n5(e.legs[r],.085,.36+a,-.9,.95,[.05,1,-.1]):n5(e.legs[r],.125,.155+a,-.66,.62,[.35,1,-.2]),e.legs[r].foot[p6.yaw]=s?.12:.28}r5(e,0,.185,-.03,.85)}wallRun(e,t){let{stride:n,headingX:r,headingZ:i,wallSide:a,liveliness:o}=t;for(let s of dx){let c=+(s===1),l=e.arms[c],u=s===a,d=n.armSwing(s)*o;if(u){let e=-i,n=r*s,a=.435+.045*d,o=t.wallDistance-.034;t5(l,r*s*a+e*o,-.085-.02*d,i*a+n*o,[.35,-1,.35]),Ex(l,[r*s*.62+e*.02,.78,i*.62+n*.02],[-e,0,-n]),e5(l,hx)}else{let e=.5+.5*d;t5(l,Z(.4,.33,e),Z(-.4,-.3,e),Z(-.1,-.36,e),[.7,-.6,.4]),Ex(l,c5(a5,[.25,-.1,-.95],[0,.32,-.95],e),[.55,.83,.1]),e5(l,fx,mx,.45)}let f=e.legs[c];this.runningLeg(f,t,s);let p=a*s;f.ball[0]+=p*.27,f.ball[1]+=.1,f.foot[p6.roll]=p*.65}r5(e,-a*.07,.9,.075,0)}vault(e,t){let{progress:n,leadSide:r}=t;for(let i of dx){let a=+(i===1),o=e.arms[a],s=i===r,c=ux(n,0,s?.16:.24),l=ux(n,s?.3:.38,.8),u=ux(n,.66,1),d=Z(-.24,(t.handSurface===null?Z(-.305,-.6,l):lx(t.handSurface,Z(-.34,-.62,l),-.26))+.034,c),f=Z(Z(-.42,-.48,c),.08,l);t5(o,Z(.215,.26,l)+(s?0:.03),Z(d,-.44,u),Z(f,-.1,u),[.75,-.25,.6]),Ex(o,c5(a5,[-.18,.12*(1-c),-1],[.1,-.35,-.9],u),c5(o5,[.1,1,.05],[.8,.6,0],u)),e5(o,hx,fx,u);let p=Math.sin(Math.PI*lx(n*1.05,0,1));n5(e.legs[a],Z(.09,.13,p),.46*p,Z(-.02,s?-.24:-.12,p),-.35*p,[.35,.3,-1])}r5(e,0,.9,.1,-.12)}mantle(e,t){let{progress:n,leadSide:r}=t,i=ux(n,.12,.5),a=ux(n,.5,.88),o=ux(n,.72,1),s=Z(Z(-.1,-.33,ux(n,0,.42)),-.62,ux(n,.4,.8)),c=t.handSurface===null?s:lx(t.handSurface,-.66,.25);for(let t of dx){let s=+(t===1),l=e.arms[s],u=Z(-.012,.034,i);t5(l,Z(.215,.25,i),Z(c+u,-.5,o),Z(Z(-.42,-.45,i),.02,a),c5(s5,[.45,-1,.1],[.9,.1,.6],i)),Ex(l,c5(a5,c5(s5,[-.08,.42,-.9],[-.3,0,-.95],i),[0,-.6,-.7],o),c5(o5,c5(s5,[.05,.9,.42],[0,1,0],i),[.9,.4,0],o)),e5(l,gx,hx,i);let d=t===r?Math.sin(Math.PI*ux(n,.25,1)):0,f=ux(n,.75,1);n5(e.legs[s],.1,Z(.1,0,f)+.44*d,Z(.05,-.1,f)-.22*d,Z(-.75,0,Math.max(f,d)))}r5(e,0,.9,.1,-.06)}zipline(e,t){let{clock:n,liveliness:r,leadSide:i}=t,a=r*Math.sin(n*2.1),o=r*Math.sin(n*3.3);for(let n of dx){let r=+(n===1),s=e.arms[r];t5(s,.155,rx[1]-.07,rx[2]+.052,[1,.2,.6],[.245,.005,.07]),Ex(s,[0,.94,-.34],[0,.34,.94]),e5(s,_x),s.wrist[1]-=rx[2]*Math.tan(t.cableSlope),wx.setFromAxisAngle(Tx,t.cableYaw*n),yx.fromArray(s.wrist).applyQuaternion(wx).toArray(s.wrist),s.rotation.premultiply(wx);let c=n===i;n5(e.legs[r],(c?.125:.155)+n*.02*a,(c?1.1:1)+.018*o*(c?1:-1),c?-.93:-.86,c?.42:.3,[.1,1,-.3]),e.legs[r].foot[p6.yaw]=.12}r5(e,.015*a,.93,-.08,.32)}},u5=Math.PI*2,d5=class{phase=0;stepLength=1;lastSide=1;lastDistance=NaN;distanceSinceStep=0;phaseError=0;update(e,t){let n=t.strideDistance-this.lastDistance;this.lastDistance=t.strideDistance;let r=n>0&&n<2?n:0;this.distanceSinceStep+=r;let i=f5(t.speed);this.stepLength+=(i-this.stepLength)*(1-Math.exp(-6*e));let a=this.phaseError*(1-Math.exp(-16*e));this.phaseError-=a,this.phase=p5(this.phase+r/(2*this.stepLength)+a)}footstep(e){let t=e===1?0:.5;this.phaseError=p5(t-this.phase+.5)-.5,e!==this.lastSide&&this.distanceSinceStep>.4&&this.distanceSinceStep<2.6&&(this.stepLength=gn.lerp(this.stepLength,this.distanceSinceStep,.5)),this.lastSide=e,this.distanceSinceStep=0}footPhase(e){return e===1?this.phase:p5(this.phase+.5)}armSwing(e){return-Math.cos((this.footPhase(e)-.03)*u5)}};function f5(e){return e<6?gn.mapLinear(Math.max(e,0),0,6,.6,1):gn.clamp(gn.mapLinear(e,6,10,1,1.9),1,2.1)}var p5=e=>e-Math.floor(e),m5=.735,h5=[.15,.47,.045],g5=new K(0xd9dcdf),_5=new K(3817544),v5=(e,t,n,r)=>{r[0]=1},y5=(e,t,n)=>l3(d3(e,t,n*1.06,[-.074,0,.006],[.074,0,.006],.098,.098),d3(e,t,n*1.1,[-.05,.07,.004],[.05,.07,.004],.086,.086),.05),b5=(e,t,n)=>{let r=d3(e,t,n*1.02,[-.062,.06,0],[.062,.06,0],.112,.112),i=d3(e,t,n*1.12,[-.064,.31,.03],[.064,.31,.03],.098,.098),a=d3(e,t,n*1.12,[-.105,.485,.052],[.105,.485,.052],.072,.072),o=.003*Math.sin(t*74+1.7*Math.sin(e*21+.8))*Math.exp(-(((t-.11)/.07)**2))+.0022*Math.sin(t*31+e*27);return l3(l3(r,i,.18),a,.16)-o},x5=(e,t,n)=>u3(b5(e,t,n),.036-t,.012),S5=(e,t,n)=>u3(b5(e,t,n)-.0015,Math.abs(t-.04)-.014,.008),C5=(e,t,n)=>u3(b5(e,t,n)-.0016,Math.max(Math.abs(e)-.0045,n,.05-t),.002);function w5(){return new a3(1).addSolid({field:y5,min:[-.19,-.12,-.12],max:[.19,.21,.13],cell:.012,color:_8,skin:v5}).build()}function T5(){let e={field:b5,depth:.001};return new a3(1).addSolid({field:x5,min:[-.21,0,-.14],max:[.21,.6,.15],cell:.0095,color:g5,skin:v5}).addSolid({field:S5,min:[-.21,0,-.14],max:[.21,.08,.15],cell:.007,color:_5,skin:v5,buriedIn:e}).addSolid({field:C5,min:[-.016,.03,-.15],max:[.016,.57,.06],cell:.0035,color:_5,skin:v5,buriedIn:e}).build()}var{clamp:E5,smoothstep:e7}=gn;rx[1]+.188;var t7=1.64,n7=.72,r7=1.32,i7=.95,a7=.9,o7=6,s7=10,c7=4,l7=.3,u7={ground:13,air:11,slide:17,wallrun:15,vault:24,mantle:18,zipline:15},d7=(e,t)=>1-Math.exp(-e*t),f7=class{armsRoot=new mi;legsRoot=new mi;handSurfaceY=null;wallDistance=.35;materials=hb();geometries;arms;legs;seat;jacket;trolley;poses=new l5;target=new g6;blender=new v6;stride=new d5;motion={stride:this.stride,clock:0,modeTime:0,progress:0,running:0,sprinting:0,crouching:0,headingX:0,headingZ:-1,verticalSpeed:0,eyeHeight:t7,wallSide:0,cableYaw:0,cableSlope:0,leadSide:1,handSurface:null,wallDistance:.35,liveliness:1};bodyToCamera=new _n;chest=new U;fingers=new U;lastPosition=new U;lastMode=null;lastYaw=0;restartPose=!1;landing=0;landingVelocity=0;turnLag=0;trolleyRelease=1/0;constructor(){let e=db(),t=E8();this.arms=[new pb(e,this.materials,-1),new pb(e,this.materials,1)],this.legs=[new ex(t,this.materials,-1),new ex(t,this.materials,1)],this.seat=new ws(w5(),this.materials.cloth),this.jacket=new ws(T5(),this.materials.cloth),this.trolley=new ws(cx(),this.materials.gear),this.trolley.visible=!1,this.seat.receiveShadow=this.jacket.receiveShadow=!0,this.geometries=[...Object.values(e),...Object.values(t),this.seat.geometry,this.jacket.geometry,this.trolley.geometry],this.armsRoot.add(this.arms[0].root,this.arms[1].root,this.trolley),this.legsRoot.add(this.legs[0].root,this.legs[1].root,this.seat,this.jacket)}onEvent(e){switch(e.type){case`footstep`:this.stride.footstep(e.side);break;case`jump`:this.motion.leadSide=e.from===`ground`?this.stride.lastSide===1?-1:1:this.motion.leadSide;break;case`land`:this.landingVelocity+=22*e7(e.impact,2.5,15);break;case`vault`:this.motion.leadSide=this.motion.leadSide===1?-1:1,this.restartPose=!0;break;case`mantle`:this.restartPose=!0}}update(e,t,n){let r=E5(e,0,.1);this.stride.update(r,t),this.readMotion(r,t,n),this.choosePose(t.mode);let i=this.lastPosition.distanceTo(this.lastPosition.set(t.x,t.y,t.z))>c7;this.lastMode===null||i?this.blender.snap(this.target):(this.lastMode!==t.mode||this.restartPose)&&this.blender.startTransition(this.target,u7[t.mode]),this.lastMode=t.mode,this.restartPose=!1,this.blender.update(this.target,r),this.applyPose(t),this.updateTrolley(r,t)}setVisible(e){this.armsRoot.visible=e,this.legsRoot.visible=e}dispose(){this.armsRoot.removeFromParent(),this.legsRoot.removeFromParent();for(let e of[...this.arms,...this.legs])e.dispose();for(let e of this.geometries)e.dispose();this.materials.dispose()}readMotion(e,t,n){let{motion:r}=this;r.clock+=e,r.modeTime=t.modeTime,r.progress=E5(t.actionProgress,0,1),r.verticalSpeed=t.vy,r.liveliness=n?.35:1,r.wallDistance=this.wallDistance,t.wallSide!==0&&(r.wallSide=t.wallSide),r.running+=(e7(t.speed,.3,3.2)-r.running)*d7(11,e),r.sprinting+=(e7(t.speed,o7,s7)-r.sprinting)*d7(7,e),r.crouching+=(+!!t.crouched-r.crouching)*d7(12,e);let i=E5((t.height-i7)/.8500000000000001,0,1),a=t.mode===`vault`?r7:gn.lerp(n7,t7,i);if(r.eyeHeight+=(a-r.eyeHeight)*d7(14,e),r.handSurface=this.handSurfaceY===null?null:this.handSurfaceY-(t.y+r.eyeHeight),t.speed>.5){let n=Math.sin(t.yaw),i=Math.cos(t.yaw),a=d7(12,e);r.headingX+=((t.vx*i-t.vz*n)/t.speed-r.headingX)*a,r.headingZ+=((t.vx*n+t.vz*i)/t.speed-r.headingZ)*a}t.mode===`zipline`&&t.speed>.5&&(r.cableYaw=E5(Math.atan2(-r.headingX,-r.headingZ),-.9,a7),r.cableSlope=E5(Math.atan(t.vy/t.speed),-.6,.6));let o=Math.atan2(Math.sin(t.yaw-this.lastYaw),Math.cos(t.yaw-this.lastYaw));this.lastYaw=t.yaw;let s=e>0?E5(o/e,-5,5):0;this.turnLag+=(-s*.006*r.liveliness-this.turnLag)*d7(9,e);let c=this.landingVelocity+9*this.landing,l=Math.exp(-9*e);this.landing=(this.landing+c*e)*l,this.landingVelocity=(this.landingVelocity-9*c*e)*l}choosePose(e){let{poses:t,target:n,motion:r}=this;switch(e){case`ground`:return t.ground(n,r,Math.min(this.landing,1));case`air`:return t.air(n,r);case`slide`:return t.slide(n,r);case`wallrun`:return t.wallRun(n,r);case`vault`:return t.vault(n,r);case`mantle`:return t.mantle(n,r);case`zipline`:return t.zipline(n,r)}}applyPose(e){let t=this.blender.output;this.bodyToCamera.set(Math.sin(-e.pitch/2),0,0,Math.cos(-e.pitch/2));let n=e.mode===`zipline`||e.mode===`mantle`?0:this.turnLag,{trunk:r}=t,i=r[m6.hipY];this.seat.position.set(r[m6.hipX],i,r[m6.hipZ]),this.seat.rotation.x=r[m6.lean]*.8,this.jacket.position.copy(this.seat.position),this.jacket.rotation.x=r[m6.lean],this.jacket.scale.y=E5((this.motion.eyeHeight-i)/m5,.25,1);for(let a=0;a<2;a++){let o=a===1?1:-1;e.mode===`wallrun`&&o===e.wallSide&&this.keepOffWall(t.arms[a],o),this.chest.set(0,h5[1]*this.jacket.scale.y,h5[2]).applyEuler(this.jacket.rotation).add(this.jacket.position),this.chest.set(this.chest.x*o+h5[0],this.chest.y-this.motion.eyeHeight,this.chest.z),this.arms[a].apply(t.arms[a],this.bodyToCamera,this.chest,n*o),this.legs[a].apply(t.legs[a],r[m6.hipX]*o,i,r[m6.hipZ])}}keepOffWall(e,t){let n=-this.motion.headingZ,r=this.motion.headingX*t;this.fingers.set(0,0,-S6).applyQuaternion(e.rotation);let i=Math.max(0,this.fingers.x*n+this.fingers.z*r-.01),a=e.wrist[0]*n+e.wrist[2]*r+i-(this.wallDistance-.034);if(a<=0)return;let o=a*e7(this.motion.modeTime,0,.09);e.wrist[0]-=n*o,e.wrist[2]-=r*o}updateTrolley(e,t){let{trolley:n}=this;if(t.mode===`zipline`?this.trolleyRelease=0:this.trolleyRelease+=e,n.visible=this.trolleyRelease<l7,!n.visible)return;let r=this.trolleyRelease,{cableYaw:i,cableSlope:a}=this.motion,o=rx[1]-rx[2]*Math.tan(a)+5*r*r+1.2*r;n.rotation.set(a,i,0,`YXZ`),n.position.set(rx[0],o,rx[2]).applyAxisAngle(pi.DEFAULT_UP,i).applyQuaternion(this.bodyToCamera),n.quaternion.premultiply(this.bodyToCamera)}},p7=[1,.85,.72,.6],m7=1/48,h7=2,g7=60,_7=.9,v7=class{step=0;slowTime=0;average=1/60;before=0;trialFrames=0;settled=!1;get scale(){return p7[this.step]}reset(){this.step=0,this.slowTime=0,this.average=1/60,this.trialFrames=0,this.settled=!1}update(e){if(this.settled)return!1;let t=Math.min(e,.1);return this.average+=(t-this.average)*.05,this.trialFrames>0?--this.trialFrames>0||this.average<this.before*_7?!1:(this.step--,this.settled=!0,!0):(this.slowTime=Math.max(0,this.slowTime+(t>m7?t:-t*2)),this.slowTime<h7||this.step===p7.length-1?!1:(this.slowTime=0,this.before=this.average,this.trialFrames=g7,this.step++,!0))}},y7=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,b7=class{renderer;speedBlur=0;scene;camera;target;glowA;glowB;quadScene=new Ci;quadCamera=new bp(-1,1,1,-1,0,1);quad;bright=x7(`
  uniform sampler2D source;
  uniform vec2 texel;
  varying vec2 vUv;
  void main() {
    vec3 sum = vec3(0.0);
    for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) {
      // Clamped so a single glinting pixel cannot flicker the whole glow.
      sum += min(texture2D(source, vUv + (vec2(x, y) * 2.0 - 1.0) * texel).rgb, vec3(6.0));
    }
    sum *= 0.25;
    float luma = dot(sum, vec3(0.2126, 0.7152, 0.0722));
    gl_FragColor = vec4(sum * smoothstep(1.05, 2.4, luma), 1.0);
  }
`,{source:null,texel:new H});blur=x7(`
  uniform sampler2D source;
  uniform vec2 direction;
  varying vec2 vUv;
  void main() {
    vec3 sum = texture2D(source, vUv).rgb * 0.227;
    sum += (texture2D(source, vUv + direction * 1.385).rgb + texture2D(source, vUv - direction * 1.385).rgb) * 0.316;
    sum += (texture2D(source, vUv + direction * 3.231).rgb + texture2D(source, vUv - direction * 3.231).rgb) * 0.0703;
    gl_FragColor = vec4(sum, 1.0);
  }
`,{source:null,direction:new H});final=x7(`
  uniform sampler2D source;
  uniform sampler2D glow;
  uniform float glowStrength;
  uniform float exposure;
  uniform float speedBlur;
  uniform float aspect;
  varying vec2 vUv;

  vec3 filmic(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }

  float hash(vec2 p) {
    return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  }

  void main() {
    vec2 fromCentre = vUv - 0.5;
    float radius = length(fromCentre * vec2(aspect, 1.0));
    vec3 color = texture2D(source, vUv).rgb;

    // Only the edges of the view streak; the middle stays sharp to aim with.
    float streak = speedBlur * smoothstep(0.42, 1.0, radius);
    if (streak > 0.002) {
      float jitter = hash(gl_FragCoord.xy);
      vec3 sum = color;
      for (int i = 1; i < 8; i++) {
        float t = (float(i) + jitter - 0.5) / 7.0;
        sum += texture2D(source, vUv - fromCentre * t * streak).rgb;
      }
      color = sum / 8.0;
    }

    color += texture2D(glow, vUv).rgb * glowStrength;
    color *= exposure;
    color = filmic(color);

    // Cool shadows against clean whites.
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    color = mix(color, color * vec3(0.87, 0.99, 1.16), (1.0 - smoothstep(0.0, 0.62, luma)) * 0.75);
    color = mix(vec3(luma), color, 1.1);
    color *= 1.0 - 0.16 * smoothstep(0.55, 1.15, radius);

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    #include <colorspace_fragment>
    // Breaks up banding in the sky gradient.
    gl_FragColor.rgb += (hash(gl_FragCoord.xy + 17.0) - 0.5) / 255.0;
  }
`,{source:null,glow:null,glowStrength:.35,exposure:1,speedBlur:0,aspect:1});glowEnabled=!0;constructor(e,t,n){this.renderer=e,this.scene=t,this.camera=n,this.target=this.createTarget(4);let r={type:_,depthBuffer:!1};this.glowA=new lr(1,1,r),this.glowB=new lr(1,1,r),this.quad=new ws(new wd(2,2),this.final),this.quad.frustumCulled=!1,this.quadScene.add(this.quad)}set exposure(e){this.final.uniforms.exposure.value=e}configure(e){this.glowEnabled=e.glow,this.final.uniforms.glowStrength.value=e.glow?.35:0,this.target.samples!==e.samples&&(this.target.dispose(),this.target=this.createTarget(e.samples),this.resize())}resize(){let e=this.renderer.getDrawingBufferSize(new H);this.target.setSize(e.x,e.y);let t=Math.max(1,e.x>>2),n=Math.max(1,e.y>>2);this.glowA.setSize(t,n),this.glowB.setSize(t,n),this.final.uniforms.aspect.value=e.x/e.y}render(){let{renderer:e}=this;if(e.setRenderTarget(this.target),e.render(this.scene,this.camera),this.glowEnabled){let{width:e,height:t}=this.glowA;this.bright.uniforms.source.value=this.target.texture,this.bright.uniforms.texel.value.set(1/this.target.width,1/this.target.height),this.pass(this.bright,this.glowA);for(let n of[1,2.4])this.blur.uniforms.source.value=this.glowA.texture,this.blur.uniforms.direction.value.set(n/e,0),this.pass(this.blur,this.glowB),this.blur.uniforms.source.value=this.glowB.texture,this.blur.uniforms.direction.value.set(0,n/t),this.pass(this.blur,this.glowA)}this.final.uniforms.source.value=this.target.texture,this.final.uniforms.glow.value=this.glowA.texture,this.final.uniforms.speedBlur.value=this.speedBlur*.16,this.pass(this.final,null)}dispose(){this.target.dispose(),this.glowA.dispose(),this.glowB.dispose(),this.quad.geometry.dispose();for(let e of[this.bright,this.blur,this.final])e.dispose()}pass(e,t){this.quad.material=e,this.renderer.setRenderTarget(t),this.renderer.render(this.quadScene,this.quadCamera)}createTarget(e){return new lr(1,1,{type:_,samples:e})}};function x7(e,t){return new cf({vertexShader:y7,fragmentShader:e,uniforms:Object.fromEntries(Object.entries(t).map(([e,t])=>[e,{value:t}])),depthTest:!1,depthWrite:!1,toneMapped:!1})}var S7=new U(-.62,.66,.42).normalize(),C7=new K().setRGB(.25,.6,.98),w7={color:new K().setRGB(1,.955,.88),intensity:5.9},T7={sky:new K().setRGB(.34,.6,1),ground:new K().setRGB(.42,.55,.74),intensity:1.15,environmentIntensity:.42};function E7(){return new Si(C7.getHex(),.00145)}var e9=`
  vec3 hazeTowards(vec3 haze, vec3 direction, vec3 sunDirection) {
    float glare = max(dot(normalize(vec3(direction.x, 0.0, direction.z) + 1e-5),
      normalize(vec3(sunDirection.x, 0.0, sunDirection.z))), 0.0);
    return haze * mix(vec3(1.0), vec3(2.5, 1.45, 1.05), pow(glare, 4.0));
  }
`,t9=class{object=new mi;light;direction=S7;right=new U;up=new U;center=new U;halfSize=62;constructor(e){this.light=new Sp(w7.color,w7.intensity),this.light.castShadow=!0;let{shadow:t}=this.light;t.mapSize.set(e,e),t.camera.left=t.camera.bottom=-this.halfSize,t.camera.right=t.camera.top=this.halfSize,t.camera.near=1,t.camera.far=260,t.bias=-2e-4,t.normalBias=.03,t.radius=2.2,this.right.crossVectors(new U(0,1,0),this.direction).normalize(),this.up.crossVectors(this.direction,this.right).normalize();let n=new sp(T7.sky,T7.ground,T7.intensity);this.object.add(this.light,this.light.target,n)}setShadowMapSize(e){let{shadow:t}=this.light;t.mapSize.x!==e&&(t.mapSize.set(e,e),t.map?.dispose(),t.map=null)}follow(e,t){let{center:n,right:r,up:i,direction:a,light:o}=this;n.set(e.x-Math.sin(t)*34,e.y-4,e.z-Math.cos(t)*34);let s=this.halfSize*2/o.shadow.mapSize.x,c=Math.round(n.dot(r)/s)*s,l=Math.round(n.dot(i)/s)*s,u=n.dot(a);n.set(0,0,0).addScaledVector(r,c).addScaledVector(i,l).addScaledVector(a,u),o.target.position.copy(n),o.position.copy(n).addScaledVector(a,130)}dispose(){this.light.dispose()}},n9=-Math.PI/2,r9=Math.PI/2,i9=r9-.465,a9=.6,o9=.34,s9=[{minX:-10,maxX:10,minZ:-20,maxZ:8,top:0,style:`strips`,open:{north:[[-4,4]]}},{minX:-10,maxX:10,minZ:-60,maxZ:-24,top:-.6,style:`panel`,open:{south:[[-5,5]],north:[[-4,5]]}},{minX:-7,maxX:9,minZ:-82,maxZ:-64.8,top:-1.2,style:`grid`,open:{south:[[-5,6]],north:[[-1,7]]}},{minX:-5,maxX:11,minZ:-106.5,maxZ:-85.8,top:.7,style:`panel`,open:{south:`none`,north:[[-1,8]]}},{minX:-4,maxX:13,minZ:-128.5,maxZ:-112.1,top:-2.4,style:`strips`,open:{south:[[-2,9]],north:[[0,8]]}},{minX:-6,maxX:12,minZ:-154.5,maxZ:-136.6,top:-3,style:`curtain`,open:{south:[[-3,10]],north:[[2,4.4]]}},{minX:-6,maxX:52,minZ:-196.5,maxZ:-170.5,top:-3,style:`strips`,open:{south:[[2,4.4]],east:[[-187.4,-181.5]]}},{minX:53,maxX:68,minZ:-204.5,maxZ:-187.5,top:10,style:`curtain`,wallRun:!0},{minX:67,maxX:92,minZ:-187.4,maxZ:-162.5,top:-4.5,style:`grid`,open:{west:[[-187.4,-178.5]],north:[[77,89]]}},{minX:74,maxX:92,minZ:-210.5,maxZ:-193,top:-4.5,style:`panel`,open:{south:[[77,89]],north:[[78,85.7]]}},{minX:86,maxX:98,minZ:-223.5,maxZ:-211.5,top:6,style:`panel`,wallRun:!0},{minX:68,maxX:80.5,minZ:-235.5,maxZ:-220.5,top:6,style:`panel`,wallRun:!0},{minX:74,maxX:96,minZ:-278.5,maxZ:-236,top:-5.5,style:`strips`,open:{south:[[76,92]],west:`none`,north:`none`,east:`none`}},{minX:74,maxX:96,minZ:-278.5,maxZ:-258.5,top:-3.4,style:`panel`,base:-5.5,open:{south:`none`,north:`none`,west:`none`,east:`none`}},{minX:74,maxX:96,minZ:-278.5,maxZ:-270,top:-1.3,style:`panel`,base:-3.4,open:{south:`none`,west:[[-277.6,-274.6]]}},{minX:-16,maxX:14,minZ:-326.5,maxZ:-298.5,top:-18,style:`grid`,open:{east:[[-315.5,-301.5]],west:[[-317.5,-307.5]]}},{minX:-42,maxX:-21.5,minZ:-324.5,maxZ:-302.5,top:-19.2,style:`strips`,open:{east:[[-318.5,-306.5]],west:[[-317.5,-307.5]]}},{minX:-69,maxX:-48,minZ:-322.5,maxZ:-300.5,top:-20.6,style:`curtain`,open:{east:[[-318.5,-306.5]],west:[[-316.5,-307.5]]}},{minX:-106,maxX:-77.5,minZ:-326.5,maxZ:-298.5,top:-22.6,style:`panel`,open:{east:[[-320.5,-304.5]],west:[[-317.5,-307.5]]}},{minX:-158,maxX:-112.5,minZ:-326.5,maxZ:-298.5,top:-23.8,style:`strips`,open:{east:[[-319.5,-305.5]]}}],c9=[...s9.flatMap(function(e){if(e.wallRun)return[];let t=[],n=o9/2,r=(e,n,r,i)=>{if(r===`none`)return;let a=e;for(let[e,o]of[...r??[],[n,n]]){let n=e-a;n>.05&&t.push({kind:`parapet`,length:n,h:a9,thickness:o9,...i(a+n/2,n)}),a=o}},{minX:i,maxX:a,minZ:o,maxZ:s,top:c,open:l}=e;return r(i,a,l?.north,e=>({x:e,y:c,z:o+n})),r(i,a,l?.south,e=>({x:e,y:c,z:s-n,yaw:Math.PI})),r(o+o9,s-o9,l?.west,e=>({x:i+n,y:c,z:e,yaw:Math.PI/2})),r(o+o9,s-o9,l?.east,e=>({x:a-n,y:c,z:e,yaw:-Math.PI/2})),t}),{kind:`stairHut`,x:0,y:0,z:5.6,w:5,h:3.1,d:3.6,door:`red`,doorSide:`front`},{kind:`acUnit`,x:-6.6,y:0,z:-4,w:2.4,h:1.5,d:1.8},{kind:`acUnit`,x:-6.6,y:0,z:-7,w:2.4,h:1.5,d:1.8,variant:1},{kind:`ventBox`,x:7,y:0,z:-3.5,w:2.2,h:1.9,d:3.2},{kind:`skylight`,x:6.4,y:0,z:-12,w:3.4,h:.55,d:5},{kind:`antennaMast`,x:-8.4,y:0,z:5.6,h:7},{kind:`takeoffMark`,x:0,y:0,z:-20,w:8},{kind:`landingMark`,x:0,y:-.6,z:-24,w:10},{kind:`overheadDuct`,x:0,y:-.6,z:-34.5,w:14,clearance:1.16,h:1.25,d:1.5,accent:`red`},{kind:`ventBox`,x:-8.4,y:-.6,z:-34.5,w:2.4,h:2.5,d:3},{kind:`ventBox`,x:8.4,y:-.6,z:-34.5,w:2.4,h:2.5,d:3},{kind:`vaultBlock`,x:.5,y:-.6,z:-46.5,w:7,h:1.05,d:1},{kind:`acUnit`,x:-5.2,y:-.6,z:-46.5,w:2.8,h:1.7,d:2.2},{kind:`acUnit`,x:6.7,y:-.6,z:-46.5,w:2.8,h:1.7,d:2.2,variant:1},{kind:`solarRow`,x:-7,y:-.6,z:-53,w:3.4,d:5},{kind:`takeoffMark`,x:.5,y:-.6,z:-60,w:9},{kind:`checkpointPad`,x:.5,y:-.6,z:-54,w:8},{kind:`landingMark`,x:.5,y:-1.2,z:-64.8,w:11},{kind:`ventBox`,x:-4.6,y:-1.2,z:-74,w:2.4,h:1.5,d:4},{kind:`acUnit`,x:-4.2,y:-1.2,z:-79,w:2.4,h:1.4,d:1.8},{kind:`roofHatch`,x:7,y:-1.2,z:-69},{kind:`takeoffMark`,x:3,y:-1.2,z:-82,w:8},{kind:`ledgeTrim`,x:3,y:.7,z:-85.8,length:12},{kind:`chimneyStack`,x:9.4,y:.7,z:-89,h:3.2},{kind:`chimneyStack`,x:9.4,y:.7,z:-91,h:2.6},{kind:`skylight`,x:-2,y:.7,z:-97,w:3,h:.55,d:6},{kind:`acUnit`,x:9,y:.7,z:-99.5,w:2.4,h:1.5,d:3},{kind:`takeoffMark`,x:3.5,y:.7,z:-106.5,w:9},{kind:`landingMark`,x:3.5,y:-2.4,z:-112.1,w:11},{kind:`waterTank`,x:10.4,y:-2.4,z:-124.9,r:1.7,h:3.4},{kind:`redRamp`,x:4,y:-2.4,z:-125.5,w:3.6,h:1.1,d:5.4},{kind:`acUnit`,x:-2,y:-2.4,z:-118,w:2.2,h:1.3,d:1.8},{kind:`landingMark`,x:3.5,y:-3,z:-136.6,w:13},{kind:`skylight`,x:-3,y:-3,z:-146.5,w:3,h:.55,d:6},{kind:`ventBox`,x:9.6,y:-3,z:-148.5,w:2.6,h:2.1,d:4},{kind:`gangway`,x:3.2,y:-3,z:-162.5,w:1.7,length:16.4},{kind:`checkpointPad`,x:3.2,y:-3,z:-172.9,w:6},{kind:`stairHut`,x:-1.6,y:-3,z:-191.5,w:5,h:3,d:4,door:`white`,doorSide:`back`},{kind:`antennaMast`,x:4,y:-3,z:-194,h:8},{kind:`overheadDuct`,x:15,y:-3,z:-182,yaw:n9,w:14,clearance:1.16,h:1.2,d:1.5,accent:`red`},{kind:`ventBox`,x:15,y:-3,z:-172.9,w:3,h:2.6,d:3.8},{kind:`ventBox`,x:15,y:-3,z:-192.73,w:3,h:2.6,d:6.86},{kind:`ductTunnel`,x:26,y:-3,z:-182,yaw:n9,w:9,clearance:1.2,h:1.1,d:4.5,accent:`red`},{kind:`ventBox`,x:26,y:-3,z:-173.9,w:4.4,h:2.3,d:5.8},{kind:`ventBox`,x:26,y:-3,z:-191.68,w:4.4,h:2.3,d:8.96},{kind:`overheadDuct`,x:37.5,y:-3,z:-182.5,yaw:n9,w:14,clearance:1.16,h:1.2,d:1.5,accent:`red`},{kind:`acUnit`,x:37.5,y:-3,z:-173.1,w:2.6,h:2.1,d:3.6},{kind:`ventBox`,x:37.5,y:-3,z:-192.93,w:3,h:2.6,d:6.46},{kind:`acUnit`,x:45.5,y:-3,z:-174.1,w:3,h:1.5,d:2},{kind:`waterTank`,x:45.5,y:-3,z:-193.1,r:1.9,h:3.8},{kind:`checkpointPad`,x:42.6,y:-3,z:-184,yaw:n9,w:7},{kind:`takeoffMark`,x:52,y:-3,z:-186.25,yaw:n9,w:2.2},{kind:`wallPanelRun`,x:60.4,y:-3.2,z:-187.5,length:13.6,h:3.6},{kind:`landingMark`,x:67,y:-4.5,z:-183,yaw:n9,w:8.8},{kind:`acUnit`,x:73,y:-4.5,z:-167.5,w:3,h:1.6,d:2.2},{kind:`acUnit`,x:77,y:-4.5,z:-167.5,w:3,h:1.6,d:2.2,variant:1},{kind:`ventBox`,x:89.4,y:-4.5,z:-176.5,w:2.4,h:2.2,d:6},{kind:`billboard`,x:90.6,y:-4.5,z:-167.5,yaw:r9,w:7,h:4,palette:`blue`,design:1},{kind:`checkpointPad`,x:82,y:-4.5,z:-181.5,w:7},{kind:`takeoffMark`,x:83,y:-4.5,z:-187.4,w:12},{kind:`landingMark`,x:83,y:-4.5,z:-193,w:12},{kind:`vaultBlock`,x:83,y:-4.5,z:-200.5,w:7,h:1.1,d:1.1},{kind:`ventBox`,x:77.4,y:-4.5,z:-200.5,w:3.6,h:2.2,d:3},{kind:`acUnit`,x:88.6,y:-4.5,z:-200.5,w:3.6,h:1.8,d:2.4},{kind:`takeoffMark`,x:84.7,y:-4.5,z:-210.5,w:2},{kind:`wallPanelRun`,x:86,y:-4.4,z:-217.5,yaw:-Math.PI/2,length:11,h:3.4,wallOn:`right`},{kind:`wallPanelRun`,x:80.5,y:-5,z:-228.1,yaw:Math.PI/2,length:14,h:3.4},{kind:`landingMark`,x:84,y:-5.5,z:-236,w:16},{kind:`overheadDuct`,x:84.5,y:-5.5,z:-247.5,w:14,clearance:1.16,h:1.2,d:1.5,accent:`red`},{kind:`ventBox`,x:76,y:-5.5,z:-247.5,w:2.8,h:2.6,d:3.4},{kind:`ventBox`,x:93.6,y:-5.5,z:-247.5,w:3.6,h:2.6,d:3.4},{kind:`ledgeTrim`,x:84.5,y:-3.4,z:-258.5,length:12},{kind:`acUnit`,x:76.2,y:-5.5,z:-256.5,w:2.6,h:1.5,d:2},{kind:`acUnit`,x:93.4,y:-5.5,z:-256.5,w:2.6,h:1.5,d:2},{kind:`ledgeTrim`,x:84,y:-1.3,z:-270,length:12},{kind:`solarRow`,x:92,y:-3.4,z:-264,w:4,d:5},{kind:`waterTank`,x:92.4,y:-1.3,z:-274.9,r:1.7,h:3.6},{kind:`checkpointPad`,x:80.4,y:-1.3,z:-273.2,yaw:i9,w:4},{kind:`zipTower`,x:77.6,y:-1.3,z:-276.9,h:9},{kind:`zipPost`,x:5.3,y:-18,z:-313.3,h:3.5},{kind:`zipPost`,x:3.5,y:-18,z:-309.3,h:3.5},{kind:`checkpointPad`,x:-3,y:-18,z:-312.5,yaw:r9,w:9},{kind:`stairHut`,x:4,y:-18,z:-322.5,w:5,h:3,d:4,door:`white`,doorSide:`back`},{kind:`acUnit`,x:-7,y:-18,z:-301.5,w:3,h:1.6,d:2.2},{kind:`acUnit`,x:-11,y:-18,z:-301.5,w:3,h:1.6,d:2.2,variant:1},{kind:`takeoffMark`,x:-16,y:-18,z:-312.5,yaw:r9,w:10},{kind:`landingMark`,x:-21.5,y:-19.2,z:-312.5,yaw:r9,w:12},{kind:`overheadDuct`,x:-31.5,y:-19.2,z:-312.5,yaw:r9,w:12,clearance:1.16,h:1.2,d:1.5,accent:`red`},{kind:`ventBox`,x:-31.5,y:-19.2,z:-321.5,w:3,h:2.5,d:5},{kind:`acUnit`,x:-31.5,y:-19.2,z:-304.4,w:2.6,h:1.8,d:2.6},{kind:`takeoffMark`,x:-42,y:-19.2,z:-312.5,yaw:r9,w:10},{kind:`landingMark`,x:-48,y:-20.6,z:-312.5,yaw:r9,w:12},{kind:`vaultBlock`,x:-56,y:-20.6,z:-312.5,yaw:r9,w:7,h:1.05,d:1},{kind:`acUnit`,x:-56,y:-20.6,z:-317.9,w:2.4,h:1.7,d:2.8},{kind:`acUnit`,x:-56,y:-20.6,z:-307.1,w:2.4,h:1.7,d:2.8},{kind:`redRamp`,x:-66,y:-20.6,z:-312,yaw:r9,w:4,h:1.1,d:5.4},{kind:`landingMark`,x:-77.5,y:-22.6,z:-312.5,yaw:r9,w:16},{kind:`skylight`,x:-90,y:-22.6,z:-307.2,w:7,h:.55,d:3.4},{kind:`acUnit`,x:-88,y:-22.6,z:-301.5,w:3,h:1.6,d:2.2},{kind:`acUnit`,x:-92,y:-22.6,z:-301.5,w:3,h:1.6,d:2.2,variant:1},{kind:`ventBox`,x:-92,y:-22.6,z:-319.6,w:6,h:2.2,d:3},{kind:`takeoffMark`,x:-106,y:-22.6,z:-312.5,yaw:r9,w:10},{kind:`landingMark`,x:-112.5,y:-23.8,z:-312.5,yaw:r9,w:14},{kind:`skylight`,x:-126,y:-23.8,z:-322,w:8,h:.55,d:3},{kind:`acUnit`,x:-124,y:-23.8,z:-301.5,w:3,h:1.6,d:2.2},{kind:`acUnit`,x:-128,y:-23.8,z:-301.5,w:3,h:1.6,d:2.2,variant:1},{kind:`finishPad`,x:-144,y:-23.8,z:-312.5,yaw:r9,w:12,d:10},{kind:`finishGate`,x:-142,y:-23.8,z:-312.5,yaw:r9,w:10,h:6},{kind:`flagPole`,x:-140,y:-23.8,z:-304.5,h:7,color:`red`},{kind:`flagPole`,x:-140,y:-23.8,z:-320.5,h:7,color:`red`},{kind:`antennaMast`,x:-154,y:-23.8,z:-322.5,h:9}],l9=[{from:{x:76.2,y:1.9,z:-275.3},to:{x:4.4,y:-14.6,z:-311.3}}],u9=[{name:`Start`,x:0,y:0,z:1.5,yaw:0,trigger:{minX:-10,maxX:10,minZ:-1,maxZ:8}},{name:`Rooftops`,x:.5,y:-.6,z:-52.5,yaw:0,trigger:{minX:-10,maxX:10,minZ:-60,maxZ:-54}},{name:`Vent Field`,x:3.2,y:-3,z:-173.5,yaw:n9*.6,trigger:{minX:-6,maxX:14,minZ:-196.5,maxZ:-170.5}},{name:`Glass Wall`,x:41.5,y:-3,z:-186,yaw:n9+.07,trigger:{minX:42.6,maxX:52,minZ:-196.5,maxZ:-170.5}},{name:`Switchback`,x:82,y:-4.5,z:-179.5,yaw:0,trigger:{minX:74,maxX:92,minZ:-187.4,maxZ:-162.5}},{name:`High Line`,x:82.6,y:-1.3,z:-272.1,yaw:i9,trigger:{minX:74,maxX:96,minZ:-278.5,maxZ:-270}},{name:`Last Stretch`,x:0,y:-18,z:-312.1,yaw:r9,trigger:{minX:-16,maxX:3,minZ:-326.5,maxZ:-298.5}}],d9={x:-142,minZ:-317.5,maxZ:-307.5,minY:-24.2,maxY:-17.8},f9=[{minX:-10,maxX:10,minZ:-11,maxZ:8,keys:[`W`,`Shift`],text:`Sprint`},{minX:-10,maxX:10,minZ:-20,maxZ:-11,keys:[`Space`],text:`Jump the gap`},{minX:-10,maxX:10,minZ:-36,maxZ:-24,keys:[`C`],text:`Slide under`},{minX:-10,maxX:10,minZ:-47,maxZ:-36,keys:[`E`],text:`Vault`},{minX:-4,maxX:13,minZ:-128.5,maxZ:-116.5,keys:[`Space`],text:`Jump off the ramp`},{minX:7,maxX:15,minZ:-190.5,maxZ:-170.5,keys:[`C`],text:`Slide, then keep running`},{minX:35,maxX:52,minZ:-196.5,maxZ:-170.5,keys:[`Space`],text:`Jump at the wall and hold W to run along it`},{minX:52,maxX:67,minZ:-190.5,maxZ:-174.5,keys:[`Space`],text:`Jump off the wall`},{minX:74,maxX:92,minZ:-210.5,maxZ:-193,keys:[`Space`],text:`Run the right wall, jump across to the left`},{minX:74,maxX:98,minZ:-236,maxZ:-210.5,keys:[`Space`],text:`Jump to the left wall`},{minX:74,maxX:96,minZ:-258.5,maxZ:-249.5,keys:[`Space`],text:`Jump at the ledge to climb`},{minX:74,maxX:96,minZ:-278.5,maxZ:-270,keys:[`E`],text:`Grab the line`},{minX:-69,maxX:-57.5,minZ:-322.5,maxZ:-300.5,keys:[`Space`],text:`Jump off the ramp`}];function p9(e){for(let t of s9)e.add({x:(t.minX+t.maxX)/2,z:(t.minZ+t.maxZ)/2,width:t.maxX-t.minX,depth:t.maxZ-t.minZ,minY:t.base??-90,maxY:t.top,wallRun:t.wallRun});for(let t of c9)m9(e,t)}function m9(e,t){let{x:n,y:r,z:i,yaw:a=0}=t,o=(t,o,s,c,l,u,d={})=>e.add({x:n+t*Math.cos(a)+o*Math.sin(a),z:i-t*Math.sin(a)+o*Math.cos(a),width:s,depth:c,yaw:a,minY:r+l,maxY:r+u,...d});switch(t.kind){case`acUnit`:case`ventBox`:case`vaultBlock`:case`skylight`:o(0,0,t.w,t.d,0,t.h,{surface:`metal`});break;case`stairHut`:case`planter`:o(0,0,t.w,t.d,0,t.h);break;case`overheadDuct`:{o(0,0,t.w,t.d,t.clearance,t.clearance+t.h,{surface:`metal`});let e=t.w/2-.2;o(-e,0,.2,t.d*.8,0,t.clearance),o(e,0,.2,t.d*.8,0,t.clearance);break}case`ductTunnel`:{o(0,0,t.w,t.d,t.clearance,t.clearance+t.h,{surface:`metal`});let e=t.w/2-.05;o(-e,0,.1,t.d,0,t.clearance),o(e,0,.1,t.d,0,t.clearance);break}case`redRamp`:o(0,0,t.w,t.d,0,t.h,{ramp:!0,surface:`metal`});break;case`gangway`:o(0,0,t.w,t.length,-.3,0,{surface:`metal`});break;case`parapet`:o(0,0,t.length,t.thickness,0,t.h);break;case`railing`:o(0,0,t.length,.08,0,t.h);break;case`waterTank`:o(0,0,t.r*1.8,t.r*1.8,0,t.h);break;case`chimneyStack`:o(0,0,1.3,.75,0,t.h);break;case`zipTower`:o(0,0,1.6,1.6,0,t.h);break;case`zipPost`:case`antennaMast`:case`flagPole`:o(0,0,.24,.24,0,t.h);break;case`finishGate`:o(-t.w/2+.3,0,.6,.8,0,t.h),o(t.w/2-.3,0,.6,.8,0,t.h);break;case`checkpointPad`:for(let e of[-1,1])o(e*t.w/2,0,.14,.14,0,1.1);break;case`solarRow`:o(0,0,t.w,t.d,0,.5,{surface:`metal`});break;case`roofHatch`:o(0,0,1,1,0,.4,{surface:`metal`});break;case`billboard`:o(0,0,t.w,.4,0,t.h)}}var h9=new K(1.7,.02,.015),g9=1.1,_9=.14,v9=new K(1.5,1.7,1.8),y9=class{object;list=u9;geometry=new cl(.1,_9,.16);material=new os;constructor(){let e=c9.filter(e=>e.kind===`checkpointPad`);this.object=new Cc(this.geometry,this.material,e.length*2);let t=new G;e.forEach((e,n)=>{let r=e.yaw??0;for(let i of[-1,1]){let a=i*e.w/2;t.makeRotationY(r).setPosition(e.x+Math.cos(r)*a,e.y+g9+_9/2,e.z-Math.sin(r)*a),this.object.setMatrixAt(n*2+(i+1)/2,t)}}),this.object.frustumCulled=!1,this.showProgress(0)}reached(e,t,n,r){for(let i=this.list.length-1;i>e;i--){let{trigger:e,y:a}=this.list[i];if(!(n<a-.4||n>a+3)&&t>e.minX&&t<e.maxX&&r>e.minZ&&r<e.maxZ)return i}return null}crossedFinish(e,t,n){return e<d9.x&&n>d9.minZ&&n<d9.maxZ&&t>d9.minY&&t<d9.maxY}showProgress(e){for(let t=0;t<this.object.count;t++)this.object.setColorAt(t,Math.floor(t/2)<e?v9:h9);this.object.instanceColor&&(this.object.instanceColor.needsUpdate=!0)}dispose(){this.object.dispose(),this.geometry.dispose(),this.material.dispose()}},b9=class{state;constructor(e){this.state=e*0x9e3779b1>>>0}next(){this.state=this.state+0x6d2b79f5>>>0;let e=this.state;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}range(e,t){return e+(t-e)*this.next()}int(e,t){return Math.floor(this.range(e,t+1))}chance(e){return this.next()<e}pick(e){return e[Math.floor(this.next()*e.length)]}},x9=3.6,S9=1.5;function C9(e,n){let r=document.createElement(`canvas`);r.width=e.pixels,r.height=e.pixelsHigh??e.pixels;let i=r.getContext(`2d`);i.scale(r.width/e.width,r.height/e.height),n(i,e.width,e.height);let a=new il(r);return a.wrapS=a.wrapT=t,a.repeat.set(1/e.width,1/e.height),a.colorSpace=e.data?``:ft,a.anisotropy=e.anisotropy,a}var w9=null;function T9(){if(w9)return w9;w9=document.createElement(`canvas`),w9.width=w9.height=256;let e=w9.getContext(`2d`),t=e.createImageData(256,256),n=new b9(77);for(let e=0;e<t.data.length;e+=4)t.data[e]=t.data[e+1]=t.data[e+2]=n.next()<.5?0:255,t.data[e+3]=n.next()*255;return e.putImageData(t,0,0),w9}function E9(e,t,n,r,i){e.save(),e.globalAlpha=i;for(let i=0;i<t-1e-6;i+=r)for(let t=0;t<n-1e-6;t+=r)e.drawImage(T9(),i,t,r,r);e.restore()}function eS(e,t,n,r,i,a,o,s){for(let c of[-t,0,t])for(let l of[-n,0,n]){let u=r+c,d=i+l;if(u+a<0||u-a>t||d+a<0||d-a>n)continue;let f=e.createRadialGradient(u,d,0,u,d,a);f.addColorStop(0,`rgba(${o},${s})`),f.addColorStop(.6,`rgba(${o},${s*.55})`),f.addColorStop(1,`rgba(${o},0)`),e.fillStyle=f,e.fillRect(u-a,d-a,a*2,a*2)}}function tS(e,t,n,r,i,a,o,s=`92,112,132`){for(let c=0;c<i;c++)eS(e,t,n,r.range(0,t),r.range(0,n),r.range(...a),s,r.range(...o))}function nS(e){return C9({width:16,height:16,pixels:2048,anisotropy:e},(e,t,n)=>{let r=new b9(11);e.fillStyle=`#f8f9f9`,e.fillRect(0,0,t,n);for(let i=0;i<t;i+=2)e.fillStyle=`rgba(110,130,150,${r.range(0,.045)})`,e.fillRect(i,0,2,n);tS(e,t,n,r,46,[.7,3.4],[.02,.075]),tS(e,t,n,r,60,[.12,.5],[.03,.1],`84,92,102`),E9(e,t,n,4,.05);for(let r=0;r<t;r+=2){e.fillStyle=`rgba(255,255,255,0.55)`,e.fillRect(r,0,.09,n),e.fillStyle=`rgba(70,88,108,0.13)`,e.fillRect(r+.09,0,.014,n);let t=r/2%2*4+2;for(let n of[t,t+8])e.fillStyle=`rgba(70,88,108,0.12)`,e.fillRect(r+.09,n,1.91,.014),e.fillStyle=`rgba(255,255,255,0.5)`,e.fillRect(r+.09,n-.07,1.91,.07)}e.fillStyle=`rgba(52,66,84,0.34)`,e.fillRect(0,0,.026,n),e.fillRect(t/2,0,.026,n),e.fillRect(0,0,t,.026),e.fillRect(0,n/2,t,.026);for(let i=0;i<7;i++){let i=r.range(.4,1.3),a=r.range(.3,.9),o=r.range(.4,t-1.8),s=r.range(.4,n-1.4);e.fillStyle=r.chance(.5)?`rgba(120,138,156,0.1)`:`rgba(255,255,255,0.7)`,e.fillRect(o,s,i,a),e.strokeStyle=`rgba(80,98,118,0.16)`,e.lineWidth=.012,e.strokeRect(o,s,i,a)}e.lineCap=`round`;for(let i=0;i<40;i++){let i=r.range(.4,t-.4),a=r.range(.4,n-.4),o=r.range(0,Math.PI*2),s=r.range(.05,.4);e.strokeStyle=`rgba(60,72,86,${r.range(.08,.26)})`,e.lineWidth=r.range(.006,.025),e.beginPath(),e.moveTo(i,a),e.lineTo(i+Math.cos(o)*s,a+Math.sin(o)*s),e.stroke()}})}function rS(e){return C9({width:8,height:8,pixels:512,anisotropy:e},(e,t,n)=>{let r=new b9(23);e.fillStyle=`#fbfbfc`,e.fillRect(0,0,t,n),tS(e,t,n,r,26,[.5,2.6],[.015,.05]);for(let i=0;i<46;i++){let i=r.range(0,t),a=r.range(0,n),o=r.range(.6,3),s=e.createLinearGradient(0,a,0,a+o);s.addColorStop(0,`rgba(90,108,126,${r.range(.03,.075)})`),s.addColorStop(1,`rgba(90,108,126,0)`),e.fillStyle=s,e.fillRect(i,a,r.range(.03,.16),Math.min(o,n-a))}E9(e,t,n,4,.035)})}function iS(e){return C9({width:7.2,height:x9*2,pixels:1024,anisotropy:e},(e,t,n)=>{let r=new b9(31);e.fillStyle=`#fafbfb`,e.fillRect(0,0,t,n);let i=t/4,a=n/4;for(let t=0;t<4;t++)for(let n=0;n<4;n++)e.fillStyle=`rgba(96,118,142,${r.range(0,.085)})`,e.fillRect(t*i,n*a,i,a);tS(e,t,n,r,16,[.6,2.2],[.015,.045]),E9(e,t,n,3.6,.035);for(let t=0;t<4;t++)e.fillStyle=`rgba(52,70,92,0.4)`,e.fillRect(t*i,0,.03,n),e.fillStyle=`rgba(255,255,255,0.8)`,e.fillRect(t*i+.03,0,.02,n);for(let n=0;n<4;n++){let r=n%2==0;e.fillStyle=r?`rgba(48,66,88,0.5)`:`rgba(60,80,104,0.26)`,e.fillRect(0,n*a,t,r?.05:.025);let i=e.createLinearGradient(0,n*a,0,n*a+.5);i.addColorStop(0,`rgba(80,100,122,0.09)`),i.addColorStop(1,`rgba(80,100,122,0)`),e.fillStyle=i,e.fillRect(0,n*a,t,.5)}})}function aS(e){return C9({width:6,height:6,pixels:512,anisotropy:e},(e,t,n)=>{let r=new b9(41);e.fillStyle=`#eff0f0`,e.fillRect(0,0,t,n),tS(e,t,n,r,50,[.2,1.8],[.02,.09],`78,86,96`),tS(e,t,n,r,20,[.3,1.2],[.05,.14],`255,255,255`),E9(e,t,n,2,.1),e.fillStyle=`rgba(50,58,68,0.28)`;for(let r of[0,3])e.fillRect(r,0,.025,n),e.fillRect(0,r,t,.025);e.fillStyle=`rgba(40,48,58,0.35)`;for(let t of[.6,2.4,3.6,5.4])for(let n of[.6,2.4,3.6,5.4])e.beginPath(),e.arc(t,n,.035,0,Math.PI*2),e.fill()})}function oS(e){return C9({width:2,height:2,pixels:256,anisotropy:e},(e,t,n)=>{let r=new b9(53);e.fillStyle=`#f3f5f6`,e.fillRect(0,0,t,n);for(let i=0;i<70;i++){let i=r.range(0,n);e.fillStyle=r.chance(.5)?`rgba(96,112,128,${r.range(.02,.07)})`:`rgba(255,255,255,${r.range(.05,.2)})`,e.fillRect(0,i,t,Math.min(r.range(.008,.06),n-i))}tS(e,t,n,r,12,[.15,.6],[.02,.07])})}function sS(e){return C9({width:.96,height:.96,pixels:256,anisotropy:e},(e,t,n)=>{let r=n/8;for(let n=0;n<8;n++){let i=n*r,a=e.createLinearGradient(0,i,0,i+r);a.addColorStop(0,`#f4f7f9`),a.addColorStop(.14,`#c3ccd4`),a.addColorStop(.55,`#8996a3`),a.addColorStop(.62,`#27303a`),a.addColorStop(1,`#10161d`),e.fillStyle=a,e.fillRect(0,i,t,r+.002)}e.fillStyle=`rgba(20,28,36,0.5)`,e.fillRect(0,0,.02,n),e.fillStyle=`rgba(255,255,255,0.35)`,e.fillRect(.02,0,.02,n)})}function cS(e){return C9({width:20,height:20,pixels:512,anisotropy:e},(e,t,n)=>{let r=new b9(67);e.fillStyle=`#d6dade`,e.fillRect(0,0,t,n),tS(e,t,n,r,40,[1,5],[.04,.16],`40,48,58`),tS(e,t,n,r,14,[1,4],[.05,.14],`255,255,255`),E9(e,t,n,5,.12),e.strokeStyle=`rgba(30,38,46,0.25)`,e.lineWidth=.06;for(let i=0;i<10;i++)e.strokeRect(r.range(0,t-5),r.range(0,n-4),r.range(1,5),r.range(.6,4))})}var lS={width:S9*8,height:x9*4};function uS(e){let t=[];return{map:C9({...lS,pixels:1024,anisotropy:e},(e,n,r)=>{let i=new b9(83);for(let a=0;a<r-.01;a+=x9){for(let r=0;r<n-.01;r+=S9){let n=i.range(.55,1.25),o=`rgb(${34*n},${48*n},${66*n})`,s=`rgb(${62*n},${84*n},${108*n})`,c=e.createLinearGradient(0,a,0,a+2.4);if(c.addColorStop(0,o),c.addColorStop(1,s),e.fillStyle=c,e.fillRect(r,a,S9,x9),i.chance(.24)){let n=i.pick([.5,.75,2.6]);t.push({x:r,y:a,drop:n}),e.fillStyle=`rgba(${i.pick([`198,212,226`,`170,188,206`,`214,220,226`])},${i.range(.22,.5)})`,e.fillRect(r,a,S9,n),e.fillStyle=`rgba(40,56,76,0.22)`;for(let t=.06;t<n;t+=.12)e.fillRect(r,a+t,S9,.04)}e.fillStyle=`#8796a5`,e.fillRect(r+S9-.045,a,.09,x9)}e.fillStyle=`#8796a5`,e.fillRect(0,a,.045,x9);let r=e.createLinearGradient(0,a,0,a+.75);r.addColorStop(0,`rgba(6,14,28,0.85)`),r.addColorStop(.55,`rgba(6,14,28,0.6)`),r.addColorStop(1,`rgba(6,14,28,0)`),e.fillStyle=r,e.fillRect(0,a,n,.75)}}),surface:C9({...lS,pixels:512,anisotropy:e,data:!0},(e,n,r)=>{e.fillStyle=`rgb(0,30,150)`,e.fillRect(0,0,n,r),e.fillStyle=`rgb(0,150,20)`;for(let n of t)e.fillRect(n.x,n.y,S9,n.drop);for(let t=0;t<=n;t+=S9)e.fillRect(t-.045,0,.09,r)})}}function dS(e){let t=.9;return{map:C9({...lS,pixels:1024,anisotropy:e},(e,n,r)=>{let i=new b9(97);for(let a=0;a<r-.01;a+=x9){for(let r=0;r<n-.01;r+=S9){let n=i.range(.78,1.16);e.fillStyle=`rgb(${96*n},${142*n},${178*n})`,e.fillRect(r,a,S9,x9),i.chance(.14)&&(e.fillStyle=`rgba(214,228,238,${i.range(.25,.5)})`,e.fillRect(r,a,S9,i.pick([.7,1.3,2.7]))),e.fillStyle=`rgba(38,66,96,0.5)`,e.fillRect(r,a+x9-t,S9,t)}e.fillStyle=`#dbe5ec`,e.fillRect(0,a,n,.07),e.fillStyle=`rgba(214,226,236,0.7)`,e.fillRect(0,a+x9-t,n,.045)}e.fillStyle=`#d3dfe8`;for(let t=0;t<=n;t+=S9)e.fillRect(t-.03,0,.06,r)}),surface:C9({...lS,pixels:512,anisotropy:e,data:!0},(e,t,n)=>{e.fillStyle=`rgb(0,18,205)`,e.fillRect(0,0,t,n),e.fillStyle=`rgb(0,140,30)`;for(let r=0;r<=t;r+=S9)e.fillRect(r-.03,0,.06,n);for(let r=0;r<n;r+=x9)e.fillRect(0,r,t,.07)}),normal:C9({...lS,pixels:256,anisotropy:e,data:!0},(e,t,n)=>{let r=new b9(101);for(let i=0;i<n-.01;i+=x9)for(let n=0;n<t-.01;n+=S9){let t=()=>Math.round(128+r.range(-5,5));e.fillStyle=`rgb(${t()},${t()},255)`,e.fillRect(n,i,S9,x9)}})}}function fS(e,t){return C9({width:24,height:8*x9,pixels:512,anisotropy:t},(t,n,r)=>{let i=new b9(e===`strips`?111:e===`grid`?113:117);t.fillStyle=e===`glass`?`#6f9dbd`:`#f4f6f8`,t.fillRect(0,0,n,r);for(let n=0;n<8;n++){let r=n*x9;for(let n=0;n<8;n++){let a=n*3,o=i.range(.7,1.25);e===`glass`?(t.fillStyle=`rgba(${40*o},${82*o},${122*o},0.75)`,t.fillRect(a+.12,r+.3,2.76,3.1)):e===`strips`?(t.fillStyle=`rgb(${46*o},${66*o},${90*o})`,t.fillRect(a,r+.2,2.86,1.95)):(t.fillStyle=`rgb(${48*o},${70*o},${96*o})`,t.fillRect(a+.6,r+.4,1.8,1.85))}}if(e===`glass`){t.fillStyle=`rgba(226,238,246,0.85)`;for(let e=0;e<8;e++)t.fillRect(e*3,0,.24,r)}})}var pS=.35,mS=4,hS=[`py`,`ny`];function gS(e,t,n,r,i,a={}){e.batcher.box(t,e.centerX,(n+r)/2,e.centerZ,e.width-i*2,r-n,e.depth-i*2,{tint:a.tint??function(e,t){return t===`white`||t===`panel`?e.wallColor:void 0}(e,t),skip:a.caps?void 0:hS})}function _S(e,t,n,r,i,a){let{batcher:o,width:s,depth:c,centerX:l,centerZ:u,minX:d,maxX:f,minZ:p,maxZ:m}=e,h=(n+r)/2,g=r-n,_=a.inset+a.depth/2,v=a.tint??e.wallColor,y=e=>typeof a.width==`number`?a.width:a.width(e);for(let e of i(s)){let n=l-s/2+e;o.box(t,n,h,m-_,y(s),g,a.depth,{tint:v,skip:[`py`,`ny`,`nz`]}),o.box(t,n,h,p+_,y(s),g,a.depth,{tint:v,skip:[`py`,`ny`,`pz`]})}for(let e of i(c)){let n=u-c/2+e;o.box(t,f-_,h,n,a.depth,g,y(c),{tint:v,skip:[`py`,`ny`,`nx`]}),o.box(t,d+_,h,n,a.depth,g,y(c),{tint:v,skip:[`py`,`ny`,`px`]})}}function vS(e,t,n){return r=>{let i=[];for(let a=t+e;a<r-n;a+=e)i.push(a);return i}}function yS(e,t,n,r,i){for(let a of[-1,1])for(let o of[-1,1])e.batcher.box(`white`,e.centerX+a*(e.width/2-i-r/2),(t+n)/2,e.centerZ+o*(e.depth/2-i-r/2),r,n-t,r,{tint:e.wallColor,skip:hS})}function bS(e,t){let{random:n,floors:r,floorsBottom:i}=e;if(e.accent!==void 0&&r>3){let a=Math.max(1,r-n.int(3,4));for(let n of[r-1,a]){let r=i+n*x9;gS(e,`white`,r,r+x9,t*.8,{tint:e.accent})}}if(r>8&&n.chance(.55)){let a=i+n.int(3,r-4)*x9;gS(e,`grille`,a,a+x9,t*.6)}}function xS(e){let{random:t,floors:n,floorsBottom:r,bandBottom:i}=e,a=e.detail===`near`,o=a?t.pick([.4,.5,.6]):.75,s=t.pick([1.25,1.45,1.7]);gS(e,`window`,r,i,o);for(let t=0;t<n;t++){let n=r+t*x9;gS(e,`white`,n,n+s,0,{caps:!0}),a&&gS(e,`white`,n+s,n+s+.14,o*.55,{tint:0xb9c5d0,caps:!0})}yS(e,r,i,t.pick([.9,1.6,2.4]),.06),a&&_S(e,`white`,r,i,vS(S9*t.pick([2,3,4]),o,1.6),{width:.34,inset:.16,depth:o}),bS(e,o*.5)}function SS(e){let{random:t,floors:n,floorsBottom:r,bandBottom:i}=e,a=e.detail===`near`?.45:.7,o=t.pick([1.3,1.6]),s=S9*2;gS(e,`window`,r,i,a);for(let t=0;t<n;t++){let n=r+t*x9;gS(e,`white`,n,n+o,.05,{caps:!0})}yS(e,r,i,1.7,0),_S(e,`white`,r,i,vS(s,a,1.8),{width:t.pick([.8,1.15]),inset:0,depth:a+.1}),bS(e,a*.8)}function CS(e){let{random:t,floors:n,floorsBottom:r,bandBottom:i}=e,a=e.detail===`near`,o=a?.28:.45;gS(e,`glass`,r,i,o);let s=t.pick([4,5,6]);for(let t=n-s;t>0;t-=s){let n=r+t*x9;gS(e,`white`,n-.3,n+.35,0,{caps:!0})}yS(e,r,i,.5,.05),_S(e,`white`,r,i,vS(S9*(a?t.pick([1,2]):2),o,.7),{width:a?.13:.2,inset:.05,depth:o,tint:0xe6edf2})}function wS(e){let{random:t,floors:n,floorsBottom:r,bandBottom:i}=e,a=e.detail===`near`?.5:.8;gS(e,`window`,r,i,a);let o=S9*t.pick([1,2]),s=t.range(7,12),c=e=>Math.max(1,Math.round(e/s)),l=e=>(e-o*(c(e)-1))/c(e);_S(e,`panel`,r,i,e=>Array.from({length:c(e)},(t,n)=>l(e)/2+n*(l(e)+o)),{width:l,inset:0,depth:a+.1});for(let t=0;t<n;t++){let n=r+t*x9;gS(e,`white`,n,n+1.2,a*.5,{caps:!0})}}function TS(e,t){let n=new b9(t.seed+1),r=t.top-t.bottom,i=Math.min(r,t.style===`curtain`?1.5:n.pick([1.9,2.3,2.8])),a=Math.max(0,Math.floor((r-i-mS)/x9)),o=t.top-i,s={...t,batcher:e,random:n,floors:a,bandBottom:o,width:t.maxX-t.minX,depth:t.maxZ-t.minZ,centerX:(t.minX+t.maxX)/2,centerZ:(t.minZ+t.maxZ)/2,floorsBottom:o-a*x9};e.box(`roof`,s.centerX,t.top-pS/2,s.centerZ,s.width,pS,s.depth,{skip:[`ny`]});let c=.14;if(gS(s,`white`,t.top-pS-c,t.top-pS,.12,{tint:7307926}),gS(s,t.style===`panel`?`panel`:`white`,o,t.top-pS-c,0,{caps:!0}),s.floorsBottom-t.bottom>.05){let e=Math.min(1.4,(s.floorsBottom-t.bottom)/2);gS(s,`white`,s.floorsBottom-e,s.floorsBottom,0,{caps:!0}),gS(s,`window`,t.bottom,s.floorsBottom-e,.55),yS(s,t.bottom,s.floorsBottom-e,1.4,.1),_S(s,`white`,t.bottom,s.floorsBottom-e,vS(S9*3,.55,2.2),{width:.5,inset:.1,depth:.5})}if(a!==0)switch(t.style){case`strips`:xS(s);break;case`grid`:SS(s);break;case`curtain`:CS(s);break;case`panel`:wS(s)}}var ES=[{face:`px`,normal:[1,0,0],corners:[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],axes:[`z`,`y`]},{face:`nx`,normal:[-1,0,0],corners:[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],axes:[`z`,`y`]},{face:`py`,normal:[0,1,0],corners:[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],axes:[`x`,`z`]},{face:`ny`,normal:[0,-1,0],corners:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],axes:[`x`,`z`]},{face:`pz`,normal:[0,0,1],corners:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],axes:[`x`,`y`]},{face:`nz`,normal:[0,0,-1],corners:[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],axes:[`x`,`y`]}],eC=[[0,0],[1,0],[1,1],[0,1]],tC=new G,nC=new W,rC=new U,iC=new U,aC=new K,oC=new _n,sC=new xr(0,0,0,`YXZ`),cC=new U(1,1,1),lC=new U(0,1,0),uC=class{buckets=new Map;stack=[new G];cellSize;constructor(e=72){this.cellSize=e}at(e,t,n,r,i){let a=new G().makeRotationY(r).setPosition(e,t,n);this.stack.push(this.top().clone().multiply(a)),i(),this.stack.pop()}box(e,t,n,r,i,a,o,s={}){sC.set(s.pitch??0,s.yaw??0,s.roll??0),tC.compose(rC.set(t,n,r),oC.setFromEuler(sC),cC),tC.premultiply(this.top());let c=this.bucketFor(e,tC);nC.setFromMatrix4(tC),aC.set(s.tint??0xffffff);let l=1-(s.ao??0),u={x:i,y:a,z:o};for(let e of ES){if(s.skip?.includes(e.face))continue;let t=c.vertexCount;iC.set(...e.normal).applyMatrix3(nC).normalize();let n=s.uv===`unit`?1:u[e.axes[0]],r=s.uv===`unit`?1:u[e.axes[1]];e.corners.forEach((e,t)=>{rC.set(e[0]*i/2,e[1]*a/2,e[2]*o/2).applyMatrix4(tC);let s=e[1]<0?l:1;c.positions.push(rC.x,rC.y,rC.z),c.normals.push(iC.x,iC.y,iC.z),c.uvs.push(eC[t][0]*n,eC[t][1]*r),c.colors.push(aC.r*s,aC.g*s,aC.b*s,1)}),c.indices.push(t,t+1,t+2,t,t+2,t+3),c.vertexCount+=4}}block(e,t,n,r,i,a,o,s={}){this.box(e,t,n+a/2,r,i,a,o,s)}rod(e,t,n,r,i={}){let a=new U(t.x,t.y,t.z),o=new U(n.x,n.y,n.z).sub(a),s=o.length();if(s<1e-5)return;let c=new ul(i.radiusTo??r,r,s,i.segments??10,1,!(i.caps??!0)),l=c.getAttribute(`uv`);for(let e=0;e<l.count;e++)l.setXY(e,l.getX(e)*r*Math.PI*2,l.getY(e)*s);let u=new G().compose(a.addScaledVector(o,.5),new _n().setFromUnitVectors(lC,o.normalize()),cC);this.add(e,c,u,i.tint),c.dispose()}add(e,t,n=new G,r=0xffffff){tC.multiplyMatrices(this.top(),n);let i=this.bucketFor(e,tC);nC.getNormalMatrix(tC),aC.set(r);let a=t.getAttribute(`position`),o=t.getAttribute(`normal`),s=t.getAttribute(`uv`),c=t.getAttribute(`color`),l=i.vertexCount;for(let e=0;e<a.count;e++){rC.fromBufferAttribute(a,e).applyMatrix4(tC),i.positions.push(rC.x,rC.y,rC.z),iC.fromBufferAttribute(o,e).applyMatrix3(nC).normalize(),i.normals.push(iC.x,iC.y,iC.z),i.uvs.push(s?s.getX(e):0,s?s.getY(e):0);let t=c?c.getX(e):1,n=c?c.getY(e):1,r=c?c.getZ(e):1,l=c&&c.itemSize===4?c.getW(e):1;i.colors.push(aC.r*t,aC.g*n,aC.b*r,l)}let u=t.getIndex();if(u)for(let e=0;e<u.count;e++)i.indices.push(l+u.getX(e));else for(let e=0;e<a.count;e++)i.indices.push(l+e);i.vertexCount+=a.count}contact(e,t,n,r,i,a={}){let o=a.spread??.6,s=a.strength??.42;tC.makeRotationY(a.yaw??0).setPosition(e,t+.012,n).premultiply(this.top());let c=this.bucketFor(`contact`,tC),l=c.vertexCount,u=[[0,s],[o*.35,s*.42],[o,0]];for(let[e,t]of u)for(let n=0;n<4;n++){let a=n===0||n===3?1:-1,o=n<2?1:-1;for(let s=0;s<4;s++){let l=(n+s/3)*Math.PI/2;rC.set(a*r/2+Math.cos(l)*e,0,o*i/2+Math.sin(l)*e).applyMatrix4(tC),c.positions.push(rC.x,rC.y,rC.z),c.normals.push(0,1,0),c.uvs.push(0,0),c.colors.push(1,1,1,t)}}for(let e=0;e<u.length-1;e++)for(let t=0;t<16;t++){let n=l+e*16+t,r=l+e*16+(t+1)%16,i=n+16,a=r+16;c.indices.push(n,r,i,r,a,i)}c.vertexCount+=16*u.length}build(e,t,n={}){let r=[];for(let[i,a]of this.buckets){let o=new xo;if(o.setAttribute(`position`,new q(a.positions,3)),o.setAttribute(`normal`,new q(a.normals,3)),o.setAttribute(`uv`,new q(a.uvs,2)),a.material===`contact`)o.setAttribute(`color`,new q(a.colors,4));else{let e=new Float32Array(a.vertexCount*3);for(let t=0;t<a.vertexCount;t++)e[t*3]=a.colors[t*4],e[t*3+1]=a.colors[t*4+1],e[t*3+2]=a.colors[t*4+2];o.setAttribute(`color`,new ro(e,3))}o.setIndex(a.indices),o.computeBoundingSphere(),o.computeBoundingBox();let s=new ws(o,e[a.material]);s.name=`batch:${i}`;let c=a.material===`contact`;s.castShadow=!c&&(n.castShadow??!0),s.receiveShadow=!c&&(n.receiveShadow??!0),c&&(s.renderOrder=1),s.matrixAutoUpdate=!1,t.add(s),r.push(s)}return this.buckets.clear(),r}top(){return this.stack[this.stack.length-1]}bucketFor(e,t){let n=`${e}:${Math.floor(t.elements[12]/this.cellSize)}:${Math.floor(t.elements[14]/this.cellSize)}`,r=this.buckets.get(n);return r||(r={material:e,positions:[],normals:[],uvs:[],colors:[],indices:[],vertexCount:0},this.buckets.set(n,r)),r}},dC=function(){let e=pm.toHalfFloat(-1e4),t=new dc(new Uint16Array([e,e]),1,1,A,_);return t.needsUpdate=!0,t}(),fC={cityShadeMap:{value:dC},cityShadeArea:{value:new sr(0,0,1,1)},citySunDirection:{value:S7}},pC=`
  varying vec3 vCityPosition;
`,mC=`
  vec4 cityPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cityPosition = instanceMatrix * cityPosition;
  #endif
  vCityPosition = (modelMatrix * cityPosition).xyz;
`,hC=`
  varying vec3 vCityPosition;
  uniform sampler2D cityShadeMap;
  uniform vec4 cityShadeArea;
  uniform vec3 citySunDirection;
  ${e9}

  // Compares with the four nearest texels and blends the results, so the edge of a
  // shadow is a soft line instead of a staircase.
  float citySunlight(vec2 shadeUv, float height) {
    vec2 size = vec2(textureSize(cityShadeMap, 0));
    vec2 texel = shadeUv * size - 0.5;
    ivec2 corner = ivec2(floor(texel));
    ivec2 last = ivec2(size) - 1;
    vec4 shadow = vec4(
      texelFetch(cityShadeMap, clamp(corner, ivec2(0), last), 0).r,
      texelFetch(cityShadeMap, clamp(corner + ivec2(1, 0), ivec2(0), last), 0).r,
      texelFetch(cityShadeMap, clamp(corner + ivec2(0, 1), ivec2(0), last), 0).r,
      texelFetch(cityShadeMap, clamp(corner + ivec2(1, 1), ivec2(0), last), 0).r);
    vec2 blend = fract(texel);
    float highest = max(max(shadow.x, shadow.y), max(shadow.z, shadow.w));
    float lowest = min(min(shadow.x, shadow.y), min(shadow.z, shadow.w));
    if (highest - lowest < 3.0) {
      // One continuous shadow plane: interpolate its height.
      shadow = vec4(mix(mix(shadow.x, shadow.y, blend.x), mix(shadow.z, shadow.w, blend.x), blend.y));
    }
    vec4 lit = smoothstep(-0.8, -0.2, height - shadow);
    float light = mix(mix(lit.x, lit.y, blend.x), mix(lit.z, lit.w, blend.x), blend.y);
    return smoothstep(0.15, 0.85, light);
  }
`,gC=`
  {
    vec3 outward = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
    // Step off the wall so it samples the street in front, not its own roof.
    vec2 shadeUv = (vCityPosition.xz + outward.xz * 0.75 - cityShadeArea.xy) * cityShadeArea.zw;
    float sunlit = citySunlight(shadeUv, vCityPosition.y);
    float skyOpen = exp(-max(texture2D(cityShadeMap, shadeUv).g - vCityPosition.y, 0.0) * 0.042);
    reflectedLight.directDiffuse *= sunlit;
    reflectedLight.directSpecular *= sunlit;
    // Clear blue skylight: shade is cooler and deeper than a neutral ambient.
    // Strong paint colours keep their hue instead of turning brown.
    float brightest = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b);
    float dullest = min(min(diffuseColor.r, diffuseColor.g), diffuseColor.b);
    float paint = smoothstep(0.55, 0.9, (brightest - dullest) / max(brightest, 0.001)) * smoothstep(0.2, 0.5, brightest);
    vec3 skylight = mix(vec3(0.48, 0.66, 0.90), vec3(1.9, 1.8, 1.0), paint);
    reflectedLight.indirectDiffuse *= mix(vec3(0.07, 0.17, 0.36), skylight, skyOpen);
    reflectedLight.indirectSpecular *= mix(0.3, 1.0, skyOpen) * CITY_REFLECTION;
  }
`,_C=`
  #ifdef USE_FOG
    vec3 fromCamera = vCityPosition - cameraPosition;
    float hazeDepth = length(fromCamera) * fogDensity;
    float haze = 1.0 - exp(-hazeDepth * hazeDepth);
    vec3 farHaze = hazeTowards(fogColor, fromCamera, citySunDirection);
    vec3 nearHaze = farHaze * vec3(0.4, 0.66, 0.9);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(nearHaze, farHaze, haze), haze);
  #endif
`,vC=`
  #ifdef USE_MAP
    float macro = texture2D(map, vMapUv * 0.137 + 0.31).g;
    diffuseColor.rgb *= 0.86 + 0.15 * smoothstep(0.72, 0.98, macro);
  #endif
`;function yC(e,t={}){let n=t.macroVariation??!1,r=(t.reflection??1).toFixed(2);return e.onBeforeCompile=e=>{Object.assign(e.uniforms,fC),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
${pC}`).replace(`#include <project_vertex>`,`#include <project_vertex>
${mC}`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
#define CITY_REFLECTION ${r}
${hC}`).replace(`#include <map_fragment>`,`#include <map_fragment>
${n?vC:``}`).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
${gC}`).replace(`#include <fog_fragment>`,_C)},e.customProgramCacheKey=()=>`city:${n}:${r}`,e}var bC={white:0xffffff,dark:2830648,blue:1595336,orange:0xf27c10,yellow:0xf3bd22},xC=new ll(1,20).rotateX(-Math.PI/2),SC=.32;function CC(e,t,n,r){let i=t.maxX-t.minX,a=t.maxZ-t.minZ,o=(t.minX+t.maxX)/2,s=(t.minZ+t.maxZ)/2,c=a-SC*2;for(let t of[-1,1])e.block(`white`,o,n,s+t*(a-SC)/2,i,r,SC,{ao:.25,skip:[`ny`]}),e.block(`white`,o+t*(i-SC)/2,n,s,SC,r,c,{ao:.25,skip:[`ny`]})}function wC(e,t,n,r,i,a){let{batcher:o,top:s,near:c}=e,l=.3;o.block(`metal`,t,s+l,n,r,a,i,{ao:.3}),o.block(`grille`,t,s+l+a*.18,n,r+.14,a*.62,i*.86,{skip:[`py`,`ny`]}),o.block(`white`,t,s,n,r*.86,l,i*.86,{tint:bC.dark,skip:[`py`,`ny`]});let u=Math.max(1,Math.round(r/Math.max(i,1.4))),d=Math.min(i,r/u)*.38;for(let e=0;e<u;e++){let i=t-r/2+(e+.5)*(r/u),c=s+l+a;o.rod(`metal`,{x:i,y:c,z:n},{x:i,y:c+.22,z:n},d*1.12,{segments:12,caps:!1}),o.add(`white`,xC,new G().makeScale(d*1.12,1,d*1.12).setPosition(i,c+.2,n),bC.dark)}c&&o.contact(t,s,n,r,i,{spread:.7})}function TC(e,t,n){let{batcher:r,top:i,random:a,near:o,volumes:s}=e,c=(t.minX+t.maxX)/2,l=(t.minZ+t.maxZ)/2,u=t.maxX-t.minX,d=t.maxZ-t.minZ,f=a.chance(.14);if(r.block(f||a.chance(.4)?`white`:`panel`,c,i,l,u,n,d,{ao:.2,tint:f?a.pick([bC.orange,bC.blue]):0xffffff,skip:[`ny`,`py`]}),r.block(`roof`,c,i+n,l,u+.3,.3,d+.3),s.push({...t,top:i+n+.3}),o&&r.contact(c,i,l,u,d,{spread:1}),u>5&&(r.block(`grille`,c+u*.2,i+n*.35,l,Math.min(2.6,u*.3),n*.45,d+.16,{skip:[`py`,`ny`]}),r.block(`white`,c-u*.26,i,l,1.1,2.15,d+.16,{tint:6122361,skip:[`py`,`ny`]})),d>5&&r.block(`grille`,c,i+n*.35,l-d*.15,u+.16,n*.45,Math.min(3,d*.35),{skip:[`py`,`ny`]}),a.chance(.6)){let t=i+n+.3,r=Math.min(2.4,d*.5,u*.5);wC({...e,top:t,near:!1},c-u*.15,l,r,r*.9,1)}a.chance(.55)&&EC(e,c+u*.36,l+d*.3,i+n,a.range(5,11))}function EC(e,t,n,r,i){let{batcher:a,random:o}=e;a.rod(`metal`,{x:t,y:r,z:n},{x:t,y:r+i,z:n},.09,{segments:6,radiusTo:.04});for(let e=0;e<3;e++){let s=r+i*(.5+e*.16),c=o.range(.4,1);a.rod(`metal`,{x:t-c,y:s,z:n},{x:t+c,y:s,z:n},.035,{segments:4})}}function ew(e,t,n,r,i){let{batcher:a,top:o,near:s,volumes:c}=e,l=1.1;for(let[e,i]of[[-1,-1],[1,-1],[1,1],[-1,1]])a.block(`white`,t+e*r*.62,o,n+i*r*.62,.16,l,.16,{tint:bC.dark,skip:[`py`,`ny`]});a.rod(`white`,{x:t,y:o+l,z:n},{x:t,y:o+l+i,z:n},r,{segments:18});for(let e of[.3,.68])a.rod(`metal`,{x:t,y:o+l+i*e,z:n},{x:t,y:o+l+i*e+.1,z:n},r+.04,{segments:18});a.rod(`metal`,{x:t,y:o+l+i,z:n},{x:t,y:o+l+i+r*.4,z:n},r,{segments:18,radiusTo:.15}),c.push({minX:t-r*.85,maxX:t+r*.85,minZ:n-r*.85,maxZ:n+r*.85,top:o+l+i}),s&&a.contact(t,o,n,r*1.5,r*1.5,{spread:.9,strength:.3})}function tw(e,t,n){let{batcher:r,top:i}=e,a=Math.abs(n.x-t.x)>Math.abs(n.z-t.z),o=Math.abs(a?n.x-t.x:n.z-t.z),s=(t.x+n.x)/2,c=(t.z+n.z)/2,l=.8;r.block(`metal`,s,i+.45,c,a?o:l,.65,a?l:o);for(let e=-o/2+.6;e<o/2;e+=2.6){let t=a?s+e:s,n=a?c:c+e;r.block(`metal`,t,i+.41,n,a?.1:.9,.73,a?.9:.1,{tint:0xb6c0c8}),r.block(`white`,t,i,n,a?.12:l,.45,a?l:.12,{tint:bC.dark,skip:[`py`,`ny`]})}}function nw(e,t,n,r,i){let{batcher:a,top:o,near:s}=e;a.block(`white`,t,o,n,r,.5,i,{ao:.2,skip:[`ny`]}),a.block(`glass`,t,o+.5,n,r-.3,.22,i-.3,{skip:[`ny`]}),s&&a.contact(t,o,n,r,i,{spread:.6})}function rw(e){let{batcher:t,random:n,rect:r,top:i,near:a}=e,o=r.maxX-r.minX,s=r.maxZ-r.minZ;if(CC(t,r,i,n.pick([.45,.6,1.05])),o<9||s<9){wC(e,(r.minX+r.maxX)/2,(r.minZ+r.maxZ)/2,2.2,1.6,1.2);return}let c=1.6,l=Math.max(1,Math.round((o-c*2)/10)),u=Math.max(1,Math.round((s-c*2)/10)),d=(o-c*2)/l,f=(s-c*2)/u,p=n.int(0,l*u-1);for(let o=0;o<l*u;o++){let s=r.minX+c+o%l*d,u=r.minZ+c+Math.floor(o/l)*f,m=s+d/2,h=u+f/2;if(o===p){let t=d*n.range(.55,.9),r=f*n.range(.5,.85);TC(e,{minX:m-t/2,maxX:m+t/2,minZ:h-r/2,maxZ:h+r/2},n.range(2.8,5));continue}let g=n.next();if(g<.42){let t=n.int(1,2),r=n.int(1,3),i=Math.min(2.6,d/r-.8),a=n.range(1,1.7);for(let n=0;n<t;n++)for(let o=0;o<r;o++)wC(e,m+(o-(r-1)/2)*(i+.7),h+(n-(t-1)/2)*2.7,i,1.7,a)}else if(g<.52){let t=Math.min(1.7,d*.2);ew(e,m-t*1.2,h,t,n.range(2,3.2)),n.chance(.6)&&ew(e,m+t*1.4,h,t,2.4)}else if(g<.66)tw(e,{x:s+.8,z:h},{x:s+d-.8,z:h}),a&&wC(e,m,h+2,2,1.5,1.2);else if(g<.8){let t=n.int(1,3);for(let n=0;n<t;n++)nw(e,m,h+(n-(t-1)/2)*2.6,Math.min(5,d*.6),1.7)}else if(g<.88)for(let e=0;e<4;e++){let r=m+(e-1.5)*.9;t.rod(`metal`,{x:r,y:i,z:h},{x:r,y:i+n.range(1,2.2),z:h},.2,{segments:8})}}}function iw(e,t,n,r,i){let a=r,o=r===`white`?i.pick([`orange`,`blue`]):r===`yellow`?`dark`:`white`;e.block(`white`,0,0,0,t,n,.3,{tint:bC[a]});let s=(r,i,a,s)=>e.box(`white`,r*t,i*n,.17,a*t,s*n,.1,{tint:bC[o],skip:[`nz`]}),c=(r,i,a,s=o,c=0)=>e.rod(`white`,{x:r*t,y:i*n,z:.12},{x:r*t,y:i*n,z:.24+c*.07},a*n,{segments:28,tint:bC[s]});switch(i.int(0,3)){case 0:s(.02,.56,.13,.46),s(.18,.62,.13,.34),s(.34,.68,.13,.22),s(-.27,.72,.3,.1);for(let e=0;e<7;e++)s(-.4+e*.045,.24,.028,.09);break;case 1:c(-.28,.52,.32),c(-.28,.52,.19,a,1),s(.17,.66,.44,.13),s(.11,.45,.32,.08),s(.07,.31,.24,.08);break;case 2:s(0,.2,.94,.28);for(let e=0;e<5;e++){let t=-.36+e*.18;s(t,.8,.12,.05),s(t+(e%2?.035:-.035),.62,.03,.34),s(t,.52,.12,.05)}break;default:c(.24,.5,.36),s(-.2,.7,.4,.16),s(-.26,.46,.28,.16),s(-.31,.22,.18,.16)}}function aw(e,t,n,r,i,a,o,s,c){let l=1.4;e.at(t,n,r,i,()=>{e.at(0,l,0,0,()=>iw(e,a,o,s,c));let t=Math.max(2,Math.round(a/4));for(let n=0;n<t;n++){let r=-a/2+.6+n*(a-1.2)/(t-1);e.block(`white`,r,0,-.35,.16,l+o*.95,.16,{tint:bC.dark}),e.rod(`white`,{x:r,y:0,z:-2.6},{x:r,y:l+o*.75,z:-.4},.07,{tint:bC.dark,segments:5})}e.block(`white`,0,1.2799999999999998,.3,a,.08,.7,{tint:bC.dark})})}function ow(e,t,n,r,i){let a=i/2,o=[[-a,-a],[a,-a],[a,a],[-a,a]];for(let[i,a]of o)e.box(`white`,i,(n+r)/2,a,.2,r-n,.2,{tint:t,skip:[`py`,`ny`]});let s=i*1.25,c=Math.floor((r-n)/s);for(let r=0;r<c;r++){let i=n+r*s;o.forEach(([n,a],c)=>{let[l,u]=o[(c+1)%4],d=(r+c)%2==0;e.rod(`white`,{x:d?n:l,y:i,z:d?a:u},{x:d?l:n,y:i+s,z:d?u:a},.06,{tint:t,segments:4,caps:!1})})}}function sw(e,t,n,r,i,a,o){let{height:s,jib:c}=a,l=bC[o];e.at(t,n,r,i,()=>{ow(e,l,0,s,1.9),e.block(`white`,0,s,0,2.6,.7,2.6,{tint:bC.dark}),e.block(`white`,1.9,s+.6,1.5,1.6,2.1,1.5),e.block(`window`,2.1,s+1.1,1.5,1.4,1.1,1.6,{skip:[`py`,`ny`]});let t=s+1.4,n={x:0,y:s+8.5,z:0};ow(e,l,s+.7,s+8,1.4);let r=-c*.32,i=t+1.5;for(let n of[-.7,.7])e.box(`white`,(c+r)/2,t,n,c-r,.18,.18,{tint:l});e.box(`white`,(c+r)/2,i,0,c-r,.18,.18,{tint:l});for(let n=r;n<c-1;n+=2)for(let r of[-.7,.7])e.rod(`white`,{x:n,y:t,z:r},{x:n+1,y:i,z:0},.05,{tint:l,segments:3,caps:!1}),e.rod(`white`,{x:n+1,y:i,z:0},{x:n+2,y:t,z:r},.05,{tint:l,segments:3,caps:!1});e.rod(`white`,n,{x:c*.72,y:i,z:0},.05,{tint:bC.dark,segments:4,caps:!1}),e.rod(`white`,n,{x:c*.34,y:i,z:0},.05,{tint:bC.dark,segments:4,caps:!1}),e.rod(`white`,n,{x:r*.9,y:i,z:0},.05,{tint:bC.dark,segments:4,caps:!1}),e.block(`concrete`,r+1.6,t-2.6,0,2.8,2.8,1.5);let a=c*.6;e.block(`white`,a,t-.5,0,1.6,.4,1.4,{tint:bC.dark}),e.rod(`white`,{x:a,y:t,z:0},{x:a,y:t-s*.35,z:0},.04,{tint:bC.dark,segments:4,caps:!1}),e.block(`white`,a,t-s*.35-1,0,.7,1,.5,{tint:bC.yellow})})}function cw(e,t,n,r){let i=t.maxX-t.minX,a=t.maxZ-t.minZ,o=(t.minX+t.maxX)/2,s=(t.minZ+t.maxZ)/2,c=3.6,l=Math.floor((n-r)/c);e.box(`concrete`,o,(n+r)/2+1.5,s,i*.3,n-r+3,a*.3,{skip:[`ny`]});for(let t=0;t<=l;t++)e.box(`concrete`,o,n-t*c-.2,s,i,.4,a,{tint:0xe4e9ee});let u=Math.max(2,Math.round(i/6)),d=Math.max(2,Math.round(a/6));for(let o=0;o<=u;o++)for(let s=0;s<=d;s++){if(o%u!==0&&s%d!==0)continue;let c=t.minX+.8+o*(i-1.6)/u,l=t.minZ+.8+s*(a-1.6)/d;e.box(`concrete`,c,(n+r)/2,l,.6,n-r,.6,{skip:[`py`,`ny`]}),e.block(`white`,c,n,l,.08,1.1,.08,{tint:bC.orange})}e.box(`white`,o,n-c,s,i+.3,c*1.5,a+.3,{tint:8368856,skip:[`py`,`ny`]})}var lw=7,uw={minX:-375,maxX:365,minZ:-480,maxZ:195},dw=[-375,-290,-205,-121],fw=[112,195,280,365],pw=[195,110,26,-56,-138,-200,-262,-312,-395,-480],{minX:mw,maxX:hw,minZ:gw,maxZ:_w}=uw,vw=[...[...dw,...fw].map(e=>({axis:`z`,at:e,from:gw,to:_w})),...[195,110,26,-262,-312,-395,-480].map(e=>({axis:`x`,at:e,from:mw,to:hw})),{axis:`x`,at:-56,from:mw,to:-24},{axis:`x`,at:-56,from:59,to:hw},{axis:`x`,at:-138,from:mw,to:59},{axis:`x`,at:-138,from:112,to:hw},{axis:`x`,at:-200,from:mw,to:-24},{axis:`x`,at:-200,from:112,to:hw},{axis:`z`,at:-24,from:-262,to:_w},{axis:`z`,at:-24,from:gw,to:-312},{axis:`z`,at:59,from:-138,to:_w},{axis:`z`,at:58,from:-262,to:-187},{axis:`z`,at:59,from:gw,to:-312},{axis:`z`,at:30,from:-312,to:-262}];function yw(e,t){let n=[];for(let r=0;r<e.length-1;r++)for(let i=0;i<t.length-1;i++)n.push({minX:e[r]+lw,maxX:e[r+1]-lw,minZ:t[i+1]+lw,maxZ:t[i]-lw});return n}var bw=[...yw(dw,pw),...yw(fw,pw),...yw([-121,-24],[195,110,26,-56,-138,-200,-262]),...yw([-24,59],[195,110,26,-138]),...yw([59,112],[195,110,26,-56]),...yw([-24,58],[-138,-262]),...yw([-121,30,112],[-262,-312]),...yw([-121,-24,59,112],[-312,-395,-480]),{minX:66,maxX:105,minZ:-255,maxZ:-63},{minX:51,maxX:66,minZ:-187,maxZ:-145}];function xw(e,t){let n=Math.max(e.minX-t.maxX,t.minX-e.maxX,0),r=Math.max(e.minZ-t.maxZ,t.minZ-e.maxZ,0);return Math.hypot(n,r)}function Sw(e,t){return{minX:e.minX-t,maxX:e.maxX+t,minZ:e.minZ-t,maxZ:e.maxZ+t}}var Cw=(e,t)=>e.minX<t.maxX&&e.maxX>t.minX&&e.minZ<t.maxZ&&e.maxZ>t.minZ;function ww(e,t){let n=t.find(t=>Cw(e,t));if(!n)return[e];let r=Math.max(e.minX,n.minX),i=Math.min(e.maxX,n.maxX);return[{...e,maxX:r},{...e,minX:i},{minX:r,maxX:i,minZ:e.minZ,maxZ:n.minZ},{minX:r,maxX:i,minZ:n.maxZ,maxZ:e.maxZ}].filter(e=>e.maxX-e.minX>.01&&e.maxZ-e.minZ>.01).flatMap(e=>ww(e,t))}var Tw=8.5,Ew=40;function eT(e,t,n){let r=e.maxX-e.minX,i=e.maxZ-e.minZ,a=Math.max(r,i);if(a<=Ew||a<Ew*1.35&&t.chance(.35)){n.push(e);return}let o=t.range(.38,.62),s=t.pick([.3,3,5])/2;if(r>=i){let i=e.minX+r*o;eT({...e,maxX:i-s},t,n),eT({...e,minX:i+s},t,n)}else{let r=e.minZ+i*o;eT({...e,maxZ:r-s},t,n),eT({...e,minZ:r+s},t,n)}}function tT(e,t,n,r){let i=[];for(let a of ww(Sw(e,-3),t.map(e=>Sw(e,n))))a.maxX-a.minX<Tw||a.maxZ-a.minZ<Tw||eT(a,r,i);return i}var nT=[{x:95,z:-760,radius:190,height:300},{x:-190,z:-640,radius:110,height:215},{x:640,z:-330,radius:190,height:260},{x:-640,z:-400,radius:190,height:285},{x:-560,z:160,radius:150,height:215},{x:230,z:480,radius:170,height:225}],rT={distantStrips:[0xf2f8ff,0xc9dcec,0x9dbdd6],distantGrid:[0xf2f8ff,0xd0e1ef,9680079],distantGlass:[0xe6f3ff,0xa9cbe4,6656180]},iT=58,aT=1020,oT={x:-5,z:-145};function sT(e,t,n,r,i,a=0,o=0){let{batcher:s,material:c,tint:l}=e,u=e.x+a,d=e.z+o,f=Math.min(2.4,(n-t)*.2);s.box(c,u,(t+n-f)/2,d,r,n-f-t,i,{tint:l,skip:[`py`,`ny`]}),s.box(`white`,u,n-f/2,d,r,f,i,{skip:[`ny`]})}function cT(e,t,n,r){let{batcher:i,random:a,x:o,z:s}=e,c=a.range(3,8);i.block(`white`,o,t,s,n*.5,c,r*.55,{tint:0xd5dfe8,skip:[`ny`]}),a.chance(.45)&&i.rod(`white`,{x:o,y:t+c,z:s},{x:o,y:t+c+a.range(14,42),z:s},.9,{segments:5,radiusTo:.2})}function lT(e,t,n,r,i){let a=n/2,o=i/2,s=new yd(new cu([new H(-a,0),new H(a,0),new H(-a,r)]),{depth:i,bevelEnabled:!1}).translate(0,0,-o),c=e.random.pick([0,Math.PI]);e.batcher.add(`distantGlass`,s,new G().makeRotationY(c).setPosition(e.x,t,e.z),e.tint),s.dispose()}function uT(e){let{batcher:t,x:n,z:r,top:i,material:a,tint:o}=e,s=Math.min(e.width,e.depth)/2;t.rod(a,{x:n,y:-90,z:r},{x:n,y:i,z:r},s,{segments:28,tint:o,caps:!1}),t.rod(`white`,{x:n,y:i,z:r},{x:n,y:i+3,z:r},s+.5,{segments:28}),t.rod(`white`,{x:n,y:i+3,z:r},{x:n,y:i+9,z:r},s*.6,{segments:20,tint:0xd5dfe8})}function dT(e){let{batcher:t,x:n,z:r,width:i,top:a,tint:o}=e,s=a- -90,c=new ul(i*.4,i*.62,s,8,1,!1,Math.PI/8),l=c.toNonIndexed();l.computeVertexNormals();let u=l.getAttribute(`uv`);for(let e=0;e<u.count;e++)u.setXY(e,u.getX(e)*i*3.2,u.getY(e)*s);t.add(`distantGlass`,l,new G().makeTranslation(n,-90+s/2,r),o),t.rod(`white`,{x:n,y:a,z:r},{x:n,y:a+s*.16,z:r},1.2,{segments:6,radiusTo:.2}),l.dispose(),c.dispose()}function fT(e){let{random:t,batcher:n,width:r,depth:i,top:a}=e,o=a- -90,s=t.next();if(o<110||s<.26)sT(e,-90,a,r,i),cT(e,a,r,i);else if(s<.5){let n=t.int(2,3),s=-90;for(let t=0;t<=n;t++){let a=-90+o*[.55,.78,.92,1][t+3-n],c=1-t*.19;sT(e,s,a,r*c,i*c),s=a}cT(e,a,r*.4,i*.4)}else if(s<.64){let s=r*t.range(.7,1.3);n.box(`distantGlass`,e.x,(-90+a-s)/2,e.z,r,o-s,i,{tint:e.tint,skip:[`py`,`ny`]}),lT(e,a-s,r,s,i)}else s<.78?uT(e):s<.88?dT(e):(sT(e,-90,a,r*.42,i),sT(e,-90,a-o*.1,r*.3,i*.8,-r*.36),sT(e,-90,a-o*.2,r*.3,i*.8,r*.36),cT(e,a,r*.42,i))}function pT(e,t){let n=0;for(let r of nT){let i=Math.hypot(e-r.x,t-r.z)/r.radius;n=Math.max(n,r.height*Math.exp(-i*i*.9))}return n}function mT(e,t){let n=[`distantStrips`,`distantGrid`,`distantGlass`],r=Math.ceil(aT/iT);for(let i=-18;i<=r;i++)for(let a=-18;a<=r;a++){let r=oT.x+i*iT+t.range(-9,9),o=oT.z+a*iT+t.range(-9,9);if(r>uw.minX-32&&r<uw.maxX+32&&o>uw.minZ-32&&o<uw.maxZ+32||Math.hypot(r-oT.x,o-oT.z)>aT)continue;let s=pT(r,o),c=t.pick(n),l={batcher:e,random:t,x:r,z:o,material:c,width:t.range(22,38),depth:t.range(22,38),top:-90+Math.max(t.range(24,72),s*t.range(.5,1.02)),tint:new K(t.pick(rT[c]))};if(fT(l),t.chance(.75)){let e=t.pick([-1,1])*(l.width/2+9),r=t.range(18,62);sT({...l,material:t.pick(n)},-90,-90+r,15,t.range(20,40),e,0)}}}var hT=Math.hypot(S7.x,S7.z),gT=S7.x/hT,_T=S7.z/hT,vT=S7.y/hT;function yT(e,t,n){let r=(n.minX-e)/gT,i=(n.maxX-e)/gT,a=(n.minZ-t)/_T,o=(n.maxZ-t)/_T,s=Math.max(Math.min(r,i),Math.min(a,o));return s>0&&s<Math.min(Math.max(r,i),Math.max(a,o))?s:-1}var bT=class{texture;area;shadow;resolution;originX;originZ;texel;constructor(e,t){let{size:n,resolution:r,ground:i}=t;this.resolution=r,this.originX=t.centerX-n/2,this.originZ=t.centerZ-n/2,this.texel=n/r,this.area=new sr(this.originX,this.originZ,1/n,1/n),this.shadow=new Float32Array(r*r).fill(i);for(let t of e)this.castShadow(t,i);let a=this.surroundingHeights(e,i),o=new Uint16Array(r*r*2),c=pm.toHalfFloat;for(let e=0;e<this.shadow.length;e++)o[e*2]=c(this.shadow[e]),o[e*2+1]=c(a(e%r,Math.floor(e/r)));this.texture=new dc(o,r,r,A,_),this.texture.minFilter=this.texture.magFilter=s,this.texture.needsUpdate=!0}heightAt(e,t){let n=Math.floor((e-this.originX)/this.texel),r=Math.floor((t-this.originZ)/this.texel);return n<0||r<0||n>=this.resolution||r>=this.resolution?-1/0:this.shadow[r*this.resolution+n]}castShadow(e,t){let{resolution:n,texel:r,originX:i,originZ:a,shadow:o}=this,s=(e.top-t)/vT,c=-gT*s,l=-_T*s,u=e=>Math.min(n-2,Math.max(1,e)),d=u(Math.floor((e.minX+Math.min(0,c)-i)/r)),f=u(Math.ceil((e.maxX+Math.max(0,c)-i)/r)),p=u(Math.floor((e.minZ+Math.min(0,l)-a)/r)),m=u(Math.ceil((e.maxZ+Math.max(0,l)-a)/r));for(let t=p;t<=m;t++){let s=a+(t+.5)*r;for(let a=d;a<=f;a++){let c=yT(i+(a+.5)*r,s,e);if(c<0)continue;let l=e.top-c*vT,u=t*n+a;l>o[u]&&(o[u]=l)}}}surroundingHeights(e,t){let n=Math.ceil(this.resolution/4),r=this.texel*4,i=new Float32Array(n*n).fill(t);for(let t of e){let e=Math.max(0,Math.round((t.minX-this.originX)/r)),a=Math.min(n,Math.round((t.maxX-this.originX)/r)),o=Math.max(0,Math.round((t.minZ-this.originZ)/r)),s=Math.min(n,Math.round((t.maxZ-this.originZ)/r));for(let r=o;r<s;r++)for(let o=e;o<a;o++)i[r*n+o]=Math.max(i[r*n+o],t.top)}let a=Math.max(1,Math.round(11/r));for(let e=0;e<2;e++)for(let[e,t]of[[1,n],[n,1]]){let r=new Float32Array(n*n);for(let o=0;o<n;o++)for(let s=0;s<n;s++){let c=0;for(let r=-a;r<=a;r++)c+=i[o*t+Math.min(n-1,Math.max(0,s+r))*e];r[o*t+s*e]=c/(a*2+1)}i=r}return(e,t)=>{let r=Math.min(n-1.001,Math.max(0,e/4-.5)),a=Math.min(n-1.001,Math.max(0,t/4-.5)),o=Math.floor(r),s=Math.floor(a),c=r-o,l=a-s,u=s*n+o;return(i[u]*(1-c)+i[u+1]*c)*(1-l)+(i[u+n]*(1-c)+i[u+n+1]*c)*l}}},xT=[2,4.8],ST=52,CT=8,wT=[0xffffff,0xffffff,0xe8ecef,0x9aa7b3,3752781,2056120,0xf0b41c];function TT(e,t,n,r,i,a){let o=new cl(e,t,n).translate(0,r,i),s=new Float32Array(o.getAttribute(`position`).count*3).fill(a);return o.setAttribute(`color`,new ro(s,3)),o}var ET=class{mesh;cars=[];matrix=new G;position=new U;rotation=new _n;scale=new U;constructor(e,t,n){for(let t of e){let e=t.to-t.from;for(let r=0;r<Math.round(e/ST);r++)this.cars.push({road:t,length:n.chance(.12)?2:1,lane:n.pick(xT),direction:n.chance(.5)?1:-1,start:n.range(0,e),speed:n.range(6,11)})}let r=[TT(1.9,.8,4.4,.75,0,1),TT(1.6,.6,2.3,1.4,.2,.06),TT(1.5,.08,1.8,1.72,.2,1)],i=tx(r);for(let e of r)e.dispose();this.mesh=new Cc(i,t.white,this.cars.length),this.mesh.name=`traffic`,this.mesh.frustumCulled=!1,this.mesh.instanceMatrix.setUsage(vt);let a=new K;this.cars.forEach((e,t)=>this.mesh.setColorAt(t,a.set(n.pick(wT)))),this.update(0)}update(e){this.cars.forEach((t,n)=>{let{road:r,direction:i}=t,a=r.to-r.from,o=(t.start+e*t.speed)%a,s=i>0?r.from+o:r.to-o,c=t.lane*i*(r.axis===`x`?1:-1),l=Math.min(1,o/CT,(a-o)/CT);r.axis===`x`?this.position.set(s,-90,r.at+c):this.position.set(r.at+c,-90,s);let u=r.axis===`x`?-i*Math.PI/2:i>0?Math.PI:0;this.rotation.setFromAxisAngle(pi.DEFAULT_UP,u),this.scale.set(l*(t.length>1?1.25:1),l*(t.length>1?1.7:1),l*t.length),this.mesh.setMatrixAt(n,this.matrix.compose(this.position,this.rotation,this.scale))}),this.mesh.instanceMatrix.needsUpdate=!0}dispose(){this.mesh.geometry.dispose(),this.mesh.dispose()}},eE=9,tE=75,nE=40,rE={from:new U(80,1.7,-248),to:new U(6,-14,-285),clearance:10,maxTop:-34},iE=0xf27c10,aE=7899803,oE=0,sE=-Math.PI/2,cE=Math.PI/2,lE=[{x:36,z:-8,top:-9,style:`strips`,accent:iE},{x:36,z:-50,top:-14,style:`grid`,billboard:{palette:`blue`,yaw:oE,width:13,height:5.5}},{x:36,z:-90,top:-7,style:`curtain`},{x:36,z:-118,top:-17,style:`strips`,accent:iE},{x:85,z:-20,top:9,style:`curtain`,wallSign:{palette:`white`,face:`west`,width:15,height:7}},{x:85,z:-90,top:-10,style:`strips`,billboard:{palette:`yellow`,yaw:oE,width:11,height:5}},{x:-50,z:0,top:-11,style:`grid`,accent:iE},{x:-50,z:-30,top:-8,style:`strips`},{x:-50,z:-45,top:-8,style:`curtain`},{x:-50,z:-80,top:-13,style:`strips`,billboard:{palette:`orange`,yaw:cE,width:14,height:5.5}},{x:-50,z:-115,top:-6,style:`grid`,wallColor:aE},{x:-92,z:-90,top:13,style:`panel`},{x:-92,z:-170,top:16,style:`strips`,wallColor:0xffffff},{x:0,z:-200,top:-8,style:`grid`,accent:iE,billboard:{palette:`orange`,yaw:oE,width:12,height:5}},{x:38,z:-200,top:-8,style:`strips`,billboard:{palette:`blue`,yaw:oE,width:14,height:6}},{x:-50,z:-230,top:-19,style:`curtain`},{x:0,z:-240,top:-36,style:`strips`,accent:iE},{x:35,z:-240,top:-40,style:`grid`},{x:140,z:-100,top:4,style:`strips`,wallColor:aE},{x:140,z:-170,top:-6,style:`curtain`,billboard:{palette:`blue`,yaw:sE,width:13,height:6}},{x:140,z:-230,construction:{crane:`yellow`,yaw:2.5},top:2},{x:140,z:-290,top:-18,style:`grid`,accent:iE},{x:85,z:-287,top:-14,style:`strips`},{x:-50,z:-345,top:-30,style:`strips`,accent:iE},{x:0,z:-345,top:-8,style:`curtain`,wallSign:{palette:`orange`,face:`south`,width:14,height:7}},{x:-95,z:-345,top:-4,style:`strips`,wallColor:aE},{x:-150,z:-345,construction:{crane:`white`,yaw:.6},top:-12},{x:-150,z:-290,top:-33,style:`strips`,billboard:{palette:`yellow`,yaw:cE,width:13,height:5.5}},{x:-92,z:-235,top:-36,style:`grid`,accent:iE}],uE=[0xffffff,0xffffff,0xffffff,0xffffff,0xdde5ec,0xc3cfda,0x9fb0c0],dE=[`strips`,`strips`,`strips`,`grid`,`grid`,`grid`,`curtain`,`curtain`,`panel`],fE=(e,t,n)=>t>=e.minX&&t<=e.maxX&&n>=e.minZ&&n<=e.maxZ;function pE(e,t){let n=1/0;for(let r of t)for(let t=0;t<=4;t++)for(let i=0;i<=4;i++){let a=yT(r.minX+(r.maxX-r.minX)*t/4,r.minZ+(r.maxZ-r.minZ)*i/4,{...e,top:0});a>=0&&(n=Math.min(n,r.top-5+a*vT))}for(let t=0;t<=24;t++){let r=new U().lerpVectors(rE.from,rE.to,t/24);xw(e,{minX:r.x,maxX:r.x,minZ:r.z,maxZ:r.z})<rE.clearance&&(n=Math.min(n,rE.maxTop))}return n}function mE(e,t,n){let r=1/0,i=0;for(let n of t){let t=xw(e,n);t<r&&(r=t,i=n.top)}return r<110?r>34&&n.chance(.2)?i+n.range(8,34):i-n.range(6,30):n.chance(.24)?n.range(5,62):n.range(-48,2)}function hE(e){let t=(t,n,r,i,a)=>{let o=-89.97;t.axis===`x`?e.box(`marking`,n,o,t.at+r,i,.02,a,{skip:[`px`,`nx`,`pz`,`nz`,`ny`]}):e.box(`marking`,t.at+r,o,n,a,.02,i,{skip:[`px`,`nx`,`pz`,`nz`,`ny`]})};for(let t of bw)e.block(`concrete`,(t.minX+t.maxX)/2,-90,(t.minZ+t.maxZ)/2,t.maxX-t.minX,.3,t.maxZ-t.minZ,{tint:0xdfe5ea,skip:[`ny`]});for(let e of vw){let n=vw.filter(t=>t.axis!==e.axis&&t.at>=e.from&&t.at<=e.to&&e.at>=t.from&&e.at<=t.to).map(e=>e.at),r=(e,t)=>n.some(n=>Math.abs(n-e)<t);for(let n=e.from+4;n<e.to;n+=8)r(n,13)||(t(e,n,0,8,.22),t(e,n,-3.4,3.4,.16),t(e,n,3.4,3.4,.16));for(let r of n)for(let n of[-1,1]){let i=r+n*9.2;if(!(i<e.from||i>e.to)){for(let n=-5.5;n<=5.6;n+=1.1)t(e,i,n,2.8,.55);t(e,i+n*2.4,n*3.4,.4,6)}}}}function gE(e,t,n,r,i){let a=(t.minX+t.maxX)/2,o=(t.minZ+t.maxZ)/2,{billboard:s,wallSign:c}=r;if(s){let r=1.6,c=s.yaw!==oE,l=s.yaw===cE?t.maxX-r:t.minX+r,u=Math.min(s.width,(c?t.maxZ-t.minZ:t.maxX-t.minX)-3);aw(e,c?l:a,n,c?o:t.maxZ-r,s.yaw,u,s.height,s.palette,i)}if(c){let r=c.face===`south`,s=Math.min(c.width,(r?t.maxX-t.minX:t.maxZ-t.minZ)-3);e.at(r?a:t.minX-.35,n-c.height-3,r?t.maxZ+.35:o,r?oE:sE,()=>iw(e,s,c.height,c.palette,i))}}function _E(e){let{materials:t,keepOut:n}=e,r=new b9(e.seed??7),i=new mi;i.name=`city`;let a=new uC(190),o=new uC(380),s=new uC(1200),c=n.map(e=>({...e}));for(let e of bw)for(let t of tT(e,n,eE,r)){let e=r.int(1,1e6),i=new b9(e),s=Math.min(...n.map(e=>xw(t,e))),l=s<nE?a:o,u=lE.find(e=>fE(t,e.x,e.z)),d=u?.top??mE(t,n,i),f=Math.max(-81,Math.min(d,pE(t,n)));if(c.push({...t,top:f}),u?.construction){cw(l,t,f,-90),sw(l,(t.minX+t.maxX)/2,f,t.maxZ-3,u.construction.yaw,{height:30,jib:38},u.construction.crane);continue}let p=u?.style??i.pick(dE),m=u?.accent??(i.chance(.07)?iE:void 0),h=u?.wallColor??i.pick(uE),g=s<tE?`near`:`far`,_=t.maxX-t.minX,v=t.maxZ-t.minZ;if(!u&&Math.min(_,v)>22&&f>-30&&i.chance(.4)){let n=-90+(f- -90)*i.range(.45,.75),r=i.range(3,5.5),a={minX:t.minX+r,maxX:t.maxX-r,minZ:t.minZ+r,maxZ:t.maxZ-r};c[c.length-1].top=n,c.push({...a,top:f}),TS(l,{...t,top:n,bottom:-90,style:i.pick(dE),seed:e,detail:g,wallColor:h}),TS(l,{...a,top:f,bottom:n,style:p,seed:e+1,detail:g,accent:m,wallColor:h}),rw({batcher:l,random:i,rect:a,top:f,near:g===`near`,volumes:c})}else TS(l,{...t,top:f,bottom:-90,style:p,seed:e,detail:g,accent:m,wallColor:h}),rw({batcher:l,random:i,rect:t,top:f,near:g===`near`,volumes:c});u&&gE(l,t,f,u,i)}hE(o),mT(s,r);for(let e of a.build(t,i,{castShadow:!0}))(e.material===t.window||e.material===t.glass)&&(e.castShadow=!1);o.build(t,i,{castShadow:!1}),s.build(t,i,{castShadow:!1,receiveShadow:!1});let l=new ll(2400,48).rotateX(-Math.PI/2),u=l.getAttribute(`uv`);for(let e=0;e<u.count;e++)u.setXY(e,u.getX(e)*4800,u.getY(e)*4800);l.setAttribute(`color`,new ro(new Float32Array(u.count*3).fill(1),3));let d=new ws(l,t.asphalt);d.position.set((uw.minX+uw.maxX)/2,-90,(uw.minZ+uw.maxZ)/2),d.name=`street-level`,i.add(d);let f=new ET(vw,t,r);i.add(f.mesh);let p=new bT(c,{centerX:-5,centerZ:-142,size:768,resolution:1536,ground:-95});return function(e,t){fC.cityShadeMap.value=e,fC.cityShadeArea.value.copy(t)}(p.texture,p.area),{object:i,update(e,t){f.update(t)},dispose(){(function(e){fC.cityShadeMap.value===e&&(fC.cityShadeMap.value=dC)})(p.texture),p.texture.dispose(),f.dispose(),i.traverse(e=>{e instanceof ws&&e.geometry.dispose()})}}}var vE=8,yE=1e-4,bE=class{boxes=[];cells=new Map;found=[];visited=[];queryStamp=0;push={x:0,z:0,normals:[]};add(e){let t=e.yaw??0,n={id:this.boxes.length,cx:e.x,cz:e.z,hx:e.width/2,hz:e.depth/2,minY:e.minY,maxY:e.maxY,cos:Math.cos(t),sin:Math.sin(t),ramp:e.ramp??!1,wallRun:e.wallRun??!1,surface:e.surface??`roof`};this.boxes.push(n),this.visited.push(0);let r=Math.abs(n.cos)*n.hx+Math.abs(n.sin)*n.hz,i=Math.abs(n.sin)*n.hx+Math.abs(n.cos)*n.hz;return this.forEachCell(n.cx-r,n.cx+r,n.cz-i,n.cz+i,e=>{let t=this.cells.get(e);t?t.push(n):this.cells.set(e,[n])}),n}groundAt(e,t,n,r,i){let a=null;for(let o of this.near(e,t,n)){let s=SE(o,e,t,n);s===null||s<r||s>i||(!a||s>a.y)&&(a={y:s,box:o})}return a}ceilingAt(e,t,n,r){let i=1/0;for(let a of this.near(e,t,n))a.minY<r||a.minY>=i||SE(a,e,t,n)!==null&&(i=a.minY);return i}isFree(e,t,n,r,i){for(let a of this.near(e,t,n)){if(i<=a.minY+yE)continue;let o=SE(a,e,t,n);if(o!==null&&r<o-yE)return!1}return!0}pushOut(e,t,n,r,i){let a=this.push;a.normals.length=0;for(let o=0;o<4;o++){let o=!1;for(let s of this.near(e,t,n)){if(i<=s.minY+yE||r>=s.maxY-yE)continue;let c=e-s.cx,l=t-s.cz,u=c*s.cos-l*s.sin,d=c*s.sin+l*s.cos,f=Math.min(s.hx,Math.max(-s.hx,u)),p=Math.min(s.hz,Math.max(-s.hz,d));if(s.ramp&&r>=xE(s,p)-yE)continue;let m=u-f,h=d-p,g=m*m+h*h,_;if(g>=n*n)continue;if(g>1e-10){let e=Math.sqrt(g);m/=e,h/=e,_=n-e}else{let e=s.hx-Math.abs(u),t=s.hz-Math.abs(d);e<t?(m=u<0?-1:1,h=0,_=e+n):(m=0,h=d<0?-1:1,_=t+n)}let v=m*s.cos+h*s.sin,y=-m*s.sin+h*s.cos;e+=v*_,t+=y*_,a.normals.length<8&&a.normals.push(v,y),o=!0}if(!o)break}return a.x=e,a.z=t,a}raycast(e,t,n,r,i,a,o){let s=null,c=e+r*a/2,l=n+i*a/2;for(let u of this.near(c,l,a/2)){if(u.ramp||t<=u.minY||t>=u.maxY||o&&!o(u))continue;let c=e-u.cx,l=n-u.cz,d=c*u.cos-l*u.sin,f=c*u.sin+l*u.cos,p=r*u.cos-i*u.sin,m=r*u.sin+i*u.cos,h=-1/0,g=1/0,_=0;if(Math.abs(p)>1e-9){let e=(-u.hx-d)/p,t=(u.hx-d)/p;h=Math.min(e,t),g=Math.max(e,t)}else if(Math.abs(d)>u.hx)continue;if(Math.abs(m)>1e-9){let e=(-u.hz-f)/m,t=(u.hz-f)/m;Math.min(e,t)>h&&(h=Math.min(e,t),_=1),g=Math.min(g,Math.max(e,t))}else if(Math.abs(f)>u.hz)continue;if(h>g||h<0||h>a||s&&h>=s.distance)continue;let v=_===0?-Math.sign(p):0,y=_===1?-Math.sign(m):0;s={distance:h,exitDistance:g,normalX:v*u.cos+y*u.sin,normalZ:-v*u.sin+y*u.cos,box:u}}return s}slopeAlong(e,t,n){return e.ramp?-(t*e.sin+n*e.cos)*(e.maxY-e.minY)/(2*e.hz):0}near(e,t,n){let r=this.found;r.length=0;let i=++this.queryStamp;return this.forEachCell(e-n,e+n,t-n,t+n,e=>{let t=this.cells.get(e);if(t)for(let e of t)this.visited[e.id]!==i&&(this.visited[e.id]=i,r.push(e))}),r}forEachCell(e,t,n,r,i){let a=Math.floor(t/vE),o=Math.floor(r/vE);for(let t=Math.floor(e/vE);t<=a;t++)for(let e=Math.floor(n/vE);e<=o;e++)i((t+4096)*8192+e+4096)}};function xE(e,t){return e.minY+(e.maxY-e.minY)*(e.hz-t)/(2*e.hz)}function SE(e,t,n,r){let i=t-e.cx,a=n-e.cz,o=i*e.cos-a*e.sin,s=i*e.sin+a*e.cos,c=Math.min(e.hx,Math.max(-e.hx,o)),l=Math.min(e.hz,Math.max(-e.hz,s)),u=o-c,d=s-l;return u*u+d*d>=r*r?null:e.ramp?xE(e,l):e.maxY}var CE=new G().makeRotationX(-Math.PI/2),wE=.016,TE=0xa8a0a0,EE=0xb4bbc2,eD=0x9aa3ab,tD=0xcdd3d8,nD={front:Math.PI,back:0,left:-Math.PI/2,right:Math.PI/2},rD=[`front`,`back`,`left`,`right`],iD=class{positions=[];normals=[];uvs=[];colors=[];indices=[];count=0;face(e,t={}){let[n,r,i]=e.map(e=>new U(...e)),a=r.clone().sub(n).cross(i.sub(n)).normalize(),o=a.clone(),s=!1;if(t.normals){o.set(0,0,0);for(let e of t.normals)o.add(new U(...e));s=o.dot(a)<0}let c=Math.abs(o.x),l=Math.abs(o.y),u=Math.abs(o.z),d=l>c&&l>u,f=!d&&c>u;e.forEach((e,n)=>{let r=t.normals?.[n]??[a.x,a.y,a.z],i=t.shades?.[n]??1;this.positions.push(...e),this.normals.push(...r),t.uv?this.uvs.push(...t.uv):this.uvs.push(f?e[2]:e[0],d?-e[2]:e[1]),this.colors.push(i,i,i,t.alphas?.[n]??1)});for(let t=1;t<e.length-1;t++)s?this.indices.push(this.count,this.count+t+1,this.count+t):this.indices.push(this.count,this.count+t,this.count+t+1);this.count+=e.length}addTo(e,t,n,r){let i=new xo;i.setAttribute(`position`,new q(this.positions,3)),i.setAttribute(`normal`,new q(this.normals,3)),i.setAttribute(`uv`,new q(this.uvs,2)),i.setAttribute(`color`,new q(this.colors,4)),i.setIndex(this.indices),e.add(t,i,n,r),i.dispose()}};function aD(e,t,n,r,i,a,o,s,c={}){let l=[a/2,o/2,s/2],u=Math.min(c.bevel??.012,a*.45,o*.45,s*.45),d=1-(c.ao??0),f=new iD,p=[-1,1],m=(e,t)=>[0,1,2].map(n=>t[n]*(n===e?l[n]:l[n]-u)),h=(e,t)=>[0,1,2].map(n=>n===e?t[n]:0),g=e=>e[1]<0?d:1,_=(e,t,n,r,i,a)=>{let o=[0,0,0];return o[e]=t,o[n]=r,o[i]=a,o};for(let e=0;e<3;e++){let t=(e+1)%3,n=(e+2)%3;for(let r of p){let i=`${r>0?`p`:`n`}${`xyz`[e]}`;if(c.skip?.includes(i))continue;let a=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,a])=>_(e,r,t,i,n,a));f.face(a.map(t=>m(e,t)),{normals:a.map(t=>h(e,t)),shades:a.map(g)})}for(let r of p)for(let i of p){let a=_(e,-1,t,r,n,i),o=_(e,1,t,r,n,i);f.face([m(t,a),m(t,o),m(n,o),m(n,a)],{normals:[h(t,a),h(t,o),h(n,o),h(n,a)],shades:[a,o,o,a].map(g)})}}for(let e of p)for(let t of p)for(let n of p){let r=[e,t,n];f.face([0,1,2].map(e=>m(e,r)),{normals:[0,1,2].map(e=>h(e,r)),shades:[r,r,r].map(g)})}let v=new G().makeRotationFromEuler(new xr(c.pitch??0,c.yaw??0,c.roll??0,`YXZ`)).setPosition(n,r,i);f.addTo(e,t,v,c.tint)}function Q(e,t,n,r,i,a,o,s,c={}){aD(e,t,n,r+o/2,i,a,o,s,c)}function oD(e,t,n,r,i){let a=t===`front`||t===`back`,o=a?r/2:n/2,s=nD[t];e.at(Math.sin(s)*o,0,Math.cos(s)*o,s,()=>i(a?n:r))}function sD(e,t,n,r,i,a={}){let o=n.map(([e,t])=>new H(e,t));gd.area(o)<0&&o.reverse();let s=a.bevel??0,c=r+i,l=new iD,u=o.length,d=o.map((e,t)=>{let n=o[(t+1)%u].clone().sub(e).normalize();return new H(n.y,-n.x)}),f=o.map((e,t)=>{if(s===0)return e;let n=d[(t+u-1)%u],r=d[t],i=n.clone().add(r);return e.clone().addScaledVector(i,-s/Math.max(.25,1+n.dot(r)))});for(let[e,t,n]of gd.triangulateShape(f,[]))l.face([f[e],f[t],f[n]].map(e=>[e.x,e.y,c]),{normals:[[0,0,1],[0,0,1],[0,0,1]]});for(let e=0;e<u;e++){let t=(e+1)%u,n=[d[e].x,d[e].y,0],i=o[e],p=o[t];s>0&&l.face([[i.x,i.y,c-s],[p.x,p.y,c-s],[f[t].x,f[t].y,c],[f[e].x,f[e].y,c]],{normals:[n,n,[0,0,1],[0,0,1]]}),(a.sides??!0)&&l.face([[i.x,i.y,r],[p.x,p.y,r],[p.x,p.y,c-s],[i.x,i.y,c-s]],{normals:[n,n,n,n]})}l.addTo(e,t,a.matrix,a.tint)}function cD(e,t,n,r={}){sD(e,t,n,0,wE+(r.lift??0),{matrix:CE,tint:r.tint,sides:!1})}function lD(e,t,n,r){return[[e,t],[n,t],[n,r],[e,r]]}function uD(e,t,n,r,i){let a=n/2;return[[e-a,t-r],[e,t],[e+a,t-r],[e+a,t-r-i],[e,t-i],[e-a,t-r-i]]}function dD(e,t,n=0,r=0){let i=Math.cos(t),a=Math.sin(t);return e.map(([e,t])=>[n+e*i-t*a,r+e*a+t*i])}function fD(e,t,n,r=28){return Array.from({length:r},(i,a)=>{let o=a/r*Math.PI*2;return[e+Math.cos(o)*n,t+Math.sin(o)*n]})}function pD(e,t,n,r,i,a,o,s={}){let c=Math.min(s.maxBlades??14,Math.max(3,Math.round(o/(s.pitch??.08)))),l=o/c,u=s.depth??.03,d=new iD,f=n-a/2,p=n+a/2;for(let e=0;e<c;e++){let t=r+o/2-e*l,n=t-l*.72,a=t-l;d.face([[f,n,i+u],[p,n,i+u],[p,t,i],[f,t,i]],{shades:[1,1,.5,.5]}),d.face([[f,a,i],[p,a,i],[p,n,i+u],[f,n,i+u]],{shades:[.12,.12,.3,.3]})}d.addTo(e,t,void 0,s.tint)}function mD(e,t,n,r,i,a,o,s,c,l){let u=i+c/2;for(let i of[-1,1])e.box(t,n,r+i*(o+s)/2,u,a+s*2,s,c,{tint:l,skip:[`nz`]}),e.box(t,n+i*(a+s)/2,r,u,s,o,c,{tint:l,skip:[`nz`,`py`,`ny`]})}function hD(e,t,n,r,i,a,o,s={}){let c=new iD,l=[n,r,i+(s.rise??.014)],u=lD(n-a/2,r-o/2,n+a/2,r+o/2).map(([e,t])=>[e,t,i]),d=1-(s.ao??0),f=[d,d,1,1];for(let e=0;e<4;e++){let t=(e+1)%4;c.face([u[e],u[t],l],{shades:[f[e],f[t],(1+d)/2]})}c.addTo(e,t,s.matrix,s.tint)}function gD(e,t,n,r,i,a=0,o=.4){let s=new iD,c=a+.004,l=r-i*.35;s.face([[t,l,c],[n,l,c],[n,r,c],[t,r,c]],{alphas:[o*.4,o*.4,o,o]}),s.face([[t,r-i,c],[n,r-i,c],[n,l,c],[t,l,c]],{alphas:[0,0,o*.4,o*.4]}),s.addTo(e,`contact`)}function _D(e,t,n,r,i,a){let o=new iD,s=.012,c=r+i*.35,l=r+i;o.face([[t,s,c],[n,s,c],[n,s,r],[t,s,r]],{alphas:[a*.42,a*.42,a,a]}),o.face([[t,s,l],[n,s,l],[n,s,c],[t,s,c]],{alphas:[0,0,a*.42,a*.42]}),o.addTo(e,`contact`)}function vD(e,t,n,r,i,a=.5,o=.55){e.contact(t,0,n,r,i,{strength:a,spread:o});let s=new iD,c=t-r/2,l=t+r/2,u=n-i/2,d=n+i/2;s.face([[c,.012,d],[l,.012,d],[l,.012,u],[c,.012,u]],{alphas:[a,a,a,a]}),s.addTo(e,`contact`)}function yD(e,t,n,r,i={}){let a=n.map(e=>new U(e.x,e.y,e.z)),o=i.segments??10,s=i.bend??r*2.4,c=a[0];for(let n=1;n<a.length;n++){let l=a[n],u=l.clone().sub(a[n-1]);if(n===a.length-1){e.rod(t,c,l,r,{segments:o,tint:i.tint,caps:i.caps??!0});break}let d=a[n+1].clone().sub(l),f=Math.min(s,u.length()*.45,d.length()*.45),p=l.clone().addScaledVector(u.normalize(),-f),m=l.clone().addScaledVector(d.normalize(),f);e.rod(t,c,p,r,{segments:o,tint:i.tint,caps:n===1&&(i.caps??!0)});let h=new Td(new ru(p,l,m),5,r,o);e.add(t,h,void 0,i.tint),h.dispose(),c=m}}function bD(e,t,n,r,i,a,o=20,s){let c=new Cd(a.map(([e,t])=>new H(e,t)),o),l=c.getAttribute(`uv`),u=c.getAttribute(`position`),d=Math.max(...a.map(([e])=>e))*Math.PI*2;for(let e=0;e<l.count;e++)l.setXY(e,l.getX(e)*d,u.getY(e));e.add(t,c,new G().makeTranslation(n,r,i),s),c.dispose()}function xD(e,t,n,r,i,a,o=0){let s=i>.55?24:i>.35?18:14,c=i-.035;bD(e,`metal`,t,n,r,[[i,0],[i,a],[c,a],[c,0]],s),sD(e,`dark`,fD(t,-r,c,s),n,.004,{matrix:CE,sides:!1,tint:9080726});let l=new iD,u=a*.12,d=a*.72;for(let e=0;e<5;e++){let i=o+e/5*Math.PI*2,a=(e,a,o)=>[t+Math.cos(i+a)*e,n+o,r+Math.sin(i+a)*e],s=c*.24,f=c*.94;l.face([a(s,.75,u),a(f,.62,u),a(f,-.1,d),a(s,-.35,d)],{normals:[,,,,].fill([0,1,0]),shades:[.55,.65,1.25,1]})}l.addTo(e,`metal`,void 0,8358032),e.rod(`metal`,{x:t,y:n,z:r},{x:t,y:n+a*.9,z:r},c*.26,{segments:10,tint:EE});let f=new iD,p=Math.max(.005,i*.012),m=n+a,h=[,,,,].fill([0,1,0]);for(let e of[.45,.72]){let n=c*e;for(let e=0;e<s;e++){let i=e/s*Math.PI*2,a=(e+1)/s*Math.PI*2,o=(e,n)=>[t+Math.cos(e)*n,m,r+Math.sin(e)*n];f.face([o(i,n-p),o(a,n-p),o(a,n+p),o(i,n+p)],{normals:h})}}for(let e=0;e<6;e++){let n=e/6*Math.PI*2+.2,i=Math.cos(n),a=Math.sin(n),o=(e,n)=>[t+i*e-a*n*p,m-.003,r+a*e+i*n*p];f.face([o(0,-1),o(c,-1),o(c,1),o(0,1)],{normals:h})}f.addTo(e,`metal`)}function SD(e,t,n,r,i,a=.022,o){let s=r+a*.9,c=new iD,l=fD(n,i,a,6);l.forEach(([e,t],a)=>{let[o,u]=l[(a+1)%6];c.face([[e,r,t],[o,r,u],[o,s,u],[e,s,t]],{normals:[,,,,].fill([(e+o)/2-n,0,(t+u)/2-i])})}),c.face(l.map(([e,t])=>[e,s,t]),{normals:[,,,,,,].fill([0,1,0])}),c.addTo(e,t,void 0,o)}function CD(e){return[S9*(e%8+.5),.35]}function wD(e,t){let n=Math.max(1,Math.ceil(e/t-.01));return Array.from({length:n+1},(t,r)=>-e/2+r*e/n)}function TD(e){let t=Math.sin(e*127.1+311.7)*43758.5453;return t-Math.floor(t)}function ED(e,t,n,r,i={}){let a=i.variant??0,o=i.accent===`red`,s=Math.min(.1,n*.13),c=.075,l=.075,u=n-.025,d=s+.09,f=u-l,p=f-d;vD(e,0,0,t-.06,r-.06);for(let n of[-1,1])e.block(`dark`,n*(t/2-.16),0,0,.1,s,r-.1,{skip:[`ny`,`py`],tint:0xd0d4d8});Q(e,`metal`,0,s,0,t,.09,r,{bevel:.014,tint:EE}),e.block(`dark`,0,d,0,t-.1,p,r-.1,{skip:[`py`,`ny`]});for(let n of[-1,1])for(let i of[-1,1])Q(e,`metal`,n*(t/2-c/2-.006),d,i*(r/2-c/2-.006),c,p,c,{ao:.22,skip:[`py`,`ny`]});Q(e,o?`red`:`metal`,0,f,0,t,l,r,{bevel:.018,skip:[`ny`]});let m=rD[a%4];for(let n of rD)oD(e,n,t-.05,r-.05,t=>{let r=t+.05-c*2-.012,i=n===m?Math.min(.62,r*.5):0,a=r-i,o=Math.max(1,Math.round(a/1.05)),s=a/o,l=d+p/2;for(let t=0;t<o;t++){let n=-r/2+i+s*(t+.5);pD(e,`metal`,n,l,-.022,s,p,{pitch:.075,depth:.028,tint:eD,maxBlades:11}),(t>0||i>0)&&e.box(`metal`,n-s/2,l,.002,.035,p,.03,{skip:[`nz`,`py`,`ny`],ao:.22})}if(i>0){let t=-r/2+i/2;aD(e,`metal`,t,l,-.004,i-.02,p-.02,.03,{bevel:.008,ao:.15,skip:[`nz`]}),e.box(`dark`,t+i*.3,l,.022,.022,.12,.024,{skip:[`nz`]}),sD(e,`white`,lD(t-i*.34,l+p*.18,t+i*.08,l+p*.32),.011,.004),sD(e,`blue`,lD(t-i*.34,l+p*.28,t+i*.08,l+p*.32),.015,.003,{sides:!1})}gD(e,-r/2,r/2,f,Math.min(.22,p*.45),.008,.5)});let h=Math.max(t,r),g=Math.min(t,r),_=Math.min(3,Math.max(1,Math.round(h/g))),v=Math.min(h/_,g)/2-.075;for(let n=0;n<_;n++){let i=-h/2+h/_*(n+.5);xD(e,t>=r?i:0,u,t>=r?0:i,v,.045,a+n*1.3)}}function eO(e,t,n,r,i={}){let a=Math.min(.09,n*.16),o=Math.min(.07,n*.1),s=.035,c=n-a,l=c-o;vD(e,0,0,t-.1,r-.1,.46),e.block(`dark`,0,0,0,t-.14,o,r-.14,{skip:[`py`,`ny`]}),Q(e,`white`,0,o,0,t-s*2,l,r-s*2,{bevel:.014,ao:.2,skip:[`py`]}),Q(e,i.accent===`red`?`red`:`metal`,0,c,0,t,a,r,{bevel:.02});for(let n of rD)oD(e,n,t-s*2,r-s*2,t=>{gD(e,-t/2+.01,t/2-.01,c,Math.min(.24,l*.4),0,.42);let r=o+l*.5;if(n===`front`||n===`back`){let n=Math.min(t*.66,1.3),i=l*.52;e.box(`dark`,0,r,.002,n,i,.004,{skip:[`nz`,`px`,`nx`,`py`,`ny`]}),pD(e,`metal`,0,r,.005,n,i,{pitch:.065,depth:.022,tint:0xa6aeb6,maxBlades:10}),mD(e,`metal`,0,r,0,n,i,.035,.032);return}let i=wD(t,.9).slice(1,-1);for(let t of i)e.box(`white`,t,o+l/2,.008,.022,l-.03,.016,{skip:[`nz`,`py`,`ny`],ao:.2});let a=t/(i.length+1)-.14;for(let n=0;n<=i.length;n++)hD(e,`white`,-t/2+t/(i.length+1)*(n+.5),r,.003,a,l-.16,{rise:.018,tint:0xf1f3f5,ao:.08})})}function tO(e,t,n,r){let i=Math.min(.16,t*.12),a=Math.min(.08,n*.1),o=t-i*2;vD(e,0,0,t-.04,r-.04,.52);for(let t of wD(o-.2,1.6))e.block(`dark`,t,0,0,.12,a,r-.12,{skip:[`py`,`ny`]});Q(e,`red`,0,a,0,o+.02,n-a,r-.03,{bevel:.035,ao:.28});for(let a of[-1,1])Q(e,`white`,a*(t/2-i/2),0,0,i,n,r,{bevel:.025,ao:.2,skip:[`ny`]});let s=o-.16,c=Math.min(.34,r*.55);e.box(`dark`,0,n+.003,0,s,.006,c,{skip:[`ny`]});let l=Math.max(2,Math.round(c/.07));for(let t=0;t<l;t++)e.box(`dark`,0,n+.009,-c/2+c/l*(t+.5),s-.04,.008,.022,{skip:[`ny`,`px`,`nx`],tint:0xffffff});let u=Math.round((o/1.3-1)/2)*2+1,d=Array.from({length:u+1},(e,t)=>-o/2+o*t/u);for(let i of[`front`,`back`])oD(e,i,t,r-.03,()=>{let t=a+(n-a)/2;for(let r of d.slice(1,-1))e.box(`red`,r,t,.006,.05,n-a-.08,.012,{skip:[`nz`,`py`,`ny`],tint:TE,ao:.25});let r=Math.min(.46,(n-a)*.52),i=t+r*.36;for(let t=(u-1)/2%2;t<u;t+=2){let n=(d[t]+d[t+1])/2;sD(e,`white`,uD(n,i,r,r*.42,r*.15),0,.008),sD(e,`white`,uD(n,i-r*.32,r,r*.42,r*.15),0,.008)}})}function nO(e,t,n,r,i,a){let o=a===`red`,s=.03,c=r-s*2,l=i-s*2,u=n+r/2,d=wD(t-.05,1.45),f=Math.min(.24,r*.42);e.box(`metal`,0,u,0,t-.02,c,l,{ao:.12,skip:o?[`ny`]:[]}),o&&e.box(`red`,0,n+s+f/2,0,t-.03,f+.008,l+.012,{skip:[`px`,`nx`,`py`]}),d.forEach((t,a)=>{(function(e,t,n,r,i,a,o){aD(e,t,n,r+i/2,0,.05,i,a,{bevel:.01,tint:o})})(e,`metal`,t,n,r,i),o&&aD(e,`red`,t,n+s/2+f/2,0,.056,f+s+.004,i+.006,{bevel:.01,tint:a===0||a===d.length-1?void 0:TE})});let p=d[1]-d[0];for(let i=0;i<d.length-1;i++){let a=(d[i]+d[i+1])/2,c=p-.1;for(let i of[`front`,`back`]){let u=o?n+s+f+.03:n+s+.03,d=n+r-s-.03;oD(e,i,t,l,()=>hD(e,`metal`,i===`back`?a:-a,(u+d)/2,.002,c,d-u,{rise:.02}))}let u=n+r-s;e.at(a,u,0,0,()=>hD(e,`metal`,0,0,.002,c,l-.06,{rise:.02,matrix:CE}))}for(let a of[`left`,`right`])oD(e,a,t,i,()=>{let t=wD(l,1.5),i=t[1]-t[0],a=o?n+s+f+.05:n+s+.04,c=n+r-s-.04;for(let n=0;n<t.length-1;n++)n>0&&e.box(`metal`,t[n],(a+c)/2,.006,.05,c-a+.06,.012,{skip:[`nz`,`py`,`ny`]}),hD(e,`metal`,t[n]+i/2,(a+c)/2,.002,i-.12,c-a,{rise:.02,tint:0xd6dce2})})}function rO(e,t,n,r,i){Q(e,`metal`,t,0,n,i+.1,.018,i+.1,{bevel:.005,tint:EE,skip:[`ny`]}),Q(e,`metal`,t,.018,n,i,r-.018,i,{bevel:.008,ao:.2,skip:[`ny`,`py`]});for(let r of[-1,1])SD(e,`metal`,t+r*(i/2+.026),.018,n+r*(i/2+.026),.013,eD)}function iO(e,t,n,r,i,a={}){let o=t/2-Math.min(.3,a.legInset??.18),s=Math.max(.05,i/2-.07);nO(e,t,n,r,i,a.accent??`none`);for(let t of[-1,1]){let a=t*o;for(let t of[-s,s])rO(e,a,t,n,.06);e.box(`dark`,a,n+r-.006,0,.045,.012,i-.05,{skip:[`ny`]});for(let t of[-1,1])e.box(`dark`,a,n+r/2,t*(i/2-.022),.045,r-.02,.012,{skip:[`py`,`ny`]});n>.7&&i>.5&&(e.rod(`metal`,{x:a,y:.12,z:-s},{x:a,y:n-.1,z:s},.012,{segments:6,caps:!1,tint:EE}),e.rod(`metal`,{x:a,y:.12,z:s},{x:a,y:n-.1,z:-s},.012,{segments:6,caps:!1,tint:EE})),e.contact(a,0,0,.12,i,{strength:.34,spread:.4})}}var aO=.1;function oO(e,t,n,r,i,a={}){let o=a.accent??`none`;e.at(0,0,0,Math.PI/2,()=>nO(e,i,n,r,t,o));let s=wD(i-.1,1.45),c=n-Math.min(.26,n*.24);for(let r of[-1,1]){let a=r*(t/2-aO/2);for(let t of s)Q(e,`metal`,a,0,t,aO,n,.1,{bevel:.012,ao:.25,skip:[`ny`,`py`]});for(let t=0;t<s.length-1;t++){let n=(s[t]+s[t+1])/2,r=s[t+1]-s[t]-.1;Q(e,`metal`,a,.05,n,.05,c-.05,r+.01,{bevel:.01,ao:.3});for(let t of[c*.36,c*.68])e.box(`metal`,a,t,n,.07400000000000001,.03,r,{skip:[`pz`,`nz`],tint:EE});e.box(`dark`,a,.025,n,.03,.05,r,{skip:[`pz`,`nz`,`ny`,`py`]})}e.contact(a,0,0,aO,i,{strength:.45,spread:.45})}if(o===`red`){for(let r of[`front`,`back`])oD(e,r,t,i,()=>{for(let r of[-1,1])Q(e,`red`,r*(t/2-aO/2),0,-.048,.112,n+.01,.112,{bevel:.014,ao:.2,skip:[`ny`,`py`]})});for(let n of[0,Math.PI])e.at(0,0,0,n,()=>{let n=t/2-aO;cD(e,`red`,lD(-n,-i/2-.12,n,-i/2-.02))})}}var sO=.98;function cO(e,t,n){let r=n?`red`:`white`,i=sO,a=t/2;mD(e,n?`red`:`metal`,0,a,0,i,t,.07,.055,n?TE:EE),e.box(`dark`,0,a,.002,i,t,.004,{skip:[`nz`,`px`,`nx`,`py`,`ny`]}),aD(e,r,0,a+.006,.016,.96,t-.026,.028,{bevel:.008,ao:.12,skip:[`nz`]});let o=t*.55;sD(e,r,lD(-.37,.34,i/2-.12,o-.1),.03,.01,{bevel:.009,tint:n?0xf0e8e8:0xeef0f2}),mD(e,r,.2,(o+t-.16)/2,.03,.17,t-.16-o,.028,.012,n?TE:EE),e.box(`window`,.2,(o+t-.16)/2,.032,.17,t-.16-o,.006,{skip:[`nz`,`px`,`nx`,`py`,`ny`]}),sD(e,`metal`,lD(-.49+.03,.03,i/2-.03,.27),.03,.005,{tint:EE});let s=t*.49;for(let t of[-1,1])aD(e,`dark`,t*(i/2-.1),s,.058,.055,.075,.06,{bevel:.008,skip:[`nz`]});e.rod(`metal`,{x:-.39,y:s,z:.076},{x:i/2-.1,y:s,z:.076},.017,{segments:8});for(let n of[.24,a,t-.22])e.rod(`metal`,{x:.494,y:n-.055,z:.046},{x:.494,y:n+.055,z:.046},.013,{segments:6});aD(e,`dark`,.26,t-.075,.056,.26,.05,.05,{bevel:.007,skip:[`nz`]})}function lO(e,t,n,r,i={}){let a=i.doorSide??`back`,o=i.door===`red`,s=.045,c=t-s*2,l=r-s*2,u=.16,d=.15,f=n-d,p=Math.min(2.08,n-.5);e.contact(0,0,0,t,r,{strength:.52,spread:.7}),Q(e,`white`,0,0,0,t-.02,u,r-.02,{bevel:.012,tint:tD,ao:.25,skip:[`ny`]}),e.block(`white`,0,u,0,c,f-u,l,{ao:.12,skip:[`ny`,`py`]});let m=.14;for(let n of[-1,1])Q(e,`white`,0,f,n*(r/2-m/2),t,d,m,{bevel:.018}),Q(e,`white`,n*(t/2-m/2),f,0,m,d,r-m*2+.03,{bevel:.018});e.block(`roof`,0,f+.02,0,t-m*2+.02,.09,r-m*2+.02,{skip:[`px`,`nx`,`pz`,`nz`]});for(let t of rD)oD(e,t,c,l,n=>{let r=f-u;gD(e,-n/2,n/2,f,.38,0,.42);let i=t===a;for(let t of wD(n,1.25).slice(1,-1))i&&Math.abs(t)<.61||e.box(`white`,t,u+r/2,.006,.03,r,.012,{skip:[`nz`,`py`,`ny`],tint:0xe2e6ea,ao:.12});if(i)h(p,n);else if(t===`left`||t===`right`){let t=u+r*.7,i=Math.min(.8,n*.5),a=Math.min(.5,r*.24);pD(e,`metal`,0,t,.004,i,a,{pitch:.06,depth:.026,tint:0xa6aeb6}),mD(e,`metal`,0,t,0,i,a,.04,.036)}else{let t=n/2-.2;yD(e,`metal`,[{x:t,y:f-.02,z:.045},{x:t,y:.2,z:.045},{x:t,y:.09,z:.16}],.036,{segments:8,bend:.07});for(let n of[f*.35,f*.75])e.box(`dark`,t,n,.04,.1,.035,.084,{skip:[`nz`]})}});function h(t,n){e.box(`white`,0,.03,.12,1.28,.06,.24,{tint:tD,skip:[`ny`,`nz`],ao:.2}),e.contact(0,0,.12,1.28,.24,{strength:.3,spread:.3}),e.at(0,.06,.03,0,()=>cO(e,t-.06,o));let r=t+.13;aD(e,o?`red`:`white`,0,r+.04,.275,1.53,.075,.55,{bevel:.014,skip:[`nz`]});for(let t of[-1,1])e.box(`dark`,t*.69,r-.01,.25,.035,.035,.46,{skip:[`nz`]});gD(e,-.74,.74,r,.3,.001,.45);let i=-.81;if(n/2+i>.12){let n=t-.24;aD(e,`dark`,i,n,.03,.16,.26,.06,{bevel:.018,skip:[`nz`]}),aD(e,`white`,i,n,.07,.08,.16,.04,{bevel:.022,skip:[`nz`],tint:0xfff0cc}),e.rod(`metal`,{x:i,y:n+.1,z:.016},{x:i,y:f,z:.016},.012,{segments:6,caps:!1})}let a=.79;n/2-a>.1&&(aD(e,`metal`,a,1.25,.025,.13,.19,.05,{bevel:.01,skip:[`nz`]}),e.box(`dark`,a,1.27,.052,.05,.05,.008,{skip:[`nz`]}))}}function uO(e,t,n=1.05,r={}){let i=r.color??`metal`,a=t/2,o=.024,s=n-o,c=n*.53,l=wD(t-.16,1.6);e.rod(i,{x:-a+o,y:s,z:0},{x:a-o,y:s,z:0},o,{segments:10}),e.rod(i,{x:l[0],y:c,z:0},{x:l[l.length-1],y:c,z:0},o*.75,{segments:8,caps:!1});for(let t of l){e.rod(i,{x:t,y:.012,z:0},{x:t,y:s,z:0},o*.9,{segments:8,caps:!1}),Q(e,i===`white`?`metal`:i,t,0,0,.13,.014,.11,{bevel:.005,tint:EE,skip:[`ny`]});for(let n of[-1,1])SD(e,`metal`,t+n*.044,.014,n*.032,.012,EE);(r.floorShade??!0)&&e.contact(t,0,0,.1,.08,{strength:.3,spread:.16})}}function dO(e,t,n,r,i={}){let a=i.cap??!0,o=i.shade??`back`,s=a?Math.min(.09,n*.3):0,c=a?Math.min(.03,r*.12):0,l=n-s;if(Q(e,`white`,0,0,0,t,l,r-c*2,{bevel:a?.002:.02,ao:.24,skip:a?[`ny`,`py`]:[`ny`]}),a){let n=wD(t,2.4),i=.012;e.block(`dark`,0,l,0,t-.02,s-.02,r-.06,{skip:[`py`,`ny`],tint:0xc8ccd0});for(let t=0;t<n.length-1;t++){let a=n[t]+(t>0?i/2:0),o=n[t+1]-(t<n.length-2?i/2:0);Q(e,`white`,(a+o)/2,l,0,o-a,s,r,{bevel:.014,tint:tD})}}for(let[n,i]of[[`back`,0],[`front`,Math.PI]])e.at(0,0,0,i,()=>{e.at(0,0,r/2-c,0,()=>{a&&gD(e,-t/2,t/2,l,Math.min(.16,l*.5),0,.4)}),(o===`both`||o===n)&&_D(e,-t/2,t/2,r/2-c,.5,.46)})}function fO(e,t){let n=t/2,r=Math.max(1,Math.round(t/1.6)),i=t/r;for(let t=0;t<r;t++){let a=-n+i*t;cD(e,`red`,lD(a+(t>0?.025:0),-.35,a+i-(t<r-1?.025:0),0))}let a=Math.min(1.6,t*.45),o=-.52;for(let t of[1,.84,.68])cD(e,`red`,uD(0,o,a*t,a*t*.72,.42*t)),o-=.78*t}function pO(e,t){let n=t/2;cD(e,`red`,lD(-n,.05,n,.13));for(let t of[-1,1])cD(e,`red`,lD(t*n,.13,t*(n-.08),.5))}function mO(e,t,n,r){let i=Math.atan2(n,r),a=Math.hypot(n,r),o=.045,s=t/2,c=e=>n*(.5-e/r);e.contact(0,0,0,t,r,{strength:.42,spread:.45});let l=new G().makeRotationX(-Math.PI/2+i).setPosition(0,n/2,0),u=[[-s,-a/2],[s,-a/2],[s,a/2],[-s,a/2]];sD(e,`red`,u,-.045,o,{matrix:l,bevel:.01}),sD(e,`red`,u,0,o,{matrix:l.clone().multiply(new G().makeRotationY(Math.PI)),tint:TE,sides:!1});for(let t of wD(a,1.25).slice(1,-1))sD(e,`red`,lD(-s+.02,t-.009,s-.02,t+.009),0,.004,{matrix:l,tint:TE});sD(e,`red`,lD(-s-.05,-r/2-.05,s+.05,-r/2+.2),0,hO,{matrix:CE});let d=.05,f=s-d/2-.02,p=-r/2+d/2+.01,m=e=>c(e)-o/Math.cos(i)-.004,h=r/2-r/n*.185,g=Math.max(1,Math.round((h-p)/.75));for(let t of[-1,1]){let n=n=>e.block(`red`,t*f,0,n,d,m(n+d/2),d,{tint:TE,ao:.35,skip:[`py`,`ny`]});Q(e,`red`,t*f,0,(p+h)/2,d,d,h-p+d,{bevel:.006,tint:TE});for(let r=0;r<=g;r++){let i=p+(h-p)*r/g;if(n(i),r===g)continue;let a=p+(h-p)*(r+1)/g;e.rod(`red`,{x:t*f,y:d,z:a},{x:t*f,y:m(i)-.02,z:i},.016,{segments:6,caps:!1,tint:TE})}}aD(e,`red`,0,m(p)-.05,p,t-.06,.07,d,{bevel:.006,tint:TE}),aD(e,`red`,0,d/2,p,t-.06,d,d,{bevel:.006,tint:TE});for(let t of[-1,1])e.rod(`red`,{x:t*(s-.08),y:d,z:p},{x:-t*(s-.08),y:m(p)-.08,z:p},.016,{segments:6,caps:!1,tint:TE})}var hO=.02;function gO(e,t,n,r={}){let i=.07,a=t-i*2;e.box(`metal`,0,-.034,0,a,.012,n,{skip:[`px`,`nx`,`pz`,`nz`],tint:0x9fa8b0});let o=Math.max(3,Math.round(a/.17)),s=Math.max(3,Math.round(n/.17)),c=.032;for(let t=1;t<o;t++)e.box(`dark`,-a/2+a/o*t,-.014,0,c,.028,n,{skip:[`ny`,`pz`,`nz`]});for(let t=0;t<=s;t++)e.box(`dark`,0,-.0145,-n/2+c/2+(n-c)/s*t,a,.028,c,{skip:[`ny`,`px`,`nx`]});for(let r of[-1,1]){let a=r*(t/2-i/2);aD(e,`red`,a,-.02,0,i,.05,n,{bevel:.01}),e.box(`metal`,a,-.15,0,.022,.22,n,{skip:[`py`,`ny`],ao:.3}),aD(e,`metal`,a,-.27,0,i,.022,n,{bevel:.006,tint:EE});for(let t of wD(n-.2,1.4))e.box(`metal`,a,-.155,t,.060000000000000005,.21,.014,{skip:[`py`,`ny`],tint:EE})}for(let t of wD(n-.2,1.4))e.box(`metal`,0,-.12,t,a+.03,.09,.05,{skip:[`px`,`nx`],tint:EE});if(r.rails)for(let r of[-1,1])e.at(r*(t/2-.035),.004,0,Math.PI/2,()=>uO(e,n,1.05,{color:`white`,floorShade:!1}))}function _O(e,t,n,r={}){let i=r.direction??1,a=t/2,o=.022,s=.085,c=n-.085,l=(c-s)*.32,u=Math.max(1,Math.round(t/1.9)),d=.09,f=(t-l)/u,p=e=>e.map(([e,t])=>[e*i,t]);for(let t=0;t<u;t++){let n=-a+f*t+(t>0?d/2:0),r=-a+f*(t+1)-(t<u-1?d/2:0),i=n,o=t===u-1?a:r,m=t===0?-a:n+l,h=r+l;sD(e,`red`,p([[i,s],[o,s],[h,c],[m,c]]),0,.034,{bevel:.008});let g=(s+c)/2,_=(n+r+l)/2,v=Math.min(.9,(c-s)*.42);for(let[t,n]of[[-.3,.7],[-.02,.85],[.3,1]])sD(e,`white`,p(dD(uD(0,v*.2,v*n,v*n*.42,v*.085),-Math.PI/2,_+t*v*1.3,g)),.034,.007)}for(let r of[o,n-o]){e.rod(`red`,{x:-a,y:r,z:.03},{x:a,y:r,z:.03},o,{segments:8,tint:TE});for(let n of wD(t-.3,1.9))e.box(`dark`,n,r,.024,.05,o*2.5,.052,{skip:[`nz`]})}}function vO(e,t){let n=Math.max(1,Math.round(t/2)),r=t/n;for(let i=0;i<n;i++){let a=-t/2+r*(i+.5),o=r-(n>1?.016:0);aD(e,`red`,a,-.128,.014,o,.236,.03,{bevel:.007,ao:.12,skip:[`nz`]}),aD(e,`red`,a,-.024,.02,o,.068,.062,{bevel:.02}),aD(e,`red`,a,.002,-.1,o,.018,.2,{bevel:.006,skip:[`ny`]}),e.box(`red`,a,-.066,.031,o-.01,.018,.004,{skip:[`nz`,`px`,`nx`],tint:6970460});for(let t of[-1,1]){let n=a+t*(o/2-.12);e.rod(`red`,{x:n,y:-.16,z:.028},{x:n,y:-.16,z:.04},.017,{segments:6,tint:TE})}}}function yO(e,t,n,r,i,a){let o=Math.max(1,Math.round((r-n)/1.55)),s=(r-n)/o,c=[[-t,t],[t,t],[t,-t],[-t,-t]];for(let[t,a]of c){e.rod(`red`,{x:t,y:n,z:a},{x:t,y:r,z:a},i,{segments:10,caps:!1});for(let r=1;r<o;r++){let o=n+s*r;e.rod(`red`,{x:t,y:o-.05,z:a},{x:t,y:o+.05,z:a},i*1.22,{segments:10,tint:TE})}}for(let t=0;t<=o;t++){let r=n+s*t+(t===0?.12:t===o?-a:0);c.forEach(([n,i],l)=>{let[u,d]=c[(l+1)%4];if(e.rod(`red`,{x:n,y:r,z:i},{x:u,y:r,z:d},a,{segments:8,caps:!1}),t===o||l%2==1)return;let f=r+s-a*2,[p,m]=t%2==0?[[n,i],[u,d]]:[[u,d],[n,i]];e.rod(`red`,{x:p[0],y:r+a,z:p[1]},{x:m[0],y:f,z:m[1]},a*.55,{segments:6,caps:!1,tint:TE})})}}function bO(e,t){Q(e,`red`,0,0,0,t,.07,t,{bevel:.012,ao:.25,skip:[`ny`]}),Q(e,`red`,0,.07,0,t*.8,.045,t*.8,{bevel:.01,tint:TE,skip:[`ny`]});for(let n of[-1,1])for(let r of[-1,1])SD(e,`red`,n*t*.445,.07,r*t*.445,.035,TE),e.rod(`metal`,{x:n*t*.445,y:.1,z:r*t*.445},{x:n*t*.445,y:.135,z:r*t*.445},.015,{segments:6});return .115}function xO(e,t,n,r){aD(e,`red`,0,n/2,r/2,t,n,r,{bevel:.012,ao:.12}),aD(e,`red`,0,n/2,r+.004,t-.06,n-.06,.02,{bevel:.008,ao:.08,skip:[`nz`]});for(let i of[-1,1])pD(e,`red`,i*t*.14+t*.05,n*.53,r+.014,t*.2,n*.6,{pitch:.042,depth:.012,maxBlades:14});e.rod(`dark`,{x:-t*.37,y:n*.42,z:r+.01},{x:-t*.37,y:n*.42,z:r+.034},.02,{segments:8});for(let i of[.2,.8])e.rod(`red`,{x:t/2-.02,y:n*i-.05,z:r+.01},{x:t/2-.02,y:n*i+.05,z:r+.01},.012,{segments:6,tint:TE});sD(e,`white`,lD(-t*.42,n*.83,-t*.2,n*.9),r+.014,.004)}function SO(e){for(let t of[-1,1])aD(e,`red`,t*.055,-.03,0,.022,.24,.34,{bevel:.01,tint:TE});e.rod(`metal`,{x:-.04,y:-.045,z:0},{x:.04,y:-.045,z:0},.085,{segments:14,tint:eD}),e.rod(`dark`,{x:-.085,y:-.045,z:0},{x:.085,y:-.045,z:0},.026,{segments:8})}function CO(e,t){vD(e,0,0,1.58,1.58,.5,.6);let n=bO(e,1.6),r=t-.24;yO(e,.42,n,r,.062,.042),Q(e,`red`,0,r,0,1.04,.05,1.04,{bevel:.012}),Q(e,`red`,0,r+.05,0,.16,.05,.8999999999999999,{bevel:.01,tint:TE}),e.at(0,t,0,0,()=>SO(e)),e.at(-.06,1,.44999999999999996,0,()=>xO(e,.72,.86,.24));let i=-.42-.03,a=.52;yD(e,`dark`,[{x:-.3,y:1.84,z:a},{x:-.3,y:2.02,z:a},{x:i,y:2.1,z:.48},{x:i,y:r-.1,z:.48}],.02,{segments:6,bend:.08,caps:!1}),yD(e,`dark`,[{x:-.2,y:1.02,z:a},{x:-.2,y:.7,z:a},{x:-.2,y:.09,z:.3}],.024,{segments:6,bend:.12,caps:!1})}function wO(e,t){vD(e,0,0,.88,.88,.48,.5);let n=bO(e,.9);Q(e,`red`,0,n,0,.15,t-n-.14,.15,{bevel:.022,ao:.15,skip:[`ny`]});for(let r of[n+.02,t*.62])Q(e,`red`,0,r,0,.2,.06,.2,{bevel:.012,tint:TE});for(let r of[-1,1])e.rod(`red`,{x:r*.3,y:n,z:.28},{x:0,y:t*.62,z:.02},.03,{segments:8,tint:TE}),e.rod(`red`,{x:r*.3,y:n,z:-.28},{x:0,y:t*.62,z:-.02},.03,{segments:8,tint:TE});for(let n of[t-.62,t-.42])e.block(`white`,0,n,0,.156,.09,.156,{skip:[`py`,`ny`]});e.at(0,t,0,0,()=>SO(e))}function TO(e,t,n,r,i=`red`){e.rod(i,t,n,r,{segments:8})}var EO=.62;function ek(e,t,n,r,i,a){return[[-e,0],[-r,0],[-r,i-a],[-r+a,i],[r-a,i],[r,i-a],[r,0],[e,0],[e,t-n],[e-n,t],[-e+n,t],[-e,t-n]]}function tk(e,t,n){let r=.8,i=Math.min(1.05,n*.24),a=t/2,o=a-EO,s=n-i,c=.62,l=ek(a,n,.74,o,s,c),u=ek(o+.01,s+.01,c,o-.07,s-.07,.59);for(let t of[0,Math.PI])e.at(0,0,0,t,()=>{sD(e,`red`,l,0,r/2,{bevel:.03}),sD(e,`white`,u,0,.45,{bevel:.012});let t=o*2-c*1.1,n=i*.26,d=Math.floor(t/n/2)*2+1,f=s+i/2-n;for(let t=0;t<2;t++)for(let i=t;i<d;i+=2){let a=(i-d/2)*n;sD(e,`white`,lD(a,f+t*n,a+n,f+(t+1)*n),r/2,.012)}for(let t of[-1,1]){let n=t*(a-EO/2),i=Math.max(3,Math.round((s-1.1)/.42));for(let a=0;a<i;a++){let o=.62+a*.36,s=t*.12,c=.17*(1-a/(i+1));sD(e,`white`,[[n-.17,o-s],[n+.17,o+s],[n+.17,o+s+c],[n-.17,o-s+c]],r/2,.012)}}});for(let t of[-1,1]){let n=t*(a-EO/2);e.contact(n,0,0,.72,r,{strength:.5,spread:.6}),Q(e,`dark`,n,0,0,.72,.2,.9,{bevel:.02,skip:[`ny`]})}}function nk(e,t,n){let r=t/2,i=t/Math.max(4,Math.round(t/.5)),a=Math.round(t/i),o=-n/2+i*3;cD(e,`red`,lD(-r,-n/2,r,n/2));for(let t=0;t<3;t++)for(let o=t%2;o<a;o+=2){let a=-r+o*i,s=-n/2+t*i;cD(e,`white`,lD(a,s,a+i,s+i),{lift:.008})}let s=.28,c=.07,l=o+s,u=n/2-s,d=r-s;if(!(u-l<1))for(let[t,n,r,i]of[[-d,l,d,l+c],[-d,u-c,d,u],[-d,l+c,-d+c,u-c],[d-c,l+c,d,u-c]])cD(e,`white`,lD(t,n,r,i),{lift:.008})}function rk(e,t){let n=t/2;cD(e,`red`,lD(-n+.12,-.05,n-.12,.05));for(let t of[-.17,.13])for(let r of[-1,1])cD(e,`red`,lD(r*(n-.12),t,r*(n-.62),t+.04));for(let t of[-1,1]){let r=t*n;e.contact(r,0,0,.14,.2,{strength:.42,spread:.3}),Q(e,`dark`,r,0,0,.18,.03,.24,{bevel:.008,skip:[`ny`]}),Q(e,`white`,r,.03,0,.09,1.07,.15,{bevel:.014,ao:.15,skip:[`ny`]}),aD(e,`red`,r,.93,0,.1,.2,.16,{bevel:.014}),e.box(`red`,r,.55-.06,0,.096,.03,.156,{skip:[`py`,`ny`]})}}function ik(e,t,n){let r=Math.min(.7,n*.22),i=n-t*.3,a=t*.68,o=t-.03;vD(e,0,0,a*2,a*2,.4,t*.6);for(let t of[-1,1])for(let n of[-1,1])Q(e,`metal`,t*a,0,n*a,.2,.025,.2,{bevel:.006,tint:EE,skip:[`ny`]}),e.block(`metal`,t*a,.025,n*a,.09,r,.09,{skip:[`py`,`ny`],ao:.25});for(let t of[-1,1])e.box(`metal`,t*a,r-.05,0,.09,.13,a*2+.2,{tint:EE}),e.box(`metal`,0,r-.05,t*a,a*2+.2,.12,.08,{tint:EE}),e.rod(`metal`,{x:-a,y:.1,z:t*a},{x:a,y:r-.1,z:t*a},.014,{segments:6,caps:!1});bD(e,`white`,0,0,0,[[.01,r+.02],[o,r+.02]],28,eD),bD(e,`white`,0,0,0,[[o,r+.02],[o,i]],28),bD(e,`white`,0,0,0,[[t,i-.04],[t,i+.01]],28),bD(e,`white`,0,0,0,[[t,i+.01],[t*.2,n-.07]],28,0xf4f6f8),bD(e,`metal`,0,0,0,[[t*.2,n-.09],[t*.2,n-.01],[t*.17,n],[.001,n]],14);let s=Math.max(2,Math.round((i-r)/.7));for(let n=0;n<=s;n++){let a=r+.06+(i-r-.16)*n/s;bD(e,`metal`,0,0,0,[[o,a],[t-.008,a+.008],[t-.008,a+.042],[o,a+.05]],28,EE)}let c=t+.03;for(let t of[-.19,.19])e.rod(`metal`,{x:t,y:0,z:c},{x:t,y:i+.1,z:c},.018,{segments:6});for(let t of wD(i-.3,.32))e.rod(`metal`,{x:-.19,y:t+i/2,z:c},{x:.19,y:t+i/2,z:c},.012,{segments:5,caps:!1});yD(e,`metal`,[{x:t*.3,y:r+.05,z:-t*.5},{x:t*.3,y:.16,z:-t*.5},{x:t*.3,y:.16,z:-t-.04}],.05,{segments:8})}function ak(e,t){let n=Math.min(1.1,t*.2);Q(e,`white`,0,0,0,.6,.12,.6,{tint:tD,bevel:.015,skip:[`ny`],ao:.2}),e.contact(0,0,0,.6,.6,{strength:.42,spread:.45}),e.rod(`metal`,{x:0,y:.12,z:0},{x:0,y:t*.55,z:0},.05,{segments:10}),e.rod(`metal`,{x:0,y:t*.55,z:0},{x:0,y:t*.86,z:0},.034,{segments:8}),e.rod(`white`,{x:0,y:t*.86,z:0},{x:0,y:t-.08,z:0},.016,{segments:6}),e.rod(`orange`,{x:0,y:t-.1,z:0},{x:0,y:t,z:0},.035,{segments:8});for(let n of[t*.3,t*.55])e.rod(`metal`,{x:0,y:n-.05,z:0},{x:0,y:n+.05,z:0},.068,{segments:10,tint:EE});for(let r=0;r<3;r++){let i=r/3*Math.PI*2+.5,a=Math.cos(i),o=Math.sin(i);e.rod(`dark`,{x:a*n,y:.05,z:o*n},{x:a*.05,y:t*.55,z:o*.05},.007,{segments:4,caps:!1}),e.block(`white`,a*n,0,o*n,.18,.1,.18,{tint:tD,skip:[`ny`],yaw:-i}),e.at(a*.22,t*.7,o*.22,Math.PI/2-i,()=>{aD(e,`white`,0,0,0,.17,Math.min(1,t*.17),.07,{bevel:.018});for(let t of[-.2,.2])e.box(`dark`,0,t,-.11,.03,.03,.16,{skip:[`pz`,`nz`]})})}for(let[n,r]of[[.44,.42],[.49,.34]]){e.rod(`metal`,{x:-r,y:t*n,z:0},{x:r,y:t*n,z:0},.012,{segments:6});for(let i of[-1,-.5,.5,1])e.rod(`metal`,{x:i*r,y:t*n-.14,z:0},{x:i*r,y:t*n+.14,z:0},.008,{segments:5})}}function ok(e,t){let n=t*1.05+.15,r=t*.3;Q(e,`white`,0,0,0,t*.9,.1,t*.9,{tint:tD,bevel:.014,ao:.2,skip:[`ny`]}),e.contact(0,0,0,t*.9,t*.9,{strength:.44,spread:.5}),e.rod(`metal`,{x:0,y:.1,z:.1*t},{x:0,y:n,z:.1*t},.05,{segments:10,tint:EE});let i=Array.from({length:6},(e,n)=>{let i=n/5;return[Math.max(.001,t*i),r*i*i]}),a=.018,o=new Cd(i.map(([e,t])=>new H(e,t)),24),s=new Cd([...i].reverse().map(([e,t])=>new H(e,t+a)),24),c=new Cd([new H(t,r),new H(t+.006,r+a/2),new H(t,r+a)],24),l=new G().makeRotationX(-Math.PI*.3).setPosition(0,n,-.05*t);for(let t of[o,s,c])e.add(`white`,t,l,t===o?0xd8dde2:0xffffff),t.dispose();let u=new U(0,-.02,0).applyMatrix4(l);e.rod(`dark`,{x:0,y:n-.12,z:.1*t},u,.07,{segments:8,radiusTo:.1});let d=new U(0,t*.85,0).applyMatrix4(l);for(let n of[Math.PI/2,Math.PI*1.17,Math.PI*1.83]){let i=new U(Math.cos(n)*t*.86,r*.8,Math.sin(n)*t*.86).applyMatrix4(l);e.rod(`metal`,i,d,.011,{segments:5,caps:!1})}let f=new U(0,t*.7,0).applyMatrix4(l);e.rod(`dark`,f,d,.05,{segments:10,radiusTo:.035})}function sk(e,t,n,r){let i=n-Math.min(.14,n*.22),a=Math.min(i-.04,Math.max(.16,n*.5)),o=t>=r,s=o?t:r,c=o?r:t;vD(e,0,0,t-.02,r-.02,.44),Q(e,`white`,0,0,0,t-.05,a,r-.05,{bevel:.012,ao:.22,skip:[`ny`]}),Q(e,`metal`,0,a-.035,0,t,.045,r,{bevel:.01,tint:EE}),e.at(0,0,0,o?0:Math.PI/2,()=>{let t=s/2-.035,r=c/2-.035,o=new iD,l=wD(s-.04,.95);for(let e=0;e<l.length-1;e++){let s=e===0?-t:l[e],c=e===l.length-2?t:l[e+1],u=CD(e);o.face([[s,i,r],[c,i,r],[c,n-.02,0],[s,n-.02,0]],{uv:u}),o.face([[c,i,-r],[s,i,-r],[s,n-.02,0],[c,n-.02,0]],{uv:u});for(let e of[-1,1])o.face([[s,a,e*r],[c,a,e*r],[c,i,e*r],[s,i,e*r]],{normals:[,,,,].fill([0,0,e]),uv:u})}for(let e of[-1,1]){let s=[[e*t,a,r],[e*t,a,-r],[e*t,i,-r],[e*t,n-.02,0],[e*t,i,r]];o.face(s,{normals:[,,,,,].fill([e,0,0]),uv:CD(3)})}o.addTo(e,`window`,void 0,0xffffff);let u=.04;for(let t of l)for(let o of[-1,1]){let s=Math.atan2(n-.02-i,r),c=Math.hypot(n-.02-i,r);e.box(`white`,t,(n-.02+i)/2,o*r/2,u,.03,c,{pitch:o*s,skip:[`ny`]}),e.box(`white`,t,(a+i)/2,o*(r+.002),u,i-a,.026,{skip:[`ny`]})}aD(e,`white`,0,n-.015,0,s-.02,.03,.09,{bevel:.01});for(let t of[-1,1])aD(e,`white`,0,i,t*(r+.006),s-.02,.045,.05,{bevel:.01})})}function ck(e,t,n){let r=.32,i=Math.max(1,Math.round(n/1.75)),a=Math.min(1.25,n/Math.cos(r)),o=Math.max(1,Math.round(t/.95)),s=t/o,c=Math.sin(r)*a,l=Math.cos(r)*a;for(let u=0;u<i;u++){let d=i===1?0:-n/2+l/2+(n-l)*u/(i-1),f=.16;vD(e,0,d,t-.1,l-.1,.36,.4);let p=new G().makeRotationX(-Math.PI/2+r).setPosition(0,f+c/2,d);for(let n=0;n<o;n++){let r=-t/2+s*(n+.5),i=s-.025,o=a-.02;sD(e,`metal`,lD(r-i/2,-o/2,r+i/2,o/2),-.04,.04,{matrix:p,bevel:.006});let c=new iD;c.face(lD(r-i/2+.025,-o/2+.025,r+i/2-.025,o/2-.025).map(([e,t])=>[e,t,.003]),{uv:CD(n+u*3)}),c.addTo(e,`window`,p,8363232);let l=new iD,d=[,,,,].fill([0,0,1]),f=r-i/2+.03,m=r+i/2-.03,h=-o/2+.03,g=o/2-.03,_=.0035;for(let e=1;e<5;e++){let t=f+(m-f)*e/5;l.face([[t-_,h,.006],[t+_,h,.006],[t+_,g,.006],[t-_,g,.006]],{normals:d})}for(let e=1;e<7;e++){let t=h+(g-h)*e/7;l.face([[f,t-_,.006],[m,t-_,.006],[m,t+_,.006],[f,t+_,.006]],{normals:d})}l.addTo(e,`metal`,p,eD)}sD(e,`dark`,lD(-t/2+.02,-a/2+.02,t/2-.02,a/2-.02),.04,.002,{matrix:p.clone().multiply(new G().makeRotationY(Math.PI)),sides:!1});let m=d+l*.34,h=d-l*.36,g=e=>f+c/2-(e-d)*Math.tan(r)-.05;for(let n of wD(t-.5,1.9))e.block(`metal`,n,0,m,.04,g(m),.04,{skip:[`ny`,`py`]}),e.block(`metal`,n,0,h,.04,g(h),.04,{skip:[`ny`,`py`]}),e.block(`white`,n,0,(m+h)/2,.16,.08,l*.92,{tint:tD,skip:[`ny`]}),e.rod(`metal`,{x:n,y:.1,z:m},{x:n,y:g(h)-.04,z:h},.013,{segments:5,caps:!1,tint:EE})}}function lk(e,t){let n=Math.min(.55,t*.25);vD(e,0,0,1.28,.73,.48),Q(e,`white`,0,0,0,1.24,n-.05,.69,{bevel:.012,ao:.22,skip:[`ny`]}),Q(e,`white`,0,n-.07,0,1.3,.07,.75,{tint:tD,bevel:.014});for(let[r,i,a]of[[-.29,.2,t],[.3,.15,n+(t-n)*.78]]){let t=a-i*1.15;bD(e,`metal`,r,0,0,[[i*1.25,n],[i*1.25,n+.03],[i,n+.12],[i,t]],16),bD(e,`dark`,r,0,0,[[i*.72,t-.02],[i*.72,a-i*.5]],14);for(let a of wD(t-n-.5,.85)){let o=(n+t)/2+a;bD(e,`metal`,r,0,0,[[i,o-.028],[i+.016,o],[i,o+.028]],16,EE)}bD(e,`metal`,r,0,0,[[i,t],[i*1.12,t+.012],[i*1.12,t+.035],[i*.7,t+.04]],16,EE),bD(e,`metal`,r,0,0,[[i*.7,a-i*.5],[i*1.42,a-i*.52],[i*1.42,a-i*.42],[.001,a]],16)}e.rod(`metal`,{x:-.29,y:n+(t-n)*.55,z:0},{x:.3,y:n+(t-n)*.55,z:0},.016,{segments:6,caps:!1})}var uk={blue:{ground:`blue`,figure:`white`,accent:`yellow`},orange:{ground:`orange`,figure:`white`,accent:`yellow`},yellow:{ground:`yellow`,figure:`white`,accent:`orange`},white:{ground:`white`,figure:`blue`,accent:`orange`}};function dk(e,t,n){let r=[[e=>e[0]],[e=>t-e[0]],[e=>e[1]],[e=>n-e[1]]],i=e;for(let[e]of r){let t=i;i=[],t.forEach((n,r)=>{let a=t[(r+t.length-1)%t.length],o=e(a),s=e(n);if(o<0!=s<0){let e=o/(o-s);i.push([a[0]+(n[0]-a[0])*e,a[1]+(n[1]-a[1])*e])}s>=0&&i.push(n)})}return i}function fk(e,t,n,r={}){let i=uk[r.palette??`blue`],a=Math.min(1.1,n*.24),o=n-a,s=Math.min(1.5,n*.42),c=wD(t-.7,2.4);e.at(0,0,0,Math.PI,()=>{aD(e,i.ground,0,a+o/2,0,t,o,.12,{bevel:.01}),mD(e,`metal`,0,a+o/2,-.02,t-.14,o-.14,.07,.115),e.box(`metal`,0,a+o/2,-.066,t-.06,o-.06,.012,{skip:[`pz`],tint:0xc2c8ce}),e.at(-t/2+.07,a+.07,.06,0,()=>l(t-.14,o-.14));for(let t of c)e.box(`metal`,t,n*.48,-.13,.1,n*.96,.12,{skip:[`ny`],ao:.2}),e.rod(`metal`,{x:t,y:n*.8,z:-.18},{x:t,y:.1,z:-s},.04,{segments:8,caps:!1,tint:EE}),e.rod(`metal`,{x:t,y:a*.9,z:-.18},{x:t,y:.1+(n*.8-.1)*.24,z:-s*.78},.025,{segments:6,caps:!1,tint:EE}),Q(e,`white`,t,0,-s/2-.05,.34,.14,s+.4,{tint:tD,bevel:.015,ao:.2,skip:[`ny`]}),e.contact(t,0,-s/2-.05,.34,s+.4,{strength:.42,spread:.45}),yD(e,`metal`,[{x:t,y:n-.1,z:-.1},{x:t,y:n+.12,z:-.1},{x:t,y:n+.12,z:.42}],.014,{segments:6,bend:.1}),aD(e,`dark`,t,n+.1,.5,.26,.05,.14,{bevel:.012,pitch:.4});e.box(`metal`,0,a-.09,.22,t-.1,.04,.42,{tint:EE});for(let t of c)e.rod(`metal`,{x:t,y:a-.36,z:-.08},{x:t,y:a-.1,z:.38},.018,{segments:6,caps:!1})});function l(t,n){let a=(r,i,a,o)=>{let s=dk(i,t,n);s.length>2&&sD(e,r,s,0,.008*a,{sides:!1,tint:o})},{figure:o,accent:s,ground:c}=i,l=(e,t,r,i,o)=>a(e,[[t,0],[t+r,0],[t+r+n*.6,n],[t+n*.6,n]],i,o),u=(e,t,n,r,i)=>{r.forEach((r,o)=>a(i,lD(e,t-o*n*1.75,e+r,t-o*n*1.75+n),3))};switch((r.design??0)%5){case 0:{let e=n*.36,r=n*.56,i=n*.52;a(o,fD(r,i,e,40),1),a(c,fD(r+e*.16,i+e*.1,e*.66,36),2),a(s,fD(r+e*.3,i+e*.2,e*.3,28),3),u(n*1.12,n*.6,n*.13,[(t-n*1.12)*.82,(t-n*1.12)*.55],o);break}case 1:{let e=-n*.25;for(let n=0;n<7;n++){let r=t*.13*(1-n*.125);l(n===2?s:o,e,r,1),e+=r+t*.035}break}case 2:a(s,fD(t*.68,n*.5,n*.3,40),1);for(let e=0;e<11;e++){let r=t/11,i=n*(.18+.5*TD(e*3.7+2)*(.55+.45*Math.sin(e/11*Math.PI)));a(o,lD((e+.07)*r,0,(e+.93)*r,i),2)}break;case 3:{let e=n*.46,r=t*.12,i=n*.36;for(let t=0;t<4;t++){let n=r+t*e*.52,c=t%2==0?e*.3:-e*.3,l=t%2==0?0:e*.3;a(t===3?s:o,[[n+l,i],[n+l+e*.24,i],[n+l+c+e*.24,i+e],[n+l+c,i+e]],1+t%2)}u(r,n*.17,n*.07,[t*.52],o),a(s,lD(t*.74,0,t,n),1),a(o,fD(t*.74,n*.5,n*.2,32),3);break}default:for(let e=0;e<4;e++)a(e%2==0?o:e===1?c:s,fD(t,0,n*(1.05-e*.26),56),e+1);u(t*.07,n*.7,n*.11,[t*.34,t*.25,t*.3],o)}}}var pk=.18;function mk(e,t,n={}){let r=n.color??`white`;e.contact(0,0,0,.32,.32,{strength:.42,spread:.35}),Q(e,`metal`,0,0,0,.34,.03,.34,{bevel:.008,tint:EE,skip:[`ny`]});for(let t of[-1,1])for(let n of[-1,1])SD(e,`metal`,t*.125,.03,n*.125,.018,eD);bD(e,r,0,0,0,[[.085,.03],[.085,.16],[.05,.22]],12),e.rod(`white`,{x:0,y:.1,z:0},{x:0,y:t-.1,z:0},.045,{segments:10,radiusTo:.026,caps:!1}),bD(e,r,0,t-.11,0,[[.026,0],[.05,.02],[.056,.055],[.04,.09],[.001,.11]],10),e.rod(`dark`,{x:.055,y:.9,z:0},{x:.036,y:t-.16,z:0},.004,{segments:4,caps:!1}),e.box(`dark`,.055,.95,0,.03,.14,.025)}function hk(e){vD(e,0,0,.94,.94,.46,.45),Q(e,`white`,0,0,0,.92,.3,.92,{bevel:.012,ao:.25,skip:[`ny`]}),Q(e,`metal`,0,.3,0,1,.08,1,{bevel:.018});let t=new iD,n=.42,r=.382,i=[[-.42,r,n],[n,r,n],[n,r,-.42],[-.42,r,-.42]];for(let e=0;e<4;e++)t.face([i[e],i[(e+1)%4],[0,.404,0]]);t.addTo(e,`metal`);for(let t of[-.12,.12])e.box(`dark`,t,.4,.36,.025,.04,.03);e.rod(`dark`,{x:-.14,y:.425,z:.36},{x:.14,y:.425,z:.36},.012,{segments:6});for(let t of[-.3,.3])e.rod(`dark`,{x:t-.07,y:.33,z:-.505},{x:t+.07,y:.33,z:-.505},.022,{segments:8});oD(e,`back`,.92,.92,()=>gD(e,-.45,.45,.3,.16,0,.45))}function gk(e,t){let n=.34,r=.13;vD(e,0,0,t-.04,n*.8,.34,.26);for(let n of wD(t-.3,1.5))Q(e,`dark`,n,0,0,.12,.11800000000000001,.4,{bevel:.01,skip:[`ny`],tint:0xd8dce0});e.box(`metal`,0,.124,0,t,.012,n,{tint:eD});for(let r of[-1,1])e.box(`metal`,0,.165,r*n/2,t,.09,.014),e.box(`metal`,0,.21000000000000002,r*(n/2-.012),t,.01,.036);let i=t/2-.02;for(let[t,n,a,o]of[[-.105,.026,`dark`,0xffffff],[-.045,.02,`dark`,0xd0d4d8],[.005,.024,`blue`,0xc0c8d8],[.06,.018,`white`,0xd0d6dc],[.11,.028,`dark`,0xffffff]])e.rod(a,{x:-i,y:r+n,z:t},{x:i,y:r+n,z:t},n,{segments:8,tint:o});for(let r of wD(t-1,1.5))e.box(`metal`,r,.192,0,.035,.008,n,{skip:[`ny`]})}function _k(e,t,n,r){let i=n*.55,a=.06;vD(e,0,0,t-.02,r-.02,.46),e.block(`dark`,0,0,0,t-.1,.05,r-.1,{skip:[`ny`,`py`]}),Q(e,`white`,0,.05,0,t-.04,i-.05,r-.04,{tint:tD,bevel:.018,ao:.18}),Q(e,`white`,0,i-.08,0,t,.09,r,{tint:tD,bevel:.016}),e.block(`dark`,0,i+.004,0,t-a*2,.012,r-a*2,{skip:[`ny`]});let o=n-i-.01,s=Math.max(1,Math.round((t-a*2)/(r*.62))),c=(t-a*2)/s,l=new K;for(let i=0;i<s;i++){let u=new Sd(1,1),d=u.getAttribute(`position`),f=new Float32Array(d.count*3),p=n-o*.22*TD(i*2.3+t),m=o*.8;for(let e=0;e<d.count;e++){let t=new U().fromBufferAttribute(d,e),n=Math.round(t.x*40)*1.7+Math.round(t.y*40)*3.1+Math.round(t.z*40)*5.3+i*7,o=.86+.14*TD(n),s=(.45+.55*(t.y*.5+.5))*(.82+.36*TD(n+4));f.set([s,s,s],e*3),d.setXYZ(e,t.x*o*c*.85,t.y*o*m,t.z*o*(r/2-a))}u.setAttribute(`color`,new ro(f,3)),u.computeVertexNormals();let h=(i-(s-1)/2)*c*(s>1?1-.7/(s-1):1);e.add(`white`,u,new G().makeTranslation(h,p-m,0),l.setHSL(.28+TD(i+3)*.04,.42,.22)),u.dispose()}}var vk=`
uniform float uTime;
attribute float aPhase;

// uv.x runs away from the pole, uv.y upwards. Amplitude grows with the distance from the pole.
vec3 clothPoint(vec2 at) {
  float along = at.x;
  float down = 1.0 - at.y;
  float t = uTime * (5.2 + aPhase * 1.1) + aPhase * 41.0;
  float gust = 0.75 + 0.25 * sin(uTime * 0.9 + aPhase * 17.0);
  float loose = along * (0.35 + 0.65 * along);
  float wave = sin(along * 7.5 - t + down * 1.3) * 0.13 + sin(along * 13.0 - t * 1.7 - down * 2.1) * 0.045;
  float reach = 1.0 - 0.10 * along * gust;
  float sag = along * along * (0.30 - 0.14 * gust) + sin(along * 6.0 - t * 0.9) * 0.025 * along;
  float taper = 1.0 - 0.10 * along;
  return vec3(
    along * reach * CLOTH_LENGTH,
    (-down * taper - 0.04 * along) * CLOTH_HEIGHT - sag * CLOTH_LENGTH,
    wave * loose * gust * CLOTH_LENGTH + down * along * 0.12 * CLOTH_LENGTH
  );
}
`;function yk(e,t,n={}){let r=n.size??{length:1.5,height:.95},i=new wd(1,1,14,6),a=new Float32Array(e.length);for(let t=0;t<e.length;t++)a[t]=t*.618034%1;i.setAttribute(`aPhase`,new hc(a,1));let o={value:0},s=`#define CLOTH_LENGTH ${r.length.toFixed(3)}
#define CLOTH_HEIGHT ${r.height.toFixed(3)}
`,c=(e,t)=>{e.onBeforeCompile=e=>{e.uniforms.uTime=o,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
${s}${vk}`).replace(`#include <begin_vertex>`,`vec3 transformed = clothPoint(uv);`),t&&(e.vertexShader=e.vertexShader.replace(`#include <beginnormal_vertex>`,`
        vec3 clothHere = clothPoint(uv);
        vec3 clothAlong = clothPoint(uv + vec2(0.02, 0.0)) - clothHere;
        vec3 clothUp = clothPoint(uv + vec2(0.0, 0.02)) - clothHere;
        vec3 objectNormal = normalize(cross(clothAlong, clothUp));
      `))},e.customProgramCacheKey=()=>`flag-cloth-${t}-${r.length}-${r.height}`},l=new uf({color:t,roughness:.85,side:2,emissive:t,emissiveIntensity:.16});c(l,!0);let u=new df({depthPacking:dt,side:2});c(u,!1);let d=new Cc(i,l,e.length);d.name=`flags`,d.customDepthMaterial=u,d.castShadow=!0,d.receiveShadow=!0;let f=new G;return e.forEach((e,t)=>{f.makeRotationY((n.wind??.6)+(a[t]-.5)*.25).setPosition(e.x,e.y,e.z),d.setMatrixAt(t,f)}),d.computeBoundingSphere(),d.boundingSphere&&(d.boundingSphere.radius+=r.length*1.5),{object:d,update(e){o.value=e},dispose(){d.dispose(),i.dispose(),l.dispose(),u.dispose()}}}var bk=class{object=new mi;meshes;flags;constructor(e){let t=new uC;s9.forEach((e,n)=>{TS(t,{minX:e.minX,maxX:e.maxX,minZ:e.minZ,maxZ:e.maxZ,top:e.top,bottom:e.base??-90,style:e.style,seed:101+n*17,detail:`near`})});for(let e of c9)t.at(e.x,e.y,e.z,e.yaw??0,()=>xk(t,e));for(let{from:e,to:n}of l9)Ck(t,e,n);this.meshes=t.build(e,this.object);let n=c9.filter(e=>e.kind===`flagPole`);this.flags=yk(n.map(e=>({x:e.x,y:e.y+e.h-pk,z:e.z})),0xe3120f),this.object.add(this.flags.object)}update(e){this.flags.update(e)}dispose(){for(let e of this.meshes)e.geometry.dispose();this.flags.dispose(),this.object.clear()}};function xk(e,t){switch(t.kind){case`acUnit`:return ED(e,t.w,t.h,t.d,{accent:t.accent,variant:t.variant});case`ventBox`:return eO(e,t.w,t.h,t.d,{accent:t.accent});case`vaultBlock`:return tO(e,t.w,t.h,t.d);case`overheadDuct`:return iO(e,t.w,t.clearance,t.h,t.d,{accent:t.accent??`none`});case`ductTunnel`:return oO(e,t.w,t.clearance,t.h,t.d,{accent:t.accent??`none`});case`stairHut`:return lO(e,t.w,t.h,t.d,{door:t.door,doorSide:t.doorSide});case`redRamp`:return mO(e,t.w,t.h,t.d);case`gangway`:return gO(e,t.w,t.length,{rails:!1});case`parapet`:return dO(e,t.length,t.h,t.thickness,{cap:!0});case`railing`:return uO(e,t.length,t.h,{color:t.color??`white`});case`skylight`:return sk(e,t.w,t.h,t.d);case`waterTank`:return ik(e,t.r,t.h);case`planter`:return _k(e,t.w,t.h,t.d);case`zipTower`:return CO(e,t.h);case`zipPost`:return wO(e,t.h);case`finishGate`:return tk(e,t.w,t.h);case`chimneyStack`:return lk(e,t.h);case`wallPanelRun`:return _O(e,t.length,t.h,{direction:t.wallOn===`right`?-1:1});case`ledgeTrim`:return vO(e,t.length);case`takeoffMark`:return fO(e,t.w);case`landingMark`:return pO(e,t.w);case`checkpointPad`:return rk(e,t.w);case`finishPad`:return nk(e,t.w,t.d);case`solarRow`:return ck(e,t.w,t.d);case`antennaMast`:return ak(e,t.h);case`satelliteDish`:return ok(e,t.r);case`billboard`:return fk(e,t.w,t.h,{palette:t.palette,design:t.design});case`flagPole`:return mk(e,t.h,{color:t.color});case`roofHatch`:return hk(e);case`cableTray`:return gk(e,t.length)}}var Sk=.42;function Ck(e,t,n){let r=new U(t.x,t.y,t.z),i=new U(n.x,n.y,n.z),a=i.clone().sub(r).normalize(),o=r.clone().addScaledVector(a,-1);TO(e,o,i,.035);let s=c9.find(e=>e.kind===`zipTower`);if(s){for(let t of[-.42,Sk]){let n={x:s.x+t,y:o.y,z:s.z+Sk};e.rod(`red`,n,o,.05),e.rod(`red`,{...n,y:o.y+1.5},o,.03)}e.block(`red`,o.x,o.y-.1,o.z,.2,.2,.2,{tint:0x9a8a8a})}let c=new U(-a.z,0,a.x).setLength(2.2);TO(e,i.clone().add(c),i.clone().sub(c),.09)}function wk(e={}){let t=e.anisotropy??8,n=(e,t={})=>yC(new uf({vertexColors:!0,shadowSide:0,...e}),t),r={polygonOffset:!0,polygonOffsetFactor:1,polygonOffsetUnits:10},i=uS(t),a=dS(t);return{roof:n({color:0xf4f6f7,roughness:.92,map:nS(t)},{macroVariation:!0}),white:n({color:0xf1f4f6,roughness:.82,map:rS(t)}),panel:n({color:0xf0f3f6,roughness:.7,map:iS(t)}),concrete:n({color:0xc6ccd1,roughness:.94,map:aS(t)}),metal:n({color:0xdbe0e4,roughness:.46,metalness:.25,map:oS(t)}),dark:n({color:2830648,roughness:.6}),grille:n({color:0xb4bdc6,roughness:.55,metalness:.15,map:sS(t)}),red:n({color:0xe3120f,roughness:.78},{reflection:.3}),orange:n({color:0xf07a10,roughness:.62}),yellow:n({color:0xf3bd22,roughness:.6}),blue:n({color:1595336,roughness:.5}),glass:n({color:0xcfdde8,map:a.map,roughnessMap:a.surface,metalnessMap:a.surface,roughness:1,metalness:1,normalMap:a.normal,...r},{reflection:1.5}),window:n({color:0xffffff,map:i.map,roughnessMap:i.surface,metalnessMap:i.surface,roughness:1,metalness:1,...r},{reflection:1.6}),asphalt:n({color:7766411,roughness:.95,map:cS(t)}),marking:n({color:0xe8edf0,roughness:.9,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-8}),distantStrips:n({color:0xffffff,roughness:.75,map:fS(`strips`,t)}),distantGrid:n({color:0xffffff,roughness:.75,map:fS(`grid`,t)}),distantGlass:n({color:0xffffff,roughness:.22,metalness:.55,map:fS(`glass`,t)},{reflection:1.8}),contact:new os({color:793132,transparent:!0,vertexColors:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})}}function Tk(e){for(let t of Object.values(e)){if(t instanceof uf)for(let e of[t.map,t.roughnessMap,t.normalMap])e?.dispose();t.dispose()}}var Ek=1e3,eA=35e-5,tA=.75,nA=4096,rA=640,iA=16,aA=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,oA=`
  varying vec2 vUv;
  uniform vec3 sunDirection;
  uniform sampler2D noiseMap;

  const float BASE = 0.55;
  const float CEILING = 3.6;
  const float NEAREST = 5.0;
  const float FARTHEST = 21.0;

  // Value noise in 3D from one 2D texture: green holds the slice above red.
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = i.xy + vec2(37.0, 239.0) * i.z + f.xy;
    vec2 pair = textureLod(noiseMap, (uv + 0.5) / 256.0, 0.0).rg;
    return mix(pair.x, pair.y, f.z);
  }

  // Round lumps with sharp creases between them, like the head of a cumulus.
  float billow(vec3 p, int octaves) {
    float sum = 0.0;
    float weight = 0.5;
    float total = 0.0;
    for (int i = 0; i < octaves; i++) {
      sum += weight * abs(noise(p) * 2.0 - 1.0);
      total += weight;
      p = p.yzx * 2.07 + vec3(3.7, 1.9, 7.3);
      weight *= 0.55;
    }
    return sum / total;
  }

  // How far a point is inside the smooth body of a heap, negative outside.
  float body(vec3 p) {
    vec2 bend = vec2(noise(vec3(p.xz * 0.6, 21.5)), noise(vec3(p.xz * 0.6, 33.5))) - 0.5;
    vec2 q = p.xz + bend * 1.6;
    float heap = noise(vec3(q * 0.27, 4.5)) * 0.58 + noise(vec3(q * 0.7, 9.5)) * 0.42;
    float height = (p.y - BASE) / (CEILING - BASE);
    float range = length(p.xz);
    float ring = smoothstep(NEAREST, NEAREST + 3.0, range);
    // Heaps narrow towards the top; the square root rounds the shoulders off.
    float inside = heap - 0.485 - 0.41 * pow(max(height, 0.0), 1.1) - (1.0 - ring) * 0.5;
    return min(inside, (p.y - BASE) * 1.2);
  }

  float density(vec3 p, float inside, int octaves) {
    float height = clamp((p.y - BASE) / 1.0, 0.0, 1.0);
    float lumps = billow(p * 1.5, octaves);
    float crisp = mix(5.0, 16.0, height);
    return clamp((inside + (lumps - 0.12) * 0.24) * crisp, 0.0, 1.0);
  }

  float sunTransmittance(vec3 p) {
    float depth = 0.0;
    float stepLength = 0.06;
    for (int i = 0; i < 5; i++) {
      p += sunDirection * stepLength;
      float inside = body(p);
      if (inside > -0.2) depth += density(p, inside, 2) * stepLength;
      stepLength *= 1.7;
    }
    // Two lobes stand in for multiple scattering inside the cloud.
    return exp(-depth * 11.0) * 0.82 + exp(-depth * 1.4) * 0.18;
  }

  void main() {
    float azimuth = vUv.x * 6.2831853;
    float elevation = vUv.y * vUv.y * ${tA.toFixed(2)} + 0.0015;
    vec3 ray = vec3(cos(azimuth) * cos(elevation), sin(elevation), sin(azimuth) * cos(elevation));
    float t = max(BASE / ray.y, NEAREST / cos(elevation));
    float far = min(CEILING / ray.y, FARTHEST);
    vec3 light = vec3(0.0);
    float transmittance = 1.0;
    float forward = 0.9 + 0.7 * pow(max(dot(ray, sunDirection), 0.0), 6.0);
    t += 0.05 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    for (int i = 0; i < 150; i++) {
      if (t > far || transmittance < 0.02) break;
      vec3 p = ray * t;
      float inside = body(p);
      if (inside < -0.22) {
        // Open air: stride ahead, further the more distant the next heap is.
        t += clamp(-inside * 0.9, 0.14, 0.5);
        continue;
      }
      const float STEP = 0.055;
      float d = density(p, inside, 5);
      if (d > 0.01) {
        float absorbed = 1.0 - exp(-d * STEP * 16.0);
        float height = clamp((p.y - BASE) / 1.6, 0.0, 1.0);
        vec3 ambient = mix(vec3(0.13, 0.30, 0.56), vec3(0.24, 0.45, 0.74), height);
        vec3 sun = vec3(1.5, 1.42, 1.3) * forward * sunTransmittance(p);
        // Air between the cloud and the city.
        vec3 color = mix(vec3(0.32, 0.68, 1.0), ambient + sun, exp(-t * 0.04));
        light += transmittance * absorbed * color;
        transmittance *= 1.0 - absorbed;
      }
      t += STEP * (1.0 + float(i) * 0.012);
    }
    gl_FragColor = vec4(light, 1.0 - transmittance);
  }
`,sA=`
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // Pin the dome to the back so the camera's far plane never cuts it.
    gl_Position.z = gl_Position.w * 0.99999;
  }
`,cA=`
  varying vec3 vDirection;
  uniform vec3 sunDirection;
  uniform vec3 hazeColor;
  uniform sampler2D cloudMap;
  uniform float cloudTurn;
  uniform float sunDisc;
  ${e9}

  void main() {
    vec3 direction = normalize(vDirection);
    float up = max(direction.y, 0.0);
    float cosine = max(dot(direction, sunDirection), 0.0);

    vec3 zenith = vec3(0.012, 0.115, 0.50);
    vec3 middle = vec3(0.05, 0.37, 0.93);
    vec3 horizon = hazeTowards(hazeColor, direction, sunDirection);
    vec3 color = mix(middle, zenith, smoothstep(0.12, 0.85, up));
    color = mix(color, horizon, exp(-up * 7.5));

    // Sun: wide pale veil, warm halo and a small hot disc.
    color += vec3(0.62, 0.86, 1.0) * pow(cosine, 6.0) * 0.42;
    color += vec3(1.0, 0.95, 0.84) * (pow(cosine, 40.0) * 0.6 + pow(cosine, 600.0) * 2.4);

    float elevation = asin(clamp(direction.y, 0.0, 1.0));
    if (elevation > 0.0 && elevation < ${tA.toFixed(2)}) {
      vec2 uv = vec2(atan(direction.z, direction.x) / 6.2831853 + cloudTurn, sqrt(elevation / ${tA.toFixed(2)}));
      vec4 cloud = textureLod(cloudMap, uv, 0.0);
      // The bank sinks into the haze towards the horizon.
      float visible = smoothstep(0.012, 0.13, elevation);
      vec3 veil = color + vec3(1.0, 0.93, 0.80) * pow(cosine, 7.0) * 0.3 * cloud.a;
      color = mix(color, veil * (1.0 - cloud.a) + cloud.rgb, visible);
    }
    color += vec3(1.0, 0.95, 0.86) * smoothstep(0.99965, 0.99985, cosine) * 26.0 * sunDisc;
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;function lA(){let e=new Uint8Array(65536),n=1337;for(let t=0;t<e.length;t++)n=Math.imul(n^n>>>15,0x85ebca77)+374761393>>>0,e[t]=n>>>13&255;let r=new Uint8Array(262144);for(let t=0;t<256;t++)for(let n=0;n<256;n++){let i=t*256+n;r[i*4]=e[i],r[i*4+1]=e[(t+239)%256*256+(n+37)%256],r[i*4+3]=255}let i=new dc(r,256,256);return i.wrapS=i.wrapT=t,i.minFilter=i.magFilter=s,i.needsUpdate=!0,i}var uA=class{object;environment;clouds;environmentTarget;material;dome;constructor(e){this.clouds=dA(e),this.material=new cf({vertexShader:sA,fragmentShader:cA,uniforms:{sunDirection:{value:S7},hazeColor:{value:C7},cloudMap:{value:this.clouds.texture},cloudTurn:{value:0},sunDisc:{value:1}},side:1,depthWrite:!1,depthTest:!1,fog:!1}),this.dome=new ws(new Sd(Ek,4),this.material),this.dome.name=`sky`,this.dome.frustumCulled=!1,this.dome.renderOrder=-1e3,this.object=this.dome,this.material.uniforms.sunDisc.value=0,this.environmentTarget=this.renderEnvironment(e),this.material.uniforms.sunDisc.value=1,this.environment=this.environmentTarget.texture}update(e,t){this.dome.position.copy(e),this.material.uniforms.cloudTurn.value=t*eA}dispose(){this.dome.geometry.dispose(),this.material.dispose(),this.clouds.dispose(),this.environmentTarget.dispose()}renderEnvironment(e){let t=new Ci;t.add(this.dome);let n=[],r=new cl(1,1,1),i=[[.3,.46,.6],[.46,.63,.76],[.62,.76,.86]].map(([e,t,n])=>new os({color:new K().setRGB(e,t,n)})),a=new os({color:new K().setRGB(.17,.27,.4)});for(let e=0;e<46;e++){let a=e/46*Math.PI*2,o=Math.sin(e*12.9898)*43758.5453,s=o-Math.floor(o),c=new ws(r,i[e%3]),l=30+s*s*95;c.scale.set(14+s*22,l,14+s*14),c.position.set(Math.cos(a)*230,l/2-30,Math.sin(a)*230),c.rotation.y=-a,n.push(c),t.add(c)}let o=new ws(r,a);o.scale.set(900,1,900),o.position.y=-30,t.add(o);let s=new yh(e),c=s.fromScene(t,.01,.1,Ek*2);s.dispose(),t.remove(this.dome),r.dispose();for(let e of[...i,a])e.dispose();return c}};function dA(e){let n=new lr(nA,rA,{type:_,wrapS:t,depthBuffer:!1}),r=lA(),i=new cf({vertexShader:aA,fragmentShader:oA,uniforms:{sunDirection:{value:S7},noiseMap:{value:r}},depthTest:!1,depthWrite:!1}),a=new ws(new wd(2,2),i);a.frustumCulled=!1;let o=new hp,s=e.getRenderTarget();n.scissorTest=!0;for(let t=0;t<iA;t++){let r=nA/iA;n.scissor.set(t*r,0,r,rA),e.setRenderTarget(n),e.render(a,o)}return e.setRenderTarget(s),a.geometry.dispose(),i.dispose(),r.dispose(),n}var fA=`parapet.best.v1`,pA=class{time=0;started=!1;checkpoint=0;falls=0;topSpeed=0;splits=[];times=[];record=mA();get best(){return this.record?.time??null}reset(){this.time=0,this.started=!1,this.checkpoint=0,this.falls=0,this.topSpeed=0,this.splits=[],this.times=[]}tick(e,t){this.started&&(this.time+=e,this.topSpeed=Math.max(this.topSpeed,t))}reachCheckpoint(e,t){return this.checkpoint=e,this.addSplit(e-1,t)}finish(e){this.addSplit(e-1,`Finish`);let t=this.best,n=t===null||this.time<t;return n&&(this.record={time:this.time,splits:this.times},hA(this.record)),{time:this.time,best:this.best,isNewBest:n,falls:this.falls,topSpeed:this.topSpeed,splits:this.splits}}addSplit(e,t){for(;this.times.length<e;)this.times.push(null);this.times[e]=this.time;let n=this.record?.splits[e]??null,r={name:t,time:this.time,delta:n===null?null:this.time-n};return this.splits.push(r),r}};function mA(){try{let e=JSON.parse(localStorage.getItem(fA)??`null`);return!e||typeof e.time!=`number`||!(e.time>0)||!Array.isArray(e.splits)?null:{time:e.time,splits:e.splits.map(e=>typeof e==`number`?e:null)}}catch{return null}}function hA(e){try{localStorage.setItem(fA,JSON.stringify(e))}catch{}}var gA={sensitivity:1,invertY:!1,cameraMotion:`full`,fov:72,volume:.7,autoSprint:!1,fullscreen:!0,quality:`auto`},_A=`parapet.settings.v1`,vA=(e,t,n)=>Math.min(n,Math.max(t,e));function yA(e){try{localStorage.setItem(_A,JSON.stringify(e))}catch{}}var bA=16,xA=5,SA=11,CA=class{renderer;scene=new Ci;pipeline;sun;sky;city;materials;level;checkpoints=new y9;player;view=EA();eyes;playerBody=new f7;input;stepInput=TA();audio=new e4;hud;menu;settings;run=new pA;listeners=new AbortController;phase=`menu`;accumulator=0;lastFrame=0;elapsed=0;safeY=0;fade=0;falling=!1;hint=null;speedBlur=0;resolution=new v7;appliedQuality=null;entering=!1;frameHandle=0;constructor(e,t,n,r){this.hud=t,this.menu=n,this.settings=r,this.renderer=new Cv({canvas:e,antialias:!1,powerPreference:`high-performance`,stencil:!1}),this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=1,this.renderer.toneMapping=0;let i=new bE;p9(i),this.player=new b4(i,l9),this.eyes=new n3(window.innerWidth/window.innerHeight),this.materials=wk(),this.sky=new uA(this.renderer),this.sun=new t9(4096),this.level=new bk(this.materials),this.city=_E({materials:this.materials,keepOut:s9.filter(e=>e.base===void 0)}),this.scene.fog=E7(),this.scene.environment=this.sky.environment,this.scene.environmentIntensity=T7.environmentIntensity,this.eyes.camera.add(this.playerBody.armsRoot),this.scene.add(this.sky.object,this.sun.object,this.level.object,this.city.object,this.checkpoints.object,this.playerBody.legsRoot,this.eyes.camera),this.pipeline=new b7(this.renderer,this.scene,this.eyes.camera),this.input=new o4(e,{lockChanged:e=>this.onLockChanged(e),lockFailed:()=>this.onLockFailed(),restart:()=>this.restartFromCheckpoint()});let{signal:a}=this.listeners;window.addEventListener(`resize`,()=>this.resize(),{signal:a}),document.addEventListener(`visibilitychange`,()=>{document.hidden&&this.pause()},{signal:a}),window.addEventListener(`beforeunload`,e=>{this.phase===`playing`&&e.preventDefault()},{signal:a}),this.applySettings(),this.resetRun(),this.showMainMenu(),this.renderer.compile(this.scene,this.eyes.camera),this.frameHandle=requestAnimationFrame(this.frame)}dispose(){cancelAnimationFrame(this.frameHandle),this.listeners.abort(),this.input.dispose(),this.audio.dispose(),this.level.dispose(),this.city.dispose(),this.checkpoints.dispose(),this.playerBody.dispose(),this.sky.dispose(),this.sun.dispose(),this.pipeline.dispose(),Tk(this.materials),this.renderer.dispose()}start(){this.resetRun(),this.enterPlay()}resume(){this.enterPlay()}restartRun(){this.start()}restartCheckpoint(){this.restartFromCheckpoint(),this.enterPlay()}quit(){this.showMainMenu()}settingsChanged(e){Object.assign(this.settings,e),yA(this.settings),this.applySettings(),!this.settings.fullscreen&&document.fullscreenElement&&document.exitFullscreen().catch(()=>{})}uiSound(e){e===`click`&&this.audio.unlock(),this.audio.ui(e)}async enterPlay(){this.entering=!0,this.audio.unlock(),this.menu.setMessage(null),this.settings.fullscreen&&await wA(),this.entering&&(this.input.locked?this.onLockChanged(!0):await this.input.lock())}onLockChanged(e){e?this.entering?(this.entering=!1,this.menu.setMessage(null),this.phase=`playing`,this.playerBody.setVisible(!0),this.input.clearPresses(),this.input.enabled=!0,this.accumulator=0,this.menu.show(`none`),this.hud.setVisible(!0),this.audio.setPaused(!1)):this.input.unlock():this.pause()}onLockFailed(){this.entering&&(this.entering=!1,this.phase===`menu`?this.menu.setMessage(`The browser did not release the mouse yet. Press Start again.`):(this.phase!==`finished`&&this.menu.show(`pause`),this.menu.setMessage(`The browser needs a moment after Esc. Press Resume again.`)))}pause(){this.phase===`playing`&&(this.phase=`paused`,this.input.enabled=!1,this.input.release(),this.input.unlock(),this.audio.setPaused(!0),this.hud.setVisible(!1),this.menu.show(`pause`))}showMainMenu(){this.phase=`menu`,this.entering=!1,this.menu.setMessage(null),this.input.enabled=!1,this.input.unlock(),this.audio.setPaused(!0),this.hud.setVisible(!1),this.playerBody.setVisible(!1),this.menu.setBest(this.run.best),this.menu.show(`main`)}finish(){this.phase=`finished`,this.input.enabled=!1,this.input.release(),this.input.unlock(),this.audio.finish(),this.hud.setVisible(!1),this.menu.showFinish(this.run.finish(this.checkpoints.list.length))}resetRun(){this.run.reset(),this.checkpoints.showProgress(0),this.hud.reset(),this.hint=null,this.placeAtCheckpoint()}restartFromCheckpoint(){this.run.checkpoint===0?this.resetRun():(this.placeAtCheckpoint(),this.fade=Math.max(this.fade,.6),this.audio.respawn())}placeAtCheckpoint(){let{x:e,y:t,z:n,yaw:r}=this.checkpoints.list[this.run.checkpoint];this.player.respawn(e,t,n,r),this.input.setView(r,0),this.input.clearPresses(),this.player.writeView(this.view,1),this.eyes.reset(this.view),this.accumulator=0,this.safeY=t,this.falling=!1,this.speedBlur=0}frame=e=>{this.frameHandle=requestAnimationFrame(this.frame);let t=Math.min(.25,Math.max(0,(e-this.lastFrame)/1e3));this.lastFrame=e,this.update(t),this.pipeline.render(),this.adaptResolution(t)};update(e){this.elapsed+=this.phase===`paused`?0:e,this.phase===`menu`?this.updateMenuCamera():this.phase!==`paused`&&(this.simulate(e),this.updatePresentation(e));let{camera:t}=this.eyes;this.sky.update(t.position,this.elapsed),this.level.update(this.elapsed),this.city.update(e,this.elapsed),this.sun.follow(t.position,t.rotation.y)}simulate(e){for(this.accumulator=Math.min(this.accumulator+e,bA*X.step);this.accumulator>=X.step;)this.accumulator-=X.step,this.step(X.step)}step(e){if(this.phase===`playing`&&!this.run.started&&this.input.wantsToMove&&(this.run.started=!0),this.input.sample(this.stepInput),this.player.step(e,this.stepInput),this.player.drainEvents(this.onPlayerEvent),this.phase!==`playing`)return;let{body:t,mode:n}=this.player;this.run.tick(e,t.speed),(t.grounded||n===`zipline`||n===`wallrun`)&&(this.safeY=t.y,this.falling=!1),this.checkProgress(),this.checkFall()}checkProgress(){let{body:e}=this.player;if(this.checkpoints.crossedFinish(e.x,e.y,e.z)){this.finish();return}let t=this.checkpoints.reached(this.run.checkpoint,e.x,e.y,e.z);if(t===null)return;let{name:n}=this.checkpoints.list[t],r=this.run.reachCheckpoint(t,n);this.checkpoints.showProgress(t),this.hud.notifyCheckpoint(n,r.time,r.delta),this.audio.checkpoint()}checkFall(){let e=this.safeY-this.player.body.y;!this.falling&&e>xA&&this.player.mode===`air`&&(this.falling=this.player.body.world.groundAt(this.player.body.x,this.player.body.z,1,this.safeY-20,this.player.body.y)===null,this.falling&&this.audio.fall()),e<SA||(this.run.falls++,this.placeAtCheckpoint(),this.fade=1,this.audio.respawn())}onPlayerEvent=e=>{this.eyes.onEvent(e),this.playerBody.onEvent(e),this.audio.handle(e)};updatePresentation(e){let{view:t,eyes:n}=this;this.player.writeView(t,this.accumulator/X.step),t.yaw=this.input.yaw,t.pitch=this.input.pitch,n.update(e,t),this.playerBody.legsRoot.position.set(t.x,t.y,t.z),this.playerBody.legsRoot.rotation.y=t.yaw,this.playerBody.update(e,t,n.reducedMotion),this.audio.update(e,t);let r=Math.min(1,Math.max(0,(t.speed-8.2)/6));this.speedBlur+=((n.reducedMotion?0:r)-this.speedBlur)*(1-Math.exp(-5*e)),this.pipeline.speedBlur=this.speedBlur,this.fade=this.falling?Math.min(1,this.fade+e*2.6):Math.max(0,this.fade-e*2.8),this.hud.setFade(this.fade),this.phase===`playing`&&(this.hud.update({time:this.run.time,speed:t.speed,maxSpeed:X.slideMaxBoosted,progress:this.run.checkpoint/this.checkpoints.list.length,checkpoint:this.run.checkpoint,checkpointCount:this.checkpoints.list.length-1}),this.hud.setPrompt(this.player.availableAction()),this.updateHint())}updateHint(){let{x:e,y:t,z:n}=this.view,r=this.view.mode===`zipline`?null:f9.find(r=>e>r.minX&&e<r.maxX&&n>r.minZ&&n<r.maxZ&&t>this.safeY-3)??null;r!==this.hint&&(this.hint=r,this.hud.setHint(r))}updateMenuCamera(){let{camera:e}=this.eyes,t=this.settings.cameraMotion===`reduced`?0:this.elapsed*.11;e.position.set(-6.5+Math.sin(t)*1.6,4.4+Math.sin(t*.7)*.3,-3+Math.cos(t)*1.2),e.rotation.set(-.13,-.3+Math.sin(t*.8)*.05,0),e.fov=58,e.updateProjectionMatrix(),this.pipeline.speedBlur=0,this.hud.setFade(0)}applySettings(){let{settings:e}=this;if(this.input.sensitivity=e.sensitivity,this.input.invertY=e.invertY,this.input.autoSprint=e.autoSprint,this.eyes.baseFov=e.fov,this.eyes.reducedMotion=e.cameraMotion===`reduced`,this.audio.setVolume(e.volume),e.quality===this.appliedQuality)return;this.appliedQuality=e.quality;let t=e.quality===`low`;this.sun.setShadowMapSize(t?2048:4096),this.pipeline.configure({samples:t?2:4,glow:!t}),this.resolution.reset(),this.resize()}resize(){let{innerWidth:e,innerHeight:t}=window,n=this.settings.quality===`low`?1:this.settings.quality===`high`?2:1.5;this.renderer.setPixelRatio(Math.min(window.devicePixelRatio,n)*this.resolution.scale),this.renderer.setSize(e,t,!1),this.eyes.camera.aspect=e/t,this.eyes.camera.updateProjectionMatrix(),this.pipeline.resize()}adaptResolution(e){this.settings.quality===`auto`&&this.phase===`playing`&&this.resolution.update(e)&&this.resize()}};async function wA(){if(!document.fullscreenElement)try{await document.documentElement.requestFullscreen({navigationUI:`hide`});let{keyboard:e}=navigator;await e?.lock([`KeyW`,`KeyA`,`KeyS`,`KeyD`,`KeyC`,`KeyE`,`KeyR`,`ControlLeft`,`ControlRight`])}catch{}}function TA(){return{forward:0,strafe:0,sprint:!1,jumpHeld:!1,jumpPressed:!1,slideHeld:!1,slidePressed:!1,actionPressed:!1,yaw:0,pitch:0}}function EA(){return{mode:`ground`,modeTime:0,actionProgress:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,speed:0,strafeSpeed:0,yaw:0,pitch:0,grounded:!0,crouched:!1,strideDistance:0,wallSide:0,height:X.standHeight}}function $(e,t=``,...n){let r=document.createElement(e);return t&&(r.className=t),r.append(...n),r}function ej(e,t,n){let r=document.createElementNS(`http://www.w3.org/2000/svg`,`svg`);return r.setAttribute(`viewBox`,e),r.setAttribute(`class`,t),r.setAttribute(`aria-hidden`,`true`),r.innerHTML=n,r}function tj(e){return $(`span`,`keys`,...e.map(e=>$(`kbd`,e.length>1?`key key--wide`:`key`,e)))}var nj=`−`,rj=`–`,ij=e=>e<10?`0${e}`:`${e}`;function aj(e){let t=Number.isFinite(e)?Math.max(0,Math.floor(e*100+1e-6)):0;return`${Math.floor(t/6e3)}:${ij(Math.floor(t/100)%60)}.${ij(t%100)}`}function oj(e){let t=Math.round(Math.abs(e)*100),n=t===0?`±`:e<0?nj:`+`,r=t/100;return n+(r<60?r.toFixed(2):aj(r))}function sj(e){return Number.isFinite(e)?Math.round(Math.max(0,e)*3.6):0}var cj={P:{width:60,path:`M0 0H29a31 31 0 0 1 0 62H24V100H0ZM24 21V41H28a10 10 0 0 0 0-20Z`},A:{width:68,path:`M20 0H48L68 100H43.5L40 82H28L24.5 100H0ZM33 25L29.5 62H38.5L35 25Z`},R:{width:63,path:`M0 0H29a31 31 0 0 1 14 58.66L63 100H37L24 72V100H0ZM24 21V41H28a10 10 0 0 0 0-20Z`},E:{width:49,path:`M0 0H49V21H24V39H45V60H24V79H49V100H0Z`},T:{width:59,path:`M0 0H59V21H42V100H18V21H0Z`}},lj=[[`P`,-5],[`A`,6],[`R`,1],[`A`,6],[`P`,7],[`E`,6],[`T`,0]];function uj(){let e=0,t=``;for(let[n,r]of lj){let i=cj[n];t+=`<path fill-rule="evenodd" transform="translate(${e} 0)" d="${i.path}"/>`,e+=i.width+r}return ej(`0 0 ${e} 100`,`wordmark`,t)}var dj=(e,t)=>`<circle class="solid" cx="${e}" cy="${t}" r="4.6"/>`,fj=e=>`<path class="limb" d="${e}"/>`,pj=e=>`<path class="line" d="${e}"/>`,mj={move:dj(27,7.5)+fj(`M25 17L23 29`)+fj(`M25 17L31 24L36 22`)+fj(`M25 17L17 22L16 28`)+fj(`M23 29L30 35L30 44`)+fj(`M23 29L20 38L12 42`),look:pj(`M24 5V43M5 24H43M18 11L24 5L30 11M18 37L24 43L30 37M11 18L5 24L11 30M37 18L43 24L37 30`),sprint:dj(34,8)+fj(`M30 16L21 27`)+fj(`M30 16L37 23L44 19`)+fj(`M30 16L20 15L14 21`)+fj(`M21 27L32 31L30 42`)+fj(`M21 27L17 37L6 37`),jump:dj(31,7)+fj(`M27 15L20 25`)+fj(`M27 15L36 18L43 13`)+fj(`M27 15L17 13L11 18`)+fj(`M20 25L31 26L40 31`)+fj(`M20 25L13 32L4 33`)+pj(`M2 44H15M33 44H46`),slide:dj(13,19)+fj(`M14 28L20 37`)+fj(`M14 28L7 37`)+fj(`M20 37L30 30L36 38`)+fj(`M20 38L43 39`)+pj(`M22 10H46M22 17H46M2 45H46`),vault:dj(38,9)+fj(`M32 14L20 15`)+fj(`M32 14L31 26`)+fj(`M20 15L12 22L4 18`)+fj(`M20 15L14 11L5 9`)+pj(`M22 45V32H40V45M2 45H46`),land:dj(25,15)+fj(`M21 23L17 33`)+fj(`M21 23L30 28L37 25`)+fj(`M17 33L28 33L28 42`)+fj(`M17 33L17 42L8 42`)+pj(`M10 2V15M3.5 9L10 15.5L16.5 9M2 46H46`),wall:dj(12,12)+fj(`M17 19L23 29`)+fj(`M17 19L28 18L36 12`)+fj(`M17 19L9 23L7 30`)+fj(`M23 29L31 24L38 27`)+fj(`M23 29L27 38L37 41`)+pj(`M44 2V46`),restart:pj(`M11 14A17 17 0 1 1 7 27M11 4V14H21`),pause:fj(`M17 12V36`)+fj(`M31 12V36`)};function hj(e){return ej(`0 0 48 48`,`figure`,mj[e])}function gj(e,t){return ej(`0 0 64 64`,t,`<path class="glyph-edge" d="${e}"/><path class="glyph-line" d="${e}"/>`)}var _j={vault:`M18 22L32 9L46 22M18 56V44H46V56`,climb:`M8 16V5H56V16M20 24L32 13L44 24`,wall:`M10 12V52M54 12V52`,zip:`M4 6L60 18M32 12V22M23 22H41`},vj=3.2,yj=e=>Math.min(1,Math.max(0,e)),bj=class{fade=$(`div`,`hud-fade`);hud=$(`div`,`hud`);clock=new xj;checkpoint=$(`span`,`timing__checkpoint`);progress=$(`span`,`timing__progress`);speedValue=$(`span`,`speed__value`,`0`);speedBar=$(`span`,`speed__fill`);crosshair=$(`div`,`crosshair`,$(`span`,`crosshair__dot`));notice=$(`div`,`notice`);hint=$(`div`,`hint`);shownCheckpoint=``;shownProgress=-1;shownSpeed=0;shownSpeedFill=-1;shownFade=0;shownHint=``;noticeTimer=0;constructor(e){for(let[e,t]of Object.entries(_j))this.crosshair.append(gj(t,`prompt prompt--${e}`));this.notice.role=`status`,this.hud.append(this.crosshair,$(`div`,`timing`,this.checkpoint,this.clock.element,$(`span`,`timing__track`,this.progress)),$(`div`,`speed`,this.speedValue,$(`span`,`speed__unit`,`km/h`),$(`span`,`speed__bar`,this.speedBar)),this.notice,this.hint),this.hud.hidden=!0,e.append(this.fade,this.hud),this.reset()}setVisible(e){this.hud.hidden=!e}update(e){this.clock.set(e.time);let t=`${e.checkpoint}/${e.checkpointCount}`;t!==this.shownCheckpoint&&(this.shownCheckpoint=t,this.checkpoint.textContent=t);let n=Math.round(yj(e.progress)*400)/400;n!==this.shownProgress&&(this.shownProgress=n,this.progress.style.transform=`scaleX(${n})`);let r=sj(e.speed);r!==this.shownSpeed&&(this.shownSpeed=r,this.speedValue.textContent=String(r));let i=e.maxSpeed>0?Math.round(yj(e.speed/e.maxSpeed)*100)/100:0;i!==this.shownSpeedFill&&(this.shownSpeedFill=i,this.speedBar.style.transform=`scaleX(${i})`)}notifyCheckpoint(e,t,n){let r=[$(`span`,`notice__label`,`Checkpoint`),$(`span`,`notice__name`,e),$(`span`,`notice__time`,aj(t))];n!==null&&r.push($(`span`,n<0?`notice__delta notice__delta--ahead`:`notice__delta`,oj(n))),this.notice.replaceChildren($(`div`,`notice__plate`,...r)),window.clearTimeout(this.noticeTimer),this.noticeTimer=window.setTimeout(()=>this.notice.replaceChildren(),vj*1e3)}setHint(e){let t=e?`${e.keys.join(`+`)}|${e.text}`:``;t!==this.shownHint&&(this.shownHint=t,this.hint.replaceChildren(),e&&this.hint.append($(`div`,`hint__plate`,tj(e.keys),$(`span`,``,e.text))))}setPrompt(e){this.crosshair.dataset.prompt!==e&&(this.crosshair.dataset.prompt=e)}setFade(e){let t=Math.round(yj(e)*100)/100;t!==this.shownFade&&(this.shownFade=t,this.fade.style.opacity=String(t))}reset(){window.clearTimeout(this.noticeTimer),this.notice.replaceChildren(),this.setHint(null),this.setPrompt(`none`),this.setFade(0),this.clock.set(0)}},xj=class{element=$(`span`,`clock`);cells=[];shown=``;set(e){let t=aj(e);if(t!==this.shown){t.length!==this.shown.length&&this.rebuild(t);for(let e=0;e<t.length;e++)t[e]!==this.shown[e]&&(this.cells[e].data=t[e]);this.shown=t}}rebuild(e){this.shown=``,this.cells=[...e].map(()=>document.createTextNode(``));let t=e=>e===`:`||e===`.`;this.element.replaceChildren(...this.cells.map((n,r)=>$(`span`,t(e[r])?`clock__mark`:`clock__digit`,n)))}},Sj=[{value:!1,label:`Off`},{value:!0,label:`On`}],Cj={sensitivity:{kind:`slider`,key:`sensitivity`,label:`Mouse sensitivity`,min:.2,max:3,step:.05,format:e=>e.toFixed(2)},cameraMotion:{kind:`choice`,key:`cameraMotion`,label:`Camera motion`,note:`Reduced turns off head bob, tilt and speed effects`,options:[{value:`full`,label:`Full`},{value:`reduced`,label:`Reduced`}]},invertY:{kind:`choice`,key:`invertY`,label:`Invert vertical look`,options:Sj},fov:{kind:`slider`,key:`fov`,label:`Field of view`,min:55,max:90,step:1,format:e=>`${Math.round(e)}°`},autoSprint:{kind:`choice`,key:`autoSprint`,label:`Always sprint`,note:`Shift slows you to a jog instead`,options:Sj},volume:{kind:`slider`,key:`volume`,label:`Volume`,min:0,max:1,step:.05,format:e=>`${Math.round(e*100)}%`},fullscreen:{kind:`choice`,key:`fullscreen`,label:`Full screen`,note:`keyboard`in navigator?`Makes Ctrl safe to use for sliding`:`Hides the browser while you play`,options:Sj},quality:{kind:`choice`,key:`quality`,label:`Picture quality`,options:[{value:`auto`,label:`Auto`},{value:`high`,label:`High`},{value:`low`,label:`Low`}]}},wj=Object.keys(Cj),Tj=class{settings;onChange;controls=[];constructor(e,t){this.settings={...e},this.onChange=t}createRows(e,t){return $(`div`,`settings`,...e.map(e=>{let n=Cj[e],r=n.kind===`slider`?this.createSlider(n,t.notes):this.createChoice(n,t.notes);return r.sync(),this.controls.push(r),r.element}))}commit(e){Object.assign(this.settings,e);for(let e of this.controls)e.sync();this.onChange({...this.settings})}createSlider(e,t){let n=$(`input`,`slider`);n.type=`range`,n.min=String(e.min),n.max=String(e.max),n.step=String(e.step);let r=$(`span`,`setting__value`);return n.addEventListener(`input`,()=>this.commit({[e.key]:n.valueAsNumber})),{element:$(`label`,`setting`,Ej(e,t),$(`span`,`setting__slider`,n,r)),sync:()=>{let t=this.settings[e.key],i=e.format(t);n.value=String(t),n.setAttribute(`aria-valuetext`,i),n.style.setProperty(`--filled`,String((t-e.min)/(e.max-e.min))),r.textContent=i}}}createChoice(e,t){let n=`setting-${e.key}-${this.controls.length}`,r=e.options.map(t=>{let r=$(`input`);return r.type=`radio`,r.name=n,r.addEventListener(`change`,()=>this.commit({[e.key]:t.value})),r}),i=$(`span`,`choices`,...e.options.map((e,t)=>$(`label`,`choice`,r[t],$(`span`,``,e.label)))),a=$(`div`,`setting`,Ej(e,t),i);return a.role=`radiogroup`,a.ariaLabel=e.label,{element:a,sync:()=>e.options.forEach((t,n)=>{r[n].checked=this.settings[e.key]===t.value})}}};function Ej(e,t){let n=$(`span`,`setting__label`,e.label);return t&&e.note&&n.append($(`small`,``,e.note)),n}var eM=`keyboard`in navigator,tM=[{figure:`move`,keys:[`W`,`A`,`S`,`D`],action:`Move`},{figure:`look`,keys:[`Mouse`],action:`Look around`},{figure:`sprint`,keys:[`Shift`],action:`Sprint`},{figure:`jump`,keys:[`Space`],action:`Jump`,note:`Hold it to jump higher`},{figure:`wall`,keys:[`Space`],action:`Wall run`,note:`Jump along a wall at speed, press again to leap off`},{figure:`slide`,keys:[`Ctrl`,`C`],action:`Slide`,note:`Press while running`},{figure:`land`,keys:[`C`],action:`Soft landing`,note:`Hold C when landing to keep your speed`},{figure:`vault`,keys:[`E`],action:`Vault, climb, grab`},{figure:`restart`,keys:[`R`],action:`Restart from checkpoint`},{figure:`pause`,keys:[`Esc`],action:`Pause and free the mouse`}],nM={pause:250,finish:700},rM=class{actions;settingsControls;slab=$(`div`,`slab`);message=$(`p`,`message`);views;bestTime=$(`strong`,`best__time`);finishBody=$(`div`,`result`);screen=`none`;panelOpener=null;keysAcceptedAt=0;swallowedKeys=new Set;constructor(e,t,n){this.actions=n,this.settingsControls=new Tj(t,e=>n.settingsChanged(e)),this.views={loading:this.createLoading(),main:this.createMain(),pause:this.createPause(),finish:this.createFinish(),controls:this.createControls(),settings:this.createSettings()},this.slab.append(...Object.values(this.views)),this.slab.inert=!0,this.message.role=`status`,this.message.hidden=!0,e.append(this.slab,this.message),this.setBest(null),this.listenForSounds(),window.addEventListener(`keydown`,this.onKeyDown,!0),window.addEventListener(`keyup`,this.onKeyUp,!0)}get current(){return this.screen}show(e){this.setScreen(e)}showFinish(e){this.finishBody.replaceChildren(...oM(e)),this.setScreen(`finish`)}setBest(e){this.bestTime.textContent=e===null?`Not set yet`:aj(e),this.bestTime.classList.toggle(`best__time--empty`,e===null)}setMessage(e){this.message.hidden=e===null,this.message.textContent=e??``,this.slab.classList.toggle(`slab--halted`,e!==null)}setScreen(e){if(this.screen=e,this.panelOpener=null,this.message.dataset.screen=e,e===`none`){this.slab.contains(document.activeElement)&&document.activeElement.blur(),this.slab.inert=!0,this.slab.classList.remove(`slab--open`);return}let t=e===`pause`||e===`finish`?nM[e]:0;this.keysAcceptedAt=performance.now()+t,this.slab.inert=!1,this.slab.classList.add(`slab--open`),this.showView(e)}showView(e){this.slab.dataset.view=e;for(let[t,n]of Object.entries(this.views))n.hidden=t!==e;this.slab.scrollTop=0,this.focusables()[0]?.focus({preventScroll:!0})}openPanel(e,t){this.panelOpener=t,this.showView(e)}closePanel(){if(this.screen===`none`)return;let e=this.panelOpener;this.panelOpener=null,this.showView(this.screen),e?.focus({preventScroll:!0})}focusables(){let e=this.slab.dataset.view;return[...this.views[e].querySelectorAll(`button, input:not([type=radio]), input:checked`)]}onKeyDown=e=>{if(this.screen!==`none`){if(e.code===`Space`||e.code===`Enter`||e.code===`NumpadEnter`||e.code===`Escape`){if(e.repeat||performance.now()<this.keysAcceptedAt){this.swallowedKeys.add(e.code),e.preventDefault();return}this.swallowedKeys.delete(e.code)}e.code===`Escape`?this.panelOpener&&(e.preventDefault(),this.actions.uiSound(`click`),this.closePanel()):(e.code===`ArrowUp`||e.code===`ArrowDown`)&&this.moveFocus(e)}};moveFocus(e){let t=this.focusables();if(t.length<2)return;e.preventDefault();let n=t.indexOf(document.activeElement),r=e.code===`ArrowDown`?1:-1;t[n<0?0:(n+r+t.length)%t.length].focus()}onKeyUp=e=>{this.swallowedKeys.delete(e.code)&&e.preventDefault()};listenForSounds(){let e=null;this.slab.addEventListener(`pointerover`,t=>{let n=t.target.closest(`button, .choice`);n&&n!==e&&this.actions.uiSound(`hover`),e=n}),this.slab.addEventListener(`click`,e=>{e.target.closest(`button, input[type=radio]`)&&this.actions.uiSound(`click`)},!0)}createLoading(){return $(`section`,`view view--title`,aM(`p`),$(`p`,`loading-note`,`Building the city`))}createMain(){return $(`section`,`view view--title`,aM(`h1`),$(`p`,`lede`,`Cross the city by its rooftops. Red marks the way.`),$(`nav`,`actions`,iM(`Start Game`,()=>this.actions.start(),`primary`),this.createPanelAction(`Controls`,`controls`),this.createPanelAction(`Settings`,`settings`)),this.settingsControls.createRows([`sensitivity`,`cameraMotion`],{notes:!1}),$(`p`,`best`,$(`span`,``,`Best time`),this.bestTime))}createPause(){return $(`section`,`view`,$(`h2`,`heading heading--large`,`Paused`),$(`nav`,`actions`,iM(`Resume`,()=>this.actions.resume(),`primary`),iM(`Restart from checkpoint`,()=>this.actions.restartCheckpoint()),iM(`Restart run`,()=>this.actions.restartRun()),this.createPanelAction(`Controls`,`controls`),this.createPanelAction(`Settings`,`settings`),iM(`Quit to menu`,()=>this.actions.quit())),this.settingsControls.createRows([`sensitivity`,`cameraMotion`],{notes:!1}))}createFinish(){return $(`section`,`view view--finish`,$(`h2`,`finish-heading`,`LEVEL COMPLETE`),this.finishBody,$(`nav`,`actions actions--row`,iM(`Restart`,()=>this.actions.restartRun(),`primary`),iM(`Main menu`,()=>this.actions.quit())))}createControls(){let e=tM.map(({figure:e,keys:t,action:n,note:r})=>{let i=$(`dd`,`control__action`,n);return r&&i.append($(`small`,``,r)),$(`div`,`control`,hj(e),$(`dt`,``,tj(t)),i)});return $(`section`,`view`,this.createPanelHeader(`Controls`),$(`dl`,`controls`,...e),$(`p`,`footnote`,$(`strong`,``,`Ctrl + W closes the tab in most browsers.`),eM?` Slide with C, or play in full screen, where Ctrl is safe.`:` Slide with C to be safe.`))}createSettings(){return $(`section`,`view`,this.createPanelHeader(`Settings`),this.settingsControls.createRows(wj,{notes:!0}))}createPanelHeader(e){let t=$(`button`,`back`,`Back`,tj([`Esc`]));return t.type=`button`,t.addEventListener(`click`,()=>this.closePanel()),$(`header`,`panel-header`,$(`h2`,`heading`,e),t)}createPanelAction(e,t){let n=iM(e,()=>this.openPanel(t,n));return n}};function iM(e,t,n=`plain`){let r=$(`button`,`action action--${n}`,e);return r.type=`button`,r.addEventListener(`click`,t),r}function aM(e){return $(e,`title`,$(`span`,`visually-hidden`,`PARAPET`),uj(),$(`span`,`title__beam`))}function oM(e){var t;let n=$(`p`,`result__time`,aj(e.time));e.isNewBest&&n.append($(`span`,`result__flag`,`New best`));let r=$(`dl`,`facts`,...[[`Best time`,(t=e.best)===null?rj:aj(t)],[`Top speed`,`${sj(e.topSpeed)} km/h`],[`Falls`,String(e.falls)]].map(([e,t])=>$(`div`,``,$(`dt`,``,e),$(`dd`,``,t)))),i=e.splits.map(e=>{var t;return $(`tr`,``,$(`th`,``,e.name),$(`td`,``,aj(e.time)),$(`td`,``,(t=e.delta)===null?$(`span`,`delta`,`–`):$(`span`,t<0?`delta delta--ahead`:`delta`,oj(t))))}),a=$(`table`,`splits`,$(`thead`,``,$(`tr`,``,$(`th`,``,`Split`),$(`th`,``,`Time`),$(`th`,``,`To best`))),$(`tbody`,``,...i));return i.length>0?[n,r,a]:[n,r]}var sM=document.querySelector(`#view`),cM=document.querySelector(`#ui`);if(!sM||!cM)throw Error(`index.html is missing #view or #ui`);var lM,uM=function(){let e={...gA};try{let t=JSON.parse(localStorage.getItem(_A)??`{}`);if(t&&typeof t==`object`)for(let n of Object.keys(e)){let r=t[n];typeof r==typeof e[n]&&Object.assign(e,{[n]:r})}}catch{}return e.sensitivity=vA(e.sensitivity,.2,3),e.fov=vA(e.fov,55,90),e.volume=vA(e.volume,0,1),e.cameraMotion!==`reduced`&&(e.cameraMotion=`full`),e.quality!==`high`&&e.quality!==`low`&&(e.quality=`auto`),e}(),dM=new bj(cM);dM.setVisible(!1);var fM=new rM(cM,uM,{start:()=>lM?.start(),resume:()=>lM?.resume(),restartRun:()=>lM?.restartRun(),restartCheckpoint:()=>lM?.restartCheckpoint(),quit:()=>lM?.quit(),settingsChanged:e=>lM?.settingsChanged(e),uiSound:e=>lM?.uiSound(e)});fM.show(`loading`),setTimeout(()=>{try{lM=new CA(sM,dM,fM,uM)}catch(e){console.error(e),fM.setMessage(`PARAPET needs WebGL 2. Turn on hardware acceleration or try another browser.`)}},60);