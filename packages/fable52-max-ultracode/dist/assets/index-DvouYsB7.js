(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=1e3,t=1001,n=1002,r=1003,i=1004,a=1005,o=1006,s=1007,c=1008,l=1009,u=1010,d=1011,f=1012,p=1013,m=1014,h=1015,g=1016,_=1017,v=1018,y=1020,b=35902,x=35899,S=1021,C=1022,w=1023,T=1026,E=1027,D=1028,O=1029,k=1030,A=1031,ee=1033,j=33776,te=33777,M=33778,ne=33779,N=35840,re=35841,ie=35842,ae=35843,oe=36196,se=37492,ce=37496,le=37488,ue=37489,de=37490,fe=37491,pe=37808,me=37809,he=37810,ge=37811,_e=37812,ve=37813,ye=37814,be=37815,xe=37816,Se=37817,Ce=37818,we=37819,Te=37820,Ee=37821,et=36492,tt=36494,nt=36495,rt=36283,it=36284,at=36285,ot=36286,st=2300,ct=2301,P=2302,lt=2303,ut=2400,dt=2401,F=2402,ft=3200,pt=`srgb`,I=`srgb-linear`,mt=`linear`,ht=`srgb`,gt=7680,_t=35044,vt=2e3;function yt(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function bt(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function xt(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function St(){let e=xt(`canvas`);return e.style.display=`block`,e}var Ct={};function wt(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function Tt(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function L(...e){e=Tt(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function R(...e){e=Tt(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function Et(...e){let t=e.join(` `);t in Ct||(Ct[t]=!0,L(...e))}function en(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var tn={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},nn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},rn=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),an=Math.PI/180,on=180/Math.PI;function sn(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(rn[e&255]+rn[e>>8&255]+rn[e>>16&255]+rn[e>>24&255]+`-`+rn[t&255]+rn[t>>8&255]+`-`+rn[t>>16&15|64]+rn[t>>24&255]+`-`+rn[n&63|128]+rn[n>>8&255]+`-`+rn[n>>16&255]+rn[n>>24&255]+rn[r&255]+rn[r>>8&255]+rn[r>>16&255]+rn[r>>24&255]).toLowerCase()}function z(e,t,n){return Math.max(t,Math.min(n,e))}function cn(e,t){return(e%t+t)%t}function ln(e,t,n){return(1-n)*e+n*t}function un(e){return 2**Math.floor(Math.log2(e))}function dn(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function fn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=dn(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function pn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=dn(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var B=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=z(this.x,e.x,t.x),this.y=z(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=z(this.x,e,t),this.y=z(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(z(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(z(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},mn=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:L(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(z(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},V=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(gn.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(gn.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=z(this.x,e.x,t.x),this.y=z(this.y,e.y,t.y),this.z=z(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=z(this.x,e,t),this.y=z(this.y,e,t),this.z=z(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(z(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return hn.copy(this).projectOnVector(e),this.sub(hn)}reflect(e){return this.sub(hn.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(z(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},hn=new V,gn=new mn,H=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return Et(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(_n.makeScale(e,t)),this}rotate(e){return Et(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(_n.makeRotation(-e)),this}translate(e,t){return Et(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(_n.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},_n=new H,vn=new H().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),yn=new H().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),bn=function(){let e={enabled:!0,workingColorSpace:I,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=xn(e.r),e.g=xn(e.g),e.b=xn(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=Sn(e.r),e.g=Sn(e.g),e.b=Sn(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?mt:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[I]:{primaries:t,whitePoint:r,transfer:mt,toXYZ:vn,fromXYZ:yn,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:pt},outputColorSpaceConfig:{drawingBufferColorSpace:pt}},[pt]:{primaries:t,whitePoint:r,transfer:ht,toXYZ:vn,fromXYZ:yn,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:pt}}}),e}();function xn(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function Sn(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var Cn,wn=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Cn===void 0&&(Cn=xt(`canvas`)),Cn.width=e.width,Cn.height=e.height;let t=Cn.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=Cn}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=xt(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=xn(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(xn(t[e]/255)*255):t[e]=xn(t[e]);return{data:t,width:e.width,height:e.height}}return L(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},Tn=0,En=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Tn++}),this.uuid=sn(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(er(r[t].image)):e.push(er(r[t]))}else e=er(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function er(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?wn.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(L(`Texture: Unable to serialize Texture.`),{})}var tr=0,nr=new V,rr=class r extends nn{constructor(e=r.DEFAULT_IMAGE,n=r.DEFAULT_MAPPING,i=t,a=t,s=o,u=c,d=w,f=l,p=r.DEFAULT_ANISOTROPY,m=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:tr++}),this.uuid=sn(),this.name=``,this.source=new En(e),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=i,this.wrapT=a,this.magFilter=s,this.minFilter=u,this.anisotropy=p,this.format=d,this.internalFormat=null,this.type=f,this.offset=new B(0,0),this.repeat=new B(1,1),this.center=new B(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new H,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=m,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(nr).x}get height(){return this.source.getSize(nr).y}get depth(){return this.source.getSize(nr).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){L(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?L(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(r){if(this.mapping!==300)return r;if(r.applyMatrix3(this.matrix),r.x<0||r.x>1)switch(this.wrapS){case e:r.x-=Math.floor(r.x);break;case t:r.x=r.x<0?0:1;break;case n:Math.abs(Math.floor(r.x)%2)===1?r.x=Math.ceil(r.x)-r.x:r.x-=Math.floor(r.x)}if(r.y<0||r.y>1)switch(this.wrapT){case e:r.y-=Math.floor(r.y);break;case t:r.y=r.y<0?0:1;break;case n:Math.abs(Math.floor(r.y)%2)===1?r.y=Math.ceil(r.y)-r.y:r.y-=Math.floor(r.y)}return this.flipY&&(r.y=1-r.y),r}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};rr.DEFAULT_IMAGE=null,rr.DEFAULT_MAPPING=300,rr.DEFAULT_ANISOTROPY=1;var ir=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=z(e.w,-1,1);this.w=2*Math.acos(t);let n=Math.sqrt(1-t*t);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=z(this.x,e.x,t.x),this.y=z(this.y,e.y,t.y),this.z=z(this.z,e.z,t.z),this.w=z(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=z(this.x,e,t),this.y=z(this.y,e,t),this.z=z(this.z,e,t),this.w=z(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(z(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},ar=class extends nn{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:o,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new ir(0,0,e,t),this.scissorTest=!1,this.viewport=new ir(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new rr({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:o,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++){let i=this.textures[r],a=i.images?i.images[0]:i.image;a.width=e,a.height=t,a.depth=n,i.isData3DTexture!==!0&&(i.isArrayTexture=a.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=n),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new En(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},or=class extends ar{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},sr=class extends rr{constructor(e=null,n=1,i=1,a=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:n,height:i,depth:a},this.magFilter=r,this.minFilter=r,this.wrapR=t,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},cr=class extends rr{constructor(e=null,n=1,i=1,a=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:n,height:i,depth:a},this.magFilter=r,this.minFilter=r,this.wrapR=t,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},lr=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/ur.setFromMatrixColumn(e,0).length(),i=1/ur.setFromMatrixColumn(e,1).length(),a=1/ur.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(fr,e,pr)}lookAt(e,t,n){let r=this.elements;return gr.subVectors(e,t),gr.lengthSq()===0&&(gr.z=1),gr.normalize(),mr.crossVectors(n,gr),mr.lengthSq()===0&&(Math.abs(n.z)===1?gr.x+=1e-4:gr.z+=1e-4,gr.normalize(),mr.crossVectors(n,gr)),mr.normalize(),hr.crossVectors(gr,mr),r[0]=mr.x,r[4]=hr.x,r[8]=gr.x,r[1]=mr.y,r[5]=hr.y,r[9]=gr.y,r[2]=mr.z,r[6]=hr.z,r[10]=gr.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],ee=r[10],j=r[14],te=r[3],M=r[7],ne=r[11],N=r[15];return i[0]=a*x+o*T+s*k+c*te,i[4]=a*S+o*E+s*A+c*M,i[8]=a*C+o*D+s*ee+c*ne,i[12]=a*w+o*O+s*j+c*N,i[1]=l*x+u*T+d*k+f*te,i[5]=l*S+u*E+d*A+f*M,i[9]=l*C+u*D+d*ee+f*ne,i[13]=l*w+u*O+d*j+f*N,i[2]=p*x+m*T+h*k+g*te,i[6]=p*S+m*E+h*A+g*M,i[10]=p*C+m*D+h*ee+g*ne,i[14]=p*w+m*O+h*j+g*N,i[3]=_*x+v*T+y*k+b*te,i[7]=_*S+v*E+y*A+b*M,i[11]=_*C+v*D+y*ee+b*ne,i[15]=_*w+v*O+y*j+b*N,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=ur.set(r[0],r[1],r[2]).length(),o=ur.set(r[4],r[5],r[6]).length(),s=ur.set(r[8],r[9],r[10]).length();i<0&&(a=-a),dr.copy(this);let c=1/a,l=1/o,u=1/s;return dr.elements[0]*=c,dr.elements[1]*=c,dr.elements[2]*=c,dr.elements[4]*=l,dr.elements[5]*=l,dr.elements[6]*=l,dr.elements[8]*=u,dr.elements[9]*=u,dr.elements[10]*=u,t.setFromRotationMatrix(dr),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=vt,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=vt,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},ur=new V,dr=new lr,fr=new V(0,0,0),pr=new V(1,1,1),mr=new V,hr=new V,gr=new V,_r=new lr,vr=new mn,yr=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(z(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-z(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(z(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-z(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(z(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-z(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:L(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return _r.makeRotationFromQuaternion(e),this.setFromRotationMatrix(_r,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return vr.setFromEuler(this),this.setFromQuaternion(vr,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};yr.DEFAULT_ORDER=`XYZ`;var br=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},xr=0,Sr=new V,Cr=new mn,wr=new lr,Tr=new V,Er=new V,ei=new V,ti=new mn,ni=new V(1,0,0),ri=new V(0,1,0),ii=new V(0,0,1),ai={type:`added`},oi={type:`removed`},si={type:`childadded`,child:null},ci={type:`childremoved`,child:null},li=!0,ui=!0,di=class e extends nn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:xr++}),this.uuid=sn(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new V,n=new yr,r=new mn,i=new V(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new lr},normalMatrix:{value:new H}}),this.matrix=new lr,this.matrixWorld=new lr,this.matrixAutoUpdate=li,this.matrixWorldAutoUpdate=ui,this.matrixWorldNeedsUpdate=!1,this.layers=new br,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Cr.setFromAxisAngle(e,t),this.quaternion.multiply(Cr),this}rotateOnWorldAxis(e,t){return Cr.setFromAxisAngle(e,t),this.quaternion.premultiply(Cr),this}rotateX(e){return this.rotateOnAxis(ni,e)}rotateY(e){return this.rotateOnAxis(ri,e)}rotateZ(e){return this.rotateOnAxis(ii,e)}translateOnAxis(e,t){return Sr.copy(e).applyQuaternion(this.quaternion),this.position.add(Sr.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ni,e)}translateY(e){return this.translateOnAxis(ri,e)}translateZ(e){return this.translateOnAxis(ii,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(wr.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Tr.copy(e):Tr.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),Er.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?wr.lookAt(Er,Tr,this.up):wr.lookAt(Tr,Er,this.up),this.quaternion.setFromRotationMatrix(wr),r&&(wr.extractRotation(r.matrixWorld),Cr.setFromRotationMatrix(wr),this.quaternion.premultiply(Cr.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(R(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(ai),si.child=e,this.dispatchEvent(si),si.child=null):R(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(oi),ci.child=e,this.dispatchEvent(ci),ci.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),wr.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),wr.multiply(e.parent.matrixWorld)),e.applyMatrix4(wr),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(ai),si.child=e,this.dispatchEvent(si),si.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Er,e,ei),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Er,ti,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}return n}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return Et(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),li}static set DEFAULT_MATRIX_AUTO_UPDATE(e){Et(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),li=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return Et(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),ui}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){Et(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),ui=e}};di.DEFAULT_UP=new V(0,1,0);var fi=class extends di{constructor(){super(),this.isGroup=!0,this.type=`Group`}},pi={type:`move`},mi=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new fi,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new fi,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new V,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new V),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new fi,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new V,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new V,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(pi)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new fi;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},hi={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},gi={h:0,s:0,l:0},_i={h:0,s:0,l:0};function vi(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var U=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=pt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,bn.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=bn.workingColorSpace){return this.r=e,this.g=t,this.b=n,bn.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=bn.workingColorSpace){if(e=cn(e,1),t=z(t,0,1),n=z(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=vi(i,r,e+1/3),this.g=vi(i,r,e),this.b=vi(i,r,e-1/3)}return bn.colorSpaceToWorking(this,r),this}setStyle(e,t=pt){function n(t){t!==void 0&&parseFloat(t)<1&&L(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:L(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);L(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=pt){let n=hi[e.toLowerCase()];return n===void 0?L(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=xn(e.r),this.g=xn(e.g),this.b=xn(e.b),this}copyLinearToSRGB(e){return this.r=Sn(e.r),this.g=Sn(e.g),this.b=Sn(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=pt){return bn.workingToColorSpace(yi.copy(this),e),Math.round(z(yi.r*255,0,255))*65536+Math.round(z(yi.g*255,0,255))*256+Math.round(z(yi.b*255,0,255))}getHexString(e=pt){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=bn.workingColorSpace){bn.workingToColorSpace(yi.copy(this),t);let n=yi.r,r=yi.g,i=yi.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=bn.workingColorSpace){return bn.workingToColorSpace(yi.copy(this),t),e.r=yi.r,e.g=yi.g,e.b=yi.b,e}getStyle(e=pt){bn.workingToColorSpace(yi.copy(this),e);let t=yi.r,n=yi.g,r=yi.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(gi),this.setHSL(gi.h+e,gi.s+t,gi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(gi),e.getHSL(_i),gi.s===0&&(gi.h=_i.h),_i.s===0&&(_i.h=gi.h);let n=ln(gi.h,_i.h,t),r=ln(gi.s,_i.s,t),i=ln(gi.l,_i.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},yi=new U;U.NAMES=hi;var bi=class e{constructor(e,t=25e-5){this.isFogExp2=!0,this.name=``,this.color=new U(e),this.density=t}clone(){return new e(this.color,this.density)}toJSON(){return{type:`FogExp2`,name:this.name,color:this.color.getHex(),density:this.density}}},xi=class extends di{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new yr,this.environmentIntensity=1,this.environmentRotation=new yr,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Si=new V,Ci=new V,wi=new V,Ti=new V,Ei=new V,ea=new V,ta=new V,na=new V,ra=new V,ia=new V,aa=new ir,oa=new ir,sa=new ir,ca=class e{constructor(e=new V,t=new V,n=new V){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),Si.subVectors(e,t),r.cross(Si);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){Si.subVectors(r,t),Ci.subVectors(n,t),wi.subVectors(e,t);let a=Si.dot(Si),o=Si.dot(Ci),s=Si.dot(wi),c=Ci.dot(Ci),l=Ci.dot(wi),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,Ti)!==null&&Ti.x>=0&&Ti.y>=0&&Ti.x+Ti.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,Ti)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,Ti.x),s.addScaledVector(a,Ti.y),s.addScaledVector(o,Ti.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return aa.setScalar(0),oa.setScalar(0),sa.setScalar(0),aa.fromBufferAttribute(e,t),oa.fromBufferAttribute(e,n),sa.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(aa,i.x),a.addScaledVector(oa,i.y),a.addScaledVector(sa,i.z),a}static isFrontFacing(e,t,n,r){return Si.subVectors(n,t),Ci.subVectors(e,t),Si.cross(Ci).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Si.subVectors(this.c,this.b),Ci.subVectors(this.a,this.b),Si.cross(Ci).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;Ei.subVectors(r,n),ea.subVectors(i,n),na.subVectors(e,n);let s=Ei.dot(na),c=ea.dot(na);if(s<=0&&c<=0)return t.copy(n);ra.subVectors(e,r);let l=Ei.dot(ra),u=ea.dot(ra);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(Ei,a);ia.subVectors(e,i);let f=Ei.dot(ia),p=ea.dot(ia);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(ea,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return ta.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(ta,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(Ei,a).addScaledVector(ea,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},la=class{constructor(e=new V(1/0,1/0,1/0),t=new V(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(da.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(da.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=da.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,da):da.fromBufferAttribute(r,t),da.applyMatrix4(e.matrixWorld),this.expandByPoint(da);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),fa.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),fa.copy(e.boundingBox)),fa.applyMatrix4(e.matrixWorld),this.union(fa)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return!e.isEmpty()&&(this.clampPoint(e.center,da),da.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(ya),ba.subVectors(this.max,ya),pa.subVectors(e.a,ya),ma.subVectors(e.b,ya),ha.subVectors(e.c,ya),!wa(Ca,pa,ma,ha,ba)))return!1;ga.subVectors(ma,pa),_a.subVectors(ha,ma),va.subVectors(pa,ha);let t=[0,-ga.z,ga.y,0,-_a.z,_a.y,0,-va.z,va.y,ga.z,0,-ga.x,_a.z,0,-_a.x,va.z,0,-va.x,-ga.y,ga.x,0,-_a.y,_a.x,0,-va.y,va.x,0];return wa(t,pa,ma,ha,ba)?(xa.crossVectors(ga,_a),t=[xa.x,xa.y,xa.z],wa(t,pa,ma,ha,ba)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,da).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(da).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(ua[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ua[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ua[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ua[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ua[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ua[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ua[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ua[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ua)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ua=[new V,new V,new V,new V,new V,new V,new V,new V],da=new V,fa=new la,pa=new V,ma=new V,ha=new V,ga=new V,_a=new V,va=new V,ya=new V,ba=new V,xa=new V,Sa=new V,Ca=[1,0,0,0,1,0,0,0,1];function wa(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){Sa.fromArray(e,a);let o=i.x*Math.abs(Sa.x)+i.y*Math.abs(Sa.y)+i.z*Math.abs(Sa.z),s=t.dot(Sa),c=n.dot(Sa),l=r.dot(Sa);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var Ta=new V,Ea=new B,eo=0,to=class extends nn{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:eo++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=_t,this.updateRanges=[],this.gpuType=h,this.version=0,this._normalizationScale=e===void 0?void 0:dn(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Ea.fromBufferAttribute(this,t),Ea.applyMatrix3(e),this.setXY(t,Ea.x,Ea.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Ta.fromBufferAttribute(this,t),Ta.applyMatrix3(e),this.setXYZ(t,Ta.x,Ta.y,Ta.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Ta.fromBufferAttribute(this,t),Ta.applyMatrix4(e),this.setXYZ(t,Ta.x,Ta.y,Ta.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Ta.fromBufferAttribute(this,t),Ta.applyNormalMatrix(e),this.setXYZ(t,Ta.x,Ta.y,Ta.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Ta.fromBufferAttribute(this,t),Ta.transformDirection(e),this.setXYZ(t,Ta.x,Ta.y,Ta.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?fn(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?pn(e,this.array):Math.round(e*t)}},no=class extends to{constructor(e,t,n){super(new Uint16Array(e),t,n)}},ro=class extends to{constructor(e,t,n){super(new Uint32Array(e),t,n)}},io=class extends to{constructor(e,t,n){super(new Float32Array(e),t,n)}},ao=new la,oo=new V,so=new V,co=class{constructor(e=new V,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?ao.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;oo.subVectors(e,this.center);let t=oo.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(oo,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(so.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(oo.copy(e.center).add(so)),this.expandByPoint(oo.copy(e.center).sub(so))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},lo=0,uo=new lr,fo=new di,po=new V,mo=new la,ho=new la,go=new V,_o=new V,vo=new V,yo=class e extends nn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:lo++}),this.uuid=sn(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(yt(e)?ro:no)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new H().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return uo.makeRotationFromQuaternion(e),this.applyMatrix4(uo),this}rotateX(e){return uo.makeRotationX(e),this.applyMatrix4(uo),this}rotateY(e){return uo.makeRotationY(e),this.applyMatrix4(uo),this}rotateZ(e){return uo.makeRotationZ(e),this.applyMatrix4(uo),this}translate(e,t,n){return uo.makeTranslation(e,t,n),this.applyMatrix4(uo),this}scale(e,t,n){return uo.makeScale(e,t,n),this.applyMatrix4(uo),this}lookAt(e){return fo.lookAt(e),fo.updateMatrix(),this.applyMatrix4(fo.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(po).negate(),this.translate(po.x,po.y,po.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new io(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&L(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new la);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)R(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new V(-1/0,-1/0,-1/0),new V(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];mo.setFromBufferAttribute(n),this.morphTargetsRelative?(_o.addVectors(this.boundingBox.min,mo.min),vo.addVectors(this.boundingBox.max,mo.max),this.boundingBox.expandByPoint(_o),this.boundingBox.expandByPoint(vo)):(this.boundingBox.expandByPoint(mo.min),this.boundingBox.expandByPoint(mo.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&R(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new co);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)R(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new V,1/0);else if(e){let n=this.boundingSphere.center;if(mo.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];ho.setFromBufferAttribute(n),this.morphTargetsRelative?(_o.addVectors(mo.min,ho.min),vo.addVectors(mo.max,ho.max),mo.expandByPoint(_o),mo.expandByPoint(vo)):(mo.expandByPoint(ho.min),mo.expandByPoint(ho.max))}mo.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)go.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(go));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)go.fromBufferAttribute(a,t),o&&(po.fromBufferAttribute(e,t),go.add(po)),r=Math.max(r,n.distanceToSquared(go))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&R(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){R(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new to(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new V,s[e]=new V;let l=new V,u=new V,d=new V,f=new B,p=new B,m=new B,h=new V,g=new V;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=Math.min(e.count,r+i);t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new V,b=new V,x=new V,S=new V;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),y.lengthSq()===0&&(Math.abs(S.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(S,y).normalize()),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new to(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new V,i=new V,a=new V,o=new V,s=new V,c=new V,l=new V,u=new V;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)go.fromBufferAttribute(e,t),go.normalize(),e.setXYZ(t,go.x,go.y,go.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new to(a,r,i)}if(this.index===null)return L(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},bo=new V,xo=new V,So=new H,Co=class{constructor(e=new V(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=bo.subVectors(n,t).cross(xo.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(bo),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||So.getNormalMatrix(e),r=this.coplanarPoint(bo).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},wo=0,To=class extends nn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:wo++}),this.uuid=sn(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new U(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=gt,this.stencilZFail=gt,this.stencilZPass=gt,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){L(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?L(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new U().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new Co().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new B().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new B().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},Eo=new V,es=new V,ts=class extends di{constructor(){super(),this.isLOD=!0,this._currentLevel=0,this._transitionProgress=0,this.type=`LOD`,Object.defineProperties(this,{levels:{enumerable:!0,value:[]}}),this.autoUpdate=!0,this.transition=!1}copy(e){super.copy(e,!1);let t=e.levels;for(let e=0,n=t.length;e<n;e++){let n=t[e];this.addLevel(n.object.clone(),n.distance,n.hysteresis)}return this.autoUpdate=e.autoUpdate,this.transition=e.transition,this}addLevel(e,t=0,n=0){t=Math.abs(t);let r=this.levels,i=0;for(;i<r.length&&!(t<r[i].distance);i++);return r.splice(i,0,{distance:t,hysteresis:n,object:e}),this.add(e),this}removeLevel(e){let t=this.levels;for(let n=0;n<t.length;n++)if(t[n].distance===e){let e=t.splice(n,1);return this.remove(e[0].object),!0}return!1}getCurrentLevel(){return this._currentLevel}getTransitionProgress(){return this._transitionProgress}getObjectForDistance(e){let t=this.levels;if(t.length>0){let n,r;for(n=1,r=t.length;n<r;n++){let r=t[n].distance;if(t[n].object.visible&&this.transition===!1&&(r-=r*t[n].hysteresis),e<r)break}return t[n-1].object}return null}raycast(e,t){if(this.levels.length>0){Eo.setFromMatrixPosition(this.matrixWorld);let n=e.ray.origin.distanceTo(Eo);this.getObjectForDistance(n).raycast(e,t)}}update(e){let t=this.levels;if(t.length>1){Eo.setFromMatrixPosition(e.matrixWorld),es.setFromMatrixPosition(this.matrixWorld);let n=Eo.distanceTo(es)/e.zoom,r,i;for(t[0].object.visible=!0,r=1,i=t.length;r<i;r++){let e=t[r].distance;if(t[r].object.visible&&this.transition===!1&&(e-=e*t[r].hysteresis),n>=e)t[r-1].object.visible=!1,t[r].object.visible=!0;else break}if(this._currentLevel=r-1,this._transitionProgress=0,this.transition===!0&&r<i&&t[r].hysteresis>0){let e=t[r].distance,i=e*(1-Math.min(t[r].hysteresis,1));n>i&&(t[r].object.visible=!0,this._transitionProgress=(n-i)/(e-i),r++)}for(;r<i;r++)t[r].object.visible=!1}}toJSON(e){let t=super.toJSON(e);t.object.autoUpdate=this.autoUpdate,t.object.transition=this.transition,t.object.levels=[];let n=this.levels;for(let e=0,r=n.length;e<r;e++){let r=n[e];t.object.levels.push({object:r.object.uuid,distance:r.distance,hysteresis:r.hysteresis})}return t}},ns=new V,rs=new V,is=new V,as=new V,os=class{constructor(e=new V,t=new V(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ns)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ns.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ns.copy(this.origin).addScaledVector(this.direction,t),ns.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){rs.copy(e).add(t).multiplyScalar(.5),is.copy(t).sub(e).normalize(),as.copy(this.origin).sub(rs);let i=e.distanceTo(t)*.5,a=-this.direction.dot(is),o=as.dot(this.direction),s=-as.dot(is),c=as.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(rs).addScaledVector(is,d),f}intersectSphere(e,t){if(e.radius<0)return null;ns.subVectors(e.center,this.origin);let n=ns.dot(this.direction),r=ns.dot(ns)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,ns)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,ee,j,te;if(y>=b&&y>=x?(w=s,D=u,A=p,te=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,ee=_,j=v):(S=l,C=c,T=f,E=d,O=h,k=m,ee=v,j=_)):b>=x?(w=c,D=d,A=m,te=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,ee=v,j=g):(S=s,C=l,T=u,E=f,O=p,k=h,ee=g,j=v)):(w=l,D=f,A=h,te=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,ee=g,j=_):(S=c,C=s,T=d,E=u,O=m,k=p,ee=_,j=g)),w===0)return null;let M=S/w,ne=C/w,N=1/w,re=T-M*D,ie=E-ne*D,ae=O-M*A,oe=k-ne*A,se=ee-M*te,ce=j-ne*te,le=se*oe-ce*ae,ue=re*ce-ie*se,de=ae*ie-oe*re;if(r){if(le<0||ue<0||de<0)return null}else if((le<0||ue<0||de<0)&&(le>0||ue>0||de>0))return null;let fe=le+ue+de;if(fe===0)return null;let pe=N*(le*D+ue*A+de*te);return(fe>0?pe<0:pe>0)?null:this.at(pe/fe,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ss=class extends To{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new U(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new yr,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},cs=new lr,ls=new os,us=new co,ds=new V,fs=new V,ps=new V,ms=new V,hs=new V,gs=new V,_s=new V,vs=new B,ys=new B,bs=new B,xs=new ir,Ss=new ir,Cs=new V,ws=new V,Ts=class extends di{constructor(e=new yo,t=new ss){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){return this.getVertexAttribute(`position`,e,t)}getVertexAttribute(e,t,n){let r=this.geometry,i=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;n.fromBufferAttribute(i,t);let s=this.morphTargetInfluences;if(a&&s){Ss.setScalar(0);for(let e=0,r=a.length;e<r;e++){let r=s[e];r!==0&&(xs.fromBufferAttribute(a[e],t),o?Ss.addScaledVector(xs,r):Ss.addScaledVector(xs.sub(n),r))}n.add(Ss)}return n}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),us.copy(n.boundingSphere),us.applyMatrix4(i),ls.copy(e.ray).recast(e.near),us.containsPoint(ls.origin)===!1&&(ls.intersectSphere(us,ds)===null||ls.origin.distanceToSquared(ds)>(e.far-e.near)**2)||(cs.copy(i).invert(),ls.copy(e.ray).applyMatrix4(cs),(n.boundingBox===null||ls.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,ls)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=ec(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=ec(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=ec(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=ec(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function Es(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;ws.copy(s),ws.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(ws);return c<n.near||c>n.far?null:{distance:c,point:ws.clone(),object:e}}function ec(e,t,n,r,i,a,o,s,c,l){e.getVertexAttribute(`position`,s,fs),e.getVertexAttribute(`position`,c,ps),e.getVertexAttribute(`position`,l,ms);let u=Es(e,t,n,r,fs,ps,ms,Cs);if(u){let t=new V;ca.getBarycoord(Cs,fs,ps,ms,t),i&&(e.getVertexAttribute(`uv`,s,vs),e.getVertexAttribute(`uv`,c,ys),e.getVertexAttribute(`uv`,l,bs),u.uv=new B().addScaledVector(vs,t.x).addScaledVector(ys,t.y).addScaledVector(bs,t.z)),a&&(e.getVertexAttribute(`uv1`,s,vs),e.getVertexAttribute(`uv1`,c,ys),e.getVertexAttribute(`uv1`,l,bs),u.uv1=new B().addScaledVector(vs,t.x).addScaledVector(ys,t.y).addScaledVector(bs,t.z)),o&&(e.getVertexAttribute(`normal`,s,hs),e.getVertexAttribute(`normal`,c,gs),e.getVertexAttribute(`normal`,l,_s),u.normal=new V().addScaledVector(hs,t.x).addScaledVector(gs,t.y).addScaledVector(_s,t.z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let n={a:s,b:c,c:l,normal:new V,materialIndex:0};ca.getNormal(fs,ps,ms,n.normal),u.face=n,u.barycoord=t}return u}var tc=class extends rr{constructor(e=null,t=1,n=1,i,a,o,s,c,l=r,u=r,d,f){super(null,o,s,c,l,u,i,a,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},nc=class extends to{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},rc=new lr,ic=new lr,ac=[],oc=new la,sc=new lr,cc=new Ts,lc=new co,uc=class extends Ts{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new nc(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,sc)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new la),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,rc),oc.copy(e.boundingBox).applyMatrix4(rc),this.boundingBox.union(oc)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new co),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,rc),lc.copy(e.boundingSphere).applyMatrix4(rc),this.boundingSphere.union(lc)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(cc.geometry=this.geometry,cc.material=this.material,cc.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),lc.copy(this.boundingSphere),lc.applyMatrix4(n),e.ray.intersectsSphere(lc)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,rc),ic.multiplyMatrices(n,rc),cc.matrixWorld=ic,cc.raycast(e,ac);for(let e=0,n=ac.length;e<n;e++){let n=ac[e];n.instanceId=i,n.object=this,t.push(n)}ac.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new nc(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new tc(new Float32Array(r*this.count),r,this.count,D,h));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},dc=new co,fc=new B(.5,.5),pc=new V,mc=class{constructor(e=new Co,t=new Co,n=new Co,r=new Co,i=new Co,a=new Co){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=vt,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),dc.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),dc.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(dc)}intersectsSprite(e){return dc.center.set(0,0,0),dc.radius=.7071067811865476+fc.distanceTo(e.center),dc.applyMatrix4(e.matrixWorld),this.intersectsSphere(dc)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(pc.x=r.normal.x>0?e.max.x:e.min.x,pc.y=r.normal.y>0?e.max.y:e.min.y,pc.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(pc)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},hc=new lr,gc=class e{constructor(){this.coordinateSystem=vt,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];hc.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new mc),n[e].setFromProjectionMatrix(hc,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new mc),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},_c=class extends rr{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},vc=class extends rr{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},yc=class extends rr{constructor(e,t,n=m,i,a,o,s=r,c=r,l,u=T,d=1){if(u!==1026&&u!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:d},i,a,o,s,c,u,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new En(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},bc=class extends yc{constructor(e,t=m,n=301,i,a,o=r,s=r,c,l=T){let u={width:e,height:e,depth:1},d=[u,u,u,u,u,u];super(e,e,t,n,i,a,o,s,c,l),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},xc=class extends rr{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Sc=class e extends yo{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new io(c,3)),this.setAttribute(`normal`,new io(l,3)),this.setAttribute(`uv`,new io(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new V;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},Cc=class e extends yo{constructor(e=1,t=1,n=4,r=8,i=1){super(),this.type=`CapsuleGeometry`,this.parameters={radius:e,height:t,capSegments:n,radialSegments:r,heightSegments:i},t=Math.max(0,t),n=Math.max(1,Math.floor(n)),r=Math.max(3,Math.floor(r)),i=Math.max(1,Math.floor(i));let a=[],o=[],s=[],c=[],l=t/2,u=Math.PI/2*e,d=t,f=2*u+d,p=n*2+i,m=r+1,h=new V,g=new V;for(let _=0;_<=p;_++){let v=0,y=0,b=0,x=0;if(_<=n){let t=_/n,r=t*Math.PI/2;y=-l-e*Math.cos(r),b=e*Math.sin(r),x=-e*Math.cos(r),v=t*u}else if(_<=n+i){let r=(_-n)/i;y=-l+r*t,b=e,x=0,v=u+r*d}else{let t=(_-n-i)/n,r=t*Math.PI/2;y=l+e*Math.sin(r),b=e*Math.cos(r),x=e*Math.sin(r),v=u+d+t*u}let S=Math.max(0,Math.min(1,v/f)),C=0;_===0?C=-.5/r:_===p&&(C=.5/r);for(let e=0;e<=r;e++){let t=e/r,n=t*Math.PI*2,i=Math.sin(n),a=Math.cos(n);g.x=-b*a,g.y=y,g.z=b*i,o.push(g.x,g.y,g.z),h.set(-b*a,x,b*i),h.normalize(),s.push(h.x,h.y,h.z),c.push(t+C,S)}if(_>0){let e=(_-1)*m;for(let t=0;t<r;t++){let n=e+t,r=e+t+1,i=_*m+t,o=_*m+t+1;a.push(n,r,i),a.push(r,o,i)}}}this.setIndex(a),this.setAttribute(`position`,new io(o,3)),this.setAttribute(`normal`,new io(s,3)),this.setAttribute(`uv`,new io(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.height,t.capSegments,t.radialSegments,t.heightSegments)}},wc=class e extends yo{constructor(e=1,t=32,n=0,r=Math.PI*2){super(),this.type=`CircleGeometry`,this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:r},t=Math.max(3,t);let i=[],a=[],o=[],s=[],c=new V,l=new B;a.push(0,0,0),o.push(0,0,1),s.push(.5,.5);for(let i=0,u=3;i<=t;i++,u+=3){let d=n+i/t*r;c.x=e*Math.cos(d),c.y=e*Math.sin(d),a.push(c.x,c.y,c.z),o.push(0,0,1),l.x=(a[u]/e+1)/2,l.y=(a[u+1]/e+1)/2,s.push(l.x,l.y)}for(let e=1;e<=t;e++)i.push(e,e+1,0);this.setIndex(i),this.setAttribute(`position`,new io(a,3)),this.setAttribute(`normal`,new io(o,3)),this.setAttribute(`uv`,new io(s,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.segments,t.thetaStart,t.thetaLength)}},Tc=class e extends yo{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new V,_=new V,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new io(u,3)),this.setAttribute(`normal`,new io(d,3)),this.setAttribute(`uv`,new io(f,2));function _(n){let i=p,a=new B,m=new V,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},Ec=class e extends yo{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new io(p,3)),this.setAttribute(`normal`,new io(m,3)),this.setAttribute(`uv`,new io(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},el=class e extends yo{constructor(e=.5,t=1,n=32,r=1,i=0,a=Math.PI*2){super(),this.type=`RingGeometry`,this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:r,thetaStart:i,thetaLength:a},n=Math.max(3,n),r=Math.max(1,r);let o=[],s=[],c=[],l=[],u=e,d=(t-e)/r,f=new V,p=new B;for(let e=0;e<=r;e++){for(let e=0;e<=n;e++){let r=i+e/n*a;f.x=u*Math.cos(r),f.y=u*Math.sin(r),s.push(f.x,f.y,f.z),c.push(0,0,1),p.x=(f.x/t+1)/2,p.y=(f.y/t+1)/2,l.push(p.x,p.y)}u+=d}for(let e=0;e<r;e++){let t=e*(n+1);for(let e=0;e<n;e++){let r=e+t,i=r,a=r+n+1,s=r+n+2,c=r+1;o.push(i,a,c),o.push(a,s,c)}}this.setIndex(o),this.setAttribute(`position`,new io(s,3)),this.setAttribute(`normal`,new io(c,3)),this.setAttribute(`uv`,new io(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}},tl=class e extends yo{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new V,d=new V,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new io(p,3)),this.setAttribute(`normal`,new io(m,3)),this.setAttribute(`uv`,new io(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};function nl(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(il(i))i.isRenderTargetTexture?(L(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(il(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function rl(e){let t={};for(let n=0;n<e.length;n++){let r=nl(e[n]);for(let e in r)t[e]=r[e]}return t}function il(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function al(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function ol(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:bn.workingColorSpace}var sl={clone:nl,merge:rl},cl=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,ll=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ul=class extends To{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=cl,this.fragmentShader=ll,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=nl(e.uniforms),this.uniformsGroups=al(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new U().setHex(r.value);break;case`v2`:this.uniforms[n].value=new B().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new V().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new ir().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new H().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new lr().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},dl=class extends ul{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},fl=class extends To{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type=`MeshLambertMaterial`,this.color=new U(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new U(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new B(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new yr,this.combine=0,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},pl=class extends To{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=ft,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},ml=class extends To{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function hl(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function gl(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var _l=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},vl=class extends _l{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ut,endingEnd:ut}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case dt:i=e,o=2*t-n;break;case F:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case dt:a=e,s=2*n-t;break;case F:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},yl=class extends _l{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},bl=class extends _l{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},xl=class extends _l{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=wl(n,t,g,y,r);i[p]=Sl(x,o,_,b,m)}return i}};function Sl(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function Cl(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function wl(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=Sl(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=Cl(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var Tl=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=hl(t,this.TimeBufferType),this.values=hl(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:hl(e.times,Array),values:hl(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),gl(e.settings)&&(n.settings={inTangents:hl(e.settings.inTangents,Array),outTangents:hl(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new bl(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new yl(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new vl(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new xl(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case st:t=this.InterpolantFactoryMethodDiscrete;break;case ct:t=this.InterpolantFactoryMethodLinear;break;case P:t=this.InterpolantFactoryMethodSmooth;break;case lt:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return L(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return st;case this.InterpolantFactoryMethodLinear:return ct;case this.InterpolantFactoryMethodSmooth:return P;case this.InterpolantFactoryMethodBezier:return lt}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;gl(this.settings)&&(El(this.settings.inTangents,e),El(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;gl(this.settings)&&(eu(this.settings.inTangents,e),eu(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(R(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(R(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){R(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){R(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&bt(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){R(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===P,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,gl(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function El(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function eu(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}Tl.prototype.ValueTypeName=``,Tl.prototype.TimeBufferType=Float32Array,Tl.prototype.ValueBufferType=Float32Array,Tl.prototype.DefaultInterpolation=ct;var tu=class extends Tl{constructor(e,t,n){super(e,t,n)}};tu.prototype.ValueTypeName=`bool`,tu.prototype.ValueBufferType=Array,tu.prototype.DefaultInterpolation=st,tu.prototype.InterpolantFactoryMethodLinear=void 0,tu.prototype.InterpolantFactoryMethodSmooth=void 0;var nu=class extends Tl{constructor(e,t,n,r){super(e,t,n,r)}};nu.prototype.ValueTypeName=`color`;var ru=class extends Tl{constructor(e,t,n,r){super(e,t,n,r)}};ru.prototype.ValueTypeName=`number`;var iu=class extends _l{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)mn.slerpFlat(i,0,a,c-o,a,c,s);return i}},au=class extends Tl{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new iu(this.times,this.values,this.getValueSize(),e)}};au.prototype.ValueTypeName=`quaternion`,au.prototype.InterpolantFactoryMethodSmooth=void 0;var ou=class extends Tl{constructor(e,t,n){super(e,t,n)}};ou.prototype.ValueTypeName=`string`,ou.prototype.ValueBufferType=Array,ou.prototype.DefaultInterpolation=st,ou.prototype.InterpolantFactoryMethodLinear=void 0,ou.prototype.InterpolantFactoryMethodSmooth=void 0;var su=class extends Tl{constructor(e,t,n,r){super(e,t,n,r)}};su.prototype.ValueTypeName=`vector`;var cu=class extends di{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new U(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},lu=class extends cu{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(di.DEFAULT_UP),this.updateMatrix(),this.groundColor=new U(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},uu=new lr,du=new V,fu=new V,pu=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new B(512,512),this.mapType=l,this.map=null,this.mapPass=null,this.matrix=new lr,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new mc,this._frameExtents=new B(1,1),this._viewportCount=1,this._viewports=[new ir(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;du.setFromMatrixPosition(e.matrixWorld),t.position.copy(du),fu.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(fu),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){uu.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(uu,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(uu)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},mu=new V,hu=new mn,gu=new V,_u=class extends di{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new lr,this.projectionMatrix=new lr,this.projectionMatrixInverse=new lr,this.coordinateSystem=vt,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(mu,hu,gu),gu.x===1&&gu.y===1&&gu.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(mu,hu,gu.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){let r=super.updateWorldMatrix(e,t,n);return this.matrixWorld.decompose(mu,hu,gu),gu.x===1&&gu.y===1&&gu.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(mu,hu,gu.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},vu=new V,yu=new B,bu=new B,xu=class extends _u{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=on*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(an*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return on*2*Math.atan(Math.tan(an*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){vu.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(vu.x,vu.y).multiplyScalar(-e/vu.z),vu.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(vu.x,vu.y).multiplyScalar(-e/vu.z)}getViewSize(e,t){return this.getViewBounds(e,yu,bu),t.subVectors(bu,yu)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(an*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},Su=class extends _u{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Cu=class extends pu{constructor(){super(new Su(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},wu=class extends cu{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(di.DEFAULT_UP),this.updateMatrix(),this.target=new di,this.shadow=new Cu}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},Tu=-90,Eu=1,ed=class extends di{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new xu(Tu,Eu,e,t);r.layers=this.layers,this.add(r);let i=new xu(Tu,Eu,e,t);i.layers=this.layers,this.add(i);let a=new xu(Tu,Eu,e,t);a.layers=this.layers,this.add(a);let o=new xu(Tu,Eu,e,t);o.layers=this.layers,this.add(o);let s=new xu(Tu,Eu,e,t);s.layers=this.layers,this.add(s);let c=new xu(Tu,Eu,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},td=class extends xu{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},nd=RegExp(`[\\[\\]\\.:\\/]`,`g`),rd=`[^\\[\\]\\.:\\/]`,id=`((?:WC+[\\/:])*)`.replace(`WC`,rd),ad=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,rd),od=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,rd),sd=RegExp(`^`+id+`([^\\[\\]:\\/]+)?`+ad+od+`$`),cd=[`material`,`materials`,`bones`,`map`],ld=[`__proto__`,`constructor`,`prototype`],ud=class{constructor(e,t,n){let r=n||dd.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},dd=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(nd,``)}static parseTrackName(e){let t=sd.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);cd.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){L(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(ld.includes(r)||ld.includes(n.objectIndex)||ld.includes(i)||ld.includes(a)){R(`PropertyBinding: Can not bind to unsafe property for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){R(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){R(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){R(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){R(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){R(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){R(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){R(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){R(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){R(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){R(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(o[a]===void 0){R(`PropertyBinding: Trying to update property index for track: `+this.path+` but it wasn't found.`,t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};dd.Composite=ud,dd.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},dd.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},dd.prototype.GetterByBindingType=[dd.prototype._getValue_direct,dd.prototype._getValue_array,dd.prototype._getValue_arrayElement,dd.prototype._getValue_toArray],dd.prototype.SetterByBindingTypeAndVersioning=[[dd.prototype._setValue_direct,dd.prototype._setValue_direct_setNeedsUpdate,dd.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[dd.prototype._setValue_array,dd.prototype._setValue_array_setNeedsUpdate,dd.prototype._setValue_array_setMatrixWorldNeedsUpdate],[dd.prototype._setValue_arrayElement,dd.prototype._setValue_arrayElement_setNeedsUpdate,dd.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[dd.prototype._setValue_fromArray,dd.prototype._setValue_fromArray_setNeedsUpdate,dd.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}};function fd(e,t,n,r){let i=pd(r);switch(n){case S:return e*t;case D:case O:return e*t/i.components*i.byteLength;case k:case A:return e*t*2/i.components*i.byteLength;case C:return e*t*3/i.components*i.byteLength;case w:case ee:return e*t*4/i.components*i.byteLength;case j:case te:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case M:case ne:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case re:case ae:return Math.max(e,16)*Math.max(t,8)/4;case N:case ie:return Math.max(e,8)*Math.max(t,8)/2;case oe:case se:case le:case ue:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case ce:case de:case fe:case pe:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case me:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case he:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case ge:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case _e:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case ve:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case ye:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case be:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case xe:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Se:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case Ce:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case we:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Te:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Ee:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case et:case tt:case nt:return Math.ceil(e/4)*Math.ceil(t/4)*16;case rt:case it:return Math.ceil(e/4)*Math.ceil(t/4)*8;case at:case ot:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function pd(e){switch(e){case l:case u:return{byteLength:1,components:1};case f:case d:case g:return{byteLength:2,components:1};case _:case v:return{byteLength:2,components:4};case m:case p:case h:return{byteLength:4,components:1};case b:case x:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`188`}})),typeof window<`u`&&(window.__THREE__?L(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`188`);function md(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function hd(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let a=n.array,o=n.updateRanges;if(e.bindBuffer(r,t),o.length===0)e.bufferSubData(r,0,a);else{o.sort(i);let t=0;for(let e=1;e<o.length;e++){let n=o[t],r=o[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,o[t]=r)}o.length=t+1;for(let t=0,n=o.length;t<n;t++){let n=o[t];e.bufferSubData(r,n.start*a.BYTES_PER_ELEMENT,a,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e,t){return e.start-t.start}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}}}var gd={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
}`},_d=class extends or{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new _c(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new Sc(5,5,5),i=new ul({name:`CubemapFromEquirect`,uniforms:nl(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new Ts(r,i),s=t.minFilter;return t.minFilter===1008&&(t.minFilter=o),new ed(1,10,this).update(e,a),t.minFilter=s,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},vd=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new ed(1,10,null),this._boxMesh=new Ts(new Sc(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let n;return e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=Sd(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=xd(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=e,this.render(t,0,n),t}render(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Sd(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=xd(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function yd(e,t,n){return new _d(e,{minFilter:c,generateMipmaps:t,type:g,colorSpace:I,depthBuffer:n})}function bd(e,t,n){return new ul({name:e,uniforms:t,vertexShader:gd.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function xd(e){return bd(e+`EquirectangularToCubemap`,{envMap:{value:null}},`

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
	`)}function Sd(e){return bd(e+`CubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var Cd=256,wd=256,Td=512,Ed=class{constructor(e){this._cubeMapGenerator=new vd(e,`BackgroundBlur`),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,n=null){let r=t*9-1,i=(r<0?Math.max(r+1,0):2**r)/64,a=Math.min(Math.max(un(6/i),16),Cd),s=Math.min(2*a,wd),c=2/s,l=2/a,u=Math.max(Math.sqrt(Math.max(i*i-l*l/3-c*c/6,0)),.25*l);n!==null&&n.width!==a&&(n.dispose(),n=null),n===null&&(n=yd(a,!1,!1),n.texture.minFilter=o);let d=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=ef());let f=this._blurMaterial.uniforms;return f.envMap.value=d.texture,f.falloff.value=-.5/(u*u),f.level.value=Math.log2(d.width/s),f.sourceSize.value=s,f.radius.value=a>16?Math.ceil(4*u/c):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,n=e.mapping===301||e.mapping===302?t[0].width||t[0].image.width:t.width/8,r=Math.min(Math.max(un(n),wd),Td);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=yd(r,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}};function ef(){return bd(`BackgroundBlur`,{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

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
	`)}var W={common:{diffuse:{value:new U(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new H},alphaMap:{value:null},alphaMapTransform:{value:new H},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new H}},envmap:{envMap:{value:null},envMapRotation:{value:new H},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new H}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new H}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new H},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new H},normalScale:{value:new B(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new H},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new H}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new H}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new H}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new U(0xffffff)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new U(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new H},alphaTest:{value:0},uvTransform:{value:new H}},sprite:{diffuse:{value:new U(0xffffff)},opacity:{value:1},center:{value:new B(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new H},alphaMap:{value:null},alphaMapTransform:{value:new H},alphaTest:{value:0}}},tf={basic:{uniforms:rl([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.fog]),vertexShader:gd.meshbasic_vert,fragmentShader:gd.meshbasic_frag},lambert:{uniforms:rl([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.fog,W.lights,{emissive:{value:new U(0)},envMapIntensity:{value:1}}]),vertexShader:gd.meshlambert_vert,fragmentShader:gd.meshlambert_frag},phong:{uniforms:rl([W.common,W.specularmap,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.fog,W.lights,{emissive:{value:new U(0)},specular:{value:new U(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:gd.meshphong_vert,fragmentShader:gd.meshphong_frag},standard:{uniforms:rl([W.common,W.envmap,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.roughnessmap,W.metalnessmap,W.fog,W.lights,{emissive:{value:new U(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:gd.meshphysical_vert,fragmentShader:gd.meshphysical_frag},toon:{uniforms:rl([W.common,W.aomap,W.lightmap,W.emissivemap,W.bumpmap,W.normalmap,W.displacementmap,W.gradientmap,W.fog,W.lights,{emissive:{value:new U(0)}}]),vertexShader:gd.meshtoon_vert,fragmentShader:gd.meshtoon_frag},matcap:{uniforms:rl([W.common,W.bumpmap,W.normalmap,W.displacementmap,W.fog,{matcap:{value:null}}]),vertexShader:gd.meshmatcap_vert,fragmentShader:gd.meshmatcap_frag},points:{uniforms:rl([W.points,W.fog]),vertexShader:gd.points_vert,fragmentShader:gd.points_frag},dashed:{uniforms:rl([W.common,W.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:gd.linedashed_vert,fragmentShader:gd.linedashed_frag},depth:{uniforms:rl([W.common,W.displacementmap]),vertexShader:gd.depth_vert,fragmentShader:gd.depth_frag},normal:{uniforms:rl([W.common,W.bumpmap,W.normalmap,W.displacementmap,{opacity:{value:1}}]),vertexShader:gd.meshnormal_vert,fragmentShader:gd.meshnormal_frag},sprite:{uniforms:rl([W.sprite,W.fog]),vertexShader:gd.sprite_vert,fragmentShader:gd.sprite_frag},background:{uniforms:{uvTransform:{value:new H},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:gd.background_vert,fragmentShader:gd.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new H}},vertexShader:gd.backgroundCube_vert,fragmentShader:gd.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:gd.cube_vert,fragmentShader:gd.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:gd.equirect_vert,fragmentShader:gd.equirect_frag},distance:{uniforms:rl([W.common,W.displacementmap,{referencePosition:{value:new V},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:gd.distance_vert,fragmentShader:gd.distance_frag},shadow:{uniforms:rl([W.lights,W.fog,{color:{value:new U(0)},opacity:{value:1}}]),vertexShader:gd.shadow_vert,fragmentShader:gd.shadow_frag}};tf.physical={uniforms:rl([tf.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new H},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new H},clearcoatNormalScale:{value:new B(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new H},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new H},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new H},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new H},sheen:{value:0},sheenColor:{value:new U(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new H},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new H},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new H},transmissionSamplerSize:{value:new B},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new H},attenuationDistance:{value:0},attenuationColor:{value:new U(0)},specularColor:{value:new U(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new H},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new H},anisotropyVector:{value:new B},anisotropyMap:{value:null},anisotropyMapTransform:{value:new H}}]),vertexShader:gd.meshphysical_vert,fragmentShader:gd.meshphysical_frag};var nf={r:0,b:0,g:0},rf=new lr,af=new H;af.set(-1,0,0,0,1,0,0,0,1);function of(e,t,n,r,i,a){let o=new U(0),s=i===!0?0:1,c,l,u=null,d=0,f=null,p=new WeakMap,m=null;function h(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=n.mapping;n=(r===301||r===302||r===303||r===304)&&e.backgroundBlurriness>0&&n.isPMREMTexture===!1?g(e):t.get(n)}return n}function g(t){let n=t.background,r=p.get(t);r===void 0&&(r={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){r.texture.removeEventListener(`dispose`,r.onTextureDispose),r.texture=null,r.renderTarget.dispose(),r.renderTarget=null}},p.set(t,r));let i=t.backgroundBlurriness;if(r.texture!==n||r.version!==n.pmremVersion||r.blurriness!==i){let t=n.image;if(!(t&&(n.isCubeTexture===!0?t.length===6&&t.includes(void 0)===!1:t.height>0)))return null;m===null&&(m=new Ed(e)),r.renderTarget=m.fromTexture(n,i,r.renderTarget),r.texture!==n&&(r.texture!==null&&r.texture.removeEventListener(`dispose`,r.onTextureDispose),n.addEventListener(`dispose`,r.onTextureDispose),r.texture=n),r.version=n.pmremVersion,r.blurriness=i}return r.renderTarget.texture}function _(t,r){t.getRGB(nf,ol(e)),n.buffers.color.setClear(nf.r,nf.g,nf.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,_(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,_(o,s)},render:function(t){let r=!1,i=h(t);i===null?_(o,s):i&&i.isColor&&(_(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=h(n);i&&i.isCubeTexture?(l===void 0&&(l=new Ts(new Sc(1,1,1),new ul({name:`BackgroundCubeMaterial`,uniforms:nl(tf.backgroundCube.uniforms),vertexShader:tf.backgroundCube.vertexShader,fragmentShader:tf.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(rf.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(af),l.material.toneMapped=bn.getTransfer(i.colorSpace)!==ht,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new Ts(new Ec(2,2),new ul({name:`BackgroundMaterial`,uniforms:nl(tf.background.uniforms),vertexShader:tf.background.vertexShader,fragmentShader:tf.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=bn.getTransfer(i.colorSpace)!==ht,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),p=new WeakMap,m!==null&&(m.dispose(),m=null)}}}function sf(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=u(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,l=s[c];l===void 0&&(l={},s[c]=l);let d=l[i.id];d===void 0&&(d={},l[i.id]=d);let f=d[o];return f===void 0&&(f=u(e.createVertexArray()),d[o]=f),f}function u(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function d(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function f(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function p(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function m(e){h(e,0)}function h(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function g(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function _(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function v(n,r,i,a){p();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}g()}function y(){b(),o=!0,a!==i&&(a=i,s(a.object))}function b(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,r,i,c,u){let p=!1,m=l(n,c,i,r);a!==m&&(a=m,s(a.object)),(p=d(n,c,i,u))&&f(n,c,i,u),u!==null&&t.update(u,e.ELEMENT_ARRAY_BUFFER),(p||o)&&(o=!1,v(n,r,i,c),u!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(u).buffer))},reset:y,resetDefaultState:b,dispose:function(){y();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:p,enableAttribute:m,disableUnusedAttributes:g}}function cf(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function lf(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(L(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&L(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&L(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function uf(e){let t=this,n=null,r=0,i=!1,a=!1,o=new Co,s=new H,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var df=256,ff=3,pf=20,mf=256,hf=16,gf=3,_f=new V,vf=new U,yf=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new vd(e,`PMREM`),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=_f}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(vf));let h=new ed(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(df,un(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?df:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=yd(e,!1,!1),n=Math.log2(e)-ff;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=yd(t,!0,e)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=bf(),this._integrationMaterial=xf());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/hf);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-gf)a.roughness.value=s,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(mf*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Sf());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._cubeMapGenerator.render(e,0,n),r.envMap.value=e.texture,this._cubeMapGenerator.render(i,0,n)}};function bf(){return bd(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${mf}u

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
	`)}function xf(){return bd(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:hf}},`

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
	`)}function Sf(){return bd(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${pf}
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
	`)}function Cf(e){let t=new WeakMap,n=new WeakMap,r=null;function i(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return o(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new _d(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,c),o(i.texture,n.mapping)}return null}}}return n}function a(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new yf(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||o&&c&&s(c)?(r===null&&(r=new yf(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,l),i.texture):null}}}return t}function o(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function s(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function c(e){let n=e.target;n.removeEventListener(`dispose`,c);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function l(e){let t=e.target;t.removeEventListener(`dispose`,l);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(e,t=!1){return e==null?null:t?a(e):i(e)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function wf(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Et(`WebGLRenderer: `+e+` extension not supported.`),t}}}function Tf(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.count-1:n.count,s=new(r.count>=65535?ro:no)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function Ef(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function ep(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:R(`WebGLInfo: Unknown draw mode:`,r)}}}}function tp(e,t,n){let r=new WeakMap,i=new ir;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let g=new Float32Array(p*m*4*u),_=new sr(g,p,m,u);_.type=h,_.needsUpdate=!0;let v=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*v;e===!0&&(i.fromBufferAttribute(r,t),g[d+s+0]=i.x,g[d+s+1]=i.y,g[d+s+2]=i.z,g[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),g[d+s+4]=i.x,g[d+s+5]=i.y,g[d+s+6]=i.z,g[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),g[d+s+8]=i.x,g[d+s+9]=i.y,g[d+s+10]=i.z,g[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:_,size:new B(p,m)},r.set(o,d);function y(){_.dispose(),r.delete(o),o.removeEventListener(`dispose`,y)}o.addEventListener(`dispose`,y)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function np(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var rp={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function ip(e,t,n,r,i,a){let o=new or(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new yo;u.setAttribute(`position`,new io([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new io([0,2,0,0,2,0],2));let d=new dl({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),f=new Ts(u,d),p=new Su(-1,1,1,-1,0,1),m=null,h=null,_=!1,v,b=null,x=[],S=!1,C=performance.now();this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<x.length;n++){let r=x[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){x=e,S=x.length>0&&x[0].isRenderPass===!0;let t=o.width,n=o.height;x.length>0&&s===null&&(s=new or(t,n,{type:g,depthBuffer:!1,stencilBuffer:!1}),c=new or(t,n,{type:g,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&x.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new yc(t,n),a===!0&&(l.format=E,l.type=y)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<x.length;e++){let i=x[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(_||e.toneMapping===0&&x.length===0)return!1;if(b=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return S===!1&&e.setRenderTarget(o),v=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return S},this.end=function(e){e.toneMapping=v,_=!0;let t=performance.now(),n=(t-C)/1e3;C=t;let r=o,i=s;for(let t=0;t<x.length;t++){let a=x[t];a.enabled!==!1&&(a.render(e,i,r,n),a.needsSwap!==!1&&(r=i,i=i===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},bn.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=rp[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(b),e.render(f,p),b=null,_=!1},this.isCompositing=function(){return _},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var ap=new rr,op=new yc(1,1),sp=new bc(1),cp=new sr,lp=new cr,up=new _c,dp=[],fp=[],pp=new Float32Array(16),mp=new Float32Array(9),hp=new Float32Array(4);function gp(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=dp[i];if(a===void 0&&(a=new Float32Array(i),dp[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function _p(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function vp(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function yp(e,t){let n=fp[t];n===void 0&&(n=new Int32Array(t),fp[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function bp(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function xp(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(_p(n,t))return;e.uniform2fv(this.addr,t),vp(n,t)}}function Sp(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(_p(n,t))return;e.uniform3fv(this.addr,t),vp(n,t)}}function Cp(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(_p(n,t))return;e.uniform4fv(this.addr,t),vp(n,t)}}function wp(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(_p(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),vp(n,t)}else{if(_p(n,r))return;hp.set(r),e.uniformMatrix2fv(this.addr,!1,hp),vp(n,r)}}function Tp(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(_p(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),vp(n,t)}else{if(_p(n,r))return;mp.set(r),e.uniformMatrix3fv(this.addr,!1,mp),vp(n,r)}}function Ep(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(_p(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),vp(n,t)}else{if(_p(n,r))return;pp.set(r),e.uniformMatrix4fv(this.addr,!1,pp),vp(n,r)}}function em(e,t){let n=this.cache;t=Number(t),n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function tm(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(_p(n,t))return;e.uniform2iv(this.addr,t),vp(n,t)}}function nm(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(_p(n,t))return;e.uniform3iv(this.addr,t),vp(n,t)}}function rm(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(_p(n,t))return;e.uniform4iv(this.addr,t),vp(n,t)}}function im(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function am(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(_p(n,t))return;e.uniform2uiv(this.addr,t),vp(n,t)}}function om(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(_p(n,t))return;e.uniform3uiv(this.addr,t),vp(n,t)}}function sm(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(_p(n,t))return;e.uniform4uiv(this.addr,t),vp(n,t)}}function cm(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function lm(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?cm(op):ap,n.setTexture2D(t||a,i)}function um(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||lp,i)}function dm(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?cm(sp):up,n.setTextureCube(t||a,i)}function fm(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||cp,i)}function pm(e){switch(e){case 5126:return bp;case 35664:return xp;case 35665:return Sp;case 35666:return Cp;case 35674:return wp;case 35675:return Tp;case 35676:return Ep;case 5124:case 35670:return em;case 35667:case 35671:return tm;case 35668:case 35672:return nm;case 35669:case 35673:return rm;case 5125:return im;case 36294:return am;case 36295:return om;case 36296:return sm;case 35678:case 36198:case 36298:case 36306:case 35682:return lm;case 35679:case 36299:case 36307:return um;case 35680:case 36300:case 36308:case 36293:return dm;case 36289:case 36303:case 36311:case 36292:return fm}}function mm(e,t){e.uniform1fv(this.addr,t)}function hm(e,t){let n=gp(t,this.size,2);e.uniform2fv(this.addr,n)}function gm(e,t){let n=gp(t,this.size,3);e.uniform3fv(this.addr,n)}function _m(e,t){let n=gp(t,this.size,4);e.uniform4fv(this.addr,n)}function vm(e,t){let n=gp(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function ym(e,t){let n=gp(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function bm(e,t){let n=gp(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function xm(e,t){e.uniform1iv(this.addr,t)}function Sm(e,t){e.uniform2iv(this.addr,t)}function Cm(e,t){e.uniform3iv(this.addr,t)}function wm(e,t){e.uniform4iv(this.addr,t)}function Tm(e,t){e.uniform1uiv(this.addr,t)}function Em(e,t){e.uniform2uiv(this.addr,t)}function eh(e,t){e.uniform3uiv(this.addr,t)}function th(e,t){e.uniform4uiv(this.addr,t)}function nh(e,t,n){let r=this.cache,i=t.length,a=yp(n,i),o;_p(r,a)||(e.uniform1iv(this.addr,a),vp(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?cm(op):ap;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function rh(e,t,n){let r=this.cache,i=t.length,a=yp(n,i);_p(r,a)||(e.uniform1iv(this.addr,a),vp(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||lp,a[e])}function ih(e,t,n){let r=this.cache,i=t.length,a=yp(n,i),o;_p(r,a)||(e.uniform1iv(this.addr,a),vp(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?cm(sp):up;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function ah(e,t,n){let r=this.cache,i=t.length,a=yp(n,i);_p(r,a)||(e.uniform1iv(this.addr,a),vp(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||cp,a[e])}function oh(e){switch(e){case 5126:return mm;case 35664:return hm;case 35665:return gm;case 35666:return _m;case 35674:return vm;case 35675:return ym;case 35676:return bm;case 5124:case 35670:return xm;case 35667:case 35671:return Sm;case 35668:case 35672:return Cm;case 35669:case 35673:return wm;case 5125:return Tm;case 36294:return Em;case 36295:return eh;case 36296:return th;case 35678:case 36198:case 36298:case 36306:case 35682:return nh;case 35679:case 36299:case 36307:return rh;case 35680:case 36300:case 36308:case 36293:return ih;case 36289:case 36303:case 36311:case 36292:return ah}}var sh=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=pm(t.type)}},ch=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=oh(t.type)}},lh=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},uh=/(\w+)(\])?(\[|\.)?/g;function dh(e,t){e.seq.push(t),e.map[t.id]=t}function fh(e,t,n){let r=e.name,i=r.length;for(uh.lastIndex=0;;){let a=uh.exec(r),o=uh.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){dh(n,l===void 0?new sh(s,e,t):new ch(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new lh(s),dh(n,e)),n=e}}}var ph=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);fh(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function mh(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var hh=37297,gh=0;function _h(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var vh=new H;function yh(e){bn._getMatrix(vh,bn.workingColorSpace,e);let t=`mat3( ${vh.elements.map(e=>e.toFixed(4))} )`;switch(bn.getTransfer(e)){case mt:return[t,`LinearTransferOETF`];case ht:return[t,`sRGBTransferOETF`];default:return L(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function bh(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+_h(e.getShaderSource(t),r)}return i}var xh={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},Sh=new V;function Ch(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function wh(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Th(e){return e!==``}function Eh(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function eg(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var tg=/^[ \t]*#include +<([\w\d./]+)>/gm;function ng(e){return e.replace(tg,rg)}function rg(e,t){let n=gd[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return ng(n)}var ig=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function ag(e){return e.replace(ig,og)}function og(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function sg(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var cg={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},lg={302:`ENVMAP_MODE_REFRACTION`},ug={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function dg(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return cg[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:lg[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:ug[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(Th).join(`
`),p=Ch(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Th).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Th).join(`
`)).length>0&&(g+=`
`)):(h=[sg(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(Th).join(`
`),g=[sg(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:gd.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=xh[t];return n===void 0?(L(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,gd.colorspace_pars_fragment,function(e,t){let n=yh(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(bn.getLuminanceCoefficients(Sh),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Sh.x.toFixed(4)}, ${Sh.y.toFixed(4)}, ${Sh.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(Th).join(`
`)),o=ng(o),o=Eh(o,n),o=eg(o,n),s=ng(s),s=Eh(s,n),s=eg(s,n),o=ag(o),s=ag(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=mh(i,i.VERTEX_SHADER,v),x=mh(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=bh(i,b,`vertex`),n=bh(i,x,`fragment`);R(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):L(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new ph(i,m),w=wh(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,hh)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=gh++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var fg=0,pg=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new mg(e),t.set(e,n)),n}},mg=class{constructor(e){this.id=fg++,this.code=e,this.usedTimes=0}};function hg(e,t,n,r,i,a){let o=new br,s=new pg,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function h(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&L(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=tf[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let ee=e.getRenderTarget(),j=e.state.buffers.depth.getReversed(),te=m.isInstancedMesh===!0,M=m.isBatchedMesh===!0,ne=!!i.map,N=!!i.matcap,re=!!x,ie=re&&x.isPMREMTexture===!0,ae=!!i.aoMap,oe=!!i.lightMap,se=!!i.bumpMap&&i.wireframe===!1,ce=!!i.normalMap,le=!!i.displacementMap,ue=!!i.emissiveMap,de=!!i.metalnessMap,fe=!!i.roughnessMap,pe=i.anisotropy>0,me=i.clearcoat>0,he=i.diffuseRoughness>0,ge=i.dispersion>0,_e=i.retroreflectivity>0,ve=i.iridescence>0,ye=i.sheen>0,be=i.transmission>0,xe=pe&&!!i.anisotropyMap,Se=me&&!!i.clearcoatMap,Ce=me&&!!i.clearcoatNormalMap,we=me&&!!i.clearcoatRoughnessMap,Te=he&&!!i.diffuseRoughnessMap,Ee=ve&&!!i.iridescenceMap,et=ve&&!!i.iridescenceThicknessMap,tt=ye&&!!i.sheenColorMap,nt=ye&&!!i.sheenRoughnessMap,rt=!!i.specularMap,it=!!i.specularColorMap,at=!!i.specularIntensityMap,ot=be&&!!i.transmissionMap,st=be&&!!i.thicknessMap,ct=!!i.gradientMap,P=!!i.alphaMap,lt=i.alphaTest>0,ut=!!i.alphaHash,dt=!!i.extensions,F=0;i.toneMapped&&(ee===null||ee.isXRRenderTarget===!0)&&(F=e.toneMapping);let ft=ie?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,pt={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:M,batchingColor:M&&m._colorsTexture!==null,instancing:te,instancingColor:te&&m.instanceColor!==null,instancingMorph:te&&m.morphTexture!==null,outputColorSpace:ee===null?e.outputColorSpace:ee.isXRRenderTarget===!0?ee.texture.colorSpace:bn.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:ne,matcap:N,envMap:re,envMapMode:re&&x.mapping,envMapPMREM:ie,envMapMaxLod:ie?ft.length-1:null,envMapSize:ie?ft[0].width:null,aoMap:ae,lightMap:oe,bumpMap:se,normalMap:ce,displacementMap:le,emissiveMap:ue,normalMapObjectSpace:ce&&i.normalMapType===1,normalMapTangentSpace:ce&&i.normalMapType===0,packedNormalMap:ce&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:de,roughnessMap:fe,anisotropy:pe,anisotropyMap:xe,clearcoat:me,clearcoatMap:Se,clearcoatNormalMap:Ce,clearcoatRoughnessMap:we,diffuseRoughness:he,diffuseRoughnessMap:Te,dispersion:ge,retroreflection:_e,iridescence:ve,iridescenceMap:Ee,iridescenceThicknessMap:et,sheen:ye,sheenColorMap:tt,sheenRoughnessMap:nt,specularMap:rt,specularColorMap:it,specularIntensityMap:at,transmission:be,transmissionMap:ot,thicknessMap:st,gradientMap:ct,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:P,alphaTest:lt,alphaHash:ut,combine:i.combine,mapUv:ne&&p(i.map.channel),aoMapUv:ae&&p(i.aoMap.channel),lightMapUv:oe&&p(i.lightMap.channel),bumpMapUv:se&&p(i.bumpMap.channel),normalMapUv:ce&&p(i.normalMap.channel),displacementMapUv:le&&p(i.displacementMap.channel),emissiveMapUv:ue&&p(i.emissiveMap.channel),metalnessMapUv:de&&p(i.metalnessMap.channel),roughnessMapUv:fe&&p(i.roughnessMap.channel),anisotropyMapUv:xe&&p(i.anisotropyMap.channel),clearcoatMapUv:Se&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Ce&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:we&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:Te&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Ee&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:et&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:tt&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:nt&&p(i.sheenRoughnessMap.channel),specularMapUv:rt&&p(i.specularMap.channel),specularColorMapUv:it&&p(i.specularColorMap.channel),specularIntensityMapUv:at&&p(i.specularIntensityMap.channel),transmissionMapUv:ot&&p(i.transmissionMap.channel),thicknessMapUv:st&&p(i.thicknessMap.channel),alphaMapUv:P&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(ce||pe),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(ne||P),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&ce===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:j,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:F,decodeVideoTexture:ne&&i.map.isVideoTexture===!0&&bn.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:ue&&i.emissiveMap.isVideoTexture===!0&&bn.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:dt&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(dt&&i.extensions.multiDraw===!0||M)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return pt.vertexUv1s=c.has(1),pt.vertexUv2s=c.has(2),pt.vertexUv3s=c.has(3),c.clear(),pt},getProgramCacheKey:function(e){let t=[];if(e.shaderID?t.push(e.shaderID):(t.push(e.customVertexShaderID),t.push(e.customFragmentShaderID)),e.defines!==void 0)for(let n in e.defines)t.push(n),t.push(e.defines[n]);return e.isRawShaderMaterial===!1&&(m(t,e),h(t,e)),t.push(e.customProgramCacheKey),t.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=tf[t];n=sl.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new dg(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function gg(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function _g(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function vg(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function yg(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||_g),r.length>1&&r.sort(t||vg),i.length>1&&i.sort(t||vg)}}}function bg(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new yg,e.set(t,[i])):n>=r.length?(i=new yg,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function xg(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new V,color:new U};break;case`SpotLight`:n={position:new V,direction:new V,color:new U,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new V,color:new U,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new V,skyColor:new U,groundColor:new U};break;case`RectAreaLight`:n={color:new U,position:new V,halfWidth:new V,halfHeight:new V}}return e[t.id]=n,n}}}function Sg(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new B};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new B,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var Cg=0;function wg(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Tg(e){let t=new xg,n=Sg(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new V,a=new lr,o=new lr;return{setup:function(i){let a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0;i.sort(wg);for(let e=0,x=i.length;e<x;e++){let x=i[e],S=x.color,C=x.intensity,w=x.distance,T=null;if(x.shadow&&x.shadow.map&&(T=x.shadow.map.texture.format===1030?x.shadow.map.texture:x.shadow.map.depthTexture||x.shadow.map.texture),x.isAmbientLight)a+=S.r*C,o+=S.g*C,s+=S.b*C;else if(x.isSunLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(x.isDirectionalLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=x.shadow.matrix,g++}r.directional[d]=e,d++}else if(x.isSpotLight){let e=t.get(x);e.position.setFromMatrixPosition(x.matrixWorld),e.color.copy(S).multiplyScalar(C),e.distance=w,e.coneCos=Math.cos(x.angle),e.penumbraCos=Math.cos(x.angle*(1-x.penumbra)),e.decay=x.decay,r.spot[p]=e;let i=x.shadow;if(x.map&&(r.spotLightMap[y]=x.map,y++,i.updateMatrices(x),x.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,x.castShadow){let e=n.get(x);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(x.isRectAreaLight){let e=t.get(x);e.color.copy(S).multiplyScalar(C),e.halfWidth.set(x.width*.5,0,0),e.halfHeight.set(0,x.height*.5,0),r.rectArea[m]=e,m++}else if(x.isPointLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),e.distance=x.distance,e.decay=x.decay,x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=x.shadow.matrix,_++}r.point[f]=e,f++}else if(x.isHemisphereLight){let e=t.get(x);e.skyColor.copy(x.color).multiplyScalar(C),e.groundColor.copy(x.groundColor).multiplyScalar(C),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=W.LTC_FLOAT_1,r.rectAreaLTC2=W.LTC_FLOAT_2):(r.rectAreaLTC1=W.LTC_HALF_1,r.rectAreaLTC2=W.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let x=r.hash;(x.sunLength!==c||x.directionalLength!==d||x.pointLength!==f||x.spotLength!==p||x.rectAreaLength!==m||x.hemiLength!==h||x.numSunShadows!==l||x.numDirectionalShadows!==g||x.numPointShadows!==_||x.numSpotShadows!==v||x.numSpotMaps!==y)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,x.sunLength=c,x.directionalLength=d,x.pointLength=f,x.spotLength=p,x.rectAreaLength=m,x.hemiLength=h,x.numSunShadows=l,x.numDirectionalShadows=g,x.numPointShadows=_,x.numSpotShadows=v,x.numSpotMaps=y,r.version=Cg++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function Eg(e){let t=new Tg(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function e_(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Eg(e),t.set(n,[a])):r>=i.length?(a=new Eg(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var t_=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,n_=`uniform sampler2D shadow_pass;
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
}`,r_=[new V(1,0,0),new V(-1,0,0),new V(0,1,0),new V(0,-1,0),new V(0,0,1),new V(0,0,-1)],i_=[new V(0,-1,0),new V(0,-1,0),new V(0,0,1),new V(0,0,-1),new V(0,-1,0),new V(0,-1,0)],a_=new lr,o_=new V,s_=new V;function c_(e,t,n){let i=new mc,a=new B,s=new B,c=new ir,l=new pl,u=new ml,d={},f=n.maxTextureSize,p={0:1,1:0,2:2},_=new ul({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new B},radius:{value:4}},vertexShader:t_,fragmentShader:n_}),v=_.clone();v.defines.HORIZONTAL_PASS=1;let y=new yo;y.setAttribute(`position`,new to(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let b=new Ts(y,_),x=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let S=this.type;this.render=function(t,n,l){if(x.enabled===!1||x.autoUpdate===!1&&x.needsUpdate===!1||t.length===0)return;this.type===2&&(L(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let u=e.getRenderTarget(),d=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),_=e.state;_.setBlending(0),_.buffers.depth.getReversed()===!0?_.buffers.color.setClear(0,0,0,0):_.buffers.color.setClear(1,1,1,1),_.buffers.depth.setTest(!0),_.setScissorTest(!1);let v=S!==this.type;v&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let u=0,d=t.length;u<d;u++){let d=t[u],p=d.shadow;if(p===void 0){L(`WebGLShadowMap:`,d,`has no shadow.`);continue}if(p.autoUpdate===!1&&p.needsUpdate===!1)continue;a.copy(p.mapSize);let y=p.getFrameExtents();a.multiply(y),s.copy(p.mapSize),(a.x>f||a.y>f)&&(a.x>f&&(s.x=Math.floor(f/y.x),a.x=s.x*y.x,p.mapSize.x=s.x),a.y>f&&(s.y=Math.floor(f/y.y),a.y=s.y*y.y,p.mapSize.y=s.y));let b=e.state.buffers.depth.getReversed();if(p.camera._reversedDepth=b,p.map===null||v===!0){if(p.map!==null&&(p.map.depthTexture!==null&&(p.map.depthTexture.dispose(),p.map.depthTexture=null),p.map.dispose()),this.type===3){if(d.isPointLight){L(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}p.map=new or(a.x,a.y,{format:k,type:g,minFilter:o,magFilter:o,generateMipmaps:!1}),p.map.texture.name=d.name+`.shadowMap`,p.map.depthTexture=new yc(a.x,a.y,h),p.map.depthTexture.name=d.name+`.shadowMapDepth`,p.map.depthTexture.format=T,p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=r,p.map.depthTexture.magFilter=r}else d.isPointLight?(p.map=new _d(a.x),p.map.depthTexture=new bc(a.x,m)):(p.map=new or(a.x,a.y),p.map.depthTexture=new yc(a.x,a.y,m)),p.map.depthTexture.name=d.name+`.shadowMap`,p.map.depthTexture.format=T,this.type===1?(p.map.depthTexture.compareFunction=b?518:515,p.map.depthTexture.minFilter=o,p.map.depthTexture.magFilter=o):(p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=r,p.map.depthTexture.magFilter=r);p.camera.updateProjectionMatrix()}p.map.isWebGLCubeRenderTarget!==!0&&(p.map.width!==a.x||p.map.height!==a.y)&&p.map.setSize(a.x,a.y);let x=p.map.isWebGLCubeRenderTarget?6:p.getViewportCount();d.isPointLight!==!0&&p.updateMatrices(d,l);let S=p.camera.layers.mask&0xfffffffe?p.camera.layers:l.layers;for(let t=0;t<x;t++){let r=p.getCamera(t);if(d.isPointLight){let e=p.camera,n=p.matrix,r=d.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),o_.setFromMatrixPosition(d.matrixWorld),e.position.copy(o_),s_.copy(e.position),s_.add(r_[t]),e.up.copy(i_[t]),e.lookAt(s_),e.updateMatrixWorld(),n.makeTranslation(-o_.x,-o_.y,-o_.z),a_.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),p._frustum.setFromProjectionMatrix(a_,e.coordinateSystem,e.reversedDepth)}if(p.map.isWebGLCubeRenderTarget)e.setRenderTarget(p.map,t),e.clear();else{t===0&&(e.setRenderTarget(p.map),e.clear());let n=p.getViewport(t);c.set(s.x*n.x,s.y*n.y,s.x*n.z,s.y*n.w),_.viewport(c)}i=p.getFrustum(t),E(n,l,r,d,S,this.type)}p.isPointLightShadow!==!0&&this.type===3&&C(p,l),p.needsUpdate=!1}S=this.type,x.needsUpdate=!1,e.setRenderTarget(u,d,p)};function C(n,r){let i=t.update(b);_.defines.VSM_SAMPLES!==n.blurSamples&&(_.defines.VSM_SAMPLES=n.blurSamples,v.defines.VSM_SAMPLES=n.blurSamples,_.needsUpdate=!0,v.needsUpdate=!0),n.mapPass===null?n.mapPass=new or(a.x,a.y,{format:k,type:g}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),_.uniforms.shadow_pass.value=n.map.depthTexture,_.uniforms.resolution.value.set(n.map.width,n.map.height),_.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,i,_,b,null),v.uniforms.shadow_pass.value=n.mapPass.texture,v.uniforms.resolution.value.set(n.map.width,n.map.height),v.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,i,v,b,null)}function w(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?u:l,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=d[e];r===void 0&&(r={},d[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,D)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?p[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function E(n,r,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(i))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let i=t.update(n),s=n.material;if(Array.isArray(s)){let t=i.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=w(n,d,o,c);n.onBeforeShadow(e,n,r,a,i,t,u),e.renderBufferDirect(a,null,i,t,n,u),n.onAfterShadow(e,n,r,a,i,t,u)}}}else if(s.visible){let t=w(n,s,o,c);n.onBeforeShadow(e,n,r,a,i,t,null),e.renderBufferDirect(a,null,i,t,n,null),n.onAfterShadow(e,n,r,a,i,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)E(l[e],r,a,o,s,c)}function D(e){e.target.removeEventListener(`dispose`,D);for(let t in d){let n=d[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function l_(e,t){let n=new function(){let t=!1,n=new ir,r=null,i=new ir(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?se(e.DEPTH_TEST):ce(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=tn[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?se(e.STENCIL_TEST):ce(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new U(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,ee=0,j=e.getParameter(e.VERSION);j.indexOf(`WebGL`)===-1?j.indexOf(`OpenGL ES`)!==-1&&(ee=parseFloat(/^OpenGL ES (\d)/.exec(j)[1]),A=ee>=2):(ee=parseFloat(/^WebGL (\d)/.exec(j)[1]),A=ee>=1);let te=null,M={},ne=e.getParameter(e.SCISSOR_BOX),N=e.getParameter(e.VIEWPORT),re=new ir().fromArray(ne),ie=new ir().fromArray(N);function ae(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let oe={};oe[e.TEXTURE_2D]=ae(e.TEXTURE_2D,e.TEXTURE_2D,1),oe[e.TEXTURE_CUBE_MAP]=ae(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),oe[e.TEXTURE_2D_ARRAY]=ae(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),oe[e.TEXTURE_3D]=ae(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),se(e.DEPTH_TEST),r.setFunc(3),fe(!1),pe(1),se(e.CULL_FACE),de(0);function se(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function ce(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let le={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};le[103]=e.MIN,le[104]=e.MAX;let ue={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function de(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(ce(e.BLEND),p=!1);else if(p===!1&&(se(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:R(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:R(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:R(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:R(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(le[n],le[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(ue[r],ue[i],ue[o],ue[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function fe(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function pe(t){t===0?ce(e.CULL_FACE):(se(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function me(t,n,i){t?(se(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):ce(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:se,disable:ce,bindFramebuffer:function(t,n){return t===e.FRAMEBUFFER?l[e.DRAW_FRAMEBUFFER]===n&&l[e.READ_FRAMEBUFFER]===n?!1:(e.bindFramebuffer(e.FRAMEBUFFER,n),l[e.DRAW_FRAMEBUFFER]=n,l[e.READ_FRAMEBUFFER]=n,!0):l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,!0)},getBoundFramebuffer:function(t){return t===e.FRAMEBUFFER&&(t=e.DRAW_FRAMEBUFFER),l[t]||null},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:de,setMaterial:function(t,a){t.side===2?ce(e.CULL_FACE):se(e.CULL_FACE);let o=t.side===1;a&&(o=!o),fe(o),t.blending===1&&t.transparent===!1?de(0):de(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),me(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?se(e.SAMPLE_ALPHA_TO_COVERAGE):ce(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:fe,setCullFace:pe,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:me,setScissorTest:function(t){t?se(e.SCISSOR_TEST):ce(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),te!==t&&(e.activeTexture(t),te=t)},bindTexture:function(t,n,r){r===void 0&&(r=te===null?e.TEXTURE0+k-1:te);let i=M[r];i===void 0&&(i={type:void 0,texture:void 0},M[r]=i),(i.type!==t||i.texture!==n)&&(te!==r&&(e.activeTexture(r),te=r),e.bindTexture(t,n||oe[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=M[te];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){R(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){R(`WebGLState:`,e)}},scissor:function(t){re.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),re.copy(t))},viewport:function(t){ie.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ie.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},te=null,M={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new U(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,re.set(0,0,e.canvas.width,e.canvas.height),ie.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function u_(l,u,d,f,p,m,h){let g=u.has(`WEBGL_multisampled_render_to_texture`)?u.get(`WEBGL_multisampled_render_to_texture`):null,_=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),v=new B,y=new WeakMap,b=new Set,x,S=new WeakMap,C=new Set,w=new FinalizationRegistry(e=>C.delete(e)),T=!1;try{T=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function D(e,t){return T?new OffscreenCanvas(e,t):xt(`canvas`)}function O(e,t,n){let r=1,i=it(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);x===void 0&&(x=D(n,a));let o=t?D(n,a):x;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),L(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&L(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function k(e){return e.type===1015&&(u.has(`OES_texture_float_linear`)===!1||u.has(`EXT_color_buffer_float`)===!1)?!1:e.generateMipmaps}function A(e){l.generateMipmap(e)}function ee(e){return e.isWebGLCubeRenderTarget?l.TEXTURE_CUBE_MAP:e.isWebGL3DRenderTarget?l.TEXTURE_3D:e.isWebGLArrayRenderTarget||e.isCompressedArrayTexture?l.TEXTURE_2D_ARRAY:l.TEXTURE_2D}function j(e,t,n,r,i,a=!1){if(e!==null){if(l[e]!==void 0)return l[e];L(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+e+`'`)}let o;r&&((o=u.get(`EXT_texture_norm16`))||L(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let s=t;if(t===l.RED&&(n===l.FLOAT&&(s=l.R32F),n===l.HALF_FLOAT&&(s=l.R16F),n===l.UNSIGNED_BYTE&&(s=l.R8),n===l.UNSIGNED_SHORT&&o&&(s=o.R16_EXT),n===l.SHORT&&o&&(s=o.R16_SNORM_EXT)),t===l.RED_INTEGER&&(n===l.UNSIGNED_BYTE&&(s=l.R8UI),n===l.UNSIGNED_SHORT&&(s=l.R16UI),n===l.UNSIGNED_INT&&(s=l.R32UI),n===l.BYTE&&(s=l.R8I),n===l.SHORT&&(s=l.R16I),n===l.INT&&(s=l.R32I)),t===l.RG&&(n===l.FLOAT&&(s=l.RG32F),n===l.HALF_FLOAT&&(s=l.RG16F),n===l.UNSIGNED_BYTE&&(s=l.RG8),n===l.UNSIGNED_SHORT&&o&&(s=o.RG16_EXT),n===l.SHORT&&o&&(s=o.RG16_SNORM_EXT)),t===l.RG_INTEGER&&(n===l.UNSIGNED_BYTE&&(s=l.RG8UI),n===l.UNSIGNED_SHORT&&(s=l.RG16UI),n===l.UNSIGNED_INT&&(s=l.RG32UI),n===l.BYTE&&(s=l.RG8I),n===l.SHORT&&(s=l.RG16I),n===l.INT&&(s=l.RG32I)),t===l.RGB_INTEGER&&(n===l.UNSIGNED_BYTE&&(s=l.RGB8UI),n===l.UNSIGNED_SHORT&&(s=l.RGB16UI),n===l.UNSIGNED_INT&&(s=l.RGB32UI),n===l.BYTE&&(s=l.RGB8I),n===l.SHORT&&(s=l.RGB16I),n===l.INT&&(s=l.RGB32I)),t===l.RGBA_INTEGER&&(n===l.UNSIGNED_BYTE&&(s=l.RGBA8UI),n===l.UNSIGNED_SHORT&&(s=l.RGBA16UI),n===l.UNSIGNED_INT&&(s=l.RGBA32UI),n===l.BYTE&&(s=l.RGBA8I),n===l.SHORT&&(s=l.RGBA16I),n===l.INT&&(s=l.RGBA32I)),t===l.RGB&&(n===l.UNSIGNED_SHORT&&o&&(s=o.RGB16_EXT),n===l.SHORT&&o&&(s=o.RGB16_SNORM_EXT),n===l.UNSIGNED_INT_5_9_9_9_REV&&(s=l.RGB9_E5),n===l.UNSIGNED_INT_10F_11F_11F_REV&&(s=l.R11F_G11F_B10F)),t===l.RGBA){let e=a?mt:bn.getTransfer(i);n===l.FLOAT&&(s=l.RGBA32F),n===l.HALF_FLOAT&&(s=l.RGBA16F),n===l.UNSIGNED_BYTE&&(s=e===`srgb`?l.SRGB8_ALPHA8:l.RGBA8),n===l.UNSIGNED_SHORT&&o&&(s=o.RGBA16_EXT),n===l.SHORT&&o&&(s=o.RGBA16_SNORM_EXT),n===l.UNSIGNED_SHORT_4_4_4_4&&(s=l.RGBA4),n===l.UNSIGNED_SHORT_5_5_5_1&&(s=l.RGB5_A1)}return(s===l.R16F||s===l.R32F||s===l.RG16F||s===l.RG32F||s===l.RGBA16F||s===l.RGBA32F)&&u.get(`EXT_color_buffer_float`),s}function te(e,t){let n;return e?t===null||t===1014||t===1020?n=l.DEPTH24_STENCIL8:t===1015?n=l.DEPTH32F_STENCIL8:t===1012&&(n=l.DEPTH24_STENCIL8,L(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):t===null||t===1014||t===1020?n=l.DEPTH_COMPONENT24:t===1015?n=l.DEPTH_COMPONENT32F:t===1012&&(n=l.DEPTH_COMPONENT16),n}function M(e,t){return k(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function ne(e){let t=new WeakRef(e);f.get(e).__ref=t,C.add(t),w.register(e,t,t)}function N(e){let t=f.get(e).__ref;t!==void 0&&(C.delete(t),w.unregister(t))}function re(e){ae(e.target)}function ie(e){oe(e.target)}function ae(e){e.removeEventListener(`dispose`,re),N(e),se(e),e.isVideoTexture&&y.delete(e),e.isHTMLTexture&&b.delete(e)}function oe(e){e.removeEventListener(`dispose`,ie),N(e),le(e)}function se(e){let t=f.get(e);if(t.__webglInit===void 0)return;let n=e.source,r=S.get(n);if(r){let i=r[t.__cacheKey];i.usedTimes--,i.usedTimes===0&&ce(e),Object.keys(r).length===0&&S.delete(n)}f.remove(e)}function ce(e){let t=f.get(e);l.deleteTexture(t.__webglTexture);let n=e.source,r=S.get(n);delete r[t.__cacheKey],h.memory.textures--}function le(e){let t=f.get(e);t.__depthDisposeCallback&&t.__depthDisposeCallback();let n=e.depthTexture;if(n&&n.renderTarget===e&&ae(n),e.isWebGLCubeRenderTarget)for(let e=0;e<6;e++){if(Array.isArray(t.__webglFramebuffer[e]))for(let n=0;n<t.__webglFramebuffer[e].length;n++)l.deleteFramebuffer(t.__webglFramebuffer[e][n]);else l.deleteFramebuffer(t.__webglFramebuffer[e]);t.__webglDepthbuffer&&l.deleteRenderbuffer(t.__webglDepthbuffer[e])}else{if(Array.isArray(t.__webglFramebuffer))for(let e=0;e<t.__webglFramebuffer.length;e++)l.deleteFramebuffer(t.__webglFramebuffer[e]);else l.deleteFramebuffer(t.__webglFramebuffer);if(t.__webglDepthbuffer&&l.deleteRenderbuffer(t.__webglDepthbuffer),t.__webglMultisampledFramebuffer&&l.deleteFramebuffer(t.__webglMultisampledFramebuffer),t.__webglColorRenderbuffer)for(let e=0;e<t.__webglColorRenderbuffer.length;e++)t.__webglColorRenderbuffer[e]&&l.deleteRenderbuffer(t.__webglColorRenderbuffer[e]);t.__webglDepthRenderbuffer&&l.deleteRenderbuffer(t.__webglDepthRenderbuffer)}let r=e.textures;for(let e=0,t=r.length;e<t;e++){let t=f.get(r[e]);t.__webglTexture&&(l.deleteTexture(t.__webglTexture),h.memory.textures--),f.remove(r[e])}f.remove(e)}let ue=0;function de(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function fe(e,t){let n=f.get(e);if(e.isVideoTexture&&function(e){let t=h.render.frame;y.get(e)!==t&&(y.set(e,t),e.update())}(e),e.isRenderTargetTexture===!1&&e.isExternalTexture!==!0&&e.version>0&&n.__version!==e.version){let r=e.image;if(r===null)L(`WebGLRenderer: Texture marked for update but no image data found.`);else if(r.complete===!1)L(`WebGLRenderer: Texture marked for update but image is incomplete`);else{xe(n,e,t);return}}else e.isExternalTexture&&(n.__webglTexture=e.sourceTexture?e.sourceTexture:null);d.bindTexture(l.TEXTURE_2D,n.__webglTexture,l.TEXTURE0+t)}function pe(e,t){let n=f.get(e);e.version>0&&n.__version!==e.version?Se(n,e,t):d.bindTexture(l.TEXTURE_CUBE_MAP,n.__webglTexture,l.TEXTURE0+t)}let me={[e]:l.REPEAT,[t]:l.CLAMP_TO_EDGE,[n]:l.MIRRORED_REPEAT},he={[r]:l.NEAREST,[i]:l.NEAREST_MIPMAP_NEAREST,[a]:l.NEAREST_MIPMAP_LINEAR,[o]:l.LINEAR,[s]:l.LINEAR_MIPMAP_NEAREST,[c]:l.LINEAR_MIPMAP_LINEAR},ge={512:l.NEVER,519:l.ALWAYS,513:l.LESS,515:l.LEQUAL,514:l.EQUAL,518:l.GEQUAL,516:l.GREATER,517:l.NOTEQUAL};function _e(e,t){let n=t.magFilter,a=t.minFilter;if(t.type===1015&&t.format!==1026&&t.format!==1027&&u.has(`OES_texture_float_linear`)===!1&&((n!==1003||a!==1003&&a!==1004)&&Et(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.`),n=r,a=a!==1003&&a!==1006&&t.mipmaps.length>0?i:r),l.texParameteri(e,l.TEXTURE_WRAP_S,me[t.wrapS]),l.texParameteri(e,l.TEXTURE_WRAP_T,me[t.wrapT]),(e===l.TEXTURE_3D||e===l.TEXTURE_2D_ARRAY)&&l.texParameteri(e,l.TEXTURE_WRAP_R,me[t.wrapR]),l.texParameteri(e,l.TEXTURE_MAG_FILTER,he[n]),l.texParameteri(e,l.TEXTURE_MIN_FILTER,he[a]),t.compareFunction&&(l.texParameteri(e,l.TEXTURE_COMPARE_MODE,l.COMPARE_REF_TO_TEXTURE),l.texParameteri(e,l.TEXTURE_COMPARE_FUNC,ge[t.compareFunction])),u.has(`EXT_texture_filter_anisotropic`)===!0){if(t.magFilter===1003||t.minFilter!==1005&&t.minFilter!==1008||t.type===1015&&u.has(`OES_texture_float_linear`)===!1)return;if(t.anisotropy>1||f.get(t).__currentAnisotropy){let n=u.get(`EXT_texture_filter_anisotropic`);l.texParameterf(e,n.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(t.anisotropy,p.getMaxAnisotropy())),f.get(t).__currentAnisotropy=t.anisotropy}}}function ve(e,t){let n=!1;e.__webglInit===void 0&&(e.__webglInit=!0,t.addEventListener(`dispose`,re),ne(t));let r=t.source,i=S.get(r);i===void 0&&(i={},S.set(r,i));let a=de(t);if(a!==e.__cacheKey){i[a]===void 0&&(i[a]={texture:l.createTexture(),usedTimes:0},h.memory.textures++,n=!0),i[a].usedTimes++;let r=i[e.__cacheKey];r!==void 0&&(i[e.__cacheKey].usedTimes--,r.usedTimes===0&&ce(t)),e.__cacheKey=a,e.__webglTexture=i[a].texture}return n}function ye(e,t,n){return Math.floor(Math.floor(e/n)/t)}function be(e,t,n,r){let i=e.updateRanges;if(i.length===0)d.texSubImage2D(l.TEXTURE_2D,0,0,0,t.width,t.height,n,r,t.data);else{i.sort((e,t)=>e.start-t.start);let a=0;for(let e=1;e<i.length;e++){let n=i[a],r=i[e],o=n.start+n.count,s=ye(r.start,t.width,4),c=ye(n.start,t.width,4);r.start<=o+1&&s===c&&ye(r.start+r.count-1,t.width,4)===s?n.count=Math.max(n.count,r.start+r.count-n.start):(++a,i[a]=r)}i.length=a+1;let o=d.getParameter(l.UNPACK_ROW_LENGTH),s=d.getParameter(l.UNPACK_SKIP_PIXELS),c=d.getParameter(l.UNPACK_SKIP_ROWS);d.pixelStorei(l.UNPACK_ROW_LENGTH,t.width);for(let e=0,a=i.length;e<a;e++){let a=i[e],o=Math.floor(a.start/4),s=Math.ceil(a.count/4),c=o%t.width,u=Math.floor(o/t.width),f=s;d.pixelStorei(l.UNPACK_SKIP_PIXELS,c),d.pixelStorei(l.UNPACK_SKIP_ROWS,u),d.texSubImage2D(l.TEXTURE_2D,0,c,u,f,1,n,r,t.data)}e.clearUpdateRanges(),d.pixelStorei(l.UNPACK_ROW_LENGTH,o),d.pixelStorei(l.UNPACK_SKIP_PIXELS,s),d.pixelStorei(l.UNPACK_SKIP_ROWS,c)}}function xe(e,t,n){let r=l.TEXTURE_2D;(t.isDataArrayTexture||t.isCompressedArrayTexture)&&(r=l.TEXTURE_2D_ARRAY),t.isData3DTexture&&(r=l.TEXTURE_3D);let i=ve(e,t),a=t.source;d.bindTexture(r,e.__webglTexture,l.TEXTURE0+n);let o=f.get(a);if(a.version!==o.__version||i===!0){if(d.activeTexture(l.TEXTURE0+n),!(typeof ImageBitmap<`u`&&t.image instanceof ImageBitmap)){let e=bn.getPrimaries(bn.workingColorSpace),n=t.colorSpace===``?null:bn.getPrimaries(t.colorSpace),r=t.colorSpace===``||e===n?l.NONE:l.BROWSER_DEFAULT_WEBGL;d.pixelStorei(l.UNPACK_FLIP_Y_WEBGL,t.flipY),d.pixelStorei(l.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),d.pixelStorei(l.UNPACK_COLORSPACE_CONVERSION_WEBGL,r)}d.pixelStorei(l.UNPACK_ALIGNMENT,t.unpackAlignment);let s=O(t.image,!1,p.maxTextureSize);s=rt(t,s);let c=m.convert(t.format,t.colorSpace),u=m.convert(t.type),f=j(t.internalFormat,c,u,t.normalized,t.colorSpace,t.isVideoTexture);_e(r,t);let h,g=t.mipmaps,_=t.isVideoTexture!==!0,v=o.__version===void 0||i===!0,y=a.dataReady,x=M(t,s);if(t.isDepthTexture)f=te(t.format===E,t.type),v&&(_?d.texStorage2D(l.TEXTURE_2D,1,f,s.width,s.height):d.texImage2D(l.TEXTURE_2D,0,f,s.width,s.height,0,c,u,null));else if(t.isDataTexture){if(g.length>0){_&&v&&d.texStorage2D(l.TEXTURE_2D,x,f,g[0].width,g[0].height);for(let e=0,t=g.length;e<t;e++)h=g[e],_?y&&d.texSubImage2D(l.TEXTURE_2D,e,0,0,h.width,h.height,c,u,h.data):d.texImage2D(l.TEXTURE_2D,e,f,h.width,h.height,0,c,u,h.data);t.generateMipmaps=!1}else _?(v&&d.texStorage2D(l.TEXTURE_2D,x,f,s.width,s.height),y&&be(t,s,c,u)):d.texImage2D(l.TEXTURE_2D,0,f,s.width,s.height,0,c,u,s.data)}else if(t.isCompressedTexture){if(t.isCompressedArrayTexture){_&&v&&d.texStorage3D(l.TEXTURE_2D_ARRAY,x,f,g[0].width,g[0].height,s.depth);for(let e=0,n=g.length;e<n;e++)if(h=g[e],t.format!==1023){if(c!==null){if(_){if(y){if(t.layerUpdates.size>0){let n=fd(h.width,h.height,t.format,t.type);for(let r of t.layerUpdates){let t=h.data.subarray(r*n/h.data.BYTES_PER_ELEMENT,(r+1)*n/h.data.BYTES_PER_ELEMENT);d.compressedTexSubImage3D(l.TEXTURE_2D_ARRAY,e,0,0,r,h.width,h.height,1,c,t)}}else d.compressedTexSubImage3D(l.TEXTURE_2D_ARRAY,e,0,0,0,h.width,h.height,s.depth,c,h.data)}}else d.compressedTexImage3D(l.TEXTURE_2D_ARRAY,e,f,h.width,h.height,s.depth,0,h.data,0,0)}else L(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?y&&d.texSubImage3D(l.TEXTURE_2D_ARRAY,e,0,0,0,h.width,h.height,s.depth,c,u,h.data):d.texImage3D(l.TEXTURE_2D_ARRAY,e,f,h.width,h.height,s.depth,0,c,u,h.data);t.layerUpdates.size>0&&t.clearLayerUpdates()}else{_&&v&&d.texStorage2D(l.TEXTURE_2D,x,f,g[0].width,g[0].height);for(let e=0,n=g.length;e<n;e++)h=g[e],t.format===1023?_?y&&d.texSubImage2D(l.TEXTURE_2D,e,0,0,h.width,h.height,c,u,h.data):d.texImage2D(l.TEXTURE_2D,e,f,h.width,h.height,0,c,u,h.data):c===null?L(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?y&&d.compressedTexSubImage2D(l.TEXTURE_2D,e,0,0,h.width,h.height,c,h.data):d.compressedTexImage2D(l.TEXTURE_2D,e,f,h.width,h.height,0,h.data)}}else if(t.isDataArrayTexture){if(_){if(v&&d.texStorage3D(l.TEXTURE_2D_ARRAY,x,f,s.width,s.height,s.depth),y){if(t.layerUpdates.size>0){let e=fd(s.width,s.height,t.format,t.type);for(let n of t.layerUpdates){let t=s.data.subarray(n*e/s.data.BYTES_PER_ELEMENT,(n+1)*e/s.data.BYTES_PER_ELEMENT);d.texSubImage3D(l.TEXTURE_2D_ARRAY,0,0,0,n,s.width,s.height,1,c,u,t)}t.clearLayerUpdates()}else d.texSubImage3D(l.TEXTURE_2D_ARRAY,0,0,0,0,s.width,s.height,s.depth,c,u,s.data)}}else d.texImage3D(l.TEXTURE_2D_ARRAY,0,f,s.width,s.height,s.depth,0,c,u,s.data)}else if(t.isData3DTexture)_?(v&&d.texStorage3D(l.TEXTURE_3D,x,f,s.width,s.height,s.depth),y&&d.texSubImage3D(l.TEXTURE_3D,0,0,0,0,s.width,s.height,s.depth,c,u,s.data)):d.texImage3D(l.TEXTURE_3D,0,f,s.width,s.height,s.depth,0,c,u,s.data);else if(t.isFramebufferTexture){if(v){if(_)d.texStorage2D(l.TEXTURE_2D,x,f,s.width,s.height);else{let e=s.width,t=s.height;for(let n=0;n<x;n++)d.texImage2D(l.TEXTURE_2D,n,f,e,t,0,c,u,null),e>>=1,t>>=1}}}else if(t.isHTMLTexture){if(typeof l.texElementSubImage2D==`function`){let n=l.canvas,r;if(n.getAttribute(`content`)!==`drawable`&&n.setAttribute(`content`,`drawable`),s.hasAttribute(`drawable`)||s.setAttribute(`drawable`,``),s.parentNode!==n){n.appendChild(s),b.add(t),n.onpaint=e=>{let t=e.changedElements;for(let e of b)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}try{r=n.getElementImageDefaultSize(s)}catch(e){if(e.name!==`InvalidStateError`)throw e;n.requestPaint();return}let i=Math.ceil(r.width),a=Math.ceil(r.height);if(i===0||a===0)return;(v||e.__width!==i||e.__height!==a)&&(d.texImage2D(l.TEXTURE_2D,0,l.RGBA8,i,a,0,l.RGBA,l.UNSIGNED_BYTE,null),e.__width=i,e.__height=a),l.texElementSubImage2D(l.TEXTURE_2D,0,0,0,s,{width:i,height:a}),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MIN_FILTER,l.LINEAR),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_S,l.CLAMP_TO_EDGE),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_T,l.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&v){let e=it(g[0]);d.texStorage2D(l.TEXTURE_2D,x,f,e.width,e.height)}for(let e=0,t=g.length;e<t;e++)h=g[e],_?y&&d.texSubImage2D(l.TEXTURE_2D,e,0,0,c,u,h):d.texImage2D(l.TEXTURE_2D,e,f,c,u,h);t.generateMipmaps=!1}else if(_){if(v){let e=it(s);d.texStorage2D(l.TEXTURE_2D,x,f,e.width,e.height)}y&&d.texSubImage2D(l.TEXTURE_2D,0,0,0,c,u,s)}else d.texImage2D(l.TEXTURE_2D,0,f,c,u,s);k(t)&&t.mipmapsAutoUpdate===!0&&A(r),o.__version=a.version,t.onUpdate&&t.onUpdate(t)}e.__version=t.version}function Se(e,t,n){if(t.image.length!==6)return;let r=ve(e,t),i=t.source;d.bindTexture(l.TEXTURE_CUBE_MAP,e.__webglTexture,l.TEXTURE0+n);let a=f.get(i);if(i.version!==a.__version||r===!0){d.activeTexture(l.TEXTURE0+n);let e=bn.getPrimaries(bn.workingColorSpace),o=t.colorSpace===``?null:bn.getPrimaries(t.colorSpace),s=t.colorSpace===``||e===o?l.NONE:l.BROWSER_DEFAULT_WEBGL;d.pixelStorei(l.UNPACK_FLIP_Y_WEBGL,t.flipY),d.pixelStorei(l.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),d.pixelStorei(l.UNPACK_ALIGNMENT,t.unpackAlignment),d.pixelStorei(l.UNPACK_COLORSPACE_CONVERSION_WEBGL,s);let c=t.isCompressedTexture||t.image[0].isCompressedTexture,u=t.image[0]&&t.image[0].isDataTexture,f=[];for(let e=0;e<6;e++)!c&&!u?f[e]=O(t.image[e],!0,p.maxCubemapSize):f[e]=u?t.image[e].image:t.image[e],f[e]=rt(t,f[e]);let h=f[0],g=m.convert(t.format,t.colorSpace),_=m.convert(t.type),v=j(t.internalFormat,g,_,t.normalized,t.colorSpace),y=t.isVideoTexture!==!0,b=a.__version===void 0||r===!0,x=i.dataReady,S=M(t,h),C;if(_e(l.TEXTURE_CUBE_MAP,t),t.isDepthTexture){if(v=te(t.format===E,t.type),b){if(y)d.texStorage2D(l.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let e=0;e<6;e++)d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,v,h.width,h.height,0,g,_,null)}}else if(c){y&&b&&d.texStorage2D(l.TEXTURE_CUBE_MAP,S,v,h.width,h.height);for(let e=0;e<6;e++){C=f[e].mipmaps;for(let n=0;n<C.length;n++){let r=C[n];t.format===1023?y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,n,0,0,r.width,r.height,g,_,r.data):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,n,v,r.width,r.height,0,g,_,r.data):g===null?L(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?x&&d.compressedTexSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,n,0,0,r.width,r.height,g,r.data):d.compressedTexImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,n,v,r.width,r.height,0,r.data)}}}else{if(C=t.mipmaps,y&&b){C.length>0&&S++;let e=it(f[0]);d.texStorage2D(l.TEXTURE_CUBE_MAP,S,v,e.width,e.height)}for(let e=0;e<6;e++)if(u){y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,0,0,f[e].width,f[e].height,g,_,f[e].data):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,v,f[e].width,f[e].height,0,g,_,f[e].data);for(let t=0;t<C.length;t++){let n=C[t].image[e].image;y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,t+1,0,0,n.width,n.height,g,_,n.data):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,t+1,v,n.width,n.height,0,g,_,n.data)}}else{y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,0,0,g,_,f[e]):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,0,v,g,_,f[e]);for(let t=0;t<C.length;t++){let n=C[t];y?x&&d.texSubImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,t+1,0,0,g,_,n.image[e]):d.texImage2D(l.TEXTURE_CUBE_MAP_POSITIVE_X+e,t+1,v,g,_,n.image[e])}}}k(t)&&t.mipmapsAutoUpdate===!0&&A(l.TEXTURE_CUBE_MAP),a.__version=i.version,t.onUpdate&&t.onUpdate(t)}e.__version=t.version}function Ce(e,t,n,r,i,a){let o=m.convert(n.format,n.colorSpace),s=m.convert(n.type),c=j(n.internalFormat,o,s,n.normalized,n.colorSpace),u=f.get(t),p=f.get(n);if(p.__renderTarget=t,!u.__hasExternalTextures){let e=Math.max(1,t.width>>a),n=Math.max(1,t.height>>a);i===l.TEXTURE_3D||i===l.TEXTURE_2D_ARRAY?d.texImage3D(i,a,c,e,n,t.depth,0,o,s,null):d.texImage2D(i,a,c,e,n,0,o,s,null)}d.bindFramebuffer(l.FRAMEBUFFER,e),nt(t)?g.framebufferTexture2DMultisampleEXT(l.FRAMEBUFFER,r,i,p.__webglTexture,0,tt(t)):(i===l.TEXTURE_2D||i>=l.TEXTURE_CUBE_MAP_POSITIVE_X&&i<=l.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&l.framebufferTexture2D(l.FRAMEBUFFER,r,i,p.__webglTexture,a),d.bindFramebuffer(l.FRAMEBUFFER,null)}function we(e,t,n){if(l.bindRenderbuffer(l.RENDERBUFFER,e),t.depthBuffer){let r=t.depthTexture,i=r&&r.isDepthTexture?r.type:null,a=te(t.stencilBuffer,i),o=t.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT;nt(t)?g.renderbufferStorageMultisampleEXT(l.RENDERBUFFER,tt(t),a,t.width,t.height):n?l.renderbufferStorageMultisample(l.RENDERBUFFER,tt(t),a,t.width,t.height):l.renderbufferStorage(l.RENDERBUFFER,a,t.width,t.height),l.framebufferRenderbuffer(l.FRAMEBUFFER,o,l.RENDERBUFFER,e)}else{let e=t.textures;for(let r=0;r<e.length;r++){let i=e[r],a=m.convert(i.format,i.colorSpace),o=m.convert(i.type),s=j(i.internalFormat,a,o,i.normalized,i.colorSpace);nt(t)?g.renderbufferStorageMultisampleEXT(l.RENDERBUFFER,tt(t),s,t.width,t.height):n?l.renderbufferStorageMultisample(l.RENDERBUFFER,tt(t),s,t.width,t.height):l.renderbufferStorage(l.RENDERBUFFER,s,t.width,t.height)}}l.bindRenderbuffer(l.RENDERBUFFER,null)}function Te(e,t,n){let r=t.isWebGLCubeRenderTarget===!0;if(d.bindFramebuffer(l.FRAMEBUFFER,e),!(t.depthTexture&&t.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let i=f.get(t.depthTexture);i.__renderTarget=t;let a=r?t.depthTexture.image[0]:t.depthTexture.image;i.__webglTexture&&a.width===t.width&&a.height===t.height||(a.width=t.width,a.height=t.height,t.depthTexture.needsUpdate=!0),r?pe(t.depthTexture,0):fe(t.depthTexture,0);let o=i.__webglTexture,s=tt(t),c=r?l.TEXTURE_CUBE_MAP_POSITIVE_X+n:l.TEXTURE_2D,u=t.depthTexture.format===1027?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT;if(t.depthTexture.format===1026)nt(t)?g.framebufferTexture2DMultisampleEXT(l.FRAMEBUFFER,u,c,o,0,s):l.framebufferTexture2D(l.FRAMEBUFFER,u,c,o,0);else if(t.depthTexture.format===1027)nt(t)?g.framebufferTexture2DMultisampleEXT(l.FRAMEBUFFER,u,c,o,0,s):l.framebufferTexture2D(l.FRAMEBUFFER,u,c,o,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function Ee(e){let t=f.get(e),n=e.isWebGLCubeRenderTarget===!0;if(t.__boundDepthTexture!==e.depthTexture){let n=e.depthTexture;if(t.__depthDisposeCallback&&t.__depthDisposeCallback(),n){let e=()=>{delete t.__boundDepthTexture,delete t.__depthDisposeCallback,n.removeEventListener(`dispose`,e)};n.addEventListener(`dispose`,e),t.__depthDisposeCallback=e}t.__boundDepthTexture=n}if(e.depthTexture&&!t.__autoAllocateDepthBuffer){if(n)for(let n=0;n<6;n++)Te(t.__webglFramebuffer[n],e,n);else e.texture.mipmaps.length>0?Te(t.__webglFramebuffer[0],e,0):Te(t.__webglFramebuffer,e,0)}else if(n){t.__webglDepthbuffer=[];for(let n=0;n<6;n++)if(d.bindFramebuffer(l.FRAMEBUFFER,t.__webglFramebuffer[n]),t.__webglDepthbuffer[n]===void 0)t.__webglDepthbuffer[n]=l.createRenderbuffer(),we(t.__webglDepthbuffer[n],e,!1);else{let r=e.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT,i=t.__webglDepthbuffer[n];l.bindRenderbuffer(l.RENDERBUFFER,i),l.framebufferRenderbuffer(l.FRAMEBUFFER,r,l.RENDERBUFFER,i)}}else if(e.texture.mipmaps.length>0?d.bindFramebuffer(l.FRAMEBUFFER,t.__webglFramebuffer[0]):d.bindFramebuffer(l.FRAMEBUFFER,t.__webglFramebuffer),t.__webglDepthbuffer===void 0)t.__webglDepthbuffer=l.createRenderbuffer(),we(t.__webglDepthbuffer,e,!1);else{let n=e.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT,r=t.__webglDepthbuffer;l.bindRenderbuffer(l.RENDERBUFFER,r),l.framebufferRenderbuffer(l.FRAMEBUFFER,n,l.RENDERBUFFER,r)}d.bindFramebuffer(l.FRAMEBUFFER,null)}let et=[];function tt(e){return Math.min(p.maxSamples,e.samples)}function nt(e){let t=f.get(e);return e.samples>0&&u.has(`WEBGL_multisampled_render_to_texture`)===!0&&t.__useRenderToTexture!==!1}function rt(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(bn.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&L(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):R(`WebGLTextures: Unsupported texture color space:`,n)),t}function it(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(v.width=e.naturalWidth||e.width,v.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(v.width=e.displayWidth,v.height=e.displayHeight):(v.width=e.width,v.height=e.height),v}this.allocateTextureUnit=function(){let e=ue;return e>=p.maxTextures&&L(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+p.maxTextures),ue+=1,e},this.resetTextureUnits=function(){ue=0},this.getTextureUnits=function(){return ue},this.setTextureUnits=function(e){ue=e},this.setTexture2D=fe,this.setTexture2DArray=function(e,t){let n=f.get(e);e.isRenderTargetTexture===!1&&e.version>0&&n.__version!==e.version?xe(n,e,t):(e.isExternalTexture&&(n.__webglTexture=e.sourceTexture?e.sourceTexture:null),d.bindTexture(l.TEXTURE_2D_ARRAY,n.__webglTexture,l.TEXTURE0+t))},this.setTexture3D=function(e,t){let n=f.get(e);e.isRenderTargetTexture===!1&&e.version>0&&n.__version!==e.version?xe(n,e,t):d.bindTexture(l.TEXTURE_3D,n.__webglTexture,l.TEXTURE0+t)},this.setTextureCube=pe,this.rebindTextures=function(e,t,n){let r=f.get(e);t!==void 0&&Ce(r.__webglFramebuffer,e,e.texture,l.COLOR_ATTACHMENT0,l.TEXTURE_2D,0),n!==void 0&&Ee(e)},this.setupRenderTarget=function(e){let t=e.texture,n=f.get(e),r=f.get(t);e.addEventListener(`dispose`,ie),ne(e);let i=e.textures,a=e.isWebGLCubeRenderTarget===!0,o=i.length>1;if(o||(r.__webglTexture===void 0&&(r.__webglTexture=l.createTexture()),r.__version=t.version,h.memory.textures++),a){n.__webglFramebuffer=[];for(let e=0;e<6;e++)if(t.mipmaps.length>0){n.__webglFramebuffer[e]=[];for(let r=0;r<t.mipmaps.length;r++)n.__webglFramebuffer[e][r]=l.createFramebuffer()}else n.__webglFramebuffer[e]=l.createFramebuffer()}else{if(t.mipmaps.length>0){n.__webglFramebuffer=[];for(let e=0;e<t.mipmaps.length;e++)n.__webglFramebuffer[e]=l.createFramebuffer()}else n.__webglFramebuffer=l.createFramebuffer();if(o)for(let e=0,t=i.length;e<t;e++){let t=f.get(i[e]);t.__webglTexture===void 0&&(t.__webglTexture=l.createTexture(),h.memory.textures++)}if(e.samples>0&&nt(e)===!1){n.__webglMultisampledFramebuffer=l.createFramebuffer(),n.__webglColorRenderbuffer=[],d.bindFramebuffer(l.FRAMEBUFFER,n.__webglMultisampledFramebuffer);for(let t=0;t<i.length;t++){let r=i[t];n.__webglColorRenderbuffer[t]=l.createRenderbuffer(),l.bindRenderbuffer(l.RENDERBUFFER,n.__webglColorRenderbuffer[t]);let a=m.convert(r.format,r.colorSpace),o=m.convert(r.type),s=j(r.internalFormat,a,o,r.normalized,r.colorSpace,e.isXRRenderTarget===!0),c=tt(e);l.renderbufferStorageMultisample(l.RENDERBUFFER,c,s,e.width,e.height),l.framebufferRenderbuffer(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0+t,l.RENDERBUFFER,n.__webglColorRenderbuffer[t])}l.bindRenderbuffer(l.RENDERBUFFER,null),e.depthBuffer&&(n.__webglDepthRenderbuffer=l.createRenderbuffer(),we(n.__webglDepthRenderbuffer,e,!0)),d.bindFramebuffer(l.FRAMEBUFFER,null)}}if(a){d.bindTexture(l.TEXTURE_CUBE_MAP,r.__webglTexture),_e(l.TEXTURE_CUBE_MAP,t);for(let r=0;r<6;r++)if(t.mipmaps.length>0)for(let i=0;i<t.mipmaps.length;i++)Ce(n.__webglFramebuffer[r][i],e,t,l.COLOR_ATTACHMENT0,l.TEXTURE_CUBE_MAP_POSITIVE_X+r,i);else Ce(n.__webglFramebuffer[r],e,t,l.COLOR_ATTACHMENT0,l.TEXTURE_CUBE_MAP_POSITIVE_X+r,0);k(t)?A(l.TEXTURE_CUBE_MAP):t.mipmaps.length>0&&l.texParameteri(l.TEXTURE_CUBE_MAP,l.TEXTURE_MAX_LEVEL,t.mipmaps.length-1),d.unbindTexture()}else if(o){for(let t=0,r=i.length;t<r;t++){let r=i[t],a=f.get(r),o=l.TEXTURE_2D;(e.isWebGL3DRenderTarget||e.isWebGLArrayRenderTarget)&&(o=e.isWebGL3DRenderTarget?l.TEXTURE_3D:l.TEXTURE_2D_ARRAY),d.bindTexture(o,a.__webglTexture),_e(o,r),Ce(n.__webglFramebuffer,e,r,l.COLOR_ATTACHMENT0+t,o,0),k(r)&&A(o)}d.unbindTexture()}else{let i=l.TEXTURE_2D;if((e.isWebGL3DRenderTarget||e.isWebGLArrayRenderTarget)&&(i=e.isWebGL3DRenderTarget?l.TEXTURE_3D:l.TEXTURE_2D_ARRAY),d.bindTexture(i,r.__webglTexture),_e(i,t),t.mipmaps.length>0)for(let r=0;r<t.mipmaps.length;r++)Ce(n.__webglFramebuffer[r],e,t,l.COLOR_ATTACHMENT0,i,r);else Ce(n.__webglFramebuffer,e,t,l.COLOR_ATTACHMENT0,i,0);k(t)?A(i):t.mipmaps.length>0&&l.texParameteri(i,l.TEXTURE_MAX_LEVEL,t.mipmaps.length-1),d.unbindTexture()}e.depthBuffer&&Ee(e)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let n=0,r=t.length;n<r;n++){let r=t[n];if(k(r)&&r.mipmapsAutoUpdate===!0){let t=ee(e),n=f.get(r).__webglTexture;d.bindTexture(t,n),A(t),d.unbindTexture()}}},this.updateMultisampleRenderTarget=function(e){if(e.samples>0){if(nt(e)===!1){let t=e.textures,n=e.width,r=e.height,i=l.COLOR_BUFFER_BIT,a=e.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT,o=f.get(e),s=t.length>1;if(s)for(let e=0;e<t.length;e++)d.bindFramebuffer(l.FRAMEBUFFER,o.__webglMultisampledFramebuffer),l.framebufferRenderbuffer(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0+e,l.RENDERBUFFER,null),d.bindFramebuffer(l.FRAMEBUFFER,o.__webglFramebuffer),l.framebufferTexture2D(l.DRAW_FRAMEBUFFER,l.COLOR_ATTACHMENT0+e,l.TEXTURE_2D,null,0);d.bindFramebuffer(l.READ_FRAMEBUFFER,o.__webglMultisampledFramebuffer),e.texture.mipmaps.length>0?d.bindFramebuffer(l.DRAW_FRAMEBUFFER,o.__webglFramebuffer[0]):d.bindFramebuffer(l.DRAW_FRAMEBUFFER,o.__webglFramebuffer);for(let c=0;c<t.length;c++){if(e.resolveDepthBuffer&&(e.depthBuffer&&(i|=l.DEPTH_BUFFER_BIT),e.stencilBuffer&&e.resolveStencilBuffer&&(i|=l.STENCIL_BUFFER_BIT)),s){l.framebufferRenderbuffer(l.READ_FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.RENDERBUFFER,o.__webglColorRenderbuffer[c]);let e=f.get(t[c]).__webglTexture;l.framebufferTexture2D(l.DRAW_FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.TEXTURE_2D,e,0)}l.blitFramebuffer(0,0,n,r,0,0,n,r,i,l.NEAREST),_===!0&&(et.length=0,et.push(l.COLOR_ATTACHMENT0+c),e.depthBuffer&&e.storeMultisampledDepthBuffer===!1&&et.push(a),l.invalidateFramebuffer(l.READ_FRAMEBUFFER,et))}if(d.bindFramebuffer(l.READ_FRAMEBUFFER,null),d.bindFramebuffer(l.DRAW_FRAMEBUFFER,null),s)for(let e=0;e<t.length;e++){d.bindFramebuffer(l.FRAMEBUFFER,o.__webglMultisampledFramebuffer),l.framebufferRenderbuffer(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0+e,l.RENDERBUFFER,o.__webglColorRenderbuffer[e]);let n=f.get(t[e]).__webglTexture;d.bindFramebuffer(l.FRAMEBUFFER,o.__webglFramebuffer),l.framebufferTexture2D(l.DRAW_FRAMEBUFFER,l.COLOR_ATTACHMENT0+e,l.TEXTURE_2D,n,0)}d.bindFramebuffer(l.DRAW_FRAMEBUFFER,o.__webglMultisampledFramebuffer)}else if(e.depthBuffer&&e.storeMultisampledDepthBuffer===!1&&_){let t=e.stencilBuffer?l.DEPTH_STENCIL_ATTACHMENT:l.DEPTH_ATTACHMENT;l.invalidateFramebuffer(l.DRAW_FRAMEBUFFER,[t])}}},this.setupDepthRenderbuffer=Ee,this.setupFrameBufferTexture=Ce,this.useMultisampledRTT=nt,this.dispose=function(){for(let e of C){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?oe(t):ae(t))}C.clear(),b.clear()}}function d_(e,t){return{convert:function(n,r=``){let i,a=bn.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var f_=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,p_=`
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

}`,m_=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new xc(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new ul({vertexShader:f_,fragmentShader:p_,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Ts(new Ec(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},h_=class extends nn{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,u=null,d=null,f=null,p=null,h=null,g=typeof XRWebGLBinding<`u`,_=new m_,v={},b=t.getContextAttributes(),x=null,S=null,C=[],D=[],O=new B,k=null,A=null,ee=new xu;ee.viewport=new ir;let j=new xu;j.viewport=new ir;let te=[ee,j],M=new td,ne=null,N=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=C[e];return t===void 0&&(t=new mi,C[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=C[e];return t===void 0&&(t=new mi,C[e]=t),t.getGripSpace()},this.getHand=function(e){let t=C[e];return t===void 0&&(t=new mi,C[e]=t),t.getHandSpace()};function re(e){let t=D.indexOf(e.inputSource);if(t===-1)return;let n=C[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function ie(){r.removeEventListener(`select`,re),r.removeEventListener(`selectstart`,re),r.removeEventListener(`selectend`,re),r.removeEventListener(`squeeze`,re),r.removeEventListener(`squeezestart`,re),r.removeEventListener(`squeezeend`,re),r.removeEventListener(`end`,ie),r.removeEventListener(`inputsourceschange`,ae);for(let e=0;e<C.length;e++){let t=D[e];t!==null&&(D[e]=null,C[e].disconnect(t))}ne=null,N=null,_.reset();for(let e in v)delete v[e];if(e.setRenderTarget(x),p=null,f=null,d=null,r=null,S=null,le.stop(),n.isPresenting=!1,e.setPixelRatio(k),e.setSize(O.width,O.height,!1),A!==null){let e=A.camera;e.fov=A.fov,e.zoom=A.zoom,e.updateProjectionMatrix(),A=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&L(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&L(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return f===null?p:f},this.getBinding=function(){return d===null&&g&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return h},this.getSession=function(){return r},this.setSession=async function(u){if((r=u)!==null){if(x=e.getRenderTarget(),r.addEventListener(`select`,re),r.addEventListener(`selectstart`,re),r.addEventListener(`selectend`,re),r.addEventListener(`squeeze`,re),r.addEventListener(`squeezestart`,re),r.addEventListener(`squeezeend`,re),r.addEventListener(`end`,ie),r.addEventListener(`inputsourceschange`,ae),b.xrCompatible!==!0&&await t.makeXRCompatible(),k=e.getPixelRatio(),e.getSize(O),g&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;b.depth&&(o=b.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=b.stencil?E:T,a=b.stencil?y:m);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};d=this.getBinding(),f=d.createProjectionLayer(s),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),S=new or(f.textureWidth,f.textureHeight,{format:w,type:l,depthTexture:new yc(f.textureWidth,f.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:b.stencil,colorSpace:e.outputColorSpace,samples:b.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let n={antialias:b.antialias,alpha:!0,depth:b.depth,stencil:b.stencil,framebufferScaleFactor:i};p=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),S=new or(p.framebufferWidth,p.framebufferHeight,{format:w,type:l,colorSpace:e.outputColorSpace,stencilBuffer:b.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),le.setContext(r),le.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()};function ae(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=D.indexOf(n);r>=0&&(D[r]=null,C[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=D.indexOf(n);if(r===-1){for(let e=0;e<C.length;e++)if(e>=D.length){D.push(n),r=e;break}else if(D[e]===null){D[e]=n,r=e;break}if(r===-1)break}let i=C[r];i&&i.connect(n)}}function oe(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;_.texture!==null&&(_.depthNear>0&&(t=_.depthNear),_.depthFar>0&&(n=_.depthFar)),M.near=j.near=ee.near=t,M.far=j.far=ee.far=n,(ne!==M.near||N!==M.far)&&(r.updateRenderState({depthNear:M.near,depthFar:M.far}),ne=M.near,N=M.far),M.layers.mask=e.layers.mask|6,ee.layers.mask=M.layers.mask&-5,j.layers.mask=M.layers.mask&-3;let i=e.parent,a=M.cameras;oe(M,i);for(let e=0;e<a.length;e++)oe(a[e],i);M.projectionMatrix.copy(ee.projectionMatrix),M.projectionMatrixInverse.copy(ee.projectionMatrixInverse),A===null&&e.isPerspectiveCamera&&(A={camera:e,fov:e.fov,zoom:e.zoom}),se(e,M,i)};function se(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=on*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return M},this.getFoveation=function(){if(f!==null||p!==null)return s},this.setFoveation=function(e){s=e,f!==null&&(f.fixedFoveation=e),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=e)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(M)},this.getCameraTexture=function(e){return v[e]};let ce=null,le=new md;le.setAnimationLoop(function(t,i){if(u=i.getViewerPose(c||a),h=i,u!==null){let t=u.views;p!==null&&(e.setRenderTargetFramebuffer(S,p.framebuffer),e.setRenderTarget(S));let i=!1;t.length!==M.cameras.length&&(M.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(p!==null)a=p.getViewport(r);else{let t=d.getViewSubImage(f,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(S,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(S))}let o=te[n];o===void 0&&(o=new xu,o.layers.enable(n),o.viewport=new ir,te[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(M.matrix.copy(o.matrix),M.matrix.decompose(M.position,M.quaternion,M.scale)),i===!0&&M.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&g){d=n.getBinding();let e=d.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&_.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&g){e.state.unbindTexture(),d=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=v[n];e||(e=new xc,v[n]=e);let t=d.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<C.length;e++){let t=D[e],n=C[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}ce&&ce(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),h=null}),this.setAnimationLoop=function(e){ce=e},this.dispose=function(){}}},g_=new lr,__=new H;__.set(-1,0,0,0,1,0,0,0,1);function v_(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(g_.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(__),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function i(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function a(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function o(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function s(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,ol(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,c,l,u,d){c.isNodeMaterial?c.uniformsNeedUpdate=!1:c.isMeshBasicMaterial?r(e,c):c.isMeshLambertMaterial?(r(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshToonMaterial?(r(e,c),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,c)):c.isMeshPhongMaterial?(r(e,c),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshStandardMaterial?(r(e,c),o(e,c),c.isMeshPhysicalMaterial&&s(e,c,d)):c.isMeshMatcapMaterial?(r(e,c),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,c)):c.isMeshDepthMaterial?r(e,c):c.isMeshDistanceMaterial?(r(e,c),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,c)):c.isMeshNormalMaterial?r(e,c):c.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,c),c.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,c)):c.isPointsMaterial?i(e,c,l,u):c.isSpriteMaterial?a(e,c):c.isShadowMaterial?(e.color.value.copy(c.color),e.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}}}function y_(e,t,n,r){let i={},a={};function o(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)s(t[n],e,n,a);else s(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function s(t,n,r,i){if(l(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=f(i,!0);c(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else c(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function c(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function l(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)u(i[n],e,n)===!0&&(t=!0);return t}return u(i,r,a)}function u(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function d(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=f(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function f(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?L(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):L(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function p(t){let n=t.target;n.removeEventListener(`dispose`,p),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(d(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,p));let l=s.program;r.updateUBOMapping(n,l);let u=t.render.frame;a[n.id]!==u&&(o(n),a[n.id]=u)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var b_=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),x_=null;function S_(){return x_===null&&(x_=new tc(b_,16,16,k,g),x_.name=`DFG_LUT`,x_.minFilter=o,x_.magFilter=o,x_.wrapS=t,x_.wrapT=t,x_.generateMipmaps=!1,x_.needsUpdate=!0),x_}var C_=class{constructor(e={}){let{canvas:t=St(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:u=!1,powerPreference:d=`default`,failIfMajorPerformanceCaveat:p=!1,reversedDepthBuffer:h=!1,outputBufferType:b=l}=e;this.isWebGLRenderer=!0;let x;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);x=n.getContextAttributes().alpha}else x=a;let S=b,C=new Set([ee,A,O]),w=new Set([l,m,f,y,_,v]),T=new Uint32Array(4),E=new Int32Array(4),D={textures:[],min:[],max:[],resolution:[],intensity:[]},k=null,j=null,te=[],M=[],ne=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let N=this,re=!1,ie=null,ae=null,oe=null,se=null;this._outputColorSpace=pt;let ce=0,le=0,ue=null,de=-1,fe=null,pe=new ir,me=new ir,he=null,ge=new U(0),_e=0,ve=t.width,ye=t.height,be=1,xe=null,Se=null,Ce=new ir(0,0,ve,ye),we=new ir(0,0,ve,ye),Te=!1,Ee=new mc,et=new gc,tt=!1,nt=!1,rt=new lr,it=new V,at=new ir,ot={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},st=!1;function ct(){return ue===null?be:1}let P=n;function lt(e,n){return t.getContext(e,n)}let ut,dt,F,ft,I,mt,ht,gt,_t,yt,bt,xt,Ct,Tt,Et,tn,nn,rn,an,on,sn,z,cn;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:u,powerPreference:d,failIfMajorPerformanceCaveat:p};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r188`),t.addEventListener(`webglcontextlost`,dn,!1),t.addEventListener(`webglcontextrestored`,fn,!1),t.addEventListener(`webglcontextcreationerror`,pn,!1),P===null){let t=`webgl2`;if((P=lt(t,e))===null)throw lt(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}ln()}catch(e){throw t.removeEventListener(`webglcontextlost`,dn,!1),t.removeEventListener(`webglcontextrestored`,fn,!1),t.removeEventListener(`webglcontextcreationerror`,pn,!1),R(`WebGLRenderer: `+e.message),e}function ln(){ut=new wf(P),ut.init(),sn=new d_(P,ut),dt=new lf(P,ut,e,sn),F=new l_(P,ut),dt.reversedDepthBuffer&&h&&F.buffers.depth.setReversed(!0),ae=P.createFramebuffer(),oe=P.createFramebuffer(),se=P.createFramebuffer(),ft=new ep(P),I=new gg,mt=new u_(P,ut,F,I,dt,sn,ft),ht=new Cf(N),gt=new hd(P),z=new sf(P,gt),_t=new Tf(P,gt,ft,z),yt=new np(P,_t,gt,z,ft),rn=new tp(P,dt,mt),Et=new uf(I),bt=new hg(N,ht,ut,dt,z,Et),xt=new v_(N,I),Ct=new bg,Tt=new e_(ut),nn=new of(N,ht,F,yt,x,s),tn=new c_(N,yt,dt),cn=new y_(P,ft,dt,F),an=new cf(P,ut,ft),on=new Ef(P,ut,ft),ft.programs=bt.programs,N.capabilities=dt,N.extensions=ut,N.properties=I,N.renderLists=Ct,N.shadowMap=tn,N.state=F,N.info=ft}S!==1009&&(ne=new ip(S,t.width,t.height,o,r,i));let un=new h_(N,P);this.xr=un,this.getContext=function(){return P},this.getContextAttributes=function(){return P.getContextAttributes()},this.forceContextLoss=function(){let e=ut.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=ut.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return be},this.setPixelRatio=function(e){e!==void 0&&e!==be&&(be=e,this.setSize(ve,ye,!1))},this.getSize=function(e){return e.set(ve,ye)},this.setSize=function(e,n,r=!0){un.isPresenting?L(`WebGLRenderer: Can't change size while VR device is presenting.`):(ve=e,ye=n,t.width=Math.floor(e*be),t.height=Math.floor(n*be),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),ne!==null&&ne.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ve*be,ye*be).floor()},this.setDrawingBufferSize=function(e,n,r){ve=e,ye=n,be=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),ne!==null&&ne.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(S===1009)R(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){L(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}ne.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(pe)},this.getViewport=function(e){return e.copy(Ce)},this.setViewport=function(e,t,n,r){e.isVector4?Ce.set(e.x,e.y,e.z,e.w):Ce.set(e,t,n,r),F.viewport(pe.copy(Ce).multiplyScalar(ct()).round())},this.getScissor=function(e){return e.copy(we)},this.setScissor=function(e,t,n,r){e.isVector4?we.set(e.x,e.y,e.z,e.w):we.set(e,t,n,r),F.scissor(me.copy(we).multiplyScalar(ct()).round())},this.getScissorTest=function(){return Te},this.setScissorTest=function(e){F.setScissorTest(Te=e)},this.setOpaqueSort=function(e){xe=e},this.setTransparentSort=function(e){Se=e},this.getClearColor=function(e){return e.copy(nn.getClearColor())},this.setClearColor=function(){nn.setClearColor(...arguments)},this.getClearAlpha=function(){return nn.getClearAlpha()},this.setClearAlpha=function(){nn.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(ue!==null){let t=ue.texture.format;e=C.has(t)}if(e){let e=ue.texture.type,t=w.has(e),n=nn.getClearColor(),r=nn.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(T[0]=i,T[1]=a,T[2]=o,T[3]=r,P.clearBufferuiv(P.COLOR,0,T)):(E[0]=i,E[1]=a,E[2]=o,E[3]=r,P.clearBufferiv(P.COLOR,0,E))}else r|=P.COLOR_BUFFER_BIT}t&&(r|=P.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=P.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&P.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),ie=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,dn,!1),t.removeEventListener(`webglcontextrestored`,fn,!1),t.removeEventListener(`webglcontextcreationerror`,pn,!1),ne!==null&&ne.dispose(),nn.dispose(),Ct.dispose(),Tt.dispose(),mt.dispose(),I.dispose(),ht.dispose(),yt.dispose(),_t.dispose(),z.dispose(),cn.dispose(),bt.dispose(),un.dispose(),un.removeEventListener(`sessionstart`,gn),un.removeEventListener(`sessionend`,H),_n.stop()};function dn(e){e.preventDefault(),wt(`WebGLRenderer: Context Lost.`),re=!0}function fn(){wt(`WebGLRenderer: Context Restored.`),re=!1;let e=ft.autoReset,t=tn.enabled,n=tn.autoUpdate,r=tn.needsUpdate,i=tn.type;ln(),ft.autoReset=e,tn.enabled=t,tn.autoUpdate=n,tn.needsUpdate=r,tn.type=i}function pn(e){R(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function B(e){let t=e.target;t.removeEventListener(`dispose`,B),function(e){(function(e){let t=I.get(e).programs;t!==void 0&&(t.forEach(function(e){bt.releaseProgram(e)}),e.isShaderMaterial||e.isNodeMaterial)&&bt.releaseShaderCache(e)})(e),I.remove(e)}(t)}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=ot);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=nr(e,t,n,r,i);F.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=_t.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;z.setup(i,r,s,n,c);let h,g=an;if(c!==null&&(h=gt.get(c),(g=on).setIndex(h)),i.isMesh)r.wireframe===!0?(F.setLineWidth(r.wireframeLinewidth*ct()),g.setMode(P.LINES)):g.setMode(P.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),F.setLineWidth(e*ct()),i.isLineSegments?g.setMode(P.LINES):i.isLineLoop?g.setMode(P.LINE_LOOP):g.setMode(P.LINE_STRIP)}else i.isPoints?g.setMode(P.POINTS):i.isSprite&&g.setMode(P.TRIANGLES);if(i.isBatchedMesh){if(ut.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?gt.get(c).bytesPerElement:1,o=I.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(P,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function mn(e,t,n,r){ie!==null&&e.isNodeMaterial&&ie.setObject(r,e),tt===!0&&Et.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Tn(e,t,r),e.side=0,e.needsUpdate=!0,Tn(e,t,r),e.side=2):Tn(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),ie!==null&&ie.renderStart(e,t,n),j=Tt.get(n),j.init(t),M.push(j),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(j.pushLight(e),e.castShadow&&j.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(j.pushLight(e),e.castShadow&&j.pushShadow(e))}),j.setupLights(),ie!==null&&ie.updateLights(j.state.lightsArray),nt=this.localClippingEnabled,(tt=Et.init(this.clippingPlanes,nt))===!0&&Et.setGlobalState(this.clippingPlanes,t),ie!==null&&tn.render(j.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];mn(o,n,t,e),r.add(o)}else mn(i,n,t,e),r.add(i)}}),j=M.pop(),ie!==null&&ie.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=I.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}ut.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let hn=null;function gn(){_n.stop()}function H(){_n.start()}let _n=new md;_n.setAnimationLoop(function(e){hn&&hn(e)}),typeof self<`u`&&_n.setContext(self),this.setAnimationLoop=function(e){hn=e,un.setAnimationLoop(e),e===null?_n.stop():_n.start()},un.addEventListener(`sessionstart`,gn),un.addEventListener(`sessionend`,H),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){R(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(re===!0)return;ie!==null&&ie.renderStart(e,t);let n=un.enabled===!0&&un.isPresenting===!0,r=ne!==null&&(ue===null||n)&&ne.begin(N,ue);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),un.enabled===!0&&un.isPresenting===!0&&(ne===null||ne.isCompositing()===!1)&&(un.cameraAutoUpdate===!0&&un.updateCamera(t),t=un.getCamera()),e.isScene===!0&&e.onBeforeRender(N,e,t,ue),j=Tt.get(e,M.length),j.init(t),j.state.textureUnits=mt.getTextureUnits(),M.push(j),rt.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?et.setFromArrayCamera(t):Ee.setFromProjectionMatrix(rt,vt,t.reversedDepth),nt=this.localClippingEnabled,tt=Et.init(this.clippingPlanes,nt),k=Ct.get(e,te.length),k.init(),te.push(k),this.info.render.frame++,un.enabled===!0&&un.isPresenting===!0){let e=N.xr.getDepthSensingMesh();e!==null&&vn(e,t,-1/0,N.sortObjects)}vn(e,t,0,N.sortObjects),k.finish(),ie!==null&&ie.updateLights(j.state.lightsArray),N.sortObjects===!0&&k.sort(xe,Se),(st=un.enabled===!1||un.isPresenting===!1||un.hasDepthSensing()===!1)&&nn.addToRenderList(k,e),this.info.autoReset===!0&&this.info.reset(),tt===!0&&Et.beginShadows();let i=j.state.shadowsArray;if(tn.render(i,e,t),tt===!0&&Et.endShadows(),(r&&ne.hasRenderPass())===!1){let n=k.opaque,r=k.transmissive;if(j.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)xn(n,r,e,i[t]);st&&nn.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];yn(k,e,n,n.viewport)}}else r.length>0&&xn(n,r,e,t),st&&nn.render(e),yn(k,e,t)}ue!==null&&le===0&&(mt.updateMultisampleRenderTarget(ue),mt.updateRenderTargetMipmap(ue)),r&&ne.end(N),e.isScene===!0&&e.onAfterRender(N,e,t),z.resetDefaultState(),de=-1,fe=null,M.pop(),M.length>0?(j=M[M.length-1],mt.setTextureUnits(j.state.textureUnits),tt===!0&&Et.setGlobalState(N.clippingPlanes,j.state.camera)):j=null,te.pop(),k=te.length>0?te[te.length-1]:null,ie!==null&&ie.renderEnd()};function vn(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)j.pushLight(e),e.castShadow&&j.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?et:Ee;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&at.setFromMatrixPosition(e.matrixWorld).applyMatrix4(rt);let i=yt.update(e),a=e.material;a.visible&&k.push(e,i,a,n,at.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?et:Ee;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=yt.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),at.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),at.copy(e.boundingSphere.center)),at.applyMatrix4(e.matrixWorld).applyMatrix4(rt)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&k.push(e,i,c,n,at.z,s,t)}}else a.visible&&k.push(e,i,a,n,at.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)vn(i[e],t,n,r)}function yn(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;j.setupLightsView(n),tt===!0&&Et.setGlobalState(N.clippingPlanes,n),r&&F.viewport(pe.copy(r)),i.length>0&&Sn(i,t,n),a.length>0&&Sn(a,t,n),o.length>0&&Sn(o,t,n),F.buffers.depth.setTest(!0),F.buffers.depth.setMask(!0),F.buffers.color.setMask(!0),F.setPolygonOffset(!1)}function xn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(j.state.transmissionRenderTarget[r.id]===void 0){let e=ut.has(`EXT_color_buffer_half_float`)||ut.has(`EXT_color_buffer_float`);j.state.transmissionRenderTarget[r.id]=new or(1,1,{generateMipmaps:!0,type:e?g:l,minFilter:c,samples:Math.max(4,dt.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:bn.workingColorSpace})}let a=j.state.transmissionRenderTarget[r.id],o=r.viewport||pe;a.setSize(o.z*N.transmissionResolutionScale,o.w*N.transmissionResolutionScale);let s=N.getRenderTarget(),u=N.getActiveCubeFace(),d=N.getActiveMipmapLevel();N.setRenderTarget(a),N.getClearColor(ge),(_e=N.getClearAlpha())<1&&N.setClearColor(0xffffff,.5),N.clear(),st&&nn.render(n);let f=N.toneMapping;N.toneMapping=0;let p=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),j.setupLightsView(r),tt===!0&&Et.setGlobalState(N.clippingPlanes,r),Sn(e,n,r),mt.updateMultisampleRenderTarget(a),mt.updateRenderTargetMipmap(a),ut.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,Cn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(mt.updateMultisampleRenderTarget(a),mt.updateRenderTargetMipmap(a))}N.setRenderTarget(s,u,d),N.setClearColor(ge,_e),p!==void 0&&(r.viewport=p),N.toneMapping=f}function Sn(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&Cn(o,t,n,s,l,c)}}function Cn(e,t,n,r,i,a){ie!==null&&i.isNodeMaterial&&ie.setObject(e,i),e.onBeforeRender(N,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(N,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,N.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,N.renderBufferDirect(n,t,r,i,e,a),i.side=2):N.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(N,t,n,r,i,a)}function wn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Tn(e,t,n){t.isScene!==!0&&(t=ot);let r=I.get(e),i=j.state.lights,a=j.state.shadowsArray,o=i.state.version,s=bt.getParameters(e,i.state,a,t,n,j.state.lightProbeGridArray),c=bt.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=ht.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,B),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return tr(e,s),d}else s.uniforms=bt.getUniforms(e),ie!==null&&e.isNodeMaterial&&ie.build(e,n,s),e.onBeforeCompile(s,N),d=bt.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Et.uniform),tr(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=wn(j.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function En(e,t,n,r,i){let a=I.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Tn(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function er(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=ph.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function tr(e,t){let n=I.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function nr(e,t,n,r,i){t.isScene!==!0&&(t=ot),mt.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=ue===null?N.outputColorSpace:ue.isXRRenderTarget===!0?ue.texture.colorSpace:bn.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=ht.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(ue===null||ue.isXRRenderTarget===!0)&&(h=N.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=I.get(r),y=j.state.lights;if(tt===!0&&(nt===!0||e!==fe)){let t=e===fe&&r.id===de;Et.setState(r,e,t)}let b=!1,x=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Et.numPlanes||v.numIntersection!==Et.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===wn(j.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(x=!0):b=!0:b=!0:(b=!0,v.__version=r.version);let S=v.currentProgram;(b===!0||x===!0)&&(S=x===!0?En(r,t,i,s,h):Tn(r,t,i),ie&&r.isNodeMaterial&&ie.onUpdateProgram(r,S,v));let C=!1,w=!1,T=!1,E=S.getUniforms(),O=v.uniforms;if(F.useProgram(S.program)&&(T=w=C=!0),r.id!==de&&(de=r.id,w=!0),C||fe!==e){F.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),E.setValue(P,`projectionMatrix`,e.projectionMatrix),E.setValue(P,`viewMatrix`,e.matrixWorldInverse);let t=E.map.cameraPosition;t!==void 0&&t.setValue(P,it.setFromMatrixPosition(e.matrixWorld)),dt.logarithmicDepthBuffer&&E.setValue(P,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&E.setValue(P,`isOrthographic`,e.isOrthographicCamera===!0),fe!==e&&(fe=e,T=w=!0)}if(v.needsLights&&(y.state.sunShadowMap.length>0&&E.setValue(P,`sunShadowMap`,y.state.sunShadowMap,mt),y.state.directionalShadowMap.length>0&&E.setValue(P,`directionalShadowMap`,y.state.directionalShadowMap,mt),y.state.spotShadowMap.length>0&&E.setValue(P,`spotShadowMap`,y.state.spotShadowMap,mt),y.state.pointShadowMap.length>0&&E.setValue(P,`pointShadowMap`,y.state.pointShadowMap,mt)),i.isSkinnedMesh){E.setOptional(P,i,`bindMatrix`),E.setOptional(P,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),E.setValue(P,`boneTexture`,e.boneTexture,mt))}i.isBatchedMesh&&(E.setOptional(P,i,`batchingTexture`),E.setValue(P,`batchingTexture`,i._matricesTexture,mt),E.setOptional(P,i,`batchingIdTexture`),E.setValue(P,`batchingIdTexture`,i._indirectTexture,mt),E.setOptional(P,i,`batchingColorTexture`),i._colorsTexture!==null&&E.setValue(P,`batchingColorTexture`,i._colorsTexture,mt));let k=n.morphAttributes;if((k.position!==void 0||k.normal!==void 0||k.color!==void 0)&&rn.update(i,n,S),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,E.setValue(P,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(O.envMapIntensity.value=t.environmentIntensity),O.dfgLUT!==void 0&&(O.dfgLUT.value=S_()),w){if(E.setValue(P,`toneMappingExposure`,N.toneMappingExposure),v.needsLights&&rr(O,T),a&&r.fog===!0&&xt.refreshFogUniforms(O,a),xt.refreshMaterialUniforms(O,r,be,ye,j.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=D,t=0;for(let n of j.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,e.intensity[t]=n.intensity,t++);for(let n in e)e[n].length=t;O.probesSH.value=e.textures,O.probesMin.value=e.min,O.probesMax.value=e.max,O.probesResolution.value=e.resolution,O.probesIntensity.value=e.intensity}ph.upload(P,er(v),O,mt)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(ph.upload(P,er(v),O,mt),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&E.setValue(P,`center`,i.center),E.setValue(P,`modelViewMatrix`,i.modelViewMatrix),E.setValue(P,`normalMatrix`,i.normalMatrix),E.setValue(P,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];cn.update(n,S),cn.bind(n,S)}}return S}function rr(e,t){e.ambientLightColor.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}this.getActiveCubeFace=function(){return ce},this.getActiveMipmapLevel=function(){return le},this.getRenderTarget=function(){return ue},this.setRenderTargetTextures=function(e,t,n){let r=I.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),I.get(e.texture).__webglTexture=t,I.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=I.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){ue=e,ce=t,le=n;let r=null,i=!1,a=!1;if(e){let o=I.get(e);if(o.__useDefaultFramebuffer!==void 0){F.bindFramebuffer(P.FRAMEBUFFER,o.__webglFramebuffer),pe.copy(e.viewport),me.copy(e.scissor),he=e.scissorTest,F.viewport(pe),F.scissor(me),F.setScissorTest(he),de=-1;return}if(o.__webglFramebuffer===void 0)mt.setupRenderTarget(e);else if(o.__hasExternalTextures)mt.rebindTextures(e,I.get(e.texture).__webglTexture,I.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&I.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);mt.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=I.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&mt.useMultisampledRTT(e)===!1?I.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,pe.copy(e.viewport),me.copy(e.scissor),he=e.scissorTest}else pe.copy(Ce).multiplyScalar(be).round(),me.copy(we).multiplyScalar(be).round(),he=Te;if(n!==0&&(r=ae),F.bindFramebuffer(P.FRAMEBUFFER,r)&&F.drawBuffers(e,r),F.viewport(pe),F.scissor(me),F.setScissorTest(he),i){let r=I.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=I.get(e.textures[t]);P.framebufferTextureLayer(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=I.get(e.texture);P.framebufferTexture2D(P.FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,t.__webglTexture,n)}de=-1};function ar(e){let t=I.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=dt.textureFormatReadable(e.format),t.__typeReadable=dt.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){R(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=I.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){let o=F.getBoundFramebuffer(P.READ_FRAMEBUFFER);F.bindFramebuffer(P.READ_FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let u=ar(o);if(u.__formatReadable===!1){R(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){R(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&P.readPixels(t,n,r,i,sn.convert(c),sn.convert(l),a)}finally{F.bindFramebuffer(P.READ_FRAMEBUFFER,o)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=I.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){let o=F.getBoundFramebuffer(P.READ_FRAMEBUFFER);F.bindFramebuffer(P.READ_FRAMEBUFFER,c);let l=e.textures[s],u=l.format,d=l.type;e.textures.length>1&&P.readBuffer(P.COLOR_ATTACHMENT0+s);let f=ar(l);if(f.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(f.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let p=P.createBuffer();P.bindBuffer(P.PIXEL_PACK_BUFFER,p),P.bufferData(P.PIXEL_PACK_BUFFER,a.byteLength,P.STREAM_READ),P.readPixels(t,n,r,i,sn.convert(u),sn.convert(d),0),P.bindBuffer(P.PIXEL_PACK_BUFFER,null),F.bindFramebuffer(P.READ_FRAMEBUFFER,o);let m=P.fenceSync(P.SYNC_GPU_COMMANDS_COMPLETE,0);return P.flush(),await en(P,m,4),P.bindBuffer(P.PIXEL_PACK_BUFFER,p),P.getBufferSubData(P.PIXEL_PACK_BUFFER,0,a),P.bindBuffer(P.PIXEL_PACK_BUFFER,null),P.deleteBuffer(p),P.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;mt.setTexture2D(e,0),F.activeTexture(P.TEXTURE0),P.copyTexSubImage2D(P.TEXTURE_2D,n,0,0,o,s,i,a),F.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(e.width*t),s=Math.floor(e.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=sn.convert(t.format),_=sn.convert(t.type),v;t.isData3DTexture?(mt.setTexture3D(t,0),v=P.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(mt.setTexture2DArray(t,0),v=P.TEXTURE_2D_ARRAY):(mt.setTexture2D(t,0),v=P.TEXTURE_2D),F.activeTexture(P.TEXTURE0),F.pixelStorei(P.UNPACK_FLIP_Y_WEBGL,t.flipY),F.pixelStorei(P.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),F.pixelStorei(P.UNPACK_ALIGNMENT,t.unpackAlignment);let y=F.getParameter(P.UNPACK_ROW_LENGTH),b=F.getParameter(P.UNPACK_IMAGE_HEIGHT),x=F.getParameter(P.UNPACK_SKIP_PIXELS),S=F.getParameter(P.UNPACK_SKIP_ROWS),C=F.getParameter(P.UNPACK_SKIP_IMAGES);F.pixelStorei(P.UNPACK_ROW_LENGTH,h.width),F.pixelStorei(P.UNPACK_IMAGE_HEIGHT,h.height),F.pixelStorei(P.UNPACK_SKIP_PIXELS,l),F.pixelStorei(P.UNPACK_SKIP_ROWS,u),F.pixelStorei(P.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=I.get(e),r=I.get(t),h=I.get(n.__renderTarget),g=I.get(r.__renderTarget);F.bindFramebuffer(P.READ_FRAMEBUFFER,h.__webglFramebuffer),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,I.get(e).__webglTexture,i,d+n),P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,I.get(t).__webglTexture,a,m+n)),P.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,P.DEPTH_BUFFER_BIT,P.NEAREST);F.bindFramebuffer(P.READ_FRAMEBUFFER,null),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||I.has(e)){let n=I.get(e),r=I.get(t);F.bindFramebuffer(P.READ_FRAMEBUFFER,oe),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,se);for(let e=0;e<c;e++)w?P.framebufferTextureLayer(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):P.framebufferTexture2D(P.READ_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,n.__webglTexture,i),T?P.framebufferTextureLayer(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):P.framebufferTexture2D(P.DRAW_FRAMEBUFFER,P.COLOR_ATTACHMENT0,P.TEXTURE_2D,r.__webglTexture,a),i===0?T?P.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):P.copyTexSubImage2D(v,a,f,p,l,u,o,s):P.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,P.COLOR_BUFFER_BIT,P.NEAREST);F.bindFramebuffer(P.READ_FRAMEBUFFER,null),F.bindFramebuffer(P.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?P.compressedTexSubImage3D(v,a,f,p,m,h.width,h.height,c,g,h.data):P.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?P.compressedTexSubImage2D(P.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):P.texSubImage2D(P.TEXTURE_2D,a,f,p,o,s,g,_,h);F.pixelStorei(P.UNPACK_ROW_LENGTH,y),F.pixelStorei(P.UNPACK_IMAGE_HEIGHT,b),F.pixelStorei(P.UNPACK_SKIP_PIXELS,x),F.pixelStorei(P.UNPACK_SKIP_ROWS,S),F.pixelStorei(P.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&P.generateMipmap(v),F.unbindTexture()},this.initRenderTarget=function(e){I.get(e).__webglFramebuffer===void 0&&mt.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?mt.setTextureCube(e,0):e.isData3DTexture?mt.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?mt.setTexture2DArray(e,0):mt.setTexture2D(e,0),F.unbindTexture()},this.resetState=function(){ce=0,le=0,ue=null,F.reset(),z.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return vt}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=bn._getDrawingBufferColorSpace(e),t.unpackColorSpace=bn._getUnpackColorSpace()}},w_={title:`SKIPSTOP`,tagline:`Skip the streets. Stop the clock.`,storagePrefix:`skipstop.v1`},T_=Object.freeze({mouseSensitivity:1,invertY:!1,cameraMotion:`full`,fieldOfView:75,masterVolume:.7,quality:`high`,autoQuality:!0,alwaysSprint:!1}),E_={mouseSensitivity:{min:.2,max:3,step:.05},fieldOfView:{min:70,max:100,step:1},masterVolume:{min:0,max:1,step:.01}},e1=Object.freeze({full:1,reduced:.4,off:0}),t1=.0022;function n1(e,t,n,r){return Math.min(n,Math.max(t,typeof e==`number`&&Number.isFinite(e)?e:r))}function r1(e){let t=T_,n=e.cameraMotion,r=e.quality;return{mouseSensitivity:n1(e.mouseSensitivity,E_.mouseSensitivity.min,E_.mouseSensitivity.max,t.mouseSensitivity),invertY:typeof e.invertY==`boolean`?e.invertY:t.invertY,cameraMotion:n===`full`||n===`reduced`||n===`off`?n:t.cameraMotion,fieldOfView:n1(e.fieldOfView,E_.fieldOfView.min,E_.fieldOfView.max,t.fieldOfView),masterVolume:n1(e.masterVolume,E_.masterVolume.min,E_.masterVolume.max,t.masterVolume),quality:r===`high`||r===`medium`||r===`low`?r:t.quality,autoQuality:typeof e.autoQuality==`boolean`?e.autoQuality:t.autoQuality,alwaysSprint:typeof e.alwaysSprint==`boolean`?e.alwaysSprint:t.alwaysSprint}}var i1=class{storageKey;data;listeners=new Set;constructor(e){this.storageKey=e,this.data=r1(this.read())}get value(){return this.data}get motionScale(){return e1[this.data.cameraMotion]}set(e,t){let n=r1({...this.data,[e]:t});if(n[e]!==this.data[e]){this.data=n,this.write();for(let t of this.listeners)t(this.data,e)}}reset(){this.data={...T_},this.write();for(let e of this.listeners)e(this.data,null)}onChange(e){return this.listeners.add(e),()=>this.listeners.delete(e)}read(){try{let e=globalThis.localStorage?.getItem(this.storageKey);if(!e)return{};let t=JSON.parse(e);return t&&typeof t==`object`?t:{}}catch{return{}}}write(){try{globalThis.localStorage?.setItem(this.storageKey,JSON.stringify(this.data))}catch{}}},a1=Math.PI*2,o1=Math.PI/180;function s1(e=0,t=0,n=0){return{x:e,y:t,z:n}}function c1(e,t){return e.x=t.x,e.y=t.y,e.z=t.z,e}function l1(e,t,n){return e<t?t:e>n?n:e}function u1(e){return e<0?0:e>1?1:e}function G(e,t,n){return e+(t-e)*n}function d1(e,t,n){return e===t?0:u1((n-e)/(t-e))}function f1(e,t,n){let r=d1(e,t,n);return r*r*(3-2*r)}function p1(e,t,n){let r=t-e;return Math.abs(r)<=n?t:e+Math.sign(r)*n}function m1(e,t,n,r){return G(e,t,1-Math.exp(-n*r))}function h1(e,t){return function(e){return(e=(e+Math.PI)%a1)<0&&(e+=a1),e-Math.PI}(t-e)}function g1(e){let t=1-u1(e);return 1-t*t}function K(e,t,n,r,i,a){return{minX:e,minY:t,minZ:n,maxX:r,maxY:i,maxZ:a}}function _1(e){return-Math.sin(e)}function v1(e){return-Math.cos(e)}function y1(e){return Math.cos(e)}function b1(e){return-Math.sin(e)}function x1(e,t){return Math.atan2(-e,-t)}function S1(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}var C1=2,w1=8,T1=.25,E1=.6,e0=.5,t0=.05,n0=.14,r0=4,i0=14,a0=6e-4,o0=.006,s0=1/Math.sqrt(3),c0=class{sampleRate;white;pinkStereo;crunches;constructor(e,t=0x5c1b5709){this.sampleRate=e;let n=S1(t),r=Math.round(C1*e);this.white=new AudioBuffer({length:r,numberOfChannels:1,sampleRate:e});let i=this.white.getChannelData(0);for(let e=0;e<r;e++)i[e]=n()*2-1;let a=Math.round(w1*e),o=l0(n,a,e),s=l0(n,a,e),c=l0(n,a,e);for(let e=0;e<a;e++){let t=c[e]*E1;o[e]+=t,s[e]+=t}u0(o,T1),u0(s,T1),this.pinkStereo=new AudioBuffer({length:a,numberOfChannels:2,sampleRate:e}),this.pinkStereo.getChannelData(0).set(o),this.pinkStereo.getChannelData(1).set(s);let l=[];for(let t=0;t<r0;t++){let t=d0(n,e),r=new AudioBuffer({length:t.length,numberOfChannels:1,sampleRate:e});r.getChannelData(0).set(t),l.push(r)}this.crunches=l}};function l0(e,t,n){let r=Math.round(t0*n),i=Math.round(e0*n),a=new Float32Array(t+r),o=0,s=0,c=0,l=0,u=0,d=0,f=0;for(let t=-i;t<a.length;t++){let n=e()*2-1;o=.99886*o+n*.0555179,s=.99332*s+n*.0750759,c=.969*c+n*.153852,l=.8665*l+n*.3104856,u=.55*u+n*.5329522,d=-.7616*d-n*.016898,t>=0&&(a[t]=o+s+c+l+u+d+f+n*.5362),f=n*.115926}let p=a.subarray(0,t);for(let e=0;e<r;e++){let n=e/r*(Math.PI/2);p[e]=p[e]*Math.sin(n)+a[t+e]*Math.cos(n)}return p}function u0(e,t){let n=0;for(let t=0;t<e.length;t++)n+=e[t]*e[t];let r=t/Math.sqrt(n/e.length);for(let t=0;t<e.length;t++)e[t]*=r}function d0(e,t){let n=Math.round(n0*t),r=new Float32Array(n),i=Math.max(1,a0*t);for(let a=0;a<i0;a++){let o=a===0?0:e()**2.2*.8,s=Math.floor(o*n),c=(1-o)*(.4+.6*e()),l=(.002+.006*e())*t,u=.25+.6*e(),d=Math.min(n-s,Math.ceil(l*7)),f=0;for(let t=0;t<d;t++){f+=u*(e()*2-1-f);let n=Math.min(1,t/i);r[s+t]+=f*c*n*Math.exp(-t/l)}}let a=Math.round(o0*t),o=0;for(let e=0;e<n;e++)e>=n-a&&(r[e]*=(n-1-e)/a),o=Math.max(o,Math.abs(r[e]));if(o>0)for(let e=0;e<n;e++)r[e]/=o;return r}var q={FIXED_DT:1/120,HULL_HALF_WIDTH:.3,HULL_HEIGHT:1.8,HULL_HEIGHT_LOW:.9,EYE_HEIGHT:1.62,EYE_HEIGHT_LOW:.62,STEP_HEIGHT:.4,AIR_STEP_HEIGHT:.3,RUN_SPEED:5.6,SPRINT_SPEED:8.2,FLOW_BONUS_SPEED:1.8,CROUCH_SPEED:2.6,BACKWARD_FACTOR:.72,STRAFE_FACTOR:.88,GRAVITY_RISE:24,GRAVITY_FALL:32,JUMP_SPEED:7.8,JUMP_CUT_SPEED:3,TERMINAL_SPEED:55,COYOTE_TIME:.11,JUMP_BUFFER:.13,SLIDE_MIN_ENTRY_SPEED:4.5,SLIDE_BOOST:1.3,SLIDE_BOOST_MAX_SPEED:10.6,SLIDE_FRICTION:5,SLIDE_END_SPEED:3.4,SLIDE_MAX_TIME:1.7,WALLRUN_MIN_SPEED:5,WALLRUN_MAX_TIME:1.6,WALLRUN_SPEED:8.8,WALLRUN_DETECT_DIST:.9,WALLRUN_CLOSE_DIST:.42,WALLRUN_FAR_DROP:1.5,WALLRUN_FAR_WALL_AHEAD:3,WALLRUN_MAX_ENTRY_ANGLE_DEG:52,WALLRUN_MAX_FALL_SPEED:11,WALLRUN_VY_START:.9,WALLRUN_VY_END:-2.3,WALLRUN_ENTRY_VY_MAX:3.4,WALLJUMP_UP:7.4,WALLJUMP_PUSH:4.6,WALLRUN_CHAIN_MAX:3,WALLRUN_CHAIN_TIME_FACTOR:.75,VAULT_MIN_HEIGHT:.4,VAULT_MAX_HEIGHT:1.3,VAULT_MAX_DEPTH:2.4,VAULT_REACH_BASE:.7,VAULT_REACH_PER_SPEED:.11,VAULT_EXIT_MIN_SPEED:6,MANTLE_MIN_HEIGHT:.3,MANTLE_MAX_HEIGHT:2.05,MANTLE_REACH:.45,GROUND_ACCEL:44,GROUND_ACCEL_TOP_FACTOR:.24,GROUND_GRIP:46,GROUND_BRAKE:58,GROUND_FRICTION:30,OVERSPEED_DECAY:3.2,AIR_ACCEL:7.5,AIR_BASE_SPEED:4.2,FLOW_BUILD_RATE:.3,FLOW_DECAY_RATE:1.6,FLOW_KEEP_SPEED:7.2,FLOW_GAIN_VAULT:.15,FLOW_GAIN_WALLRUN:.2,FLOW_GAIN_SLIDE:.1,FLOW_GAIN_MANTLE:.05,SLIDE_MIN_TIME:.3,SLIDE_BOOST_COOLDOWN:1.4,SLIDE_STEER_RATE:1.4,WALLRUN_ACCEL:6,WALLRUN_MIN_KEEP_SPEED:7.2,WALLRUN_VY_RATE:14,WALLRUN_MIN_AIR_TIME:.06,WALL_COYOTE_TIME:.14,WALLRUN_MAX_AWAY_ANGLE_DEG:15,WALLJUMP_DOUBLE_TAP_GUARD:.35,VAULT_MIN_TIME:.26,VAULT_MAX_TIME:.5,VAULT_BUFFER:.25,MANTLE_RISE_SPEED:4.4,MANTLE_MIN_TIME:.2,MANTLE_MAX_TIME:.62,MANTLE_COOLDOWN:.2,LAND_MEDIUM_SPEED:12.5,LAND_HARD_SPEED:19,LAND_MEDIUM_KEEP:.86,LAND_HARD_KEEP:.5,PITCH_LIMIT:1.54,STRIDE_LENGTH_RUN:1.55,STRIDE_LENGTH_SPRINT:2.25,STRIDE_CROUCH_FACTOR:.6,STEP_OFFSET_DECAY:14,AIR_STEP_MAX_RISE_SPEED:2,CORNER_SLIP:.08,BONK_MIN_SPEED:4,FLOW_LOSS_HARD_LANDING:.5,INTERACT_LOOK_SPEED:1.5,WALLRUN_ENTRY_VY_MIN:-1.5,WALLRUN_STICK_SPEED:6,WALLRUN_RELEASE_TIME:.12,WALLRUN_STRAFE_OFF_TIME:.18,WALLRUN_TIMEOUT_PUSH:1.2,WALLRUN_END_SPEED:3,WALLRUN_LAND_CLEARANCE:.5,WALLRUN_MIN_WALL_AHEAD:.3,VAULT_CLEARANCE:.05,VAULT_MIN_DROP_BEHIND:.25,VAULT_LANDING_RUN:.8,VAULT_EXIT_FALL_SPEED:1,MANTLE_OVER_TIME:.15,MANTLE_LEDGE_INSET:.1,MANTLE_AIM_ANGLE_DEG:60},f0=.001,p0=.004,m0=.03;function h0(e,t,n,r,i){let a=t+r,o=a+i,s=o+p0;return e.setValueAtTime(0,t),n<=0||(e.linearRampToValueAtTime(n,a),e.exponentialRampToValueAtTime(n*f0,o),e.linearRampToValueAtTime(0,s)),s}function g0(e,t,n,r,i){e.setValueAtTime(n,t),e.exponentialRampToValueAtTime(r,t+i)}var _0=class{param;fromValue;toValue;fromTime=0;toTime=0;constructor(e,t){this.param=e,this.fromValue=t,this.toValue=t,e.value=t}fadeTo(e,t,n){if(e===this.toValue)return;let r=this.valueAt(t),i=this.param;typeof i.cancelAndHoldAtTime==`function`?i.cancelAndHoldAtTime(t):i.cancelScheduledValues(t),i.linearRampToValueAtTime(r,t),i.linearRampToValueAtTime(e,t+n),this.fromValue=r,this.toValue=e,this.fromTime=t,this.toTime=t+n}valueAt(e){if(e>=this.toTime)return this.toValue;if(e<=this.fromTime)return this.fromValue;let t=(e-this.fromTime)/(this.toTime-this.fromTime);return this.fromValue+(this.toValue-this.fromValue)*t}},v0=class{params;tolerance;sent;snappedAt=0;constructor(e,t,n){this.params=e,this.tolerance=n,this.sent=t;for(let n of e)n.value=t}follow(e,t){if(e===this.sent||e!==0&&Math.abs(e-this.sent)<this.tolerance)return;this.sent=e;let n=t>=this.snappedAt?t:this.snappedAt;for(let t=0;t<this.params.length;t++)this.params[t].setTargetAtTime(e,n,m0)}snap(e,t){this.sent=e,this.snappedAt=t;for(let n=0;n<this.params.length;n++){let r=this.params[n];r.cancelScheduledValues(t),r.setValueAtTime(e,t)}}};function y0(e,t){return 1+(e.random()*2-1)*t}function b0(e,t,n,r){let i=e.gain(0),a=h0(i.gain,n,r.level,r.attack,r.decay),o=e.oscillator(`sine`,r.hz,n,a);r.hzEnd!==void 0&&g0(o.frequency,n,r.hz,r.hzEnd,r.glide??a-n),o.connect(i).connect(t)}function x0(e,t,n,r,i){let a=i.hzEnd===void 0?i.hz:Math.sqrt(i.hz*i.hzEnd),o=i.level*C0(i.filter,a,i.q,e.context.sampleRate),s=t.gain(0),c=h0(s.gain,r,o,i.attack,i.decay),l=t.filter(i.filter,i.hz,i.q);return i.hzEnd!==void 0&&g0(l.frequency,r,i.hz,i.hzEnd,c-r),t.noise(e.noise.white,r,c,e.random()).connect(l).connect(s).connect(n),l}function S0(e,t,n,r,i,a,o,s){let c=e.noise.crunches,l=c[Math.min(c.length-1,Math.floor(e.random()*c.length))];if(!l)return;let u=t.filter(`bandpass`,i,a),d=t.gain(o);t.sample(l,r,s).connect(u).connect(d).connect(n)}function C0(e,t,n,r){let i=r/2,a;if(e===`bandpass`)a=Math.PI/2*(t/n);else{let r=Math.PI/2*t*10**(n/20);a=e===`lowpass`?r:i-r}let o=l1(a/i,.001,1);return 1/(s0*Math.sqrt(o))}var w0=4.6,T0=10,E0=1.25,ev=.55,tv=9,nv=.6,rv=4,iv=2.6,av=.28,ov=210,sv=340,cv=1.3,lv=3,uv=.2,dv=430,fv=.45,pv=.02,mv=70,hv=.7,gv=.03,_v=[96,96.6],vv=9e-4,yv=1.2,bv=3,xv=q.SLIDE_BOOST_MAX_SPEED,Sv=620,Cv=1.6,wv=.8,Tv=.7,Ev=.245,ey=240,ty=.5,ny=2,ry=.03,iy=.1,ay=q.WALLRUN_MIN_SPEED,oy=10.6,sy=1700,cy=.6,ly=1.3,uy=.5,dy=.14,fy=1.2,py=.4,my=.05,hy=.1,gy=60,_y=1200,vy=.2,yy=1e-4,by=1,xy=.01;function Sy(e){return e<=w0?0:e<=T0?((e-w0)/5.4)**E0:1+ev*(1-Math.exp(-(e-T0)/tv))}function Cy(e){return Sv*2**(Cv*d1(bv,xv,e))}function wy(e){return Ev*G(Tv,1,d1(bv,xv,e))}var Ty=class{context;taps;nodes=[];sources=[];windLevel;windCutoff;windGate;bedGate;slideTone;slideLevel;slideGate;wallTone;wallLevel;wallPan;wallGate;wind=0;sliding=!1;wallRunning=!1;lastTick=0;constructor(e,t,n,r){this.context=e;let i=this.loop(t.pinkStereo),a=this.loop(t.white),o=this.filter(`lowpass`,sv,lv),s=this.filter(`lowpass`,sv,-3),c=this.gain(0),l=this.gain(0);i.connect(this.filter(`highpass`,ov,-3)).connect(this.filter(`highpass`,ov,-3)).connect(o).connect(s).connect(c).connect(l).connect(r),this.windCutoff=new v0([o.frequency,s.frequency],sv,by),this.windLevel=new v0([c.gain],0,yy),this.windGate=new _0(l.gain,0);let u=this.gain(0);i.connect(this.filter(`bandpass`,dv,fv)).connect(this.gain(pv)).connect(u),i.connect(this.filter(`bandpass`,mv,hv)).connect(this.gain(gv)).connect(u);let d=this.gain(vv);for(let e of _v)this.oscillator(e).connect(d);d.connect(u).connect(r),this.bedGate=new _0(u.gain,0);let f=this.filter(`lowpass`,gy,-3);i.connect(f);let p=this.filter(`bandpass`,Sv,wv),m=this.filter(`lowpass`,Sv,-3);m.detune.value=_y;let h=this.gain(1),g=this.gain(0),_=this.gain(0);a.connect(p).connect(m).connect(h),a.connect(this.filter(`lowpass`,ey,-3)).connect(this.gain(ty)).connect(h),f.connect(this.gain(ny)).connect(h.gain),h.connect(g).connect(_).connect(n),this.slideTone=new v0([p.frequency,m.frequency],Sv,by),this.slideLevel=new v0([g.gain],0,yy),this.slideGate=new _0(_.gain,0);let v=this.filter(`bandpass`,sy,ly),y=this.filter(`lowpass`,sy,-3);y.detune.value=_y;let b=this.gain(1),x=this.gain(0),S=e.createStereoPanner();this.nodes.push(S);let C=this.gain(0);a.connect(v).connect(y).connect(b).connect(x).connect(S).connect(C).connect(n),f.connect(this.gain(fy)).connect(b.gain),this.wallTone=new v0([v.frequency,y.frequency],sy,by),this.wallLevel=new v0([x.gain],0,yy),this.wallPan=new v0([S.pan],0,xy),this.wallGate=new _0(C.gain,0),this.taps={wind:l,bed:u,slide:_,wallRun:C}}get nodeCount(){return this.nodes.length}slideStarted(e,t){this.sliding=!0,this.slideTone.snap(Cy(e),t),this.slideLevel.snap(wy(e),t),this.slideGate.fadeTo(1,t,ry)}slideEnded(e){this.sliding=!1,this.slideGate.fadeTo(0,e,iy)}update(e,t,n,r){let i=e.vel.y<0?-e.vel.y*nv:0,a=Sy(Math.sqrt(e.speed*e.speed+i*i));e.tick<this.lastTick&&a<this.wind&&(this.wind=a),this.lastTick=e.tick,this.wind=m1(this.wind,a,a>this.wind?rv:iv,t),Math.abs(a-this.wind)<yy&&(this.wind=a),this.windLevel.follow(this.wind*av,r),this.windCutoff.follow(sv*2**(cv*this.wind),r),this.windGate.fadeTo(+!!n,r,n?uv:vy),this.bedGate.fadeTo(+!!n,r,n?yv:vy);let o=e.mode===`slide`;o&&!this.sliding?this.slideStarted(e.speed,r):!o&&this.sliding&&this.slideEnded(r),o&&(this.slideTone.follow(Cy(e.speed),r),this.slideLevel.follow(wy(e.speed),r)),n&&o?this.slideGate.fadeTo(1,r,ry):this.slideGate.fadeTo(0,r,iy);let s=e.mode===`wallrun`;if(s){let t=d1(ay,oy,e.speed),n=e.wallSide*py;this.wallRunning?this.wallPan.follow(n,r):this.wallPan.snap(n,r),this.wallTone.follow(sy*2**(cy*t),r),this.wallLevel.follow(dy*G(uy,1,t),r)}this.wallRunning=s,n&&s?this.wallGate.fadeTo(1,r,my):this.wallGate.fadeTo(0,r,hy)}silence(){let e=this.context.currentTime;this.windGate.fadeTo(0,e,vy),this.bedGate.fadeTo(0,e,vy),this.slideGate.fadeTo(0,e,iy),this.wallGate.fadeTo(0,e,hy)}dispose(){for(let e of this.sources)e.stop();for(let e of this.nodes)e.disconnect();this.sources.length=0,this.nodes.length=0}loop(e){let t=this.context.createBufferSource();return t.buffer=e,t.loop=!0,t.start(),this.sources.push(t),this.nodes.push(t),t}oscillator(e){let t=this.context.createOscillator();return t.frequency.value=e,t.start(),this.sources.push(t),this.nodes.push(t),t}gain(e){let t=this.context.createGain();return t.gain.value=e,this.nodes.push(t),t}filter(e,t,n){let r=this.context.createBiquadFilter();return r.type=e,r.frequency.value=t,r.Q.value=n,this.nodes.push(r),r}};function Ey(e){return 440*2**(e/12)}var e2=Ey(2),t2=Ey(7),n2=Ey(9),r2=Ey(14),i2=Ey(16),a2=Ey(19),o2=Ey(23),s2=Ey(26),c2=Ey(31),l2=[{hz:e2,at:0,level:.092,decay:.38},{hz:n2,at:.15,level:.092,decay:.6}],u2=[{hz:n2,at:0,level:.104,decay:.35},{hz:i2,at:.1,level:.104,decay:.45},{hz:r2,at:.22,level:.115,decay:.75}],d2=[{hz:e2,at:0,level:.096,decay:.4},{hz:n2,at:.13,level:.096,decay:.4},{hz:i2,at:.26,level:.096,decay:.45},{hz:r2,at:.39,level:.096,decay:.5},{hz:a2,at:.54,level:.118,decay:.8},{hz:t2,at:.54,level:.063,decay:.8}],f2=[{hz:o2,at:.68,level:.045,decay:.35},{hz:s2,at:.76,level:.045,decay:.35},{hz:c2,at:.84,level:.048,decay:.5}],p2=.14,m2=.5,h2=.05,g2=.28,_2=.06,v2=.045;function y2(e,t,n,r){let i=t.output;switch(r){case`start`:b2(e,t,n,l2);break;case`checkpoint`:b2(e,t,n,u2);break;case`finish`:b2(e,t,n,d2);break;case`newBest`:b2(e,t,n,d2),b2(e,t,n,f2);break;case`respawn`:x0(e,t,i,n,{filter:`bandpass`,hz:1900,hzEnd:320,q:1.6,level:.035,attack:.03,decay:.38}),b0(t,i,n,{hz:520,hzEnd:260,glide:.3,level:.03,attack:.03,decay:.36});break;case`uiMove`:b0(t,i,n,{hz:a2,level:.065,attack:.0015,decay:.03}),x0(e,t,i,n,{filter:`bandpass`,hz:3e3,q:1.5,level:.012,attack:5e-4,decay:.008});break;case`uiSelect`:b0(t,i,n,{hz:n2,level:.07,attack:.002,decay:.05}),b0(t,i,n+v2,{hz:i2,level:.08,attack:.002,decay:.08});break;case`uiBack`:b0(t,i,n,{hz:i2,level:.06,attack:.002,decay:.05}),b0(t,i,n+v2,{hz:n2,level:.06,attack:.002,decay:.08})}}function b2(e,t,n,r){let i=t.output;for(let a of r){let r=n+a.at;b0(t,i,r,{hz:a.hz,level:a.level,attack:.006,decay:a.decay}),b0(t,i,r,{hz:a.hz*2,level:a.level*p2,attack:.004,decay:a.decay*m2}),b0(t,i,r,{hz:a.hz*3,level:a.level*h2,attack:.003,decay:a.decay*g2}),x0(e,t,i,r,{filter:`bandpass`,hz:a.hz*2,q:2,level:a.level*_2,attack:.001,decay:.012})}}var x2={concrete:{thumpHz:104,thumpLevel:.13,thumpDecay:.1,patHz:560,patLevel:.105,patDecay:.06,scuffHz:1400,scuffQ:.8,scuffLevel:.055,scuffDecay:.07,modes:[],crunchLevel:0},metal:{thumpHz:128,thumpLevel:.085,thumpDecay:.09,patHz:900,patLevel:.075,patDecay:.05,scuffHz:2300,scuffQ:.9,scuffLevel:.05,scuffDecay:.06,modes:[{hz:389,level:.075,decay:.17},{hz:1022,level:.068,decay:.11},{hz:1672,level:.048,decay:.075},{hz:2410,level:.028,decay:.05}],crunchLevel:0},glass:{thumpHz:196,thumpLevel:.085,thumpDecay:.05,patHz:1500,patLevel:.085,patDecay:.03,scuffHz:3300,scuffQ:2,scuffLevel:.075,scuffDecay:.035,modes:[{hz:1480,level:.05,decay:.045},{hz:2794,level:.035,decay:.03}],crunchLevel:0},gravel:{thumpHz:92,thumpLevel:.09,thumpDecay:.09,patHz:600,patLevel:.06,patDecay:.05,scuffHz:1900,scuffQ:.7,scuffLevel:.03,scuffDecay:.07,modes:[],crunchLevel:.34},panel:{thumpHz:152,thumpLevel:.12,thumpDecay:.15,patHz:700,patLevel:.085,patDecay:.06,scuffHz:1200,scuffQ:.8,scuffLevel:.04,scuffDecay:.06,modes:[{hz:236,level:.085,decay:.13},{hz:391,level:.055,decay:.09}],crunchLevel:0}},S2=1.2,C2=9.5,w2=.4,T2=.56,E2=.06,e4=.006,t4=.1,n4=.7,r4=1.32,i4=1.2,a4=.4,o4=.38,s4=.04,c4=2600,l4=.5;function u4(e,t,n,r){let i=x2[r.surface],a=d1(S2,C2,r.speed),o=r.onWall,s=G(w2,1,a**.8)*y0(e,.13),c=y0(e,.05)*(o?r4:1),l=G(.82,1.3,a)*y0(e,.12)*(o?i4:1);t.setLevel(s*(o?n4:1)),t.setPan(o?r.wallSide*o4+r.foot*s4:r.foot*t4);let u=t.output;b0(t,u,n,{hz:i.thumpHz*c,hzEnd:i.thumpHz*c*T2,glide:E2,level:i.thumpLevel*(o?a4:1),attack:.003,decay:i.thumpDecay}),x0(e,t,u,n,{filter:`lowpass`,hz:i.patHz*l,q:-3,level:i.patLevel,attack:.002,decay:i.patDecay}),x0(e,t,u,n+e4,{filter:`bandpass`,hz:i.scuffHz*l,q:i.scuffQ,level:i.scuffLevel*G(.6,1.45,a),attack:.005,decay:i.scuffDecay}),d4(e,t,u,n,r.surface,1,c)}function d4(e,t,n,r,i,a,o){let s=x2[i];for(let e of s.modes)b0(t,n,r,{hz:e.hz*o,level:e.level*a,attack:.002,decay:e.decay});s.crunchLevel>0&&S0(e,t,n,r,c4*o,l4,s.crunchLevel*a,y0(e,.12))}var f4=1,p4=1,m4=1,h4=.5,g4=4097;function _4(e){let t=Math.min(1,Math.max(0,e));return t*t}function v4(){let e=new Float32Array(g4),t=2048,n=.18000000000000005;for(let r=0;r<g4;r++){let i=(r-t)/t,a=Math.abs(i),o=a<=.5?a:h4+n*Math.tanh((a-h4)/n);e[r]=Math.sign(i)*o}return e}var y4=class{context;effectsBus;ambienceBus;interfaceBus;output;unlimited;nodes=[];volume;constructor(e,t){this.context=e;let n=this.stereoGain(0),r=e.createWaveShaper();r.curve=v4(),this.nodes.push(r),n.connect(r).connect(t),this.output=r,this.unlimited=n,this.volume=new _0(n.gain,0),this.effectsBus=this.stereoGain(f4),this.ambienceBus=this.stereoGain(p4),this.interfaceBus=this.stereoGain(m4),this.effectsBus.connect(n),this.ambienceBus.connect(n),this.interfaceBus.connect(n)}get nodeCount(){return this.nodes.length}setVolume(e,t){this.volume.fadeTo(_4(e),this.context.currentTime,t)}dispose(){for(let e of this.nodes)e.disconnect();this.nodes.length=0}stereoGain(e){let t=this.context.createGain();return t.gain.value=e,t.channelCount=2,t.channelCountMode=`explicit`,this.nodes.push(t),t}};function b4(e,t,n,r){let i=t.output;t.setLevel(y0(e,.1)),r||(b0(t,i,n,{hz:96,hzEnd:62,glide:.05,level:.08,attack:.003,decay:.07}),x0(e,t,i,n,{filter:`lowpass`,hz:460,q:-3,level:.06,attack:.002,decay:.05}));let a=(r?400:520)*y0(e,.08);x0(e,t,i,n,{filter:`bandpass`,hz:a,hzEnd:a*2.9,q:.9,level:.058,attack:.035,decay:.2}),x0(e,t,i,n+.01,{filter:`bandpass`,hz:2600,q:.7,level:.015,attack:.01,decay:.07})}var x4=.3;function S4(e,t,n,r){let i=t.output;t.setLevel(y0(e,.08)),t.setPan(r*x4);let a=y0(e,.05);b0(t,i,n,{hz:150*a,hzEnd:88*a,glide:.05,level:.1,attack:.002,decay:.085}),x0(e,t,i,n,{filter:`lowpass`,hz:720,q:-3,level:.075,attack:.0015,decay:.05}),x0(e,t,i,n,{filter:`bandpass`,hz:2100*a,q:1.1,level:.08,attack:.001,decay:.05}),x0(e,t,i,n,{filter:`bandpass`,hz:800,hzEnd:2200,q:.9,level:.035,attack:.02,decay:.15})}var C4=.08,w4=1.3,T4=.024,E4=1.3,e3=1.7,t3=2,n3=.65,r3=.09;function i3(e,t,n,r){let i=t.output,a=y0(e,.04),o=!r.intoSlide,s=r.intoSlide?n3:1;if(r.severity===`soft`){let c=u1(r.impact/q.LAND_MEDIUM_SPEED)**+w4;t.setLevel(G(C4,1,c)*s),b0(t,i,n,{hz:96*a,hzEnd:50*a,glide:.07,level:.27,attack:.003,decay:.13}),o&&(x0(e,t,i,n,{filter:`lowpass`,hz:560,q:-3,level:.19,attack:.002,decay:.085}),x0(e,t,i,n+.006,{filter:`bandpass`,hz:1400,q:.8,level:.11,attack:.005,decay:.08})),d4(e,t,i,n,r.surface,E4,a)}else if(r.severity===`medium`){let c=d1(q.LAND_MEDIUM_SPEED,q.LAND_HARD_SPEED,r.impact);t.setLevel(G(.78,.92,c)*s),b0(t,i,n,{hz:88*a,hzEnd:42*a,glide:.09,level:.27,attack:.003,decay:.2}),b0(t,i,n+T4,{hz:80*a,hzEnd:40*a,glide:.09,level:.15,attack:.003,decay:.16}),o&&(x0(e,t,i,n,{filter:`lowpass`,hz:620,q:-3,level:.2,attack:.002,decay:.09}),x0(e,t,i,n+T4,{filter:`lowpass`,hz:560,q:-3,level:.12,attack:.002,decay:.08}),x0(e,t,i,n+.006,{filter:`bandpass`,hz:1300,q:.8,level:.11,attack:.005,decay:.09})),a3(e,t,i,n,.04,.18),d4(e,t,i,n,r.surface,e3,a)}else t.setLevel(s),b0(t,i,n,{hz:82*a,hzEnd:36*a,glide:.1,level:.24,attack:.003,decay:.26}),b0(t,i,n,{hz:60*a,hzEnd:36*a,glide:.25,level:.22,attack:.02,decay:.8}),x0(e,t,i,n,{filter:`lowpass`,hz:340,q:-3,level:.13,attack:.006,decay:.42}),o&&(x0(e,t,i,n,{filter:`lowpass`,hz:900,q:-3,level:.22,attack:.0015,decay:.1}),x0(e,t,i,n,{filter:`bandpass`,hz:2e3,q:1.2,level:.05,attack:.001,decay:.04}),x0(e,t,i,n+.05,{filter:`bandpass`,hz:1800,hzEnd:700,q:1.2,level:.06,attack:.02,decay:.22})),a3(e,t,i,n,.045,.22),d4(e,t,i,n,r.surface,t3,a);r.intoSlide&&x0(e,t,i,n,{filter:`bandpass`,hz:Cy(r.speed),q:.8,level:r3,attack:.004,decay:.2})}function a3(e,t,n,r,i,a){x0(e,t,n,r,{filter:`bandpass`,hz:900,q:.6,level:i,attack:.012,decay:a})}var o3=.2,s3=.012,c3=380,l3=1150,u3=560;function d3(e,t,n,r,i){let a=d1(q.VAULT_MIN_HEIGHT,q.VAULT_MAX_HEIGHT,r),o=n+s3,s=o+G(.06,.09,a);f3(e,t,o,-.2,1,y0(e,.06)),f3(e,t,s,o3,.85,1.12*y0(e,.06));let c=x0(e,t,t.output,n,{filter:`bandpass`,hz:l3,q:1.1,level:G(.036,.054,a),attack:i*.42,decay:i*.75});c.frequency.setValueAtTime(c3,n),c.frequency.exponentialRampToValueAtTime(l3,n+i*.45),c.frequency.exponentialRampToValueAtTime(u3,n+i*1.15)}function f3(e,t,n,r,i,a){let o=t.pannedInput(r);b0(t,o,n,{hz:185*a,hzEnd:140*a,glide:.04,level:.1*i,attack:.002,decay:.05}),x0(e,t,o,n,{filter:`lowpass`,hz:750*a,q:-3,level:.075*i,attack:.0015,decay:.04}),x0(e,t,o,n,{filter:`bandpass`,hz:1700*a,q:1,level:.038*i,attack:.001,decay:.03})}function p3(e,t,n,r,i){let a=t.output,o=d1(q.MANTLE_MIN_HEIGHT,q.MANTLE_MAX_HEIGHT,r),s=y0(e,.06);b0(t,a,n,{hz:160*s,hzEnd:110*s,glide:.05,level:.09,attack:.002,decay:.07}),x0(e,t,a,n,{filter:`lowpass`,hz:650,q:-3,level:.06,attack:.0015,decay:.045});let c=n+i*.15;S0(e,t,a,c,1500*s,1.2,G(.065,.115,o),.7),x0(e,t,a,c,{filter:`bandpass`,hz:1500,hzEnd:1050,q:1.3,level:G(.024,.04,o),attack:.02,decay:i*.5}),x0(e,t,a,n,{filter:`bandpass`,hz:340,hzEnd:820,q:.8,level:G(.026,.042,o),attack:i*.5,decay:i*.55});let l=n+i*.92;b0(t,a,l,{hz:100*s,hzEnd:62*s,glide:.05,level:.07,attack:.003,decay:.08}),x0(e,t,a,l,{filter:`lowpass`,hz:500,q:-3,level:.045,attack:.002,decay:.05})}var m3=11,h3=.45;function g3(e,t,n,r){let i=t.output,a=d1(q.BONK_MIN_SPEED,m3,r),o=y0(e,.06);t.setLevel(G(h3,1,a)*y0(e,.08)),b0(t,i,n,{hz:118*o,hzEnd:62*o,glide:.07,level:.22,attack:.002,decay:.14}),x0(e,t,i,n,{filter:`lowpass`,hz:480,q:-3,level:.16,attack:.002,decay:.085}),x0(e,t,i,n,{filter:`bandpass`,hz:700,q:.7,level:.03,attack:.008,decay:.1})}function _3(e,t,n){let r=t.output;t.setLevel(y0(e,.15)),x0(e,t,r,n,{filter:`bandpass`,hz:2100*y0(e,.1),q:1,level:.024,attack:.003,decay:.035}),x0(e,t,r,n,{filter:`lowpass`,hz:600,q:-3,level:.028,attack:.002,decay:.03})}var v3=.38;function y3(e,t,n,r){let i=t.output,a=y0(e,.06);t.setLevel(y0(e,.1)),t.setPan(r*v3),b0(t,i,n,{hz:140*a,hzEnd:100*a,glide:.04,level:.05,attack:.002,decay:.06}),x0(e,t,i,n,{filter:`lowpass`,hz:800,q:-3,level:.045,attack:.002,decay:.04}),x0(e,t,i,n,{filter:`bandpass`,hz:1900*a,q:1,level:.04,attack:.003,decay:.05})}var b3={step:0,move:1,cue:2},x3=.01,S3=.012,C3=Math.SQRT2,w3=class{context;priority=b3.step;endTime=0;retiring=!1;nodes=[];sources=[];mix=null;stereo=null;destination=null;level=1;constructor(e){this.context=e}get nodeCount(){return this.nodes.length}get output(){if(!this.mix)throw Error(`voice is not in use`);return this.mix}begin(e,t,n){this.priority=n,this.endTime=t,this.retiring=!1,this.level=1,this.destination=e,this.mix=this.context.createGain(),this.nodes.push(this.mix),this.mix.connect(e)}setLevel(e){this.level=e,this.applyLevel()}setPan(e){let t=this.mix,n=this.destination;t&&n&&(this.stereo||(this.stereo=this.context.createStereoPanner(),this.nodes.push(this.stereo),t.disconnect(),t.connect(this.stereo).connect(n),this.applyLevel()),this.stereo.pan.value=e)}oscillator(e,t,n,r){let i=this.context.createOscillator();return i.type=e,i.frequency.value=t,i.start(n),this.track(i,r+x3),i}noise(e,t,n,r){let i=this.context.createBufferSource();return i.buffer=e,i.loop=!0,i.start(t,r*e.duration),this.track(i,n+x3),i}sample(e,t,n){let r=this.context.createBufferSource();return r.buffer=e,r.playbackRate.value=n,r.start(t),this.track(r,t+e.duration/n+x3),r}gain(e){let t=this.context.createGain();return t.gain.value=e,this.nodes.push(t),t}filter(e,t,n){let r=this.context.createBiquadFilter();return r.type=e,r.frequency.value=t,r.Q.value=n,this.nodes.push(r),r}pannedInput(e){let t=this.gain(C3),n=this.context.createStereoPanner();return n.pan.value=e,this.nodes.push(n),t.connect(n).connect(this.output),t}cutOff(e){let t=this.mix;if(!t||this.retiring)return;this.retiring=!0;let n=e+S3;t.gain.setValueAtTime(t.gain.value,e),t.gain.linearRampToValueAtTime(0,n);for(let e of this.sources)e.stop(n);this.endTime=n+x3}release(){for(let e of this.sources)e.stop();for(let e of this.nodes)e.disconnect();this.sources.length=0,this.nodes.length=0,this.mix=null,this.stereo=null,this.destination=null}applyLevel(){this.mix&&(this.mix.gain.value=this.level*(this.stereo?C3:1))}track(e,t){e.stop(t),this.sources.push(e),this.nodes.push(e),t>this.endTime&&(this.endTime=t)}},T3=class{context;capacity;active=[];spare=[];startedCount=0;cutCount=0;refusedCount=0;constructor(e,t){this.context=e,this.capacity=t}get activeVoices(){return this.active.length}get activeNodes(){let e=0;for(let t of this.active)e+=t.nodeCount;return e}get started(){return this.startedCount}get cut(){return this.cutCount}get refused(){return this.refusedCount}acquire(e,t,n){let r=this.context.currentTime;if(this.reap(r),!this.hasRoom(r,n))return this.refusedCount++,null;let i=this.spare.pop()??new w3(this.context);return i.begin(e,t,n),this.active.push(i),this.startedCount++,i}reap(e){let t=this.active;for(let n=t.length-1;n>=0;n--){let r=t[n];r.endTime>e||(r.release(),t[n]=t[t.length-1],t.pop(),this.spare.push(r))}}dispose(){for(let e of this.active)e.release();this.active.length=0,this.spare.length=0}hasRoom(e,t){let n=0,r=null;for(let e of this.active){if(e.retiring)continue;n++;let t=!r||e.priority<r.priority,i=r!==null&&e.priority===r.priority&&e.endTime<r.endTime;(t||i)&&(r=e)}return n<this.capacity?!0:!r||r.priority>t||this.active.length>=this.capacity*2?!1:(r.cutOff(e),this.cutCount++,!0)}},E3=14,e6=.005,t6=.06,n6=.12,r6=.07,i6=0x51c1b570,a6=class{context;mixer;layers;pool;kit;lastBonkTime=-1/0;lastLandingTime=-1/0;constructor(e,t={}){this.context=e;let n=t.noise??new c0(e.sampleRate);this.kit={context:e,noise:n,random:S1(t.seed??i6)},this.mixer=new y4(e,t.destination??e.destination),this.layers=new Ty(e,n,this.mixer.effectsBus,this.mixer.ambienceBus),this.pool=new T3(e,E3)}get nextStartTime(){return this.context.currentTime+e6}get stats(){return{voices:this.pool.activeVoices,voiceNodes:this.pool.activeNodes,persistentNodes:this.mixer.nodeCount+this.layers.nodeCount,voicesStarted:this.pool.started,voicesCut:this.pool.cut,voicesRefused:this.pool.refused}}setMasterVolume(e,t=!1){this.mixer.setVolume(e,t?0:t6)}playerEvent(e,t,n=this.nextStartTime){let r=this.kit,i;switch(e.type){case`footstep`:if(n-this.lastLandingTime<r6)return;(i=this.movementVoice(n,b3.step))&&u4(r,i,n,{surface:e.surface,speed:e.speed,foot:e.foot,onWall:e.onWall,wallSide:t.wallSide});return;case`jump`:(i=this.movementVoice(n,b3.move))&&b4(r,i,n,e.fromSlide);return;case`wallJump`:(i=this.movementVoice(n,b3.move))&&S4(r,i,n,e.side);return;case`land`:this.lastLandingTime=n,(i=this.movementVoice(n,b3.move))&&i3(r,i,n,{impact:e.impact,severity:e.severity,surface:e.surface,intoSlide:e.intoSlide,speed:t.speed});return;case`slideStart`:this.layers.slideStarted(e.speed,n);return;case`slideEnd`:this.layers.slideEnded(n);return;case`wallRunStart`:(i=this.movementVoice(n,b3.move))&&y3(r,i,n,e.side);return;case`wallRunEnd`:return;case`vault`:(i=this.movementVoice(n,b3.move))&&d3(r,i,n,e.height,e.duration);return;case`mantle`:(i=this.movementVoice(n,b3.move))&&p3(r,i,n,e.height,e.duration);return;case`airStep`:(i=this.movementVoice(n,b3.step))&&_3(r,i,n);return;case`bonk`:if(n-this.lastBonkTime<n6)return;this.lastBonkTime=n,(i=this.movementVoice(n,b3.move))&&g3(r,i,n,e.speed)}}cue(e,t=this.nextStartTime){let n=this.pool.acquire(this.mixer.interfaceBus,t,b3.cue);n&&y2(this.kit,n,t,e)}update(e,t,n){let r=this.context.currentTime;this.pool.reap(r),this.layers.update(e,t,n,r)}silenceLayers(){this.layers.silence()}dispose(){this.pool.dispose(),this.layers.dispose(),this.mixer.dispose()}movementVoice(e,t){return this.pool.acquire(this.mixer.effectsBus,e,t)}},o6=500,s6=48e3;function c6(e){return e===`uiMove`||e===`uiSelect`||e===`uiBack`}var l6=class{settings;context=null;engine=null;preparedNoise=null;failure=null;disposed=!1;resumeRequestedAt=-1/0;unsubscribeSettings;listeners=new AbortController;constructor(e){this.settings=e,this.unsubscribeSettings=e.onChange((e,t)=>{if(t===`masterVolume`||t===null)try{this.engine?.setMasterVolume(e.masterVolume)}catch(e){this.fail(e)}}),document.addEventListener(`visibilitychange`,this.handleVisibilityChange,{signal:this.listeners.signal})}get debugEngine(){return this.engine}get debugFailure(){return this.failure}prepare(){if(!(this.disposed||this.failure!==null||this.context||this.preparedNoise))try{this.preparedNoise=new c0(s6)}catch{this.preparedNoise=null}}unlock(){if(!(this.disposed||this.failure!==null))try{if(!this.context){if(typeof AudioContext>`u`){this.fail(Error(`Web Audio is not available`));return}this.context=new AudioContext({latencyHint:`interactive`});let e=this.preparedNoise?.sampleRate===this.context.sampleRate?this.preparedNoise:void 0;this.preparedNoise=null,this.engine=new a6(this.context,e?{noise:e}:{}),this.engine.setMasterVolume(this.settings.value.masterVolume,!0)}this.context.state!==`running`&&(this.resumeRequestedAt=performance.now(),this.context.resume().catch(()=>void 0))}catch(e){this.fail(e)}}onPlayerEvent(e,t){let n=this.audibleEngine();if(n)try{n.playerEvent(e,t)}catch(e){this.fail(e)}}update(e,t,n){let r=this.audibleEngine();if(r)try{r.update(e,t,n)}catch(e){this.fail(e)}}play(e){c6(e)&&this.context?.state!==`running`&&navigator.userActivation?.isActive&&this.unlock();let t=this.audibleEngine();if(t)try{t.cue(e)}catch(e){this.fail(e)}}dispose(){this.disposed||(this.disposed=!0,this.unsubscribeSettings(),this.listeners.abort(),this.preparedNoise=null,this.release())}audibleEngine(){let e=this.context;return!e||!this.engine?null:e.state===`running`||e.state===`suspended`&&performance.now()-this.resumeRequestedAt<o6?this.engine:null}handleVisibilityChange=()=>{try{document.hidden?this.engine?.silenceLayers():this.context&&this.context.state!==`running`&&this.context.resume().catch(()=>void 0)}catch(e){this.fail(e)}};fail(e){this.failure=e??Error(`audio failed`),this.release()}release(){let e=this.engine,t=this.context;this.engine=null,this.context=null;try{e?.dispose()}catch{}t?.close().catch(()=>void 0)}},J={signal:0xe0059a,routeWhite:0xffffff,bone:0xece7da,boneLight:0xf3eedf,deck:0xafcbb6,deckMark:9679773,plant:0xa7b5aa,recess:4744799,ink:1057565,wallMark:0xd2cec2,glassFace:0xf5b4c,glassBody:670258,glassTint:4173462,skyZenith:1920704,skyMid:4886496,skyLow:8831465,skyNearHorizon:0xbfe0e8,haze:0xdcefe6,sunDisc:0xfffbeb,sunLight:0xfff3dc,skyFill:0xbfe4ea,bounceFill:0xb4cfc8,kitGlove:1781801,kitSleeve:4881269,kitTrouser:4288618,kitShoe:0xf1f3ea,kitSole:1781801,paper:0xf3eedf,uiInk:1057565},u6={sunDirection:{x:-.452,y:.616,z:.645},sunIntensity:3.6,fillIntensity:1.7,fogDensity:.001,signalFogFactor:.4,signalEmissive:.25,routeWhiteEmissive:.12,cameraNear:.08,cameraFar:2400,shadowSpan:120,shadowLead:25,module:1.2,storey:3.6,hazeDepth:190},d6=q.FIXED_DT,f6=1,p6=4.744;function m6(e){return p6/e}var h6=8;function g6(e){if(e<=0)return 0;let t=0,n=h6;for(let r=0;r<20;r++){let r=(t+n)/2;1-(1+r)*Math.exp(-r)<e?t=r:n=r}return n}var _6=.1,v6=.05,y6=.01,b6=.05,x6=.3,S6=Math.PI/2-.002,C6=110,w6=1/1024,T6=.12,E6=m6(T6),eb=m6(.18),tb=.02,nb=.02/.035,rb=.012,ib=.25*o1,ab=.08,ob=.1,sb=.6,cb=.5,lb=9,ub=12,db=8,fb=q.SPRINT_SPEED+q.FLOW_BONUS_SPEED,pb=3,mb=8,hb=20,gb=6,_b=2.5,vb=2,yb=16,bb=1.2*o1,xb=q.RUN_SPEED*q.STRAFE_FACTOR,Sb=9,Cb=9*o1,wb=.8,Tb=m6(.18),Eb=m6(.25),e8=.04,t8=11.25,n8=2.5*o1,r8=m6(.15),i8=m6(.25),a8=.7,o8=.06,s8=.14,c8=.2,l8=6,u8=.18,d8=.5,f8=3*o1/c8,p8=.25,m8=.4,h8=.24,g8=.02,_8=.032,v8=14,y8=2.5*o1,b8=9,x8=20,S8=6*o1,C8=4*o1,w8=1.1,T8=.42,E8=q.EYE_HEIGHT-q.EYE_HEIGHT_LOW,ex=.18,tx=4*o1,nx=.018,rx=+o1,ix=1.4,ax=.7698,ox=0,sx=1,cx=2,lx=3,ux=4,dx=16,fx=-1,px=Math.exp(q.STEP_OFFSET_DECAY*d6),mx=class{value=0;velocity=0;target=0;rate=0;damping=1;constructor(e,t,n=1){this.value=e,this.target=e,this.rate=t,this.damping=n}step(e){let t=this.target,n=this.rate,r=this.damping,i=this.value-t,a=this.velocity;if(r>=1){let r=Math.exp(-n*e),o=a+n*i;this.value=t+(i+o*e)*r,this.velocity=(a-n*o*e)*r;return}let o=r*n,s=n*Math.sqrt(1-r*r),c=Math.exp(-o*e),l=Math.cos(s*e),u=Math.sin(s*e),d=(a+o*i)/s;this.value=t+c*(i*l+d*u),this.velocity=c*(a*l-(o*d+s*i)*u)}reset(e=0){this.value=e,this.target=e,this.velocity=0}};function hx(e,t){return e*t*Math.E}var gx=Math.exp(a8*Math.acos(a8)/Math.sqrt(1-a8*a8)),_x=Math.PI/Math.sqrt(1-a8*a8);function vx(e,t,n){let r=t/(t+n);return e**+t*(1-e)**n/(r**+t*(1-r)**n)}function yx(e,t){let n=q.LAND_MEDIUM_SPEED,r=q.LAND_HARD_SPEED,i;return i=e<n?o8*u1(e/n):e<r?G(o8,s8,d1(n,r,e)):G(s8,c8,d1(r,r+l8,e)),t?i*d8:i}function bx(e,t,n){return n>0?e/n:n<0?t/n:e<0&&t>0?-1/0:1/0}function xx(e,t,n){return n>0?t/n:n<0?e/n:1/0}function Sx(e,t,n,r,i,a,o){return e.minY>=a-b6&&e.minY<o&&e.minX<r&&e.maxX>t&&e.minZ<i&&e.maxZ>n}function Cx(e,t,n,r,i,a){let o=e.minX-a-t,s=e.maxX+a-t,c=e.minZ-a-n,l=e.maxZ+a-n,u=Math.max(0,bx(o,s,r),bx(c,l,i));return u<Math.min(xx(o,s,r),xx(c,l,i))?u:1/0}function wx(e){return e.mode===`vault`?q.EYE_HEIGHT:e.eyeHeightTarget}var Tx=class{settings;camera;stance=new mx(q.EYE_HEIGHT,eb);bobGain=0;bobGainTarget=0;fovBoost=0;fovBoostTarget=0;strafeRoll=0;strafeRollTarget=0;wallTilt=new mx(0,Eb);wallShiftX=new mx(0,Eb);wallShiftZ=new mx(0,Eb);slideLean=new mx(0,i8);landing=new mx(0,_x/p8,a8);lift=new mx(0,v8);recoil=new mx(0,x8);fovKick=new mx(0,yb);tuck=new mx(0,eb);tracked=null;mode=`ground`;modeTime=0;seenTick=0;stridePhase=0;stridePerTick=0;airStepTick=fx;landTick=fx;vaultBaseY=0;vaultClimb=0;vaultBaseKnown=!1;vaultEndTick=fx;obstacles=null;impulseKind=new Uint8Array(dx);impulseTick=new Int32Array(dx);impulseAmount=new Float64Array(dx);impulseCount=0;posedEyeHeight=q.EYE_HEIGHT;posedPitchOffset=0;constructor(e){this.settings=e,this.camera=new xu(e.value.fieldOfView,16/9,u6.cameraNear,u6.cameraFar),this.camera.rotation.order=`YXZ`}get roll(){return this.camera.rotation.z}get pitchOffset(){return this.posedPitchOffset}get eyeHeight(){return this.posedEyeHeight}setAspect(e){this.camera.aspect!==e&&(this.camera.aspect=e,this.camera.updateProjectionMatrix())}setObstacles(e){this.obstacles=e}onPlayerEvent(e){switch(e.type){case`land`:this.tracked&&(this.landTick=this.tracked.tick),this.queueImpulse(ox,yx(e.impact,e.intoSlide));break;case`jump`:this.queueImpulse(sx,0);break;case`wallJump`:this.queueImpulse(cx,0);break;case`slideStart`:this.queueImpulse(lx,0);break;case`bonk`:this.queueImpulse(ux,y8*u1(e.speed/b8));break;case`airStep`:this.tracked&&(this.airStepTick=this.tracked.tick);break;case`vault`:this.tracked&&(this.vaultBaseY=this.tracked.prevPos.y,this.vaultBaseKnown=!0)}}update(e,t,n){this.tracked=e;let r=n>0?n<f6?n:f6:0,i=t>0?t<1?t:1:0,a=Math.max(0,e.tick-this.seenTick);this.seenTick=e.tick,this.trackStride(e,a),this.runFrame(e,i,r,a),this.pose(e,i)}reset(e){this.tracked=e,this.impulseCount=0,this.airStepTick=fx,this.landTick=fx,this.seenTick=e.tick,this.stridePhase=e.stridePhase,this.stridePerTick=0,this.stance.reset(wx(e)),this.bobGain=0,this.fovBoost=0,this.strafeRoll=0,this.wallTilt.reset(),this.wallShiftX.reset(),this.wallShiftZ.reset(),this.slideLean.reset(),this.landing.reset(),this.lift.reset(),this.recoil.reset(),this.fovKick.reset(),this.tuck.reset(),this.vaultBaseKnown=!1,this.vaultClimb=0,this.vaultEndTick=fx,this.mode=e.mode,this.retarget(e),this.pose(e,1)}queueImpulse(e,t){this.impulseCount===dx&&(this.impulseKind.copyWithin(0,1),this.impulseTick.copyWithin(0,1),this.impulseAmount.copyWithin(0,1),this.impulseCount--);let n=this.impulseCount++;this.impulseKind[n]=e,this.impulseTick[n]=this.tracked?this.tracked.tick:fx,this.impulseAmount[n]=t}runFrame(e,t,n,r){let i=e.mode!==this.mode||e.modeTime<this.modeTime,a=0;i?a=e.modeTime+t*d6:r>0&&(a=(t+(r-1)/2)*d6);let o=l1(n-a,0,n),s=0,c=!1;for(let r=0;r<this.impulseCount;r++){let i=this.impulseTick[r],a=i===fx||i>e.tick?e.tick:i,l=l1(n-(e.tick-a+t)*d6,s,n);!c&&o<=l&&(this.advance(o-s),s=o,this.retarget(e),c=!0),this.advance(l-s),s=l,this.applyImpulse(this.impulseKind[r],this.impulseAmount[r])}this.impulseCount=0,c||(this.advance(o-s),s=o,this.retarget(e)),this.advance(n-s)}retarget(e){let t=e.mode;this.trackVault(e,this.mode),this.mode=t,this.modeTime=e.modeTime;let n=this.stance,r=wx(e);r!==n.target&&(n.target=r,n.rate=r<n.value?this.dropRate(e,r):eb);let i=e.speed,a=i<=q.RUN_SPEED?nb*i/q.RUN_SPEED:G(nb,1,d1(q.RUN_SPEED,q.SPRINT_SPEED,i));if(this.bobGainTarget=t===`ground`?a:t===`crouch`?a*sb:t===`wallrun`?a*cb:0,t!==`vault`){let n=t===`air`?-e.vel.y:0;this.fovBoostTarget=db*f1(q.RUN_SPEED,fb,i)+pb*f1(mb,hb,n)}let o=y1(e.yaw),s=b1(e.yaw);if(t===`ground`||t===`air`||t===`crouch`){let t=e.vel.x*o+e.vel.z*s;this.strafeRollTarget=-bb*l1(t/xb,-1,1)}else this.strafeRollTarget=0;let c=e.wallSide!==0;if(c){let t=-(o*e.wallNormalX+s*e.wallNormalZ);this.wallTilt.target=-Cb*l1(t/wb,-1,1),this.wallShiftX.target=e.wallNormalX*e8,this.wallShiftZ.target=e.wallNormalZ*e8}else this.wallTilt.target=0,this.wallShiftX.target=0,this.wallShiftZ.target=0;let l=c?Tb:Eb;this.wallTilt.rate=l,this.wallShiftX.rate=l,this.wallShiftZ.rate=l;let u=t===`slide`;this.slideLean.target=+!!u,this.slideLean.rate=u?r8:i8}trackVault(e,t){let n=this.tuck;if(e.mode===`vault`)this.vaultBaseKnown||=(this.vaultBaseY=e.prevPos.y,!0),this.vaultClimb=e.moveHeight+q.VAULT_CLEARANCE;else{if(t===`vault`){this.vaultBaseKnown=!1,this.vaultEndTick=e.tick-Math.round(e.modeTime/d6);let t=e.pos.y-e.vel.y*e.modeTime;n.reset(this.vaultTuck(t-this.vaultBaseY))}e.tick!==this.vaultEndTick&&(n.target=0)}}dropRate(e,t){let n=this.obstacles;if(!n)return E6;let r=q.HULL_HALF_WIDTH-y6,i=this.headClearance(),a=e.pos,o=e.vel,s=this.stance.value,c=a.y+e.hullHeight,l=a.y+s+i,u=a.x+o.x*T6,d=a.z+o.z*T6,f=Math.min(a.x,u)-r,p=Math.max(a.x,u)+r,m=Math.min(a.z,d)-r,h=Math.max(a.z,d)+r;if(n.isBoundsFree(f,c,m,p,l,h))return E6;let g=E6,_=n.solids;for(let n=0;n<_.length;n++){let u=_[n];if(!Sx(u,f,m,p,h,c,l))continue;let d=Cx(u,a.x,a.z,o.x,o.z,r);if(d>=T6)continue;let v=(s-(Math.max(e.hullHeight-_6,u.minY-i-a.y)-tb))/(s-t),y=e.modeTime+d+d6;g=Math.max(g,g6(v)/y)}return g}advance(e){e<=0||(this.stance.step(e),this.bobGain=m1(this.bobGain,this.bobGainTarget,this.bobGainTarget>this.bobGain?lb:ub,e),this.fovBoost=m1(this.fovBoost,this.fovBoostTarget,this.fovBoostTarget>this.fovBoost?gb:_b,e),this.strafeRoll=m1(this.strafeRoll,this.strafeRollTarget,Sb,e),this.wallTilt.step(e),this.wallShiftX.step(e),this.wallShiftZ.step(e),this.slideLean.step(e),this.landing.step(e),this.lift.step(e),this.recoil.step(e),this.fovKick.step(e),this.tuck.step(e))}applyImpulse(e,t){switch(e){case ox:{let e=Math.min(t,Math.max(0,h8+this.landing.value)),n=_x/G(p8,m8,u1(e/u8));this.landing.rate=n,this.landing.velocity=Math.min(this.landing.velocity,-e*n*gx);break}case sx:this.lift.velocity=Math.max(this.lift.velocity,hx(g8,v8));break;case cx:this.lift.velocity=Math.max(this.lift.velocity,hx(_8,v8)),this.wallTilt.velocity=this.wallTilt.value*t8,this.wallShiftX.velocity=this.wallShiftX.value*t8,this.wallShiftZ.velocity=this.wallShiftZ.value*t8;break;case lx:this.fovKick.velocity=Math.max(this.fovKick.velocity,hx(vb,yb));break;case ux:this.recoil.velocity=Math.max(this.recoil.velocity,hx(t,x8))}}trackStride(e,t){if(t===0)return;let n=e.stridePhase-this.stridePhase;n<0&&(n+=1),this.stridePerTick=n/t,this.stridePhase=e.stridePhase}stepOffsetAt(e,t){let n=e.stepOffset;if(t>=1)return n;let r=e.pos.y-e.prevPos.y,i=0;return this.airStepTick===e.tick?i=r-e.vel.y*d6:e.grounded&&this.landTick!==e.tick&&(i=r),G((n+i)*px,n,t)}tuckAt(e,t){let n=this.tuck.value;return e.mode===`vault`?Math.min(this.vaultTuck(t-this.vaultBaseY)+n,E8):e.tick===this.vaultEndTick?this.vaultTuck(t-this.vaultBaseY):n}vaultTuck(e){let t=this.vaultClimb;if(t<=0)return 0;let n=l1(e,0,t),r=Math.max(0,t-E8);return n-(r+Math.max(0,ex*t-r)*this.settings.motionScale)*f1(0,t,n)}headClearance(){let e=this.camera,t=Math.tan(e.fov*.5*o1),n=e.near*Math.sqrt(1+t*t*(1+e.aspect*e.aspect));return Math.max(_6,n)}clearOfOverhead(e,t,n,r,i){let a=this.headClearance(),o=q.HULL_HALF_WIDTH-y6,s=i+a;if(e.isBoundsFree(t-o,n,r-o,t+o,s,r+o))return i;let c=i,l=e.solids;for(let e=0;e<l.length;e++){let i=l[e];Sx(i,t-o,r-o,t+o,r+o,n,s)&&(c=Math.min(c,i.minY-a))}return c}pose(e,t){let n=this.camera,r=this.settings.motionScale,i=y1(e.yaw),a=b1(e.yaw),o=e.stridePhase-(1-t)*this.stridePerTick,s=Math.cos(a1*(o-ob)),c=-.035*this.bobGain*(.5+.5*Math.cos(2*a1*(o-ab))),l=rb*this.bobGain*s,u=-ib*this.bobGain*s,d=0;if((e.mode===`vault`||e.mode===`mantle`)&&e.moveDuration>0){let n=u1(e.moveProgress-(1-t)*d6/e.moveDuration);if(e.mode===`vault`){let t=u1(e.moveHeight/w8)*u1(e.moveDuration/T8);d-=S8*t*vx(n,2,4),u+=C8*t*vx(n,2,3)}else{let t=u1(e.moveHeight/ix),r=Math.sin(a1*n)*Math.sin(Math.PI*n)/ax;d-=tx*t*vx(n,2,6),l+=nx*t*r,u-=rx*t*r}}c+=this.landing.value+this.lift.value,d+=this.landing.value*f8+this.recoil.value,u+=this.strafeRoll+this.wallTilt.value+n8*this.slideLean.value;let f=G(e.prevPos.x,e.pos.x,t),p=G(e.prevPos.y,e.pos.y,t),m=G(e.prevPos.z,e.pos.z,t),h=this.stepOffsetAt(e,t),g=this.stance.value,_=d1(q.EYE_HEIGHT_LOW,q.EYE_HEIGHT,g),v=G(q.HULL_HEIGHT_LOW,q.HULL_HEIGHT,_)-_6,y=l1(g-this.tuckAt(e,p)*_+c*r,x6,Math.max(v,x6)),b=e.hullHeight-_6,x=this.obstacles;if(x&&y>b){let t=p+h,n=this.clearOfOverhead(x,f,p+e.hullHeight,m,t+y);y=Math.max(b,n-t)}let S=(i*l+this.wallShiftX.value)*r,C=(a*l+this.wallShiftZ.value)*r,w=Math.sqrt(S*S+C*C);w>v6&&(S*=v6/w,C*=v6/w),n.position.set(f+S,p+y+h,m+C);let T=l1(e.pitch+d*r,-S6,S6);n.rotation.set(T,e.yaw,u*r),this.posedEyeHeight=y+h,this.posedPitchOffset=T-e.pitch;let E=this.settings.value.fieldOfView,D=Math.round((this.fovBoost+this.fovKick.value)*r/w6)*w6,O=Math.min(E+D,Math.max(E,C6));O!==n.fov&&(n.fov=O,n.updateProjectionMatrix())}},Ex=q.HULL_HALF_WIDTH+.08,e5=.17,t5=.5,n5=.004,r5=.05,i5=class{vaultKnown=!1;vaultPlant=new V;vaultDirX=0;vaultDirZ=-1;vaultTopY=0;vaultSettled=!1;mantleKnown=!1;mantleEdge=new V;mantleInX=0;mantleInZ=-1;wallKnown=!1;wallNormalX=1;wallNormalZ=0;wallOffset=0;wallAlongX=0;wallAlongZ=-1;thighKnown=!1;thighHip=new V;thighKnee=new V;thighOutX=-1;thighOutZ=0;reset(){this.vaultKnown=!1,this.mantleKnown=!1,this.wallKnown=!1,this.thighKnown=!1}beginVault(e,t,n,r){this.vaultKnown=!0,this.vaultSettled=!1,this.vaultTopY=e.prevPos.y+t,this.vaultDirX=n,this.vaultDirZ=r,this.placeVaultPlant(e,0),this.trackVault(e)}beginMantle(e,t,n){this.mantleKnown=!0;let r=Math.hypot(e.vel.x,e.vel.z),i,a;r>r5?(i=e.vel.x,a=e.vel.z):(i=_1(e.yaw),a=v1(e.yaw)),Math.abs(i)>=Math.abs(a)?(this.mantleInX=Math.sign(i),this.mantleInZ=0):(this.mantleInX=0,this.mantleInZ=Math.sign(a));let o=Math.max(n-q.MANTLE_OVER_TIME,0),s=(r>r5?r*o:0)+q.HULL_HALF_WIDTH;this.mantleEdge.set(e.prevPos.x+this.mantleInX*s,e.prevPos.y+t,e.prevPos.z+this.mantleInZ*s)}update(e){e.mode===`vault`&&this.vaultKnown&&this.trackVault(e),e.mode===`mantle`&&this.mantleKnown&&this.trackMantle(e),e.mode===`wallrun`&&e.wallSide!==0&&this.trackWall(e)}trackVault(e){if(this.vaultSettled)return;let t=e.vel,n=Math.hypot(t.x,t.z);n>r5&&(this.vaultDirX=t.x/n,this.vaultDirZ=t.z/n);let r=this.vaultTopY+q.VAULT_CLEARANCE-e.pos.y;t.y>t5&&r>n5?this.placeVaultPlant(e,n*r/t.y):this.vaultSettled=!0}placeVaultPlant(e,t){let n=Ex+t;this.vaultPlant.set(e.pos.x+this.vaultDirX*n+this.vaultDirZ*e5,this.vaultTopY,e.pos.z+this.vaultDirZ*n-this.vaultDirX*e5)}trackMantle(e){let t=this.mantleEdge;if(e.pos.y>=t.y-.02)return;let n=(e.pos.x-t.x)*this.mantleInX+(e.pos.z-t.z)*this.mantleInZ+q.HULL_HALF_WIDTH;n>0&&(t.x+=this.mantleInX*n,t.z+=this.mantleInZ*n)}trackWall(e){this.wallKnown=!0,this.wallNormalX=e.wallNormalX,this.wallNormalZ=e.wallNormalZ,this.wallOffset=e.pos.x*e.wallNormalX+e.pos.z*e.wallNormalZ-q.HULL_HALF_WIDTH;let t=e.vel.x*e.wallNormalX+e.vel.z*e.wallNormalZ,n=e.vel.x-e.wallNormalX*t,r=e.vel.z-e.wallNormalZ*t,i=Math.hypot(n,r);i>r5&&(this.wallAlongX=n/i,this.wallAlongZ=r/i)}},a5=new V(0,1,0),o5=new V,s5=new V,c5=new V,l5=new V,u5=new lr,d5=new V,f5=new V;function p5(e,t,n,r){o5.subVectors(n,t);let i=o5.length();e.position.copy(t),i>1e-6&&e.quaternion.setFromUnitVectors(a5,o5.divideScalar(i)),e.scale.set(1,Math.max(i,.001)/r,1)}function m5(e,t,n){return l5.copy(t).negate(),s5.crossVectors(n,l5),s5.lengthSq()<1e-10&&(s5.set(1,0,0).addScaledVector(l5,-l5.x),s5.lengthSq()<1e-10&&s5.set(0,0,1)),s5.normalize(),c5.crossVectors(l5,s5),u5.makeBasis(s5,c5,l5),e.setFromRotationMatrix(u5)}function h5(e,t,n,r,i,a){d5.subVectors(t,e);let o=d5.length();o<1e-6?(d5.set(0,-1,0),o=0):d5.divideScalar(o);let s=(r+i)*.999,c=Math.abs(r-i)+.001,l=Math.min(Math.max(o,c),s);l!==o&&t.copy(e).addScaledVector(d5,l);let u=(r*r-i*i+l*l)/(2*l),d=Math.sqrt(Math.max(r*r-u*u,0));f5.copy(n).addScaledVector(d5,-n.dot(d5)),f5.lengthSq()<1e-8&&(f5.set(0,0,-1).addScaledVector(d5,d5.z),f5.lengthSq()<1e-8&&f5.set(1,0,0)),f5.normalize(),a.copy(e).addScaledVector(d5,u).addScaledVector(f5,d)}var g5=1/120,_5=class{frequency;damping;position=0;velocity=0;constructor(e,t){this.frequency=e,this.damping=t}kick(e){this.velocity+=e}step(e){let t=this.frequency*this.frequency,n=2*this.damping*this.frequency,r=e;for(;r>1e-6;){let e=Math.min(r,g5);this.velocity+=(-t*this.position-n*this.velocity)*e,this.position+=this.velocity*e,r-=e}}reset(){this.position=0,this.velocity=0}};function v5(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new yo;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=y5(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=y5(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function y5(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;let c=s.isInterleavedBufferAttribute?h:s.gpuType;if(i===-1&&(i=c),i!==c)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new to(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}new Int32Array(new Float64Array(1).buffer);var b5={upperLength:.29,forearmLength:.27,handLength:.19,palmOffset:.06,palmDrop:.016},x5={thighLength:.44,shinLength:.43,ankleHeight:.1,hipSpacing:.1},S5=.69,C5=.36,w5=.05,T5=.042,E5=.031,e7=[.03,.056],t7=.013,n7=.002,r7=.074,i7=.052,a7=.04,o7=.118,s7=.1,c7=1.3,l7=.8,u7=.022,d7={z:-.012,halfWidth:.037,bottom:-.02,top:.028},f7={z:-.1,halfWidth:.044,bottom:-.012,top:.017},p7=-.066,m7=14,h7=.004;function g7(e,t){let n=new U(t),r=e.getAttribute(`position`).count,i=new Float32Array(r*3);for(let e=0;e<r;e++)i[e*3]=n.r,i[e*3+1]=n.g,i[e*3+2]=n.b;return e.setAttribute(`color`,new to(i,3)),e.deleteAttribute(`uv`),e}function _7(e){let t=v5(e);for(let t of e)t.dispose();return t}function v7(e,t,n,r){let i=new Tc(n,t,e,m7,1,!0);i.translate(0,e/2,0);let a=new tl(t,m7,8),o=new tl(n,m7,8);return o.translate(0,e,0),_7([g7(i,r),g7(a,r),g7(o,r)])}function y7(){let e=b5.forearmLength,t=new Tc(E5,T5,e,m7,1);t.translate(0,e/2,0);let n=new tl(T5,m7,8),r=[g7(t,J.kitSleeve),g7(n,J.kitSleeve)];for(let t of e7){let n=e-t,i=G(T5,E5,(n-t7/2)/e)+n7,a=new Tc(i,i,t7,m7,1);a.translate(0,n,0),r.push(g7(a,J.routeWhite))}return _7(r)}function b7(e,t){let n=new Sc(1,1,1),r=n.getAttribute(`position`);for(let n=0;n<r.count;n++){let i=r.getZ(n)>0?e:t;r.setXYZ(n,r.getX(n)*2*i.halfWidth,G(i.bottom,i.top,r.getY(n)+.5),i.z)}return n.computeVertexNormals(),n}function x7(e){let t=new Tc(.039,.039,.036,m7,1);t.rotateX(Math.PI/2),t.scale(1.08,.86,1),t.translate(0,.002,-.004);let n=b7(d7,f7),r=b7({z:f7.z,halfWidth:.043,bottom:-.011,top:.016},{z:-.15,halfWidth:.04,bottom:-.019,top:.005}),i=b7({z:-.15,halfWidth:.04,bottom:-.019,top:.005},{z:-b5.handLength,halfWidth:.036,bottom:-.036,top:-.016}),a=b7({z:0,halfWidth:.014,bottom:-.013,top:.011},{z:-.072,halfWidth:.011,bottom:-.011,top:.007});a.rotateY(e*.5),a.translate(-e*.034,-.004,-.03);let o=Math.atan2(d7.top-f7.top,d7.z-f7.z),s=(d7.z-p7)/(d7.z-f7.z),c=new el(.0165,.0255,28);return c.rotateX(-Math.PI/2-o),c.translate(0,G(d7.top,f7.top,s)+.001,p7),_7([g7(t,J.kitGlove),g7(n,J.kitGlove),g7(r,J.kitGlove),g7(i,J.kitGlove),g7(a,J.kitGlove),g7(c,J.routeWhite)])}function S7(){let e=-x5.ankleHeight,t=.028,n=new Sc(.104,t,.288);n.translate(0,e+t/2,-.06);let r=.07,i=new Sc(.096,r,.272,1,1,3);i.translate(0,e+t+r/2,-.06);let a=i.getAttribute(`position`),o=e+t+r;for(let e=0;e<a.count;e++){let t=a.getZ(e);a.getY(e)>o-1e-4&&t<-.02&&a.setY(e,o-(t<-.15?.04:t<-.06?.03:.012))}i.computeVertexNormals();let s=new Tc(.05,.05,.05,m7,1);return s.translate(0,-.015,.012),_7([g7(n,J.kitSole),g7(i,J.kitShoe),g7(s,J.kitShoe)])}function C7(){let e=new Cc(.086,x5.hipSpacing*2,6,m7);return e.rotateZ(Math.PI/2),e.scale(1,1,.86),g7(e,J.kitTrouser)}function w7(){let e=new Tc(s7,o7,C5,m7,1);e.translate(0,C5/2,0);let t=.052,n=G(o7,s7,t/C5)+n7,r=new Tc(n,n,u7,m7,1,!0);r.translate(0,t-u7/2,0);let i=_7([g7(e,J.kitSleeve),g7(r,J.routeWhite)]);return i.scale(c7,1,l7),i}function T7(){let e=new tl(.11,12,8),t=new Cc(.13,.30999999999999994,4,12);t.translate(0,-.40499999999999997,0),t.scale(1.42,1,.92);for(let n of[e,t])n.deleteAttribute(`uv`);return _7([e,t])}var E7=class{arms;legs;pelvis;trunk;shadowProxy;material=new fl({vertexColors:!0});armMaterials=[new fl({vertexColors:!0,transparent:!0}),new fl({vertexColors:!0,transparent:!0})];shadowOnlyMaterial=new ss({colorWrite:!1,depthWrite:!1});geometries=[];constructor(){this.shadowOnlyMaterial.allowOverride=!1;let e=this.own(v7(b5.upperLength,w5,T5,J.kitSleeve)),t=this.own(y7()),n=this.own(v7(x5.thighLength,r7,i7,J.kitTrouser)),r=this.own(v7(x5.shinLength,i7,a7,J.kitTrouser)),i=this.own(S7()),a=(n,r)=>{let i=this.armMaterials[n<0?0:1];return{upper:this.part(e,`body:upper-arm-${r}`,i),forearm:this.part(t,`body:forearm-${r}`,i),hand:this.part(this.own(x7(n)),`body:hand-${r}`,i)}},o=e=>({thigh:this.part(n,`body:thigh-${e}`,this.material),shin:this.part(r,`body:shin-${e}`,this.material),shoe:this.part(i,`body:shoe-${e}`,this.material)});this.arms=[a(-1,`left`),a(1,`right`)],this.legs=[o(`left`),o(`right`)],this.pelvis=this.part(this.own(C7()),`body:pelvis`,this.material),this.trunk=this.part(this.own(w7()),`body:trunk`,this.material),this.trunk.castShadow=!1,this.shadowProxy=new Ts(this.own(T7()),this.shadowOnlyMaterial),this.shadowProxy.name=`body:shadow-proxy`,this.shadowProxy.castShadow=!0}setArmOpacity(e,t){let n=this.armMaterials[e],r=t>h7;n.opacity=t,n.colorWrite=r,n.depthWrite=r,n.allowOverride=r}dispose(){for(let e of this.geometries)e.dispose();this.material.dispose();for(let e of this.armMaterials)e.dispose();this.shadowOnlyMaterial.dispose()}own(e){return this.geometries.push(e),e}part(e,t,n){let r=new Ts(e,n);return r.name=t,r.castShadow=!0,r.receiveShadow=!0,r}},e9=Math.tan(35*o1),t9=.42,n9=1.1,r9=4/3;function i9(e,t,n,r){return{wrist:new V(...e),fingers:new V(...t).normalize(),back:new V(...n).normalize(),forearm:new V(...r).normalize()}}var a9=i9([.23,-.45,-.06],[0,-.5,-.87],[.9,.4,0],[0,-.35,-.94]),o9=i9([.24,-.225,-.42],[-.12,.2,-.97],[.3,.85,.4],[-.04,.42,-.9]),s9=i9([.235,-.225,-.37],[.1,.02,-.99],[.12,.98,.12],[.05,.3,-.95]),c9=i9([.235,-.21,-.46],[.1,.02,-.99],[.1,.98,.15],[.04,.36,-.93]),l9=i9([.225,-.205,-.38],[.15,0,-.99],[.2,.97,.1],[.12,.3,-.95]),u9=.035,d9=[.2,-.22,.03],f9=[.235,-.74,.03],p9=.1,m9=.13,h9=new V(0,-.93,-.36).normalize(),g9=new V(0,-.5,-.87).normalize(),_9=.25,v9=.08,y9=[.27,-.24,-.47],b9=.94,x9=.34,S9=new V(.42,.3,-.86).normalize(),C9=.075,w9=.17,T9=.18,E9=.25,eS=.8,tS=6*o1,nS=.03,rS=30*o1,iS=6*o1,aS=.1,oS=.1,sS=.13,cS=.6,lS=.3,uS=Math.cos(tS),dS=Math.sin(tS),fS=Math.cos(rS),pS=Math.sin(rS),mS=Math.cos(iS),hS=Math.sin(iS),gS=.85,_S=.15,vS=14,yS=.6,bS=.001,xS=.85,SS=.8,CS=.8,wS=.25,TS=new V(-.07,.96,-.26).normalize(),ES=-.35,eC=-.05,tC=.35,nC=.27,rC=.07,iC=.018,aC=2*o1,oC=.02,sC=16,cC=.17,lC=.25,uC=1e-4,dC=new V(0,1,0),fC=class{camera;kit;motion;anchors;root=new fi;rigToWorld=new lr;worldToRig=new lr;bodyToRig=new lr;lagYaw=0;lagPitch=0;lastYaw=0;lastPitch=0;snapPending=!0;sliding=!1;vaultPassed=!1;vaultRelease=0;wrist=new V;fingers=new V;back=new V;forearm=new V;totalWeight=0;plantedWeight=0;shoulder=new V;shoulderWorld=new V;elbow=new V;palmWorld=new V;fingersWorld=new V;normalWorld=new V;poseWrist=new V;poseFingers=new V;poseBack=new V;poseForearm=new V;reachLine=new V;thighAxis=new V;thighFront=new V;thighOut=new V;thighOff=new V;thighFlat=new V;elbowSpot=new V;bodyToWorld=new lr;constructor(e,t,n,r){this.camera=e,this.kit=t,this.motion=n,this.anchors=r,this.root.name=`body:arms`;for(let e of t.arms)this.root.add(e.upper,e.forearm,e.hand);e.add(this.root)}reset(){this.snapPending=!0}update(e,t){this.sliding=e.mode===`slide`,this.updateRoot(e,t),this.updateVaultRelease(e,t),this.solveArm(0,-1),this.solveArm(1,1),this.snapPending=!1}updateRoot(e,t){let n=this.camera,r=n.projectionMatrix.elements,i=1/r[5],a=r[5]/r[0],o=l1(e9/i,t9,n9),s=Math.min(1,a/r9);if(this.snapPending)this.lagYaw=0,this.lagPitch=0;else if(t>0){let n=h1(this.lastYaw,e.yaw)/t,r=(e.pitch-this.lastPitch)/t;this.lagYaw=m1(this.lagYaw,l1(-n*iC,-aC,aC),sC,t),this.lagPitch=m1(this.lagPitch,l1(-r*iC,-aC,aC),sC,t)}this.lastYaw=e.yaw,this.lastPitch=e.pitch;let c=l1(this.motion.landing.position*lC,-.02,oC),l=this.root;l.position.set(-this.lagYaw*cC,-c,0),l.rotation.set(this.lagPitch,this.lagYaw,0),l.scale.set(s,1,o),l.updateMatrix(),this.rigToWorld.multiplyMatrices(n.matrixWorld,l.matrix),this.worldToRig.copy(this.rigToWorld).invert();let u=n.matrixWorld.elements;this.bodyToWorld.makeRotationY(e.yaw).setPosition(u[12],u[13],u[14]),this.bodyToRig.multiplyMatrices(this.worldToRig,this.bodyToWorld)}updateVaultRelease(e,t){let n=this.anchors;if(!n.vaultKnown){this.vaultPassed=!1,this.vaultRelease=0;return}this.shoulderWorld.set(-d9[0],d9[1],d9[2]).applyMatrix4(this.bodyToWorld);let r=(n.vaultPlant.x-this.shoulderWorld.x)*n.vaultDirX+(n.vaultPlant.z-this.shoulderWorld.z)*n.vaultDirZ;r<-.3?this.vaultPassed=!0:r>_S&&e.mode===`vault`&&(this.vaultPassed=!1);let i=+!!this.vaultPassed;this.vaultRelease=this.snapPending?i:m1(this.vaultRelease,i,vS,t)}solveArm(e,t){let n=this.motion,r=this.anchors;this.wrist.set(0,0,0),this.fingers.set(0,0,0),this.back.set(0,0,0),this.forearm.set(0,0,0),this.totalWeight=0,this.plantedWeight=0,this.shoulderWorld.set(d9[0]*t,d9[1],d9[2]).applyMatrix4(this.bodyToWorld),this.shoulder.copy(this.shoulderWorld).applyMatrix4(this.worldToRig),n.sprint>uC&&this.mixPump(t),this.mix(s9,t,n.armsAir*(1-n.fall)),this.mix(c9,t,n.armsAir*n.fall);let i=t<0?n.wallLeft:n.wallRight,a=t<0?n.wallRight:n.wallLeft;this.mix(l9,t,a),i>uC&&r.wallKnown&&this.mixWallHand(t,i),t<0?n.vault>uC&&r.vaultKnown&&this.mixVaultHand(t):this.mix(s9,t,n.vault),n.mantle>uC&&r.mantleKnown&&this.mixMantleHand(t);let o=f1(0,_9,this.totalWeight),s=Math.min(this.totalWeight,1);this.totalWeight<.9999&&this.mixRest(t,1-this.totalWeight),this.wrist.divideScalar(this.totalWeight);let c=this.plantedWeight/this.totalWeight;this.fingers.lengthSq()<uC&&this.fingers.set(0,0,-1),this.back.lengthSq()<uC&&this.back.set(0,1,0),this.forearm.lengthSq()<uC&&this.forearm.set(0,0,-1),this.fingers.normalize(),this.back.normalize(),this.forearm.normalize();let l=0;if(t<0&&r.thighKnown){let e=f1(0,cS,n.slide)*(this.sliding?1:1-c);e>uC&&(l=this.layThighHand(e/(e+(1-e)*s)),c+=(1-c)*l,o=Math.max(o,f1(0,_9,e)))}let u=n.landing.position*(1-c);this.wrist.y-=u,this.wrist.z+=u*tC;let d=1-l;this.keepClearOfLens(this.wrist,d),this.elbow.copy(this.wrist).addScaledVector(this.forearm,-b5.forearmLength),this.keepClearOfLens(this.elbow,d),this.shoulder.y-=this.aboveFrameBottom(this.shoulder,v9)*o,this.kit.setArmOpacity(e,o);let f=this.kit.arms[e];f.hand.position.copy(this.wrist),m5(f.hand.quaternion,this.fingers,this.back),p5(f.forearm,this.elbow,this.wrist,b5.forearmLength),p5(f.upper,this.shoulder,this.elbow,b5.upperLength)}mix(e,t,n){n<=uC||(this.wrist.x+=e.wrist.x*t*n,this.wrist.y+=e.wrist.y*n,this.wrist.z+=e.wrist.z*n,this.fingers.x+=e.fingers.x*t*n,this.fingers.y+=e.fingers.y*n,this.fingers.z+=e.fingers.z*n,this.back.x+=e.back.x*t*n,this.back.y+=e.back.y*n,this.back.z+=e.back.z*n,this.forearm.x+=e.forearm.x*t*n,this.forearm.y+=e.forearm.y*n,this.forearm.z+=e.forearm.z*n,this.totalWeight+=n)}mixScratch(e){this.wrist.addScaledVector(this.poseWrist,e),this.fingers.addScaledVector(this.poseFingers,e),this.back.addScaledVector(this.poseBack,e),this.forearm.addScaledVector(this.poseForearm,e),this.totalWeight+=e}swingOf(e){return Math.cos(a1*(this.motion.stride-(e>0?.5:0)))}mixRest(e,t){let n=this.motion.gait,r=this.swingOf(e)*n;this.poseWrist.set(f9[0]*e,f9[1]+p9*n,f9[2]-m9*r).applyMatrix4(this.bodyToRig),this.poseForearm.lerpVectors(h9,g9,n).transformDirection(this.bodyToRig),this.poseFingers.copy(this.poseForearm),this.poseBack.set(e,0,0).transformDirection(this.bodyToRig),this.mixScratch(t)}mixPump(e){let t=.5+.5*this.swingOf(e);this.poseWrist.lerpVectors(a9.wrist,o9.wrist,t),this.poseWrist.z-=u9*Math.sin(Math.PI*t),this.poseFingers.lerpVectors(a9.fingers,o9.fingers,t),this.poseBack.lerpVectors(a9.back,o9.back,t),this.poseForearm.lerpVectors(a9.forearm,o9.forearm,t),this.flipScratch(e),this.mixScratch(this.motion.sprint)}flipScratch(e){e>0||(this.poseWrist.x=-this.poseWrist.x,this.poseFingers.x=-this.poseFingers.x,this.poseBack.x=-this.poseBack.x,this.poseForearm.x=-this.poseForearm.x)}mixWallHand(e,t){let n=this.anchors,r=this.palmWorld.set(y9[0]*e,y9[1],y9[2]).applyMatrix4(this.rigToWorld),i=r.x*n.wallNormalX+r.z*n.wallNormalZ-n.wallOffset;r.x-=n.wallNormalX*i,r.z-=n.wallNormalZ*i,this.fingersWorld.set(n.wallAlongX*b9,x9,n.wallAlongZ*b9).normalize(),this.normalWorld.set(n.wallNormalX,0,n.wallNormalZ);let a=this.plantScratch();this.poseForearm.copy(S9),this.poseForearm.x*=e,this.mixPlanted(t*a)}mixVaultHand(e){let t=this.anchors;this.palmWorld.copy(t.vaultPlant),this.fingersWorld.set(t.vaultDirX+t.vaultDirZ*E9,0,t.vaultDirZ-t.vaultDirX*E9).normalize(),this.normalWorld.copy(dC),this.plantScratch(),this.keepInSight(this.poseWrist),this.aimForearmFromShoulder(e),this.mixPlanted(this.motion.vault*(1-this.vaultRelease))}mixMantleHand(e){let t=this.anchors,n=t.mantleInX,r=t.mantleInZ,i=e*w9;this.palmWorld.set(t.mantleEdge.x+n*C9-r*i,t.mantleEdge.y,t.mantleEdge.z+r*C9+n*i),this.fingersWorld.set(n+r*e*T9,0,r-n*e*T9).normalize(),this.normalWorld.copy(dC);let a=this.plantScratch();this.keepInSight(this.poseWrist),this.aimForearmFromShoulder(e),this.mixPlanted(this.motion.mantle*a)}layThighHand(e){let t=this.anchors,n=this.thighAxis.subVectors(t.thighKnee,t.thighHip),r=n.length();if(r<uC)return 0;n.divideScalar(r);let i=this.thighOut.set(t.thighOutX,0,t.thighOutZ);if(i.addScaledVector(n,-i.dot(n)),i.lengthSq()<uC)return 0;i.normalize();let a=this.thighFront.crossVectors(n,i),o=this.thighOff.copy(a).multiplyScalar(uS).addScaledVector(i,dS),s=this.thighFlat.copy(a).multiplyScalar(dS).addScaledVector(i,-uS).multiplyScalar(pS).addScaledVector(n,fS),c=G(r7,i7,eS);return this.palmWorld.copy(t.thighHip).addScaledVector(n,eS*r).addScaledVector(o,c+nS+lS*(1-e)),this.fingersWorld.copy(s).multiplyScalar(mS).addScaledVector(o,-hS),this.normalWorld.copy(o).multiplyScalar(mS).addScaledVector(s,hS),this.plantScratch(),this.elbowSpot.copy(t.thighHip).addScaledVector(n,aS*r).addScaledVector(a,oS).addScaledVector(i,sS).applyMatrix4(this.worldToRig),this.poseForearm.subVectors(this.poseWrist,this.elbowSpot).normalize(),this.wrist.lerp(this.poseWrist,e),this.fingers.lerp(this.poseFingers,e).normalize(),this.back.lerp(this.poseBack,e).normalize(),this.forearm.lerp(this.poseForearm,e).normalize(),e}plantScratch(){let e=this.reachLine.subVectors(this.palmWorld,this.shoulderWorld).length();this.poseFingers.copy(this.fingersWorld).transformDirection(this.worldToRig);let t=this.rigToWorld.elements,n=this.normalWorld;return this.poseBack.set(n.x*t[0]+n.y*t[1]+n.z*t[2],n.x*t[4]+n.y*t[5]+n.z*t[6],n.x*t[8]+n.y*t[9]+n.z*t[10]).normalize(),this.poseWrist.copy(this.palmWorld).applyMatrix4(this.worldToRig).addScaledVector(this.poseBack,b5.palmDrop).addScaledVector(this.poseFingers,-b5.palmOffset),1-f1(gS,1.15,e)}mixPlanted(e){e<=uC||(this.mixScratch(e),this.plantedWeight+=e)}keepInSight(e){let t=Math.min(e.length(),yS),n=-e.z,r=-e9*xS,i=e9*SS,a=e9*r9*CS,o=Math.max(n,bS),s=l1(e.x/o,-a,a),c=l1(e.y/o,r,i),l=t/Math.hypot(s,c,1);e.set(s*l,c*l,-l)}aimForearmFromShoulder(e){let t=this.poseForearm.subVectors(this.poseWrist,this.shoulder).normalize();t.y+=wS,t.normalize();let n=f1(ES,eC,this.poseWrist.y);t.x=G(t.x,TS.x*e,n),t.y=G(t.y,TS.y,n),t.z=G(t.z,TS.z,n),t.normalize()}aboveFrameBottom(e,t){let n=-e.z;return n<=0?0:Math.max(e.y+e9*n+t,0)}keepClearOfLens(e,t=1){let n=-e.z;if(n<=0||n>=.33)return;let r=-e9*n-rC;e.y<=r||(e.y=G(e.y,r,(1-f1(nC,.33,n))*t))}};function pC(e,t,n){return{ankle:new V(...e),knee:new V(...t).normalize(),pitch:n*o1}}var mC=pC([.1,.34,-.2],[.1,.1,-1],-28),hC=pC([.1,.4,.16],[.1,0,-1],-35),gC=pC([.1,.13,-.12],[.1,.1,-1],-14),_C=pC([.1,.16,.06],[.1,.1,-1],-18),vC=pC([.1,.15,-.83],[.1,1,-.3],52),yC=pC([-.15,.12,-.68],[-.45,1,-.2],18),bC=pC([.15,.14,.12],[.12,-.2,-1],-30),xC=pC([0,.19,.2],[.12,-.2,-1],-30),SC=pC([.1,.15,.03],[.1,0,-1],-40),CC=pC([.1,.32,-.2],[.1,.2,-1],-10),wC=.965,TC=.08,EC=.43,ew=.16,tw=.6,nw=.12,rw=.03,iw=.2,aw=-.12,ow=25*o1,sw=88*o1,cw=.15,lw=.045,uw=.35,dw=.08,fw=22*o1,pw=.13,mw=.08,hw=.14,gw=-.1,_w=.42,vw=.8,yw=.04,bw=.3,xw=.8,Sw=.4,Cw=.185,ww=q.RUN_SPEED/q.SPRINT_SPEED,Tw=2.5,Ew=.22,eT=.4,tT=.5,nT=.19,rT=.03,iT=.6,aT=.5,oT=.9,sT=.2,cT=.084,lT=new V(.1,.1,-1).normalize(),uT=new V(0,-1,0),dT=1e-4,fT=class{camera;kit;motion;anchors;root=new fi;bodyYaw=0;snapPending=!0;hipHeight=wC;hipBack=nw;bow=0;bowShift=0;travelX=0;travelZ=-1;wallSide=0;wallWeight=0;stepUp=0;ankle=new V;kneeAim=new V;pitch=0;toeOut=0;lean=0;totalWeight=0;eye=new V;hip=new V;knee=new V;toes=new V;shoeUp=new V;spine=new V;chest=new V;constructor(e,t,n,r,i){this.camera=t,this.kit=n,this.motion=r,this.anchors=i,this.root.name=`body:legs`;for(let e of n.legs)this.root.add(e.thigh,e.shin,e.shoe);this.root.add(n.pelvis,n.trunk,n.shadowProxy),e.add(this.root)}reset(){this.snapPending=!0}update(e,t,n){this.updateRoot(e,t,n),this.updateHips(),this.solveLeg(0,-1),this.publishThigh(),this.solveLeg(1,1),this.placeTorso(),this.placeTrunk(),this.snapPending=!1}updateRoot(e,t,n){let r=this.motion,i=this.anchors,a=u1(t),o=this.root;o.position.set(G(e.prevPos.x,e.pos.x,a),G(e.prevPos.y,e.pos.y,a),G(e.prevPos.z,e.pos.z,a)),this.wallWeight=Math.max(r.wallLeft,r.wallRight);let s=Math.max(r.slide,this.wallWeight),c=x1(r.travelX,r.travelZ),l=e.yaw+h1(e.yaw,c)*s;this.snapPending?this.bodyYaw=l:this.bodyYaw+=h1(this.bodyYaw,l)*(1-Math.exp(-30*n)),o.rotation.set(0,this.bodyYaw,0);let u=Math.cos(this.bodyYaw),d=Math.sin(this.bodyYaw);this.travelX=r.travelX*u-r.travelZ*d,this.travelZ=r.travelX*d+r.travelZ*u,this.wallSide=i.wallKnown?l1(-(i.wallNormalX*u-i.wallNormalZ*d),-1,1):0;let f=this.camera.matrixWorld.elements,p=f[12]-o.position.x,m=f[14]-o.position.z;this.eye.set(p*u-m*d,f[13]-o.position.y,p*d+m*u),this.stepUp=f1(aT,oT,e.moveProgress),this.bow=f1(ow,sw,-e.pitch)}updateHips(){let e=this.motion,t=u1((q.EYE_HEIGHT-this.eye.y)/(q.EYE_HEIGHT-q.EYE_HEIGHT_LOW)),n=wC-TC*e.gait,r=G(EC,ew,e.slide),i=t*(1-e.mantle),a=this.bow*(1-i);this.hipHeight=G(n,r,i)-lw*a-Math.max(e.landing.position,0)*tw;let o=G(nw+rw*e.gait,iw,i),s=o+cw*a;this.hipBack=G(s,aw,e.slide),this.bowShift=(s-o)*(1-e.slide),this.kit.pelvis.position.set(0,this.hipHeight,this.hipBack)}placeTorso(){let e=this.kit.shadowProxy,t=this.spine.set(0,this.hipHeight,this.hipBack).sub(this.eye),n=t.length();e.position.copy(this.eye),n>dT&&e.quaternion.setFromUnitVectors(uT,t.divideScalar(n)),e.scale.set(1,Math.max(n,dT)/S5,1)}placeTrunk(){let e=this.camera.matrixWorld.elements,t=Math.cos(this.bodyYaw),n=Math.sin(this.bodyYaw),r=dw*n,i=dw*t,a=r*e[0]-uw*e[1]+i*e[2],o=r*e[4]-uw*e[5]+i*e[6],s=r*e[8]-uw*e[9]+i*e[10],c=Math.atan2(-o,-s);c<-Math.PI/2&&(c+=a1);let l=Math.atan(1/this.camera.projectionMatrix.elements[5])+fw;if(c<l){let e=Math.hypot(o,s);o=-e*Math.sin(l),s=-e*Math.cos(l)}let u=a*e[0]+o*e[4]+s*e[8],d=a*e[1]+o*e[5]+s*e[9],f=a*e[2]+o*e[6]+s*e[10];this.chest.set(this.eye.x+u*t-f*n,this.eye.y+d,this.eye.z+u*n+f*t),p5(this.kit.trunk,this.hip.set(0,this.hipHeight,this.hipBack),this.chest,C5)}solveLeg(e,t){let n=this.motion;this.ankle.set(0,0,0),this.kneeAim.set(0,0,0),this.pitch=0,this.toeOut=0,this.lean=0,this.totalWeight=0;let r=t===n.airLead,i=n.air*(1-n.descent),a=n.air*n.descent;this.mix(r?mC:hC,t,i),this.mix(r?gC:_C,t,a),this.mix(t>0?vC:yC,1,n.slide),this.mix(t>0?bC:xC,1,n.vault);let o=t>0?this.stepUp:0;this.mix(SC,t,n.mantle*(1-o)),this.mix(CC,t,n.mantle*o),this.mixStride(t,1-this.totalWeight);let s=1/this.totalWeight;this.ankle.multiplyScalar(s),this.pitch*=s,this.toeOut*=s,this.lean*=s,this.kneeAim.lengthSq()<dT&&this.kneeAim.copy(lT),this.ankle.z+=this.hipBack;let c=this.pitch<0?sT*Math.sin(-this.pitch):cT*Math.sin(this.pitch);this.ankle.y=Math.max(this.ankle.y,x5.ankleHeight*Math.cos(this.pitch)+c),this.hip.set(t*x5.hipSpacing,this.hipHeight,this.hipBack),h5(this.hip,this.ankle,this.kneeAim,x5.thighLength,x5.shinLength,this.knee);let l=this.kit.legs[e];p5(l.thigh,this.hip,this.knee,x5.thighLength),p5(l.shin,this.knee,this.ankle,x5.shinLength),l.shoe.position.copy(this.ankle);let u=Math.cos(this.pitch);this.toes.set(Math.sin(this.toeOut)*u,Math.sin(this.pitch),-Math.cos(this.toeOut)*u),this.shoeUp.set(this.lean,1,0),m5(l.shoe.quaternion,this.toes,this.shoeUp)}publishThigh(){let e=this.anchors,t=this.root.position,n=Math.cos(this.bodyYaw),r=Math.sin(this.bodyYaw);e.thighHip.set(t.x+this.hip.x*n+this.hip.z*r,t.y+this.hip.y,t.z+this.hip.z*n-this.hip.x*r),e.thighKnee.set(t.x+this.knee.x*n+this.knee.z*r,t.y+this.knee.y,t.z+this.knee.z*n-this.knee.x*r),e.thighOutX=-n,e.thighOutZ=r,e.thighKnown=!0}mix(e,t,n){n<=dT||(this.ankle.x+=e.ankle.x*t*n,this.ankle.y+=e.ankle.y*n,this.ankle.z+=e.ankle.z*n,this.kneeAim.x+=e.knee.x*t*n,this.kneeAim.y+=e.knee.y*n,this.kneeAim.z+=e.knee.z*n,this.pitch+=e.pitch*n,this.totalWeight+=n)}mixStride(e,t){if(t<=dT)return;let n=this.motion,r=n.gait,i=_w*r**+vw,a=G(Sw,Cw,f1(.2,ww,r)),o=n.stride-(e>0?0:.5);o-=Math.floor(o);let s,c=0,l;if(o<a){let e=o/a;s=i*(1-2*e),l=Ew*(1-f1(0,.35,e))-eT*f1(.55,1,e)}else{let e=(o-a)/(1-a);s=i*(-4*e*e*e+6*e*e-1-Tw*(2*e*e*e-3*e*e+e)),c=(yw+bw*r*r)*u1(r*6)*Math.sin(Math.PI*e**+xw),l=G(G(-.4,-.5,f1(0,.25,e)),Ew,f1(.3,.95,e))}let u=this.wallWeight,d=e*G(pw,mw,r)+s*this.travelX*tT,f=this.wallSide*nT+e*rT;this.ankle.x+=G(d,f,u)*t,this.ankle.y+=(x5.ankleHeight+c)*t,this.ankle.z+=(gw-this.bowShift+s*this.travelZ)*t,this.kneeAim.x+=lT.x*e*t,this.kneeAim.y+=lT.y*t,this.kneeAim.z+=lT.z*t,this.pitch+=l*r*t,this.toeOut+=e*hw*(1-r)*(1-u)*t,this.lean-=this.wallSide*Math.sin(iT)*u*t,this.totalWeight+=t}},pT={sprint:{rise:9,fall:9},air:{rise:13,fall:16},fall:{rise:6,fall:14},descent:{rise:9,fall:10},slide:{rise:16,fall:12},crouch:{rise:12,fall:12},wall:{rise:18,fall:12},vault:{rise:24,fall:12},mantle:{rise:26,fall:12},gait:{rise:10,fall:10}},mT=q.RUN_SPEED+.5,hT=6,gT=14,_T=1.5,vT=8,yT=6,bT=.5,xT=.11,ST=.6,CT=3.2,wT=.4,TT=.015,ET=.02;function eE(e,t,n,r){return m1(e,t,t>e?n.rise:n.fall,r)}var tE=class{sprint=0;air=0;armsAir=0;fall=0;descent=0;slide=0;crouch=0;wallLeft=0;wallRight=0;vault=0;mantle=0;gait=0;stride=0;airLead=1;travelX=0;travelZ=-1;freeSpeed=0;landing=new _5(13,.55);wasAirborne=!1;snapPending=!0;reset(){this.landing.reset(),this.gait=0,this.descent=0,this.wasAirborne=!1,this.snapPending=!0}onPlayerEvent(e){if(e.type===`land`){let t=Math.min(Math.max(e.impact*xT,ST),CT);this.landing.kick(e.intoSlide?t*wT:t)}else(e.type===`jump`||e.type===`wallJump`)&&this.landing.kick(-.45)}update(e,t){let n=e.mode,r=e.speed,i=this.snapPending?1/0:t,a=n===`ground`,o=n===`air`;this.landing.step(t);let s=a?f1(mT,q.SPRINT_SPEED,r):0,c=o?f1(hT,gT,-e.vel.y):0;this.sprint=eE(this.sprint,s,pT.sprint,i),this.air=eE(this.air,+!!o,pT.air,i);let l=f1(0,TT,this.landing.position+this.landing.velocity*ET);if(this.armsAir=o?eE(this.armsAir,1,pT.air,i):m1(this.armsAir,0,pT.air.fall*(1-l),i),this.fall=eE(this.fall,c,pT.fall,i),o){let t=f1(_T,vT,-e.vel.y);this.descent=eE(this.descent,t,pT.descent,i)}else this.descent=m1(this.descent,0,yT*(1-this.air),i);this.slide=eE(this.slide,+(n===`slide`),pT.slide,i),this.crouch=eE(this.crouch,+(n===`crouch`),pT.crouch,i),this.wallLeft=eE(this.wallLeft,+(n===`wallrun`&&e.wallSide<0),pT.wall,i),this.wallRight=eE(this.wallRight,+(n===`wallrun`&&e.wallSide>0),pT.wall,i),this.vault=eE(this.vault,+(n===`vault`),pT.vault,i),this.mantle=eE(this.mantle,+(n===`mantle`),pT.mantle,i);let u=a||n===`crouch`||n===`wallrun`;u&&(this.gait=eE(this.gait,u1(r/q.SPRINT_SPEED),pT.gait,i)),n!==`vault`&&n!==`mantle`&&(this.freeSpeed=r),r>bT&&(this.travelX=e.vel.x/r,this.travelZ=e.vel.z/r),this.updateStride(e,u,i),o&&!this.wasAirborne&&(this.airLead=Math.cos(a1*this.stride)>=0?1:-1),this.wasAirborne=o,this.snapPending=!1}updateStride(e,t,n){if(n===1/0){this.stride=e.stridePhase;return}if(t){let t=G(q.STRIDE_LENGTH_RUN,q.STRIDE_LENGTH_SPRINT,d1(q.RUN_SPEED,q.SPRINT_SPEED,e.speed));e.mode===`crouch`&&(t*=q.STRIDE_CROUCH_FACTOR),this.stride+=e.speed/(2*t)*n}let r=e.stridePhase-this.stride;r-=Math.round(r),this.stride+=r*(1-Math.exp(-18*n)),this.stride-=Math.floor(this.stride)}},nE=.1,rE=class{scene;camera;kit=new E7;motion=new tE;anchors=new i5;arms;legs;adoptedCamera;state=null;visible=!0;constructor(e,t){this.scene=e,this.camera=t,this.adoptedCamera=t.parent===null,this.adoptedCamera&&e.add(t),this.arms=new fC(t,this.kit,this.motion,this.anchors),this.legs=new fT(e,t,this.kit,this.motion,this.anchors)}onPlayerEvent(e){this.motion.onPlayerEvent(e);let t=this.state;if(t){if(e.type===`vault`){let n=this.motion.freeSpeed>=q.INTERACT_LOOK_SPEED;this.anchors.beginVault(t,e.height,n?this.motion.travelX:_1(t.yaw),n?this.motion.travelZ:v1(t.yaw))}else e.type===`mantle`&&this.anchors.beginMantle(t,e.height,e.duration)}}update(e,t,n){if(this.state=e,!this.visible)return;let r=n>0?Math.min(n,nE):0;this.camera.updateWorldMatrix(!0,!1),this.motion.update(e,r),this.anchors.update(e),this.legs.update(e,t,r),this.arms.update(e,r)}setVisible(e){e!==this.visible&&(this.visible=e,this.arms.root.visible=e,this.legs.root.visible=e,e&&this.reset())}reset(){this.motion.reset(),this.anchors.reset(),this.arms.reset(),this.legs.reset()}dispose(){this.arms.root.removeFromParent(),this.legs.root.removeFromParent(),this.adoptedCamera&&this.camera.parent===this.scene&&this.scene.remove(this.camera),this.kit.dispose()}},iE=5e-4,aE=4*iE,oE=.001,sE=1e-5,cE=.01,lE=.1,uE=class{world;blocker=null;clippedWishX=0;clippedWishZ=0;report={ground:null,landingSpeed:0,hitCeiling:!1,wallX:0,wallZ:0,removedSpeed:0,airStepped:!1};tuning;halfWidth;candidates=[];moveStart=s1();trial=s1();probePos=s1();stepProbe=s1();blockedX=!1;blockedZ=!1;headway=0;stepTop=-1/0;slipDeclined=!1;carriedX=0;carriedZ=0;constructor(e,t){this.world=e,this.tuning=t,this.halfWidth=t.HULL_HALF_WIDTH}isHullFree(e,t,n,r){let i=this.halfWidth;return this.world.isBoundsFree(e-i,t,n-i,e+i,t+r,n+i)}restoreCarried(e){e.x+=this.carriedX,e.z+=this.carriedZ,this.carriedX=0,this.carriedZ=0}dropCarried(){this.carriedX=0,this.carriedZ=0}makeStandingRoom(e,t){let n=this.tuning,r=this.halfWidth,i=n.HULL_HEIGHT;if(this.isHullFree(e.x,e.y,e.z,i))return!0;let a=this.candidates,o=this.world.collectBounds(e.x-r,e.y,e.z-r,e.x+r,e.y+i,e.z+r,a),s=0,c=0,l=0,u=0;for(let t=0;t<o;t++){let n=a[t];s=Math.max(s,e.x+r-n.minX),c=Math.max(c,n.maxX-(e.x-r)),l=Math.max(l,e.z+r-n.minZ),u=Math.max(u,n.maxZ-(e.z-r))}let d=0,f=0,p=n.CORNER_SLIP+iE;for(let n=0;n<4;n++){let r=n<2?0:2,a=(n===0?s:n===1?c:n===2?l:u)+iE;if(a>p)continue;let o=n%2==0?-a:a;if(this.probe(e,t,r,o),this.blocker)continue;let m=r===0?e.x+o:e.x,h=r===2?e.z+o:e.z;this.isHullFree(m,e.y,h,i)&&(d=r,f=o,p=a)}return f!==0&&(d===0?e.x+=f:e.z+=f,!0)}sweep(e,t,n,r){let i=this.probe(e,t,n,r);return n===0?e.x+=i:n===2?e.z+=i:this.blocker&&r<0?e.y=this.blocker.maxY:e.y+=i,i}probe(e,t,n,r){return this.sweepSpan(e,e.y,e.y+t,n,r)}sweepSpan(e,t,n,r,i){if(this.blocker=null,i===0)return 0;let a=this.halfWidth,o=e.x-a,s=e.z-a,c=e.x+a,l=e.z+a,u=i>0,d=u?i:-i,f=d+iE,p=o,m=t,h=s,g=c,_=n,v=l;r===0?u?g+=f:p-=f:r===1?u?_+=f:m-=f:u?v+=f:h-=f;let y=this.candidates,b=this.world.collectBounds(p,m,h,g,_,v,y),x=r===1&&!u?0:iE,S=(o+c)*.5,C=(s+l)*.5,w=d,T=null;for(let e=0;e<b;e++){let i=y[e],a;if((a=r===0?u?i.minX-c:o-i.maxX:r===1?u?i.minY-n:t-i.maxY:u?i.minZ-l:s-i.maxZ)<-.02)continue;let d=a>x?a-x:0;d<w?(w=d,T=i):d===w&&T&&r===1&&S>=i.minX&&S<=i.maxX&&C>=i.minZ&&C<=i.maxZ&&(T=i)}return this.blocker=T,u?w:-w}groundBelow(e,t,n){return this.probe(e,t,1,-n),this.blocker}walkableTop(e,t){let n=this.tuning.STEP_HEIGHT+oE,r=this.groundBelow(e,t,n);return r?r.maxY+n:-1/0}move(e,t,n,r,i){let a=this.tuning,o=this.moveHorizontal(e,t,r,n?a.GRAVITY_RISE:a.GRAVITY_FALL),s=e.pos,c=e.vel,l=c.y,u=this.integrateGravity(c,n,t),d=this.moveVertical(e,u);if(o.ground&&l<=0&&(o.landingSpeed=Math.min(a.TERMINAL_SPEED,Math.sqrt(l*l-2*a.GRAVITY_FALL*d))),!o.ground&&r&&i&&c.y<=0){let t=s.y,n=this.groundBelow(s,e.hullHeight,a.STEP_HEIGHT+oE);n&&(s.y=n.maxY,e.stepOffset+=t-s.y,c.y=0,o.ground=n)}return o}moveHorizontal(e,t,n,r=0){let i=this.tuning,a=this.report;a.ground=null,a.landingSpeed=0,a.hitCeiling=!1,a.wallX=0,a.wallZ=0,a.removedSpeed=0,a.airStepped=!1;let o=e.pos,s=e.vel,c=s.x*t,l=s.z*t;if(c===0&&l===0)return a;let u=Math.hypot(s.x,s.z),d=o.y,f=s.y<=i.AIR_STEP_MAX_RISE_SPEED?i.AIR_STEP_HEIGHT+oE:0,p=0;n?p=i.STEP_HEIGHT+oE:r>0&&(p=this.walkableTop(o,e.hullHeight)-o.y);let m=n||p>f;if(this.steppedSlideMove(o,e.hullHeight,c,l,m?p:f,!m),this.blockedX||this.blockedZ){let t=this.blockedX?c>0?1:-1:0,n=this.blockedZ?l>0?1:-1:0,i=r>0&&s.y>0&&this.riseWillClear(o,e.hullHeight,s.y,r,t,n);t!==0&&(a.wallX=t,i&&(this.carriedX=s.x),s.x=0),n!==0&&(a.wallZ=n,i&&(this.carriedZ=s.z),s.z=0),i||(a.removedSpeed=u-Math.hypot(s.x,s.z))}let h=o.y-d;return h!==0&&(e.stepOffset-=h,m||(a.airStepped=!0)),a}moveVertical(e,t){let n=this.report,r=e.vel.y,i=this.sweep(e.pos,e.hullHeight,1,t);return this.blocker&&(t<0?(n.ground=this.blocker,n.landingSpeed=Math.max(0,-r)):n.hitCeiling=!0,e.vel.y=0),i}steppedSlideMove(e,t,n,r,i,a){let o=this.moveStart;if(o.x=e.x,o.y=e.y,o.z=e.z,this.stepTop=a?-1/0:o.y+i,this.slipDeclined=!1,this.slideMove(e,t,n,r),this.stepTop=-1/0,i<=0||!this.blockedX&&!this.blockedZ)return;let s=this.slipDeclined,c=this.blockedX,l=this.blockedZ,u=c?n>0?1:-1:0,d=l?r>0?1:-1:0,f=this.trial;f.x=o.x,f.y=o.y,f.z=o.z;let p=this.sweep(f,t,1,i),m=p>0;if(m){this.slideMove(f,t,n,r);let i=Math.hypot(n,r),a=((e.x-o.x)*n+(e.z-o.z)*r)/i;m=((f.x-o.x)*n+(f.z-o.z)*r)/i>a+sE}if(m){let n=this.blockedX,r=this.blockedZ,i=!a||this.isOpenAhead(f,t,u,d);if(this.sweep(f,t,1,-p),this.blocker||(f.y=o.y),a&&(m=f.y>o.y&&(i||this.canCarryOn(f,t,u,d,!0))),m){e.x=f.x,e.y=f.y,e.z=f.z,this.blockedX=n,this.blockedZ=r;return}}s?(e.x=o.x,e.z=o.z,this.slideMove(e,t,n,r)):(this.blockedX=c,this.blockedZ=l)}isOpenAhead(e,t,n,r){let i=this.halfWidth;return!(n!==0&&(this.headway=Math.abs(this.probe(e,t,0,n*i)),this.blocker)||r!==0&&(this.headway=Math.abs(this.probe(e,t,2,r*i)),this.blocker))}canCarryOn(e,t,n,r,i){if(this.isOpenAhead(e,t,n,r))return!0;if(!i&&this.headway<=aE)return!1;let a=this.stepProbe;return a.x=e.x,a.y=e.y,a.z=e.z,this.sweep(a,t,1,this.tuning.AIR_STEP_HEIGHT+.001)>0&&this.isOpenAhead(a,t,n,r)}riseWillClear(e,t,n,r,i,a){let o=this.trial;o.x=e.x,o.y=e.y,o.z=e.z;let s=n*n/(2*r)+this.tuning.AIR_STEP_HEIGHT+oE;return this.sweep(o,t,1,s)>0&&this.canCarryOn(o,t,i,a,!1)}slideMove(e,t,n,r){let i=e.x,a=e.z,o=this.sweepPastCorner(e,t,0,n,r,null),s=this.sweepPastCorner(e,t,2,r,n,e.x-i);if(this.blockedX=o,this.blockedZ=s,!o&&!s)return;let c=this.probePos;c.x=i,c.y=e.y,c.z=a;let l=this.sweepPastCorner(c,t,2,r,n,null),u=this.sweepPastCorner(c,t,0,n,r,c.z-a),d=(e.x-i)*n+(e.z-a)*r;(c.x-i)*n+(c.z-a)*r>d+1e-12&&(e.x=c.x,e.z=c.z,this.blockedX=u,this.blockedZ=l)}sweepPastCorner(e,t,n,r,i,a){let o=this.sweep(e,t,n,r),s=this.blocker;if(!s)return!1;let c=r-o;if(Math.abs(c)<=500001e-9&&Math.abs(o)>=.5*Math.abs(r))return!1;if(s.maxY<=this.stepTop)return this.slipDeclined=!0,!0;if(Math.abs(r)<lE*Math.abs(i))return!0;let l=this.halfWidth,u=n===0,d=u?2:0,f=u?e.z:e.x,p=f+l-(u?s.minZ:s.minX),m=(u?s.maxZ:s.maxX)-(f-l),h=p<=m?-(p+iE):m+iE,g=o/r,_=a===null?-g*i:(1-g)*a;if(Math.abs(h)+(h<0?-_:_)<=this.tuning.CORNER_SLIP+5e-4&&(h*i>=0||Math.abs(i)<=Math.abs(r)||Math.abs(this.probe(e,t,d,i))<aE)){if(this.sweep(e,t,d,h),!this.blocker){let r=Math.max(Math.abs(c),cE);if(Math.abs(this.probe(e,t,n,c>0?r:-r))>=cE){let r=this.sweep(e,t,n,c);return this.blocker!==null&&Math.abs(c-r)>5e-4}}u?e.z=f:e.x=f}return this.blocker=s,!0}integrateGravity(e,t,n){let r=this.tuning,i=n,a=0;if(e.y>0){let o=t?r.GRAVITY_RISE:r.GRAVITY_FALL,s=e.y/o;if(s>=n)return a=e.y*n-.5*o*n*n,e.y-=o*n,a;a=.5*e.y*s,e.y=0,i=n-s}return a+=e.y*i-.5*r.GRAVITY_FALL*i*i,e.y-=r.GRAVITY_FALL*i,e.y<-r.TERMINAL_SPEED&&(e.y=-r.TERMINAL_SPEED,a=Math.max(a,-r.TERMINAL_SPEED*n)),a}applyGroundControl(e,t,n,r,i,a=this.tuning.OVERSPEED_DECAY){let o=this.tuning,s=e.x*t+e.z*n,c=e.x-s*t,l=e.z-s*n,u=Math.hypot(c,l);if(u>0){let e=Math.max(0,u-o.GROUND_GRIP*i)/u;c*=e,l*=e}if(s<0)s=Math.min(s+o.GROUND_BRAKE*i,r);else if(s<r){let e=1-(1-o.GROUND_ACCEL_TOP_FACTOR)*(s/r);s=Math.min(s+o.GROUND_ACCEL*e*i,r)}else s=Math.max(s-a*i,r);e.x=s*t+c,e.z=s*n+l}applyFriction(e,t,n){let r=Math.hypot(e.x,e.z);if(r<=0)return;let i=Math.max(0,r-t*n)/r;e.x*=i,e.z*=i}applyAirControl(e,t,n,r,i){let a=this.tuning,o=Math.max(Math.hypot(e.x,e.z),a.AIR_BASE_SPEED),s=a.AIR_ACCEL*r*i;e.x+=t*s,e.z+=n*s;let c=Math.hypot(e.x,e.z);if(c>o){let t=o/c;e.x*=t,e.z*=t}}clipWishToWalls(e,t,n){let r=this.tuning,i=e.pos,a=i.y+r.STEP_HEIGHT+oE,o=i.y+e.hullHeight;if(this.clippedWishX=t,this.clippedWishZ=n,!(o<=a)){if(t!==0){let e=t>0?aE:-.002;this.sweepSpan(i,a,o,0,e),this.blocker&&(this.clippedWishX=0)}if(n!==0){let e=n>0?aE:-.002;this.sweepSpan(i,a,o,2,e),this.blocker&&(this.clippedWishZ=0)}}}},dE=[.4,.9,1.4],fE=.001,pE=.02,mE=.5,hE=1e-9,gE=.05,_E=.05,vE=.1,yE=128,bE=0,xE=1,SE=2,CE=[1,.6,.3,0],wE=.999,TE=.001,EE=class{wallSolid=null;world;physics;tuning;halfWidth;maxEntrySin;maxAwaySin;maxWallJumpSpeed;found=[];faceCoord=0;faceSolid=null;sampleGap=new Float64Array(dE.length);sampleCoord=new Float64Array(dE.length);sampleSolid=[null,null,null];candidateAxis=0;candidateToward=1;candidateCoord=0;candidateSolid=null;wallAxis=0;wallToward=1;wallCoord=0;tangentX=0;tangentZ=0;wallSpeed=0;wallTime=0;wallDuration=0;forwardReleasedTime=0;strafeAwayTime=0;wallRunsSinceGround=0;lastPlaneValid=!1;lastPlaneAxis=0;lastPlaneToward=1;lastPlaneLow=0;lastPlaneHigh=0;scratch=s1();minAimDot;moveTime=0;pathS=new Float64Array(yE);pathY=new Float64Array(yE);pathLength=new Float64Array(yE);pathCount=0;pathCursor=0;pathStandIndex=0;pathStartX=0;pathStartZ=0;pathDirX=0;pathDirZ=0;vaultHeight=0;vaultEntrySpeed=0;ledgeAxis=0;ledgeToward=1;ledgeStart=0;ledgeContact=0;ledgeTarget=0;ledgeStartY=0;ledgeY=0;ledgeGap=0;ledgeHullHeight=0;ledgeOverTime=0;ledgeSolid=null;mantleRiseTime=0;mantleExitSpeed=0;constructor(e,t,n){this.world=e,this.physics=t,this.tuning=n,this.halfWidth=n.HULL_HALF_WIDTH,this.maxEntrySin=Math.sin(n.WALLRUN_MAX_ENTRY_ANGLE_DEG*o1),this.maxAwaySin=Math.sin(n.WALLRUN_MAX_AWAY_ANGLE_DEG*o1),this.maxWallJumpSpeed=Math.hypot(Math.max(n.SPRINT_SPEED+n.FLOW_BONUS_SPEED,n.SLIDE_BOOST_MAX_SPEED),n.WALLJUMP_PUSH),this.minAimDot=Math.cos(n.MANTLE_AIM_ANGLE_DEG*o1)}reset(){this.wallSolid=null,this.candidateSolid=null,this.faceSolid=null,this.sampleSolid.fill(null),this.ledgeSolid=null,this.moveTime=0,this.wallSpeed=0,this.wallTime=0,this.clearWallMemory()}beginSlide(e,t){let n=this.tuning;e.hullHeight=n.HULL_HEIGHT_LOW;let r=Math.hypot(e.vel.x,e.vel.z);if(!t||r<=0||r>=n.SLIDE_BOOST_MAX_SPEED)return;let i=Math.min(r+n.SLIDE_BOOST,n.SLIDE_BOOST_MAX_SPEED)/r;e.vel.x*=i,e.vel.z*=i}updateSlideVelocity(e,t){let n=this.tuning,r=e.vel,i=Math.hypot(r.x,r.z);if(i<=0)return;let a=Math.max(0,i-n.SLIDE_FRICTION*t),o=x1(r.x,r.z),s=n.SLIDE_STEER_RATE*t,c=o+l1(h1(o,e.yaw),-s,s);r.x=_1(c)*a,r.z=v1(c)*a}clearWallMemory(){this.wallRunsSinceGround=0,this.lastPlaneValid=!1}findWallRun(e,t,n){let r=this.tuning;if(!t||this.wallRunsSinceGround>=r.WALLRUN_CHAIN_MAX||e.hullHeight<r.HULL_HEIGHT||e.airTime<r.WALLRUN_MIN_AIR_TIME||e.vel.y<-r.WALLRUN_MAX_FALL_SPEED)return!1;let i=e.vel.x,a=e.vel.z,o=Math.hypot(i,a);if(o<r.WALLRUN_MIN_SPEED)return!1;let s=1/0,c=-1;for(let t=0;t<4;t++){let l=t<2?0:2,u=t%2==0?1:-1,d=(l===0?i:a)*u,f=l===0?a:i;if(Math.abs(f)<r.WALLRUN_MIN_SPEED||d>o*this.maxEntrySin||d<-o*this.maxAwaySin)continue;let p=this.scanWall(e,l,u,0);if(p<0||p>=s)continue;let m=this.faceCoord,h=this.faceSolid;if(this.isLastWallPlane(l,u,m))continue;let g=Math.max(Math.max(Math.abs(f),r.WALLRUN_MIN_KEEP_SPEED)*n,r.WALLRUN_MIN_WALL_AHEAD);if(this.wallGoesOn(e,l,u,f<0?-g:g,m)){if(p>r.WALLRUN_CLOSE_DIST){if(c<0&&(c=+!this.physics.groundBelow(e.pos,e.hullHeight,r.WALLRUN_FAR_DROP)),c===0)continue;let t=r.WALLRUN_FAR_WALL_AHEAD;if(t>g&&!this.wallGoesOn(e,l,u,f<0?-t:t,m))continue}s=p,this.candidateAxis=l,this.candidateToward=u,this.candidateCoord=m,this.candidateSolid=h}}return!(s===1/0||e.vel.y<0&&this.physics.groundBelow(e.pos,e.hullHeight,r.WALLRUN_LAND_CLEARANCE))}beginWallRun(e){let t=this.tuning,n=e.vel;this.wallAxis=this.candidateAxis,this.wallToward=this.candidateToward,this.wallCoord=this.candidateCoord,this.wallSolid=this.candidateSolid;let r=this.wallAxis===0,i=r?n.z:n.x,a=i>=0?1:-1;this.tangentX=r?0:a,this.tangentZ=r?a:0,this.wallSpeed=Math.max(Math.abs(i),t.WALLRUN_MIN_KEEP_SPEED),this.wallTime=0,this.wallDuration=t.WALLRUN_MAX_TIME*t.WALLRUN_CHAIN_TIME_FACTOR**+this.wallRunsSinceGround,this.forwardReleasedTime=0,this.strafeAwayTime=0,this.wallRunsSinceGround++,this.lastPlaneValid=!0,this.lastPlaneAxis=this.wallAxis,this.lastPlaneToward=this.wallToward,this.lastPlaneLow=this.wallCoord,this.lastPlaneHigh=this.wallCoord,n.x=this.tangentX*this.wallSpeed,n.z=this.tangentZ*this.wallSpeed,n.y=l1(n.y,t.WALLRUN_ENTRY_VY_MIN,t.WALLRUN_ENTRY_VY_MAX);let o=r?this.wallToward:0,s=r?0:this.wallToward;e.wallSide=o*-this.tangentZ+s*this.tangentX>0?1:-1,e.wallNormalX=-o,e.wallNormalZ=-s}wallRunRelease(e,t,n){let r=this.tuning;this.forwardReleasedTime=t.moveZ>0?0:this.forwardReleasedTime+n;let i=t.moveX*(y1(e.yaw)*e.wallNormalX+b1(e.yaw)*e.wallNormalZ);return this.strafeAwayTime=i>mE?this.strafeAwayTime+n:0,this.forwardReleasedTime>r.WALLRUN_RELEASE_TIME||this.strafeAwayTime>r.WALLRUN_STRAFE_OFF_TIME?`released`:this.wallTime+n>this.wallDuration+hE?(e.vel.x+=e.wallNormalX*r.WALLRUN_TIMEOUT_PUSH,e.vel.z+=e.wallNormalZ*r.WALLRUN_TIMEOUT_PUSH,`timeout`):null}updateWallRun(e,t){let n=this.tuning,r=this.physics,i=e.vel;this.wallTime+=t;let a=n.WALLRUN_SPEED+.5*e.flow*n.FLOW_BONUS_SPEED;this.wallSpeed=this.wallSpeed<a?Math.min(this.wallSpeed+n.WALLRUN_ACCEL*t,a):Math.max(this.wallSpeed-n.OVERSPEED_DECAY*t,a);let o=this.wallTime/this.wallDuration,s=G(n.WALLRUN_VY_START,n.WALLRUN_VY_END,o**1.5);i.y=p1(i.y,s,n.WALLRUN_VY_RATE*t),r.sweep(e.pos,e.hullHeight,this.wallAxis,this.wallToward*n.WALLRUN_STICK_SPEED*t),i.x=this.tangentX*this.wallSpeed,i.z=this.tangentZ*this.wallSpeed;let c=r.moveHorizontal(e,t,!1),l=c.wallX!==0||c.wallZ!==0;return r.moveVertical(e,i.y*t),c.ground?`landed`:l?`blocked`:this.scanWall(e,this.wallAxis,this.wallToward,0)<0||Math.abs(this.faceCoord-this.wallCoord)>n.CORNER_SLIP?`wallEnd`:(this.wallCoord=this.faceCoord,this.wallSolid=this.faceSolid,this.wallCoord<this.lastPlaneLow&&(this.lastPlaneLow=this.wallCoord),this.wallCoord>this.lastPlaneHigh&&(this.lastPlaneHigh=this.wallCoord),this.wallSpeed<n.WALLRUN_END_SPEED?`slow`:null)}wallJump(e){let t=this.tuning,n=e.vel,r=this.wallAxis===0?-this.wallToward:0,i=this.wallAxis===0?0:-this.wallToward,a=Math.max(n.x*this.tangentX+n.z*this.tangentZ,t.WALLRUN_MIN_KEEP_SPEED),o=Math.max(a,Math.min(Math.hypot(a,t.WALLJUMP_PUSH),this.maxWallJumpSpeed)),s=Math.atan2(t.WALLJUMP_PUSH,a),c=_1(e.yaw),l=v1(e.yaw),u=Math.atan2(c*r+l*i,c*this.tangentX+l*this.tangentZ),d=u>s?Math.min(u,Math.PI-s):s,f=Math.cos(d),p=Math.sin(d);n.x=(this.tangentX*f+r*p)*o,n.z=(this.tangentZ*f+i*p)*o,n.y=t.WALLJUMP_UP}scanWall(e,t,n,r){let i=this.tuning,a=e.pos,o=t===0,s=(o?a.x:a.z)+n*this.halfWidth,c=s+n*(i.WALLRUN_DETECT_DIST+i.CORNER_SLIP),l=(o?a.z:a.x)+r,u=Math.min(s,c)-fE,d=Math.max(s,c)+fE,f=dE.length,p=a.y+dE[0]-fE,m=a.y+dE[f-1]+fE,h=this.found,g=o?this.world.collectBounds(u,p,l-fE,d,m,l+fE,h):this.world.collectBounds(l-fE,p,u,l+fE,m,d,h),_=this.sampleGap,v=this.sampleCoord,y=this.sampleSolid;_.fill(1/0),y.fill(null);for(let e=0;e<g;e++){let t=h[e];if(l<(o?t.minZ:t.minX)||l>(o?t.maxZ:t.maxX))continue;let r=eD(t,o,n),i=Math.max(0,(r-s)*n);for(let e=0;e<f;e++){let n=a.y+dE[e];if(n<t.minY||n>t.maxY)continue;let o=y[e];!o||i<_[e]-TE?(_[e]=i,v[e]=r,y[e]=t):i<_[e]+TE&&t.wallRun&&!o.wallRun&&(y[e]=t)}}let b=0;for(let e=1;e<f;e++)_[e]<_[b]&&(b=e);let x=_[b];if(x>i.WALLRUN_DETECT_DIST)return-1;for(let e=0;e<f;e++){let t=y[e];if(!t||!t.wallRun||_[e]-x>i.CORNER_SLIP)return-1}return this.faceCoord=v[b],this.faceSolid=y[0],x}wallGoesOn(e,t,n,r,i){return this.scanWall(e,t,n,r)<0?!1:Math.abs(this.faceCoord-i)<=this.tuning.CORNER_SLIP}isLastWallPlane(e,t,n){let r=this.tuning.CORNER_SLIP+pE;return this.lastPlaneValid&&this.lastPlaneAxis===e&&this.lastPlaneToward===t&&n>this.lastPlaneLow-r&&n<this.lastPlaneHigh+r}planInteract(e,t,n,r,i){let a=e.vel,o=Math.hypot(a.x,a.z),s=_1(e.yaw),c=v1(e.yaw);if(o<this.tuning.INTERACT_LOOK_SPEED)return this.planInteractAlong(e,s,c,o,r,i);let l=a.x/o,u=a.z/o,d=this.planInteractAlong(e,l,u,o,r,i),f=(t!==0||n!==0)&&t*l+n*u<wE;d===`none`&&f&&(d=this.planInteractAlong(e,t,n,Math.max(0,a.x*t+a.z*n),r,i));let p=s*l+c*u<wE&&s*t+c*n<wE;return d===`none`&&p&&(d=this.planInteractAlong(e,s,c,Math.max(0,a.x*s+a.z*c),r,i)),d}planInteractAlong(e,t,n,r,i,a){let o=this.tuning;if(this.planVault(e,t,n,r,i))return`vault`;let s=o.VAULT_REACH_BASE+o.VAULT_REACH_PER_SPEED*r,c=Math.max(o.MANTLE_MIN_HEIGHT,o.STEP_HEIGHT+oE),l=a-(e.pos.y-i);return this.planLedgeToward(e,t,n,t,n,s,c,l)?`climb`:`none`}planVault(e,t,n,r,i){let a=this.tuning,o=e.pos,s=this.halfWidth,c=o.y,l=a.VAULT_REACH_BASE+a.VAULT_REACH_PER_SPEED*r,u=c+_E,d=c+a.VAULT_MIN_HEIGHT,f=i+a.VAULT_MAX_HEIGHT,p=-1,m=-1,h=-1/0;for(let e=gE;;e+=gE){let r=o.x+t*e,i=o.z+n*e,c=this.world.collectBounds(r-s,u,i-s,r+s,f,i+s,this.found),g=-1/0;for(let e=0;e<c;e++){let t=this.found[e];if(!(t.maxY<d)){if(t.maxY>f||!t.climbable)return!1;t.maxY>g&&(g=t.maxY)}}if(p<0){if(g>-1/0)p=e,h=g;else if(e>=l)return!1}else{if(g>h&&(h=g),g<=h-a.VAULT_MIN_DROP_BEHIND){m=e;break}if(e-p-2*s>a.VAULT_MAX_DEPTH)return!1}}this.pathStartX=o.x,this.pathStartZ=o.z,this.pathDirX=t,this.pathDirZ=n,this.pathCount=0;let g=h+a.VAULT_CLEARANCE,_=Math.max(0,p-gE);if(!this.addPathPoint(0,c)||!this.addPathSegment(0,c,_,g,xE)||!this.addPathSegment(_,g,m,g,bE))return!1;let v=a.HULL_HEIGHT_LOW;if(!this.isPathFree(0,this.pathCount-1,v))return!1;let y=this.pathCount-1,b=this.scratch,x=!1;for(let e=0;e<CE.length&&!x;e++){let r=m+Math.max(gE,a.VAULT_LANDING_RUN*CE[e]);b.x=o.x+t*r,b.y=g,b.z=o.z+n*r,this.physics.probe(b,v,1,i-g);let s=this.physics.blocker,c=s?s.maxY:i;this.pathCount=y+1,x=c<=g&&this.addPathSegment(m,g,r,c,SE)&&this.isPathFree(y,this.pathCount-1,v)&&this.physics.isHullFree(b.x,c,b.z,a.HULL_HEIGHT)}if(!x)return!1;let S=this.pathCount-1;for(this.pathStandIndex=S;this.pathStandIndex>y&&this.isPathFree(this.pathStandIndex-1,this.pathStandIndex,a.HULL_HEIGHT);)this.pathStandIndex--;return this.vaultHeight=h-c,this.vaultEntrySpeed=r,!0}addPathPoint(e,t){let n=this.pathCount;return n>=yE?!1:(this.pathS[n]=e,this.pathY[n]=t,this.pathLength[n]=n===0?0:this.pathLength[n-1]+Math.hypot(e-this.pathS[n-1],t-this.pathY[n-1]),this.pathCount=n+1,!0)}addPathSegment(e,t,n,r,i){let a=Math.max(1,Math.ceil(Math.hypot(n-e,r-t)/vE));for(let o=1;o<=a;o++){let s=o/a,c=s;if(i===xE?c=s*(1.5-.5*s):i===SE&&(c=s*(.5+.5*s)),!(o===a?this.addPathPoint(n,r):this.addPathPoint(G(e,n,s),G(t,r,c))))return!1}return!0}isPathFree(e,t,n){let r=this.halfWidth;for(let i=e;i<t;i++){let e=this.pathStartX+this.pathDirX*this.pathS[i],t=this.pathStartZ+this.pathDirZ*this.pathS[i],a=this.pathStartX+this.pathDirX*this.pathS[i+1],o=this.pathStartZ+this.pathDirZ*this.pathS[i+1],s=this.pathY[i],c=this.pathY[i+1];if(!this.world.isBoundsFree(Math.min(e,a)-r,Math.min(s,c),Math.min(t,o)-r,Math.max(e,a)+r,Math.max(s,c)+n,Math.max(t,o)+r))return!1}return!0}beginVault(e){let t=this.tuning,n=this.pathLength[this.pathCount-1];this.moveTime=0,this.pathCursor=0,e.hullHeight=t.HULL_HEIGHT_LOW,e.moveProgress=0,e.moveHeight=this.vaultHeight,e.moveDuration=l1(n/Math.max(this.vaultEntrySpeed,t.VAULT_EXIT_MIN_SPEED),t.VAULT_MIN_TIME,t.VAULT_MAX_TIME)}updateVault(e,t){let n=this.tuning,r=e.pos,i=e.vel,a=this.pathCount-1;this.moveTime+=t;let o=Math.min(1,this.moveTime/e.moveDuration);if(e.moveProgress=o,o>=1){r.x=this.pathStartX+this.pathDirX*this.pathS[a],r.y=this.pathY[a],r.z=this.pathStartZ+this.pathDirZ*this.pathS[a],e.hullHeight=n.HULL_HEIGHT;let t=Math.max(this.vaultEntrySpeed,n.VAULT_EXIT_MIN_SPEED);return i.x=this.pathDirX*t,i.y=-n.VAULT_EXIT_FALL_SPEED,i.z=this.pathDirZ*t,!0}let s=o*this.pathLength[a];for(;this.pathCursor<a-1&&this.pathLength[this.pathCursor+1]<s;)this.pathCursor++;let c=this.pathCursor,l=this.pathLength[c+1]-this.pathLength[c],u=l>0?(s-this.pathLength[c])/l:1,d=G(this.pathS[c],this.pathS[c+1],u),f=this.pathStartX+this.pathDirX*d,p=G(this.pathY[c],this.pathY[c+1],u),m=this.pathStartZ+this.pathDirZ*d;return i.x=(f-r.x)/t,i.y=(p-r.y)/t,i.z=(m-r.z)/t,r.x=f,r.y=p,r.z=m,c>=this.pathStandIndex&&(e.hullHeight=n.HULL_HEIGHT),!1}planAutoMantle(e,t,n,r,i){let a=_1(e.yaw),o=v1(e.yaw),s=this.tuning;if(!this.planLedgeToward(e,t,n,a,o,s.MANTLE_REACH,s.MANTLE_MIN_HEIGHT,s.MANTLE_MAX_HEIGHT))return!1;let c=this.ledgeHullHeight>=e.hullHeight;return i&&c&&this.ledgeY<=this.physics.walkableTop(e.pos,e.hullHeight)?!1:!this.jumpWillClearLedge(e,r)}planLedgeToward(e,t,n,r,i,a,o,s){let c=Math.abs(t)>=Math.abs(n);for(let l=0;l<2;l++){let u=l===0===c,d=u?t:n,f=u?r:i,p=d>0?1:-1;if(!(d*p<this.minAimDot||f*p<this.minAimDot)&&this.planLedge(e,u?0:2,p,a*d*p,o,s))return!0}return!1}planLedge(e,t,n,r,i,a){let o=this.tuning,s=this.physics,c=e.pos,l=this.halfWidth,u=t===0,d=c.y,f=d+i,p=d+a,m=u?c.x:c.z,h=u?c.z:c.x,g=m+n*l,_=this.scratch;_.x=c.x,_.y=f,_.z=c.z,s.probe(_,Math.max(d+e.hullHeight,p)-f,t,n*r);let v=s.blocker;if(!v)return!1;let y=eD(v,u,n),b=y,x=0,S=0,C=null;for(let e=0;e<2;e++){S=b+n*(l+o.MANTLE_LEDGE_INSET);let t=u?S:h,i=u?h:S,a=this.found,c=this.world.collectBounds(t-l,f-TE,i-l,t+l,p,i+l,a);for(x=-1/0;;){let e=1/0;for(let t=0;t<c;t++){let n=a[t].maxY;n>x&&n<e&&n>=f&&n<=p&&(e=n)}if(e===1/0)return!1;if(x=e,s.isHullFree(t,x,i,o.HULL_HEIGHT_LOW))break}let d=1/0;for(let e=0;e<c;e++){let t=a[e];if(t.maxY!==x)continue;let r=(eD(t,u,n)-b)*n;r<d-TE?(d=r,C=t):r<d+TE&&t.climbable&&(C=t)}if(!C||!C.climbable)return!1;if(d<=TE)break;if(e===1||((b+=n*d)-g)*n>r)return!1}let w=Math.max(0,(y-g)*n),T=w>5e-4?y-n*(l+iE):m,E=o.MANTLE_OVER_TIME,D=this.ledgePathHull(u,h,m,T,S,d,x);if(D===0&&w>5e-4){let r=m+s.probe(c,e.hullHeight,t,n*w),i=(T-r)*n;if(i>2*l+TE)return!1;T=r,E*=1+i/(2*l+o.MANTLE_LEDGE_INSET),D=this.ledgePathHull(u,h,m,T,S,d,x)}return D!==0&&(this.ledgeAxis=t,this.ledgeToward=n,this.ledgeStart=m,this.ledgeContact=T,this.ledgeTarget=S,this.ledgeStartY=d,this.ledgeY=x,this.ledgeGap=w,this.ledgeHullHeight=D,this.ledgeOverTime=E,this.ledgeSolid=C,!0)}ledgePathHull(e,t,n,r,i,a,o){let s=this.tuning;return this.isLedgePathFree(e,t,n,r,i,a,o,s.HULL_HEIGHT)?s.HULL_HEIGHT:this.isLedgePathFree(e,t,n,r,i,a,o,s.HULL_HEIGHT_LOW)?s.HULL_HEIGHT_LOW:0}isLedgePathFree(e,t,n,r,i,a,o,s){let c=this.halfWidth,l=Math.min(n,r)-c,u=Math.max(n,r)+c,d=Math.min(r,i)-c,f=Math.max(r,i)+c,p=o+s;return e?this.world.isBoundsFree(l,a,t-c,u,p,t+c)&&this.world.isBoundsFree(d,o,t-c,f,p,t+c):this.world.isBoundsFree(t-c,a,l,t+c,p,u)&&this.world.isBoundsFree(t-c,o,d,t+c,p,f)}jumpWillClearLedge(e,t){let n=this.tuning,r=e.vel.y;if(r<=0)return!1;let i=t?n.GRAVITY_RISE:n.GRAVITY_FALL,a=r/i,o=e.pos.y+.5*r*a;if(o<this.ledgeY)return!1;let s=(this.ledgeAxis===0?e.vel.x:e.vel.z)*this.ledgeToward;if(this.ledgeGap<=5e-4||s<=0)return!0;let c=this.ledgeGap/s,l=c-a;return(l<=0?e.pos.y+r*c-.5*i*c*c:o-.5*n.GRAVITY_FALL*l*l)>=this.ledgeY-n.AIR_STEP_HEIGHT}get mantleLedge(){return this.ledgeSolid}beginMantle(e){let t=this.tuning,n=Math.hypot(e.vel.x,e.vel.z),r=this.ledgeY-this.ledgeStartY,i=l1(Math.max(r/t.MANTLE_RISE_SPEED,this.ledgeGap/Math.max(n,t.VAULT_EXIT_MIN_SPEED))+this.ledgeOverTime,t.MANTLE_MIN_TIME,t.MANTLE_MAX_TIME);this.moveTime=0,this.mantleRiseTime=i-this.ledgeOverTime,this.mantleExitSpeed=Math.min(t.RUN_SPEED,2+.6*n),e.hullHeight=this.ledgeHullHeight,e.moveProgress=0,e.moveDuration=i,e.moveHeight=r}updateMantle(e,t){let n=e.pos,r=e.vel,i=this.ledgeAxis===0;this.moveTime+=t;let a=e.moveDuration,o=this.moveTime>=a;e.moveProgress=o?1:this.moveTime/a;let s=this.ledgeTarget,c=this.ledgeY;if(!o&&this.moveTime<this.mantleRiseTime){let e=this.moveTime/this.mantleRiseTime;s=G(this.ledgeStart,this.ledgeContact,e),c=G(this.ledgeStartY,this.ledgeY,g1(e))}else if(!o){let e=(this.moveTime-this.mantleRiseTime)/(a-this.mantleRiseTime);s=G(this.ledgeContact,this.ledgeTarget,e*(.5+.5*e))}let l=i?n.x:n.z,u=o?this.ledgeToward*this.mantleExitSpeed:(s-l)/t;return r.x=i?u:0,r.y=o?0:(c-n.y)/t,r.z=i?0:u,i?n.x=s:n.z=s,n.y=c,o}};function eD(e,t,n){return t?n>0?e.minX:e.maxX:n>0?e.minZ:e.maxZ}var tD=3,nD=1e-9,rD=.05,iD=`concrete`,aD=class{state;tuning;physics;parkour;events=[];wishX=0;wishZ=0;wishStrength=0;jumpBuffer=0;interactBuffer=0;wallCoyote=0;slideBoostCooldown=0;mantleCooldown=0;doubleTapGuard=0;coyoteAvailable=!1;jumpCutArmed=!1;jumped=!1;takeoffY=0;groundSolid=null;lastWallSide=1;ticksSinceHint=0;constructor(e,t=q){this.tuning=t,this.physics=new uE(e,t),this.parkour=new EE(e,this.physics,t),this.state={pos:s1(),prevPos:s1(),vel:s1(),yaw:0,pitch:0,mode:`air`,modeTime:0,grounded:!1,airTime:0,hullHeight:t.HULL_HEIGHT,eyeHeightTarget:t.EYE_HEIGHT,speed:0,flow:0,wallSide:0,wallNormalX:0,wallNormalZ:0,moveProgress:0,moveDuration:0,moveHeight:0,stridePhase:0,surface:iD,stepOffset:0,interactHint:`none`,tick:0}}respawn(e,t,n=0){let r=this.tuning,i=this.state;c1(i.pos,e),i.vel.x=0,i.vel.y=0,i.vel.z=0,i.yaw=t,i.pitch=Math.max(-r.PITCH_LIMIT,Math.min(r.PITCH_LIMIT,n)),i.hullHeight=r.HULL_HEIGHT,i.eyeHeightTarget=r.EYE_HEIGHT,i.speed=0,i.flow=0,i.wallSide=0,i.wallNormalX=0,i.wallNormalZ=0,i.moveProgress=0,i.moveDuration=0,i.moveHeight=0,i.stridePhase=0,i.stepOffset=0,i.interactHint=`none`,i.tick=0,i.airTime=0,i.modeTime=0;let a=this.physics.groundBelow(i.pos,i.hullHeight,rD);a&&(i.pos.y=a.maxY),i.grounded=a!==null,i.mode=a?`ground`:`air`,i.surface=a?a.surface:iD,c1(i.prevPos,i.pos),this.groundSolid=a,this.wishX=0,this.wishZ=0,this.wishStrength=0,this.jumpBuffer=0,this.interactBuffer=0,this.wallCoyote=0,this.slideBoostCooldown=0,this.mantleCooldown=0,this.doubleTapGuard=0,this.coyoteAvailable=!1,this.jumpCutArmed=!1,this.jumped=!1,this.lastWallSide=1,this.ticksSinceHint=0,this.physics.dropCarried(),this.parkour.reset(),this.events.length=0}addLook(e,t){let n=this.tuning.PITCH_LIMIT,r=this.state;r.yaw+=e,r.pitch=Math.max(-n,Math.min(n,r.pitch+t))}step(e,t=this.tuning.FIXED_DT){if(!(t>0))return;let n=this.tuning,r=this.state;r.tick++,c1(r.prevPos,r.pos),r.modeTime+=t,r.stepOffset=m1(r.stepOffset,0,n.STEP_OFFSET_DECAY,t),this.jumpBuffer=e.jumpPressed?n.JUMP_BUFFER:Math.max(0,this.jumpBuffer-t),this.interactBuffer=e.interactPressed?n.VAULT_BUFFER:Math.max(0,this.interactBuffer-t),this.wallCoyote=Math.max(0,this.wallCoyote-t),this.slideBoostCooldown=Math.max(0,this.slideBoostCooldown-t),this.mantleCooldown=Math.max(0,this.mantleCooldown-t),this.doubleTapGuard=Math.max(0,this.doubleTapGuard-t),r.mode===`vault`||r.mode===`mantle`?this.updateScriptedMove(e,t):(this.physics.restoreCarried(r.vel),this.updateWish(e),this.updateInteract(e,t)||(r.mode===`wallrun`?this.updateWallRun(e,t):r.mode===`air`?this.updateAir(e,t):this.updateGrounded(e,t))),this.finishTick(t)}drainEvents(){let e=this.events;return this.events=[],e}updateWish(e){let t=Math.hypot(e.moveX,e.moveZ);if(t<1e-6){this.wishX=0,this.wishZ=0,this.wishStrength=0;return}let n=this.state.yaw;this.wishX=(y1(n)*e.moveX+_1(n)*e.moveZ)/t,this.wishZ=(b1(n)*e.moveX+v1(n)*e.moveZ)/t,this.wishStrength=Math.min(1,t)}groundTargetSpeed(e){let t=this.tuning,n=this.state,r=e.moveZ<0?t.BACKWARD_FACTOR:e.moveZ>0?1:t.STRAFE_FACTOR;return n.mode===`crouch`?t.CROUCH_SPEED*r:e.sprint&&e.moveZ>0?t.SPRINT_SPEED+n.flow*t.FLOW_BONUS_SPEED:t.RUN_SPEED*r}updateInteract(e,t){let n=this.tuning,r=this.state,i=r.mode===`air`&&(this.coyoteAvailable||this.jumped)&&r.airTime<n.COYOTE_TIME;if(!r.grounded&&!i)return r.interactHint=`none`,this.ticksSinceHint=tD,!1;let a=this.interactBuffer>nD;if(this.ticksSinceHint++,!a&&this.ticksSinceHint<tD)return!1;this.ticksSinceHint=0;let o=this.jumped?Math.min(r.pos.y,this.takeoffY):r.pos.y,s=this.jumped?n.VAULT_MAX_HEIGHT:n.MANTLE_MAX_HEIGHT;return r.interactHint=this.parkour.planInteract(r,this.wishX,this.wishZ,o,s),!a||r.interactHint===`none`||r.interactHint===`climb`&&this.mantleCooldown>nD?!1:(this.interactBuffer=0,r.interactHint===`vault`?this.startVault(e,t):this.startMantle(e,t),!0)}startVault(e,t){let n=this.state;this.leaveCurrentMode(),this.parkour.beginVault(n),this.enterScriptedMove(`vault`),this.events.push({type:`vault`,height:n.moveHeight,duration:n.moveDuration}),this.updateScriptedMove(e,t)}startMantle(e,t){let n=this.state;this.leaveCurrentMode(),this.parkour.beginMantle(n),this.enterScriptedMove(`mantle`),this.events.push({type:`mantle`,height:n.moveHeight,duration:n.moveDuration}),this.updateScriptedMove(e,t)}enterScriptedMove(e){let t=this.state;this.setMode(e),this.jumped=!1,t.grounded=!1,t.interactHint=`none`,this.coyoteAvailable=!1,this.jumpCutArmed=!1,this.wallCoyote=0}updateScriptedMove(e,t){let n=this.tuning,r=this.state;if(r.mode===`vault`){if(!this.parkour.updateVault(r,t))return;r.flow+=n.FLOW_GAIN_VAULT,this.setMode(`air`)}else this.parkour.updateMantle(r,t)&&(r.flow+=n.FLOW_GAIN_MANTLE,this.mantleCooldown=n.MANTLE_COOLDOWN,this.touchGround(this.parkour.mantleLedge),this.settleOnGround(e.slide))}updateGrounded(e,t){let n=this.tuning,r=this.state,i=r.vel,a=Math.hypot(i.x,i.z);if(r.mode===`slide`){let t=!e.slide&&r.modeTime>=n.SLIDE_MIN_TIME-nD;(a<n.SLIDE_END_SPEED||r.modeTime>=n.SLIDE_MAX_TIME-nD||t)&&this.endSlide(e.slide)}else r.mode===`crouch`?!e.slide&&this.tryStandUp()&&this.setMode(`ground`):e.slidePressed&&(a>=n.SLIDE_MIN_ENTRY_SPEED?this.startSlide():this.startCrouch());if(this.jumpBuffer>nD&&this.tryStandUp()){let n=r.mode===`slide`;n&&this.events.push({type:`slideEnd`}),this.startJump(n,!1),this.updateAir(e,t);return}if(r.mode===`slide`)this.parkour.updateSlideVelocity(r,t);else{this.physics.clipWishToWalls(r,this.wishX,this.wishZ);let a=this.physics.clippedWishX,o=this.physics.clippedWishZ,s=Math.hypot(a,o)*this.wishStrength;if(s>1e-4){let c=this.groundTargetSpeed(e)*s,l=this.wishStrength/s,u=r.mode===`crouch`?Math.max(n.OVERSPEED_DECAY,n.SLIDE_FRICTION):n.OVERSPEED_DECAY;this.physics.applyGroundControl(i,a*l,o*l,c,t,u)}else this.physics.applyFriction(i,n.GROUND_FRICTION,t)}let o=Math.hypot(i.x,i.z),s=this.physics.move(r,t,e.jump,!0,!0);this.applyWallImpact(s,o),s.ground?this.groundSolid=s.ground:(r.mode===`slide`&&this.events.push({type:`slideEnd`}),r.grounded=!1,this.coyoteAvailable=!0,this.setMode(`air`))}startSlide(){let e=this.tuning,t=this.state,n=this.slideBoostCooldown<=nD;this.parkour.beginSlide(t,n),n&&(this.slideBoostCooldown=e.SLIDE_BOOST_COOLDOWN,t.flow+=e.FLOW_GAIN_SLIDE),this.setMode(`slide`),this.events.push({type:`slideStart`,speed:Math.hypot(t.vel.x,t.vel.z)})}startCrouch(){this.state.hullHeight=this.tuning.HULL_HEIGHT_LOW,this.setMode(`crouch`)}endSlide(e){this.events.push({type:`slideEnd`}),this.setMode(!e&&this.tryStandUp()?`ground`:`crouch`)}settleOnGround(e){let t=this.state;e?Math.hypot(t.vel.x,t.vel.z)>=this.tuning.SLIDE_MIN_ENTRY_SPEED?this.startSlide():this.startCrouch():this.setMode(this.tryStandUp()?`ground`:`crouch`)}tryStandUp(){let e=this.tuning,t=this.state;return t.hullHeight>=e.HULL_HEIGHT?!0:this.physics.makeStandingRoom(t.pos,t.hullHeight)?(t.hullHeight=e.HULL_HEIGHT,!0):!1}startJump(e,t){let n=this.state;n.vel.y=this.tuning.JUMP_SPEED,n.grounded=!1,this.jumpBuffer=0,this.coyoteAvailable=!1,this.jumpCutArmed=!0,this.jumped=!0,this.doubleTapGuard=this.tuning.WALLJUMP_DOUBLE_TAP_GUARD,this.takeoffY=n.pos.y,this.setMode(`air`),this.events.push({type:`jump`,fromSlide:e,fromCoyote:t})}updateAir(e,t){let n=this.tuning,r=this.state,i=r.vel;if(this.tryStandUp(),this.jumpBuffer>nD&&(this.wallCoyote>nD?this.wallJump():this.coyoteAvailable&&r.airTime<=n.COYOTE_TIME&&this.tryStandUp()&&this.startJump(!1,!0)),this.jumpCutArmed&&(i.y<=0?this.jumpCutArmed=!1:e.jump||(i.y>n.JUMP_CUT_SPEED&&(i.y=n.JUMP_CUT_SPEED),this.jumpCutArmed=!1)),this.tryAutoMantle(e,t))return;if(this.parkour.findWallRun(r,e.moveZ>0,t)){this.startWallRun(),this.updateWallRun(e,t);return}this.wishStrength>0&&this.physics.applyAirControl(i,this.wishX,this.wishZ,this.wishStrength,t);let a=Math.hypot(i.x,i.z),o=this.physics.move(r,t,e.jump,!1,!1);o.airStepped&&this.events.push({type:`airStep`}),this.applyWallImpact(o,a),o.ground&&this.land(o,e)}tryAutoMantle(e,t){return e.moveZ<=0||this.mantleCooldown>nD||!this.parkour.planAutoMantle(this.state,this.wishX,this.wishZ,e.jump,!0)?!1:(this.startMantle(e,t),!0)}land(e,t){let n=this.tuning,r=this.state,i=r.vel,a=e.landingSpeed,o=a>=n.LAND_HARD_SPEED?`hard`:a>=n.LAND_MEDIUM_SPEED?`medium`:`soft`,s=t.slide&&Math.hypot(i.x,i.z)>=n.SLIDE_MIN_ENTRY_SPEED;if(o===`hard`&&(r.flow=Math.max(0,r.flow-n.FLOW_LOSS_HARD_LANDING)),!s&&o!==`soft`){let e=o===`hard`?n.LAND_HARD_KEEP:n.LAND_MEDIUM_KEEP;i.x*=e,i.z*=e}this.touchGround(e.ground),this.events.push({type:`land`,impact:a,severity:o,surface:r.surface,intoSlide:s}),this.settleOnGround(t.slide)}touchGround(e){let t=this.state;t.grounded=!0,this.groundSolid=e,e&&(t.surface=e.surface),this.coyoteAvailable=!1,this.jumpCutArmed=!1,this.wallCoyote=0,this.jumped=!1,this.doubleTapGuard=0,this.parkour.clearWallMemory()}startWallRun(){let e=this.tuning,t=this.state;this.coyoteAvailable&&(this.doubleTapGuard=e.WALLJUMP_DOUBLE_TAP_GUARD),this.parkour.beginWallRun(t),this.setMode(`wallrun`),this.jumped=!1,this.jumpCutArmed=!1,this.coyoteAvailable=!1,t.wallSide!==0&&(this.lastWallSide=t.wallSide),t.flow+=e.FLOW_GAIN_WALLRUN,this.events.push({type:`wallRunStart`,side:this.lastWallSide})}updateWallRun(e,t){let n=this.tuning,r=this.state;if(this.doubleTapGuard>nD&&(this.jumpBuffer=0),this.jumpBuffer>nD){this.endWallRun(`jump`),this.wallJump(),this.updateAir(e,t);return}let i=this.parkour.wallRunRelease(r,e,t);if(i){this.endWallRun(i),i===`timeout`&&(this.wallCoyote=n.WALL_COYOTE_TIME),this.updateAir(e,t);return}if(e.moveZ>0&&this.mantleCooldown<=nD&&this.parkour.planAutoMantle(r,this.wishX,this.wishZ,!0,!1)){this.endWallRun(`blocked`),this.startMantle(e,t);return}let a=Math.hypot(r.vel.x,r.vel.z),o=this.parkour.updateWallRun(r,t),s=this.physics.report;s.airStepped&&this.events.push({type:`airStep`}),o!==null&&(this.endWallRun(o),o===`landed`?this.land(s,e):o===`blocked`?this.applyWallImpact(s,a):o===`wallEnd`&&(this.wallCoyote=n.WALL_COYOTE_TIME))}endWallRun(e){this.events.push({type:`wallRunEnd`,reason:e}),this.setMode(`air`)}wallJump(){this.parkour.wallJump(this.state),this.jumped=!1,this.jumpBuffer=0,this.wallCoyote=0,this.coyoteAvailable=!1,this.events.push({type:`wallJump`,side:this.lastWallSide})}setMode(e){let t=this.state;t.mode!==e&&(t.mode=e,t.modeTime=0,e!==`wallrun`&&(t.wallSide=0))}leaveCurrentMode(){this.state.mode===`slide`&&this.events.push({type:`slideEnd`})}applyWallImpact(e,t){if(e.removedSpeed<this.tuning.BONK_MIN_SPEED)return;let n=this.state;n.flow*=Math.max(0,1-e.removedSpeed/t),this.events.push({type:`bonk`,speed:e.removedSpeed})}finishTick(e){let t=this.tuning,n=this.state,r=n.mode,i=Math.hypot(n.vel.x,n.vel.z);n.speed=i;let a=r===`vault`||r===`mantle`;n.airTime=n.grounded||a?0:n.airTime+e,n.eyeHeightTarget=n.hullHeight<t.HULL_HEIGHT?t.EYE_HEIGHT_LOW:t.EYE_HEIGHT,i>=t.FLOW_KEEP_SPEED?(r===`ground`||r===`slide`||r===`wallrun`)&&(n.flow+=t.FLOW_BUILD_RATE*e):n.grounded&&(n.flow-=t.FLOW_DECAY_RATE*e),n.flow=Math.max(0,Math.min(1,n.flow));let o=r===`wallrun`,s=o?this.parkour.wallSolid:n.grounded?this.groundSolid:null;if(s&&(n.surface=s.surface),o||r===`ground`||r===`crouch`){let e=G(t.STRIDE_LENGTH_RUN,t.STRIDE_LENGTH_SPRINT,d1(t.RUN_SPEED,t.SPRINT_SPEED,i));r===`crouch`&&(e*=t.STRIDE_CROUCH_FACTOR);let a=Math.hypot(n.pos.x-n.prevPos.x,n.pos.z-n.prevPos.z),s=n.stridePhase,c=s+a/(2*e);s<.5&&c>=.5&&this.events.push({type:`footstep`,foot:-1,surface:n.surface,speed:i,onWall:o}),c>=1&&(c-=Math.floor(c),this.events.push({type:`footstep`,foot:1,surface:n.surface,speed:i,onWall:o})),n.stridePhase=c}}};function oD(){return{moveX:0,moveZ:0,sprint:!1,jump:!1,slide:!1,jumpPressed:!1,slidePressed:!1,interactPressed:!1}}var sD=class{elapsed=0;started=!1;finished=!1;checkpointIndex=0;splits=[0];respawns=0;reset(){this.elapsed=0,this.started=!1,this.finished=!1,this.checkpointIndex=0,this.splits=[0],this.respawns=0}tick(e){this.started&&!this.finished&&(this.elapsed+=e)}reachCheckpoint(e){return e<=this.checkpointIndex?!1:(this.checkpointIndex=e,this.splits[e]=this.elapsed,!0)}},cD=10,lD=86400,uD=64,dD=359999.99,fD=class{storageKey;record;constructor(e){this.storageKey=e,this.record=this.read()}get best(){return this.record}submit(e,t,n){let r=this.record?this.record.time:null,i=r===null||e<r;return i&&(this.record={time:e,splits:[...t]},this.write()),{time:e,isNewBest:i,previousBest:r,best:this.record?this.record.time:e,respawns:n}}clear(){this.record=null;try{globalThis.localStorage?.removeItem(this.storageKey)}catch{}}read(){try{let e=globalThis.localStorage?.getItem(this.storageKey);if(!e)return null;let t=JSON.parse(e);if(!t||typeof t.time!=`number`||!(t.time>=cD&&t.time<=lD))return null;let n=[];return Array.isArray(t.splits)&&t.splits.slice(0,uD).forEach((e,t)=>{typeof e==`number`&&Number.isFinite(e)&&e>=0&&(n[t]=e)}),{time:t.time,splits:n}}catch{return null}}write(){try{globalThis.localStorage?.setItem(this.storageKey,JSON.stringify(this.record))}catch{}}};function pD(e){(!Number.isFinite(e)||e<0)&&(e=0),e>dD&&(e=dD);let t=Math.floor(e*100+1e-6),n=t%100,r=Math.floor(t/100),i=r%60;return`${Math.floor(r/60)}:${i.toString().padStart(2,`0`)}.${n.toString().padStart(2,`0`)}`}function mD(e){let t=e<0?`-`:`+`,n=Math.abs(e);return n>=60?`${t}${pD(n)}`:`${t}${n.toFixed(2)}`}var hD=`http://www.w3.org/2000/svg`;function Y(e,t=``,n){let r=document.createElement(e);return t&&(r.className=t),n!==void 0&&(r.textContent=n),r}function gD(e,t={}){let n=document.createElementNS(hD,e);for(let e in t)n.setAttribute(e,String(t[e]));return n}function X(e,...t){for(let n of t)n&&e.appendChild(n);return e}var _D=0;function vD(e){return _D+=1,`${e}-${_D}`}function yD(e){return String(e+1).padStart(2,`0`)}var bD=/^(?:(?:stop|checkpoint|no\.?)\s*)?#?\s*\d+$/i;function xD(e){let t=e.trim();return t===``||bD.test(t)?null:t}function SD(e){return e.startsWith(`-`)?`−`+e.slice(1):e}var CD=48;function wD(){let e=w_.title,t=Math.ceil(e.length/2),n=Y(`h1`,`wordmark`);n.setAttribute(`aria-label`,e);for(let r of[e.slice(0,t),e.slice(t)]){let e=Y(`span`,`wordmark-row`);e.setAttribute(`aria-hidden`,`true`);for(let t of r)e.appendChild(Y(`span`,`wordmark-letter`,t));n.appendChild(e)}return n}function TD(e){let t=Y(`div`,`strip`);t.setAttribute(`aria-hidden`,`true`);for(let n=0;n<e;n++)t.appendChild(Y(`span`,n%2==0?`strip-stop is-served`:`strip-stop`));return t}function ED(e){let t=Y(`span`,`mark-tile`);t.setAttribute(`aria-hidden`,`true`);let n=gD(`svg`,{viewBox:`0 0 ${CD} ${CD}`,focusable:`false`});if(e===`along`)for(let e=-9;e<CD;e+=24)n.appendChild(gD(`rect`,{class:`mark-paint`,x:e,y:CD/2-2,width:18,height:4}));else if(e===`over`)n.appendChild(gD(`rect`,{class:`mark-paint`,x:0,y:8,width:CD,height:6}));else if(e===`under`)for(let e=4;e<CD;e+=12)n.appendChild(gD(`rect`,{class:`mark-paint`,x:e,y:36,width:4,height:12}));else n.appendChild(gD(`circle`,{class:`mark-ring`,cx:CD/2,cy:CD/2,r:11.2,"stroke-width":5.6}));return X(t,n)}function eO(){let e=gD(`svg`,{class:`hud-crosshair`,viewBox:`0 0 12 12`,focusable:`false`});return e.setAttribute(`aria-hidden`,`true`),e.appendChild(gD(`circle`,{class:`hud-crosshair-outline`,cx:6,cy:6,r:4.5})),e.appendChild(gD(`circle`,{class:`hud-crosshair-ring`,cx:6,cy:6,r:3.25})),e.appendChild(gD(`circle`,{class:`hud-crosshair-centre`,cx:6,cy:6,r:2.5})),e}var tO=1.8,nO=.14,rO=.12,iO=200,aO=6e5-1,oO=`00:00.00`,sO=[`0`,`1`,`2`,`3`,`4`,`5`,`6`,`7`,`8`,`9`],cO=[`E`];function lO(){let e=[];for(let t=0;t<=iO;t++)e.push(`translateX(${((t/iO-1)*100).toFixed(1)}%)`);return e}function uO(e,t){return t===null?`Stop ${e}`:e}var dO=class{element=Y(`div`,`hud-hint`);caps=Y(`span`,`hud-hint-keys`);label=document.createTextNode(``);keys=null;either=!1;text=``;shown=!1;constructor(){X(this.element,this.caps,X(Y(`span`,`hud-hint-label`),this.label))}show(e,t,n=!1){if(e!==this.keys||n!==this.either){this.keys=e,this.either=n;let t=[];e.forEach((e,r)=>{n&&r>0&&t.push(Y(`span`,`key-or`,`or`)),t.push(Y(`kbd`,`keycap`,e))}),this.caps.replaceChildren(...t)}t!==this.text&&(this.text=t,this.label.data=t),this.shown||(this.shown=!0,this.element.classList.add(`is-shown`))}hide(){this.shown&&(this.shown=!1,this.element.classList.remove(`is-shown`))}},fO=class{level;root=Y(`div`,`hud`);flash=Y(`div`,`hud-flash`);crosshair=eO();timer=Y(`div`,`hud-timer`);tenMinutesCell;clockDigits=[];shownDigits=[];strip=Y(`div`,`hud-strip`);doneLine=Y(`span`,`hud-line-done`);stops=[];pace=Y(`div`,`hud-pace`);paceFill=Y(`span`,`hud-pace-fill`);paceTransforms=lO();note=Y(`div`,`hud-note`,`The clock starts on your first move`);notice=Y(`div`,`hud-notice`);noticeBlock=Y(`span`,`hud-notice-block`);noticeNumber=document.createTextNode(``);noticeNameCell=Y(`span`,`hud-notice-name`);noticeName=document.createTextNode(``);noticeSplit=Y(`span`,`hud-notice-split`);noticeChip=Y(`span`,`hud-chip`);hints=Y(`div`,`hud-hints`);zoneSlot=new dO;interactSlot=new dO;announcer=Y(`div`,`sr-only`);stopCount;shownCentiseconds=-1;clockRunning=!1;shownCheckpoint=-1;finished=!1;shownPaceStep=-1;paceHeld=!1;paceKickTime=0;noticeTime=0;shownZone=null;shownInteract=`none`;crosshairLive=!1;constructor(e,t){this.level=t,this.stopCount=t.checkpoints.length,this.root.hidden=!0,this.announcer.setAttribute(`role`,`status`),this.announcer.setAttribute(`aria-live`,`polite`),this.tenMinutesCell=this.buildClock(),this.buildStrip(),this.notice.setAttribute(`aria-hidden`,`true`),X(this.notice,X(this.noticeBlock,this.noticeNumber),X(this.noticeNameCell,this.noticeName),this.noticeSplit,this.noticeChip),X(this.root,this.flash,this.crosshair,X(Y(`div`,`hud-top`),X(Y(`div`,`hud-cluster`),this.timer,this.strip),X(Y(`div`,`hud-under`),this.notice,this.note)),X(this.hints,this.zoneSlot.element,this.interactSlot.element),this.announcer),e.appendChild(this.root),this.reset()}setVisible(e){this.root.hidden=!e}reset(){this.finished=!1,this.root.classList.remove(`is-finished`),this.timer.classList.remove(`is-final`),this.clockRunning=!1,this.timer.classList.add(`is-waiting`),this.note.classList.add(`is-shown`),this.showTime(0),this.showProgress(0,!1),this.showPace(0,!1),this.paceKickTime=0,this.pace.classList.remove(`is-fed`),this.noticeTime=0,this.notice.classList.remove(`is-shown`),this.flash.classList.remove(`is-on`),this.showHints(null,`none`),this.announcer.textContent=``}update(e){this.finished||(e.clockRunning!==this.clockRunning&&(this.clockRunning=e.clockRunning,this.timer.classList.toggle(`is-waiting`,!e.clockRunning),this.note.classList.toggle(`is-shown`,!e.clockRunning)),this.showTime(e.clockRunning?e.time:0),this.showProgress(e.checkpointIndex,!1),this.showPace(e.flow,e.speed>=q.FLOW_KEEP_SPEED),this.showHints(e.zoneHint,e.interactHint),this.noticeTime>0&&(this.noticeTime-=e.dt,this.noticeTime<=0&&this.notice.classList.remove(`is-shown`)),this.paceKickTime>0&&(this.paceKickTime-=e.dt,this.paceKickTime<=0&&this.pace.classList.remove(`is-fed`)))}onPlayerEvent(e){let t=e.type;(t===`vault`||t===`mantle`||t===`wallRunStart`||t===`slideStart`)&&(this.paceKickTime<=0&&this.pace.classList.add(`is-fed`),this.paceKickTime=rO)}showCheckpoint(e){let t=yD(e.index),n=xD(e.name),r=pD(e.split),i=e.delta===null?null:SD(mD(e.delta)),a=e.delta!==null&&e.delta<0;this.presentNotice(uO(t,n),n,r,i,a,tO);let o=e.delta===null?``:`, ${i} against the best run`;this.announcer.textContent=`Stop ${t}, ${n===null?``:`${n}, `}${r}${o}`}flashRespawn(e,t){let n=yD(this.stopIndexOf(e)),r=xD(e),i=r===null?`Back on the line`:`Back to ${r}`;this.presentNotice(uO(n,r),i,null,null,!1,tO);let a=r===null?`Back to stop ${n}`:i;this.announcer.textContent=t?`Off the line. ${a}`:a,this.flash.classList.toggle(`is-soft`,!t),this.flash.classList.remove(`is-on`),this.flash.offsetWidth,this.flash.classList.add(`is-on`)}showFinish(e,t){this.finished=!0,this.clockRunning=!0,this.timer.classList.remove(`is-waiting`),this.note.classList.remove(`is-shown`),this.showTime(e),this.timer.classList.add(`is-final`),this.showProgress(this.stopCount,!0),this.showHints(null,`none`),this.root.classList.add(`is-finished`),this.presentNotice(null,`Terminus`,null,t?`New best`:null,!0,0),this.announcer.textContent=`Terminus. ${pD(e)}.${t?` New best.`:``}`}dispose(){this.root.remove()}buildClock(){let e=Y(`span`,`hud-clock`),t=null;for(let n of oO)if(n===`0`){let n=document.createTextNode(`0`),r=X(Y(`span`,`hud-digit`),n);t??=r,this.clockDigits.push(n),this.shownDigits.push(0),e.appendChild(r)}else e.appendChild(Y(`span`,`hud-digit is-mark`,n));return this.timer.setAttribute(`role`,`timer`),this.timer.setAttribute(`aria-label`,`Run time`),this.timer.appendChild(e),t.hidden=!0,t}buildStrip(){let e=X(Y(`div`,`hud-stops`),this.doneLine);for(let t=0;t<=this.stopCount;t++){let n=X(Y(`span`,t===this.stopCount?`hud-stop is-terminus`:`hud-stop`),Y(`span`,`hud-stop-ring`),Y(`span`,`hud-stop-core`));this.stops.push(n),e.appendChild(n)}this.strip.setAttribute(`role`,`img`),X(this.strip,e,X(this.pace,this.paceFill))}stopIndexOf(e){let t=this.level.checkpoints,n=Math.max(0,this.shownCheckpoint);if(t[n]?.name===e)return n;let r=t.findIndex(t=>t.name===e);return r>=0?r:n}showTime(e){let t=Math.floor(e*100+1e-6);if(t>0?t>aO&&(t=aO):t=0,t===this.shownCentiseconds)return;this.shownCentiseconds=t;let n=Math.floor(t/100),r=Math.floor(n/60),i=n%60;this.showDigit(0,Math.floor(r/10)),this.showDigit(1,r%10),this.showDigit(2,Math.floor(i/10)),this.showDigit(3,i%10),this.showDigit(4,Math.floor(t/10)%10),this.showDigit(5,t%10)}showDigit(e,t){this.shownDigits[e]!==t&&(this.shownDigits[e]=t,this.clockDigits[e].data=sO[t],e===0&&(this.tenMinutesCell.hidden=t===0))}showProgress(e,t){let n=t?this.stopCount:Math.min(e,this.stopCount-1);if(n!==this.shownCheckpoint){this.shownCheckpoint=n;for(let e=0;e<this.stops.length;e++){let t=this.stops[e].classList;t.toggle(`is-served`,e<=n),t.toggle(`is-next`,e===n+1)}this.doneLine.style.transform=`scaleX(${(n/this.stopCount).toFixed(4)})`,this.strip.setAttribute(`aria-label`,t?`Terminus reached`:`Stop ${n+1} of ${this.stopCount} reached`)}}showPace(e,t){let n=Math.round((e>1?1:e>0?e:0)*iO);n!==this.shownPaceStep&&(this.shownPaceStep=n,this.paceFill.style.transform=this.paceTransforms[n]),t!==this.paceHeld&&(this.paceHeld=t,this.pace.classList.toggle(`is-held`,t))}showHints(e,t){if(e===this.shownZone&&t===this.shownInteract)return;this.shownZone=e,this.shownInteract=t;let n=e!==null&&e.keys.length===1&&e.keys[0].toUpperCase()===`E`;t===`none`?e&&n?this.interactSlot.show(e.keys,e.text,e.either):this.interactSlot.hide():this.interactSlot.show(cO,t===`vault`?`Vault`:`Climb`);let r=e!==null&&!n;r?this.zoneSlot.show(e.keys,e.text,e.either):this.zoneSlot.hide(),this.hints.classList.toggle(`has-zone`,r);let i=t!==`none`;i!==this.crosshairLive&&(this.crosshairLive=i,this.crosshair.classList.toggle(`is-live`,i))}presentNotice(e,t,n,r,i,a){this.noticeBlock.classList.toggle(`is-terminus`,e===null),this.noticeNumber.data=e??``,this.noticeNameCell.hidden=t===null,this.noticeName.data=t??``,this.noticeSplit.hidden=n===null,this.noticeSplit.textContent=n??``,this.noticeChip.hidden=r===null,this.noticeChip.textContent=r??``,this.noticeChip.classList.toggle(`is-ahead`,i),this.notice.classList.add(`is-shown`),this.noticeTime=a>0?nO+a:0}};function pO(){return navigator.keyboard}var mO=class{onChange;available;get capturesKeys(){return this.available&&typeof pO()?.lock==`function`}constructor(e){this.onChange=e,this.available=document.fullscreenEnabled===!0&&typeof document.documentElement.requestFullscreen==`function`,document.addEventListener(`fullscreenchange`,this.handleChange),document.addEventListener(`fullscreenerror`,this.handleRefusal)}get active(){return!!document.fullscreenElement}set(e){if(!this.available||e===this.active)this.onChange();else try{let t=e?document.documentElement.requestFullscreen({navigationUI:`hide`}):document.exitFullscreen();t&&typeof t.then==`function`&&t.then(void 0,this.handleRefusal)}catch{this.handleRefusal()}}dispose(){document.removeEventListener(`fullscreenchange`,this.handleChange),document.removeEventListener(`fullscreenerror`,this.handleRefusal),this.releaseKeyboard()}handleChange=()=>{this.active?this.captureKeyboard():this.releaseKeyboard(),this.onChange()};handleRefusal=()=>{this.onChange()};captureKeyboard(){try{let e=pO()?.lock?.();e&&typeof e.then==`function`&&e.then(void 0,()=>{})}catch{}}releaseKeyboard(){try{pO()?.unlock?.()}catch{}}};function hO(e){let t=Y(`button`,e.variant?`row row-action ${e.variant}`:`row row-action`);t.type=`button`;let n=Y(`span`,`row-glyph`);return n.setAttribute(`aria-hidden`,`true`),X(t,Y(`span`,`row-label`,e.label),e.keyHint?Y(`span`,`keycap`,e.keyHint):null,n),t.addEventListener(`click`,()=>e.onActivate()),{element:t,focusTarget:t,activate:()=>e.onActivate()}}function gO(e){let{min:t,max:n,keyStep:r}=e,i=vD(`slider`),a=Y(`label`,`row-caption`,e.label);a.htmlFor=i;let o=Y(`output`,`row-value`);o.setAttribute(`for`,i);let s=Y(`input`,`slider-input`);s.type=`range`,s.id=i,s.min=String(t),s.max=String(n),s.step=String(e.step);let c=X(Y(`div`,`slider`),s,Y(`span`,`slider-line`),Y(`span`,`slider-fill`),Y(`span`,`slider-knob`)),l=X(Y(`div`,`row row-setting row-slider`),X(Y(`div`,`row-head`),a,o),c),u=()=>{let r=e.read(),i=e.format(r);Number(s.value)!==r&&(s.value=String(r)),o.textContent!==i&&(o.textContent=i,s.setAttribute(`aria-valuetext`,i)),c.style.setProperty(`--t`,((r-t)/(n-t)).toFixed(4))};return s.addEventListener(`input`,()=>{e.write(Number(s.value)),u()}),u(),{element:l,focusTarget:s,adjust(i){let a=Math.round((e.read()+i*r)/r)*r;e.write(Math.min(n,Math.max(t,Number(a.toFixed(4))))),u()},sync:u}}function _O(e){let t=vD(`stepper`),n=Y(`span`,`row-caption`,e.label);n.id=t;let r=Y(`div`,`stepper`),i=[],a=X(Y(`div`,`row row-setting row-stepper`),X(Y(`div`,`row-head`),n),r);a.setAttribute(`role`,`radiogroup`),a.setAttribute(`aria-labelledby`,t);let o=()=>{let t=e.read();for(let e of i)e.checked=e.value===t};e.stops.forEach((n,a)=>{a>0&&r.appendChild(Y(`span`,`stepper-link`));let s=Y(`input`,`stepper-input`);s.type=`radio`,s.name=t,s.value=n.value,s.addEventListener(`change`,()=>{s.checked&&e.write(n.value),o()}),i.push(s),r.appendChild(X(Y(`label`,`stepper-stop`),s,Y(`span`,`stepper-dot`),Y(`span`,`stepper-text`,n.label)))}),o();let s=()=>i.find(e=>e.checked)??i[0];return r.addEventListener(`click`,t=>{if(t.target instanceof Element&&t.target.closest(`.stepper-stop`))return;let n=0,r=1/0;i.forEach((e,i)=>{let a=e.nextElementSibling?.getBoundingClientRect(),o=a?Math.abs(t.clientX-(a.left+a.right)/2):1/0;o<r&&(n=i,r=o)}),e.write(e.stops[n].value),o(),s().focus({preventScroll:!0})}),{element:a,get focusTarget(){return s()},adjust(t){let n=a.contains(document.activeElement),r=e.stops.findIndex(t=>t.value===e.read()),i=e.stops[Math.min(e.stops.length-1,Math.max(0,r+t))];i&&e.write(i.value),o(),n&&s().focus({preventScroll:!0})},sync:o}}function vO(e){let t=Y(`input`,`toggle-input`);t.type=`checkbox`,t.setAttribute(`role`,`switch`);let n=Y(`span`,`toggle-state`);n.setAttribute(`aria-hidden`,`true`);let r=X(Y(`span`,`toggle`),Y(`span`,`toggle-line`),Y(`span`,`toggle-knob`));r.setAttribute(`aria-hidden`,`true`);let i=X(Y(`label`,`row row-toggle`),Y(`span`,`row-label`,e.label),n,t,r),a=()=>{let r=e.read();t.checked=r;let i=r?`On`:`Off`;n.textContent!==i&&(n.textContent=i)},o=t=>{t!==e.read()&&e.write(t),a()};return t.addEventListener(`change`,()=>o(t.checked)),a(),{element:i,focusTarget:t,activate:()=>o(!e.read()),adjust:e=>o(e>0),sync:a}}var yO=`Line M / Roof service`,bO=[{mark:`along`,name:`Along`,meaning:`Dashes: run along`},{mark:`over`,name:`Over`,meaning:`Bar: vault or climb`},{mark:`under`,name:`Under`,meaning:`Fringe: slide under`},{mark:`through`,name:`Through`,meaning:`Ring: pass through`}],xO=[{keys:[`W`,`A`,`S`,`D`],action:`Move`},{keys:[`Mouse`],action:`Look`},{keys:[`Shift`],action:`Sprint`},{keys:[`Space`],action:`Jump (hold for height)`},{keys:[`C`,`Ctrl`],either:!0,action:`Slide`},{keys:[`E`],action:`Vault / climb`},{keys:[`R`],action:`Back to the last stop`},{keys:[`Backspace`],action:`Restart the run`},{keys:[`Esc`],action:`Pause`}],SO=`Ctrl+W closes a browser tab, so slide with C.`,CO=`Ctrl+W closes a browser tab, so slide with C or play in fullscreen.`,wO=`Press Esc or click the view to carry on.`,TO=7,EO=70,ek=450,tk=96,nk=new Set([`Enter`,`NumpadEnter`,`Space`]),rk=new Set([`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`KeyW`,`KeyA`,`KeyS`,`KeyD`]),ik={ArrowUp:`ArrowUp`,ArrowDown:`ArrowDown`,ArrowLeft:`ArrowLeft`,ArrowRight:`ArrowRight`,Enter:`Enter`," ":`Space`,Escape:`Escape`,w:`KeyW`,a:`KeyA`,s:`KeyS`,d:`KeyD`,p:`KeyP`,r:`KeyR`};function ak(e){return e.code||ik[e.key]||ik[(e.key??``).toLowerCase()]||``}function ok(e){return Y(`span`,e<0?`chip is-ahead`:`chip is-behind`,SD(mD(e)))}var sk=class{parent;settings;callbacks;root=Y(`div`,`menu`);fullscreen;unsubscribeSettings;listeners=new AbortController;current=`none`;view=`root`;panel=null;rows=[];returnIndex=0;notice=null;noticeElement=null;best=null;pauseView=null;openedAt=0;armedAt=0;activationKeyDown=``;repeatingKey=``;lastTickAt=0;soundedIndex=-1;placingFocus=!1;pointerX=-1;pointerY=-1;constructor(e,t,n){this.parent=e,this.settings=t,this.callbacks=n,this.root.hidden=!0,this.fullscreen=new mO(()=>this.syncRows()),this.unsubscribeSettings=t.onChange(()=>{this.syncMotion(),this.syncRows()}),this.syncMotion();let r={signal:this.listeners.signal};this.setInputMode(`pointer`),this.root.addEventListener(`keydown`,this.handleKeyDown,r),window.addEventListener(`keyup`,this.handleKeyUp,r),this.root.addEventListener(`pointermove`,this.handlePointerMove,r),this.root.addEventListener(`pointerdown`,()=>this.setInputMode(`pointer`),r),this.root.addEventListener(`focusin`,this.handleFocusIn,r),e.appendChild(this.root)}get screen(){return this.current}showMain(e){this.best=e,this.openPanel(`main`)}showPause(e){this.pauseView=e,this.openPanel(`pause`)}showFinish(e){this.clear(),this.current=`finish`,this.view=`root`,this.root.dataset.screen=`finish`,this.root.hidden=!1,this.openedAt=performance.now(),this.armedAt=this.openedAt+ek,this.rows=this.buildFinish(e),this.selectRow(0,!1)}hide(){this.clear(),this.current=`none`,this.view=`root`,this.root.hidden=!0,delete this.root.dataset.screen,this.notice=null}setNotice(e){this.notice=e,e!==null&&this.current===`pause`&&this.view!==`root`?(this.view=`root`,this.renderView(0)):this.showNotice()}handleKey(e){if(this.current===`none`)return!1;if(e.timeStamp<=this.openedAt)return!0;if(this.setInputMode(`keys`),e.ctrlKey||e.metaKey||e.altKey)return!1;let t=ak(e),n=this.useKey(t,e);return this.repeatingKey=n?t:``,n&&e.preventDefault(),n}dispose(){this.listeners.abort(),this.unsubscribeSettings(),this.fullscreen.dispose(),this.hide(),this.root.remove(),delete this.parent.dataset.motion}useKey(e,t){switch(e){case`ArrowUp`:case`KeyW`:return this.move(-1);case`ArrowDown`:case`KeyS`:return this.move(1);case`ArrowLeft`:case`KeyA`:return this.adjust(-1);case`ArrowRight`:case`KeyD`:return this.adjust(1);case`Enter`:case`NumpadEnter`:return this.activate(e);case`Space`:return this.current===`finish`||this.activate(e);case`KeyR`:return this.current===`finish`&&this.restartFromFinish();case`Escape`:return this.escape(t);case`KeyP`:return this.resumeFromControl(t);default:return!1}}setInputMode(e){this.root.dataset.input!==e&&(this.root.dataset.input=e)}handleKeyDown=e=>{if(this.setInputMode(`keys`),!e.repeat||this.current===`none`||e.ctrlKey||e.metaKey||e.altKey)return;let t=ak(e);nk.has(t)?e.preventDefault():rk.has(t)&&(e.preventDefault(),t===this.repeatingKey&&this.useKey(t,e))};handleKeyUp=e=>{let t=ak(e);t===this.repeatingKey&&(this.repeatingKey=``),this.activationKeyDown!==``&&t===this.activationKeyDown?(this.activationKeyDown=``,e.preventDefault()):t===`Space`&&this.current===`finish`&&e.preventDefault()};handlePointerMove=e=>{if(e.clientX===this.pointerX&&e.clientY===this.pointerY)return;this.pointerX=e.clientX,this.pointerY=e.clientY,this.setInputMode(`pointer`);let t=e.target;if(!(t instanceof Node))return;let n=this.rows.findIndex(e=>e.element.contains(t));n>=0&&n!==this.selectedIndex()&&this.selectRow(n,!0,!1)};handleFocusIn=()=>{let e=this.selectedIndex();e!==this.soundedIndex&&(this.soundedIndex=e,e>=0&&!this.placingFocus&&this.callbacks.onSound(`uiMove`))};selectedIndex(){let e=document.activeElement;return!e||!this.root.contains(e)?-1:this.rows.findIndex(t=>t.element.contains(e))}selectRow(e,t,n=!0){let r=this.rows[e];r&&(this.placingFocus=!t,r.focusTarget.focus({preventScroll:!0}),this.placingFocus=!1,n&&r.element.scrollIntoView({block:`nearest`}))}move(e){let t=this.rows.length;if(t===0)return!1;let n=this.selectedIndex(),r=n<0?e>0?0:t-1:(n+e+t)%t;return r===n?(this.panel?.scrollBy({top:e*tk}),!0):(this.selectRow(r,!0),!0)}adjust(e){let t=this.rows[this.selectedIndex()];return t?.adjust?(t.adjust(e),!0):this.current===`finish`&&this.move(e)}activate(e){let t=this.selectedIndex(),n=this.rows[t<0?0:t];return n?.activate?(this.activationKeyDown=e,n.activate(),!0):!1}escape(e){return this.view===`root`?this.resumeFromControl(e):(this.leaveView(),!0)}resumeFromControl(e){return this.current!==`pause`||!(e.target instanceof HTMLInputElement)?!1:(this.callbacks.onResume(),!0)}restartFromFinish(){return this.choose(()=>this.callbacks.onRestartRun()),!0}choose(e,t=`uiSelect`){performance.now()<this.armedAt||(this.callbacks.onSound(t),e())}change(e,t){let n=this.settings.value[e];this.settings.set(e,t),this.settings.value[e]!==n&&this.tick()}tick(){let e=performance.now();e-this.lastTickAt<EO||(this.lastTickAt=e,this.callbacks.onSound(`uiMove`))}syncRows(){for(let e of this.rows)e.sync?.()}syncMotion(){this.parent.dataset.motion=this.settings.value.cameraMotion}sensitivityRow(){let e=E_.mouseSensitivity;return gO({label:`Mouse sensitivity`,min:e.min,max:e.max,step:e.step,keyStep:e.step,read:()=>this.settings.value.mouseSensitivity,write:e=>this.change(`mouseSensitivity`,e),format:e=>`${e.toFixed(2)}x`})}cameraMotionRow(){return _O({label:`Camera motion`,stops:[{value:`full`,label:`Full`},{value:`reduced`,label:`Reduced`},{value:`off`,label:`Off`}],read:()=>this.settings.value.cameraMotion,write:e=>this.change(`cameraMotion`,e)})}moreRows(){let e=E_.fieldOfView,t=E_.masterVolume,n=[gO({label:`Field of view`,min:e.min,max:e.max,step:e.step,keyStep:e.step,read:()=>this.settings.value.fieldOfView,write:e=>this.change(`fieldOfView`,e),format:e=>`${Math.round(e)}°`}),gO({label:`Volume`,min:t.min,max:t.max,step:t.step,keyStep:.05,read:()=>this.settings.value.masterVolume,write:e=>this.change(`masterVolume`,e),format:e=>`${Math.round(e*100)}%`}),vO({label:`Invert Y`,read:()=>this.settings.value.invertY,write:e=>this.change(`invertY`,e)}),vO({label:`Always sprint`,read:()=>this.settings.value.alwaysSprint,write:e=>this.change(`alwaysSprint`,e)}),_O({label:`Graphics quality`,stops:[{value:`high`,label:`High`},{value:`medium`,label:`Medium`},{value:`low`,label:`Low`}],read:()=>this.settings.value.quality,write:e=>this.change(`quality`,e)})];return this.fullscreen.available&&n.push(vO({label:`Fullscreen`,read:()=>this.fullscreen.active,write:e=>{this.fullscreen.set(e),this.tick()}})),n}clear(){this.root.replaceChildren(),this.panel=null,this.noticeElement=null,this.rows=[],this.soundedIndex=-1,this.armedAt=0,this.repeatingKey=``}openPanel(e){this.clear(),this.current=e,this.view=`root`,this.root.dataset.screen=e,this.root.hidden=!1,this.openedAt=performance.now(),e===`pause`&&this.root.appendChild(Y(`div`,`menu-veil`)),this.panel=Y(`section`,`menu-panel`),this.panel.setAttribute(`aria-label`,e===`pause`?`Paused`:`${w_.title} main menu`),this.root.appendChild(this.panel),this.renderView(0)}renderView(e){let t=this.panel;if(!t)return;let n=Y(`div`,`menu-view`);this.noticeElement=null,this.rows=this.view===`controls`?this.buildControls(n):this.view===`more`?this.buildMore(n):this.current===`pause`?this.buildPause(n):this.buildMain(n),t.dataset.view=this.view,t.replaceChildren(n),t.scrollTop=0,this.fitWordmark(n),this.soundedIndex=-1,this.selectRow(e,!1)}fitWordmark(e){let t=e.querySelector(`.wordmark`);if(!t)return;let n=parseFloat(getComputedStyle(t).fontSize),r=t.offsetWidth;n>0&&r>0&&this.root.style.setProperty(`--wordmark-em`,(r/n).toFixed(3))}enterView(e){this.returnIndex=Math.max(0,this.selectedIndex()),this.view=e,this.renderView(+(e===`more`))}leaveView(){this.callbacks.onSound(`uiBack`),this.view=`root`,this.renderView(this.returnIndex)}rowList(e){let t=Y(`div`,`rows`);for(let n of e)t.appendChild(n.element);return t}backRow(){return hO({label:`Back`,variant:`row-back`,keyHint:`Esc`,onActivate:()=>this.leaveView()})}viewHead(e){return X(Y(`header`,`view-head`),Y(`p`,`brand-label`,yO),Y(`h2`,`view-title`,e))}buildMain(e){let t=[hO({label:`Start game`,variant:`row-primary`,onActivate:()=>this.choose(()=>this.callbacks.onStart())}),hO({label:`Controls`,onActivate:()=>this.choose(()=>this.enterView(`controls`))}),this.sensitivityRow(),this.cameraMotionRow(),hO({label:`More settings`,onActivate:()=>this.choose(()=>this.enterView(`more`))})];return X(e,X(Y(`header`,`brand`),Y(`p`,`brand-label`,yO),X(Y(`div`,`brand-mark`),wD(),TD(TO)),Y(`p`,`brand-tagline`,w_.tagline)),this.rowList(t)),this.best&&X(e,X(Y(`footer`,`best`),Y(`span`,`best-label`,`Best time`),Y(`span`,`best-time`,pD(this.best.time)))),t}buildPause(e){let t=[hO({label:`Resume`,variant:`row-primary`,onActivate:()=>this.choose(()=>this.callbacks.onResume())}),hO({label:`Last stop`,onActivate:()=>this.choose(()=>this.callbacks.onRestartCheckpoint())}),hO({label:`Restart run`,onActivate:()=>this.choose(()=>this.callbacks.onRestartRun())}),hO({label:`Controls`,onActivate:()=>this.choose(()=>this.enterView(`controls`))}),this.sensitivityRow(),this.cameraMotionRow(),hO({label:`More settings`,onActivate:()=>this.choose(()=>this.enterView(`more`))}),hO({label:`Quit to menu`,onActivate:()=>this.choose(()=>this.callbacks.onQuitToMenu(),`uiBack`)})],n=this.viewHead(`Paused`);n.classList.add(`is-pause`);let r=this.pauseView;if(r){let e=X(Y(`span`,`pause-parts`),Y(`span`,`pause-part is-fixed`,pD(r.time)),Y(`span`,`pause-part is-fixed`,`Stop ${yD(r.checkpointIndex)} of ${String(r.checkpointCount).padStart(2,`0`)}`)),t=xD(r.checkpointName);t!==null&&e.appendChild(Y(`span`,`pause-part`,t)),n.appendChild(X(Y(`p`,`pause-line`),e))}return this.noticeElement=Y(`p`,`menu-notice`),this.noticeElement.setAttribute(`role`,`status`),this.noticeElement.setAttribute(`aria-live`,`polite`),this.showNotice(),n.appendChild(this.noticeElement),X(e,n,this.rowList(t)),t}showNotice(){let e=this.noticeElement;e&&(e.textContent=this.notice??wO,e.classList.toggle(`is-alert`,this.notice!==null))}buildControls(e){let t=this.backRow(),n=Y(`ul`,`key-marks`);for(let e of bO)n.appendChild(X(Y(`li`,`key-mark`),ED(e.mark),X(Y(`div`),Y(`strong`,`key-mark-name`,e.name),Y(`span`,``,e.meaning))));let r=Y(`dl`,`key-list`);for(let e of xO){let t=Y(`dt`,`key-caps`);e.keys.forEach((n,r)=>{e.either&&r>0&&t.appendChild(Y(`span`,`key-or`,`or`)),t.appendChild(Y(`kbd`,`keycap`,n))});let n=e.action===`Sprint`&&this.settings.value.alwaysSprint?`Ease to a run`:e.action;r.appendChild(X(Y(`div`,`key-row`),t,Y(`dd`,``,n)))}return X(e,this.viewHead(`Key to the line`),this.rowList([t]),n,r,Y(`p`,`key-advice`,this.fullscreen.capturesKeys?CO:SO)),[t]}buildMore(e){let t=[this.backRow(),...this.moreRows()];return X(e,this.viewHead(`More settings`),this.rowList(t)),t}buildFinish(e){let t=e.result,n=pD(t.time),r=[hO({label:`Restart`,variant:`row-primary`,keyHint:`Enter`,onActivate:()=>this.choose(()=>this.callbacks.onRestartRun())}),hO({label:`Menu`,onActivate:()=>this.choose(()=>this.callbacks.onQuitToMenu(),`uiBack`)})],i=Y(`h1`,`finish-title`,`LEVEL COMPLETE`),a=Y(`p`,`finish-time`,n);a.setAttribute(`aria-label`,`Completion time ${n}`),n.length>7&&a.classList.add(`is-long`);let o=X(Y(`p`,`finish-kicker`),Y(`span`,`terminus-mark`),Y(`span`,``,`Terminus`)),s=X(Y(`div`,`finish-lead`),o,i,a);t.isNewBest&&X(s,X(Y(`p`,`finish-stamp`),Y(`strong`,`finish-stamp-main`,`New best`),Y(`span`,``,`Timetable revised`))),X(s,X(Y(`div`,`finish-actions`),r[0].element,r[1].element));let c=Y(`dl`,`finish-stats`),l=(e,t,n=!1)=>{X(c,X(Y(`div`,n?`stat is-ahead`:`stat`),Y(`dt`,``,e),Y(`dd`,``,t)))};if(l(`Best`,pD(t.best)),t.previousBest!==null){let e=t.time-t.previousBest;l(`Headway`,SD(mD(e)),e<0)}t.respawns>0&&l(t.respawns===1?`Return to a stop`:`Returns to a stop`,String(t.respawns));let u=Y(`ol`,`finish-stops`);e.stops.forEach((e,t)=>{let n=Y(`li`,e.split===null?`finish-stop is-skipped`:`finish-stop`);X(n,Y(`span`,`finish-stop-number`,yD(t+1)),Y(`span`,`finish-stop-name`,xD(e.name)??``),Y(`span`,`finish-stop-time`,e.split===null?`Skipped`:pD(e.split)),e.delta===null?null:ok(e.delta)),u.appendChild(n)}),u.appendChild(X(Y(`li`,`finish-stop is-terminus`),Y(`span`,`finish-stop-number`),Y(`span`,`finish-stop-name`,`Terminus`),Y(`span`,`finish-stop-time`,n),t.previousBest===null?null:ok(t.time-t.previousBest)));let d=X(Y(`section`,`finish-card`),Y(`p`,`brand-label`,`Line M / Timetable`),c,u);d.setAttribute(`aria-label`,`Timetable of this run`);let f=X(Y(`div`,`finish`),Y(`div`,`finish-ground`),X(Y(`div`,`finish-scroll`),X(Y(`div`,`finish-body`),s,d)));return f.setAttribute(`role`,`dialog`),f.setAttribute(`aria-label`,`Level complete`),this.root.appendChild(f),r}},ck=.5,lk=1.5,uk=.95;function dk(e,t){let n=q.HULL_HALF_WIDTH,r=e.pos;return r.x+n>=t.minX&&r.x-n<=t.maxX&&r.z+n>=t.minZ&&r.z-n<=t.maxZ&&r.y+e.hullHeight>=t.minY&&r.y<=t.maxY}var fk=class{level;activeIndex=0;finished=!1;hintSeen;hintRetired;fallsSinceStop=0;ticks=0;wallRunStartTick=-1;constructor(e){this.level=e,this.hintSeen=e.hints.map(()=>!1),this.hintRetired=e.hints.map(()=>!1)}reset(){this.activeIndex=0,this.finished=!1,this.hintSeen.fill(!1),this.hintRetired.fill(!1),this.fallsSinceStop=0,this.ticks=0,this.wallRunStartTick=-1}activate(e){this.activeIndex=Math.max(0,Math.min(this.level.checkpoints.length-1,Math.floor(e))),this.finished=!1,this.fallsSinceStop=0}get active(){return this.level.checkpoints[this.activeIndex]}get activeId(){return this.activeIndex}get count(){return this.level.checkpoints.length}update(e){if(this.finished)return null;if(this.ticks++,this.trackHints(e),e.pos.y<this.active.killY)return{type:`fell`,checkpoint:this.active};if(dk(e,this.level.finish.trigger))return this.finished=!0,{type:`finish`};let t=this.level.checkpoints;for(let n=t.length-1;n>this.activeIndex;n--){let r=t[n];if(dk(e,r.trigger))return this.activeIndex=n,this.fallsSinceStop=0,{type:`checkpoint`,checkpoint:r}}return null}noteRespawn(){this.fallsSinceStop++,this.wallRunStartTick=-1}notePlayerEvent(e){switch(e.type){case`jump`:this.retireHints(`jump`);break;case`slideStart`:this.retireHints(`slide`);break;case`vault`:this.retireHints(`vault`);break;case`mantle`:this.retireHints(`climb`);break;case`wallRunStart`:this.wallRunStartTick=this.ticks;break;case`wallRunEnd`:case`wallJump`:this.wallRunStartTick>=0&&(this.ticks-this.wallRunStartTick)*q.FIXED_DT>=ck&&this.retireHints(`wallrun`),this.wallRunStartTick=-1}}hintAt(e){let t=this.level.hints;for(let n=t.length-1;n>=0;n--){let r=t[n];if(!this.hintRetired[n]&&!(r.afterFalls!==void 0&&this.fallsSinceStop<r.afterFalls)&&dk(e,r.trigger))return r}return null}trackHints(e){let t=this.level.hints;for(let n=0;n<t.length;n++)!this.hintSeen[n]&&dk(e,t[n].trigger)&&(this.hintSeen[n]=!0);e.speed>=lk&&this.retireHints(`move`),e.grounded&&e.speed>=q.SPRINT_SPEED*uk&&this.retireHints(`sprint`)}retireHints(e){let t=this.level.hints;for(let n=0;n<t.length;n++)this.hintSeen[n]&&t[n].until===e&&(this.hintRetired[n]=!0)}},pk=1.62,mk=1/3,hk=.5,gk=12*Math.PI/180,_k=20*Math.PI/180,vk=80*Math.PI/180,yk=15,bk=40,xk=72,Sk=9.6,Ck=1.5,wk=2,Tk=1,Ek=24,eA=60,tA=260,nA=3,rA=2.4,iA=.6,aA=.6,oA=4;function sA(e,t){let n=Math.max(e.minX-t.maxX,t.minX-e.maxX,0),r=Math.max(e.minZ-t.maxZ,t.minZ-e.maxZ,0);return Math.hypot(n,r)}function cA(e,t,n){let r=Math.max(e.minX-t,t-e.maxX,0),i=Math.max(e.minZ-n,n-e.maxZ,0);return Math.hypot(r,i)}function lA(e,t){return t.minX>=e.minX&&t.maxX<=e.maxX&&t.minZ>=e.minZ&&t.maxZ<=e.maxZ}function uA(e,t){let n=Math.floor(e/t)*t;return n>e?n-t:n}function dA(e,t){let n=Math.ceil(e/t)*t;return n<e?n+t:n}function fA(e){let t=e.finish.pos,n=null;for(let r of e.solids)r.tone!==`signal`||r.maxY-r.minY<yk||cA(r,t.x,t.z)>bk||(n?(n.minX=Math.min(n.minX,r.minX),n.minY=Math.min(n.minY,r.minY),n.minZ=Math.min(n.minZ,r.minZ),n.maxX=Math.max(n.maxX,r.maxX),n.maxY=Math.max(n.maxY,r.maxY),n.maxZ=Math.max(n.maxZ,r.maxZ)):n={minX:r.minX,minY:r.minY,minZ:r.minZ,maxX:r.maxX,maxY:r.maxY,maxZ:r.maxZ});if(n)return n;let r=Sk/2;return{minX:t.x-r,minY:t.y,minZ:t.z-r,maxX:t.x+r,maxY:t.y+xk,maxZ:t.z+r}}function pA(e){let t=1/0;for(let n of e.checkpoints)t=Math.min(t,n.killY);return t}var mA=class{terminus;unreachableBelow;backdropLimit;courseBounds;courseLevel;highestEye;footprints=[];viewpoints=[];sightlines=[];sightlineBounds={minX:1/0,minZ:1/0,maxX:-1/0,maxZ:-1/0};sunlit=[];sunlitBounds={minX:1/0,minZ:1/0,maxX:-1/0,maxZ:-1/0};shadowX;shadowZ;sunSlope;sightFloor;cornerAlong=[0,0,0,0];cornerAcross=[0,0,0,0];constructor(e){this.terminus=fA(e),this.unreachableBelow=pA(e)-12;let t=this.terminus.maxY-this.terminus.minY;this.backdropLimit=this.terminus.minY+hk*t,this.sightFloor=this.terminus.minY+mk*t,this.courseBounds={minX:e.bounds.minX,minZ:e.bounds.minZ,maxX:e.bounds.maxX,maxZ:e.bounds.maxZ};let n=u6.sunDirection,r=Math.hypot(n.x,n.z);this.shadowX=-n.x/r,this.shadowZ=-n.z/r,this.sunSlope=n.y/r,this.collectFootprints(e.solids);let i=0,a=-1/0;for(let t of e.checkpoints){let e=t.spawn.pos;i+=e.y,a=Math.max(a,e.y+pk),this.addViewpoint(e.x,e.y+pk,e.z,Tk)}this.courseLevel=i/e.checkpoints.length,this.highestEye=a;let o=this.eyesAlongLine(e);for(let e of o)this.addViewpoint(e.x,e.y,e.z,eA);this.collectSightlines(o),this.collectSunlit(e)}distanceToCourse(e){let t=1/0;for(let n of this.footprints){let r=sA(e,n);r<t&&(t=r)}return t}fit(e,t,n,r){return this.carve(e,t,n,r,0)}roofLimit(e){return Math.min(this.sightLimit(e),this.lineLimit(e),this.sunLimit(e))}openness(e){let t=1;for(let n of this.viewpoints){if(this.seeCorners(e,n),this.missesWedge(n.shoulderTan))continue;if(!this.missesWedge(n.wedgeTan))return 0;let r=1/0;for(let e=0;e<4;e++)r=Math.min(r,Math.abs(Math.atan2(this.cornerAcross[e],this.cornerAlong[e]))-n.wedge);t=Math.min(t,f1(0,_k,r))}return t}collectFootprints(e){let t=[...e].sort((e,t)=>(t.maxX-t.minX)*(t.maxZ-t.minZ)-(e.maxX-e.minX)*(e.maxZ-e.minZ)||e.id-t.id);for(let e of t)this.footprints.some(t=>lA(t,e))||this.footprints.push({minX:e.minX,minZ:e.minZ,maxX:e.maxX,maxZ:e.maxZ})}carve(e,t,n,r,i){if(e.maxX-e.minX<n-1e-6||e.maxZ-e.minZ<n-1e-6)return null;let a=this.footprints.find(n=>e.minX<n.maxX+t&&e.maxX>n.minX-t&&e.minZ<n.maxZ+t&&e.maxZ>n.minZ-t);if(!a)return e;if(i>=6)return null;let o=uA(a.minX-t,r),s=dA(a.maxX+t,r),c=uA(a.minZ-t,r),l=dA(a.maxZ+t,r),u=[{minX:e.minX,minZ:e.minZ,maxX:Math.min(e.maxX,o),maxZ:e.maxZ},{minX:Math.max(e.minX,s),minZ:e.minZ,maxX:e.maxX,maxZ:e.maxZ},{minX:e.minX,minZ:e.minZ,maxX:e.maxX,maxZ:Math.min(e.maxZ,c)},{minX:e.minX,minZ:Math.max(e.minZ,l),maxX:e.maxX,maxZ:e.maxZ}],d=null,f=0;for(let e of u){let a=this.carve(e,t,n,r,i+1);if(!a)continue;let o=(a.maxX-a.minX)*(a.maxZ-a.minZ);o>f&&(d=a,f=o)}return d}eyesAlongLine(e){let t=[],n=e.route,r=0;for(let e=0;e+1<n.length;e++){let i=n[e],a=n[e+1],o=Math.hypot(a.x-i.x,a.z-i.z),s=r;for(;s<o;){let e=s/o;t.push({x:i.x+(a.x-i.x)*e,y:i.y+(a.y-i.y)*e+pk,z:i.z+(a.z-i.z)*e}),s+=Ek}r=s-o}return t}addViewpoint(e,t,n,r){let i=this.terminus,a=cA(i,e,n);if(a<r)return;let o=(i.minX+i.maxX)/2-e,s=(i.minZ+i.maxZ)/2-n,c=Math.hypot(o,s),l=o/c,u=s/c,d=0,f=0;for(let t of[i.minX,i.maxX])for(let r of[i.minZ,i.maxZ]){let i=(t-e)*l+(r-n)*u,a=(r-n)*l-(t-e)*u;d=Math.max(d,Math.abs(Math.atan2(a,i))),f=Math.max(f,Math.hypot(t-e,r-n))}let p=Math.min(d+gk,vk),m=Math.min(p+_k,vk);this.viewpoints.push({x:e,y:t,z:n,towardX:l,towardZ:u,wedge:p,wedgeTan:Math.tan(p),shoulderTan:Math.tan(m),near:a,far:f})}seeCorners(e,t){for(let n=0;n<4;n++){let r=(n&1?e.maxX:e.minX)-t.x,i=(n&2?e.maxZ:e.minZ)-t.z;this.cornerAlong[n]=r*t.towardX+i*t.towardZ,this.cornerAcross[n]=i*t.towardX-r*t.towardZ}}missesWedge(e){let t=this.cornerAlong,n=this.cornerAcross;if(t[0]<=0&&t[1]<=0&&t[2]<=0&&t[3]<=0)return!0;let r=!0,i=!0;for(let a=0;a<4;a++)n[a]<=t[a]*e&&(i=!1),n[a]>=-t[a]*e&&(r=!1);return r||i}sightLimit(e){let t=1/0;for(let n of this.viewpoints){if(this.seeCorners(e,n),this.missesWedge(n.wedgeTan))continue;let r=0;for(let e=0;e<4;e++)r=Math.max(r,Math.hypot(this.cornerAlong[e],this.cornerAcross[e]));let i=cA(e,n.x,n.z);if(i<n.far){let e=this.sightFloor-n.y,a=e>=0?i/n.far:Math.min(r/n.near,1);t=Math.min(t,n.y+e*a-Ck)}r>n.near&&(t=Math.min(t,this.backdropLimit))}return t}collectSightlines(e){let t=this.sightlineBounds;for(let n=0;n<e.length;n++){let r=e[n];t.minX=Math.min(t.minX,r.x),t.minZ=Math.min(t.minZ,r.z),t.maxX=Math.max(t.maxX,r.x),t.maxZ=Math.max(t.maxZ,r.z);for(let t=n+1;t<e.length;t++){let n=e[t];Math.hypot(n.x-r.x,n.z-r.z)>tA||this.sightlines.push(r.x,r.y,r.z,n.x,n.y,n.z)}}}lineLimit(e){let t=this.sightlineBounds;if(e.minX>=t.maxX||e.maxX<=t.minX||e.minZ>=t.maxZ||e.maxZ<=t.minZ)return 1/0;let n=this.sightlines,r=1/0;for(let t=0;t<n.length;t+=6){let i=n[t],a=n[t+2],o=n[t+3]-i,s=n[t+5]-a,c=0,l=1;if(o!==0){let t=(e.minX-i)/o,n=(e.maxX-i)/o;c=Math.max(c,Math.min(t,n)),l=Math.min(l,Math.max(t,n))}else if(i<=e.minX||i>=e.maxX)continue;if(s!==0){let t=(e.minZ-a)/s,n=(e.maxZ-a)/s;c=Math.max(c,Math.min(t,n)),l=Math.min(l,Math.max(t,n))}else if(a<=e.minZ||a>=e.maxZ)continue;if(c>=l)continue;let u=n[t+1],d=n[t+4]-u;r=Math.min(r,u+d*c-nA,u+d*l-nA)}return r}collectSunlit(e){let t=new Set,n=e.route;for(let r=0;r<n.length;r++){let i=n[r],a=n[Math.min(r+1,n.length-1)],o=Math.max(1,Math.ceil(Math.hypot(a.x-i.x,a.z-i.z)/rA));for(let n=0;n<o;n++){let r=i.x+(a.x-i.x)*n/o,s=i.z+(a.z-i.z)*n/o,c=i.y+(a.y-i.y)*n/o,l=i.x+(a.x-i.x)*(n+1)/o,u=i.z+(a.z-i.z)*(n+1)/o,d=i.y+(a.y-i.y)*(n+1)/o;this.addSunlit({minX:Math.min(r,l)-iA,minZ:Math.min(s,u)-iA,maxX:Math.max(r,l)+iA,maxZ:Math.max(s,u)+iA,y:Math.min(c,d)});let f=this.roofUnder(e.solids,r,c,s);f&&t.add(f)}}for(let e of t)this.addSunlit({minX:e.minX,minZ:e.minZ,maxX:e.maxX,maxZ:e.maxZ,y:e.maxY})}roofUnder(e,t,n,r){let i=null;for(let a of e)t<a.minX||t>a.maxX||r<a.minZ||r>a.maxZ||a.maxY>n+aA||a.maxY<n-oA||(!i||a.maxY>i.maxY)&&(i=a);return i}addSunlit(e){this.sunlit.push(e);let t=this.sunlitBounds;t.minX=Math.min(t.minX,e.minX),t.minZ=Math.min(t.minZ,e.minZ),t.maxX=Math.max(t.maxX,e.maxX),t.maxZ=Math.max(t.maxZ,e.maxZ)}sunLimit(e){let t=this.sunlitBounds;if(this.slide(e,t)===null)return 1/0;let n=1/0;for(let t of this.sunlit){let r=this.slide(e,t);r!==null&&(n=Math.min(n,t.y+r*this.sunSlope-wk))}return n}slide(e,t){let n=-1/0,r=1/0;if(this.shadowX!==0){let i=(t.minX-e.maxX)/this.shadowX,a=(t.maxX-e.minX)/this.shadowX;n=Math.max(n,Math.min(i,a)),r=Math.min(r,Math.max(i,a))}else if(e.maxX<=t.minX||e.minX>=t.maxX)return null;if(this.shadowZ!==0){let i=(t.minZ-e.maxZ)/this.shadowZ,a=(t.maxZ-e.minZ)/this.shadowZ;n=Math.max(n,Math.min(i,a)),r=Math.min(r,Math.max(i,a))}else if(e.maxZ<=t.minZ||e.minZ>=t.maxZ)return null;return n>=r||r<=0?null:Math.max(n,0)}},Z=u6.module,hA=u6.storey,gA=23579,_A=2e3,vA=90,yA=2*hA,bA=54,xA=[20,26],SA=5,CA=12,wA=8*Z,TA=.7,EA=520,ej=40,tj=26,nj=1400,rj=[[0,3,3],[5,9,3],[12,17,2],[20,26,2],[30,35,1]],ij=6,aj=.32,oj=.42,sj=150,cj=260,lj=760,uj=130,dj=90,fj=.25,pj=60,mj=[`comb`,`grid`,`sheet`,`blank`],hj=[{width:[26,36],depth:[30,44],streetX:12,streetZ:12,merge:.16,open:.05,lift:0,tower:.1,patterns:[74,14,6,6],weight:34},{width:[48,70],depth:[16,22],streetX:14,streetZ:10,merge:.06,open:.04,lift:-6,tower:.04,patterns:[70,22,4,4],weight:17},{width:[16,22],depth:[48,70],streetX:10,streetZ:14,merge:.06,open:.04,lift:-6,tower:.04,patterns:[70,22,4,4],weight:17},{width:[24,30],depth:[24,30],streetX:18,streetZ:18,merge:.04,open:.08,lift:28,tower:.38,patterns:[42,28,26,4],weight:13},{width:[50,78],depth:[44,66],streetX:14,streetZ:14,merge:.1,open:.06,lift:-22,tower:.03,patterns:[50,30,4,16],weight:19}],gj=[68,18,6,8];function _j(e,t,n){let r=e>>n&255;return Math.round(255+(r-255)*t)<<n}function vj(e,t){return _j(e,t,16)|_j(e,t,8)|_j(e,t,0)}var yj=vj(J.bone,0),bj=[[yj,vj(J.wallMark,.22)],[vj(J.bone,.5),vj(J.bone,.9)],[vj(J.deck,.2),vj(J.deck,.36)],[vj(J.plant,.24),vj(J.plant,.42)]];function xj(e){return{minX:e.x0*Z,minZ:e.z0*Z,maxX:e.x1*Z,maxZ:e.z1*Z}}function Sj(e){return{x0:Math.round(e.minX/Z),z0:Math.round(e.minZ/Z),x1:Math.round(e.maxX/Z),z1:Math.round(e.maxZ/Z)}}function Cj(e){return(e.maxX-e.minX)*(e.maxZ-e.minZ)}function wj(e){return Math.floor(e/hA+1e-9)*hA}function Tj(e,t){return e[0]+Math.floor(t()*(e[1]-e[0]+1))}function Ej(e,t){let n=0;for(let t of e)n+=t;let r=t()*n;for(let t=0;t<e.length;t++)if((r-=e[t])<0)return t;return e.length-1}function eM(e,t){let n=Math.imul(e,668265261)^Math.imul(t,374761393)^gA;return n=Math.imul(n^n>>>15,0x85ebca6b),(((n=Math.imul(n^n>>>13,0xc2b2ae35))^n>>>16)>>>0)/4294967296}function tM(e,t){let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r,o=i*i*(3-2*i),s=a*a*(3-2*a);return G(G(eM(n,r),eM(n+1,r),o),G(eM(n,r+1),eM(n+1,r+1),o),s)}function nM(e,t){if(t<=e[0][0])return e[0][1];for(let n=1;n<e.length;n++)if(t<=e[n][0]){let[r,i]=e[n-1],[a,o]=e[n];return G(i,o,(t-r)/(a-r))}return e[e.length-1][1]}function rM(e,t,n,r){let i=Math.max(1,Math.floor((t+r)/(n+r))),a=t-i*n-(i-1)*r,o=Math.max(0,Math.floor(a/i)),s=[],c=e+Math.floor((a-o*i)/2);for(let e=0;e<i;e++)s.push([c,c+n+o]),c+=n+o+r;return s}var iM=[[30,-44],[120,-30],[300,-16],[700,-2],[1600,14]],aM=[[30,26],[120,46],[400,58],[1600,66]],oM=[.34,.66],sM=.35,cM=300,lM=110,uM=5,dM=[9,24],fM=[3,5],pM=5,mM=340,hM=1e3,gM=320,_M=[118,162,132,176,124,150],vM=.7,yM=-43.2,bM=30*Z,xM=[`tiers`,`slab`,`twin`,`needle`,`wing`,`stair`];function SM(e,t,n){let r=Sj(e),i=Math.min(t,r.x1-r.x0),a=Math.min(n,r.z1-r.z0),o=r.x0+Math.floor((r.x1-r.x0-i)/2),s=r.z0+Math.floor((r.z1-r.z0-a)/2);return xj({x0:o,z0:s,x1:o+i,z1:s+a})}function CM(e,t){let n=t*Z;return{minX:e.minX+n,minZ:e.minZ+n,maxX:e.maxX-n,maxZ:e.maxZ-n}}var wM=210,TM=16*Z,EM=11*Z,eN=2*Z,tN=[4*Z,5*Z],nN=[2*Z,1.65,1.5*Z],rN=Z,iN=[2.4,3.3],aN=.6,oN=.3,sN=.3,cN=Z/2,lN=[9.6,14.4],uN=1.2,dN=28.8,fN=2.4,pN=.3,mN=class{rules;rng=S1(gA);buildings=[];boxes=[];furniture=[];foot;course;centreX;centreZ;lastLowStep=-1;constructor(e){this.rules=new mA(e),this.foot=wj(e.lowestDeckY-u6.hazeDepth)-yA;let t=this.rules.courseBounds;this.course={x0:Math.floor(t.minX/Z),z0:Math.floor(t.minZ/Z),x1:Math.ceil(t.maxX/Z),z1:Math.ceil(t.maxZ/Z)},this.centreX=(t.minX+t.maxX)/2,this.centreZ=(t.minZ+t.maxZ)/2}plan(){let e={x0:this.course.x0-bA,z0:this.course.z0-bA,x1:this.course.x1+bA,z1:this.course.z1+bA};this.layOutQuarter(e),this.layOutDistricts(e);let t=this.thin(),n=this.raiseLandmarks(t);for(let e of t)this.compile(e);this.furnish(t);for(let e of n)this.boxes.push(e);let r=this.boxes.map((e,t)=>({...e,index:t}));return r.sort((e,t)=>e.distance-t.distance||e.index-t.index),{boxes:r.map(e=>e.box),furniture:this.furniture}}layOutQuarter(e){let t=this.irregularRuns(e.x0,e.x1),n=this.irregularRuns(e.z0,e.z1),r={patterns:gj,tints:bj[0],lift:0,tower:0};for(let[e,i]of n)for(let[n,a]of t)this.build({x0:n,z0:e,x1:a,z1:i},r)}irregularRuns(e,t){let n=[],r=e;for(;t-r>=xA[0];){let e=t-r<xA[1]+SA+xA[0]?Math.min(t-r,xA[1]+SA):Tj(xA,this.rng);n.push([r,r+e]),r+=e+SA}return n}layOutDistricts(e){let t=Math.ceil(_A/Z),n={x0:this.course.x0-t,z0:this.course.z0-t,x1:this.course.x1+t,z1:this.course.z1+t},r=e.x0-CA,i=e.x1+CA,a=[{x0:n.x0,z0:n.z0,x1:r,z1:n.z1},{x0:i,z0:n.z0,x1:n.x1,z1:n.z1},{x0:e.x0,z0:n.z0,x1:e.x1,z1:e.z0-CA},{x0:e.x0,z0:e.z1+CA,x1:e.x1,z1:n.z1}],o=[];for(let e of a)this.cutDistricts(e,o);let s=hj.map(e=>e.weight);for(let e of o){let t=hj[Ej(s,this.rng)],n=bj[Math.floor(this.rng()*bj.length)];this.layOutDistrict(e,t,n)}}cutDistricts(e,t){let n=e.x1-e.x0,r=e.z1-e.z0,i=Math.max(n,r);if(i<=EA){t.push(e);return}let a=n>=r,o=i>nj?ej:tj,s=Math.round(i*(.38+.24*this.rng()));a?(this.cutDistricts({...e,x1:e.x0+s-o/2},t),this.cutDistricts({...e,x0:e.x0+s+o/2},t)):(this.cutDistricts({...e,z1:e.z0+s-o/2},t),this.cutDistricts({...e,z0:e.z0+s+o/2},t))}layOutDistrict(e,t,n){let r=this.rules.distanceToCourse(xj(e));if(r>_A)return;let i=r<cj?1:r<lj?1.45:2,a=e=>Math.round(Tj(e,this.rng)*i),o=rM(e.x0,e.x1-e.x0,a(t.width),Math.round(t.streetX*i)),s=rM(e.z0,e.z1-e.z0,a(t.depth),Math.round(t.streetZ*i)),c={patterns:t.patterns,tints:n,lift:t.lift,tower:t.tower},l=t.width[0]>t.depth[1]?!0:t.depth[0]>t.width[1]?!1:null,u=new Set;for(let e=0;e<s.length;e++)for(let n=0;n<o.length;n++){if(u.has(e*o.length+n))continue;let r={x0:o[n][0],z0:s[e][0],x1:o[n][1],z1:s[e][1]},i=this.rng();if(!(i<t.open)){if(i<t.open+t.merge){let t=l??this.rng()<.5;t&&n+1<o.length&&!u.has(e*o.length+n+1)?(r.x1=o[n+1][1],u.add(e*o.length+n+1)):!t&&e+1<s.length&&(r.z1=s[e+1][1],u.add((e+1)*o.length+n))}this.build(r,c)}}}build(e,t){let n=xj(e),r=n,i=!1;if(this.rules.distanceToCourse(n)<30){let e=this.rules.fit(n,30,wA,Z);e&&Cj(e)>=TA*Cj(n)?r=e:(r=this.rules.fit(n,4,wA,Z),i=!0)}if(!r)return;let a=this.rng,o=this.rules.courseLevel,s=this.rules.distanceToCourse(r),c=this.rules.roofLimit(r),l=o+ij+aj*Math.max(0,s-30),u=this.rules.openness(r),d;if(i)d=Math.min(this.lowRoofHeight(),c);else{let e=(r.minX+r.maxX)/2,n=(r.minZ+r.maxZ)/2,i=.7*tM(e/cM,n/cM)+.3*tM(e/lM+31.7,n/lM+17.3),f=f1(oM[0],oM[1],i)*G(sM,1,u);d=o+nM(iM,s)+nM(aM,s)*(2*f-1)+t.lift+(2*a()-1)*uM*hA;let p=Math.min(c,l);d>p&&(d=p-Math.floor(a()*3)*hA)}if((d=wj(d))<this.foot+6*hA)return;let f=null;if(!i&&a()<t.tower*u){let e=Tj(fM,a)*Z,t={minX:r.minX+e,minZ:r.minZ+e,maxX:r.maxX-e,maxZ:r.maxZ-e},n=Tj(dM,a)*hA;if(t.maxX-t.minX>=wA&&t.maxZ-t.minZ>=wA){let e=wj(Math.min(d+n,this.rules.roofLimit(t),l));e-d>=pM*hA&&(f={rect:t,top:e})}}let p=mj[Ej(t.patterns,a)],m=p===`sheet`&&s<sj?`comb`:p,h=a()<.75?t.tints:bj[Math.floor(a()*bj.length)],g=m===`sheet`?yj:h[Math.floor(a()*h.length)],_=(f?f.top:d)-o,v=Math.max(r.maxX-r.minX,r.maxZ-r.minZ),y=Math.exp(-((s*u6.fogDensity)**2)),b=v*Math.max(0,_+pj)/(s*s+1)*y*(.6+.8*a());this.buildings.push({rect:r,top:d,tower:f,pattern:m,tint:g,distance:s,limit:c,low:i,presence:b})}lowRoofHeight(){let e=Ej(rj.map(([,,e],t)=>t===this.lastLowStep?0:e),this.rng);this.lastLowStep=e;let[t,n]=rj[e];return wj(this.rules.unreachableBelow)-Tj([t,n],this.rng)*hA}thin(){let e=this.rules.courseLevel,t=[],n=[],r=[];for(let i of this.buildings){let a=(i.tower?i.tower.top:i.top)-e;i.distance<cj?t.push(i):i.distance<lj?this.rng()<l1((a+uj)/dj,fj,1)&&n.push(i):a>=-60&&r.push(i)}t.sort((e,t)=>e.distance-t.distance),n.sort((e,t)=>t.presence-e.presence),r.sort((e,t)=>t.presence-e.presence);let i=[],a=0;for(let e of[...t,...n,...r]){let t=e.tower?2:1;a+t>886||(i.push(e),a+=t)}return i}compile(e){let{rect:t,top:n,tower:r,pattern:i,tint:a,distance:o}=e;this.addBox(t,this.foot,n,i,a,o),r&&this.addBox(r.rect,n,r.top,i,a,o)}addBox(e,t,n,r,i,a){this.boxes.push({box:{minX:e.minX,minY:t,minZ:e.minZ,maxX:e.maxX,maxY:n,maxZ:e.maxZ,pattern:r,tint:i,crown:hA,coping:`full`,roof:`rimmed`},distance:a})}raiseLandmarks(e){let t=this.rules.courseLevel,n=_M.length,r=this.rng(),i=Math.floor(this.rng()*xM.length),a=[],o=[];for(let s=0;s<n;s++){let c=_M[s],l=null,u=0;for(let e of this.buildings){let{rect:i,distance:o}=e;if(o<mM||o>hM||i.maxX-i.minX<bM||i.maxZ-i.minZ<bM)continue;let d=Math.atan2((i.minZ+i.maxZ)/2-this.centreZ,(i.minX+i.maxX)/2-this.centreX)/(2*Math.PI)-r;if(Math.floor((d-Math.floor(d))*n)!==s||a.some(e=>Math.hypot(e.rect.minX-i.minX,e.rect.minZ-i.minZ)<gM)||this.rules.openness(i)<1)continue;let f=Math.min(e.limit,t+ij+oj*(o-30))-t,p=Math.min(c,f);p<vM*c||(!l||p>u||p===u&&o<l.distance)&&(l=e,u=p)}if(!l)continue;a.push(l);let d=e.indexOf(l);d>=0&&e.splice(d,1);let f=xM[(i+s)%xM.length];this.composeLandmark(f,l,wj(t+u),o)}return o}composeLandmark(e,t,n,r){let i=wj(this.rules.courseLevel+yM),a=n-i,o=t.rect.maxX-t.rect.minX>=t.rect.maxZ-t.rect.minZ,s=(e,n,i,a)=>{let o=a===`sheet`?yj:t.tint;r.push({box:{minX:e.minX,minY:n,minZ:e.minZ,maxX:e.maxX,maxY:i,maxZ:e.maxZ,pattern:a,tint:o,crown:hA,coping:`full`,roof:`rimmed`},distance:t.distance})},c=(e,t,n)=>{let r=t*Z;return o?n?{...e,minZ:e.maxZ-r}:{...e,maxZ:e.minZ+r}:n?{...e,minX:e.maxX-r}:{...e,maxX:e.minX+r}};if(e===`tiers`){let e=SM(t.rect,30,30),r=wj(i+.55*a),o=wj(i+.82*a);s(e,this.foot,r,`comb`),s(CM(e,3),r,o,`comb`),s(CM(e,6),o,n,`comb`),this.raiseSpire(CM(e,6),n,t.limit)}else if(e===`slab`)s(SM(t.rect,40,40),this.foot,i,`grid`),s(SM(t.rect,o?36:14,o?14:36),i,n,`sheet`);else if(e===`twin`){let e=SM(t.rect,32,32);s(SM(t.rect,38,38),this.foot,i,`comb`),s(c(e,12,!1),i,n,`comb`),s(c(e,12,!0),i,n-5*hA,`comb`)}else if(e===`needle`){let e=SM(t.rect,12,12);s(SM(t.rect,30,30),this.foot,i,`grid`),s(e,i,n-2*hA,`comb`),s(CM(e,2),n-2*hA,n,`blank`),this.raiseSpire(CM(e,2),n,t.limit)}else if(e===`stair`){let e=Sj(SM(t.rect,o?36:14,o?14:36)),n=Math.floor((o?e.x1-e.x0:e.z1-e.z0)/3);[1,.8,.58].forEach((t,r)=>{let c=o?{...e,x0:e.x0+n*r,x1:e.x0+n*(r+1)}:{...e,z0:e.z0+n*r,z1:e.z0+n*(r+1)};s(xj(c),this.foot,wj(i+t*a),`comb`)})}else{let e=SM(t.rect,38,38),r=c(e,14,!1),l=o?{...e,minZ:r.maxZ}:{...e,minX:r.maxX},u=o?{...l,maxX:l.minX+14*Z}:{...l,maxZ:l.minZ+14*Z};s(r,this.foot,n,`grid`),s(u,this.foot,wj(i+.5*a),`grid`)}}raiseSpire(e,t,n){if(t+dN>n)return;let r=(e.minX+e.maxX)/2,i=(e.minZ+e.maxZ)/2,a=t+pN*dN;for(let[e,n,o]of[[t,a,fN],[a,t+dN,uN]]){let t=o/2;this.furniture.push({kind:`mast`,minX:r-t,minY:e,minZ:i-t,maxX:r+t,maxY:n,maxZ:i+t})}}furnish(e){let t=this.rng,n=e.filter(e=>e.distance<wM&&!e.tower&&e.top<this.rules.highestEye);n.sort((e,t)=>e.distance-t.distance);let r=0;for(let e of n){let{rect:n,top:i}=e,a=Math.min(e.limit,e.low?this.rules.unreachableBelow:1/0)-i,o=n.maxX-n.minX,s=n.maxZ-n.minZ;if(Math.min(o,s)<EM)continue;let c=Math.round((n.minX+n.maxX)/2/Z)*Z,l=Math.round((n.minZ+n.maxZ)/2/Z)*Z,u=n.minX+eN,d=n.maxX-eN,f=n.minZ+eN,p=n.maxZ-eN,m=Z/2,h=[{minX:u,minZ:f,maxX:c-m,maxZ:l-m},{minX:c+m,minZ:f,maxX:d,maxZ:l-m},{minX:u,minZ:l+m,maxX:c-m,maxZ:p},{minX:c+m,minZ:l+m,maxX:d,maxZ:p}];for(let e=h.length-1;e>0;e--){let n=Math.floor(t()*(e+1));[h[e],h[n]]=[h[n],h[e]]}if(r<vA&&a>=hA&&Math.min(o,s)>=TM){let n=t()<.5,a=this.placeIn(h[0],tN[+!!n],tN[+!n],Z);a&&(this.boxes.push({box:{minX:a.minX,minY:i,minZ:a.minZ,maxX:a.maxX,maxY:i+hA,maxZ:a.maxZ,pattern:`blank`,tint:e.tint,crown:0,coping:`line`,roof:`cap`},distance:e.distance}),r++)}if(a>=nN[1]&&t()<.8){let e=h[1],n=e.maxX-e.minX>=e.maxZ-e.minZ,r=n?e.maxX-e.minX:e.maxZ-e.minZ,a=Math.min(1+Math.floor(t()*3),Math.floor((r+rN)/(nN[0]+rN))),o=a*nN[0]+(a-1)*rN,s=a>0?this.placeIn(e,n?o:nN[2],n?nN[2]:o,cN):null;for(let e=0;s&&e<a;e++){let t=e*(nN[0]+rN);this.furniture.push({kind:`unit`,minX:n?s.minX+t:s.minX,minY:i,minZ:n?s.minZ:s.minZ+t,maxX:n?s.minX+t+nN[0]:s.maxX,maxY:i+nN[1],maxZ:n?s.maxZ:s.minZ+t+nN[0]})}}let g=t();if(g<.3){let e=t()<.5?Z:1.25*Z,n=G(iN[0],iN[1],t()),r=a>=n?this.placeIn(h[2],2*e,2*e,cN):null;r&&this.furniture.push({kind:`tank`,minX:r.minX,minY:i,minZ:r.minZ,maxX:r.maxX,maxY:i+n,maxZ:r.maxZ})}else if(g<.6&&a>=.8999999999999999){let e=h[2],n=e.maxX-e.minX>=e.maxZ-e.minZ,r=Math.floor((n?e.maxX-e.minX:e.maxZ-e.minZ)*(.6+.4*t())/Z)*Z,a=r>=3*Z?this.placeIn(e,n?r:aN,n?aN:r,cN):null;a&&this.furniture.push({kind:`duct`,minX:a.minX,minY:i+oN,minZ:a.minZ,maxX:a.maxX,maxY:i+oN+aN,maxZ:a.maxZ})}let _=G(lN[0],lN[1],t());if(t()<.14&&a>=_){let e=this.placeIn(h[3],sN,sN,cN);e&&this.furniture.push({kind:`mast`,minX:e.minX,minY:i,minZ:e.minZ,maxX:e.maxX,maxY:i+_,maxZ:e.maxZ})}}}placeIn(e,t,n,r){let i=1e-9,a=Math.ceil(e.minX/r-i),o=Math.ceil(e.minZ/r-i),s=Math.floor((e.maxX-t)/r+i)-a,c=Math.floor((e.maxZ-n)/r+i)-o;if(s<0||c<0)return null;let l=(a+Math.floor(this.rng()*(s+1)))*r,u=(o+Math.floor(this.rng()*(c+1)))*r;return{minX:l,minZ:u,maxX:l+t,maxZ:u+n}}};function hN(e){return new mN(e).plan()}function gN(e,t,n){return`vec3(${e.toFixed(6)}, ${t.toFixed(6)}, ${n.toFixed(6)})`}function _N(e){return[(e>>16&255)/255,(e>>8&255)/255,(e&255)/255]}function vN(e){let[t,n,r]=_N(e);return gN(t,n,r)}function yN(e){let t=new U(e);return gN(t.r,t.g,t.b)}var bN=[{elevation:0,color:J.haze},{elevation:4,color:J.skyNearHorizon},{elevation:12,color:J.skyLow},{elevation:30,color:J.skyMid},{elevation:90,color:J.skyZenith}];function xN(e,t){let n=e.length-1,r=Array(e.length).fill(0);for(let i=1;i<n;i++){let n=e[i]-e[i-1],a=e[i+1]-e[i],o=(t[i]-t[i-1])/n,s=(t[i+1]-t[i])/a;o*s>0&&(r[i]=3*(n+a)/((2*a+n)/o+(a+2*n)/s))}return r}var SN=function(){let e=bN.map(e=>Math.sin(e.elevation*o1)),t=bN.map(e=>_N(e.color)),n=[0,1,2].map(n=>xN(e,t.map(e=>e[n]))),r=[],i=[];for(let a=0;a<bN.length;a++){let[o,s,c]=t[a];if(r.push(`const float LOOK_SKY_Y${a} = ${e[a].toFixed(6)};`),r.push(`const vec3 LOOK_SKY_C${a} = ${gN(o,s,c)};`),r.push(`const vec3 LOOK_SKY_M${a} = ${gN(n[0][a],n[1][a],n[2][a])};`),a===0)continue;let l=a-1,u=a<bN.length-1?`if ( y < LOOK_SKY_Y${a} ) `:``;i.push(`  ${u}return lookSkySegment( LOOK_SKY_C${l}, LOOK_SKY_C${a}, LOOK_SKY_M${l}, LOOK_SKY_M${a}, LOOK_SKY_Y${l}, LOOK_SKY_Y${a}, y );`)}return`
${r.join(`
`)}

vec3 lookSkySegment( vec3 c0, vec3 c1, vec3 m0, vec3 m1, float y0, float y1, float y ) {
  float h = y1 - y0;
  float t = ( y - y0 ) / h;
  float t2 = t * t;
  float t3 = t2 * t;
  return ( 2.0 * t3 - 3.0 * t2 + 1.0 ) * c0 + ( t3 - 2.0 * t2 + t ) * h * m0
       + ( 3.0 * t2 - 2.0 * t3 ) * c1 + ( t3 - t2 ) * h * m1;
}

// Display colour of the clear sky where the sine of the elevation is y (the y of a unit
// direction). At the horizon and everywhere below it this is exactly the haze colour.
vec3 lookSkyGradient( float y ) {
  if ( y <= 0.0 ) return LOOK_SKY_C0;
  y = min( y, 1.0 );
${i.join(`
`)}
}
`}(),CN=1.2*o1;function wN(){let e=new V(0,0,-1),t=function(e,t,n){let r=e*o1,i=t*o1;return n.set(Math.sin(r)*Math.cos(i),Math.sin(i),-Math.cos(r)*Math.cos(i))}(90,64,new V);return{normal:new V().crossVectors(e,t).normalize(),origin:e,tangent:t}}function TN(e,t,n){let r=new V().addScaledVector(e.origin,Math.cos(t)).addScaledVector(e.tangent,Math.sin(t)),i=new V().addScaledVector(e.origin,-Math.sin(t)).addScaledVector(e.tangent,Math.cos(t)),a=new V().addScaledVector(i,Math.cos(n*o1)).addScaledVector(e.normal,Math.sin(n*o1));return{normal:new V().crossVectors(r,a).normalize(),origin:r,tangent:a}}var EN=`
varying vec3 vSkyRay;

void main() {
  // One triangle that covers the screen. The view ray through each corner is rebuilt from the
  // projection and turned into world space, so the sky needs no geometry of its own and cannot
  // be clipped by the far plane.
  vec3 ray = vec3( position.x / projectionMatrix[ 0 ][ 0 ], position.y / projectionMatrix[ 1 ][ 1 ], - 1.0 );
  vSkyRay = ( vec4( ray, 0.0 ) * viewMatrix ).xyz;
  gl_Position = vec4( position.xy, 1.0, 1.0 );
}
`,eP=`
uniform vec3 uSun;
uniform vec3 uCrispNormal;
uniform vec3 uCrispOrigin;
uniform vec3 uCrispTangent;
uniform vec3 uOldNormal;
uniform vec3 uOldOrigin;
uniform vec3 uOldTangent;

varying vec3 vSkyRay;

const vec3 SKY_SUN_DISC = ${vN(J.sunDisc)};
const float SKY_SUN_RADIUS = ${CN.toFixed(6)};
const float SKY_TURN = 6.283185307;

${SN}

float skyHash( float n ) {
  return fract( sin( n * 91.3458 ) * 47453.5453 );
}

float skyHash2( vec2 p ) {
  vec3 q = fract( vec3( p.xyx ) * 0.1031 );
  q += dot( q, q.yzx + 33.33 );
  return fract( ( q.x + q.y ) * q.z );
}

float skyNoise( float x ) {
  float cell = floor( x );
  float f = x - cell;
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( skyHash( cell ), skyHash( cell + 1.0 ), f );
}

// Height (as the sine of the elevation) of a row of far-off buildings at the given bearing, in
// turns. Stepped like a skyline: a mass of roofs side by side at uneven heights, and standing
// out of it, in fewer than half of the cells, a tower of its own width and height.
float skylineHeight( float turn, float cells, float seed, float tallest ) {
  float mass = 0.16 + 0.26 * skyHash( floor( turn * cells * 3.0 ) * 0.73 + seed + 3.0 );
  float x = turn * cells;
  float cell = floor( x );
  float rise = skyHash( cell * 1.37 + seed );
  float width = 0.2 + 0.5 * skyHash( cell * 2.11 + seed + 7.0 );
  float tower = step( abs( x - cell - 0.5 ) * 2.0, width ) * step( 0.55, rise ) * ( 0.45 + 1.22 * ( rise - 0.55 ) );
  return tallest * max( mass, tower );
}

// How much of the pixel a skyline layer covers. Three taps across the pixel soften the vertical
// edges of the blocks; the tops are softened by the pixel's height.
float skylineCover( float turn, float y, vec2 pixel, float cells, float seed, float tallest ) {
  float cover = 0.0;
  for ( int i = - 1; i <= 1; i ++ ) {
    float h = skylineHeight( turn + float( i ) * pixel.x * 0.333, cells, seed, tallest );
    cover += 1.0 - smoothstep( h - pixel.y, h + pixel.y, y );
  }
  return cover * 0.333333;
}

// Opacity of a trail lying on the great circle with the given plane normal.
//   span    angles along the trail from its origin where it starts and where it has faded out
//   width   half width at those two ends, as the sine of the angle
//   soft    0 for a hard-edged line, 1 for a band blown out by the wind
// "along" returns the position along the trail, 0..1.
float skyTrail( vec3 dir, vec3 normal, vec3 origin, vec3 tangent, vec2 span, vec2 width, float soft, float pixel, out float along ) {
  float offset = abs( dot( dir, normal ) );
  float s = atan( dot( dir, tangent ), dot( dir, origin ) );
  along = clamp( ( s - span.x ) / ( span.y - span.x ), 0.0, 1.0 );
  // A trail keeps its real width, so it narrows as it recedes toward the horizon.
  float w = mix( width.x, width.y, along ) * mix( 0.3, 1.0, smoothstep( 0.0, 0.7, dir.y ) );
  // Thinner than a pixel, a hard line has to fade instead of breaking up.
  float hard = ( 1.0 - smoothstep( max( w - pixel, 0.0 ), w + pixel, offset ) ) * min( 1.0, w / pixel );
  float blown = exp( - offset * offset / ( w * w ) );
  float ends = smoothstep( span.x, span.x + mix( 0.05, 0.3, soft ), s ) * ( 1.0 - smoothstep( mix( span.x, span.y, 0.55 ), span.y, s ) );
  return mix( hard, blown, soft ) * ends * smoothstep( 0.015, 0.16, dir.y );
}

void main() {
  vec3 dir = normalize( vSkyRay );
  float pixel = max( length( fwidth( dir ) ), 1e-5 );
  vec3 color = lookSkyGradient( dir.y );

  // ---- two contrails
  if ( dir.y > 0.0 ) {
    float along;
    // The old one first, so the crisp one crosses over it. Its density wanders along its length.
    float old = skyTrail( dir, uOldNormal, uOldOrigin, uOldTangent, vec2( - 0.7, 0.75 ), vec2( 0.011, 0.024 ), 1.0, pixel, along );
    old *= 0.5 + 0.5 * skyNoise( along * 14.0 + 2.0 );
    color = mix( color, SKY_SUN_DISC, 0.3 * old );

    float crisp = skyTrail( dir, uCrispNormal, uCrispOrigin, uCrispTangent, vec2( 0.05, 2.05 ), vec2( 0.0016, 0.0052 ), 0.0, pixel, along );
    color = mix( color, SKY_SUN_DISC, crisp * mix( 0.9, 0.5, along ) );
  }

  // ---- the sun: a clean disc, a tight halo, and a broad faint glow of forward scatter
  float fromSun = length( dir - uSun );
  float disc = 1.0 - smoothstep( SKY_SUN_RADIUS - pixel, SKY_SUN_RADIUS + pixel, fromSun );
  float halo = 0.5 * exp( - max( fromSun - SKY_SUN_RADIUS, 0.0 ) * 30.0 );
  float glow = 0.24 * exp( - fromSun * 1.9 );
  color = mix( color, SKY_SUN_DISC, clamp( disc + halo + glow, 0.0, 1.0 ) );

  // ---- the city beyond the last geometry: two rows of silhouettes that dissolve at their feet
  if ( dir.y > - 0.004 && dir.y < 0.04 ) {
    float turn = atan( dir.x, - dir.z ) / SKY_TURN;
    float level = max( length( dir.xz ), 1e-3 );
    vec2 footprint = vec2( length( fwidth( dir.xz ) ) / ( SKY_TURN * level ), fwidth( dir.y ) );
    float dissolve = smoothstep( 0.0, 0.011, dir.y );
    float farRow = skylineCover( turn, dir.y, footprint, 420.0, 11.0, 0.013 );
    color = mix( color, LOOK_SKY_C0 * 0.97, farRow * dissolve );
    float nearRow = skylineCover( turn, dir.y, footprint, 190.0, 37.0, 0.024 );
    color = mix( color, LOOK_SKY_C0 * 0.94, nearRow * dissolve );
  }

  // Half a code value of noise keeps the long gradient from banding.
  color += ( skyHash2( gl_FragCoord.xy ) - 0.5 ) / 255.0;
  gl_FragColor = vec4( color, 1.0 );
}
`,tP=class{mesh;constructor(e){let t=new yo;t.setAttribute(`position`,new to(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));let n=wN(),r=TN(n,.92,35),i=new ul({name:`sky`,vertexShader:EN,fragmentShader:eP,uniforms:{uSun:{value:e.clone().normalize()},uCrispNormal:{value:n.normal},uCrispOrigin:{value:n.origin},uCrispTangent:{value:n.tangent},uOldNormal:{value:r.normal},uOldOrigin:{value:r.origin},uOldTangent:{value:r.tangent}},depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1});this.mesh=new Ts(t,i),this.mesh.name=`sky`,this.mesh.frustumCulled=!1,this.mesh.castShadow=!1,this.mesh.receiveShadow=!1,this.mesh.renderOrder=-1e6,this.mesh.matrixAutoUpdate=!1}setSunDirection(e){this.mesh.material.uniforms.uSun.value.copy(e).normalize()}dispose(){this.mesh.removeFromParent(),this.mesh.geometry.dispose(),this.mesh.material.dispose()}},nP=`'Bahnschrift', 'DIN Alternate', 'DIN Condensed', 'Roboto Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, system-ui, sans-serif`,rP=.07,iP=.58,aP=.16,oP=192,sP=2048;function cP(e,n={}){let r=e.toUpperCase(),i=n.weight??700,a=n.tracking??.06,o=document.createElement(`canvas`),s=o.getContext(`2d`);if(!s)throw Error(`Textures: 2D canvas is not available`);let c=256,l=()=>{s.font=`${i} ${c}px ${nP}`,s.letterSpacing=`0px`;let e=s.measureText(`H`).actualBoundingBoxAscent;return s.letterSpacing=`${(a*e).toFixed(2)}px`,{cap:e,advance:Math.max(1,s.measureText(r).width-a*e)}},u=l();c*=oP/u.cap,u=l();let d=sP-2*aP*u.cap;u.advance>d&&(c*=d/u.advance,u=l());let f=u.cap,p=Math.ceil(aP*f);o.width=Math.ceil(u.advance)+2*p,o.height=Math.ceil(f)+2*p,s.fillStyle=`black`,s.fillRect(0,0,o.width,o.height),s.font=`${i} ${c}px ${nP}`,s.letterSpacing=`${(a*f).toFixed(2)}px`,s.textBaseline=`alphabetic`,s.textAlign=`left`,s.fillStyle=`white`;let m=p+Math.ceil(f);if(s.fillText(r,p,m),n.skip??!0){let e=Math.max(2,Math.round(rP*f));s.fillStyle=`black`,s.fillRect(0,Math.round(m-iP*f-e/2),o.width,e)}let h=new vc(o);return h.name=`label:${r}`,h.colorSpace=``,h.anisotropy=8,h.wrapS=t,h.wrapT=t,{texture:h,width:o.width/f,height:o.height/f}}function lP(e=64){let n=new Uint8Array(e*e);for(let t=0;t<e;t++)for(let r=0;r<e;r++){let i=Math.min(r+.5,e-r-.5)/(e/2),a=Math.min(t+.5,e-t-.5)/(e/2),o=uP(i)*uP(a);n[t*e+r]=Math.round(o*255)}let r=new tc(n,e,e,D,l);return r.name=`contact-shadow`,r.magFilter=o,r.minFilter=c,r.generateMipmaps=!0,r.wrapS=t,r.wrapT=t,r.needsUpdate=!0,r}function uP(e){return e*e*(3-2*e)}var dP=u6.module,fP=u6.storey;function pP(e){return Number.isInteger(e)?`${e}.0`:`${e}`}var mP={comb:0,grid:1,sheet:2,blank:3},hP={none:0,line:1,full:2},gP={deck:0,rimmed:1,cap:2},_P=1e4,vP=new U(1,1,1),yP=`
varying vec3 vLookWorld;
#ifdef LOOK_FACADE
  attribute vec4 facadeEdge;
  attribute vec4 facadeStyle;
  attribute vec3 facadeTint;
  varying vec4 vLookEdge;
  flat varying vec4 vLookStyle;
  flat varying vec3 vLookTint;
#endif
`,bP=`
vec4 lookWorld = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  lookWorld = batchingMatrix * lookWorld;
#endif
#ifdef USE_INSTANCING
  lookWorld = instanceMatrix * lookWorld;
#endif
vLookWorld = ( modelMatrix * lookWorld ).xyz;
#ifdef LOOK_FACADE
  // Edge distances are authored in the box's own units. Scaling them by the box's world size
  // lets one unit box serve every instanced tower, and leaves merged world-space boxes alone.
  mat4 lookBox = modelMatrix;
  #ifdef USE_INSTANCING
    lookBox = modelMatrix * instanceMatrix;
  #endif
  vec3 lookSize = vec3( length( lookBox[ 0 ].xyz ), length( lookBox[ 1 ].xyz ), length( lookBox[ 2 ].xyz ) );
  float lookAcross = abs( normal.x ) > 0.5 ? lookSize.z : lookSize.x;
  vLookEdge = abs( normal.y ) > 0.5
    ? facadeEdge * vec4( lookSize.x, lookSize.x, lookSize.z, lookSize.z )
    : facadeEdge * vec4( lookAcross, lookAcross, lookSize.y, lookSize.y );
  vLookStyle = facadeStyle;
  vLookTint = facadeTint;
#endif
`,xP=`
varying vec3 vLookWorld;
uniform vec3 uLookSun;
uniform vec2 uLookHaze;
uniform vec2 uLookShadowFade;
uniform vec4 uLookShadowMap;
uniform vec4 uLookShadowCorner;

const vec3 LOOK_SUN_DISC_D = ${vN(J.sunDisc)};
const vec3 LOOK_RECESS_D = ${vN(J.recess)};
const vec3 LOOK_INK_D = ${vN(J.ink)};

// World-space normal of the surface as it is shaded, set at the start of shading.
vec3 gLookNormal = vec3( 0.0, 1.0, 0.0 );
// World-space normal of the flat face being drawn (round things are shaded smooth, but drawn
// in flat faces, and it is the flat face that is in the shadow map).
vec3 gLookFace = vec3( 0.0, 1.0, 0.0 );
// Share of sunlight reaching this fragment, written by the shadow lookup.
float gLookSunVisibility = 1.0;

#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0

  #if defined( SHADOWMAP_TYPE_PCF )

    // A face this close to edge-on to the sun is treated as if it were this much turned to it.
    const float LOOK_SHADOW_GRAZING = 0.05;
    // The map is trusted to this fraction of a texel along the slope of a face.
    const float LOOK_SHADOW_ROUNDING = 1.0 / 32.0;

    // The sun's shadow, in place of three's own lookup. The map holds whatever is nearest the
    // sun in each texel, and for a sunlit surface that is the surface itself: it is tested
    // against its own picture. An ordinary lookup has to push the test back by enough to cover
    // the tilt of the surface across the filter, and that is what makes shadows come loose from
    // their casters and lets light in at the foot of walls. This one knows the plane of the
    // face it is shading, so for every texel it compares the map with the depth of THAT PLANE
    // at THAT TEXEL, which is exact. What it still allows for:
    //  - rounding in the map, which grows with the slope of the face to the sun;
    //  - inside corners. There the plane runs on underneath the surface it meets (the deck goes
    //    on under a wall that stands on it), and that surface would count as a caster and draw
    //    a dark line along the foot of every sunlit wall. No such surface can stand nearer the
    //    sun than a level or an upright plane through the very point being shaded, so a texel
    //    only counts as shadowed by something nearer than those planes too.
    // The texels round the point are weighted with a B-spline, which gives one smooth edge
    // with no noise in it: nine texels under a quadratic one, or sixteen under a cubic one for
    // a softer edge (LOOK_SHADOW_WIDE). Toward the edge of the map the shadow fades out,
    // because the map follows the viewer and shadows would otherwise pop at its border.
    float lookSunShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      vec3 at = shadowCoord.xyz / shadowCoord.w;
      vec2 fromCentre = abs( at.xy - 0.5 ) * 2.0;
      float toEdge = max( fromCentre.x, fromCentre.y );
      float lit = 1.0;
      if ( toEdge < 1.0 && at.z <= 1.0 ) {
        float facing = dot( gLookFace, uLookSun );
        // A face turned from the sun is in its own shadow.
        lit = 0.0;
        if ( facing > 0.0 ) {
          // Depth of the plane per unit of shadow-map uv. The map is laid out on the ground,
          // u east and v north (see Environment), which is what this relies on.
          vec2 slope = uLookShadowMap.xy + vec2( gLookFace.x, - gLookFace.z ) * uLookShadowMap.zw / max( facing, LOOK_SHADOW_GRAZING );
          float slack = shadowBias - LOOK_SHADOW_ROUNDING * ( abs( slope.x ) + abs( slope.y ) ) / shadowMapSize.x;
          // In texels, with texel centres on the whole numbers.
          vec2 texel = at.xy * shadowMapSize - 0.5;
          #ifdef LOOK_SHADOW_WIDE
            vec2 first = floor( texel ) - 1.0;
            vec2 t = texel - first - 1.0;
            vec2 weights[ 4 ] = vec2[ 4 ](
              ( 1.0 - t ) * ( 1.0 - t ) * ( 1.0 - t ) / 6.0,
              ( 4.0 - 6.0 * t * t + 3.0 * t * t * t ) / 6.0,
              ( 1.0 + 3.0 * t + 3.0 * t * t - 3.0 * t * t * t ) / 6.0,
              t * t * t / 6.0 );
          #else
            vec2 first = floor( texel + 0.5 ) - 1.0;
            vec2 t = texel - first - 1.0;
            vec2 weights[ 3 ] = vec2[ 3 ]( 0.5 * ( 0.5 - t ) * ( 0.5 - t ), 0.75 - t * t, 0.5 * ( 0.5 + t ) * ( 0.5 + t ) );
          #endif
          for ( int j = 0; j < weights.length(); j ++ ) {
            for ( int i = 0; i < weights.length(); i ++ ) {
              // Sampled at the exact centre of a texel, the hardware compares that texel alone.
              vec2 uv = ( first + vec2( float( i ), float( j ) ) + 0.5 ) / shadowMapSize;
              vec2 away = uv - at.xy;
              // The nearest to the sun of: the face, and the three planes of an inside corner.
              float reach = min(
                min( dot( away, slope ), dot( away, uLookShadowMap.xy ) ),
                min( dot( away, uLookShadowCorner.xy ), dot( away, uLookShadowCorner.zw ) ) );
              lit += weights[ i ].x * weights[ j ].y * texture( shadowMap, vec3( uv, at.z + reach + slack ) );
            }
          }
        }
        lit = mix( lit, 1.0, smoothstep( uLookShadowFade.x, uLookShadowFade.y, toEdge ) );
      }
      lit = mix( 1.0, lit, shadowIntensity );
      gLookSunVisibility = lit;
      return lit;
    }

  #else

    // The lookup above is written for the PCF shadow map, which is what RenderPipeline sets.
    // Under any other type the materials still compile, with three's own lookup.
    #define lookSunShadow getShadow

  #endif

#endif

// How every surface of this world takes the fill light.
//  - Each compass side takes it a little differently: north and west faces a touch more, south
//    and east faces a touch less. Lit by an even sky alone, the two shaded sides of a block
//    would be exactly the same tone and the corner between them would vanish.
//  - Route magenta takes it without its blue cast (all three channels levelled to the weakest),
//    because a blue fill would drag magenta toward violet in the shade.
const float LOOK_FILL_TURN = 0.06;

void RE_IndirectDiffuse_Look( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  vec3 fill = irradiance * ( 1.0 - LOOK_FILL_TURN * ( gLookNormal.x + gLookNormal.z ) );
  #ifdef LOOK_SIGNAL
    fill = vec3( min( fill.r, min( fill.g, fill.b ) ) );
  #endif
  reflectedLight.indirectDiffuse += fill * BRDF_Lambert( material.diffuseColor );
}
#undef RE_IndirectDiffuse
#define RE_IndirectDiffuse RE_IndirectDiffuse_Look

float lookHash( vec2 p ) {
  vec3 q = fract( vec3( p.xyx ) * 0.1031 );
  q += dot( q, q.yzx + 33.33 );
  return fract( ( q.x + q.y ) * q.z );
}

// The filters below take w, the width of the pixel's footprint along the pattern (from fwidth),
// and return how much of that footprint the shape covers. Patterns built from them are sharp
// up close and settle to their mean tone far away instead of shimmering.

// A step from 0 to 1 at the edge.
float lookStep( float x, float edge, float w ) {
  return clamp( ( x - edge ) / w + 0.5, 0.0, 1.0 );
}

// The band a..b.
float lookBand( float x, float a, float b, float w ) {
  return clamp( ( min( x + 0.5 * w, b ) - max( x - 0.5 * w, a ) ) / w, 0.0, 1.0 );
}

// The band a..b repeated every period (0 <= a < b <= period).
float lookPulse( float x, float w, float period, float a, float b ) {
  float lo = x - 0.5 * w;
  lo -= floor( lo / period ) * period;
  float hi = lo + w;
  float cells = floor( hi / period );
  float filled = cells * ( b - a ) + clamp( hi - cells * period - a, 0.0, b - a ) - clamp( lo - a, 0.0, b - a );
  return filled / w;
}

// 0 while a pattern of this period is well resolved, 1 from the point where one period is two
// pixels wide, the finest stripe a pixel grid can hold. A box filter alone leaves ripples near
// that limit, which show up as moire; mixing toward the pattern's mean tone with this removes them.
float lookCalm( float w, float period ) {
  return smoothstep( 0.25, 0.5, w / period );
}
`,SP=`
// The print layer: display colours that must appear on screen as authored. Dark and saturated
// tones would be crushed toward black by the tone mapper, so they are composited after it.
// rgb is premultiplied by the coverage in a.
vec4 gLookPrint = vec4( 0.0 );
// x: share of the printed area the sun can reach; y: how much it responds to light at all
// (1 matte, 0 self-coloured like a mirror). Both premultiplied by coverage.
vec2 gLookPrintLight = vec2( 0.0 );
float gLookGlint = 0.0;

// Printed surfaces in shade keep this share of their colour.
const float LOOK_PRINT_SHADE = 0.74;

void lookPrintOver( vec3 color, float coverage, float sunShare, float response ) {
  gLookPrint = vec4( color * coverage, coverage ) + gLookPrint * ( 1.0 - coverage );
  gLookPrintLight = vec2( sunShare, response ) * coverage + gLookPrintLight * ( 1.0 - coverage );
}
`,CP=`
const vec3 LOOK_DECK = ${yN(J.deck)};
const vec3 LOOK_DECK_MARK = ${yN(J.deckMark)};
const vec3 LOOK_BONE_LIGHT = ${yN(J.boneLight)};
const float LOOK_PAVER = ${pP(2*dP)};
const float LOOK_PAVER_JOINT = 0.03;
const float LOOK_CROSS_GRID = ${pP(8*dP)};
const float LOOK_CROSS_ARM = 0.9;
const float LOOK_CROSS_STROKE = 0.06;

// Albedo of a roof deck at world position p (x, z); w is fwidth( p ). Pavers of slightly
// uneven value, their joints, and a registration cross at every fourth joint crossing: all
// tone on tone, all on the world grid so every deck lines up with every other.
vec3 lookDeckAlbedo( vec2 p, vec2 w ) {
  float fine = lookCalm( max( w.x, w.y ), LOOK_PAVER );
  vec3 albedo = LOOK_DECK * ( 1.0 + ( lookHash( floor( p / LOOK_PAVER ) ) - 0.5 ) * 0.04 * ( 1.0 - fine ) );
  float joint = max(
    lookPulse( p.x + 0.5 * LOOK_PAVER_JOINT, w.x, LOOK_PAVER, 0.0, LOOK_PAVER_JOINT ),
    lookPulse( p.y + 0.5 * LOOK_PAVER_JOINT, w.y, LOOK_PAVER, 0.0, LOOK_PAVER_JOINT ) );
  vec2 q = p - LOOK_CROSS_GRID * floor( p / LOOK_CROSS_GRID + 0.5 );
  float cross = max(
    lookBand( q.x, - 0.5 * LOOK_CROSS_STROKE, 0.5 * LOOK_CROSS_STROKE, w.x ) * lookBand( q.y, - LOOK_CROSS_ARM, LOOK_CROSS_ARM, w.y ),
    lookBand( q.y, - 0.5 * LOOK_CROSS_STROKE, 0.5 * LOOK_CROSS_STROKE, w.y ) * lookBand( q.x, - LOOK_CROSS_ARM, LOOK_CROSS_ARM, w.x ) );
  return mix( albedo, LOOK_DECK_MARK, max( joint, cross ) );
}
`,wP=`
${SN}

const vec3 LOOK_GLASS_BODY_D = ${vN(J.glassBody)};
const vec3 LOOK_GLASS_TINT_D = ${vN(J.glassTint)};
const float LOOK_MODULE = ${pP(dP)};
const float LOOK_STOREY = ${pP(fP)};
const float LOOK_MULLION = 0.06;
// Greatest tilt of a pane out of the plane of its wall: 1.5 degrees.
const float LOOK_PANE_TILT = 0.0262;
// How much of the light response of a matte surface glass shows (it is mostly mirror).
const float LOOK_GLASS_RESPONSE = 0.3;

// What a mirror sees in direction r: the sky above the horizon, and below it the bright haze
// broken into darker blocks, which is all that can be seen of the city down there.
vec3 lookSkyMirror( vec3 r ) {
  vec3 color = lookSkyGradient( r.y );
  if ( r.y < 0.0 ) {
    float bearing = atan( r.z, r.x ) * 7.0;
    float column = floor( bearing );
    vec2 cell = vec2( bearing, - r.y * 9.0 + lookHash( vec2( column, 3.0 ) ) );
    vec2 inCell = fract( cell );
    // Soft-edged blocks: hard ones would crawl along their borders as the view moves.
    float body = smoothstep( 0.0, 0.12, inCell.x ) * smoothstep( 1.0, 0.88, inCell.x ) * smoothstep( 0.0, 0.12, inCell.y ) * smoothstep( 1.0, 0.88, inCell.y );
    float dark = lookHash( floor( cell ) + 17.0 ) * body * smoothstep( 0.0, 0.1, - r.y );
    color *= 1.0 - 0.3 * dark;
  }
  return color;
}

// Display colour of mirror glass. n is the world normal of the wall, t a unit tangent of it,
// pane the index of the pane (each one is tilted a little differently), detail fades that tilt
// out once panes are too small to resolve. glint returns the strength of the sun's reflection.
vec3 lookGlass( vec3 n, vec3 t, vec2 pane, float seed, float detail, out float glint ) {
  vec3 toEye = normalize( cameraPosition - vLookWorld );
  vec2 tilt = ( vec2( lookHash( pane + seed * 91.7 ), lookHash( pane.yx + 17.3 + seed * 45.1 ) ) - 0.5 ) * 2.0 * LOOK_PANE_TILT * detail;
  vec3 paneNormal = normalize( n + t * tilt.x + cross( n, t ) * tilt.y );
  vec3 r = reflect( - toEye, paneNormal );
  float grazing = pow( 1.0 - clamp( dot( paneNormal, toEye ), 0.0, 1.0 ), 5.0 );
  float fresnel = 0.35 + 0.65 * grazing;
  vec3 tint = mix( LOOK_GLASS_TINT_D, vec3( 1.0 ), grazing );
  glint = pow( max( dot( r, uLookSun ), 0.0 ), 600.0 );
  return mix( LOOK_GLASS_BODY_D, lookSkyMirror( r ) * tint, fresnel );
}
`,TP=`
varying vec4 vLookEdge;
flat varying vec4 vLookStyle;
flat varying vec3 vLookTint;

const vec3 LOOK_BONE = ${yN(J.bone)};
const vec3 LOOK_BLIND_D = mix( ${vN(J.recess)}, ${vN(J.wallMark)}, 0.62 );
// Half of a 0.66 m fin: window slots are 0.54 m wide and centred on the bay lines.
const float LOOK_FIN_HALF = 0.33;
// How far window slots and coffers sit behind the wall face; sets the painted reveal shadows.
const float LOOK_SLOT_DEPTH = 0.2;
const float LOOK_COFFER_DEPTH = 0.3;
// Half of a 0.48 m coffer frame.
const float LOOK_FRAME_HALF = 0.24;
const float LOOK_TICK = 0.08;
const float LOOK_SPANDREL = 0.72;
const float LOOK_PANEL_WIDE = ${pP(2*dP)};
const float LOOK_PANEL_HIGH = ${pP(dP)};
const float LOOK_PANEL_JOINT = 0.015;
const float LOOK_CAP = 0.12;
const float LOOK_GAP = 0.3;
const float LOOK_GAP_LINE = 0.06;
const float LOOK_RIM = 0.3;
const float LOOK_BASE_BAND = 0.5;
`,EP=`
gLookNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
gLookFace = transformNormalByInverseViewMatrix( normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ), viewMatrix );
vec3 lookNormal = gLookNormal;

#ifdef LOOK_SURFACE_DECK
{
  vec2 deckW = max( fwidth( vLookWorld.xz ), vec2( 1e-4 ) );
  if ( lookNormal.y > 0.5 ) {
    diffuseColor.rgb = lookDeckAlbedo( vLookWorld.xz, deckW );
  } else if ( lookNormal.y < - 0.5 ) {
    // The underside of a slab: dark, and never reached by the sun.
    lookPrintOver( LOOK_RECESS_D, 1.0, 0.0, 1.0 );
  } else {
    diffuseColor.rgb = LOOK_BONE_LIGHT;
  }
}
#endif

#ifdef LOOK_SURFACE_RECESS
  lookPrintOver( LOOK_RECESS_D, 1.0, 1.0, 1.0 );
#endif

#ifdef LOOK_SURFACE_LOUVRE
{
  // Blades on the walls of a unit: a dark gap under every blade.
  float bladeW = max( fwidth( vLookWorld.y ), 1e-4 );
  if ( abs( lookNormal.y ) < 0.5 ) {
    float fine = lookCalm( bladeW, 0.12 );
    float gap = mix( lookPulse( vLookWorld.y, bladeW, 0.12, 0.0, 0.045 ), 0.375, fine );
    lookPrintOver( LOOK_RECESS_D, gap, 0.0, 1.0 );
  }
}
#endif

#ifdef LOOK_SURFACE_GLASS
{
  // Panes on the world grid: 1.2 m wide and a storey high on walls, 1.2 m square on flat glass.
  vec3 glassW = max( fwidth( vLookWorld ), vec3( 1e-4 ) );
  bool flatGlass = abs( lookNormal.y ) > 0.5;
  bool faceX = abs( lookNormal.x ) > 0.5;
  vec3 tangent = flatGlass ? vec3( 1.0, 0.0, 0.0 ) : ( faceX ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ) );
  vec2 at = flatGlass ? vLookWorld.xz : vec2( faceX ? vLookWorld.z : vLookWorld.x, vLookWorld.y );
  vec2 atW = flatGlass ? glassW.xz : vec2( faceX ? glassW.z : glassW.x, glassW.y );
  vec2 paneSize = vec2( LOOK_MODULE, flatGlass ? LOOK_MODULE : LOOK_STOREY );
  float fine = max( lookCalm( atW.x, paneSize.x ), lookCalm( atW.y, paneSize.y ) );
  float glint;
  vec3 glass = lookGlass( lookNormal, tangent, floor( at / paneSize ), 0.0, 1.0 - fine, glint );
  lookPrintOver( glass, 1.0, 1.0, LOOK_GLASS_RESPONSE );
  float mullion = max(
    lookPulse( at.x + 0.5 * LOOK_MULLION, atW.x, paneSize.x, 0.0, LOOK_MULLION ),
    lookPulse( at.y + 0.5 * LOOK_MULLION, atW.y, paneSize.y, 0.0, LOOK_MULLION ) );
  lookPrintOver( LOOK_INK_D, mullion, 1.0, 0.0 );
  gLookGlint = glint * ( 1.0 - mullion );
}
#endif

#ifdef LOOK_SURFACE_FACADE
{
  float facadePattern = vLookStyle.x;
  float facadeSeed = vLookStyle.y;
  float crown = vLookStyle.z;
  float coping = mod( vLookStyle.w, 3.0 );
  float roof = floor( vLookStyle.w / 3.0 + 0.01 );
  // Every derivative is taken here, outside the branches below.
  vec4 edgeW = max( fwidth( vLookEdge ), vec4( 1e-4 ) );
  vec3 worldW = max( fwidth( vLookWorld ), vec3( 1e-4 ) );
  vec3 deck = lookDeckAlbedo( vLookWorld.xz, worldW.xz );

  if ( lookNormal.y > 0.5 ) {

    // ---- the roof
    vec3 top = LOOK_BONE_LIGHT * vLookTint;
    if ( roof < 1.5 ) {
      top = deck;
      if ( roof > 0.5 ) {
        // A painted parapet: a light rim, and inside it the dark line of its foot.
        float inset = min( min( vLookEdge.x, vLookEdge.y ), min( vLookEdge.z, vLookEdge.w ) );
        float insetW = max( max( edgeW.x, edgeW.y ), max( edgeW.z, edgeW.w ) );
        top = mix( top, top * 0.74, lookBand( inset, LOOK_RIM, LOOK_RIM + 0.14, insetW ) );
        top = mix( LOOK_BONE_LIGHT * vLookTint, top, lookStep( inset, LOOK_RIM, insetW ) );
      }
    }
    diffuseColor.rgb = top;

  } else if ( lookNormal.y < - 0.5 ) {

    diffuseColor.rgb = LOOK_BONE_LIGHT * vLookTint;

  } else {

    // ---- a wall. u runs along it from its left edge, v down from its top edge.
    float fromLeft = vLookEdge.x;
    float fromTop = vLookEdge.z;
    float faceWidth = vLookEdge.x + vLookEdge.y;
    float uW = edgeW.x;
    float vW = edgeW.z;
    bool faceX = abs( lookNormal.x ) > 0.5;
    // The sun as this wall sees it: across the wall (toward growing u), and square onto it.
    float sunAcross = faceX ? uLookSun.z : uLookSun.x;
    float sunOnto = max( dot( lookNormal, uLookSun ), 0.08 );
    // 0 inside the crown band, 1 on the shaft below it.
    float shaft = lookStep( fromTop, crown, vW );
    float v = fromTop - crown;
    vec3 wall = LOOK_BONE;

    if ( facadePattern < 0.5 ) {

      // COMB: unbroken window slots between fins, one per 1.2 m bay, none within 0.6 m of a corner.
      float bays = floor( faceWidth / LOOK_MODULE - 1.0 + 1e-3 );
      if ( bays > 0.5 ) {
        float u = fromLeft - 0.5 * ( faceWidth - bays * LOOK_MODULE );
        float inBays = lookBand( u, 0.0, bays * LOOK_MODULE, uW ) * shaft;
        float fine = lookCalm( uW, LOOK_MODULE );
        float slotWidth = LOOK_MODULE - 2.0 * LOOK_FIN_HALF;
        float slot = mix( lookPulse( u, uW, LOOK_MODULE, LOOK_FIN_HALF, LOOK_MODULE - LOOK_FIN_HALF ), slotWidth / LOOK_MODULE, fine ) * inBays;
        // The fin on the sunny side throws its shadow across part of the slot.
        float reveal = min( LOOK_SLOT_DEPTH * abs( sunAcross ) / sunOnto, slotWidth );
        float litFrom = LOOK_FIN_HALF + ( sunAcross < 0.0 ? reveal : 0.0 );
        float litTo = LOOK_MODULE - LOOK_FIN_HALF - ( sunAcross < 0.0 ? 0.0 : reveal );
        float lit = mix( lookPulse( u, uW, LOOK_MODULE, litFrom, litTo ), ( litTo - litFrom ) / LOOK_MODULE, fine ) * inBays;
        // One slot in nine has its blind down. Too far away to tell which, all are a ninth lighter.
        float cells = max( fine, lookCalm( vW, LOOK_STOREY ) );
        float blind = step( lookHash( vec2( floor( u / LOOK_MODULE ), floor( fromTop / LOOK_STOREY ) ) + facadeSeed * 61.0 ), 1.0 / 9.0 );
        lookPrintOver( mix( LOOK_RECESS_D, LOOK_BLIND_D, mix( blind, 1.0 / 9.0, cells ) ), slot, lit / max( slot, 1e-3 ), 1.0 );
        // A faint line at every floor.
        wall *= 1.0 - 0.06 * lookPulse( fromTop + 0.5 * LOOK_TICK, vW, LOOK_STOREY, 0.0, LOOK_TICK ) * shaft;
      }

    } else if ( facadePattern < 1.5 ) {

      // GRID: square coffers a storey wide, glass set back inside a bone frame.
      float bays = floor( faceWidth / LOOK_STOREY + 1e-3 );
      float u = fromLeft - 0.5 * ( faceWidth - bays * LOOK_STOREY );
      float inBays = lookBand( u, 0.0, bays * LOOK_STOREY, uW ) * shaft;
      float fineU = lookCalm( uW, LOOK_STOREY );
      float fineV = lookCalm( vW, LOOK_STOREY );
      float open = LOOK_STOREY - 2.0 * LOOK_FRAME_HALF;
      float glass = mix( lookPulse( u, uW, LOOK_STOREY, LOOK_FRAME_HALF, LOOK_STOREY - LOOK_FRAME_HALF ), open / LOOK_STOREY, fineU )
                  * mix( lookPulse( v, vW, LOOK_STOREY, LOOK_FRAME_HALF, LOOK_STOREY - LOOK_FRAME_HALF ), open / LOOK_STOREY, fineV ) * inBays;
      // The frame shades the glass from the side and from the head.
      float side = min( LOOK_COFFER_DEPTH * abs( sunAcross ) / sunOnto, open );
      float head = min( LOOK_COFFER_DEPTH * uLookSun.y / sunOnto, open );
      float litFrom = LOOK_FRAME_HALF + ( sunAcross < 0.0 ? side : 0.0 );
      float litTo = LOOK_STOREY - LOOK_FRAME_HALF - ( sunAcross < 0.0 ? 0.0 : side );
      float lit = mix( lookPulse( u, uW, LOOK_STOREY, litFrom, litTo ), ( litTo - litFrom ) / LOOK_STOREY, fineU )
                * mix( lookPulse( v, vW, LOOK_STOREY, LOOK_FRAME_HALF + head, LOOK_STOREY - LOOK_FRAME_HALF ), ( open - head ) / LOOK_STOREY, fineV ) * inBays;
      float cells = max( fineU, fineV );
      float pick = lookHash( vec2( floor( u / LOOK_STOREY ), floor( v / LOOK_STOREY ) ) + facadeSeed * 61.0 );
      vec3 pane = mix( LOOK_RECESS_D, LOOK_BLIND_D, mix( step( pick, 1.0 / 9.0 ), 1.0 / 9.0, cells ) );
      pane *= 1.0 + ( fract( pick * 7.0 ) - 0.5 ) * 0.1 * ( 1.0 - cells );
      lookPrintOver( pane, glass, lit / max( glass, 1e-3 ), 1.0 );

    } else if ( facadePattern < 2.5 ) {

      // SHEET: a curtain wall of mirror glass, a spandrel at every floor, thin mullions.
      float bays = max( floor( faceWidth / LOOK_MODULE + 1e-3 ), 1.0 );
      float u = fromLeft - 0.5 * ( faceWidth - bays * LOOK_MODULE );
      float fineU = lookCalm( uW, LOOK_MODULE );
      float fineV = lookCalm( vW, LOOK_STOREY );
      vec3 tangent = faceX ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
      float glint;
      vec3 glass = lookGlass( lookNormal, tangent, vec2( floor( u / LOOK_MODULE ), floor( v / LOOK_STOREY ) ), facadeSeed, 1.0 - max( fineU, fineV ), glint );
      lookPrintOver( glass * vLookTint, shaft, 1.0, LOOK_GLASS_RESPONSE );
      float spandrel = mix( lookPulse( v, vW, LOOK_STOREY, 0.0, LOOK_SPANDREL ), LOOK_SPANDREL / LOOK_STOREY, fineV ) * shaft;
      lookPrintOver( LOOK_GLASS_BODY_D * vLookTint, spandrel, 1.0, 1.0 );
      float mullion = mix( lookPulse( u + 0.5 * LOOK_MULLION, uW, LOOK_MODULE, 0.0, LOOK_MULLION ), LOOK_MULLION / LOOK_MODULE, fineU ) * shaft;
      lookPrintOver( LOOK_INK_D, mullion, 1.0, 0.0 );
      gLookGlint = glint * shaft * ( 1.0 - spandrel ) * ( 1.0 - mullion );

    } else {

      // BLANK: plain panels with fine joints, on the world grid so they meet the deck joints.
      float along = faceX ? vLookWorld.z : vLookWorld.x;
      float alongW = faceX ? worldW.z : worldW.x;
      float joint = max(
        lookPulse( along + 0.5 * LOOK_PANEL_JOINT, alongW, LOOK_PANEL_WIDE, 0.0, LOOK_PANEL_JOINT ),
        lookPulse( vLookWorld.y + 0.5 * LOOK_PANEL_JOINT, worldW.y, LOOK_PANEL_HIGH, 0.0, LOOK_PANEL_JOINT ) );
      wall *= 1.0 - 0.08 * joint * shaft;

    }

    // The crown: a blank Bone Light band. The coping: a light cap over a dark shadow gap.
    wall = mix( LOOK_BONE_LIGHT, wall, shaft );
    if ( coping > 0.5 ) {
      wall = mix( LOOK_BONE_LIGHT, wall, lookStep( fromTop, LOOK_CAP, vW ) );
      lookPrintOver( LOOK_RECESS_D, lookBand( fromTop, LOOK_CAP, LOOK_CAP + ( coping > 1.5 ? LOOK_GAP : LOOK_GAP_LINE ), vW ), 0.0, 1.0 );
    }

    // Cheap depth: a darker foot where the wall stands on a deck, and shafts that deepen a
    // little on their way down.
    float depth = ( 1.0 - 0.12 * ( 1.0 - lookStep( vLookEdge.w, LOOK_BASE_BAND, vW ) ) ) * ( 1.0 - 0.07 * smoothstep( 0.0, 54.0, fromTop ) );
    diffuseColor.rgb = wall * vLookTint * depth;
    gLookPrint.rgb *= depth;

  }
}
#endif
`,eF=`
#ifdef LOOK_PRINT
  if ( gLookPrint.a > 0.0 ) {
    vec2 printLight = gLookPrintLight / gLookPrint.a;
    float sunlit = gLookSunVisibility * smoothstep( 0.0, 0.2, dot( lookNormal, uLookSun ) ) * printLight.x;
    // The same turn of the fill by compass side as on lit surfaces, in display terms.
    float turn = 1.0 - 0.45 * LOOK_FILL_TURN * ( lookNormal.x + lookNormal.z );
    vec3 printed = gLookPrint.rgb * mix( 1.0, mix( LOOK_PRINT_SHADE * turn, 1.0, sunlit ), printLight.y );
    gl_FragColor.rgb = gl_FragColor.rgb * ( 1.0 - gLookPrint.a ) + printed;
    gl_FragColor.rgb = mix( gl_FragColor.rgb, LOOK_SUN_DISC_D, clamp( gLookGlint * gLookSunVisibility, 0.0, 1.0 ) );
  }
#endif
#ifdef USE_FOG
  // Distance fog by true distance (not view depth), so it does not shift when the view turns,
  // and height haze by depth below the course. Both lead to the same colour.
  float lookDistance = length( vLookWorld - cameraPosition );
  #ifdef FOG_EXP2
    float lookFog = 1.0 - exp( - fogDensity * fogDensity * lookDistance * lookDistance );
  #else
    float lookFog = smoothstep( fogNear, fogFar, lookDistance );
  #endif
  #ifdef LOOK_FOG_SHARE
    lookFog *= LOOK_FOG_SHARE;
  #endif
  float lookHaze = smoothstep( 0.0, 1.0, ( uLookHaze.x - vLookWorld.y ) * uLookHaze.y );
  gl_FragColor.rgb = mix( fogColor, gl_FragColor.rgb, ( 1.0 - lookFog ) * ( 1.0 - lookHaze ) );
#endif
`,tF=`
varying vec2 vContactUv;
varying vec3 vLookWorld;

void main() {
  vContactUv = uv;
  vec4 world = vec4( position, 1.0 );
  #ifdef USE_INSTANCING
    world = instanceMatrix * world;
  #endif
  world = modelMatrix * world;
  vLookWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,nF=`
uniform sampler2D uContact;
uniform vec2 uLookHaze;
uniform float fogDensity;

varying vec2 vContactUv;
varying vec3 vLookWorld;

// What full contact multiplies the surface by: toward Slate Teal, never toward grey.
const vec3 CONTACT_TINT = ${vN(J.recess)};
const float CONTACT_STRENGTH = 0.5;

void main() {
  float strength = texture2D( uContact, vContactUv ).r * CONTACT_STRENGTH;
  // The surface underneath is already fogged, so the decal has to thin out with it.
  float distance_ = length( vLookWorld - cameraPosition );
  strength *= exp( - fogDensity * fogDensity * distance_ * distance_ );
  strength *= 1.0 - smoothstep( 0.0, 1.0, ( uLookHaze.x - vLookWorld.y ) * uLookHaze.y );
  // Blended as destination * mix( 1, tint, strength ).
  gl_FragColor = vec4( CONTACT_TINT * strength, strength );
}
`,rF=15,iF=.2,aF=gd.lights_fragment_begin.replace(`getShadow( directionalShadowMap[ i ]`,`lookSunShadow( directionalShadowMap[ i ]`),oF={plain:[],deck:[SP,CP],facade:[SP,CP,wP,TP],glass:[SP,wP],louvre:[SP],recess:[SP]};function sF(e,t,n={}){let r=n.surface??`plain`,i=n.route,a={...e.defines};r!==`plain`&&(a[`LOOK_SURFACE_${r.toUpperCase()}`]=``,a.LOOK_PRINT=``),r===`facade`&&(a.LOOK_FACADE=``),i&&(a.LOOK_FOG_SHARE=pP(u6.signalFogFactor)),i===`signal`&&(a.LOOK_SIGNAL=``),e.defines=a,e.dithering=!0,e.shadowSide=2;let o=[xP,...oF[r]].join(`
`);e.onBeforeCompile=e=>{e.uniforms.uLookSun=t.uLookSun,e.uniforms.uLookHaze=t.uLookHaze,e.uniforms.uLookShadowFade=t.uLookShadowFade,e.uniforms.uLookShadowMap=t.uLookShadowMap,e.uniforms.uLookShadowCorner=t.uLookShadowCorner,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
${yP}`).replace(`#include <fog_vertex>`,`#include <fog_vertex>
${bP}`),e.fragmentShader=e.fragmentShader.replace(`#include <clipping_planes_pars_fragment>`,`#include <clipping_planes_pars_fragment>
${o}`).replace(`#include <lights_lambert_fragment>`,`${EP}
#include <lights_lambert_fragment>`).replace(`#include <lights_fragment_begin>`,aF).replace(`#include <fog_fragment>`,eF)},e.customProgramCacheKey=()=>`look`}function cF(e,t){let n={...e.defines};t?n.LOOK_SHADOW_WIDE=``:delete n.LOOK_SHADOW_WIDE,e.defines=n}var lF={polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-8},uF=class{deck;facade;glass;bone;boneLight;plant;plantLouvre;ink;recess;signal;routeWhite;signalPaint;routeWhitePaint;deckPaint;wallPaint;contactShadow;uniforms={uLookSun:{value:new V(u6.sunDirection.x,u6.sunDirection.y,u6.sunDirection.z).normalize()},uLookHaze:{value:new B(-15,1/(u6.hazeDepth-rF))},uLookShadowFade:{value:new B(.8,.98)},uLookShadowMap:{value:new ir},uLookShadowCorner:{value:new ir}};shadowAspect=new B;wideShadows=!1;materials=[];textures=[];geometries=[];matteByColor=new Map;paintByColor=new Map;labels=new Map;towerFields=[];towerTemplate=null;constructor(){this.deck=this.lambert({color:J.deck},{surface:`deck`}),this.facade=this.lambert({},{surface:`facade`}),this.glass=this.lambert({},{surface:`glass`}),this.bone=this.matte(J.bone),this.boneLight=this.matte(J.boneLight),this.plant=this.matte(J.plant),this.plantLouvre=this.lambert({color:J.plant},{surface:`louvre`}),this.ink=this.matte(J.ink),this.recess=this.lambert({color:J.recess,...lF},{surface:`recess`});let e=new U(J.signal).multiplyScalar(u6.signalEmissive),t=new U(J.routeWhite).multiplyScalar(u6.routeWhiteEmissive);this.signal=this.lambert({color:J.signal,emissive:e},{route:`signal`}),this.routeWhite=this.lambert({color:J.routeWhite,emissive:t},{route:`white`}),this.signalPaint=this.lambert({color:J.signal,emissive:e,...lF},{route:`signal`}),this.routeWhitePaint=this.lambert({color:J.routeWhite,emissive:t,...lF},{route:`white`}),this.deckPaint=this.paint(J.deckMark),this.wallPaint=this.paint(J.wallMark);let n=lP();this.textures.push(n),this.contactShadow=this.track(new ul({name:`contact-shadow`,vertexShader:tF,fragmentShader:nF,uniforms:{...sl.clone(W.fog),uContact:{value:n},uLookHaze:this.uniforms.uLookHaze},fog:!0,transparent:!0,depthWrite:!1,blending:5,blendSrc:208,blendDst:205,blendSrcAlpha:200,blendDstAlpha:201,...lF}))}setHazeTop(e){this.uniforms.uLookHaze.value.x=e-rF}setSunDirection(e){this.uniforms.uLookSun.value.set(e.x,e.y,e.z).normalize(),this.updateShadowMap()}setShadowMap(e){this.shadowAspect.set(e.spanEast/e.depth,e.spanNorth/e.depth),this.uniforms.uLookShadowFade.value.set(e.fadeStart,e.fadeEnd),this.updateShadowMap(),this.setShadowFilter(e.wide)}setShadowFilter(e){if(e!==this.wideShadows){this.wideShadows=e;for(let t of this.materials)t instanceof fl&&(cF(t,e),t.needsUpdate=!0)}}matte(e){let t=this.matteByColor.get(e);return t||(t=this.lambert({color:e}),this.matteByColor.set(e,t)),t}paint(e){let t=this.paintByColor.get(e);return t||(t=this.lambert({color:e,...lF}),this.paintByColor.set(e,t)),t}label(e,t={}){let n=t.tone??`routeWhite`,r=`${n}|${t.weight??``}|${t.tracking??``}|${t.skip??``}|${e}`,i=this.labels.get(r);if(!i){let{texture:a,width:o,height:s}=cP(e,t);this.textures.push(a);let c=n===`signal`?`signal`:n===`routeWhite`?`white`:void 0,l=dF[n],u=n===`signal`?u6.signalEmissive:n===`routeWhite`?u6.routeWhiteEmissive:0;i={material:this.lambert({color:l,emissive:new U(l).multiplyScalar(u),alphaMap:a,transparent:!0,depthWrite:!1,...lF},{route:c}),width:o,height:s},this.labels.set(r,i)}return i}createTowerField(e){this.towerTemplate||(this.towerTemplate=wF({minX:-.5,minY:-1,minZ:-.5,maxX:.5,maxY:0,maxZ:.5},null,!0,!1),this.geometries.push(this.towerTemplate));let t=new yo;t.setIndex(this.towerTemplate.index);for(let e of[`position`,`normal`,`facadeEdge`])t.setAttribute(e,this.towerTemplate.getAttribute(e));this.geometries.push(t);let n=new EF(t,this.facade,e);return this.towerFields.push(n),n}dispose(){for(let e of this.towerFields)e.mesh.dispose();for(let e of this.materials)e.dispose();for(let e of this.textures)e.dispose();for(let e of this.geometries)e.dispose();this.towerFields.length=0,this.materials.length=0,this.textures.length=0,this.geometries.length=0,this.matteByColor.clear(),this.paintByColor.clear(),this.labels.clear(),this.towerTemplate=null}updateShadowMap(){let e=this.uniforms.uLookSun.value,{x:t,y:n}=this.shadowAspect,r=-e.x*t,i=e.z*n;this.uniforms.uLookShadowMap.value.set(r,i,t,n);let a=Math.sign(e.x||1)*Math.max(Math.abs(e.x),iF),o=Math.sign(e.z||1)*Math.max(Math.abs(e.z),iF);this.uniforms.uLookShadowCorner.value.set(r+t/a,i,r,i-n/o)}lambert(e,t={}){let n=new fl(e);return sF(n,this.uniforms,t),cF(n,this.wideShadows),this.track(n)}track(e){return this.materials.push(e),e}},dF={signal:J.signal,routeWhite:J.routeWhite,deckPaint:J.deckMark,wallPaint:J.wallMark,ink:J.ink},fF=null,pF=0;function mF(){return fF??=new uF,pF++,fF}function hF(){pF!==0&&--pF===0&&fF&&(fF.dispose(),fF=null)}function gF(e,t){let n=Math.sin(e*12.9898+t*78.233)*43758.5453;return n-Math.floor(n)}function _F(e,t,n){let r=e.roof??`deck`;n[0]=mP[e.pattern??`blank`],n[1]=e.seed??t,n[2]=e.crown??fP,n[3]=hP[e.coping??`full`]+3*gP[r===`none`?`deck`:r]}var vF={side:`e`,normal:[1,0,0],corners:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]},yF={side:`w`,normal:[-1,0,0],corners:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]},bF={side:`s`,normal:[0,0,1],corners:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]},xF={side:`n`,normal:[0,0,-1],corners:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]},SF={side:null,normal:[0,1,0],corners:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]},CF={side:null,normal:[0,-1,0],corners:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]};function wF(e,t,n,r){let i=[vF,yF,bF,xF];n&&i.push(SF),r&&i.push(CF);let a=i.length*4,o=new Float32Array(a*3),s=new Float32Array(a*3),c=new Float32Array(a*4),l=[],u=e.maxX-e.minX,d=e.maxY-e.minY,f=e.maxZ-e.minZ,p=t?.baseBand??!1,m=0;for(let t of i){let[n,r,i]=t.normal;l.push(m,m+1,m+2,m,m+2,m+3);for(let[a,l,h]of t.corners){if(o.set([e.minX+a*u,e.minY+l*d,e.minZ+h*f],m*3),s.set([n,r,i],m*3),r!==0)c.set([a*u,(1-a)*u,h*f,(1-h)*f],m*4);else{let e=n===0?a:h,r=n===0?u:f,i=p===!0||p!==!1&&t.side!==null&&p.includes(t.side);c.set([e*r,(1-e)*r,(1-l)*d,i?l*d:_P],m*4)}m++}}let h=new yo;if(h.setIndex(l),h.setAttribute(`position`,new to(o,3)),h.setAttribute(`normal`,new to(s,3)),h.setAttribute(`facadeEdge`,new to(c,4)),t){let n=[0,0,0,0];_F(t,gF(e.minX,e.minZ),n);let r=new U(t.tint??vP),i=new Float32Array(a*4),o=new Float32Array(a*3);for(let e=0;e<a;e++)i.set(n,e*4),o.set([r.r,r.g,r.b],e*3);h.setAttribute(`facadeStyle`,new to(i,4)),h.setAttribute(`facadeTint`,new to(o,3))}return h}function TF(e,t={}){return wF(e,t,(t.roof??`deck`)!==`none`,t.bottom??!1)}var EF=class{capacity;mesh;styles;tints;matrix=new lr;tint=new U;packed=[0,0,0,0];constructor(e,t,n){this.capacity=n,this.styles=new nc(new Float32Array(n*4),4),this.tints=new nc(new Float32Array(n*3),3),e.setAttribute(`facadeStyle`,this.styles),e.setAttribute(`facadeTint`,this.tints),this.mesh=new uc(e,t,n),this.mesh.name=`tower-field`,this.mesh.count=0,this.mesh.castShadow=!1,this.mesh.receiveShadow=!0}get count(){return this.mesh.count}add(e){let t=this.mesh.count;if(t>=this.capacity)throw Error(`TowerField: capacity of ${this.capacity} towers exceeded`);return this.mesh.count=t+1,this.set(t,e),t}set(e,t){this.matrix.makeScale(t.width,t.height,t.depth).setPosition(t.x,t.top,t.z),this.mesh.setMatrixAt(e,this.matrix),_F({...t,roof:t.roof??`rimmed`},gF(t.x,t.z),this.packed),this.styles.set(this.packed,e*4),this.tint.set(t.tint??vP),this.tints.setXYZ(e,this.tint.r,this.tint.g,this.tint.b)}commit(){this.mesh.instanceMatrix.needsUpdate=!0,this.styles.needsUpdate=!0,this.tints.needsUpdate=!0,this.mesh.computeBoundingSphere(),this.mesh.computeBoundingBox()}};function eI(e,t,n,r,i,a=.45){let o=[e-a,e,n,n+a],s=[t-a,t,r,r+a],c=[0,.5,.5,1],l=[],u=[],d=[];for(let e=0;e<4;e++)for(let t=0;t<4;t++)l.push(o[t],i,s[e]),u.push(c[t],c[e]);for(let e=0;e<3;e++)for(let t=0;t<3;t++){let n=e*4+t;d.push(n,n+4,n+5,n,n+5,n+1)}let f=new yo;return f.setIndex(d),f.setAttribute(`position`,new io(l,3)),f.setAttribute(`uv`,new io(u,2)),f}var tI=16,nI=.36,rI=20,iI=.01;function aI(e){let t=new Sc(e.maxX-e.minX,e.maxY-e.minY,e.maxZ-e.minZ);return t.translate((e.minX+e.maxX)/2,(e.minY+e.maxY)/2,(e.minZ+e.maxZ)/2),t}var oI=class{scene;materials;group=new fi;geometries=[];constructor(e,t){this.scene=e,this.materials=mF(),this.materials.setHazeTop(t.lowestDeckY);let n=hN(t);this.group.name=`city`,this.buildTowers(n),this.buildFurniture(n),e.add(this.group)}update(e,t){}dispose(){this.scene.remove(this.group);for(let e of this.geometries)e.dispose();this.geometries.length=0,this.group.clear(),hF()}buildTowers(e){if(e.boxes.length===0)return;let t=this.materials.createTowerField(e.boxes.length);for(let n of e.boxes)t.add({x:(n.minX+n.maxX)/2,z:(n.minZ+n.maxZ)/2,top:n.maxY,width:n.maxX-n.minX,depth:n.maxZ-n.minZ,height:n.maxY-n.minY,pattern:n.pattern,tint:n.tint,crown:n.crown,coping:n.coping,roof:n.roof});t.commit(),t.mesh.castShadow=!0,this.group.add(t.mesh)}buildFurniture(e){let t=[],n=[],r=[];for(let i of e.furniture)if(i.kind===`tank`){let e=(i.maxX-i.minX)/2,n=i.maxY-i.minY,r=new Tc(e,e,n,tI);r.translate((i.minX+i.maxX)/2,i.minY+n/2,(i.minZ+i.maxZ)/2),t.push(r)}else if(i.kind===`mast`)r.push(aI(i));else if(t.push(aI(i)),i.kind===`unit`){let e=new wc(nI*Math.min(i.maxX-i.minX,i.maxZ-i.minZ),rI);e.rotateX(-Math.PI/2),e.translate((i.minX+i.maxX)/2,i.maxY+iI,(i.minZ+i.maxZ)/2),n.push(e)}this.addMerged(t,this.materials.plant,`city-plant`,!0),this.addMerged(n,this.materials.recess,`city-fan-wells`,!1),this.addMerged(r,this.materials.ink,`city-masts`,!1)}addMerged(e,t,n,r){if(e.length===0)return;let i=v5(e);for(let t of e)t.dispose();if(!i)throw Error(`CityGenerator: could not merge the geometry of ${n}`);this.geometries.push(i);let a=new Ts(i,t);a.name=n,a.castShadow=r,a.receiveShadow=!0,this.group.add(a)}},sI=8,cI=512,lI=class{solids;cellSize;originX;originZ;limitX;limitZ;columns;rows;cellStart;cellItems;visitStamp;stamp=0;queryScratch={minX:0,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0};constructor(e){this.solids=e;let t=1/0,n=1/0,r=-1/0,i=-1/0;for(let a of e)a.minX<t&&(t=a.minX),a.minZ<n&&(n=a.minZ),a.maxX>r&&(r=a.maxX),a.maxZ>i&&(i=a.maxZ);e.length===0&&(t=n=0,r=i=1);let a=sI;for(;(r-t)/a>cI||(i-n)/a>cI;)a*=2;this.cellSize=a,this.originX=Math.floor(t/a)*a,this.originZ=Math.floor(n/a)*a,this.columns=Math.max(1,Math.floor((r-this.originX)/a)+1),this.rows=Math.max(1,Math.floor((i-this.originZ)/a)+1),this.limitX=this.originX+this.columns*a,this.limitZ=this.originZ+this.rows*a;let o=this.columns*this.rows,s=new Int32Array(o+1);for(let t of e){let e=this.column(t.minX),n=this.column(t.maxX),r=this.row(t.minZ),i=this.row(t.maxZ);for(let t=r;t<=i;t++)for(let r=e;r<=n;r++)s[t*this.columns+r+1]++}for(let e=0;e<o;e++)s[e+1]+=s[e];this.cellStart=s,this.cellItems=new Int32Array(s[o]);let c=s.slice(0,o);for(let t=0;t<e.length;t++){let n=e[t],r=this.column(n.minX),i=this.column(n.maxX),a=this.row(n.minZ),o=this.row(n.maxZ);for(let e=a;e<=o;e++)for(let n=r;n<=i;n++)this.cellItems[c[e*this.columns+n]++]=t}this.visitStamp=new Int32Array(e.length)}isBoxFree(e){let t=e.minX,n=e.minY,r=e.minZ,i=e.maxX,a=e.maxY,o=e.maxZ;if(i<=this.originX||t>=this.limitX||o<=this.originZ||r>=this.limitZ)return!0;let s=this.column(t),c=this.column(i),l=this.row(r),u=this.row(o);for(let e=l;e<=u;e++)for(let l=s;l<=c;l++){let s=e*this.columns+l;for(let e=this.cellStart[s],c=this.cellStart[s+1];e<c;e++){let s=this.solids[this.cellItems[e]];if(t<s.maxX&&i>s.minX&&n<s.maxY&&a>s.minY&&r<s.maxZ&&o>s.minZ)return!1}}return!0}queryBox(e,t=[]){return t.length=this.collectBox(e,t),t}isBoundsFree(e,t,n,r,i,a){return this.isBoxFree(this.boxOf(e,t,n,r,i,a))}queryBounds(e,t,n,r,i,a,o){return o.length=this.collectBox(this.boxOf(e,t,n,r,i,a),o),o}collectBounds(e,t,n,r,i,a,o){return this.collectBox(this.boxOf(e,t,n,r,i,a),o)}boxOf(e,t,n,r,i,a){let o=this.queryScratch;return o.minX=e,o.minY=t,o.minZ=n,o.maxX=r,o.maxY=i,o.maxZ=a,o}collectBox(e,t){let n=e.minX,r=e.minY,i=e.minZ,a=e.maxX,o=e.maxY,s=e.maxZ;if(a<=this.originX||n>=this.limitX||s<=this.originZ||i>=this.limitZ)return 0;let c=this.column(n),l=this.column(a),u=this.row(i),d=this.row(s),f=this.nextStamp(),p=0;for(let e=u;e<=d;e++)for(let u=c;u<=l;u++){let c=e*this.columns+u;for(let e=this.cellStart[c],l=this.cellStart[c+1];e<l;e++){let c=this.cellItems[e];if(this.visitStamp[c]===f)continue;this.visitStamp[c]=f;let l=this.solids[c];n<l.maxX&&a>l.minX&&r<l.maxY&&o>l.minY&&i<l.maxZ&&s>l.minZ&&(t[p++]=l)}}return p}solidAtPoint(e,t,n){if(e<this.originX||e>this.limitX||n<this.originZ||n>this.limitZ)return null;let r=this.row(n)*this.columns+this.column(e);for(let i=this.cellStart[r],a=this.cellStart[r+1];i<a;i++){let r=this.solids[this.cellItems[i]];if(e>=r.minX&&e<=r.maxX&&t>=r.minY&&t<=r.maxY&&n>=r.minZ&&n<=r.maxZ)return r}return null}raycast(e,t,n,r,i,a,o){let s=Math.hypot(r,i,a);if(!(s>0)||!(o>0)||Number.isNaN(e)||Number.isNaN(t)||Number.isNaN(n))return null;r/=s,i/=s,a/=s;let c=0,l=o;if(r===0){if(e<this.originX||e>this.limitX)return null}else{let t=(this.originX-e)/r,n=(this.limitX-e)/r;c=Math.max(c,Math.min(t,n)),l=Math.min(l,Math.max(t,n))}if(a===0){if(n<this.originZ||n>this.limitZ)return null}else{let e=(this.originZ-n)/a,t=(this.limitZ-n)/a;c=Math.max(c,Math.min(e,t)),l=Math.min(l,Math.max(e,t))}if(c>l)return null;let u=this.column(e+r*c),d=this.row(n+a*c),f=r>0?1:-1,p=a>0?1:-1,m=r===0?1/0:this.cellSize/Math.abs(r),h=a===0?1/0:this.cellSize/Math.abs(a),g=r===0?1/0:(this.originX+(u+ +(r>0))*this.cellSize-e)/r,_=a===0?1/0:(this.originZ+(d+ +(a>0))*this.cellSize-n)/a,v=this.nextStamp(),y=1/0,b=null,x=0;for(;;){let s=d*this.columns+u;for(let c=this.cellStart[s],l=this.cellStart[s+1];c<l;c++){let s=this.cellItems[c];if(this.visitStamp[s]===v)continue;this.visitStamp[s]=v;let l=this.solids[s],u=-1/0,d=1/0,f=0;if(r===0){if(e<l.minX||e>l.maxX)continue}else{let t=(l.minX-e)/r,n=(l.maxX-e)/r;u=Math.min(t,n),d=Math.max(t,n)}if(i===0){if(t<l.minY||t>l.maxY)continue}else{let e=(l.minY-t)/i,n=(l.maxY-t)/i,r=Math.min(e,n);r>u&&(u=r,f=1),d=Math.min(d,Math.max(e,n))}if(a===0){if(n<l.minZ||n>l.maxZ)continue}else{let e=(l.minZ-n)/a,t=(l.maxZ-n)/a,r=Math.min(e,t);r>u&&(u=r,f=2),d=Math.min(d,Math.max(e,t))}if(u>d||d<0)continue;let p=u;if(u<0){p=0;let e=Math.abs(r),t=Math.abs(i),n=Math.abs(a);f=e>=t&&e>=n?0:t>=n?1:2}p<y&&p<=o&&(y=p,b=l,x=f)}let c=Math.min(g,_);if(y<=c||c>l)break;if(g<_){if(u+=f,g+=m,u<0||u>=this.columns)break}else if(d+=p,_+=h,d<0||d>=this.rows)break}return b?{distance:y,solid:b,normalX:x===0?r>0?-1:1:0,normalY:x===1?i>0?-1:1:0,normalZ:x===2?a>0?-1:1:0}:null}column(e){let t=Math.floor((e-this.originX)/this.cellSize);return t<0?0:t>=this.columns?this.columns-1:t}row(e){let t=Math.floor((e-this.originZ)/this.cellSize);return t<0?0:t>=this.rows?this.rows-1:t}nextStamp(){return this.stamp++,this.stamp===0x7fffffff&&(this.visitStamp.fill(0),this.stamp=1),this.stamp}},uI={high:{mapSize:4096,span:200,wide:!0},medium:{mapSize:2048,span:u6.shadowSpan,wide:!1},low:{mapSize:1024,span:90,wide:!1}},dI=400,fI=1,pI=2*dI,mI=-.0015/799,hI=.8,gI=.98,_I=2,vI=class extends Su{layout;layOut(e,t,n,r,i){let a=new V().crossVectors(di.DEFAULT_UP,e).normalize(),o=new V().crossVectors(e,a),s=t=>t.x-e.x/e.y*t.y,c=t=>t.z-e.z/e.y*t.y,l=t/2,u=n/2;this.layout=[s(a)/l,s(o)/l,-c(a)/u,-c(o)/u],this.near=r,this.far=i,this.updateProjectionMatrix()}updateProjectionMatrix(){if(!this.layout){super.updateProjectionMatrix();return}let[e,t,n,r]=this.layout,i=this.far-this.near;this.projectionMatrix.set(e,t,0,0,n,r,0,0,0,0,-2/i,-(this.far+this.near)/i,0,0,0,1),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}},yI=class{scene;sunDirection=new V(u6.sunDirection.x,u6.sunDirection.y,u6.sunDirection.z).normalize();sun=new wu(J.sunLight,u6.sunIntensity*1.018);fill=new lu(J.skyFill,J.bounceFill,u6.fillIntensity);fog=new bi(J.haze,u6.fogDensity);shadowCamera=new vI;sky;materials;unsubscribe;headingX=0;headingZ=-1;texelEast=1;texelNorth=1;wideFilter=!1;constructor(e,t){this.scene=e,this.materials=mF(),this.materials.setSunDirection(this.sunDirection),this.sky=new tP(this.sunDirection),this.sun.name=`sun`,this.sun.castShadow=!0,this.sun.shadow.camera=this.shadowCamera,this.sun.shadow.bias=mI,this.fill.name=`sky-fill`,this.applyQuality(t.value.quality),this.placeShadow(0,0,0),e.background=null,e.fog=this.fog,e.add(this.sky.mesh,this.sun,this.sun.target,this.fill),this.unsubscribe=t.onChange((e,t)=>{(t===null||t===`quality`)&&this.applyQuality(e.quality)})}update(e,t,n){let r=Math.hypot(t.x,t.z);r>.05&&(this.headingX=t.x/r,this.headingZ=t.z/r),this.placeShadow(e.x+this.headingX*u6.shadowLead,e.y,e.z+this.headingZ*u6.shadowLead)}dispose(){this.unsubscribe(),this.scene.remove(this.sky.mesh,this.sun,this.sun.target,this.fill),this.scene.fog===this.fog&&(this.scene.fog=null),this.sky.dispose(),this.sun.dispose(),this.fill.dispose(),hF()}placeShadow(e,t,n){let r=this.sunDirection,i=t/r.y,a=Math.round((e-r.x*i)/this.texelEast)*this.texelEast,o=Math.round((n-r.z*i)/this.texelNorth)*this.texelNorth;this.sun.target.position.set(a+r.x*i,t,o+r.z*i),this.sun.position.copy(this.sun.target.position).addScaledVector(r,dI)}compileShadowFilters(e){e(),this.materials.setShadowFilter(!this.wideFilter),e(),this.materials.setShadowFilter(this.wideFilter)}applyQuality(e){let t=uI[e];this.wideFilter=t.wide;let n=this.sun.shadow,r=this.sunDirection,i=Math.sqrt(l1(Math.abs(r.z)/Math.max(Math.abs(r.x),1e-6),1/_I,_I)),a=t.span/i,o=t.span*i;this.texelEast=a/t.mapSize,this.texelNorth=o/t.mapSize,this.shadowCamera.layOut(r,a,o,fI,pI),this.materials.setShadowMap({spanEast:a,spanNorth:o,depth:799,fadeStart:hI,fadeEnd:gI,wide:t.wide}),n.mapSize.x!==t.mapSize&&(n.mapSize.set(t.mapSize,t.mapSize),n.map?.dispose(),n.map=null)}},bI={north:0,west:Math.PI/2,south:Math.PI,east:-Math.PI/2},xI={building:{tone:`base`,surface:`concrete`,wallRun:!0,climbable:!0},deck:{tone:`base`,surface:`metal`,wallRun:!1,climbable:!0},wall:{tone:`base`,surface:`concrete`,wallRun:!0,climbable:!0},parapet:{tone:`base`,surface:`concrete`,wallRun:!1,climbable:!0},duct:{tone:`metal`,surface:`metal`,wallRun:!1,climbable:!0},unit:{tone:`metal`,surface:`metal`,wallRun:!1,climbable:!0},block:{tone:`alt`,surface:`concrete`,wallRun:!1,climbable:!0},rail:{tone:`dark`,surface:`metal`,wallRun:!1,climbable:!0},pipe:{tone:`metal`,surface:`metal`,wallRun:!1,climbable:!0},panel:{tone:`signal`,surface:`panel`,wallRun:!0,climbable:!0},door:{tone:`dark`,surface:`metal`,wallRun:!1,climbable:!1},support:{tone:`dark`,surface:`metal`,wallRun:!1,climbable:!1},glass:{tone:`glass`,surface:`glass`,wallRun:!0,climbable:!0},step:{tone:`base`,surface:`concrete`,wallRun:!1,climbable:!0},totem:{tone:`signal`,surface:`metal`,wallRun:!1,climbable:!1},mast:{tone:`dark`,surface:`metal`,wallRun:!1,climbable:!1}},SI=.45,CI=4.8,wI=1.2,TI=.3,EI=.6,eL={n:0,w:Math.PI/2,s:Math.PI,e:-Math.PI/2},tL=class{name;solids=[];decor=[];checkpoints=[];hints=[];sections=[];route=[];finishLine=null;currentSection=0;constructor(e){this.name=e}solid(e,t,n={}){let r=n.name??e;for(let e of[t.minX,t.minY,t.minZ,t.maxX,t.maxY,t.maxZ])if(!Number.isFinite(e))throw Error(`LevelBuilder: non-finite coordinate in solid "${r}"`);if(!(t.maxX>t.minX&&t.maxY>t.minY&&t.maxZ>t.minZ))throw Error(`LevelBuilder: solid "${r}" has no volume (${JSON.stringify(t)})`);let i=xI[e],a={id:this.solids.length,kind:e,minX:t.minX,minY:t.minY,minZ:t.minZ,maxX:t.maxX,maxY:t.maxY,maxZ:t.maxZ,tone:n.tone??i.tone,surface:n.surface??i.surface,wallRun:n.wallRun??i.wallRun,climbable:n.climbable??i.climbable,visible:n.visible??!0};return n.style!==void 0&&(a.style=n.style),n.text!==void 0&&(a.text=n.text),n.stop!==void 0&&(a.stop=n.stop),n.name!==void 0&&(a.name=n.name),this.solids.push(a),a}box(e,t,n,r,i={}){let a=rL(t);return this.solid(e,K(a.x0,n,a.z0,a.x1,r,a.z1),i)}building(e,t,n={}){return this.box(`building`,e,t-(n.depth??260),t,n)}deck(e,t,n=.3,r={}){return this.box(`deck`,e,t-n,t,r)}wall(e,t,n,r={}){return this.box(`wall`,e,t,n,r)}edges(e,t,n={}){let r=rL(e),i=n.kind??`parapet`,a=n.height??1.1,o=n.thickness??(i===`rail`?.08:.3),s=n.sides??[`n`,`s`,`e`,`w`],c=e=>s.includes(e),l=[],{kind:u,height:d,thickness:f,sides:p,openings:m,thresholds:h,...g}=n;for(let e of s){let n=e===`n`||e===`s`,s=n?r.x0:r.z0+(c(`n`)?o:0),u=n?r.x1:r.z1-(c(`s`)?o:0),d=([e,t])=>[Math.min(e,t),Math.max(e,t)],f=(h?.[e]??[]).map(d),p=[...(m?.[e]??[]).map(d),...f];p.sort((e,t)=>e[0]-t[0]);let _=e=>f.some(([t,n])=>Math.abs(t-e)<1e-6||Math.abs(n-e)<1e-6),v=[];for(let[e,t]of p)e>s&&v.push([s,Math.min(e,u)]),s=Math.max(s,t);s<u&&v.push([s,u]);let y=(n,s,c)=>{if(s-n<.05)return;let u;u=e===`n`?K(n,t,r.z0,s,t+a,r.z0+o):e===`s`?K(n,t,r.z1-o,s,t+a,r.z1):e===`w`?K(r.x0,t,n,r.x0+o,t+a,s):K(r.x1-o,t,n,r.x1,t+a,s),l.push(this.solid(i,u,c?{...g,tone:`signal`,style:`plain`}:g))};for(let[e,t]of v){let n=_(e)?Math.min(EI,t-e):0,r=_(t)?Math.min(EI,t-e-n):0;y(e,e+n,!0),y(e+n,t-r,!1),y(t-r,t,!0)}for(let[n,i]of f)this.threshold(r,t,e,n,i)}return l}threshold(e,t,n,r,i){let a=rL(e),o=Math.min(r,i),s=Math.max(r,i),c=eL[n],l=.02,u,d;n===`n`?(u=K(o,t,a.z0,s,t+l,a.z0+wI),d=K(o,t-TI,a.z0-l,s,t,a.z0)):n===`s`?(u=K(o,t,a.z1-wI,s,t+l,a.z1),d=K(o,t-TI,a.z1,s,t,a.z1+l)):n===`w`?(u=K(a.x0,t,o,a.x0+wI,t+l,s),d=K(a.x0-l,t-TI,o,a.x0,t,s)):(u=K(a.x1-wI,t,o,a.x1,t+l,s),d=K(a.x1,t-TI,o,a.x1+l,t,s)),this.decorate(`marking`,u,`signal`,{style:`band`,yaw:c}),this.decorate(`marking`,{...u,minY:u.maxY,maxY:u.maxY+.01},`white`,{style:`keys`,yaw:c}),this.decorate(`marking`,d,`signal`,{style:`band`,yaw:c})}runBoard(e,t={}){return this.solid(`panel`,e,{tone:`signal`,style:`along`,...t})}hurdle(e,t={}){return this.solid(`block`,e,{tone:`signal`,style:`over`,...t})}lowDuct(e,t={}){return this.solid(`duct`,e,{tone:`signal`,style:`under`,...t})}steps(e,t,n,r,i={}){let a=rL(e),o=n-t;if(o<=0)throw Error(`LevelBuilder.steps: toY must be above fromY`);let{maxRise:s,...c}=i,l=Math.max(1,Math.ceil(o/(s??.3))),u=(r===`e`||r===`w`?a.x1-a.x0:a.z1-a.z0)/l,d=[];for(let e=0;e<l;e++){let n=t+o*(e+1)/l,i;i=r===`e`?K(a.x0+u*e,t,a.z0,a.x1,n,a.z1):r===`w`?K(a.x0,t,a.z0,a.x1-u*e,n,a.z1):r===`s`?K(a.x0,t,a.z0+u*e,a.x1,n,a.z1):K(a.x0,t,a.z0,a.x1,n,a.z1-u*e),d.push(this.solid(`step`,i,c))}return d}decorate(e,t,n,r={}){let i={kind:e,box:{...t},tone:n,...r};return this.decor.push(i),i}deckMarking(e,t,n,r,i=0){let a=rL(e);return this.decorate(`marking`,K(a.x0,t,a.z0,a.x1,t+.02,a.z1),n,{style:r,yaw:i})}lane(e,t,n=0){let r=rL(e);this.decorate(`marking`,K(r.x0,t,r.z0,r.x1,t+.02,r.z1),`signal`,{style:`band`,yaw:n}),this.decorate(`marking`,K(r.x0,t+.02,r.z0,r.x1,t+.03,r.z1),`white`,{style:`dashes`,yaw:n})}deckLabel(e,t,n,r=`base`,i=0){let a=rL(e);return this.decorate(`label`,K(a.x0,t,a.z0,a.x1,t+.02,a.z1),r,{text:n,yaw:i})}section(e){let t={number:this.sections.length+1,name:e,startCheckpoint:this.checkpoints.length};return this.sections.push(t),this.currentSection=t.number,t}checkpoint(e,t,n,r,i){let a={id:this.checkpoints.length,name:e,trigger:{...t},spawn:{pos:{...n},yaw:r},killY:i};return this.checkpoints.push(a),a}stop(e,t,n,r,i,a){let o=this.checkpoint(e,t,n,r,i),s=String(o.id+1).padStart(2,`0`),c=SI/2,l=a.y??n.y;this.solid(`totem`,K(a.x-c,l,a.z-c,a.x+c,l+CI,a.z+c),{text:s,stop:o.id,name:`totem ${s}`});let u=1.5;return this.decorate(`marking`,K(n.x-u,n.y,n.z-u,n.x+u,n.y+.02,n.z+u),`signal`,{style:`ring`,yaw:r,stop:o.id}),o}finish(e,t,n){return this.finishLine={trigger:{...e},pos:{...t},yaw:n},this.finishLine}hint(e,t,n,r={}){let i={trigger:{...e},keys:[...t],text:n};return r.either&&(i.either=!0),r.until!==void 0&&(i.until=r.until),r.afterFalls!==void 0&&(i.afterFalls=r.afterFalls),this.hints.push(i),i}node(e,t,n,r={}){let i={x:e,y:t,z:n,section:this.currentSection,...r};return this.route.push(i),i}build(){if(this.checkpoints.length===0)throw Error(`LevelBuilder: the course needs a start checkpoint`);if(!this.finishLine)throw Error(`LevelBuilder: the course needs a finish line`);if(this.solids.length===0)throw Error(`LevelBuilder: the course has no solids`);let e=K(1/0,1/0,1/0,-1/0,-1/0,-1/0),t=1/0;for(let n of this.solids)e.minX=Math.min(e.minX,n.minX),e.minZ=Math.min(e.minZ,n.minZ),e.maxX=Math.max(e.maxX,n.maxX),e.maxY=Math.max(e.maxY,n.maxY),e.maxZ=Math.max(e.maxZ,n.maxZ),(n.kind===`building`||n.kind===`deck`)&&(t=Math.min(t,n.maxY));Number.isFinite(t)||(t=this.checkpoints[0].spawn.pos.y),e.minY=t-40;let n=0;for(let e=1;e<this.route.length;e++){let t=this.route[e-1],r=this.route[e];n+=Math.hypot(r.x-t.x,r.z-t.z)}return{name:this.name,solids:this.solids,decor:this.decor,checkpoints:this.checkpoints,finish:this.finishLine,hints:this.hints,sections:this.sections,route:this.route,bounds:e,lowestDeckY:t,routeLength:n}}};function Q(e,t,n,r){return rL({x0:e,z0:t,x1:n,z1:r})}function nL(e,t,n,r){return{x0:e-n/2,z0:t-r/2,x1:e+n/2,z1:t+r/2}}function rL(e){return{x0:Math.min(e.x0,e.x1),z0:Math.min(e.z0,e.z1),x1:Math.max(e.x0,e.x1),z1:Math.max(e.z0,e.z1)}}function iL(e,t,n=4,r=.5){let i=rL(e);return K(i.x0,t-r,i.z0,i.x1,t+n,i.z1)}var aL=1.4,oL=.3,sL=2.4,cL=57.6,lL=[55.2,60],uL={climbable:!1,wallRun:!1},dL=.5,fL=1.2,pL=1.5,mL=.8,hL=14.4,gL=-43.8,_L=-173.3,vL=-4.9,yL=45.6,bL=62.4,xL=Q(yL,-247,bL,-229),SL=-349.9,CL=49.2,wL=2.5;function TL(e,t,n,r,i={}){let a=i.from??n.z1-.35,o=iL(Q(n.x0,r.z-wL,n.x1,a),r.y,i.height),s=i.toward?x1(i.toward.x-r.x,i.toward.z-r.z):bI.north,c=r.x+(i.totem===`east`?3:-3),l=e.stop(t,o,r,s,-24,{x:c,z:r.z});return e.node(r.x,r.y,r.z,{label:`Stop ${String(l.id+1).padStart(2,`0`)}`}),e.hint(iL(nL(r.x,r.z,4,4),r.y),[`R`],`Back to the last stop`,{afterFalls:1}),l}var EL=.02,eR=.01,tR=.4,nR=.05;function rR(e,t,n,r,i,a){let o=i+tR,s=t===`n`?K(r-sL,i,n,r+sL,o,n+nR):K(n-nR,i,r-sL,n,o,r+sL);e.solid(`panel`,s,{...uL,tone:`signal`,style:`under`,name:a})}var iR={height:.4,barTop:.08,barBottom:.24};function aR(e,t,n,r){let i=bI.south;e.decorate(`marking`,K(t[0],r-iR.height,n,t[1],r,n+EL),`signal`,{style:`band`,yaw:i}),e.decorate(`marking`,K(t[0],r-iR.barBottom,n+EL,t[1],r-iR.barTop,n+EL+eR),`white`,{style:`band`,yaw:i})}var oR={height:1.1,thickness:.15,beam:.3};function sR(e,t,n,r,i,a,o){let s=r+oR.thickness/2,c=r-oR.thickness/2,l=i+oR.height;return a[0]>t&&e.solid(`rail`,K(t,i,c,a[0],l,s),{name:o}),e.solid(`rail`,K(a[0],i,c,a[1],l-oR.beam,s),{name:o}),e.hurdle(K(a[0],l-oR.beam,c,a[1],l,s),{name:`${o} bar`}),a[1]<n&&e.solid(`rail`,K(a[1],i,c,n,l,s),{name:o}),s+fL}var cR={height:3.2,tiers:4,thickness:.08};function lR(e,t,n,r){hR(e,cR,t,n,r,{},`platform screen`)}var uR={height:1.7,tiers:2,thickness:.08,reach:2.4},dR=.6;function fR(e){return[e[0]-dR,e[1]+dR]}function pR(e){return[e[0]-uR.reach,e[1]+uR.reach]}function mR(e,t,n,r,i){let[a,o]=pR(r);hR(e,uR,t,n,[`n`],{n:[[t.x0,a],r,[o,t.x1]]},i)}function hR(e,t,n,r,i,a,o){let s=t.height/t.tiers;for(let c=0;c<t.tiers;c++)e.edges(n,r+c*s,{kind:`rail`,height:s,thickness:t.thickness,sides:i,openings:a,climbable:!1,name:o})}var gR=2.4,_R={width:.6,length:7.2},vR={from:.9,to:2.1,tail:4};function yR(e,t){return t===`e`?[e,e+gR]:[e-gR,e]}function bR(e){let t=e.deckSide===`e`?1:-1;return{x:e.wallX+t*_R.width/2,z:e.lip+dL}}function xR(e,t){let n=t.deckSide===`e`?1:-1,r=t.lip+wI+_R.length;e.lane(Q(t.wallX,t.lip+wI,t.wallX+n*_R.width,r),t.deckY);let i=t.deckSide===`e`?bI.east:bI.west,a=(e,r)=>{let i=t.wallX+n*e,a=t.wallX+n*r;return K(Math.min(i,a),t.deckY+vR.from,t.farEdge-vR.tail,Math.max(i,a),t.deckY+vR.to,t.lip+t.lead)};e.decorate(`marking`,a(0,EL),`signal`,{style:`band`,yaw:i}),e.decorate(`marking`,a(EL,.03),`white`,{style:`dashes`,yaw:i});let o=bR(t);e.node(o.x,t.deckY,o.z,{jump:!0,label:t.label})}var SR=Q(-hL,gL+3,hL,9.6),CR=Q(SR.x0,gL,SR.x1,SR.z0),wR=-1.8,TR=.6,ER=.3,ez=SR.x0+cR.thickness,tz=SR.x1-cR.thickness,nz=-18,rz=-18.8,iz=-28.8,az=-31.2,oz=12,sz=-3,cz=-10.5;function lz(e){e.building(SR,0,{name:`Platform One`}),e.stop(`Daybreak`,pz(-wL,wL),s1(0,0,0),bI.north,-24,{x:-3,z:0}),e.node(0,0,0,{label:`Stop 01`}),lR(e,SR,0,[`w`,`e`,`s`]),e.hint(pz(sz,SR.z1),[`W`,`A`,`S`,`D`],`Move. Mouse to look.`,{until:`move`}),e.hint(pz(cz,sz),[`Shift`],`Hold to sprint`,{until:`sprint`})}function uz(e){let t=.8;e.solid(`pipe`,K(ez,0,rz,-sL,t,nz),{name:`pipe run west`}),e.solid(`pipe`,K(sL,0,rz,tz,t,nz),{name:`pipe run east`}),e.hurdle(K(-sL,0,rz,sL,t,nz),{name:`pipe run bar`}),e.hint(pz(nz,cz),[`E`],`Vault the bar`,{until:`vault`}),e.node(0,0,nz+fL,{interact:!0,label:`pipe run`})}function dz(e){let t=1.2,n=3.2;e.solid(`duct`,K(-12,t,az,oz,n,iz),{...uL,name:`duct`}),e.wall(Q(ez,az,-12,iz),0,n,{...uL,tone:`alt`,name:`duct plinth west`}),e.wall(Q(oz,az,tz,iz),0,n,{...uL,tone:`alt`,name:`duct plinth east`}),rR(e,`n`,iz,0,t,`duct fringe`),e.hint(pz(iz,-20),[`C`,`Ctrl`],`Sprint, then slide under the fringe`,{until:`slide`,either:!0}),e.node(0,0,iz+pL,{slide:!0,label:`duct`}),e.node(0,0,az-mL,{radius:0,label:`duct exit`})}function fz(e){e.edges(Q(ez,SR.z0,tz,SR.z1),0,{sides:[`n`],height:aL,thickness:oL,thresholds:{n:[[-sL,sL]]},name:`Sill parapet`}),e.deck(CR,wR,TR,{name:`Sill shelf`}),e.wall(Q(CR.x0,CR.z0,CR.x0+ER,CR.z1),wR,0,{...uL,name:`Sill end wall west`}),e.wall(Q(CR.x1-ER,CR.z0,CR.x1,CR.z1),wR,0,{...uL,name:`Sill end wall east`}),lR(e,CR,0,[`w`,`e`]),e.hint(pz(SR.z0+oL,-32.4),[`Space`],`Jump from the strip`,{until:`jump`}),e.hint(iL(CR,wR,1.2000000000000002),[`Space`,`W`],`Jump at the wall and hold forward to climb`,{until:`climb`}),e.node(0,0,SR.z0+dL,{jump:!0,label:`the Sill`})}function pz(e,t){return iL(Q(SR.x0,e,SR.x1,t),0)}var mz=-58.2,hz=-79.7,gz=-100.5,_z=-103.5,vz=-121.5,yz=-1.5,bz=-.7,xz=Q(-hL,mz,hL,gL),Sz=Q(-8.4,hz,8.4,-61.7),Cz=Q(-7.2,gz,7.2,-83.7),wz=Q(-7.2,vz,7.2,_z),Tz=[-sL,sL],Ez=s1(0,0,-47.4),eB=s1(0,bz,-110.7),tB={width:3.6,length:4.8,height:2.6},nB=-90.9,rB={width:2.4,depth:1.2,height:.9},iB=[-4.8,0,4.8],aB=.2,oB={width:.45,height:9.6};function sB(e){e.building(xz,0,{name:`Annex`}),TL(e,`Annex`,xz,Ez),lR(e,xz,0,[`w`,`e`]),e.edges(Q(xz.x0+cR.thickness,xz.z0,xz.x1-cR.thickness,xz.z1),0,{sides:[`n`],height:aL,thickness:oL,thresholds:{n:[Tz]},name:`Annex parapet`}),e.node(0,0,mz+dL,{jump:!0,label:`Annex gap`})}function cB(e){let t=Sz.z1,n=t-tB.length;dB(e,Sz,yz,`Skip One`,[[n,t]]),e.wall(Q(Sz.x0,n,Sz.x0+tB.width,t),yz,yz+tB.height,{name:`Skip One stair bulkhead`}),e.node(0,yz,hz+dL,{jump:!0,label:`Skip One gap`})}function lB(e){dB(e,Cz,yz,`Skip Two`);let t=nB-rB.depth;for(let n of iB){let r=n===0,i=yz+rB.height-(r?aB:0);e.solid(`unit`,K(n-rB.width/2,yz,t,n+rB.width/2,i,nB),{name:`Skip Two unit`}),r&&e.hurdle(K(n-rB.width/2,i,t,n+rB.width/2,yz+rB.height,nB),{name:`Skip Two unit bar`})}e.node(0,yz,nB+fL,{interact:!0,label:`unit`}),e.node(0,yz,gz+dL,{jump:!0,label:`the Rise`})}function uB(e){dB(e,wz,bz,`The Rise`),aR(e,Tz,_z,bz),TL(e,`Rise`,wz,eB);let t=wz.x0+oL,n=wz.z0+oL;e.solid(`mast`,K(t,bz,n,t+oB.width,bz+oB.height,n+oB.width),{name:`Rise mast`}),e.node(0,bz,vz+dL,{jump:!0,label:`the Plunge`})}function dB(e,t,n,r,i=[]){e.building(t,n,{name:r}),e.edges(t,n,{sides:[`w`,`e`,`n`],height:aL,thickness:oL,openings:{w:i},thresholds:{n:[Tz]},name:`${r} parapet`})}var fB=-3.7,pB=vL,mB=Q(-9.6,-144.5,9.6,-126.5),hB=s1(0,fB,-132.5),gB=Q(-1.2,-156.5,1.2,mB.z0),_B=[gB.x0,gB.x1],vB=.6,yB=.6,bB=3.6,xB=fR(_B),SB=gB.z0,CB=_L,wB=-8.4,TB=-4.8,EB=38.4,eV=bL,tV=(SB+CB)/2,nV=SB-tV,rV=tV-CB,iV=yB,aV={name:`Vent V1`,x0:14.4,x1:17.4,floor:fB,clearance:1.2,top:3.2,hood:!1},oV={name:`Vent V2`,x0:26.4,x1:30.6,floor:fB,clearance:1.1,top:3.2,hood:!1},sV={name:`Vent V3`,x0:43.2,x1:46.2,floor:pB,clearance:1.1,top:5,hood:!0},cV=1.2,lV={size:1.2,height:6,gap:.3};function uV(e){e.building(mB,fB,{name:`Spool`}),TL(e,`Spool`,mB,hB),e.edges(mB,fB,{sides:[`w`,`e`,`n`],height:aL,thickness:oL,openings:{n:[pR(_B)]},name:`Spool parapet`}),mR(e,mB,fB,_B,`Thread mouth rail`)}function dV(e){e.deck(gB,fB,vB,{name:`The Thread`});let t=gB.z1+bB;e.lane(Q(-.3,gB.z0,yB/2,t),fB,bI.north),e.node(0,fB,t,{label:`Thread dashes`}),e.node(0,fB,gB.z0,{label:`Thread end`})}function fV(e){e.building(Q(wB,CB,EB,SB),fB,{name:`Exchange podium, upper floor`}),e.building(Q(EB,CB,eV,SB),pB,{name:`Exchange podium, lower floor`}),e.wall(Q(wB,CB,TB,SB),fB,.2999999999999998,{climbable:!1,name:`plant block`});let t=e=>[e.x0,e.x1];e.edges(Q(TB,CB,EB,SB),fB,{sides:[`s`],height:aL,thickness:oL,openings:{s:[xB,t(aV),t(oV)]},name:`podium parapet`}),e.edges(Q(TB,CB,18,SB),fB,{sides:[`n`],height:aL,thickness:oL,openings:{n:[t(aV)]},name:`podium parapet`});let n=eV-lV.size;e.edges(Q(EB,CB,n,SB),pB,{sides:[`s`],height:aL,thickness:oL,openings:{s:[t(sV)]},name:`podium parapet`});for(let t=0;t<2;t++){let r=SB-t*(lV.size+lV.gap);e.solid(`pipe`,K(n,pB,r-lV.size,eV,pB+lV.height,r),{tone:`alt`,climbable:!1,name:`exhaust stack`})}}function pV(e,t){let n=t.floor+t.clearance,r=t.floor+t.top;e.solid(`duct`,K(t.x0,n,CB,t.x1,r,SB),{...uL,name:t.name}),e.wall(Q(t.x0,SB-cV,t.x1,SB),t.floor,n,{...uL,tone:`alt`,name:`${t.name} riser`}),e.wall(Q(t.x0,CB,t.x1,CB+cV),t.floor,n,{...uL,tone:`alt`,name:`${t.name} riser`}),rR(e,`e`,t.x0,tV,n,`${t.name} fringe`),t.hood&&e.solid(`panel`,K(t.x0-nR,n+tR,tV-sL,t.x0,r,tV+sL),{...uL,tone:`metal`,name:`${t.name} hood`})}function mV(e,t){pV(e,t),e.node(t.x0-pL,t.floor,tV,{slide:!0,label:t.name}),e.node(t.x1+mL,t.floor,tV,{radius:0,label:`${t.name} exit`})}function hV(e){e.hint(iL(Q(oV.x1,CB,EB,SB),fB),[`C`,`Ctrl`],`Run off the step and hold slide`,{until:`slide`,either:!0}),pV(e,sV),e.node(39.6,pB,tV,{slide:!0,label:`drop-slide`}),e.node(sV.x1+mL,pB,tV,{radius:0,label:`${sV.name} exit`})}function gV(e){_V(e,cL-rV,CB,rV,180,90,pB,`turn north`);let t=iV/2,n=sV.x1+mL+iV;e.lane(Q(n,tV-t,cL+t,tV+t),pB,bI.east),e.lane(Q(cL-t,CB,cL+t,tV-t),pB,bI.north)}function _V(e,t,n,r,i,a,o,s){for(let c=1;c<=3;c++){let l=(i+(a-i)*c/3)*Math.PI/180;e.node(t+r*Math.sin(l),o,n-r*Math.cos(l),c===3?{label:s}:{})}}var vV=Q(bL,xL.z0,79.2,-151),yV=bL,bV=yL,xV=vL-1.8,SV=.9,CV=-179.3,wV=-182.3,TV=-185.3,EV=-194.3,eH=-204.8,tH=-217,nH=xL.z1,rH={clearance:1.1,top:3.2},iH=7.5,aH={wallX:yV,deckSide:`w`,deckY:vL,lead:4},oH={...aH,lip:EV,farEdge:eH,label:`the Bay`},sH={...aH,lip:tH,farEdge:nH,label:`the void`};function cH(e){lH(e,e.section(`Sideline`).number-1),uH(e),function(e){let t=Q(bV,tH,yV,eH);e.building(t,vL,{name:`Longwall terrace, north`}),dH(e,t,[`w`,`n`],`Longwall terrace parapet`),xR(e,sH)}(e),e.building(Q(18,EV,bV,_L),4,{name:`Exchange`,climbable:!1}),e.building(vV,3,{name:`Longwall`,style:`blank`,climbable:!1})}function lH(e,t){let n=Q(bV,EV,yV,_L);e.building(n,vL,{name:`Longwall terrace, south`});let r=vL+rH.clearance;e.solid(`duct`,K(bV,r,wV,yV,vL+rH.top,CV),{...uL,name:`Ticket Slot`}),rR(e,`n`,CV,cL,r,`Ticket Slot fringe`),e.node(cL,vL,CV+pL,{slide:!0,section:t,label:`Ticket Slot`}),e.node(cL,vL,wV-mL,{radius:0,section:t,label:`Ticket Slot exit`}),TL(e,`Longwall`,n,s1(cL,vL,TV),{from:wV,toward:bR(oH),height:iH}),e.hint(iL(Q(bV,tH,yV,-186.8),vL,4,-.05),[`Space`,`W`],`Jump by the wall and hold forward to run along it`,{until:`wallrun`}),dH(e,n,[`n`],`Longwall terrace parapet`)}function uH(e){let t=Q(bV,eH,yV,EV);e.building(t,xV,{name:`The Bay`});let n=Q(bV,eH,bV+oL,EV);e.wall(n,xV,vL,{name:`Bay end wall`}),e.box(`parapet`,n,vL,vL+aL,{climbable:!1,name:`Bay end parapet`}),xR(e,oH),e.hint(iL(t,xV,SV),[`Space`,`W`],`Jump at the wall and hold forward to climb`,{until:`climb`})}function dH(e,t,n,r){e.edges(t,vL,{sides:n,height:aL,thickness:oL,thresholds:{n:[yR(yV,`w`)]},name:r})}var fH=-5.4,pH=s1(60,fH,-232.6),mH=-239.8,hH=[cL,xL.x1],gH=[56.4,61.2],_H=Q(43.2,-289.4,52.8,-251),vH=Q(52.8,-270.2,62.4,-251),yH=fH,bH={south:-255,depth:3,clearance:1.2,top:3.2,plinth:.6},xH=1.5,SH=Q(_H.x1-oL,-297.7,62.4,vH.z0-12),CH=-5.9,wH=s1(55.2,CH,SH.z1-3.6),TH=[54,58.8],EH={width:2.1,length:3.3,height:1},eU={wallX:vH.x0,deckSide:`e`,deckY:yH,lip:vH.z0,farEdge:SH.z1,lead:6,label:`fin wall run`},tU=Q(52.8,-309.1,62.4,-300.7),nU=-4.1,rU=Q(56.4,-321.1,58.8,-309.1),iU=[rU.x0,rU.x1],aU=3,oU={rise:1,depth:6,count:4},sU=e=>SL+(oU.count-e)*oU.depth,cU=3;function lU(e){e.section(`Interchange`),function(e){e.building(xL,fH,{name:`Farside`}),e.edges(xL,fH,{sides:[`w`,`n`],height:aL,thickness:oL,thresholds:{n:[gH]},name:`Farside parapet`}),TL(e,`Farside`,xL,pH);let t=sR(e,xL.x0+oL,xL.x1,mH,fH,hH,`Farside barrier`);e.node(60.9,fH,t,{interact:!0,label:`Farside barrier`}),e.node(59.4,fH,xL.z0+dL,{jump:!0,label:`Farside gap`})}(e),uU(e),dU(e),fU(e),pU(e)}function uU(e){e.building(_H,1,{name:`Fin`,style:`blank`,climbable:!1}),e.building(vH,yH,{name:`Fin deck`});let t=vH.x0,n=bH.south-bH.depth,r=yH+bH.clearance;e.solid(`duct`,K(t,r,n,vH.x1,yH+bH.top,bH.south),{...uL,name:`Vent V5`}),e.wall(Q(vH.x1-bH.plinth,n,vH.x1,bH.south),yH,r,{...uL,tone:`alt`,name:`Vent V5 plinth`}),rR(e,`n`,bH.south,cL,r,`Vent V5 fringe`),e.hint(iL(Q(xL.x0,bH.south,xL.x1,mH),fH),[`C`,`Ctrl`],`Hold slide as you land`,{until:`slide`,either:!0}),e.node(58.8,yH,vH.z1+xH,{slide:!0,label:`land sliding`}),e.node(57.9,yH,n-mL,{radius:0,label:`Vent V5 exit`}),e.edges(vH,yH,{sides:[`e`,`n`],height:aL,thickness:oL,openings:{e:[[n,bH.south]]},thresholds:{n:[yR(t,`e`)]},name:`Fin deck parapet`}),xR(e,eU)}function dU(e){e.building(SH,CH,{name:`Underfin`}),e.edges(SH,CH,{sides:[`w`,`e`,`n`],height:aL,thickness:oL,openings:{w:[[_H.z0,SH.z1]]},thresholds:{n:[TH]},name:`Underfin parapet`}),TL(e,`Underfin`,SH,wH,{totem:`east`}),e.hint(iL(Q(SH.x0,SH.z0,SH.x1,wH.z-.7),CH),[`Space`,`W`],`Jump at the ledge and keep holding forward`,{until:`climb`,afterFalls:1});let t=SH.x1-oL,n=SH.z0+oL;e.solid(`unit`,K(t-EH.width,CH,n,t,CH+EH.height,n+EH.length),{tone:`alt`,name:`Underfin unit`}),e.node((TH[0]+TH[1])/2,CH,SH.z0+dL,{jump:!0,label:`ledge catch`})}function fU(e){e.building(tU,nU,{name:`Catch roof`}),e.edges(tU,nU,{sides:[`w`,`e`,`n`],height:aL,thickness:oL,openings:{n:[pR(iU)]},name:`Catch roof parapet`}),mR(e,tU,nU,iU,`Pipe bridge mouth rail`),aR(e,TH,tU.z1,nU);let t=(rU.x1-rU.x0)/aU;for(let n=0;n<aU;n++){let r=rU.x0+n*t;e.solid(`pipe`,K(r,nU-t,rU.z0,r+t,nU,rU.z1),{tone:`signal`,style:`along`,name:`Pipe bridge`})}e.node(cL,nU,rU.z1+2.5,{label:`bridge mouth`})}function pU(e){let t={height:aL,thickness:oL,name:`Stair parapet`},n=Q(CL,sU(0),66,rU.z0);e.building(n,nU,{name:`Stair foot`}),e.edges(n,nU,{...t,sides:[`w`,`e`,`s`],openings:{s:[fR(iU)]}});for(let n=0;n<oU.count;n++){let r=sU(n),i=nU+(n+1)*oU.rise,a=Q(CL,sU(n+1),66,r);e.building(a,i,{name:`Stair tread ${n+1}`}),e.edges(a,i,{...t,sides:[`w`,`e`]}),aR(e,lL,r,i),e.node(cL,i,r,{jump:!0,radius:cU,label:`Stair bound ${n+1}`})}e.node(cL,nU+oU.count*oU.rise,SL,{jump:!0,radius:cU,label:`the Crest`})}var mU=SL,hU=-364.3,gU=-380.8,_U=-397.8,vU=-420.8,yU=-438,bU=-453.3,xU=2.1,SU=-.3,CU=-2.7,wU=-5.1,TU=-6.1,EU=-7.6,eW=-10.6,tW=Q(CL,hU,66,mU),nW=Q(51.6,gU,63.6,-368.8),rW=Q(51.6,_U,63.6,-385.8),iW=Q(49.2,vU,66,-402.8),aW=Q(51.6,yU,63.6,-424.8),oW=Q(52.8,bU,62.4,-442.5),sW=Q(40.8,-491.9,72,-458.3),cW=s1(cL,xU,-354.7),lW=s1(cL,wU,-408.8),uW={width:.45,height:14.4,offset:6.6,z:-358.2},dW={thickness:.6,stem:2.4,stub:1.2},fW=-413.6,pW={offset:2.4,z:-472.7,width:9.6,thickness:.6,height:72},mW={size:3.6,below:4.8},hW={width:3,height:4.2,outline:.3},gW={z:-464.9,radii:[1.5,3,4.5],band:.45},_W=.02,vW=.1;function yW(e){e.section(`Express`),bW(e),xW(e),function(e){e.building(iW,wU,{name:`Runway One`}),e.edges(iW,wU,{sides:[`w`,`e`,`n`],height:aL,thickness:oL,thresholds:{n:[lL]},name:`Runway One parapet`}),TL(e,`Runway`,iW,lW);let t=sR(e,iW.x0+oL,iW.x1-oL,fW,wU,lL,`Runway barrier`);e.node(cL,wU,t,{interact:!0,label:`Runway barrier`}),e.node(cL,wU,vU+dL,{jump:!0,label:`Runway One gap`})}(e),SW(e),CW(e)}function bW(e){e.building(tW,xU,{name:`Mast Top`}),aR(e,lL,mU,xU),e.edges(tW,xU,{sides:[`w`,`e`,`n`],height:aL,thickness:oL,thresholds:{n:[lL]},name:`Mast Top parapet`}),TL(e,`Mast Top`,tW,cW);for(let t of[-1,1]){let n=cL+t*uW.offset;e.solid(`mast`,K(n-uW.width/2,xU,uW.z-uW.width/2,n+uW.width/2,xU+uW.height,uW.z+uW.width/2),{name:`Mast Top mast`})}e.node(cL,xU,hU+dL,{jump:!0,label:`first plunge`})}function xW(e){wW(e,nW,SU,`Pier One`),e.node(cL,SU,gU+dL,{jump:!0,label:`second plunge`}),wW(e,rW,CU,`Pier Two`),e.node(cL,CU,_U+dL,{jump:!0,label:`third plunge`})}function SW(e){TW(e,aW,TU,`Runway Two`),e.node(cL,TU,yU+dL,{jump:!0,label:`Runway Two gap`}),TW(e,oW,EU,`Runway Three`),e.node(cL,EU,bU+dL,{jump:!0,label:`final leap`})}function CW(e){e.building(sW,eW,{name:`Terminus deck`}),e.edges(sW,eW,{sides:[`w`,`e`,`n`],height:aL,thickness:oL,name:`Terminus parapet`});let t=eW+pW.height,n=eW+hW.height,r=pW.thickness/2,i=pW.width/2,a=cL+pW.offset,o=pW.z,s=o+r,c=o-r,l=a-i,u=a+i,d=e=>[e-hW.width/2,e+hW.width/2],[f,p]=d(cL),[m,h]=d(a+pW.offset),g={tone:`signal`,style:`plain`,climbable:!1,wallRun:!1,name:`Terminus`};e.wall(Q(l,c,u,s),n,t,g);for(let[t,r]of[[l,f],[p,m],[h,u]])e.wall(Q(t,c,r,s),eW,n,g);e.wall(Q(a-r,s,a+r,s+i-r),eW,t,g),e.wall(Q(a-r,c-i+r,a+r,c),eW,t,g);let _=mW.size/2,v=t-mW.below-_,y=v+mW.size,b=pW.offset,x={style:`terminus-disc`};e.decorate(`custom`,K(a-b-_,v,s,a-b+_,y,s+_W),`white`,{...x,yaw:bI.south}),e.decorate(`custom`,K(a+b-_,v,c-_W,a+b+_,y,c),`white`,{...x,yaw:bI.north}),e.decorate(`custom`,K(a+r,v,o+b-_,a+r+_W,y,o+b+_),`white`,{...x,yaw:bI.east}),e.decorate(`custom`,K(a-r-_W,v,o-b-_,a-r,y,o-b+_),`white`,{...x,yaw:bI.west});for(let t of gW.radii)e.decorate(`marking`,K(cL-t,eW,gW.z-t,cL+t,-10.58,gW.z+t),`signal`,{style:`ring`,stroke:gW.band,yaw:bI.north});let S=(t,n,r,i)=>{e.decorate(`marking`,K(t,n,s,r,i,s+_W),`white`,{style:`band`,yaw:bI.south})};S(f-hW.outline,eW,f,n+hW.outline),S(p,eW,p+hW.outline,n+hW.outline),S(f,n,p,n+hW.outline);let C=q.HULL_HALF_WIDTH;e.finish(K(f+C,-11.1,c+vW,h-C,n,s-C),s1(cL,eW,o),bI.north),e.node(cL,eW,gW.z,{label:`Terminus rings`}),e.node(cL,eW,o,{label:`Terminus doorway`})}function wW(e,t,n,r){e.deck(t,n,dW.thickness,{name:r});let i=n-dW.thickness;e.box(`wall`,nL((t.x0+t.x1)/2,(t.z0+t.z1)/2,dW.stem,dW.stem),i-260,i,{climbable:!1,wallRun:!1,name:`${r} stem`}),e.edges(t,n,{sides:[`n`],height:aL,thickness:oL,openings:{n:[[t.x0,lL[0]-dW.stub],[lL[1]+dW.stub,t.x1]]},thresholds:{n:[lL]},name:`${r} stub`})}function TW(e,t,n,r){e.building(t,n,{name:r}),e.edges(t,n,{sides:[`n`],height:aL,thickness:oL,thresholds:{n:[lL]},name:`${r} parapet`})}var EW=1.1,eG=.1,tG=2,nG=-28,rG=1.6,iG=.02,aG={width:2,height:1.2},oG=4.6,sG={inner:4.8,width:1.8,length:3,gap:1.2,first:3},cG={diameter:2.6,height:3},lG=2,uG={width:1.1,height:2.1,proud:.08},dG=.3,fG={width:.7,height:.6};function pG(e,t,n,r,i=`comb`){e.building(t,n,{...uL,style:i,name:r})}function mG(e,t,n,r,i,a=EW){let o=(t.x1-t.x0-eG*(r-1))/r;for(let s=0;s<r;s++){let r=t.x0+s*(o+eG);e.box(`unit`,Q(r,t.z0,r+o,t.z1),n,n+a,{...uL,name:i})}}function hG(e,t,n){e.deckMarking(t,n,`glass`,`band`)}function gG(e,t,n,r,i,a=bI.north){let o=a===bI.north?nL(n,r,aG.width,aG.height):nL(n,r,aG.height,aG.width);e.deckLabel(o,i,t,`base`,a)}function _G(e,t,n,r,i=cG.height,a=cG.diameter){let o=a/2;e.decorate(`tank`,K(t-o,r,n-o,t+o,r+i,n+o),`metal`)}function vG(e,t,n,r,i){let a=lG/2;e.decorate(`mast`,K(t-a,r,n-a,t+a,r+i,n+a),`dark`)}function yG(e,t,n,r,i,a){e.solid(`pipe`,K(t,i,r-dG,n,i+dG,r),{...uL,tone:`alt`,name:a})}var bG={x:-9.3,ahead:10,width:1.8,depth:.5,height:3.8};function xG(e){let t=SR.x1-cR.thickness-tG,n=SR.z1-cR.thickness-tG;mG(e,Q(t-5.6,n-2.4,t,n),0,2,`Platform One unit`);let r=nL(bG.x,-bG.ahead,bG.width,bG.depth);e.box(`block`,r,0,0+bG.height,{...uL,tone:`alt`,name:`line-map pylon`}),e.decorate(`label`,K(bG.x-.5,2.5,r.z1,bG.x+.5,3.5,r.z1+iG),`dark`,{text:`M`,yaw:bI.south}),e.decorate(`label`,K(bG.x-.6,2.05,r.z1,bG.x+.6,2.35,r.z1+iG),`dark`,{text:`LINE M`,yaw:bI.south}),gG(e,`A1`,bG.x,r.z1+1.65,0);for(let t of[-1,1])for(let n=0;n<3;n++){let r=-(sG.first+n*(sG.length+sG.gap));hG(e,Q(t*sG.inner,r-sG.length,t*(sG.inner+sG.width),r),0)}let i=Q(SR.x1+6.6,SR.z0+2.8,SR.x1+24.6,SR.z1-7.6),a=9.5;pG(e,i,a,`depot block`),_G(e,i.x0+3,i.z0+6,a),_G(e,i.x0+3,i.z0+9.4,a),vG(e,i.x0+11,i.z1-9,a,9),pG(e,Q(SR.x0-30.6,xz.z0+1.2,SR.x0-12.6,SR.z1-3.6),6,`west row, block one`,`grid`)}function SG(e){for(let t of[-1,1])hG(e,Q(t*sG.inner,xz.z0+2.8,t*(sG.inner+sG.width),xz.z0+7.6),0);gG(e,`A2`,sG.inner+sG.width+2.6,xz.z1-2.2,0);let t=xz.x0+cR.thickness;e.solid(`duct`,K(t,0,xz.z0+oL,t+fG.width,0+fG.height,xz.z1-tG),{...uL,name:`Annex duct run`});let n=Sz.x0+tB.width,r=Sz.z1-tB.length/2;e.solid(`door`,K(n,yz,r-uG.width/2,n+uG.proud,yz+uG.height,r+uG.width/2),{...uL,name:`Skip One bulkhead door`}),gG(e,`B1`,oG,Sz.z1-2.6,yz),gG(e,`B2`,oG,Cz.z1-2.6,yz),gG(e,`B3`,oG,wz.z1-2.6,bz);let i=Q(Sz.x0-31.6,Sz.z0+1.7,Sz.x0-15.6,Sz.z1-3.3);pG(e,i,yz+11.5,`west row, block two`),_G(e,i.x1-2.6,i.z1-3,yz+11.5);let a=Q(Cz.x0-36.8,wz.z0+1.5,Cz.x0-17.8,Cz.z1-2.3);pG(e,a,yz+8.5,`west row, block three`),vG(e,a.x1-4,a.z0+8,yz+8.5,8)}function CG(e){let t=mB.x1-oL,n=mB.z0+oL,r=mB.z1-2.4,i=.45;for(let a=0;a<2;a++){let o=t-a*.5;e.solid(`pipe`,K(o-i,fB,n,o,fB+i,r),{...uL,tone:`alt`,name:`Spool pipe run`})}e.box(`block`,Q(t-2*i-eG/2,r,t,r+1),fB,fB+.9,{...uL,name:`Spool valve cabinet`}),gG(e,`B4`,oG,mB.z1-2.6,fB);let a=Q(gB.x1+3.8,SB+tG,gB.x1+29.8,mB.z0-tG);pG(e,a,nG,`roof under the Thread`,`grid`),mG(e,Q(a.x0+3,a.z0+2.4,a.x0+9.2,a.z1-2.4),nG,2,`unit under the Thread`,rG),hG(e,Q(a.x0+12,a.z0+1.6,a.x0+14,a.z1-1.6),nG),hG(e,Q(a.x0+15.2,a.z0+1.6,a.x0+17.2,a.z1-1.6),nG),_G(e,a.x1-4,a.z0+4,nG,rG,3.2),pG(e,Q(mB.x0-26.4,mB.z0+.5,mB.x0-14.4,mB.z1-2.5),fB+12.2,`west row, block four`,`sheet`);let o=Q(wB-35.6,CB-18.7,wB-17.6,SB-1);pG(e,o,fB+12.7,`west row, block five`),_G(e,o.x1-3,o.z1-4,fB+12.7);let s=fB+4,c=(wB+TB)/2;_G(e,c,SB-3.4,s,2.4,2.4),_G(e,c,SB-6.6,s,2.4,2.4),vG(e,c,CB+3.2,s,7),gG(e,`C1`,9.75,SB-2.7,fB,bI.east);let l=(t,n,r)=>{mG(e,Q(t,CB,n,CB+2.4),fB,r,`podium unit`),e.solid(`pipe`,K(n-1.2,fB+EW,CB,n-1.2+dG,4,CB+dG),{...uL,tone:`alt`,name:`podium riser`})};l(18+tG,oV.x0-tG,2),l(oV.x1+tG,EB-tG,1);let u=SB-oL;yG(e,aV.x1+tG,oV.x0-tG,u,fB,`podium pipe`),yG(e,oV.x1+tG,EB-tG,u,fB,`podium pipe`);let d=sV.x1+tG,f=d+3.6;mG(e,Q(d,u-2.4,f,u),pB,1,`lower floor unit`),yG(e,f,eV-lV.size,u,pB,`stack feed pipe`);let p=Q(18,EV,yL,_L);_G(e,p.x1-6.8,p.z1-3.2,4),_G(e,p.x1-3.4,p.z1-3.2,4),vG(e,p.x1-11,p.z1-3,4,7)}function wG(e){for(let t=0;t<3;t++)_G(e,vV.x0+4,vV.z1-5-t*4.4,3,3,3.4);let t=Q(vV.x1+4.8,vV.z1-64,vV.x1+24.8,vV.z1-14);pG(e,t,22,`tower behind the Longwall`,`sheet`),vG(e,t.x0+5,t.z1-6,22,10),pG(e,Q(vV.x0+3.6,vV.z1+4,vV.x0+27.6,vV.z1+33),pB+11.9,`block south of the Longwall`,`grid`)}function TG(e){let t=xL.x0+oL+tG,n=xL.z0+oL+tG;mG(e,Q(t,n,t+3.6,n+2.8),fH,2,`Farside unit`),gG(e,`E1`,t+1.8,xL.z1-1.8,fH),_G(e,_H.x0+2.4,_H.z1-2.6,1),_G(e,_H.x0+2.4,_H.z1-6,1),vG(e,_H.x0+2.4,_H.z1-10.5,1,6),pG(e,Q(vH.x1+17.6,vH.z0-5.8,vH.x1+35.6,vH.z1+1),fH+4.9,`block opposite the fin`);let r=Q(rU.x0-20,rU.z0+tG,rU.x1+24,rU.z1-tG);pG(e,r,nG,`roof under the pipe bridge`,`grid`),mG(e,Q(rU.x1+5,r.z0+2,rU.x1+11.2,r.z1-2),nG,2,`unit under the pipe bridge`,rG),hG(e,Q(rU.x0-9,r.z0+1.6,rU.x0-3,r.z0+3.2),nG),hG(e,Q(rU.x0-9,r.z1-3.2,rU.x0-3,r.z1-1.6),nG),_G(e,rU.x0-14,(r.z0+r.z1)/2,nG,rG,3.2),eK(e,Q(84,SL-.1,100,SL+31.9),xU-3.4,`roof east of the Stair`,`grid`)}function EG(e){gG(e,`F0`,tW.x1-2.6,tW.z1-2.6,xU),gG(e,`F3`,iW.x1-2.6,iW.z1-2.6,wU);let t=Q(nW.x1+3.4,rW.z0-2.2,nW.x1+13.4,nW.z1+.8);pG(e,t,nG,`roof below the piers, east`,`grid`),mG(e,Q(t.x0+2,t.z0+4,t.x0+8,t.z0+6.4),nG,2,`unit below the piers`,rG),hG(e,Q(t.x0+2.4,t.z0+12,t.x1-2.4,t.z0+14),nG),hG(e,Q(t.x0+2.4,t.z0+16,t.x1-2.4,t.z0+18),nG),_G(e,t.x0+5,t.z1-5,nG,rG,3.2);let n=Q(nW.x0-15.6,rW.z0-.2,nW.x0-3.6,nW.z1-1.2);pG(e,n,nG-1.5,`roof below the piers, west`),hG(e,Q(n.x0+3,n.z0+4,n.x1-3,n.z0+6),nG-1.5),hG(e,Q(n.x0+3,n.z0+9,n.x1-3,n.z0+11),nG-1.5),eK(e,Q(iW.x1+12,rW.z0-.2,iW.x1+28,nW.z1-3.2),wU+5.5,`roof east of the piers`,`comb`),eK(e,Q(iW.x0-33.2,rW.z0-2.2,iW.x0-15.2,nW.z1-3.2),wU+5.5,`roof west of the piers`,`grid`),pG(e,Q(iW.x1+14,iW.z0-25.2,iW.x1+30,iW.z0+10.8),wU+10.1,`block east of the runway`,`grid`),pG(e,Q(iW.x0-35.2,iW.z0-7.2,iW.x0-15.2,iW.z1-1.2),wU+10.1,`block west of the runway`),pG(e,Q(sW.x1+15,sW.z0-.1,sW.x1+31,sW.z1-3.7),eW+20.4,`glass tower east of the Terminus`,`sheet`),pG(e,Q(sW.x0-29,sW.z0-.1,sW.x0-13,sW.z1-3.7),eW+15.6,`glass tower west of the Terminus`,`sheet`)}function eK(e,t,n,r,i){pG(e,t,n,r,i),e.box(`block`,Q(t.x0+3,t.z0+3,t.x0+8,t.z0+7),n,n+1.8,{...uL,tone:`alt`,name:`${r}, penthouse`}),mG(e,Q(t.x0+3,t.z1-6,t.x0+9.2,t.z1-3.6),n,2,`${r}, unit`,rG),hG(e,Q(t.x1-6,t.z0+3,t.x1-3.6,t.z1-3),n)}var tK=`Line M: First Service`;function nK(){let e=new tL(tK);return function(e){e.section(`Departure`),lz(e),uz(e),dz(e),fz(e)}(e),function(e){e.section(`Skipline`),sB(e),cB(e),lB(e),uB(e)}(e),function(e){e.section(`Underline`),uV(e),dV(e),fV(e),function(e){_V(e,nV,SB,nV,270,360,fB,`turn east`)}(e),mV(e,aV),mV(e,oV),hV(e),gV(e)}(e),cH(e),lU(e),yW(e),function(e){xG(e),SG(e),CG(e),wG(e),TG(e),EG(e)}(e),e.build()}var $={east:1,west:2,top:4,bottom:8,south:16,north:32,all:63};function rK(e,t){let n=(e.minX+e.maxX)/2,r=(e.minY+e.maxY)/2,i=(e.minZ+e.maxZ)/2,a=e.maxX-e.minX,o=e.maxY-e.minY,s=e.maxZ-e.minZ;switch(t){case`east`:return{ox:e.maxX,oy:r,oz:i,ux:0,uy:0,uz:-1,vx:0,vy:1,vz:0,nx:1,ny:0,nz:0,width:s,height:o};case`west`:return{ox:e.minX,oy:r,oz:i,ux:0,uy:0,uz:1,vx:0,vy:1,vz:0,nx:-1,ny:0,nz:0,width:s,height:o};case`south`:return{ox:n,oy:r,oz:e.maxZ,ux:1,uy:0,uz:0,vx:0,vy:1,vz:0,nx:0,ny:0,nz:1,width:a,height:o};case`north`:return{ox:n,oy:r,oz:e.minZ,ux:-1,uy:0,uz:0,vx:0,vy:1,vz:0,nx:0,ny:0,nz:-1,width:a,height:o};case`top`:return{ox:n,oy:e.maxY,oz:i,ux:1,uy:0,uz:0,vx:0,vy:0,vz:-1,nx:0,ny:1,nz:0,width:a,height:s};case`bottom`:return{ox:n,oy:e.minY,oz:i,ux:1,uy:0,uz:0,vx:0,vy:0,vz:1,nx:0,ny:-1,nz:0,width:a,height:s}}}var iK={x:{ax:1,ay:0,az:0,e1x:0,e1y:1,e1z:0,e2x:0,e2y:0,e2z:1},y:{ax:0,ay:1,az:0,e1x:0,e1y:0,e1z:1,e2x:1,e2y:0,e2z:0},z:{ax:0,ay:0,az:1,e1x:0,e1y:1,e1z:0,e2x:-1,e2y:0,e2z:0}},aK=class{minX=1/0;minY=1/0;minZ=1/0;maxX=-1/0;maxY=-1/0;maxZ=-1/0;paused=!1;get isEmpty(){return this.minX>this.maxX}reset(){this.minX=this.minY=this.minZ=1/0,this.maxX=this.maxY=this.maxZ=-1/0,this.paused=!1}point(e,t,n){this.paused||(e<this.minX&&(this.minX=e),t<this.minY&&(this.minY=t),n<this.minZ&&(this.minZ=n),e>this.maxX&&(this.maxX=e),t>this.maxY&&(this.maxY=t),n>this.maxZ&&(this.maxZ=n))}box(e){this.point(e.minX,e.minY,e.minZ),this.point(e.maxX,e.maxY,e.maxZ)}};function oK(e){return e<.2?16:e<.6?28:e<2.4?48:64}var sK=400,cK=80,lK=class{probe;positions=[];normals=[];uvs=[];indices=[];vertexCount=0;farthestReading=0;constructor(e=null){this.probe=e}get triangleCount(){return this.indices.length/3}get indexCount(){return this.indices.length}get readingDistance(){return this.farthestReading}vertex(e,t,n,r,i,a){return this.positions.push(e,t,n),this.normals.push(r,i,a),this.probe?.point(e,t,n),this.vertexCount++}face(e,t,n,r){this.indices.push(e,t,n,e,n,r)}quad(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m){let h=this.vertex(e,t,n,f,p,m);this.vertex(r,i,a,f,p,m),this.vertex(o,s,c,f,p,m),this.vertex(l,u,d,f,p,m),this.face(h,h+1,h+2,h+3)}box(e,t=$.all){let{minX:n,minY:r,minZ:i,maxX:a,maxY:o,maxZ:s}=e;t&$.east&&this.quad(a,r,s,a,r,i,a,o,i,a,o,s,1,0,0),t&$.west&&this.quad(n,r,i,n,r,s,n,o,s,n,o,i,-1,0,0),t&$.top&&this.quad(n,o,s,a,o,s,a,o,i,n,o,i,0,1,0),t&$.bottom&&this.quad(n,r,i,a,r,i,a,r,s,n,r,s,0,-1,0),t&$.south&&this.quad(n,r,s,a,r,s,a,o,s,n,o,s,0,0,1),t&$.north&&this.quad(a,r,i,n,r,i,n,o,i,a,o,i,0,0,-1)}rect(e,t,n,r,i,a=0){let o=e.ox+e.nx*a,s=e.oy+e.ny*a,c=e.oz+e.nz*a;this.quad(o+e.ux*t+e.vx*n,s+e.uy*t+e.vy*n,c+e.uz*t+e.vz*n,o+e.ux*r+e.vx*n,s+e.uy*r+e.vy*n,c+e.uz*r+e.vz*n,o+e.ux*r+e.vx*i,s+e.uy*r+e.vy*i,c+e.uz*r+e.vz*i,o+e.ux*t+e.vx*i,s+e.uy*t+e.vy*i,c+e.uz*t+e.vz*i,e.nx,e.ny,e.nz)}letteringRect(e,t,n,r,i,a=0){this.rect(e,t,n,r,i,a),this.uvs.push(0,0,1,0,1,1,0,1);let o=Math.abs(e.ny)>.5?cK:sK;this.farthestReading=Math.max(this.farthestReading,Math.abs(i-n)*o)}plate(e,t,n,r,i,a,o){this.rect(e,t,n,r,i,a),o.plateEdge(e,t,n,r,n,a,-e.vx,-e.vy,-e.vz),o.plateEdge(e,r,n,r,i,a,e.ux,e.uy,e.uz),o.plateEdge(e,r,i,t,i,a,e.vx,e.vy,e.vz),o.plateEdge(e,t,i,t,n,a,-e.ux,-e.uy,-e.uz)}plateEdge(e,t,n,r,i,a,o,s,c){let l=e.ox+e.ux*t+e.vx*n,u=e.oy+e.uy*t+e.vy*n,d=e.oz+e.uz*t+e.vz*n,f=e.ox+e.ux*r+e.vx*i,p=e.oy+e.uy*r+e.vy*i,m=e.oz+e.uz*r+e.vz*i,h=e.nx*a,g=e.ny*a,_=e.nz*a;this.quad(l,u,d,f,p,m,f+h,p+g,m+_,l+h,u+g,d+_,o,s,c)}ring(e,t,n,r,i,a=0,o=oK(i)){let s=e.ox+e.nx*a+e.ux*t+e.vx*n,c=e.oy+e.ny*a+e.uy*t+e.vy*n,l=e.oz+e.nz*a+e.uz*t+e.vz*n;if(r<=0){let t=this.vertex(s,c,l,e.nx,e.ny,e.nz);for(let n=0;n<=o;n++){let r=n/o*Math.PI*2,a=Math.cos(r)*i,u=Math.sin(r)*i;this.vertex(s+e.ux*a+e.vx*u,c+e.uy*a+e.vy*u,l+e.uz*a+e.vz*u,e.nx,e.ny,e.nz),n>0&&this.indices.push(t,t+n,t+n+1)}return}let u=this.vertexCount;for(let t=0;t<=o;t++){let n=t/o*Math.PI*2,a=Math.cos(n),d=Math.sin(n);for(let t of[r,i]){let n=a*t,r=d*t;this.vertex(s+e.ux*n+e.vx*r,c+e.uy*n+e.vy*r,l+e.uz*n+e.vz*r,e.nx,e.ny,e.nz)}if(t>0){let e=u+t*2;this.face(e-2,e-1,e+1,e)}}}tube(e,t,n,r,i,a,o,s,c=0,l=Math.PI*2,u=oK(Math.max(o,s))){let d=this.vertexCount;for(let f=0;f<=u;f++){let p=c+(l-c)*f/u,m=Math.cos(p),h=Math.sin(p),g=e.e1x*m/o+e.e2x*h/s,_=e.e1y*m/o+e.e2y*h/s,v=e.e1z*m/o+e.e2z*h/s,y=Math.hypot(g,_,v);g/=y,_/=y,v/=y;let b=t+e.e1x*m*o+e.e2x*h*s,x=n+e.e1y*m*o+e.e2y*h*s,S=r+e.e1z*m*o+e.e2z*h*s;if(this.vertex(b+e.ax*i,x+e.ay*i,S+e.az*i,g,_,v),this.vertex(b+e.ax*a,x+e.ay*a,S+e.az*a,g,_,v),f>0){let e=d+f*2;this.face(e-2,e,e+1,e-1)}}}tubeCap(e,t,n,r,i,a,o,s,c=oK(Math.max(a,o))){let l=t+e.ax*i,u=n+e.ay*i,d=r+e.az*i,f=e.ax*s,p=e.ay*s,m=e.az*s,h=this.vertex(l,u,d,f,p,m);for(let t=0;t<=c;t++){let n=s*t*Math.PI*2/c,r=Math.cos(n)*a,i=Math.sin(n)*o;this.vertex(l+e.e1x*r+e.e2x*i,u+e.e1y*r+e.e2y*i,d+e.e1z*r+e.e2z*i,f,p,m),t>0&&this.indices.push(h,h+t,h+t+1)}}strut(e,t,n,r,i,a,o){let s=r-e,c=i-t,l=a-n,u=Math.hypot(s,c,l);if(u<1e-4)return;s/=u,c/=u,l/=u;let d=Math.hypot(s,l),f=d>.01?-l/d:1,p=d>.01?s/d:0,m=c*p-l*0,h=l*f-s*p,g=s*0-c*f,_=o/2,v=[[f,0,p,m,h,g],[m,h,g,-f,-0,-p],[-f,-0,-p,-m,-h,-g],[-m,-h,-g,f,0,p]];for(let[o,s,c,l,u,d]of v){let f=o*_,p=s*_,m=c*_,h=l*_,g=u*_,v=d*_;this.quad(e+f-h,t+p-g,n+m-v,e+f+h,t+p+g,n+m+v,r+f+h,i+p+g,a+m+v,r+f-h,i+p-g,a+m-v,o,s,c)}}append(e){let t=this.vertexCount;for(let t of e.positions)this.positions.push(t);for(let t of e.normals)this.normals.push(t);for(let t of e.uvs)this.uvs.push(t);for(let n of e.indices)this.indices.push(n+t);this.vertexCount+=e.vertexCount,this.farthestReading=Math.max(this.farthestReading,e.farthestReading)}toGeometry(){let e=new yo;e.setAttribute(`position`,new to(new Float32Array(this.positions),3)),e.setAttribute(`normal`,new to(new Float32Array(this.normals),3)),this.uvs.length===this.vertexCount*2&&this.vertexCount>0&&e.setAttribute(`uv`,new to(new Float32Array(this.uvs),2));let t=this.vertexCount>65535?Uint32Array:Uint16Array;return e.setIndex(new to(new t(this.indices),1)),e.computeBoundingSphere(),e.computeBoundingBox(),e}},uK=72,dK=6e3,fK=.05,pK=class{xs=[];zs=[];travelled=[];alongX;origin;constructor(e){let t=0;for(let n of e.route){let e=this.xs.length-1;if(e>=0){let r=Math.hypot(n.x-this.xs[e],n.z-this.zs[e]);if(r<.001)continue;t+=r}this.xs.push(n.x),this.zs.push(n.z),this.travelled.push(t)}let{bounds:n}=e;this.alongX=n.maxX-n.minX>n.maxZ-n.minZ,this.origin=this.alongX?n.minX:n.minZ}indexAt(e,t){let n=this.xs.length;if(n<2){let n=(this.alongX?e:t)-this.origin;return Number.isFinite(n)?Math.max(0,Math.floor(n/uK)):0}let r=1/0,i=0;for(let a=1;a<n;a++){let n=this.xs[a-1],o=this.zs[a-1],s=this.xs[a]-n,c=this.zs[a]-o,l=s*s+c*c,u=Math.min(1,Math.max(0,((e-n)*s+(t-o)*c)/l)),d=e-(n+s*u),f=t-(o+c*u),p=d*d+f*f;p<r&&(r=p,i=this.travelled[a-1]+Math.sqrt(l)*u)}return Math.floor(i/uK)}};function mK(e,t){let n=new la;for(let t of e)t.geometry.boundingBox&&n.union(t.geometry.boundingBox);let{center:r,radius:i}=n.getBoundingSphere(new co),a=new fi;a.matrixAutoUpdate=!1;for(let t of e)t.geometry.translate(-r.x,-r.y,-r.z),a.add(t);let o=new ts;return o.position.copy(r),o.matrixAutoUpdate=!1,o.updateMatrix(),o.addLevel(a,0),o.addLevel(new di,i+t,fK),o}var hK=class{materials;probe;chunks;chunk=0;batches=new Map;facadeParts=new Map;decalParts=[];geometries=[];roots=[];constructor(e,t,n=!1){this.materials=e,this.chunks=new pK(t),this.probe=n?new aK:null}moveTo(e,t){this.chunk=this.chunks.indexAt(e,t)}writer(e,t=`cast`){return this.chunkWriter(`${e.uuid}:${t}`,e,t,!1)}lettering(e){return this.chunkWriter(`${e.uuid}:lettering`,e,`receive`,!0)}chunkWriter(e,t,n,r){let i=this.batches.get(e);i||(i={material:t,role:n,lettering:r,writers:new Map},this.batches.set(e,i));let a=i.writers.get(this.chunk);return a||(a=new lK(this.probe),i.writers.set(this.chunk,a)),a}facade(e,t){let n=this.facadeParts.get(this.chunk);n||(n=[],this.facadeParts.set(this.chunk,n)),n.push(TF(e,t)),this.probe?.box(e)}contactShadow(e,t,n,r){let i=eI(e.minX,e.minZ,e.maxX,e.maxZ,t,n);_K(i,e,n,r),this.decalParts.push(i)}build(e){for(let t of this.batches.values())if(t.lettering)for(let n of t.writers.values()){if(n.triangleCount===0)continue;let r=this.createMesh(n.toGeometry(),t.material,t.role);this.add(e,mK([r],n.readingDistance))}else for(let n of gK(t.writers,e=>e.triangleCount,(e,t)=>e.append(t)))this.addMesh(e,n.toGeometry(),t.material,t.role);this.batches.clear();let t=e=>e.reduce((e,t)=>e+(t.index?.count??0)/3,0);for(let n of gK(this.facadeParts,t,(e,t)=>e.push(...t))){let t=v5(n);if(t){for(let e of n)e.dispose();this.addMesh(e,t,this.materials.facade,`cast`)}else for(let t of n)this.addMesh(e,t,this.materials.facade,`cast`)}if(this.facadeParts.clear(),this.decalParts.length>0){let t=v5(this.decalParts);if(t){for(let e of this.decalParts)e.dispose();this.addMesh(e,t,this.materials.contactShadow,`decal`)}this.decalParts.length=0}}dispose(){for(let e of this.roots)e.removeFromParent();for(let e of this.geometries)e.dispose();for(let e of this.facadeParts.values())for(let t of e)t.dispose();for(let e of this.decalParts)e.dispose();this.roots.length=0,this.geometries.length=0,this.facadeParts.clear(),this.decalParts.length=0,this.batches.clear()}addMesh(e,t,n,r){this.add(e,this.createMesh(t,n,r))}createMesh(e,t,n){let r=new Ts(e,t);return r.castShadow=n===`cast`,r.receiveShadow=n!==`decal`,r.matrixAutoUpdate=!1,this.geometries.push(e),r}add(e,t){this.roots.push(t),e.add(t)}};function gK(e,t,n){let r=[...e.keys()].sort((e,t)=>e-t),i=[],a=null;for(let o of r){let r=e.get(o);t(r)!==0&&(a?n(a,r):a=r,t(a)>=dK&&(i.push(a),a=null))}if(a){let e=i[i.length-1];e?n(e,a):i.push(a)}return i}function _K(e,t,n,r){let i=e.getAttribute(`position`),a=e.getAttribute(`uv`),o=(e,t,r,i,a,o)=>{let s=Math.min(o,Math.max(a,e));return s===e?[e,t]:s<=r?[s,Math.max(0,.5-.5*(r-s)/n)]:s>=i?[s,Math.min(1,.5+.5*(s-i)/n)]:[s,.5]};for(let e=0;e<i.count;e++){let[n,s]=o(i.getX(e),a.getX(e),t.minX,t.maxX,r.minX,r.maxX),[c,l]=o(i.getZ(e),a.getY(e),t.minZ,t.maxZ,r.minZ,r.maxZ);i.setX(e,n),i.setZ(e,c),a.setXY(e,s,l)}}var vK=.02,yK=3.6,bK=1.2,xK=.15,SK=.2,CK=.1,wK=.12,TK=.3,EK=.36,eq=.6,tq=.2,nq=.3;function rq(e){if(e<4.2){let t=Math.min(.3,e*.15);return[[-e/2+t,e/2-t]]}let t=Math.floor((e+bK)/4.8),n=-(t*yK+(t-1)*bK)/2,r=[];for(let e=0;e<t;e++){let t=n+e*4.8;r.push([t,t+yK])}return r}function iq(e,t,n){let r=Math.min(t,e),i=Math.max(1,Math.floor((e-r)/n)+1),a=-((i-1)*n+r)/2,o=[];for(let e=0;e<i;e++)o.push(a+e*n);return o}function aq(e,t){let n=Math.min(e,t);return Math.min(Math.max(eq,n*.55),n*.9)}function oq(e,t,n,r,i){let a=n.maxX-n.minX,o=n.maxY-n.minY,s=n.maxZ-n.minZ,c=a>=s,l=c?[`south`,`north`]:[`east`,`west`],u=e=>(i&$[e])===0;switch(r){case`along`:{let r=rq(c?a:s),i=c?s:a;if(o>=nq){let i=Math.min(xK,o*.25)/2;for(let a of l){if(!u(a))continue;let o=rK(n,a);for(let[n,a]of r)e.plate(o,n,-i,a,i,vK,t)}}if(i>=nq&&u(`top`)){let a=Math.min(xK,i*.25)/2,o=rK(n,`top`);for(let[n,i]of r)c?e.plate(o,n,-a,i,a,vK,t):e.plate(o,-a,n,a,i,vK,t)}return}case`over`:{let r=Math.min(CK,o*.2),i=Math.min(SK,o*.4),a=o/2-r;for(let r of[`south`,`north`,`east`,`west`]){if(!u(r))continue;let o=rK(n,r),s=0,c=0;r===`south`?(s=u(`west`)?vK:0,c=u(`east`)?vK:0):r===`north`&&(s=u(`east`)?vK:0,c=u(`west`)?vK:0),e.plate(o,-o.width/2-s,a-i,o.width/2+c,a,vK,t)}return}case`under`:{let r=Math.min(TK,o*.4);for(let i of l){if(!u(i))continue;let a=rK(n,i),s=Math.min(wK,a.width);for(let n of iq(a.width,wK,EK))e.plate(a,n,-o/2,n+s,-o/2+r,vK,t)}return}case`ring`:{let t=o*s,r=a*s,i=a*o,c=r>t&&r>i?[`top`]:t>i?[`east`,`west`]:[`south`,`north`];for(let t of c){if(!u(t))continue;let r=rK(n,t),i=aq(r.width,r.height)/2;e.ring(r,0,0,i*(1-2*tq),i,vK/2)}}}}function sq(e,t,n,r,i,a,o,s,c,l,u){let d=vK*.75,f=Math.min(o,s),p=o+d,m=s+d,h=(a,o,s,c,l)=>{let u=Math.min(c/f,l)/2;e.tube(t,n,r,i,a,o,p,m,s-u,s+u,4)};switch(c){case`along`:if(l)return;for(let[e,t]of rq(a))for(let n of[0,Math.PI/2,-Math.PI/2])h(e,t,n,xK,.5);return;case`over`:if(l){let o=Math.min(CK,a*.2),s=Math.min(SK,a*.4);e.tube(t,n,r,i,a/2-o-s,a/2-o,p,m);return}for(let e of[.9,-.9])h(-a/2,a/2,e,SK,.7);return;case`under`:if(l)return;for(let o of iq(a,wK,EK))e.tube(t,n,r,i,o,o+Math.min(wK,a),p,m,Math.PI-1.25,Math.PI+1.25,8);return;case`ring`:{let c=f*.8,l=[[a/2,1,u[1]],[-a/2,-1,u[0]]];for(let[a,u,d]of l){if(d||c<.05)continue;let l={ox:n+t.ax*a,oy:r+t.ay*a,oz:i+t.az*a,ux:t.e1x*u,uy:t.e1y*u,uz:t.e1z*u,vx:t.e2x,vy:t.e2y,vz:t.e2z,nx:t.ax*u,ny:t.ay*u,nz:t.az*u,width:o*2,height:s*2};e.ring(l,0,0,c*(1-2*tq),c,vK/2)}}}}function cq(e){return e===`x`?[`west`,`east`]:e===`y`?[`bottom`,`top`]:[`north`,`south`]}var lq=.004,uq=class{material;role;shows;probe;pieces=new Map;mesh=null;stops=[];ends=[];constructor(e,t,n,r){this.material=e,this.role=t,this.shows=n,this.probe=r}piece(e){let t=this.pieces.get(e);return t||(t=new lK(this.probe),this.pieces.set(e,t)),t}build(e){if(this.pieces.size===0)return;let t=new lK;this.stops=[...this.pieces.keys()].sort((e,t)=>e-t),this.ends=this.stops.map(e=>(t.append(this.pieces.get(e)),t.indexCount)),this.pieces.clear(),this.mesh=new Ts(t.toGeometry(),this.material),this.mesh.castShadow=this.role===`cast`,this.mesh.receiveShadow=!0,this.mesh.matrixAutoUpdate=!1,e.add(this.mesh)}show(e){if(!this.mesh)return;let t=0;for(;t<this.stops.length&&this.stops[t]<=e;)t++;let n=t>0?this.ends[t-1]:0,r=this.ends[this.ends.length-1],i=this.shows===`reached`?0:n,a=this.shows===`reached`?n:r-n;this.mesh.geometry.setDrawRange(i,a),this.mesh.visible=a>0}dispose(){this.mesh&&=(this.mesh.removeFromParent(),this.mesh.geometry.dispose(),null)}};function dq(e,t,n,r,i,a=lq){let o=Math.min(i,r/n.width);if(!(o>0))return;let s=n.width*o/2,c=n.height*o/2;e.letteringRect(t,-s,-c,s,c,a)}function fq(e,t,n){for(let r of[`north`,`south`,`east`,`west`]){let i=rK(t,r);dq(e,i,n,i.width*.8,i.width*.47)}}var pq=.01,mq=class{materials;probe;ringAhead;ringReached;ringMark;capAhead;capReached;finishOpen;finishFilled;finishMark;layers;numerals=[];numeralGeometries=[];group=new fi;constructor(e,t=null){this.materials=e,this.probe=t;let n=e,r=(e,n,r)=>new uq(e,n,r,t);this.ringAhead=r(n.signalPaint,`receive`,`ahead`),this.ringReached=r(n.signalPaint,`receive`,`reached`),this.ringMark=r(n.routeWhitePaint,`receive`,`reached`),this.capAhead=r(n.routeWhite,`cast`,`ahead`),this.capReached=r(n.signal,`cast`,`reached`),this.finishOpen=r(n.signalPaint,`receive`,`ahead`),this.finishFilled=r(n.signalPaint,`receive`,`reached`),this.finishMark=r(n.routeWhitePaint,`receive`,`reached`),this.layers=[this.ringAhead,this.ringReached,this.ringMark,this.capAhead,this.capReached,this.finishOpen,this.finishFilled,this.finishMark]}addStopRing(e,t){this.writeRing(t,this.ringAhead.piece(e),this.ringReached.piece(e),this.ringMark.piece(e))}addFinishRing(e){this.writeRing(e,this.finishOpen.piece(0),this.finishFilled.piece(0),this.finishMark.piece(0))}addTotemCap(e,t,n,r){if(this.capAhead.piece(e).box(t,n),this.capReached.piece(e).box(t,n),!r)return;let i=0,a=e=>{let n=new lK(this.probe);fq(n,t,e),i=Math.max(i,n.readingDistance);let r=n.toGeometry();this.numeralGeometries.push(r);let a=new Ts(r,e.material);return a.receiveShadow=!0,a.matrixAutoUpdate=!1,a},o=a(this.materials.label(r,{tone:`signal`})),s=a(this.materials.label(r,{tone:`routeWhite`}));this.numerals.push({stop:e,ahead:o,reached:s}),this.group.add(mK([o,s],i))}build(e){for(let e of this.layers)e.build(this.group);e.add(this.group)}setProgress(e,t){for(let t of[this.ringAhead,this.ringReached,this.ringMark,this.capAhead,this.capReached])t.show(e);for(let e of[this.finishOpen,this.finishFilled,this.finishMark])e.show(t?0:-1);for(let t of this.numerals){let n=t.stop<=e;t.ahead.visible=!n,t.reached.visible=n}}dispose(){for(let e of this.layers)e.dispose();for(let e of this.numeralGeometries)e.dispose();this.numeralGeometries.length=0,this.numerals.length=0,this.group.clear(),this.group.removeFromParent()}writeRing(e,t,n,r){let{frame:i,radius:a,stroke:o,lift:s}=e;t.ring(i,0,0,Math.max(0,a-o),a,s),n.ring(i,0,0,0,a,s);let c=a-2*o;c>.05&&r.ring(i,0,0,c,a-o,s+pq)}},hq=u6.module,gq=u6.storey,_q=.12,vq=.03,yq=.06,bq=1.5*hq,xq=2*hq,Sq=.08,Cq=.03,wq=.15,Tq=.45,Eq=.18,eJ=.6,tJ=2.8,nJ=new Set([`comb`,`grid`,`sheet`,`blank`]),rJ=new Set([`along`,`over`,`under`,`ring`,`plain`]),iJ={panel:`along`,block:`over`,duct:`under`,door:`ring`};function aJ(e,t){switch(t){case`alt`:return e.boneLight;case`dark`:return e.ink;case`metal`:return e.plant;case`signal`:return e.signal;case`white`:return e.routeWhite;case`glass`:return e.glass;default:return e.bone}}function oJ(e){return e>=_q?`cast`:`receive`}function sJ(e,t=0){let n=e.maxX-e.minX,r=e.maxY-e.minY,i=e.maxZ-e.minZ,a=Math.min(n,r,i);if(a>=_q)return`cast`;let o=n+r+i-a-Math.max(n,r,i);return a<vq||o<_q||t&(a===r?$.top|$.bottom:a===n?$.east|$.west:$.south|$.north)?`receive`:`cast`}function cJ(e){return e.style!==void 0&&rJ.has(e.style)?e.style:iJ[e.kind]??`plain`}function lJ(e,t){if(![e.maxX-e.minX,e.maxY-e.minY,e.maxZ-e.minZ].every(e=>e>0&&Number.isFinite(e)))return;t.out.moveTo((e.minX+e.maxX)/2,(e.minZ+e.maxZ)/2);let n=e.tone===`signal`,r=e.tone===`base`||e.tone===`alt`||e.tone===`glass`;switch(e.kind){case`building`:case`parapet`:n?pJ(e,t):r?hJ(e,t):fJ(e,t);return;case`wall`:n?pJ(e,t):r?hJ(e,t):fJ(e,t),mJ(e,e,t);return;case`deck`:case`step`:n?pJ(e,t):fJ(e,t,e.tone===`base`?t.materials.deck:void 0);return;case`duct`:n?pJ(e,t):yJ(e,t),mJ(e,e,t,eJ);return;case`unit`:n?pJ(e,t):bJ(e,t),mJ(e,e,t);return;case`rail`:xJ(e,t);return;case`pipe`:SJ(e,t),mJ(e,e,t,eJ);return;case`door`:n?pJ(e,t):CJ(e,t);return;case`glass`:n?pJ(e,t):wJ(e,t),mJ(e,e,t);return;case`totem`:TJ(e,t),mJ(e,e,t);return;case`mast`:EJ(e,aJ(t.materials,e.tone),e,t);return;default:n?pJ(e,t):fJ(e,t),mJ(e,e,t)}}function uJ(e){return e.maxX-e.minX>=hq-.01&&e.maxZ-e.minZ>=hq-.01}function dJ(e,t){return $.all&~t&~(e.kind===`building`?$.bottom:0)}function fJ(e,t,n=aJ(t.materials,e.tone)){let{materials:r,out:i,site:a}=t,o=a.hiddenFaces(e,e),s=sJ(e,o),c=dJ(e,o);n===r.bone&&c&$.top&&uJ(e)&&(i.writer(r.deck,s).box(e,$.top),c&=~$.top),i.writer(n,s).box(e,c)}function pJ(e,t){let{materials:n,out:r,site:i}=t,a=i.hiddenFaces(e,e);r.writer(n.signal,sJ(e,a)).box(e,dJ(e,a));let o=cJ(e);o!==`plain`&&oq(r.writer(n.routeWhitePaint,`receive`),r.writer(n.routeWhite,`receive`),e,o,a)}function mJ(e,t,n,r=0){let i=n.site.supportBelow(e,t,r);if(!i)return;let a=Math.min(e.maxX-e.minX,e.maxZ-e.minZ)<.3;n.out.contactShadow(e,i.y,a?Eq:Tq,i)}function hJ(e,t){let{out:n,site:r}=t,i=e.maxY-e.minY,a=e.tone===`glass`,o=e.style!==void 0&&nJ.has(e.style)?e.style:null;if(e.kind===`building`){n.facade(e,{pattern:a?`sheet`:o??`comb`,crown:e.tone===`alt`&&!o?i:gq,coping:r.hasParapetOnRim(e)?`none`:`full`,roof:`deck`});return}if(e.kind===`parapet`){n.facade(e,{pattern:a?`sheet`:`blank`,crown:a?0:i,coping:`line`,roof:`cap`,baseBand:r.deckSides(e)});return}let s=a?`sheet`:o??`blank`,c=s!==`blank`&&i>=2*gq-.01,l=uJ(e),u=r.hiddenFaces(e,e);n.facade(e,{pattern:s,crown:e.tone===`alt`&&s===`blank`?i:c?gq:0,coping:c?`full`:`line`,roof:u&$.top?`none`:l?`deck`:`cap`,baseBand:r.deckSides(e),bottom:!(u&$.bottom)})}function gJ(e){let t=e.maxX-e.minX,n=e.maxY-e.minY,r=e.maxZ-e.minZ;return n>t&&n>r?`y`:t>=r?`x`:`z`}function _J(e,t,n,r){return t===`x`?{...e,minX:n,maxX:r}:t===`y`?{...e,minY:n,maxY:r}:{...e,minZ:n,maxZ:r}}function vJ(e,t,n){return{minX:e.minX+(t===`x`?0:n),minY:e.minY+(t===`y`?0:n),minZ:e.minZ+(t===`z`?0:n),maxX:e.maxX-(t===`x`?0:n),maxY:e.maxY-(t===`y`?0:n),maxZ:e.maxZ-(t===`z`?0:n)}}function yJ(e,t){let{out:n,site:r}=t,i=r.hiddenFaces(e,e),a=n.writer(aJ(t.materials,e.tone),sJ(e,i)),o=gJ(e),[s,c]=cq(o),l=o===`x`?e.minX:o===`y`?e.minY:e.minZ,u=(o===`x`?e.maxX:o===`y`?e.maxY:e.maxZ)-l,d=Math.min(o===`x`?1/0:e.maxX-e.minX,o===`y`?1/0:e.maxY-e.minY,o===`z`?1/0:e.maxZ-e.minZ),f=Math.min(Cq,d*.1);if(u<4*Sq){a.box(e,$.all&~i);return}let p=_J(vJ(e,o,f),o,l+Sq,l+u-Sq);a.box(p,$.all&~i&~$[s]&~$[c]);let m=Math.max(1,Math.round(u/xq));for(let t=0;t<=m;t++){let n=l+Math.min(u-Sq,Math.max(0,u*t/m-Sq/2)),r=$.all;t===0&&i&$[s]&&(r&=~$[s]),t===m&&i&$[c]&&(r&=~$[c]),a.box(_J(e,o,n,n+Sq),r)}}function bJ(e,t){let{materials:n,out:r,site:i}=t,a=i.hiddenFaces(e,e),o=e.maxX-e.minX,s=e.maxY-e.minY,c=e.maxZ-e.minZ,l=s>=.6?wq:0,u=l>0?Math.min(Cq,Math.min(o,c)*.1):0,d=sJ(e,a);if(l>0){let t=_J(e,`y`,e.minY,e.minY+l);r.writer(e.tone===`alt`?n.bone:n.boneLight,d).box(t,$.all&~(a&$.bottom))}let f=_J(vJ(e,`y`,u),`y`,e.minY+l,e.maxY),p=e.tone===`metal`?n.plantLouvre:aJ(n,e.tone),m=l>0?$.bottom:a&$.bottom;r.writer(p,d).box(f,$.all&~m&~(a&$.top));let h=Math.min(o,c)-2*u,g=Math.max(o,c)-2*u;if(h<.6||a&$.top)return;let _=Math.max(1,Math.floor(g/h+.25)),v=g/_,y=Math.min(h,v)*.36,b=rK(f,`top`),x=o>=c,S=r.writer(n.recess,`receive`),C=r.writer(n.paint(J.ink),`receive`);for(let e=0;e<_;e++){let t=-g/2+v*(e+.5),n=x?t:0,r=x?0:t;S.ring(b,n,r,0,y),C.ring(b,n,r,y,y+yq,.002),C.ring(b,n,r,0,y*.22,.002)}}function xJ(e,t){let{materials:n,out:r}=t,i=e.maxX-e.minX,a=e.maxY-e.minY,o=e.maxZ-e.minZ,s=i>=o?`x`:`z`,c=s===`x`?`z`:`x`,l=s===`x`?i:o,u=s===`x`?e.minX:e.minZ,d=Math.min(yq,s===`x`?o:i,a/2,l),f=(s===`x`?e.minZ+e.maxZ:e.minX+e.maxX)/2,p=e.tone===`glass`,m=r.writer(p?n.ink:aJ(n,e.tone),oJ(d)),h=_J(e,c,f-d/2,f+d/2),g=_J(h,`y`,e.maxY-d,e.maxY);m.box(g);let _=!p&&a>=.5,v=e.minY+a*.5;_&&m.box(_J(h,`y`,v-d/2,v+d/2));let y=Math.max(1,Math.round(l/bq)),b=$.all&~$.top&~$.bottom;for(let t=0;t<=y;t++){let n=u+(l-d)*t/y,r=_J(h,s,n,n+d);_?(m.box(_J(r,`y`,e.minY,v-d/2),b|$.bottom),m.box(_J(r,`y`,v+d/2,e.maxY-d),b)):m.box(_J(r,`y`,e.minY,e.maxY-d),b|$.bottom)}if(p&&a>4*d&&l>4*d){let t=Math.min(.02,d),i=_J(_J(e,c,f-t/2,f+t/2),`y`,e.minY+d,e.maxY-2*d);r.writer(n.glass,`receive`).box(_J(i,s,u+d,u+l-d))}}function SJ(e,t){let{materials:n,out:r,site:i}=t,a=gJ(e),o=iK[a],s=(e.minX+e.maxX)/2,c=(e.minY+e.maxY)/2,l=(e.minZ+e.maxZ)/2,u={x:(e.maxX-e.minX)/2,y:(e.maxY-e.minY)/2,z:(e.maxZ-e.minZ)/2},d=u[a]*2,f=a===`y`?u.z:u.y,p=a===`x`?u.z:u.x,m=i.hiddenFaces(e,e),[h,g]=cq(a),_=(m&$[h])!==0,v=(m&$[g])!==0,y=r.writer(aJ(n,e.tone),oJ(2*Math.min(f,p)));if(y.tube(o,s,c,l,-d/2,d/2,f,p),_||y.tubeCap(o,s,c,l,-d/2,f,p,-1),v||y.tubeCap(o,s,c,l,d/2,f,p,1),e.tone!==`signal`)return;let b=cJ(e);b!==`plain`&&sq(r.writer(n.routeWhitePaint,`receive`),o,s,c,l,d,f,p,b,a===`y`,[_,v])}function CJ(e,t){let{materials:n,out:r,site:i}=t,a=i.hiddenFaces(e,e),o=e.maxX-e.minX,s=e.maxY-e.minY,c=e.maxZ-e.minZ,l=o<=c?`x`:`z`,u=l===`x`?`z`:`x`,d=u===`x`?o:c,f=l===`x`?o:c,p=u===`x`?e.minX:e.minZ,m=l===`x`?e.minX:e.minZ,h=Math.min(.08,d*.12,s*.12),g=Math.min(.02,f*.25),_=e.tone===`dark`,v=sJ(e,a),y=r.writer(e.tone===`white`?n.routeWhite:_?n.matte(J.recess):n.ink,v),b=_?r.writer(n.boneLight,`receive`):y,x=r.writer(aJ(n,e.tone),v),S=$.all&~a;y.box(_J(e,u,p,p+h),S),y.box(_J(e,u,p+d-h,p+d),S);let C=_J(e,u,p+h,p+d-h),[w,T]=cq(u),E=S&~$[w]&~$[T],D=_J(C,`y`,e.maxY-h,e.maxY);y.box(D,E&~$.bottom),r.writer(n.ink,v).box(D,$.bottom);let O=_J(_J(C,`y`,e.minY,e.maxY-h),l,m+g,m+f-g);if(x.box(O,E&~$.top),s<1.6||d<.6||g<.005)return;let k=p+d-h-.16,A=_J(_J(e,u,k,k+.04),`y`,e.minY+.92,e.minY+1.16),[ee,j]=cq(l);S&$[ee]&&b.box(_J(A,l,m,m+g),$.all&~$[j]),S&$[j]&&b.box(_J(A,l,m+f-g,m+f),$.all&~$[ee])}function wJ(e,t){let{materials:n,out:r,site:i}=t,a=Math.min(e.maxX-e.minX,e.maxZ-e.minZ),o=e.maxY-e.minY;if(e.tone!==`glass`||a>.3||o<.6){fJ(e,t);return}let s=i.hiddenFaces(e,e),c=sJ(e,s),l=.049999999999999996;r.writer(n.glass,c).box(_J(e,`y`,e.minY,e.maxY-l),$.all&~s&~$.top),r.writer(n.ink,c).box(_J(e,`y`,e.maxY-l,e.maxY),$.all&~s&~$.bottom)}function TJ(e,t){let{materials:n,out:r,site:i,stops:a}=t,o=i.hiddenFaces(e,e),s=Math.min(e.maxX-e.minX,e.maxZ-e.minZ),c=e.maxY-e.minY,l=Math.min(2*s,c*.25),u=_J(e,`y`,e.minY,e.maxY-l),d=_J(e,`y`,e.maxY-l,e.maxY),f=sJ(e,o);r.writer(aJ(n,e.tone),f).box(u,$.all&~o&~$.top);let p=$.all&~$.bottom&~(o&$.top);if(e.tone===`signal`&&e.stop!==void 0){a.addTotemCap(e.stop,d,p,e.text);return}let m=e.tone===`signal`;if(r.writer(m?n.routeWhite:e.tone===`alt`?n.bone:n.boneLight,f).box(d,p),!e.text)return;let h=n.label(e.text,{tone:m?`signal`:`ink`});fq(r.lettering(h.material),d,h)}function EJ(e,t,n,r){let{materials:i,out:a,site:o}=r,s=o.hiddenFaces(e,n),c=Math.min(e.maxX-e.minX,e.maxZ-e.minZ),l=e.maxY-e.minY;a.writer(t,oJ(c)).box(e,$.all&~s),mJ(e,n,r);let u=a.probe;u&&(u.paused=!0);let d=(e.minX+e.maxX)/2,f=(e.minZ+e.maxZ)/2,p=a.writer(t,`receive`),m=Math.min(yq,c);if([[.7,.75],[.82,.55],[.93,.35]].forEach(([t,n],r)=>{let i=e.minY+l*t;if(i-e.minY<tJ)return;let a=r%2==0?[`east`,`west`]:[`south`,`north`];for(let t of a){let r=t===`east`||t===`south`?1:-1;if(t===`east`||t===`west`){let a=r>0?e.maxX:e.minX-n;p.box({minX:a,maxX:a+n,minY:i-m/2,maxY:i+m/2,minZ:f-m/2,maxZ:f+m/2},$.all&~$[t===`east`?`west`:`east`])}else{let a=r>0?e.maxZ:e.minZ-n;p.box({minX:d-m/2,maxX:d+m/2,minY:i-m/2,maxY:i+m/2,minZ:a,maxZ:a+n},$.all&~$[t===`south`?`north`:`south`])}}}),!(s&$.top)){let t=Math.max(.1,c*.7)/2;a.writer(i.boneLight,`receive`).box({minX:d-t,maxX:d+t,minY:e.maxY,maxY:e.maxY+2*t,minZ:f-t,maxZ:f+t},$.all&~$.bottom)}u&&(u.paused=!1)}var eY=.15,tY=.45,nY=.15,rY=12,iY=.9,aY=.015,oY=.01,sY=.06,cY=.03;function lY(e,t,n){let r=e.maxX-e.minX,i=e.maxY-e.minY,a=e.maxZ-e.minZ,o,s;if(!(r>=0&&i>=0&&a>=0))return null;if(i<=r&&i<=a)o=`top`,s=i;else{let i=r<=a;s=i?r:a;let c=(e.minX+e.maxX)/2,l=(e.minY+e.maxY)/2,u=(e.minZ+e.maxZ)/2,d=.03,f=i?n.isInsideSolid(e.maxX+d,l,u):n.isInsideSolid(c,l,e.maxZ+d),p=i?n.isInsideSolid(e.minX-d,l,u):n.isInsideSolid(c,l,e.minZ-d),m=!0;f===p?t!==void 0&&Number.isFinite(t)&&(m=(i?-Math.sin(t):-Math.cos(t))>=0):m=p,o=i?m?`east`:`west`:m?`south`:`north`}let c={...e};o===`top`?c.maxY=e.minY:o===`east`?c.maxX=e.minX:o===`west`?c.minX=e.maxX:o===`south`?c.maxZ=e.minZ:c.minZ=e.maxZ;let l=rK(c,o);return l.width>=oY&&l.height>=oY?{frame:l,thickness:s,onDeck:o===`top`}:null}function uY(e,t,n){switch(t){case`signal`:return e.signalPaint;case`white`:return e.routeWhitePaint;case`alt`:return e.paint(J.boneLight);case`dark`:return e.paint(J.ink);case`metal`:return e.paint(J.plant);case`glass`:return e.paint(J.glassBody);default:return n?e.deckPaint:e.wallPaint}}function dY(e,t){return t===`signal`?e.signal:t===`white`?e.routeWhite:null}function fY(e,t,n){let{box:r}=e;if([r.minX,r.minY,r.minZ,r.maxX,r.maxY,r.maxZ].every(Number.isFinite))switch(t.out.moveTo((r.minX+r.maxX)/2,(r.minZ+r.maxZ)/2),e.kind){case`marking`:pY(e,t,n);return;case`label`:vY(e,t);return;case`mast`:yY(e,t);return;case`tank`:bY(e,t);return;case`line`:xY(e,t);return;case`light`:SY(e,t);return;case`custom`:e.style===`terminus-disc`&&CY(e,t)}}function pY(e,t,n){let{materials:r,out:i,site:a,stops:o}=t,s=lY(e.box,e.yaw,a);if(!s)return;let{frame:c,thickness:l}=s,u=c.width/2,d=c.height/2,f=i.writer(uY(r,e.tone,s.onDeck),`receive`);switch(e.style){case`dashes`:hY(f,c,l);return;case`keys`:gY(f,c,l,e.yaw,s.onDeck);return;case`ring`:case`disc`:{let t=Math.min(u,d),r=e.style===`disc`?t:mY(e.stroke,t*2,t);if(e.style===`ring`&&e.tone===`signal`){let i={frame:c,radius:t,stroke:r,lift:l};if(e.stop!==void 0){o.addStopRing(e.stop,i);return}let a=(e.box.minX+e.box.maxX)/2,s=(e.box.minZ+e.box.maxZ)/2;if(Math.hypot(a-n.pos.x,s-n.pos.z)<=rY){o.addFinishRing(i);return}}f.ring(c,0,0,Math.max(0,t-r),t,l);return}case`cross`:{let t=Math.min(u,d),n=mY(e.stroke,t*2,t)/2;f.rect(c,-t,-n,t,n,l),f.rect(c,-n,n,n,t,l),f.rect(c,-n,-t,n,-n,l);return}default:{if(e.tone===`glass`){_Y(c,l,t);return}let n=l>=aY?dY(r,e.tone):null;n?f.plate(c,-u,-d,u,d,l,i.writer(n,`receive`)):f.rect(c,-u,-d,u,d,l)}}}function mY(e,t,n){let r=e!==void 0&&e>0?e:t/10;return Math.min(r,n)}function hY(e,t,n){let r=t.width>=t.height,i=Math.min(xK,r?t.height:t.width)/2;for(let[a,o]of rq(r?t.width:t.height))r?e.rect(t,a,-i,o,i,n):e.rect(t,-i,a,i,o,n)}function gY(e,t,n,r,i){let a=t.height<=t.width;i&&r!==void 0&&Number.isFinite(r)&&(a=Math.abs(Math.cos(r))>=Math.abs(Math.sin(r)));let o=a?t.width:t.height,s=a?t.height:t.width,c=Math.min(nY,s*.125),l=Math.min(eY,o);for(let r of iq(o,eY,tY))a?e.rect(t,r,-s/2+c,r+l,s/2-c,n):e.rect(t,-s/2+c,r,s/2-c,r+l,n)}function _Y(e,t,n){let{materials:r,out:i}=n,a=e.width/2,o=e.height/2,s=Math.min(sY,a*.2,o*.2);i.writer(r.glass,`receive`).rect(e,-a+s,-o+s,a-s,o-s,t);let c=i.writer(r.paint(J.ink),`receive`);c.rect(e,-a,-o,a,-o+s,t),c.rect(e,-a,o-s,a,o,t),c.rect(e,-a,-o+s,-a+s,o-s,t),c.rect(e,a-s,-o+s,a,o-s,t)}function vY(e,t){if(!e.text)return;let{materials:n,out:r,site:i}=t,a=lY(e.box,e.yaw,i);if(!a)return;let o=a.onDeck?`deckPaint`:`wallPaint`;e.tone===`signal`?o=`signal`:e.tone===`white`?o=`routeWhite`:e.tone===`dark`&&(o=`ink`);let s=n.label(e.text,{tone:o}),{frame:c}=a;if(a.onDeck){let t=e.yaw!==void 0&&Number.isFinite(e.yaw)?e.yaw:0,n=Math.abs(Math.sin(t)),r=Math.abs(Math.cos(t)),i=Math.min(c.width,c.height)*.7,a=n<.38?c.width:r<.38?c.height:i,o=n<.38?c.height:r<.38?c.width:i;c=function(e,t,n,r,i,a){let o=-Math.sin(r),s=-Math.cos(r);return{ox:e,oy:t,oz:n,ux:-s,uy:0,uz:o,vx:o,vy:0,vz:s,nx:0,ny:1,nz:0,width:i,height:a}}(c.ox,c.oy,c.oz,t,a,o)}dq(r.lettering(s.material),c,s,c.width,c.height/s.height,a.thickness)}function yY(e,t){let{materials:n,out:r}=t,{box:i}=e,a=i.maxX-i.minX,o=i.maxY-i.minY,s=i.maxZ-i.minZ;if(!(a>oY&&o>oY&&s>oY))return;let c=(i.minX+i.maxX)/2,l=(i.minZ+i.maxZ)/2,u=Math.min(Math.max(Math.min(a,s)*.18,.08),.24,a,s)/2,d=Math.min(.16,o*.1),f=aJ(n,e.tone),p={minX:c-u,maxX:c+u,minY:i.minY,maxY:i.maxY-d,minZ:l-u,maxZ:l+u};r.writer(f,sJ(p)).box(p,$.all&~$.top),r.writer(n.boneLight,`receive`).box({...p,minY:p.maxY,maxY:i.maxY},$.all&~$.bottom),mJ(p,null,t);let m=r.writer(f,`receive`),h=Math.min(sY,u*2)/2;[[.7,1],[.82,.75],[.93,.5]].forEach(([e,t],n)=>{let r=i.minY+o*e;if(n%2==0){let e=a/2*t;e>u&&m.box({minX:c-e,maxX:c+e,minY:r-h,maxY:r+h,minZ:l-h,maxZ:l+h})}else{let e=s/2*t;e>u&&m.box({minX:c-h,maxX:c+h,minY:r-h,maxY:r+h,minZ:l-e,maxZ:l+e})}})}function bY(e,t){let{materials:n,out:r}=t,{box:i}=e,a=i.maxX-i.minX,o=i.maxY-i.minY,s=i.maxZ-i.minZ;if(!(a>oY&&o>oY&&s>oY))return;let c=(i.minX+i.maxX)/2,l=(i.minZ+i.maxZ)/2,u=Math.min(.15,o*.1),d={...i,maxY:i.minY+u};r.writer(e.tone===`alt`?n.bone:n.boneLight,`cast`).box(d,$.all&~$.bottom),mJ(d,null,t);let f=Math.min(.1,Math.min(a,s)*.1),p=s/2-f,m=a/2-f,h=o-u,g=i.minY+u+h/2,_=r.writer(aJ(n,e.tone),`cast`);_.tube(iK.y,c,g,l,-h/2,h/2,p,m),_.tubeCap(iK.y,c,g,l,h/2,p,m,1);let v={...rK(i,`top`)};r.writer(n.paint(J.ink),`receive`).ring(v,0,0,0,Math.min(m,p)*.22,.002)}function xY(e,t){let{from:n,to:r}=e;n&&r&&[n.x,n.y,n.z,r.x,r.y,r.z].every(Number.isFinite)&&t.out.writer(aJ(t.materials,e.tone),`receive`).strut(n.x,n.y,n.z,r.x,r.y,r.z,cY)}function SY(e,t){let{materials:n,out:r}=t,{box:i}=e;if(!(i.maxX-i.minX>oY&&i.maxY-i.minY>oY&&i.maxZ-i.minZ>oY))return;let a=i.minY+(i.maxY-i.minY)*.35;r.writer(aJ(n,e.tone===`base`?`dark`:e.tone),sJ(i)).box({...i,maxY:a},$.all&~$.top),r.writer(n.boneLight,sJ(i)).box({...i,minY:a},$.all&~$.bottom)}function CY(e,t){let{materials:n,out:r,site:i}=t,a=lY(e.box,e.yaw,i);if(!a)return;let{frame:o,thickness:s}=a,c=Math.min(o.width,o.height)/2,l=r.writer(uY(n,e.tone,a.onDeck),`receive`);if(l.ring(o,0,0,0,c,s),a.onDeck)return;let u=i.solidBehind(e.box,o.nx,o.nz);if(!u)return;let d=Math.min(iY/2,c*.4),f=-Math.sqrt(c*c-d*d),p=u.minY-o.oy;p<f&&l.rect(o,-d,p,d,f,s)}var wY=class{group=new fi;geometry=new yo;primedVersions;constructor(e){this.geometry.setAttribute(`position`,new to(new Float32Array(9),3)),this.geometry.setAttribute(`normal`,new to(new Float32Array([0,1,0,0,1,0,0,1,0]),3)),this.geometry.setAttribute(`uv`,new to(new Float32Array(6),2));let t=new Set;e.traverse(e=>{let n=e;n.isMesh&&!Array.isArray(n.material)&&t.add(n.material)});let n=()=>{this.group.visible=!1};for(let e of t){let t=new Ts(this.geometry,e);t.frustumCulled=!1,t.receiveShadow=!0,t.matrixAutoUpdate=!1,t.onAfterRender=n,this.group.add(t)}this.group.name=`primers`,this.primedVersions=this.materialVersions(),e.add(this.group)}refresh(){let e=this.materialVersions();e!==this.primedVersions&&(this.primedVersions=e,this.group.visible=!0)}materialVersions(){let e=0;for(let t of this.group.children)e+=t.material.version;return e}dispose(){this.group.removeFromParent(),this.group.clear(),this.geometry.dispose()}},TY=new Set([`building`,`deck`,`wall`,`parapet`,`block`,`step`]),EY=.002,eX=.005,tX=class{collision;found=[];constructor(e){this.collision=new lI(e.solids)}hiddenFaces(e,t){let n=0,r=this.collision.queryBounds(e.minX-.01,e.minY-.01,e.minZ-.01,e.maxX+.01,e.maxY+.01,e.maxZ+.01,this.found);for(let i of r){if(i===t||!i.visible||!TY.has(i.kind))continue;let r=i.minX<=e.minX+EY&&i.maxX>=e.maxX-EY,a=i.minY<=e.minY+EY&&i.maxY>=e.maxY-EY,o=i.minZ<=e.minZ+EY&&i.maxZ>=e.maxZ-EY;a&&o&&(i.minX<=e.maxX+EY&&i.maxX>e.maxX+eX&&(n|=$.east),i.maxX>=e.minX-EY&&i.minX<e.minX-eX&&(n|=$.west)),r&&o&&(i.minY<=e.maxY+EY&&i.maxY>e.maxY+eX&&(n|=$.top),i.maxY>=e.minY-EY&&i.minY<e.minY-eX&&(n|=$.bottom)),r&&a&&(i.minZ<=e.maxZ+EY&&i.maxZ>e.maxZ+eX&&(n|=$.south),i.maxZ>=e.minZ-EY&&i.minZ<e.minZ-eX&&(n|=$.north))}return n}deckSides(e){let t=[],n=.12,r=[.2,.5,.8],i=e.minY-.03,a=(t,n)=>{let r=this.collision.solidAtPoint(t,i,n);return r!==null&&r.visible&&Math.abs(r.maxY-e.minY)<=.05},o=t=>{let i=0;for(let o of r){let r=e.minX+(e.maxX-e.minX)*o,s=e.minZ+(e.maxZ-e.minZ)*o;(t===`n`&&a(r,e.minZ-n)||t===`s`&&a(r,e.maxZ+n)||t===`w`&&a(e.minX-n,s)||t===`e`&&a(e.maxX+n,s))&&i++}return i};for(let e of[`n`,`s`,`e`,`w`])o(e)>=2&&t.push(e);return t}supportBelow(e,t,n){let r=(e.minX+e.maxX)/2,i=(e.minZ+e.maxZ)/2,a=this.collision.queryBounds(r-.01,e.minY-n-.02,i-.01,r+.01,e.minY+.02,i+.01,this.found),o=null;for(let n of a)n!==t&&n.visible&&TY.has(n.kind)&&(n.maxY>e.minY+.02||(!o||n.maxY>o.maxY)&&(o=n));return o?{y:o.maxY,minX:o.minX,minZ:o.minZ,maxX:o.maxX,maxZ:o.maxZ}:null}hasParapetOnRim(e){let t=this.collision.queryBounds(e.minX-.01,e.maxY-.01,e.minZ-.01,e.maxX+.01,e.maxY+.05,e.maxZ+.01,this.found),n=.05;for(let r of t)if(!(r.kind!==`parapet`||!r.visible||Math.abs(r.minY-e.maxY)>.02)&&(Math.abs(r.minX-e.minX)<n||Math.abs(r.maxX-e.maxX)<n||Math.abs(r.minZ-e.minZ)<n||Math.abs(r.maxZ-e.maxZ)<n))return!0;return!1}solidBehind(e,t,n){let r=(e.minX+e.maxX)/2,i=(e.minY+e.maxY)/2,a=(e.minZ+e.maxZ)/2,o=(Math.abs(t)*(e.maxX-e.minX)+Math.abs(n)*(e.maxZ-e.minZ))/2+.06,s=this.collision.solidAtPoint(r-t*o,i,a-n*o);return s&&s.visible?s:null}isInsideSolid(e,t,n){let r=this.collision.solidAtPoint(e,t,n);return r!==null&&r.visible}},nX=class{scene;group=new fi;batches;stops;primer;constructor(e,t){this.scene=e;let n=mF();n.setHazeTop(t.lowestDeckY),this.batches=new hK(n,t),this.stops=new mq(n);let r={materials:n,out:this.batches,site:new tX(t),stops:this.stops};for(let e of t.solids)e.visible&&lJ(e,r);for(let e of t.decor)fY(e,r,t.finish);this.group.name=`course`,this.batches.build(this.group),this.stops.build(this.group),this.stops.setProgress(0,!1),this.primer=new wY(this.group),e.add(this.group)}setProgress(e,t){this.stops.setProgress(e,t),this.primer.refresh()}primeMaterials(){this.primer.refresh()}update(e,t,n){}dispose(){this.scene.remove(this.group),this.primer.dispose(),this.stops.dispose(),this.batches.dispose(),hF()}},rX=30,iX=1,aX=.025,oX=7.5,sX=.25,cX=1,lX=.85,uX=class{frames=-12;time=0;slowFrames=0;lastFrameStalled=!1;slowTime=0;slowSampleTime=0;slowSampleFrames=0;start=null;frame(e,t){if(t===`low`&&!this.start||!(e>=0))return null;if(e>=cX)return this.measureAfresh(),this.lastFrameStalled=!0,null;let n=e>=sX,r=n&&!this.lastFrameStalled;if(this.lastFrameStalled=n,r||++this.frames<=0||(this.time+=e,e>aX&&this.slowFrames++,this.frames<rX&&this.time<iX))return null;let i=this.slowFrames*3>this.frames,a=this.frames,o=this.time;if(this.frames=0,this.time=0,this.slowFrames=0,!i)return this.slowTime-=o,this.slowTime<=0&&(this.forgetSlowTime(),this.start=null),null;if(this.slowTime+=o,this.slowSampleTime+=o,this.slowSampleFrames+=a,this.slowTime<oX)return null;let s=this.slowSampleTime/this.slowSampleFrames;if(this.forgetSlowTime(),t!==`low`)return this.start??={quality:t,frameTime:s},{quality:t===`high`?`medium`:`low`,over:!1};let c=this.start;return this.start=null,c&&s>c.frameTime*lX?{quality:c.quality,over:!0}:null}qualityChanged(e){this.measureAfresh(),e||(this.start=null)}measureAfresh(){this.frames=-12,this.time=0,this.slowFrames=0,this.forgetSlowTime()}forgetSlowTime(){this.slowTime=0,this.slowSampleTime=0,this.slowSampleFrames=0}},dX=[`KeyW`,`ArrowUp`],fX=[`KeyS`,`ArrowDown`],pX=[`KeyA`,`ArrowLeft`],mX=[`KeyD`,`ArrowRight`],hX=[`ShiftLeft`,`ShiftRight`],gX=[`Space`],_X=[`ControlLeft`,`ControlRight`,`KeyC`],vX=[`KeyE`],yX=new Set([...dX,...fX,...pX,...mX,...hX,...gX,..._X,...vX,`KeyR`,`Backspace`,`Tab`]),bX=Math.PI,xX={w:`KeyW`,a:`KeyA`,s:`KeyS`,d:`KeyD`,c:`KeyC`,e:`KeyE`,r:`KeyR`," ":`Space`,spacebar:`Space`,shift:`ShiftLeft`,control:`ControlLeft`,escape:`Escape`,esc:`Escape`,arrowup:`ArrowUp`,arrowdown:`ArrowDown`,arrowleft:`ArrowLeft`,arrowright:`ArrowRight`,backspace:`Backspace`,enter:`Enter`,tab:`Tab`};function SX(e){return e.code?e.code:xX[(e.key??``).toLowerCase()]??``}var CX=class{settings;onAction=()=>{};held=new Set;jumpEdge=!1;slideEdge=!1;interactEdge=!1;lookPixelsX=0;lookPixelsY=0;gameplay=!1;override=null;abort=new AbortController;constructor(e){this.settings=e;let t={signal:this.abort.signal};window.addEventListener(`keydown`,this.onKeyDown,t),window.addEventListener(`keyup`,this.onKeyUp,t),window.addEventListener(`blur`,this.releaseAll,t),document.addEventListener(`mousemove`,this.onMouseMove,t),document.addEventListener(`visibilitychange`,this.releaseAll,t),window.addEventListener(`contextmenu`,this.onContextMenu,t)}dispose(){this.abort.abort(),this.releaseAll()}setGameplayEnabled(e){this.gameplay!==e&&(this.gameplay=e,this.clearTransient())}get gameplayEnabled(){return this.gameplay}setOverride(e){this.override=e?{...e}:null}sampleFrame(e){if(this.override)return Object.assign(e,this.override),this.override.jumpPressed=!1,this.override.slidePressed=!1,this.override.interactPressed=!1,e;let t=+!!this.any(dX),n=+!!this.any(fX),r=+!!this.any(pX),i=+!!this.any(mX);e.moveZ=t-n,e.moveX=i-r;let a=this.any(hX);return e.sprint=this.settings.value.alwaysSprint?!a:a,e.jump=this.any(gX),e.slide=this.any(_X),e.jumpPressed=this.jumpEdge,e.slidePressed=this.slideEdge,e.interactPressed=this.interactEdge,this.jumpEdge=!1,this.slideEdge=!1,this.interactEdge=!1,e}consumeLook(e){let t=this.settings.value,n=t1*t.mouseSensitivity;e.yaw=-this.lookPixelsX*n,e.pitch=-this.lookPixelsY*n*(t.invertY?-1:1),this.lookPixelsX=0,this.lookPixelsY=0}any(e){for(let t of e)if(this.held.has(t))return!0;return!1}clearTransient(){this.jumpEdge=!1,this.slideEdge=!1,this.interactEdge=!1,this.lookPixelsX=0,this.lookPixelsY=0}releaseAll=()=>{this.held.clear(),this.clearTransient()};onKeyDown=e=>{let t=SX(e);if(!t)return;let n=!e.repeat&&!this.held.has(t);n&&this.held.add(t),this.gameplay&&(t===`Escape`?(e.preventDefault(),n&&this.onAction(`pause`)):(yX.has(t)&&e.preventDefault(),n&&(gX.includes(t)?this.jumpEdge=!0:_X.includes(t)?this.slideEdge=!0:vX.includes(t)?this.interactEdge=!0:t===`KeyR`?this.onAction(`restartCheckpoint`):t===`Backspace`&&this.onAction(`restartRun`))))};onKeyUp=e=>{this.held.delete(SX(e))};onMouseMove=e=>{if(!this.gameplay||!document.pointerLockElement)return;let t=bX/(t1*this.settings.value.mouseSensitivity);this.lookPixelsX+=Math.max(-t,Math.min(t,e.movementX||0)),this.lookPixelsY+=Math.max(-t,Math.min(t,e.movementY||0))};onContextMenu=e=>{this.gameplay&&e.preventDefault()}},wX=class{element;onChange;onRefused;abort=new AbortController;lastKnown=!1;pendingRequests=0;constructor(e,t,n){this.element=e,this.onChange=t,this.onRefused=n;let r={signal:this.abort.signal};document.addEventListener(`pointerlockchange`,this.sync,r),document.addEventListener(`pointerlockerror`,this.refused,r),this.lastKnown=this.locked}get supported(){return typeof this.element.requestPointerLock==`function`}get locked(){return!!document.pointerLockElement}request(){this.locked?this.sync():this.supported?this.tryRequest({unadjustedMovement:!0},()=>this.tryRequest(void 0,this.onRefused)):this.onRefused()}exit(){document.pointerLockElement&&typeof document.exitPointerLock==`function`&&document.exitPointerLock()}poll(){this.sync()}dispose(){this.abort.abort()}tryRequest(e,t){let n;try{n=e?this.element.requestPointerLock(e):this.element.requestPointerLock()}catch{t();return}n&&typeof n.then==`function`&&(this.pendingRequests++,n.then(()=>{this.pendingRequests--,this.sync()},()=>{this.pendingRequests--,t()}))}sync=()=>{let e=this.locked;e!==this.lastKnown&&(this.lastKnown=e,this.onChange(e))};refused=()=>{this.pendingRequests===0&&!this.locked&&this.onRefused()}},TX={high:{maxPixelRatio:2,maxPixels:42e5},medium:{maxPixelRatio:1.5,maxPixels:26e5},low:{maxPixelRatio:1,maxPixels:21e5}},EX=class{canvas;settings;renderer;frameStats={drawCalls:0,triangles:0};unsubscribe;pixelRatioQuery=null;cssWidth=1;cssHeight=1;constructor(e,t){this.canvas=e,this.settings=t;let n=new C_({canvas:e,antialias:!0,powerPreference:`high-performance`,alpha:!1,stencil:!1});n.outputColorSpace=pt,n.toneMapping=7,n.toneMappingExposure=1,n.shadowMap.enabled=!0,n.shadowMap.type=1,n.info.autoReset=!1,this.renderer=n,this.applyClearColor(),e.addEventListener(`webglcontextrestored`,this.onContextRestored),this.unsubscribe=t.onChange((e,t)=>{(t===null||t===`quality`)&&this.applyResolution()}),this.watchPixelRatio()}setSize(e,t){this.cssWidth=Math.max(1,e),this.cssHeight=Math.max(1,t),this.applyResolution()}render(e,t,n){let r=this.renderer.info;r.reset(),this.renderer.render(e,t),this.frameStats.drawCalls=r.render.calls,this.frameStats.triangles=r.render.triangles}get stats(){return this.frameStats}dispose(){this.unsubscribe(),this.pixelRatioQuery?.removeEventListener(`change`,this.onPixelRatioChange),this.pixelRatioQuery=null,this.canvas.removeEventListener(`webglcontextrestored`,this.onContextRestored),this.renderer.dispose()}onContextRestored=()=>{this.applyClearColor(),this.applyResolution(!0)};watchPixelRatio(){this.pixelRatioQuery?.removeEventListener(`change`,this.onPixelRatioChange),this.pixelRatioQuery=window.matchMedia(`(resolution: ${window.devicePixelRatio||1}dppx)`),this.pixelRatioQuery.addEventListener(`change`,this.onPixelRatioChange)}onPixelRatioChange=()=>{this.watchPixelRatio(),this.applyResolution()};applyClearColor(){this.renderer.setClearColor(J.haze,1)}applyResolution(e=!1){let{maxPixelRatio:t,maxPixels:n}=TX[this.settings.value.quality],r=Math.min(window.devicePixelRatio||1,t),i=Math.sqrt(n/(this.cssWidth*this.cssHeight)),a=Math.min(r,i),o=Math.floor(this.cssWidth*a),s=Math.floor(this.cssHeight*a);(this.canvas.width!==o||this.canvas.height!==s||this.renderer.getPixelRatio()!==a||e)&&this.renderer.setDrawingBufferSize(this.cssWidth,this.cssHeight,a)}},eZ=.1,tZ=Math.ceil(eZ/q.FIXED_DT)+1,nZ=1.1,rZ=.1,iZ=.025,aZ=class{canvas;settings=new i1(w_.storagePrefix+`.settings`);bestTimes=new fD(w_.storagePrefix+`.best`);run=new sD;level;collision;player;checkpoints;scene=new xi;pipeline;environment;world;city;view;body;audio;hud;menu;input;pointerLock;currentPhase=`menu`;frameInput=oD();idleInput=oD();look={yaw:0,pitch:0};viewPosition=new V;viewDirection=new V;accumulator=0;lastFrameTime=0;clock=0;finishTimer=0;finishView=null;referenceSplits=[];frameHandle=0;running=!1;shadersStale=!0;frameRateWatch=new uX;watchChangingQuality=!1;abort=new AbortController;debugFrozen=!1;debugEventTap=null;debugBeforeTick=null;constructor(e,t){this.canvas=e,this.level=nK(),this.collision=new lI(this.level.solids),this.player=new aD(this.collision),this.checkpoints=new fk(this.level),this.pipeline=new EX(e,this.settings),this.environment=new yI(this.scene,this.settings),this.world=new nX(this.scene,this.level),this.city=new oI(this.scene,this.level),this.view=new Tx(this.settings),this.view.setObstacles(this.collision),this.scene.add(this.view.camera),this.body=new rE(this.scene,this.view.camera),this.audio=new l6(this.settings),this.hud=new fO(t,this.level),this.menu=new sk(t,this.settings,{onStart:()=>this.startRun(),onResume:()=>this.requestResume(),onRestartCheckpoint:()=>{this.respawnAtCheckpoint(!1),this.requestResume()},onRestartRun:()=>this.startRun(),onQuitToMenu:()=>this.showMainMenu(),onSound:e=>this.audio.play(e)}),this.input=new CX(this.settings),this.input.onAction=e=>this.handleAction(e),this.pointerLock=new wX(e,e=>this.handlePointerLock(e),()=>this.handlePointerLockRefused());let n={signal:this.abort.signal};window.addEventListener(`resize`,()=>this.resize(),n),window.addEventListener(`keydown`,e=>this.handleMenuKey(e),n),document.addEventListener(`visibilitychange`,()=>{document.hidden&&this.currentPhase===`playing`&&this.pause()},n),e.addEventListener(`click`,()=>{this.currentPhase===`paused`&&this.requestResume()},n);let r=()=>this.audio.unlock();window.addEventListener(`pointerdown`,r,{...n,capture:!0}),window.addEventListener(`keydown`,r,{...n,capture:!0}),this.settings.onChange((e,t)=>{(t===null||t===`quality`)&&(this.shadersStale=!0,this.frameRateWatch.qualityChanged(this.watchChangingQuality),this.watchChangingQuality||t===`quality`&&this.settings.set(`autoQuality`,!1))}),e.addEventListener(`webglcontextlost`,()=>this.pause(),n),e.addEventListener(`webglcontextrestored`,()=>{this.shadersStale=!0},n),window.addEventListener(`beforeunload`,e=>{(this.currentPhase===`playing`||this.currentPhase===`paused`)&&this.run.started&&e.preventDefault()},n),this.resize(),this.placeAtStart(),this.showMainMenu()}get phase(){return this.currentPhase}start(){this.running||(this.running=!0,this.lastFrameTime=performance.now(),this.frameHandle=requestAnimationFrame(this.frame))}dispose(){this.running=!1,cancelAnimationFrame(this.frameHandle),this.abort.abort(),this.pointerLock.exit(),this.pointerLock.dispose(),this.input.dispose(),this.menu.dispose(),this.hud.dispose(),this.audio.dispose(),this.body.dispose(),this.city.dispose(),this.world.dispose(),this.environment.dispose(),this.pipeline.dispose()}startRun(){this.audio.unlock(),this.run.reset(),this.checkpoints.reset(),this.referenceSplits=this.bestTimes.best?[...this.bestTimes.best.splits]:[],this.finishView=null,this.finishTimer=0,this.placeAtStart(),this.world.setProgress(0,!1),this.hud.reset(),this.hud.setVisible(!0),this.menu.hide(),this.audio.play(`start`),this.setPhase(`playing`),this.pointerLock.request()}pause(){this.currentPhase===`playing`&&(this.setPhase(`paused`,!0),this.menu.showPause({time:this.run.elapsed,checkpointIndex:this.checkpoints.activeId,checkpointCount:this.checkpoints.count,checkpointName:this.checkpoints.active.name}),this.pointerLock.exit())}requestResume(){this.currentPhase===`paused`&&(this.audio.unlock(),this.menu.setNotice(null),this.pointerLock.locked?this.resume():this.pointerLock.request())}showMainMenu(){this.pointerLock.exit(),this.run.reset(),this.checkpoints.reset(),this.placeAtStart(),this.world.setProgress(0,!1),this.hud.setVisible(!1),this.setPhase(`menu`),this.menu.showMain(this.bestTimes.best)}resume(){this.menu.hide(),this.setPhase(`playing`,!0)}setPhase(e,t=!1){this.currentPhase=e,t||(this.accumulator=0),this.syncInput()}syncInput(){this.input.setGameplayEnabled(this.currentPhase===`playing`&&this.pointerLock.locked)}handlePointerLock(e){e?this.currentPhase===`paused`?this.resume():this.currentPhase!==`playing`&&this.pointerLock.exit():this.currentPhase===`playing`&&this.pause(),this.syncInput()}handlePointerLockRefused(){this.currentPhase===`playing`&&this.pause(),this.currentPhase===`paused`&&this.menu.setNotice(`The browser did not release the mouse yet. Click Resume again.`)}handleAction(e){this.currentPhase===`playing`&&(e===`pause`?this.pause():e===`restartCheckpoint`?this.respawnAtCheckpoint(!1):e===`restartRun`&&this.startRun())}handleMenuKey(e){if(e.repeat||this.currentPhase===`playing`)return;let t=e.target,n=t instanceof HTMLInputElement||t instanceof HTMLSelectElement||t instanceof HTMLTextAreaElement;this.menu.handleKey(e)||n||this.currentPhase===`paused`&&(e.code===`Escape`||e.code===`KeyP`)&&(e.preventDefault(),this.requestResume())}placeAtStart(){this.placeAt(this.level.checkpoints[0])}placeAt(e){this.player.respawn(e.spawn.pos,e.spawn.yaw,0),this.player.drainEvents(),this.view.reset(this.player.state),this.body.reset(),this.accumulator=0}respawnAtCheckpoint(e){if(this.run.finished)return;let t=this.checkpoints.active;this.run.respawns++,this.checkpoints.noteRespawn(),this.placeAt(t),this.hud.flashRespawn(t.name,e),this.audio.play(`respawn`)}handleCourseEvent(e){if(e.type===`fell`)this.respawnAtCheckpoint(!0);else if(e.type===`checkpoint`){let t=e.checkpoint.id;if(!this.run.reachCheckpoint(t))return;let n=this.run.elapsed,r=this.referenceSplits[t];this.hud.showCheckpoint({index:t,name:e.checkpoint.name,split:n,delta:r===void 0?null:n-r}),this.world.setProgress(t,!1),this.audio.play(`checkpoint`)}else this.finishRun()}finishRun(){if(this.run.finished)return;this.run.finished=!0;let e=this.run.elapsed,t=this.bestTimes.submit(e,this.run.splits,this.run.respawns),n=this.level.checkpoints,r=n.slice(1).map(e=>{let t=this.run.splits[e.id],n=this.referenceSplits[e.id];return{name:e.name,split:t??null,delta:t!==void 0&&n!==void 0?t-n:null}});this.finishView={result:t,stops:r},this.finishTimer=nZ,this.world.setProgress(n.length,!0),this.hud.showFinish(e,t.isNewBest),this.audio.play(t.isNewBest?`newBest`:`finish`),this.setPhase(`finished`,!0),this.pointerLock.exit()}frame=e=>{if(!this.running)return;this.frameHandle=requestAnimationFrame(this.frame);let t=Math.max((e-this.lastFrameTime)/1e3,0),n=Math.min(t,eZ);this.lastFrameTime=e,this.debugFrozen||(this.watchFrameRate(t),this.advance(n)),this.render(this.debugFrozen?0:n)};watchFrameRate(e){let{autoQuality:t,quality:n}=this.settings.value;if(!t)return;let r=this.frameRateWatch.frame(e,n);r&&(this.watchChangingQuality=!0,this.settings.set(`quality`,r.quality),this.watchChangingQuality=!1,r.over&&this.settings.set(`autoQuality`,!1))}debugTick(){this.currentPhase===`playing`&&this.tick(!0)}debugRender(e=0){this.render(e)}advance(e){if(this.clock+=e,this.pointerLock.poll(),this.currentPhase===`playing`)this.input.consumeLook(this.look),this.player.addLook(this.look.yaw,this.look.pitch),this.simulate(e,!0);else if(this.currentPhase===`finished`)this.simulate(e,!1),this.finishTimer>0&&(this.finishTimer-=e,this.finishTimer<=0&&this.finishView&&(this.hud.setVisible(!1),this.menu.showFinish(this.finishView)));else if(this.currentPhase===`menu`){let e=this.level.checkpoints[0].spawn,t=this.player.state;t.yaw=e.yaw+Math.sin(this.clock*.21)*rZ,t.pitch=Math.sin(this.clock*.13)*iZ}}simulate(e,t){this.accumulator+=e;let n=0;for(;this.accumulator>=q.FIXED_DT&&n<tZ&&(this.accumulator-=q.FIXED_DT,n++,this.tick(t),!(this.currentPhase!==`playing`&&t)););this.accumulator>q.FIXED_DT*2&&(this.accumulator=0)}tick(e){e&&this.debugBeforeTick?.();let t=e?this.input.sampleFrame(this.frameInput):this.idleInput;e&&!this.run.started&&(t.moveX!==0||t.moveZ!==0||t.jumpPressed||t.slidePressed)&&(this.run.started=!0),this.player.step(t,q.FIXED_DT),this.run.tick(q.FIXED_DT);let n=this.player.state,r=this.player.drainEvents();for(let e of r)this.dispatchPlayerEvent(e);if(e){let e=this.checkpoints.update(n);e&&this.handleCourseEvent(e)}}dispatchPlayerEvent(e){this.view.onPlayerEvent(e),this.body.onPlayerEvent(e),this.audio.onPlayerEvent(e,this.player.state),this.hud.onPlayerEvent(e),this.checkpoints.notePlayerEvent(e),this.debugEventTap?.(e)}render(e){let t=this.player.state,n=this.currentPhase===`menu`?1:Math.min(this.accumulator/q.FIXED_DT,1);this.view.update(t,n,e),this.body.setVisible(this.currentPhase!==`menu`),this.body.update(t,n,e);let r=this.view.camera;if(r.getWorldPosition(this.viewPosition),r.getWorldDirection(this.viewDirection),this.environment.update(this.viewPosition,this.viewDirection,e),this.world.update(e,this.clock,this.viewPosition),this.city.update(e,this.clock),this.audio.update(t,e,this.currentPhase===`playing`),this.shadersStale&&(this.shadersStale=!1,this.environment.compileShadowFilters(()=>this.pipeline.renderer.compile(this.scene,r)),this.world.primeMaterials(),this.audio.prepare()),this.currentPhase===`playing`){let n=this.checkpoints.hintAt(t);this.hud.update({time:this.run.elapsed,clockRunning:this.run.started,speed:t.speed,flow:t.flow,mode:t.mode,interactHint:t.interactHint,zoneHint:n,checkpointIndex:this.checkpoints.activeId,dt:e})}this.pipeline.render(this.scene,r,e)}resize(){let e=Math.max(1,this.canvas.clientWidth||window.innerWidth),t=Math.max(1,this.canvas.clientHeight||window.innerHeight);this.pipeline.setSize(e,t),this.view.setAspect(e/t)}},oZ=`modulepreload`,sZ=function(e,t){return new URL(e,t).href},cZ={},lZ={},uZ=function(e){return e.pathname.endsWith(`.css`)},dZ=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},fZ=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=sZ(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=uZ(i);return dZ(cZ,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?lZ[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:oZ,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete lZ[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(lZ[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})};{let e=document.getElementById(`game`),t=document.getElementById(`ui`);if(!(e instanceof HTMLCanvasElement)||!(t instanceof HTMLElement))throw Error(`Page is missing the #game canvas or the #ui container`);let n;try{n=new aZ(e,t)}catch(e){let n=document.createElement(`p`);throw n.className=`boot-error`,n.textContent=`This game needs WebGL 2. It could not start in this browser.`,t.appendChild(n),e}n.start(),new URLSearchParams(location.search).has(`debug`)&&fZ(async()=>{let{installDebugTools:e}=await import(`./DebugTools-BiAXwcWt.js`);return{installDebugTools:e}},[],import.meta.url).then(({installDebugTools:e})=>e(n))}export{q as n,oD as t};